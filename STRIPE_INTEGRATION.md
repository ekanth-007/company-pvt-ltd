# Stripe Payment Gateway Integration Guide

This platform integrates **Stripe Checkout (hosted payment pages)** alongside existing Razorpay and finance billing workflows, keeping all authoritative monetary calculations, webhook verification, invoice settlement, and refunds inside the Spring Boot backend (`com.friendship.modules.payments`).

---

## 1. Stripe Account & Test Mode Setup

1. Create or open a [Stripe Dashboard](https://dashboard.stripe.com/) account and switch to **Test mode**.
2. Go to **Developers -> API keys** and copy:
   - **Publishable key** (`pk_test_...`) -> `STRIPE_PUBLISHABLE_KEY`
   - **Secret key** (`sk_test_...`) -> `STRIPE_SECRET_KEY`
3. Never mix Test Mode (`pk_test_...` / `sk_test_...`) and Live Mode (`pk_live_...` / `sk_live_...`) keys, and never store secret or webhook keys in React (`frontend/`).

---

## 2. Backend Environment Variables

Configure these environment variables (or `backend/.env` locally):

```properties
STRIPE_SECRET_KEY=sk_test_...
STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
FRONTEND_BASE_URL=http://localhost:5173
```

Spring Boot binds them in [application.yml](file:///D:/Company%20Pvt%20Ltd/backend/src/main/resources/application.yml):

```yaml
stripe:
  secret-key: ${STRIPE_SECRET_KEY:}
  publishable-key: ${STRIPE_PUBLISHABLE_KEY:}
  webhook-secret: ${STRIPE_WEBHOOK_SECRET:}
```

---

## 3. Database Migrations (MySQL 8 & Flyway)

[V14__stripe_payments.sql](file:///D:/Company%20Pvt%20Ltd/backend/src/main/resources/db/migration/V14__stripe_payments.sql) extends the existing schema created in `V7` and `V13` without dropping or renaming existing columns:

- **`payments`**: adds `stripe_checkout_session_id` (unique index `uk_payments_stripe_session`) and `stripe_payment_intent_id` (`idx_payments_stripe_pi`). Monetary minor units are stored in `amount_in_paise` using currency fraction digits (`INR`/`USD` x100, zero-decimal currencies like `JPY` x1).
- **`payment_webhook_events`**: adds `provider` and unique `stripe_event_id` (`uk_payment_webhook_stripe_event_id`) and makes `razorpay_event_id` nullable.
- **`payment_refunds`**: adds unique `stripe_refund_id` (`uk_payment_refunds_stripe_id`).

---

## 4. API Endpoints

All payment endpoints live in `com.friendship.modules.payments.controller`:

| Endpoint | Auth | Purpose |
|---|---|---|
| `POST /api/v1/payments/create-checkout-session` | Authenticated client (org-verified) or admin | Calculates authoritative balance due / advance amount on server, locks invoice row, creates Stripe Checkout Session, saves `PENDING` payment |
| `GET /api/v1/payments/{paymentId}/status` | Payment owner org or billing admin | Returns payment status, `stripeCheckoutSessionId`, `stripePaymentIntentId`, amount, currency, refunds |
| `GET /api/v1/payments/history/{orderId}` | Invoice owner org or billing admin | Lists payment transactions for invoice `orderId` |
| `POST /api/v1/payments/webhook/stripe` | Public, verified via `Stripe-Signature` + `STRIPE_WEBHOOK_SECRET` | Idempotently processes raw webhook body |
| `POST /api/v1/payments/{paymentId}/refund` | Admin (`*` or `billing:write`) | Full or partial refund routed by `gatewayProvider` (`STRIPE` / `RAZORPAY`) |
| `GET /api/v1/payments/admin/summary` | Admin (`billing:read`) | Collected, successful, pending, failed, refunded totals |
| `GET /api/v1/payments/admin/transactions` | Admin (`billing:read`) | Search & filter by status, date range, customer, invoice, Stripe/Razorpay IDs |
| `GET /api/v1/payments/admin/export` | Admin (`billing:read`) | CSV export including Gateway, Razorpay IDs, and Stripe Session/PaymentIntent IDs |

---

## 5. Stripe Webhook Configuration

Configure the webhook endpoint in Stripe Dashboard -> **Developers -> Webhooks**:

```text
https://YOUR_API_DOMAIN/api/v1/payments/webhook/stripe
```

Subscribe to these events:
- `checkout.session.completed`
- `checkout.session.async_payment_succeeded`
- `checkout.session.async_payment_failed`
- `payment_intent.succeeded`
- `payment_intent.payment_failed`
- `charge.refunded`
- `refund.created`

Copy the signing secret (`whsec_...`) into `STRIPE_WEBHOOK_SECRET`.

### Security & Fulfillment Guarantees
- Verification calls `Webhook.constructEvent(rawPayload, sigHeader, webhookSecret)` on the **exact unparsed HTTP body**.
- Redirecting back to `/client/billing?stripe_status=success&paymentId=...` **never** settles an invoice; frontend calls `GET /api/v1/payments/{paymentId}/status` to display authoritative backend state.
- Duplicate webhook deliveries are skipped cleanly using unique `stripe_event_id` persistence.

---

## 6. Frontend Integration

- Clients click **Pay Now** in `ClientBillingPage.jsx`, select **Stripe Checkout** in `PaymentButton.jsx` (or use `StripeCheckoutButton.jsx`), and are redirected to Stripe's hosted Checkout URL.
- Upon return (`?stripe_status=success|cancelled&paymentId=...`), `ClientBillingPage.jsx` fetches `GET /api/v1/payments/{paymentId}/status` and shows confirmed, pending-webhook, failed, or cancelled feedback.
- Admins view Stripe Session & PaymentIntent IDs in `AdminPaymentOverviewCard.jsx`, `BillingOverviewPage.jsx`, `InvoiceDetailPage.jsx`, and `PaymentDetailsDialog.jsx`, and issue full or partial refunds via `RefundPaymentDialog.jsx`.

---

## 7. Local Testing with Stripe CLI

```bash
stripe login
stripe listen --forward-to http://localhost:8080/api/v1/payments/webhook/stripe
```

Copy the CLI signing secret (`whsec_...`) printed by `stripe listen` into `STRIPE_WEBHOOK_SECRET`, start the backend from `backend/`, and trigger a Checkout payment or run:

```bash
stripe trigger checkout.session.completed
```

---

## 8. Production Deployment & Live Mode Activation

1. Set `SPRING_PROFILES_ACTIVE=prod`, HTTPS `FRONTEND_BASE_URL`, `COOKIE_SECURE=true`, and MySQL TLS credentials.
2. Replace `pk_test_...`, `sk_test_...`, and test `whsec_...` with Live Mode keys from Stripe Dashboard.
3. Register `https://YOUR_API_DOMAIN/api/v1/payments/webhook/stripe` in Live Mode Webhooks and update `STRIPE_WEBHOOK_SECRET`.
4. Confirm Flyway applies `V14__stripe_payments.sql` cleanly during startup and run a small live verification payment followed by an admin refund from `/admin/billing`.

---

## 9. Troubleshooting

- **`STRIPE_NOT_CONFIGURED` (422):** `STRIPE_SECRET_KEY` is missing or empty in the running backend environment.
- **Invalid webhook signature (403):** Confirm `STRIPE_WEBHOOK_SECRET` matches the exact Test/Live endpoint or `stripe listen` CLI secret, and no reverse proxy modifies the raw JSON body before reaching `/api/v1/payments/webhook/stripe`.
- **Payment stays `PENDING` after redirect:** Check backend webhook logs and `payment_webhook_events` table; ensure Stripe CLI / webhook endpoint can reach the backend.
