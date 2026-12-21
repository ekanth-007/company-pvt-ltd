# PAYMENT GATEWAY & TRANSFER SECURITY REPORT

**Phase:** 1 — Read-Only Gateway, Webhook, Network & Authorization Audit  
**Scope:** Razorpay, Stripe, Internal Cash/Bank Account Transfers, Client Bank Reference Submissions, Spring Security, & Frontend HTTP Client.

---

## 1. Razorpay Security Audit

| Control Area | Implementation Status | Verified Findings |
|---|---|---|
| Checkout Signature Verification | **PASS** | `RazorpayServiceImpl.verifyCheckoutSignature:112-119` verifies `HmacSHA256(razorpay_order_id + "\|" + razorpay_payment_id, keySecret)` using `MessageDigest.isEqual` (constant-time). |
| Server-Side Amount / Currency Validation | **PASS** | `PaymentServiceImpl.verifyPayment:272-295` re-fetches payment from Razorpay (`fetchPayment`) and verifies `order_id`, `amountInPaise`, and `currency`. |
| Capture vs Authorized Status Check | **VULNERABLE (`PAY-MED-02`)** | `PaymentServiceImpl.verifyPayment:306-307` treats `"authorized"` identically to `"captured"` (`if (!"captured"... && !"authorized"...)` → settles payment and invoice even before capture completes!). Note: `createOrder` sets `payment_capture=1`, yet settlement must require `"captured"`. |
| Webhook Signature Verification | **PASS** | `RazorpayServiceImpl.verifyWebhookSignature:122-127` uses constant-time HMAC-SHA256 against `X-Razorpay-Signature`. |
| Duplicate Order Protection | **VULNERABLE (`PAY-CRIT-03`)** | No client idempotency key or open-order limit per invoice; 10 concurrent calls create 10 active Razorpay orders for the full invoice amount. |
| Refund Reliability | **VULNERABLE (`PAY-HIGH-01`, `PAY-LOW-01`)** | `refundPayment` executes `client.payments.refund(...)` inside DB transaction without idempotency reference; `ex.getMessage()` leaked into response (`RazorpayServiceImpl:106`). |
| Gateway HTTP Timeouts | **VULNERABLE (`PAY-MED-01`)** | `RazorpayServiceImpl:129-146` uses default `new RazorpayClient(keyId, keySecret)` without explicit connect/socket timeout tuning while holding `@Transactional` DB locks. |

---

## 2. Stripe Security Audit

| Control Area | Implementation Status | Verified Findings |
|---|---|---|
| Webhook Signature Verification | **PASS** | `StripeServiceImpl.verifyAndConstructWebhookEvent:99-116` enforces official `Webhook.constructEvent(rawPayload, signatureHeader, webhookSecret)` (including timestamp tolerance). |
| Session & PaymentIntent Amount Validation | **PASS (Currency Missing — `PAY-MED-02`)** | `PaymentServiceImpl.processStripeWebhookEvent:718-726, 760-768` validates `amount_total` / `amount_received`, **but omits checking `currency`** against `payment.getCurrency()`. |
| Stripe `Idempotency-Key` Usage | **VULNERABLE (`PAY-CRIT-03`, `PAY-HIGH-01`)** | `StripeServiceImpl.requireRequestOptions:144-154` sets only `.setApiKey(...)`. Neither `Session.create` (`line 80`) nor `Refund.create` (`line 128`) supplies `.setIdempotencyKey(...)` in `RequestOptions`! |
| Duplicate Checkout Sessions | **VULNERABLE (`PAY-CRIT-03`)** | Multiple concurrent `create-checkout-session` calls generate multiple live hosted URLs for the same invoice balance. |
| Redirect / Delayed Webhook UX | **VULNERABLE (`PAY-MED-03`)** | `ClientBillingPage.jsx:181-204` clears `?stripe_status=&paymentId=` immediately and calls `fetchPaymentStatus` only once; delayed `checkout.session.completed` webhooks leave UI stuck on `PENDING` until manual reload. |
| Refund Error Exposure | **VULNERABLE (`PAY-LOW-01`)** | `StripeServiceImpl:139` appends raw `StripeException.getMessage()` into user-facing error body. |

---

## 3. Internal Account / Wallet & Bank Transfer Security Audit

### Access Control
- `AdminFinanceController` enforces `@PreAuthorize("hasAnyAuthority('*', 'finance:...') and hasAnyAuthority('*', 'admin:access')")` across every endpoint (`/api/admin/finance/**`). Non-admin roles (`EMPLOYEE`, `PROJECT_MANAGER`, `SALES_MANAGER`, `CLIENT`) receive HTTP `403` (verified by `Phase15FinanceAccountingTest`).
- `BillingController` & `ClientPortalController` isolate client organizations via `orgResolver.resolveCurrentClientOrgIds()`.

### Confirmed Vulnerabilities in Transfers & Bank Reconciliation
1. **No Row Locks on Transfers/Payouts (`PAY-CRIT-01`):** `FinanceManagementServiceImpl.transferBetweenAccounts:773-807`, `payExpense`, and `payPayroll` call `LedgerService.postJournal`, which reads `FinancialAccount` without `PESSIMISTIC_WRITE` (`FOR UPDATE`), allowing lost balance updates under concurrent transfers/settlements.
2. **No Duplicate Transfer Prevention (`PAY-CRIT-01`):** `transferBetweenAccounts` assigns `"XFER-" + UUID.randomUUID()` per request, executing duplicate transfers on double-click or client retry.
3. **Negative Cash/Bank Balance Allowed (`PAY-CRIT-01`):** Neither `transferBetweenAccounts` nor `payExpense` / `payPayroll` verifies `account.getCurrentBalance() >= transferAmount`, enabling overdrawn negative bank/cash balances.
4. **Bank Settlement Verification & Recording Races (`PAY-CRIT-02`):** `BillingServiceImpl.recordPayment` (`findById` on invoice) and `verifyPayment` (`findById` on payment) lack pessimistic locks and idempotency keys, risking double-counted bank receipts.
5. **Manual Income / Invoice Desync (`PAY-MED-04`):** `FinanceManagementServiceImpl.createManualIncome:295-304` modifies `invoice.paidAmount` / `balanceDue` directly without lock or overpayment validation, and `reverseIncome:315-331` fails to adjust the linked invoice when reversed.

---

## 4. Network, Timeout & Replay Security Audit

| Failure Mode | Current Behavior | Risk Rating | Finding |
|---|---|---|---|
| **Frontend Double-Click** | `PaymentButton.jsx:61,103` guards same dialog with `busyLockRef`; **Admin Finance transfer/pay/record dialogs and multiple tabs have no server idempotency key** | `CRITICAL` | `PAY-CRIT-01`, `PAY-CRIT-02`, `PAY-CRIT-03` |
| **Frontend Network Timeout (15s)** | `http.js:15` aborts at 15,000 ms (`DEFAULT_TIMEOUT_MS`); if backend holds `@Transactional` + gateway I/O for >15s, browser gets `NETWORK_ERROR` while server may still create/settle payment; retry creates duplicate | `CRITICAL` | `PAY-CRIT-03`, `PAY-MED-01`, `PAY-MED-03` |
| **Page Refresh During Stripe Checkout** | `ClientBillingPage.jsx:200-203` deletes `paymentId` from query string on first mount check; delayed webhook shows `PENDING` until manual refresh | `MEDIUM` | `PAY-MED-03` |
| **Payment Endpoint Flood / Brute Retry** | `AuthRateLimitFilter.java:70-84` ignores `/api/v1/payments/**` and `/api/client/**/payments` | `MEDIUM` | `PAY-MED-01` |
| **Unknown `PENDING` Transaction Outcome** | No background reconciliation scheduler polls Razorpay/Stripe for stale `PENDING` rows | `MEDIUM` | `PAY-MED-02` |
| **Replay of Verified Webhook** | Same `eventId` returns `already_processed` after commit, **but** simultaneous duplicate webhook delivery causes `409` race & triggers retries; failed webhook error record is rolled back | `HIGH` | `PAY-HIGH-02` |
