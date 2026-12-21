# PAYMENT DATABASE INTEGRITY REPORT

**Phase:** 1 — Read-Only Database Schema, Locking & Transaction Audit (`MySQL 8 + Flyway V1–V18 + Spring Data JPA / Hibernate 6`)

---

## 1. Inspected Tables & Constraints

| Table | Migration Source | Existing Indexes / Constraints | Integrity Gaps Found |
|---|---|---|---|
| `invoices` | `V7__support_and_billing.sql` | `PRIMARY KEY (id)`, `uk_invoices_number (invoice_number)` | No optimistic `@Version` column; `BillingServiceImpl` `recordPayment`, `verifyPayment`, `deleteInvoice` and `ClientPortalServiceImpl` `submitInvoicePayment` use unlocked `findById` instead of `findLockedById`. |
| `payments` | `V7`, `V12`, `V13`, `V14` | `uk_payments_receipt`, `uk_payments_rp_order`, `uk_payments_stripe_session`, `idx_payments_rp_payment` (non-unique), `idx_payments_stripe_pi` (non-unique) | **Missing `UNIQUE`** on `razorpay_payment_id` and `stripe_payment_intent_id`; **no uniqueness** on bank/UPI `reference_number`; **no `idempotency_key` column**; `verifyPayment` & `deleteInvoice` paths mix locked and unlocked reads. |
| `payment_webhook_events` | `V13`, `V14` | `uk_payment_webhook_event_id (razorpay_event_id)`, `uk_payment_webhook_stripe_event_id (stripe_event_id)` | Check-then-insert inside main `@Transactional` causes `409` race under parallel delivery; catch-and-rethrow rolls back `processing_error` and `processed = FALSE` audit state. |
| `payment_refunds` | `V13`, `V14` | `uk_payment_refunds_rp_id`, `uk_payment_refunds_stripe_id` | No `idempotency_key` column on `payment_refunds`; `ON DELETE RESTRICT` cleanly protects parent payment row, but refund can execute at gateway before DB commit succeeds. |
| `financial_accounts` | `V18__finance_accounts_core.sql` | `uk_fin_accounts_code (account_code)` | **Zero `@Version` column**; **zero `@Lock(LockModeType.PESSIMISTIC_WRITE)` queries** on `FinancialAccountRepository`; **no `CHECK (current_balance >= 0)`** or transfer overdraft guard for cash/bank accounts. |
| `financial_transactions` | `V18__finance_accounts_core.sql` | `uk_fin_txn_number (transaction_number)`, `uk_fin_txn_idempotency (idempotency_key)` | Good `UNIQUE (idempotency_key)` constraint, **bypassed** by `UUID.randomUUID()` callers (`transferBetweenAccounts`, `payExpenseInternal`) and `count() + 1L` (`transaction_number`) concurrency collisions. |
| `financial_entries` | `V18__finance_accounts_core.sql` | `fk_fin_entry_txn`, `fk_fin_entry_account` | Enforced balanced in `LedgerService.postJournal` (`SUM(DEBIT) == SUM(CREDIT)`), **but** running balance in `financial_accounts.current_balance` can diverge under concurrent non-locked updates. |
| `income_records` | `V18__finance_accounts_core.sql` | `uk_income_number`, `uk_income_payment_id` | `uk_income_payment_id` strongly prevents duplicate income from the same `Payment` row, **but** manual `createManualIncome` has no idempotency key and updates `invoices` without lock or overpayment validation. |
| `expense_records` | `V18__finance_accounts_core.sql` | `uk_exp_rec_number`, `uk_exp_rec_legacy` | Concurrent `payExpense` calls have no `@Lock` on `ExpenseRecord`, allowing two parallel calls to pass `remaining > 0` before either sets `PAID`. |

---

## 2. Concurrency, Race Condition & Locking Audit

### 2.1 Lost Update on `financial_accounts.current_balance` (`PAY-CRIT-01`)
- **Code:** `LedgerService.java:111-126` & `223-228`
- **Mechanism:** `accountRepository.findById(...)` executes a plain `SELECT` without `FOR UPDATE`. Under MySQL default `REPEATABLE READ` (or `READ COMMITTED`), two concurrent transactions modifying account `1010` (`Primary Operating Bank Account`) or `1020` (`Payment Gateway Clearing Account`) read the identical `current_balance` snapshot, apply deltas in Java, and execute `UPDATE financial_accounts SET current_balance = ?`. The second commit silently erases the first transaction's balance change while keeping both `financial_entries` rows!
- **Deadlock Risk Note:** When adding pessimistic locks in `LedgerService.postJournal`, all involved `FinancialAccount` IDs in `lines` **must** be sorted ascending (`ids.stream().distinct().sorted()`) before calling `FOR UPDATE` so two opposite-direction transfers (`1010 → 1000` and `1000 → 1010`) never trigger MySQL deadlock `Error 1213`.

### 2.2 Unlocked Read-Before-Insert in `BillingServiceImpl` & `ClientPortalServiceImpl` (`PAY-CRIT-02`)
- `BillingServiceImpl.recordPayment:285,515` reads `Invoice` unlocked, validates `paymentAmount <= balanceDue`, saves `Payment`, and recalculates settlement.
- `BillingServiceImpl.verifyPayment:352` reads `Payment` unlocked (`findById` instead of `findLockedById`), checks `"PENDING_VERIFICATION"`, saves `SETTLED`, and settles the invoice.
- `ClientPortalServiceImpl.submitInvoicePayment:585` reads `Invoice` unlocked.
- Notice `PaymentRepository.findLockedById` and `InvoiceRepository.findLockedById` **already exist** in the repositories, but were wired only into `PaymentServiceImpl` (gateway flows) and omitted from `BillingServiceImpl` & `ClientPortalServiceImpl`!

### 2.3 Missing Uniqueness on Gateway Capture IDs (`PAY-HIGH-03`)
- `V13` indexed `razorpay_payment_id` non-uniquely (`CREATE INDEX idx_payments_rp_payment`) and `V14` indexed `stripe_payment_intent_id` non-uniquely (`CREATE INDEX idx_payments_stripe_pi`), yet `PaymentRepository.findLockedByRazorpayPaymentId` and `findLockedByStripePaymentIntentId` declare `Optional<Payment>` return types! Any duplicate capture ID causes Hibernate `NonUniqueResultException` on every refund webhook.
- Additionally, `payments.reference_number` has no uniqueness constraint when `method_label` is manual bank transfer / UPI / NEFT, permitting duplicate UTR submissions.

### 2.4 Transaction Boundary & Rollback Defects
1. **`PaymentServiceImpl.createOrder` (`92-133`), `createStripeCheckoutSession` (`160-218`), `refundPayment` (`446-535`):** Perform blocking external HTTP requests inside Spring `@Transactional`, keeping DB connections and `PESSIMISTIC_WRITE` row locks open during third-party network roundtrips, and risking partial state divergence if DB commit fails after gateway mutation succeeds.
2. **`PaymentServiceImpl.verifyPayment` (`238`):** Uses `noRollbackFor = BusinessRuleException.class`. On `snapshot.status() == "failed"`, `verifyPayment` saves `status = "FAILED"` and throws `BusinessRuleException("PAYMENT_FAILED", ...)` cleanly; however, calling `fetchPayment` inside `@Transactional` still holds the `Payment` row lock across HTTP I/O.
3. **`PaymentServiceImpl.handleStripeWebhook` & `settleAndRespondWebhookEvent` (`387-444`):** Saves `processingError` on `PaymentWebhookEvent` inside `catch` and then re-throws `ex` within the same `@Transactional` boundary, rolling back the error log row in MySQL!

---

## 3. Recommended Schema Additions (For Future Phase 2 Approval Only)

*(Do not apply until explicitly approved after Phase 1 audit.)*
1. Add `version BIGINT NOT NULL DEFAULT 0` (`@Version`) to `financial_accounts`, `invoices`, `payments`, and `expense_records`.
2. Add `idempotency_key VARCHAR(120) NULL` + `UNIQUE` constraints on `payments (idempotency_key)`, `payment_refunds (idempotency_key)`, `payments (razorpay_payment_id)`, `payments (stripe_payment_intent_id)`.
3. Create dedicated `payment_idempotency_records (id, scope, idempotency_key, request_hash, actor_user_id, response_status, response_body, created_at)` with `UNIQUE (scope, idempotency_key)` to enforce payload-hash matching (rejecting same key + different amount with HTTP `422`/`409`).
4. Replace `count() + 1L` code generators with a dedicated DB sequence table (`finance_sequences`) or collision-proof UUID/ULID suffixes.
