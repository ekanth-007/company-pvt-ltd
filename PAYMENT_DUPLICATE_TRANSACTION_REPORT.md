# PAYMENT DUPLICATE TRANSACTION & CONCURRENCY REPORT

**Phase:** 1 — Read-Only Security & Reliability Audit  
**Scope:** Double-click submissions, concurrent API calls, retry replays, duplicate gateway orders, duplicate manual receipts, duplicate webhook processing, and idempotency analysis.

---

## 1. End-to-End Idempotency & Concurrency Matrix

| Workflow / Endpoint | Client-Supplied Idempotency Key? | Gateway Idempotency Used? | DB Lock Held? | DB Unique Guard Against Duplicate? | Vulnerable to Duplicate Execution? |
|---|---|---|---|---|---|
| `POST /api/v1/payments/create-order` (Razorpay) | **No** (`CreatePaymentRequest`) | No (`notes` only) | `Invoice` (`PESSIMISTIC_WRITE`) held during HTTP I/O | Only `uk_payments_rp_order` (new order ID each call) | **YES (`PAY-CRIT-03`)** — 10 calls = 10 open orders |
| `POST /api/v1/payments/create-checkout-session` (Stripe) | **No** (`CreateStripeCheckoutRequest`) | **No** (`StripeServiceImpl.java:80`) | `Invoice` (`PESSIMISTIC_WRITE`) held during HTTP I/O | Only `uk_payments_stripe_session` (new session ID each call) | **YES (`PAY-CRIT-03`)** — 10 calls = 10 open sessions |
| `POST /api/v1/payments/verify` (Razorpay) | N/A (`razorpayOrderId` natural key) | N/A (`fetchPayment`) | `Payment` (`findLockedByRazorpayOrderId`) + `Invoice` (`recalculate`) | Yes for same `orderId` after `SETTLED`; `razorpay_payment_id` index non-unique | **Partial (`PAY-HIGH-03`, `PAY-MED-02`)** |
| `POST /api/v1/payments/webhook/razorpay` | N/A (`eventId` / SHA-256 payload) | Provider event ID | **No** (non-locking `findByRazorpayEventId`) + `Payment` locked later | `uk_payment_webhook_event_id` (causes `409` on concurrent delivery) | **Race Error (`PAY-HIGH-02`)** |
| `POST /api/v1/payments/webhook/stripe` | N/A (`event.getId()`) | Provider event ID | **No** (non-locking `findByStripeEventId`) + `Payment` locked later | `uk_payment_webhook_stripe_event_id` (causes `409` on concurrent delivery) | **Race Error (`PAY-HIGH-02`)** |
| `POST /api/v1/payments/{id}/refund` | **No** (`RefundPaymentRequest`) | **No** (`StripeServiceImpl.java:128`) | `Payment` (`findLockedById`) | `uk_payment_refunds_stripe_id` / `rp_id` (if DB commit succeeds) | **YES on DB failure (`PAY-HIGH-01`)** |
| `POST /api/billing/invoices/{id}/payments` | **No** (`PaymentRecordRequest`) | N/A | **No** (`findById` only!) | Only server-generated `uk_payments_receipt`; `reference_number` unindexed | **YES (`PAY-CRIT-02`)** |
| `POST /api/billing/payments/{id}/verify` | **No** | N/A | **No** (`findById` only!) | `PAY-RECEIPT-{id}` in ledger protects double ledger credit, NOT double `SETTLED` flip if `findById` races, or duplicate rows | **YES (`PAY-CRIT-02`)** |
| `POST /api/client/invoices/{id}/payments` | **No** (`ClientPaymentSubmissionRequest`) | N/A | **No** (`findById` only!) | None on `reference_number` | **YES (`PAY-CRIT-02`)** |
| `POST /api/admin/finance/accounts/transfer` | **No** (`"XFER-" + UUID.randomUUID()`) | N/A | **No** (`accountRepository.findById`) | `uk_fin_txn_idempotency` defeated by fresh random UUID | **YES (`PAY-CRIT-01`)** |
| `POST /api/admin/finance/expenses/{id}/pay` | **No** (`"EXP-PAY-...-" + UUID.randomUUID()`) | N/A | **No** on `ExpenseRecord` or `FinancialAccount` | `uk_fin_txn_idempotency` defeated by fresh random UUID | **YES (`PAY-CRIT-01`)** |
| `POST /api/admin/finance/income` | **No** (`"MANUAL-INC-" + saved.getId()`) | N/A | **No** on `Invoice` or `FinancialAccount` | `"MANUAL-INC-" + id` new per insert | **YES (`PAY-MED-04`)** |
| `POST /api/admin/finance/payroll/{id}/pay` | Natural key (`PAYROLL-PAY-{id}`) | N/A | **No** (`payrollRepository.findById`, `accountRepository.findById`) | `uk_fin_txn_idempotency` catches second commit via `PAYROLL-PAY-{id}` (`409` or same return), **but** `FinancialAccount` lacks lock | **Balance Race (`PAY-CRIT-01`)** |

---

## 2. Detailed Duplicate Attack & Race Scenarios

### Scenario A: Double-Click / 10 Concurrent Gateway Order Requests (`PAY-CRIT-03`)
1. **Frontend Gap:** While `PaymentButton.jsx:61,103` has `busyLockRef.current` inside a single dialog mount, two open browser tabs, an API replay, or an interrupted client retry after `timeout: 15000ms` (`http.js:15`) sends another `POST /api/v1/payments/create-order` or `/create-checkout-session`.
2. **Backend Behavior:** `PaymentServiceImpl.resolveOrderContext` (`1116-1159`) acquires `findLockedById` on `Invoice`, verifies `payableAmount <= invoice.balanceDue`, and returns. Because prior orders remain in `status = "PENDING"` without reducing an available reservation budget, **all 10 requests create 10 live Razorpay Orders / 10 live Stripe Checkout Sessions**, each for the full invoice amount (e.g., ₹1,00,000 × 10 = ₹10,00,000 open checkout exposure).
3. **Settlement Consequence:** If two sessions/orders are paid concurrently (or one via Checkout `/verify` and one via another session's webhook), `BillingServiceImpl.recalculateInvoiceSettlement:468` clamps `balanceDue = grandTotal.subtract(settledTotal).max(BigDecimal.ZERO)` instead of rejecting or triggering an anomaly alert/auto-refund.

### Scenario B: Double-Click / Concurrent Internal Bank or Wallet Transfer (`PAY-CRIT-01`)
1. **Exact Code (`FinanceManagementServiceImpl.java:790-805`):**
   ```java
   "XFER-" + UUID.randomUUID(), // line 798
   ```
   Every HTTP request generates a brand-new random `idempotencyKey`.
2. **Double-Click / Concurrent Impact:**
   - Submitting two identical `POST /api/admin/finance/accounts/transfer` requests executes **two transfers**, transferring `2 × amount`.
   - Inside `LedgerService.postJournal:111-126`, `accountRepository.findById` does NOT acquire a database write lock (`FOR UPDATE`). Two concurrent threads reading `currentBalance = 100000.00` compute `90000.00` and `90000.00` in memory and overwrite each other's balance while `financial_entries` records `20000.00` transferred — permanently breaking ledger-to-balance reconciliation.
   - Missing balance guard (`fromAcc.getCurrentBalance().compareTo(amt) >= 0`) lets `1010` or `1000` fall deeply negative.

### Scenario C: Concurrent Manual Bank Payment Recording / Verification (`PAY-CRIT-02`)
1. **Exact Code (`BillingServiceImpl.java:285, 515` & `ClientPortalServiceImpl.java:585-616`):**
   - `recordPayment` calls `invoiceRepository.findById(resolvedInvoiceId)` instead of `findLockedById`.
   - `verifyPayment` calls `paymentRepository.findById(paymentId)` instead of `findLockedById`.
2. **Impact:** Two concurrent `recordPayment` requests for the full `balanceDue = ₹50,000` pass line 300 (`paymentAmount.compareTo(invoice.getBalanceDue()) > 0`), insert two `SETTLED` payments (`RCPT-...1`, `RCPT-...2`), and post two `PAY-RECEIPT-{id}` entries in `FinanceIntegrationService.onClientPaymentSettled`, doubling cash balance and over-settling the invoice (`paidAmount = ₹1,00,000` on a `₹50,000` invoice).

### Scenario D: Concurrent Duplicate Webhook Delivery Race (`PAY-HIGH-02`)
1. **Exact Code (`PaymentServiceImpl.java:370-382, 398-409`):**
   - Both Razorpay and Stripe webhook handlers run `findByRazorpayEventId` / `findByStripeEventId`, see `null`, and call `webhookRepository.save(eventRecord)`.
2. **Impact:** When Stripe or Razorpay dispatches two overlapping copies of the same event within milliseconds, the second thread crashes at flush time with `SQLIntegrityConstraintViolationException` → `GlobalExceptionHandler` returns **HTTP `409 Conflict` (`DATA_INTEGRITY_CONFLICT`)**. Both gateways treat non-2xx responses as failed deliveries and continue retrying the event repeatedly.

### Scenario E: Refund Retry After Commit / Network Timeout (`PAY-HIGH-01`)
1. **Exact Code (`PaymentServiceImpl.java:446-535`, `StripeServiceImpl.java:119-142`):**
   - `Refund.create(builder.build(), options)` has **no** Stripe `Idempotency-Key`.
   - Executed inside `@Transactional` *before* `refundRepository.save` and `financeIntegrationService.onPaymentRefunded` commit.
2. **Impact:** Gateway settles the refund, local DB transaction fails/rolls back (e.g., transient lock wait or `tx` timeout), DB remains `SETTLED`, and the next admin attempt issues a duplicate real-money refund.

---

## 3. Code Generation Collision Under Concurrency (`PAY-HIGH-04`)

Every monetary identifier generator uses `repository.count() + 1L`:
- `PaymentServiceImpl.java:1092-1098` (`ORD-`, `RCPT-`)
- `BillingServiceImpl.java:679-693` (`INV-`, `RCPT-`)
- `ClientPortalServiceImpl.java:639-642` (`SUB-`)
- `LedgerService.java:230-232` (`TXN-`)
- `FinanceManagementServiceImpl.java:252` (`INC-`), etc.

Under 10 concurrent requests, two transactions see identical `count()` snapshots, emit identical `RCPT-YYYY-0000123` / `TXN-YYYY-0000456` strings, and trigger `UNIQUE` constraint aborts (`409 Conflict`).
