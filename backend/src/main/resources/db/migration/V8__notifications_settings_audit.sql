CREATE TABLE notifications (
    id BIGINT NOT NULL AUTO_INCREMENT,
    recipient_id BIGINT NOT NULL,
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    category VARCHAR(50) NOT NULL DEFAULT 'SYSTEM',
    severity VARCHAR(20) NOT NULL DEFAULT 'INFO',
    portal_scope VARCHAR(30) NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    read_at DATETIME(6) NULL,
    entity_type VARCHAR(50) NULL,
    entity_id BIGINT NULL,
    related_path VARCHAR(255) NULL,
    related_label VARCHAR(120) NULL,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_notifications_recipient FOREIGN KEY (recipient_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_notifications_recipient_read ON notifications (recipient_id, is_read, created_at);

CREATE TABLE organization_settings (
    id BIGINT NOT NULL,
    company_name VARCHAR(200) NOT NULL,
    legal_name VARCHAR(255) NOT NULL,
    support_email VARCHAR(255) NOT NULL,
    support_phone VARCHAR(40) NULL,
    website_url VARCHAR(255) NULL,
    default_timezone VARCHAR(64) NOT NULL DEFAULT 'Asia/Kolkata',
    default_currency CHAR(3) NOT NULL DEFAULT 'INR',
    gst_or_tax_id VARCHAR(60) NULL,
    business_address TEXT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE notification_settings (
    id BIGINT NOT NULL,
    digest_frequency VARCHAR(30) NOT NULL DEFAULT 'DAILY',
    escalation_email VARCHAR(255) NULL,
    enable_email_notifications BOOLEAN NOT NULL DEFAULT TRUE,
    enable_in_app_notifications BOOLEAN NOT NULL DEFAULT TRUE,
    notify_on_new_enquiry BOOLEAN NOT NULL DEFAULT TRUE,
    notify_on_quotation_approval BOOLEAN NOT NULL DEFAULT TRUE,
    notify_on_support_escalation BOOLEAN NOT NULL DEFAULT TRUE,
    notify_on_invoice_overdue BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE cms_settings (
    id BIGINT NOT NULL,
    site_title VARCHAR(200) NOT NULL,
    meta_description VARCHAR(500) NULL,
    announcement_banner_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    announcement_banner_text VARCHAR(500) NULL,
    maintenance_mode BOOLEAN NOT NULL DEFAULT FALSE,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE audit_logs (
    id BIGINT NOT NULL AUTO_INCREMENT,
    actor_id BIGINT NULL,
    actor_email VARCHAR(255) NULL,
    action VARCHAR(80) NOT NULL,
    entity_type VARCHAR(60) NULL,
    entity_id VARCHAR(80) NULL,
    details_json TEXT NULL,
    ip_address VARCHAR(64) NULL,
    created_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_audit_logs_actor FOREIGN KEY (actor_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_audit_logs_actor ON audit_logs (actor_id, created_at);
CREATE INDEX idx_audit_logs_entity ON audit_logs (entity_type, entity_id);
