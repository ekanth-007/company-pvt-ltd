CREATE TABLE organizations (
    id BIGINT NOT NULL AUTO_INCREMENT,
    name VARCHAR(200) NOT NULL,
    industry VARCHAR(120) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
    website VARCHAR(255) NULL,
    location VARCHAR(150) NULL,
    size_tier VARCHAR(60) NULL,
    account_owner_id BIGINT NULL,
    billing_email VARCHAR(255) NULL,
    tax_id VARCHAR(60) NULL,
    notes TEXT NULL,
    deleted_at DATETIME(6) NULL,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_organizations_owner FOREIGN KEY (account_owner_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_organizations_name ON organizations (name);
CREATE INDEX idx_organizations_status ON organizations (status);

CREATE TABLE contacts (
    id BIGINT NOT NULL AUTO_INCREMENT,
    organization_id BIGINT NULL,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(40) NULL,
    job_title VARCHAR(120) NULL,
    notes TEXT NULL,
    deleted_at DATETIME(6) NULL,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_contacts_organization FOREIGN KEY (organization_id) REFERENCES organizations (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_contacts_email ON contacts (email);
CREATE INDEX idx_contacts_org ON contacts (organization_id);

CREATE TABLE leads (
    id BIGINT NOT NULL AUTO_INCREMENT,
    organization_id BIGINT NULL,
    owner_id BIGINT NULL,
    name VARCHAR(150) NOT NULL,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(40) NULL,
    company VARCHAR(200) NULL,
    service_interest VARCHAR(150) NULL,
    source VARCHAR(80) NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'NEW',
    priority VARCHAR(20) NOT NULL DEFAULT 'MEDIUM',
    qualification_score INT NULL,
    timeline VARCHAR(80) NULL,
    qualification_notes TEXT NULL,
    converted_entity_summary VARCHAR(255) NULL,
    deleted_at DATETIME(6) NULL,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_leads_organization FOREIGN KEY (organization_id) REFERENCES organizations (id) ON DELETE SET NULL,
    CONSTRAINT fk_leads_owner FOREIGN KEY (owner_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_leads_status ON leads (status);
CREATE INDEX idx_leads_owner ON leads (owner_id);

CREATE TABLE enquiries (
    id BIGINT NOT NULL AUTO_INCREMENT,
    reference_code VARCHAR(40) NOT NULL,
    name VARCHAR(150) NOT NULL,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(40) NULL,
    company VARCHAR(200) NULL,
    service_interest VARCHAR(150) NOT NULL,
    budget_range VARCHAR(80) NULL,
    timeline VARCHAR(80) NULL,
    source VARCHAR(80) NOT NULL DEFAULT 'WEBSITE',
    priority VARCHAR(20) NOT NULL DEFAULT 'MEDIUM',
    status VARCHAR(30) NOT NULL DEFAULT 'NEW',
    owner_id BIGINT NULL,
    converted_lead_id BIGINT NULL,
    message TEXT NOT NULL,
    notes TEXT NULL,
    consent BOOLEAN NOT NULL DEFAULT TRUE,
    deleted_at DATETIME(6) NULL,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_enquiries_ref UNIQUE (reference_code),
    CONSTRAINT fk_enquiries_owner FOREIGN KEY (owner_id) REFERENCES users (id) ON DELETE SET NULL,
    CONSTRAINT fk_enquiries_lead FOREIGN KEY (converted_lead_id) REFERENCES leads (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_enquiries_status ON enquiries (status);
CREATE INDEX idx_enquiries_priority ON enquiries (priority);

CREATE TABLE opportunities (
    id BIGINT NOT NULL AUTO_INCREMENT,
    organization_id BIGINT NULL,
    contact_id BIGINT NULL,
    lead_id BIGINT NULL,
    owner_id BIGINT NULL,
    title VARCHAR(200) NOT NULL,
    stage VARCHAR(30) NOT NULL DEFAULT 'NEW',
    amount DECIMAL(15, 2) NULL,
    currency CHAR(3) NOT NULL DEFAULT 'INR',
    expected_close_date DATE NULL,
    service_interest VARCHAR(150) NULL,
    notes TEXT NULL,
    deleted_at DATETIME(6) NULL,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_opportunities_org FOREIGN KEY (organization_id) REFERENCES organizations (id) ON DELETE SET NULL,
    CONSTRAINT fk_opportunities_contact FOREIGN KEY (contact_id) REFERENCES contacts (id) ON DELETE SET NULL,
    CONSTRAINT fk_opportunities_lead FOREIGN KEY (lead_id) REFERENCES leads (id) ON DELETE SET NULL,
    CONSTRAINT fk_opportunities_owner FOREIGN KEY (owner_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_opportunities_stage ON opportunities (stage);
CREATE INDEX idx_opportunities_owner ON opportunities (owner_id);

CREATE TABLE opportunity_stage_history (
    id BIGINT NOT NULL AUTO_INCREMENT,
    opportunity_id BIGINT NOT NULL,
    stage VARCHAR(30) NOT NULL,
    note TEXT NULL,
    changed_by_id BIGINT NULL,
    changed_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_opp_history_opp FOREIGN KEY (opportunity_id) REFERENCES opportunities (id) ON DELETE CASCADE,
    CONSTRAINT fk_opp_history_user FOREIGN KEY (changed_by_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE activities (
    id BIGINT NOT NULL AUTO_INCREMENT,
    activity_type VARCHAR(30) NOT NULL,
    subject VARCHAR(200) NOT NULL,
    summary TEXT NOT NULL,
    entity_type VARCHAR(40) NULL,
    entity_id BIGINT NULL,
    entity_label VARCHAR(200) NULL,
    owner_id BIGINT NULL,
    occurred_at DATETIME(6) NOT NULL,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_activities_owner FOREIGN KEY (owner_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_activities_entity ON activities (entity_type, entity_id);
CREATE INDEX idx_activities_occurred ON activities (occurred_at);
