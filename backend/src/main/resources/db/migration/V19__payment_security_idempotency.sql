-- Payment Security, Concurrency Locking, Idempotency & Unique Constraints (Phase 2 Remediation)

ALTER TABLE financial_accounts ADD COLUMN version BIGINT NOT NULL DEFAULT 0;
ALTER TABLE invoices ADD COLUMN version BIGINT NOT NULL DEFAULT 0;
ALTER TABLE payments ADD COLUMN version BIGINT NOT NULL DEFAULT 0;
ALTER TABLE payments ADD COLUMN idempotency_key VARCHAR(120) NULL;
ALTER TABLE payments ADD COLUMN client_reference_key VARCHAR(180) NULL;
ALTER TABLE expense_records ADD COLUMN version BIGINT NOT NULL DEFAULT 0;
ALTER TABLE payroll_records ADD COLUMN version BIGINT NOT NULL DEFAULT 0;
ALTER TABLE payment_refunds ADD COLUMN version BIGINT NOT NULL DEFAULT 0;
ALTER TABLE payment_refunds ADD COLUMN idempotency_key VARCHAR(120) NULL;

CREATE UNIQUE INDEX uk_payments_rp_payment ON payments (razorpay_payment_id);
CREATE UNIQUE INDEX uk_payments_stripe_pi ON payments (stripe_payment_intent_id);
CREATE UNIQUE INDEX uk_payments_idempotency ON payments (idempotency_key);
CREATE UNIQUE INDEX uk_payments_client_ref ON payments (client_reference_key);
CREATE UNIQUE INDEX uk_payment_refunds_idempotency ON payment_refunds (idempotency_key);

CREATE TABLE payment_idempotency_records (
    id BIGINT NOT NULL AUTO_INCREMENT,
    scope VARCHAR(60) NOT NULL,
    idempotency_key VARCHAR(120) NOT NULL,
    request_hash VARCHAR(64) NOT NULL,
    actor_user_id BIGINT NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'IN_PROGRESS',
    response_status INT NULL,
    response_body LONGTEXT NULL,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_pay_idem_scope_key UNIQUE (scope, idempotency_key),
    CONSTRAINT fk_pay_idem_actor FOREIGN KEY (actor_user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_pay_idem_created ON payment_idempotency_records (created_at);
