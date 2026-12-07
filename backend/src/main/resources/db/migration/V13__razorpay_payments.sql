ALTER TABLE payments ADD COLUMN razorpay_order_id VARCHAR(100) NULL;
ALTER TABLE payments ADD COLUMN razorpay_payment_id VARCHAR(100) NULL;
ALTER TABLE payments ADD COLUMN amount_in_paise BIGINT NULL;
ALTER TABLE payments ADD COLUMN signature_verified BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE payments ADD COLUMN refunded_amount DECIMAL(15, 2) NOT NULL DEFAULT 0.00;
ALTER TABLE payments ADD COLUMN gateway_provider VARCHAR(30) NULL;
ALTER TABLE payments ADD COLUMN failure_reason VARCHAR(500) NULL;

CREATE UNIQUE INDEX uk_payments_rp_order ON payments (razorpay_order_id);
CREATE INDEX idx_payments_rp_payment ON payments (razorpay_payment_id);
CREATE INDEX idx_payments_status_paid_at ON payments (status, paid_at);

CREATE TABLE payment_webhook_events (
    id BIGINT NOT NULL AUTO_INCREMENT,
    razorpay_event_id VARCHAR(120) NOT NULL,
    event_type VARCHAR(100) NOT NULL,
    payload LONGTEXT NOT NULL,
    processed BOOLEAN NOT NULL DEFAULT FALSE,
    processing_error VARCHAR(500) NULL,
    received_at DATETIME(6) NOT NULL,
    processed_at DATETIME(6) NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_payment_webhook_event_id UNIQUE (razorpay_event_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_payment_webhook_event_type ON payment_webhook_events (event_type);

CREATE TABLE payment_refunds (
    id BIGINT NOT NULL AUTO_INCREMENT,
    payment_id BIGINT NOT NULL,
    razorpay_refund_id VARCHAR(100) NULL,
    amount DECIMAL(15, 2) NOT NULL,
    amount_in_paise BIGINT NOT NULL,
    currency CHAR(3) NOT NULL DEFAULT 'INR',
    status VARCHAR(30) NOT NULL,
    reason VARCHAR(500) NULL,
    initiated_by_user_id BIGINT NULL,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_payment_refunds_rp_id UNIQUE (razorpay_refund_id),
    CONSTRAINT fk_payment_refunds_payment FOREIGN KEY (payment_id) REFERENCES payments (id) ON DELETE RESTRICT,
    CONSTRAINT fk_payment_refunds_user FOREIGN KEY (initiated_by_user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_payment_refunds_payment ON payment_refunds (payment_id);
