ALTER TABLE payments ADD COLUMN stripe_checkout_session_id VARCHAR(150) NULL;
ALTER TABLE payments ADD COLUMN stripe_payment_intent_id VARCHAR(150) NULL;

CREATE UNIQUE INDEX uk_payments_stripe_session ON payments (stripe_checkout_session_id);
CREATE INDEX idx_payments_stripe_pi ON payments (stripe_payment_intent_id);

ALTER TABLE payment_webhook_events ADD COLUMN provider VARCHAR(30) NOT NULL DEFAULT 'RAZORPAY';
ALTER TABLE payment_webhook_events ADD COLUMN stripe_event_id VARCHAR(120) NULL;
ALTER TABLE payment_webhook_events MODIFY COLUMN razorpay_event_id VARCHAR(120) NULL;

CREATE UNIQUE INDEX uk_payment_webhook_stripe_event_id ON payment_webhook_events (stripe_event_id);

ALTER TABLE payment_refunds ADD COLUMN stripe_refund_id VARCHAR(120) NULL;

CREATE UNIQUE INDEX uk_payment_refunds_stripe_id ON payment_refunds (stripe_refund_id);
