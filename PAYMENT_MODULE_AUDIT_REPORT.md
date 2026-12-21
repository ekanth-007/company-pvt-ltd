# PAYMENT MODULE SECURITY AUDIT REPORT (PHASE 1 — AUDIT ONLY)

**Audit Scope:** Complete read-only security, concurrency, duplicate-transaction, and ledger integrity audit of the Friendship IT Services & Consulting Platform payment subsystem (`Java 21 + Spring Boot 3.4.3 + MySQL 8 + Flyway + React`).  
**Date:** 2026-12-17  
**Mode:** Strictly Read-Only Audit (Zero code, schema, configuration, or database changes made).

---

## 1. Payment Architecture & Channel Mapping

Inspection of the repository confirms four operational money-movement channels across three backend modules:

| Requested Channel | Actual Codebase Implementation | Primary Controllers / Entry Points | Primary Services |
|---|---|---|---|
| **1. Razorpay** | Dedicated gateway integration (`com.razorpay:razorpay-java`) | `PaymentController` (`/api/v1/payments/create-order`, `/verify`, `/{paymentId}/status`, `/{paymentId}/refund`), `RazorpayWebhookController` (`/api/v1/payments/webhook/razorpay`) | `PaymentServiceImpl`, `RazorpayServiceImpl`, `FinanceIntegrationService` |
| **2. Stripe** | Dedicated Checkout + webhook integration (`com.stripe:stripe-java`) | `PaymentController` (`/api/v1/payments/create-checkout-session`, `/{paymentId}/status`, `/{paymentId}/refund`), `StripeWebhookController` (`/api/v1/payments/webhook/stripe`) | `PaymentServiceImpl`, `StripeServiceImpl`, `FinanceIntegrationService` |
| **3. Internal Wallet / Cash-Clearing Transfer** | No standalone consumer B2C wallet entity exists in the codebase; internal fund movements operate between company **Cash**, **Bank**, and **Payment Gateway Clearing** `FinancialAccount` ledgers (`1000`, `1010`, `1020`, custom asset accounts) | `AdminFinanceController` (`/api/admin/finance/accounts/transfer`, `/income`, `/expenses/{id}/pay`, `/payroll/{id}/pay`) | `FinanceManagementServiceImpl`, `LedgerService` |
| **4. Bank Account Transfer** | (a) Client inbound Bank/NEFT/RTGS/IMPS/UPI reference submission + Admin verification; (b) Direct Admin bank payment recording; (c) Inter-account bank transfer & outbound disbursements | `ClientPortalController` (`/api/client/invoices/{id}/payments`, `/api/client/payments`), `BillingController` (`/api/billing/invoices/{id}/payments`, `/api/billing/payments/{id}/verify`), `AdminFinanceController` | `ClientPortalServiceImpl`, `BillingServiceImpl`, `FinanceManagementServiceImpl`, `LedgerService` |

---

## 2. Executive Summary & Confirmed Vulnerability Counts

- **Total Files Inspected:** **43** (30 backend Java files, 7 Flyway migrations & YAML configs, 2 backend gateway test suites, 4 frontend payment/billing files + `http.js`)
- **Total Confirmed Vulnerabilities:** **13**
  - **CRITICAL:** **3** (`PAY-CRIT-01`, `PAY-CRIT-02`, `PAY-CRIT-03`)
  - **HIGH:** **4** (`PAY-HIGH-01`, `PAY-HIGH-02`, `PAY-HIGH-03`, `PAY-HIGH-04`)
  - **MEDIUM:** **4** (`PAY-MED-01`, `PAY-MED-02`, `PAY-MED-03`, `PAY-MED-04`)
  - **LOW:** **2** (`PAY-LOW-01`, `PAY-LOW-02`)

### Existing Protection Mechanisms Confirmed in Code
1. **Server-Authoritative Amount Calculation:** Gateway orders and Stripe sessions calculate payable amounts strictly from `Invoice.balanceDue` (`PaymentServiceImpl.resolveOrderContext:1108-1189`) rather than trusting client-supplied totals (`Invoice` itself uses `QuotationPricingEngine`).
2. **Gateway Cryptographic Signatures:**
   - Razorpay Checkout verifies HMAC-SHA256 (`orderId + "|" + paymentId`) via constant-time `MessageDigest.isEqual` (`RazorpayServiceImpl:112-162`).
   - Razorpay Webhooks verify `X-Razorpay-Signature` via constant-time HMAC-SHA256 (`RazorpayServiceImpl:122-127`).
   - Stripe Webhooks validate signatures via official `Webhook.constructEvent(...)` (`StripeServiceImpl:99-116`).
3. **Gateway Order/Payment Pessimistic Locking:** `PaymentRepository` defines `findLockedByRazorpayOrderId`, `findLockedById`, `findLockedByRazorpayPaymentId`, `findLockedByStripeCheckoutSessionId`, and `findLockedByStripePaymentIntentId` using `LockModeType.PESSIMISTIC_WRITE`, and `InvoiceRepository.findLockedById` is used in gateway order initiation.
4. **Role & Ownership Authorization:** `SecurityConfig`, `@PreAuthorize` method security, and `enforcePaymentReadOrOwnerAccess` enforce tenant isolation (`orgResolver.resolveCurrentClientOrgIds()`) across payment status, history, order creation, and admin-only refunds/transfers.
5. **Double-Entry Ledger Balance Invariant:** `LedgerService.postJournal` strictly asserts `SUM(DEBIT) == SUM(CREDIT)` before persisting `FinancialTransaction` / `FinancialEntry` rows and supports offsetting `REVERSAL` entries with `uk_fin_txn_idempotency`.

---

## 3. Master Registry of Confirmed Vulnerabilities

| ID | Severity | Title | Primary Location |
|---|---|---|---|
| `PAY-CRIT-01` | CRITICAL | Non-locking ledger account balance updates, missing transfer idempotency, & negative balance risk | `LedgerService.java:111-126, 223-228`; `FinanceManagementServiceImpl.java:772-807` |
| `PAY-CRIT-02` | CRITICAL | Non-locking invoice/payment lookups & missing idempotency allow concurrent overpayment & duplicate bank-transfer verification | `BillingServiceImpl.java:275-324, 347-391, 514-517`; `ClientPortalServiceImpl.java:585-665` |
| `PAY-CRIT-03` | CRITICAL | Multiple concurrent open gateway orders exceeding `balanceDue`, missing Stripe `Idempotency-Key`, & blocking HTTP calls inside DB locks | `PaymentServiceImpl.java:91-235, 1108-1160`; `StripeServiceImpl.java:80, 128` |
| `PAY-HIGH-01` | HIGH | External gateway refund executed inside DB transaction without idempotency key (double-refund on failure/retry) | `PaymentServiceImpl.java:446-552`; `StripeServiceImpl.java:119-142` |
| `PAY-HIGH-02` | HIGH | Webhook check-then-insert race (`409` retry storm) & exception rollback erasing `PaymentWebhookEvent` audit/error state | `PaymentServiceImpl.java:352-444` |
| `PAY-HIGH-03` | HIGH | Missing `UNIQUE` DB constraints on `razorpay_payment_id`, `stripe_payment_intent_id`, and bank `reference_number` | `V13__razorpay_payments.sql:9-10`; `V14__stripe_payments.sql:4-5`; `V7__support_and_billing.sql:93-114` |
| `PAY-HIGH-04` | HIGH | Non-atomic `count() + 1L` code generation (`ORD-`, `RCPT-`, `SUB-`, `TXN-`, `INC-`, `FINEXP-`) causing concurrent `409` collisions | `PaymentServiceImpl.java:1092-1098`; `BillingServiceImpl.java:679-693`; `LedgerService.java:230-232` |
| `PAY-MED-01` | MEDIUM | Zero rate limiting on payment creation/verification endpoints & missing gateway SDK HTTP timeouts | `AuthRateLimitFilter.java:70-84`; `RazorpayServiceImpl.java:129-146`; `StripeServiceImpl.java:144-154` |
| `PAY-MED-02` | MEDIUM | Razorpay `"authorized"` (uncaptured) state settled as `SETTLED`; missing Stripe webhook currency check; no stale `PENDING` reconciliation | `PaymentServiceImpl.java:306-322, 718-768` |
| `PAY-MED-03` | MEDIUM | Frontend Stripe return clears URL params and checks status once without polling; missing HTTP `Idempotency-Key` support | `ClientBillingPage.jsx:143-204`; `PaymentButton.jsx:101-188`; `http.js:183-208` |
| `PAY-MED-04` | MEDIUM | `createManualIncome` bypasses invoice lock/overpayment checks & `reverseIncome` leaves linked `Invoice` unpaid balance out of sync | `FinanceManagementServiceImpl.java:295-331`; `BillingServiceImpl.java:468` |
| `PAY-LOW-01` | LOW | Raw Razorpay/Stripe SDK `ex.getMessage()` concatenated into client refund error responses | `RazorpayServiceImpl.java:106`; `StripeServiceImpl.java:139` |
| `PAY-LOW-02` | LOW | Full-table `findAll()` scans in summaries/KPIs & non-locking `deleteInvoice` | `PaymentServiceImpl.java:559`; `FinanceManagementServiceImpl.java:1208, 1235, 1297`; `BillingServiceImpl.java:596` |

---

## 4. Detailed Confirmed Findings

### `PAY-CRIT-01` — Non-Locking Ledger Balance Updates, Missing Transfer Idempotency & Negative Balance Risk
- **Severity:** `CRITICAL`
- **Affected Files & Methods:**
  - `backend/src/main/java/com/friendship/modules/finance/service/LedgerService.java`: `postJournal`, `applyBalanceDelta`
  - `backend/src/main/java/com/friendship/modules/finance/entity/FinancialAccount.java`
  - `backend/src/main/java/com/friendship/modules/finance/repository/FinancialAccountRepository.java`
  - `backend/src/main/java/com/friendship/modules/finance/service/FinanceManagementServiceImpl.java`: `transferBetweenAccounts`, `payExpense`, `payExpenseInternal`
- **Exact Code Location:**
  - `LedgerService.java:111-126` (`accountRepository.findById(line.account().getId())` with no `@Lock(LockModeType.PESSIMISTIC_WRITE)` or `@Version`) and `LedgerService.java:223-228` (`account.setCurrentBalance(account.getCurrentBalance().add(delta))`).
  - `FinanceManagementServiceImpl.java:773-807` (`transferBetweenAccounts` uses `"XFER-" + UUID.randomUUID()` on line 798; zero `fromAcc.getCurrentBalance().compareTo(amt) >= 0` check).
  - `FinanceManagementServiceImpl.java:1509` (`payExpenseInternal` uses `"EXP-PAY-" + rec.getId() + "-" + UUID.randomUUID()`).
- **Root Cause:** Read-modify-write balance updates happen in Java without row locks (`SELECT ... FOR UPDATE`), optimistic `@Version`, or client-supplied `Idempotency-Key` headers.
- **Possible Impact:** Two concurrent transfers or payouts read the same starting balance, overwrite each other's delta (**lost update**), double-click retries create **duplicate transfers/payouts** (`UUID.randomUUID()` generates a new idempotency key per HTTP request), and accounts can silently drop below `₹0.00`.
- **Reproduction Scenario:** Send 2 concurrent `POST /api/admin/finance/accounts/transfer` requests for ₹20,000 from account `1010` (balance ₹25,000) to `1000`. Both read ₹25,000, both post valid double-entry ledger rows (₹40,000 total credited in `financial_entries`), while `1010.current_balance` can end at `₹5,000` (lost update) or `-₹15,000` (negative balance).
- **Recommended Solution:** Add `findLockedById` (`@Lock(LockModeType.PESSIMISTIC_WRITE)`) sorted deterministically by `accountId ASC` (preventing AB-BA deadlocks) inside `LedgerService.postJournal` plus `@Version` on `FinancialAccount`; enforce non-negative balance validation on cash/bank transfers/payouts; require client/header `Idempotency-Key` on transfers and expense payments.

---

### `PAY-CRIT-02` — Unlocked Invoice/Payment Rows & Missing Idempotency in Bank Transfer Recording & Verification
- **Severity:** `CRITICAL`
- **Affected Files & Methods:**
  - `backend/src/main/java/com/friendship/service/impl/BillingServiceImpl.java`: `recordPayment`, `verifyPayment`, `findInvoiceOrThrow`
  - `backend/src/main/java/com/friendship/service/impl/ClientPortalServiceImpl.java`: `submitInvoicePayment`, `submitDirectPayment`
- **Exact Code Location:**
  - `BillingServiceImpl.java:285, 514-517`: `recordPayment` calls `invoiceRepository.findById(resolvedInvoiceId)` (no lock).
  - `BillingServiceImpl.java:352`: `verifyPayment` calls `paymentRepository.findById(paymentId)` (no lock) and `findInvoiceOrThrow` (no lock).
  - `ClientPortalServiceImpl.java:585-616, 632-665`: Unlocked invoice lookup and unconditional `PENDING_VERIFICATION` insertion without reference uniqueness.
- **Root Cause:** Read-then-check-then-insert happens without `PESSIMISTIC_WRITE` locks on `Invoice` / `Payment`, without idempotency keys, and without DB uniqueness on manual UTR/bank reference numbers.
- **Possible Impact:** Two concurrent `POST /api/billing/invoices/{id}/payments` or `POST /api/billing/payments/{id}/verify` calls both observe `balanceDue = ₹1,00,000` / `status = PENDING_VERIFICATION`, both succeed, posting **duplicate `SETTLED` payments and duplicate `IncomeRecord` cash credits**, causing `paidAmount` to exceed `grandTotal`.
- **Reproduction Scenario:** Admin double-clicks **Approve** on a `PENDING_VERIFICATION` bank payment (`verifyPayment`), or two finance admins record bank settlement simultaneously. Both threads enter `if (!"PENDING_VERIFICATION".equalsIgnoreCase(...))` / `paymentAmount <= balanceDue`, both save `SETTLED`, and `financeIntegrationService.onClientPaymentSettled` posts double income if different `Payment` IDs are created.
- **Recommended Solution:** Lock `Invoice` with `findLockedById` in `recordPayment` and `submitInvoicePayment`; lock `Payment` with `findLockedById` + lock `Invoice` before verification in `BillingServiceImpl.verifyPayment`; introduce API request `Idempotency-Key` tracking and unique reference checks.

---

### `PAY-CRIT-03` — Multiple Concurrent Gateway Orders Exceeding Invoice Balance & Missing Stripe `Idempotency-Key`
- **Severity:** `CRITICAL`
- **Affected Files & Methods:**
  - `backend/src/main/java/com/friendship/modules/payments/service/PaymentServiceImpl.java`: `createOrder`, `createStripeCheckoutSession`, `resolveOrderContext`
  - `backend/src/main/java/com/friendship/modules/payments/service/StripeServiceImpl.java`: `createCheckoutSession`, `createRefund`
  - `backend/src/main/java/com/friendship/modules/payments/dto/CreatePaymentRequest.java`, `CreateStripeCheckoutRequest.java`
- **Exact Code Location:**
  - `PaymentServiceImpl.java:115-132` (`createOrder`), `202-218` (`createStripeCheckoutSession`), `1116-1159` (`resolveOrderContext`).
  - `StripeServiceImpl.java:80` (`Session.create(builder.build(), options)`), `128` (`Refund.create(builder.build(), options)`) — `options` contains only `.setApiKey(...)` with no `.setIdempotencyKey(...)`.
- **Root Cause:** (1) `resolveOrderContext` checks only `payableAmount <= invoice.balanceDue` and ignores existing open `PENDING` orders/sessions on that invoice; (2) no idempotency key deduplicates order/session creation requests; (3) external HTTP gateway calls (`razorpayService.createOrder`, `stripeService.createCheckoutSession`) run inside `@Transactional` while holding the DB lock on `invoices`.
- **Possible Impact:** Double-clicks, client retries, or opening two tabs allow creating 10 Razorpay orders / 10 Stripe Checkout sessions for the same full invoice balance; if the customer completes two of them concurrently, real money is captured twice and `recalculateInvoiceSettlement` caps `balanceDue` at `0.00`. Holding DB row locks across external gateway HTTP I/O risks HikariCP pool exhaustion under network latency.
- **Recommended Solution:** Enforce client `Idempotency-Key` + reuse active unexpired `PENDING` gateway orders when `amount` matches or cap open pending reservations against `balanceDue - SUM(PENDING)`; attach `.setIdempotencyKey(...)` on all Stripe SDK write requests; separate external HTTP creation from long-held DB `PESSIMISTIC_WRITE` transactions (two-phase reserve → external call → confirm).

---

### `PAY-HIGH-01` — External Gateway Refund Executed Inside DB Transaction Without Idempotency Key
- **Severity:** `HIGH`
- **Affected Files & Methods:**
  - `backend/src/main/java/com/friendship/modules/payments/service/PaymentServiceImpl.java`: `refundPayment`
  - `backend/src/main/java/com/friendship/modules/payments/service/StripeServiceImpl.java`: `createRefund`
  - `backend/src/main/java/com/friendship/modules/finance/service/FinanceIntegrationService.java`: `onPaymentRefunded`
- **Exact Code Location:** `PaymentServiceImpl.java:446-552` (especially lines `507-535`) and `StripeServiceImpl.java:128`.
- **Root Cause:** `refundPayment` invokes `stripeService.createRefund` / `razorpayService.createRefund` inside `@Transactional` without passing an idempotency key (`refund_payment_<id>_<requestKey>`).
- **Possible Impact:** If Stripe/Razorpay processes the refund and then a DB error/timeout rolls back `refundRepository.save` / `onPaymentRefunded`, the customer receives real refunded money while the platform DB still shows `SETTLED` / `remainingRefundable > 0`. Retrying issues a **second refund**.
- **Recommended Solution:** Persist an `INITIATED` `PaymentRefund` row with a stable `idempotencyKey` *before* calling Stripe/Razorpay (sending that `idempotencyKey` via `RequestOptions` to Stripe / receipt note + lookup to Razorpay), then update status in a second short transaction.

---

### `PAY-HIGH-02` — Webhook Check-Then-Insert Race & Exception Rollback Erasing Failure Audit Trail
- **Severity:** `HIGH`
- **Affected Files & Methods:**
  - `backend/src/main/java/com/friendship/modules/payments/service/PaymentServiceImpl.java`: `handleRazorpayWebhook`, `handleStripeWebhook`, `settleAndRespondWebhookEvent`
- **Exact Code Location:** `PaymentServiceImpl.java:352-444` (lines `370-382`, `398-443`).
- **Root Cause:** Event deduplication performs non-locking `findByRazorpayEventId` / `findByStripeEventId` before `save(eventRecord)`, and `processWebhookEvent` / `processStripeWebhookEvent` execute inside the same `@Transactional`. Catch blocks save `processingError` on `eventRecord` and immediately re-`throw ex`, rolling back the entire transaction including `eventRecord`.
- **Possible Impact:** (1) Parallel duplicate webhooks collide on `uk_payment_webhook_event_id` / `uk_payment_webhook_stripe_event_id`, throwing `DataIntegrityViolationException` (`409` instead of `200 already_processed`), triggering gateway retry storms; (2) failed webhook diagnostics (`processingError`, `processed=false`) are silently erased on rollback.
- **Recommended Solution:** Persist webhook receipt in a `REQUIRES_NEW` / atomic `INSERT IGNORE` / catch `DataIntegrityViolationException` step before processing; record `processingError` in a separate `REQUIRES_NEW` transaction upon failure.

---

### `PAY-HIGH-03` — Missing Database `UNIQUE` Constraints on Gateway Payment IDs & Manual Bank Reference Numbers
- **Severity:** `HIGH`
- **Affected Files & Migrations:**
  - `backend/src/main/resources/db/migration/V13__razorpay_payments.sql:9-10`
  - `backend/src/main/resources/db/migration/V14__stripe_payments.sql:4-5`
  - `backend/src/main/resources/db/migration/V7__support_and_billing.sql:93-114`
- **Exact Code Location:**
  - `V13:10`: `CREATE INDEX idx_payments_rp_payment ON payments (razorpay_payment_id);` (non-unique!).
  - `V14:5`: `CREATE INDEX idx_payments_stripe_pi ON payments (stripe_payment_intent_id);` (non-unique!).
  - `V7`: `reference_number VARCHAR(100) NOT NULL` has no `UNIQUE` constraint (nor scoped unique key).
- **Root Cause:** Only `razorpay_order_id` and `stripe_checkout_session_id` carry unique indexes; gateway payment capture IDs (`pay_...`, `pi_...`) and bank UTR references lack unique database enforcement.
- **Possible Impact:** Two rows sharing the same `razorpay_payment_id` or `stripe_payment_intent_id` would cause `findLockedByRazorpayPaymentId` / `findLockedByStripePaymentIntentId` (`Optional<Payment>`) to throw `IncorrectResultSizeDataAccessException` during refund webhooks, breaking refunds; duplicate UTR submission is unenforced at DB level.
- **Recommended Solution:** Add `UNIQUE` constraints on `razorpay_payment_id`, `stripe_payment_intent_id`, and a scoped unique index on manual bank/UPI submissions (`(organization_id, reference_number)` or composite gateway uniqueness).

---

### `PAY-HIGH-04` — Concurrent `count() + 1L` Collision in Receipt, Order & Ledger Code Generators
- **Severity:** `HIGH`
- **Affected Files & Methods:**
  - `PaymentServiceImpl.java:1092-1098` (`generateUniqueReceiptWithPrefix`), `BillingServiceImpl.java:679-693`, `ClientPortalServiceImpl.java:639-642`, `LedgerService.java:230-232`, `FinanceIntegrationService.java:124, 191`
- **Root Cause:** Under MySQL `READ_COMMITTED` / `REPEATABLE_READ` MVCC isolation, concurrent transactions compute identical `repository.count() + 1L` values and collide on `UNIQUE` columns (`receipt_number`, `invoice_number`, `transaction_number`, `income_number`, `expense_number`).
- **Possible Impact:** Legitimate concurrent requests fail unpredictably with HTTP `409 DATA_INTEGRITY_CONFLICT` (`uk_payments_receipt`, `uk_fin_txn_number`, `uk_income_number`).
- **Recommended Solution:** Replace `count() + 1L` with a DB sequence table, UUID/ULID suffix, or Snowflake/timestamp+random token generator for external reference codes.

---

### `PAY-MED-01` through `PAY-LOW-02` (Summary — Full Details in Companion Reports)
- `PAY-MED-01` (`MEDIUM`): `AuthRateLimitFilter` excludes payment endpoints (`AuthRateLimitFilter.java:70-84`), and neither `RazorpayClient` (`RazorpayServiceImpl.java:129-146`) nor Stripe `RequestOptions` (`StripeServiceImpl.java:144-154`) sets explicit connect/read timeouts.
- `PAY-MED-02` (`MEDIUM`): `PaymentServiceImpl.verifyPayment:306-322` settles Razorpay `"authorized"` (uncaptured) payments as `"SETTLED"`; `processStripeWebhookEvent:718-768` validates amount but omits currency equality check; no reconciliation job recovers abandoned `PENDING` orders.
- `PAY-MED-03` (`MEDIUM`): `ClientBillingPage.jsx:143-204` clears `?stripe_status=&paymentId=` and fetches status only once (misses delayed webhooks arriving 1–3s after redirect); `http.js:183-208` lacks `Idempotency-Key` support across retries.
- `PAY-MED-04` (`MEDIUM`): `FinanceManagementServiceImpl.createManualIncome:295-304` mutates `invoice.paidAmount`/`balanceDue` without locking `Invoice`, calling `recalculateInvoiceSettlement`, or checking overpayment, and `reverseIncome:315-331` fails to revert linked invoice settlement status; `recalculateInvoiceSettlement:468` silently clamps negative balances with `.max(BigDecimal.ZERO)`.
- `PAY-LOW-01` (`LOW`): `RazorpayServiceImpl.java:106` & `StripeServiceImpl.java:139` append raw `ex.getMessage()` into `BusinessRuleException` refund messages.
- `PAY-LOW-02` (`LOW`): `PaymentServiceImpl.getAdminPaymentsSummary:559` and `FinanceManagementServiceImpl.computeKpis:1208,1235,1297` execute full-table `findAll()` loads; `BillingServiceImpl.deleteInvoice:596` uses unlocked `findById` instead of `findLockedById`.

---

## 5. Missing Audit Coverage & Stop Notice

Existing Phase 9 (`Phase9RazorpayPaymentGatewayTest`, 2 test methods) and Phase 10 (`Phase10StripePaymentGatewayTest`, 2 test methods) tests verify single-thread happy paths, single sequential webhook replays, failed/cancelled states, and sequential overpayment/refund errors, **but have zero tests for multi-threaded concurrency, identical rapid duplicate calls, idempotency key payload mismatch, delayed webhook polling, or bank/cash account transfer overdrafts**. See [PAYMENT_REMEDIATION_ROADMAP.md](file:///d:/Company%20Pvt%20Ltd/PAYMENT_REMEDIATION_ROADMAP.md) for the complete 11-scenario test specification.

> **AUDIT GATE ACTIVE:** No code, migration, configuration, or database changes were performed. Implementation awaits explicit user approval of this audit and the remediation plan.
