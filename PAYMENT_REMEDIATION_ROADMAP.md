# PAYMENT REMEDIATION ROADMAP & TEST PLAN (FOR PHASE 2+ APPROVAL)

**Audit Gate Status:** **AWAITING EXPLICIT USER APPROVAL** — No implementation edits have been made in Phase 1.

---

## 1. Prioritized Remediation Sequence & Dependency Map

```
[Step 1: DB Schema & Idempotency Foundation]  (V19 Flyway migration)
        │
        ▼
[Step 2: Locking & Ledger Atomicity (CRITICAL)]  (PAY-CRIT-01, PAY-CRIT-02, PAY-HIGH-04)
        │
        ▼
[Step 3: Gateway Two-Phase Calls & Stripe Idempotency (CRITICAL)]  (PAY-CRIT-03, PAY-HIGH-01)
        │
        ▼
[Step 4: Webhook Race Fix & Schema Constraints (HIGH)]  (PAY-HIGH-02, PAY-HIGH-03)
        │
        ▼
[Step 5: Rate Limiting, Timeouts, Settlement Rules & Polling (MEDIUM/LOW)]  (PAY-MED-01..04, PAY-LOW-01..02)
        │
        ▼
[Step 6: Multi-Threaded Concurrency, Timeout & Idempotency Test Suite]
```

### Priority 1 — CRITICAL Fixes (Immediate Money/Balance Safety)
1. **`PAY-CRIT-01` (Internal Wallet/Cash/Bank Transfers & Ledger Locks):**
   - Add `findLockedById` (`PESSIMISTIC_WRITE`) and `findLockedByIdsOrderByIdAsc` in `FinancialAccountRepository` + `@Version` on `FinancialAccount`.
   - Lock all affected `FinancialAccount` rows in ascending ID order inside `LedgerService.postJournal` (deadlock-free).
   - Enforce sufficient balance check (`currentBalance >= amount`) on cash/bank debits (`transferBetweenAccounts`, `payExpense`, `payPayroll`) unless explicitly permitted as credit/overdraft.
   - Require client/UI `Idempotency-Key` (validated against payload hash!) on `transferBetweenAccounts` and `payExpense`, eliminating `UUID.randomUUID()` keys on user-triggered mutations.
   - Lock `ExpenseRecord` via `findLockedById` inside `payExpense`.
2. **`PAY-CRIT-02` (Manual Bank Recording, Client Payment Submission & Verification):**
   - Switch `BillingServiceImpl.recordPayment`, `verifyPayment`, and `ClientPortalServiceImpl.submitInvoicePayment` to `invoiceRepository.findLockedById` and `paymentRepository.findLockedById`.
   - Support request `Idempotency-Key` deduplication (`payment_idempotency_records` with request SHA-256 payload digest validation: same key + different amount → `422`/`409`).
   - Prevent duplicate bank/UPI reference submission per organization.
3. **`PAY-CRIT-03` (Gateway Order / Stripe Session Deduplication & Lock Separation):**
   - Add `Idempotency-Key` header/body support on `POST /api/v1/payments/create-order` and `create-checkout-session`.
   - Reserve invoice balance against `balanceDue - activePendingAmount` (or return existing unexpired matching `PENDING` Razorpay order / Stripe session instead of minting duplicates).
   - Pass deterministic `.setIdempotencyKey(...)` via Stripe `RequestOptions` on `Session.create(...)`.
   - Restructure `createOrder` / `createStripeCheckoutSession` so external HTTP gateway calls do **not** hold MySQL `PESSIMISTIC_WRITE` row locks on `invoices`.

### Priority 2 — HIGH Fixes (Gateway Resilience & Uniqueness)
4. **`PAY-HIGH-01` (Refund Two-Phase Execution & Stripe Refund Idempotency):**
   - Persist `PaymentRefund` (`status = INITIATED`, `idempotencyKey`) first, pass `idempotencyKey` to Stripe `Refund.create` (`RequestOptions`) / Razorpay refund call outside long DB locks, then finalize `PaymentRefund` & `LedgerService` reversal.
5. **`PAY-HIGH-02` (Webhook Concurrency Race & Audit Error Preservation):**
   - Isolate webhook event insertion (`REQUIRES_NEW` or atomic duplicate catch returning `200 already_processed`) from webhook processing; persist `processingError` cleanly in `REQUIRES_NEW` if handling fails.
6. **`PAY-HIGH-03` (Database `UNIQUE` Constraints):**
   - Flyway migration adding `UNIQUE` indexes on `payments (razorpay_payment_id)`, `payments (stripe_payment_intent_id)`, `payments (idempotency_key)`, `payment_refunds (idempotency_key)`, and scoped manual reference uniqueness.
7. **`PAY-HIGH-04` (Concurrency-Safe Sequence / Reference Generation):**
   - Replace `count() + 1L` in `PaymentServiceImpl`, `BillingServiceImpl`, `ClientPortalServiceImpl`, `LedgerService`, `FinanceIntegrationService`, and `FinanceManagementServiceImpl` with DB sequence or UUID/ULID suffixes.

### Priority 3 — MEDIUM Fixes (Operational Completeness & Edge Cases)
8. **`PAY-MED-01`:** Extend `AuthRateLimitFilter` to rate-limit `/api/v1/payments/**` and `/api/client/**/payments`; configure explicit connect/read timeouts (`StripeProperties` / `RequestOptions`, Razorpay OkHttp client timeouts).
9. **`PAY-MED-02`:** Require `"captured".equalsIgnoreCase(snapshot.status())` in `PaymentServiceImpl.verifyPayment` (never treat uncaptured `"authorized"` as settled, or execute server capture first); add currency match validation in `processStripeWebhookEvent`; add a scheduled reconciliation task (`@Scheduled`) for stale `PENDING` gateway payments >15m old.
10. **`PAY-MED-03`:** Update `ClientBillingPage.jsx` to poll `fetchPaymentStatus` with bounded backoff (e.g., every 2s up to 5 attempts) when `status === 'PENDING'` after Stripe redirect; propagate `X-Idempotency-Key` in `http.js` for payment mutations so retries are safe.
11. **`PAY-MED-04`:** In `FinanceManagementServiceImpl.createManualIncome` & `reverseIncome`, lock `Invoice` via `findLockedById`, enforce `amount <= balanceDue` on invoice-linked receipts, and invoke `billingService.recalculateInvoiceSettlement(invoice)`; alert/audit any gateway excess capture instead of silently clamping `balanceDue` at `0.00`.

### Priority 4 — LOW Fixes (Hardening & Performance)
12. **`PAY-LOW-01`:** Sanitize raw `RazorpayException`/`StripeException` messages in `createRefund` (`RazorpayServiceImpl:106`, `StripeServiceImpl:139`); log full message internally only.
13. **`PAY-LOW-02`:** Replace `findAll()` table scans in `getAdminPaymentsSummary()` and `computeKpis()` with repository JPQL aggregate queries; lock invoice with `findLockedById` in `BillingServiceImpl.deleteInvoice`.

---

## 2. Audit Validation & Required Concurrency / Reliability Test Scenarios

Existing `Phase9RazorpayPaymentGatewayTest` and `Phase10StripePaymentGatewayTest` cover sequential gateway validation, but **all 11 scenarios below are currently missing** and must be added in Phase 3 after remediation:

| # | Required Test Scenario | Expected Verified Outcome After Remediation |
|---|---|---|
| 1 | **Double-click requests** | Same `Idempotency-Key` submitted twice returns identical original order/transfer response without calling gateway twice or inserting a second DB row. |
| 2 | **Ten identical sequential API requests** | Only 1 Razorpay/Stripe payment row and 1 ledger debit/credit executed; subsequent 9 return idempotent replay. |
| 3 | **Ten concurrent requests (`ExecutorService` + `CountDownLatch`)** | Across `create-order`, `recordPayment`, `verifyPayment`, and `transferBetweenAccounts`, zero `409` code-generator collisions, zero lost balance updates, and total settled amount never exceeds invoice `balanceDue`. |
| 4 | **Duplicate concurrent webhooks** | Two simultaneous identical `payment.captured` / `checkout.session.completed` webhook posts settle once and return HTTP `200` (second returns `already_processed`, zero `409` race errors). |
| 5 | **Same idempotency key with different amounts** | Request #1 (`₹10,000`, key `K1`) succeeds; Request #2 (`₹15,000`, key `K1`) rejected with HTTP `422`/`409` `IDEMPOTENCY_KEY_CONFLICT`. |
| 6 | **Network timeout during gateway / DB commit** | Mocked `SocketTimeoutException` on gateway create/refund leaves payment/refund in reconcilable `PENDING`/`INITIATED` state; retry recovers cleanly without double charge/refund. |
| 7 | **Payment refresh / delayed webhook (`ClientBillingPage` Vitest)** | Redirect with `?stripe_status=success&paymentId=X` when first status poll returns `PENDING` and second poll returns `SETTLED` transitions UI cleanly without user refresh. |
| 8 | **Concurrent wallet/account transfers** | 10 concurrent transfers (`1010 ↔ 1000` in opposing directions) complete with zero deadlocks, zero lost updates, and `SUM(financial_entries)` equals account `current_balance` exactly. |
| 9 | **Insufficient balance transfer/payout** | Attempting transfer/payout exceeding `currentBalance` throws HTTP `422 INSUFFICIENT_ACCOUNT_BALANCE`; account balance never goes negative. |
| 10 | **Database rollback atomicity** | Induced failure during `LedgerService.postJournal` / `IncomeRecord` save rolls back `Payment` settlement and `Invoice` balance atomically (`0` orphaned entries). |
| 11 | **Gateway reconciliation recovery** | Scheduled/manual reconciliation queries mocked Razorpay/Stripe API for stale `PENDING` orders whose webhook was missed, transitioning captured orders to `SETTLED` idempotently. |
