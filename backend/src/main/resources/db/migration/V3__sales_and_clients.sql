CREATE TABLE client_contacts (
    id BIGINT NOT NULL AUTO_INCREMENT,
    organization_id BIGINT NOT NULL,
    user_id BIGINT NULL,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(40) NULL,
    job_title VARCHAR(120) NULL,
    department VARCHAR(100) NULL,
    is_primary BOOLEAN NOT NULL DEFAULT FALSE,
    notes TEXT NULL,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_client_contacts_org FOREIGN KEY (organization_id) REFERENCES organizations (id) ON DELETE CASCADE,
    CONSTRAINT fk_client_contacts_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_client_contacts_org ON client_contacts (organization_id);
CREATE INDEX idx_client_contacts_user ON client_contacts (user_id);

CREATE TABLE contracts (
    id BIGINT NOT NULL AUTO_INCREMENT,
    contract_number VARCHAR(50) NOT NULL,
    organization_id BIGINT NOT NULL,
    title VARCHAR(200) NOT NULL,
    contract_type VARCHAR(60) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'DRAFT',
    payment_status VARCHAR(30) NOT NULL DEFAULT 'UNPAID',
    currency CHAR(3) NOT NULL DEFAULT 'INR',
    contract_value DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    billed_amount DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    remaining_amount DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    start_date DATE NULL,
    end_date DATE NULL,
    renewal_policy VARCHAR(120) NULL,
    client_visible_summary TEXT NULL,
    internal_notes TEXT NULL,
    file_name VARCHAR(255) NULL,
    storage_key VARCHAR(500) NULL,
    mime_type VARCHAR(120) NULL,
    file_size_bytes BIGINT NULL,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_contracts_number UNIQUE (contract_number),
    CONSTRAINT fk_contracts_org FOREIGN KEY (organization_id) REFERENCES organizations (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_contracts_org ON contracts (organization_id);

CREATE TABLE quotations (
    id BIGINT NOT NULL AUTO_INCREMENT,
    quotation_number VARCHAR(50) NOT NULL,
    version INT NOT NULL DEFAULT 1,
    title VARCHAR(200) NOT NULL,
    organization_id BIGINT NOT NULL,
    opportunity_id BIGINT NULL,
    owner_id BIGINT NULL,
    contact_name VARCHAR(150) NULL,
    contact_email VARCHAR(255) NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'DRAFT',
    currency CHAR(3) NOT NULL DEFAULT 'INR',
    subtotal DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    discount_total DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    tax_total DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    grand_total DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    balance DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    payment_status VARCHAR(30) NOT NULL DEFAULT 'UNPAID',
    issue_date DATE NULL,
    valid_until DATE NULL,
    terms TEXT NULL,
    internal_notes TEXT NULL,
    sent_at DATETIME(6) NULL,
    approved_at DATETIME(6) NULL,
    approved_by_id BIGINT NULL,
    client_decided_at DATETIME(6) NULL,
    client_decided_by_id BIGINT NULL,
    client_decision_comment TEXT NULL,
    deleted_at DATETIME(6) NULL,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_quotations_number UNIQUE (quotation_number),
    CONSTRAINT fk_quotations_org FOREIGN KEY (organization_id) REFERENCES organizations (id) ON DELETE RESTRICT,
    CONSTRAINT fk_quotations_opp FOREIGN KEY (opportunity_id) REFERENCES opportunities (id) ON DELETE SET NULL,
    CONSTRAINT fk_quotations_owner FOREIGN KEY (owner_id) REFERENCES users (id) ON DELETE SET NULL,
    CONSTRAINT fk_quotations_approver FOREIGN KEY (approved_by_id) REFERENCES users (id) ON DELETE SET NULL,
    CONSTRAINT fk_quotations_client_decider FOREIGN KEY (client_decided_by_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_quotations_org ON quotations (organization_id);
CREATE INDEX idx_quotations_status ON quotations (status);

CREATE TABLE quotation_items (
    id BIGINT NOT NULL AUTO_INCREMENT,
    quotation_id BIGINT NOT NULL,
    sort_order INT NOT NULL DEFAULT 0,
    item_name VARCHAR(200) NOT NULL,
    description TEXT NULL,
    quantity DECIMAL(10, 2) NOT NULL DEFAULT 1.00,
    unit_price DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    rate_ref VARCHAR(80) NULL,
    tax_code VARCHAR(40) NOT NULL DEFAULT 'NONE',
    discount_code VARCHAR(40) NOT NULL DEFAULT 'NONE',
    line_subtotal DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    line_discount DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    line_tax DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    line_total DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    PRIMARY KEY (id),
    CONSTRAINT fk_quotation_items_quotation FOREIGN KEY (quotation_id) REFERENCES quotations (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE quotation_versions (
    id BIGINT NOT NULL AUTO_INCREMENT,
    quotation_id BIGINT NOT NULL,
    version INT NOT NULL,
    status VARCHAR(30) NOT NULL,
    action VARCHAR(60) NOT NULL,
    actor_id BIGINT NULL,
    actor_name VARCHAR(150) NULL,
    note TEXT NULL,
    grand_total DECIMAL(15, 2) NOT NULL,
    currency CHAR(3) NOT NULL,
    snapshot_json LONGTEXT NULL,
    created_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_quotation_versions_quotation FOREIGN KEY (quotation_id) REFERENCES quotations (id) ON DELETE CASCADE,
    CONSTRAINT fk_quotation_versions_actor FOREIGN KEY (actor_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
