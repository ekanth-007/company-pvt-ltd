# Razorpay Payment Gateway Integration Guide

This document describes the end-to-end Razorpay Checkout, Webhook, and Refund integration in the Friendship IT Services & IT Consulting platform.

## 1. Supported Payment Workflows
- **Client Invoice Settlements:** Full remaining balance (`balanceDue`) or partial invoice installments (`PARTIALLY_PAID` -> `PAID`) initiated by authenticated organization clients via `/client/billing`.
- **Direct / Project Advance Payments:** Online advance payments tied to the authenticated client's `Organization` when no specific invoice is selected.
- **Admin Finance Operations:** Collected/successful/failed/pending/refunded metrics, date/status/search filtering, CSV export, live status & invoice history inspection, and full/partial Razorpay refunds from `/admin/billing` and `/admin`.
- **Subscriptions:** Monthly auto-debit subscriptions are not part of the current business model and are intentionally excluded.

## 2. Environment Variables

### Backend (`backend/.env` or environment variables)
```env
RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxxx
RAZORPAY_KEY_SECRET=your_razorpay_key_secret
RAZORPAY_WEBHOOK_SECRET=your_razorpay_webhook_secret
```
- Bound in `backend/src/main/resources/application.yml` under `razorpay.key-id`, `razorpay.key-secret`, and `razorpay.webhook-secret`.
- **Security:** `RAZORPAY_KEY_SECRET` and `RAZORPAY_WEBHOOK_SECRET` are strictly backend-only and are never returned to or stored in the React frontend.

### Frontend (`frontend/.env.development` / production `.env`)
```env
VITE_API_BASE_URL=http://localhost:8080/api
VITE_PAYMENTS_ENDPOINT=/v1/payments
```
Only `razorpayKeyId` (the public Razorpay Key ID returned dynamically by `POST /api/v1/payments/create-order`) is used by the browser Checkout modal.

## 3. Database Schema (Flyway `V13__razorpay_payments.sql`)
- Reuses existing `payments` and `invoices` tables, extending `payments` with:
  - `razorpay_order_id` (`UNIQUE`), `razorpay_payment_id` (indexed), `amount_in_paise` (`BIGINT`), `signature_verified`, `refunded_amount`, `gateway_provider`, `failure_reason`.
- Adds `payment_webhook_events` (`razorpay_event_id` unique key for idempotent webhook processing).
- Adds `payment_refunds` (`razorpay_refund_id` unique key, FK to `payments`, audit actor tracking).

## 4. Backend REST Endpoints (`/api/v1/payments`)
| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/v1/payments/create-order` | Client / Billing Admin | Validates ownership & computes authoritative amount/currency from DB, creates Razorpay Order, persists `PENDING` `Payment`. |
| `POST` | `/api/v1/payments/verify` | Client / Billing Admin | Verifies Checkout HMAC-SHA256 (`order_id\|payment_id` with `RAZORPAY_KEY_SECRET`), confirms gateway capture, prevents duplicates, settles invoice balance. |
| `GET` | `/api/v1/payments/{paymentId}/status` | Owner / Billing Read | Returns authoritative status, Razorpay IDs, transaction date, and refund log. |
| `GET` | `/api/v1/payments/history/{orderId}` | Owner / Billing Read | Returns authorized payment attempts and receipts for invoice `orderId`. |
| `POST` | `/api/v1/payments/webhook/razorpay` | Public (HMAC Verified) | Reads raw request body, verifies `X-Razorpay-Signature` with `RAZORPAY_WEBHOOK_SECRET`, handles events idempotently. |
| `POST` | `/api/v1/payments/{paymentId}/refund` | Billing Admin (`billing:write` / `*`) | Initiates full or partial refund via Razorpay SDK, updates payment/refund/invoice balances cleanly. |
| `GET` | `/api/v1/payments/admin/summary` | Billing Admin (`billing:read` / `*`) | Returns total collected, successful, failed, pending, and refunded totals. |
| `GET` | `/api/v1/payments/admin/transactions` | Billing Admin (`billing:read` / `*`) | Paginated, filtered payment transactions (`search`, `status`, `dateFrom`, `dateTo`). |
| `GET` | `/api/v1/payments/admin/export` | Billing Admin (`billing:read` / `*`) | Downloads RFC-4180 CSV of filtered transactions. |

## 5. Webhook Configuration in Razorpay Dashboard
1. Open **Razorpay Dashboard -> Settings -> Webhooks -> + Add New Webhook**.
2. Set Webhook URL:
   ```text
   https://YOUR_API_DOMAIN/api/v1/payments/webhook/razorpay
   ```
3. Generate and copy the **Webhook Secret** into `RAZORPAY_WEBHOOK_SECRET`.
4. Enable these active events:
   - `payment.captured`
   - `payment.failed`
   - `order.paid`
   - `refund.created`
   - `refund.processed`

## 6. Local Testing (Razorpay Test Mode)
1. Switch Razorpay Dashboard to **Test Mode** and generate Test API Keys (`rzp_test_*`).
2. Add `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` to `backend/.env`.
3. For local webhook testing, expose port `8080` via an HTTPS tunnel (for example `ngrok http 8080`) and configure `https://<tunnel>/api/v1/payments/webhook/razorpay` in Razorpay Test Mode Webhooks.
4. Start backend (`mvn spring-boot:run`) and frontend (`npm run dev`), sign in as a Client, open `/client/billing?tab=invoices`, and click **Pay Now**.
5. Test UPI (`success@razorpay`), netbanking/cards (`Test Cards` from Razorpay docs), and Checkout dismissal; verify invoice balance and `/admin/billing` update only after `/verify` or webhook confirmation.

## 7. Production Live Mode Checklist
- Complete Razorpay KYC and activate **Live Mode** keys (`rzp_live_*`).
- Update `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and a separate Live `RAZORPAY_WEBHOOK_SECRET` via secure server environment variables / secret manager.
- Enforce HTTPS (`COOKIE_SECURE=true`, TLS termination) on `YOUR_API_DOMAIN` before accepting live webhooks.
- Monitor `payment_webhook_events` (`processed = false`) and `audit_logs` (`RAZORPAY_*`) after deployment.

## 8. Troubleshooting
- **`RAZORPAY_NOT_CONFIGURED`:** Ensure `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` are set in backend environment / `backend/.env` and restart Spring Boot.
- **`INVALID_PAYMENT_SIGNATURE`:** Confirm `RAZORPAY_KEY_SECRET` matches the `RAZORPAY_KEY_ID` active on that order.
- **`403` on Webhook:** Ensure raw payload body is not rewritten by any upstream proxy and `RAZORPAY_WEBHOOK_SECRET` matches Razorpay Dashboard's webhook secret exactly.
- **Invoice status stays `UNPAID` after modal closes:** Check browser network tab for `/api/v1/payments/verify` or wait for `payment.captured` / `order.paid` webhook delivery.
