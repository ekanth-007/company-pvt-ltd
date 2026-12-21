-- Finance & Accounts Management Core Schema (Double-Entry Ledger, Accounts, Income, Expenses, Payroll, Budgets, Audits)

CREATE TABLE financial_accounts (
    id BIGINT NOT NULL AUTO_INCREMENT,
    account_code VARCHAR(32) NOT NULL,
    name VARCHAR(150) NOT NULL,
    account_class VARCHAR(24) NOT NULL,
    account_subtype VARCHAR(40) NOT NULL,
    is_cash_account BOOLEAN NOT NULL DEFAULT FALSE,
    currency CHAR(3) NOT NULL DEFAULT 'INR',
    institution_name VARCHAR(150) NULL,
    account_last4 VARCHAR(16) NULL,
    opening_balance DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    current_balance DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    is_system_account BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    notes VARCHAR(500) NULL,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_fin_accounts_code UNIQUE (account_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_fin_accounts_class_cash ON financial_accounts (account_class, is_cash_account, is_active);

INSERT INTO financial_accounts (
    account_code, name, account_class, account_subtype, is_cash_account,
    currency, institution_name, opening_balance, current_balance, is_system_account, is_active, created_at, updated_at
) VALUES
('1000', 'Petty Cash Account', 'ASSET', 'CASH', TRUE, 'INR', 'Company Office Cash', 0.00, 0.00, TRUE, TRUE, CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('1010', 'Primary Operating Bank Account', 'ASSET', 'BANK', TRUE, 'INR', 'HDFC Bank', 0.00, 0.00, TRUE, TRUE, CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('1020', 'Payment Gateway Clearing Account', 'ASSET', 'PAYMENT_GATEWAY_CLEARING', TRUE, 'INR', 'Razorpay / Stripe Clearing', 0.00, 0.00, TRUE, TRUE, CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('1200', 'Accounts Receivable', 'ASSET', 'ACCOUNTS_RECEIVABLE', FALSE, 'INR', NULL, 0.00, 0.00, TRUE, TRUE, CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('2000', 'Accounts Payable', 'LIABILITY', 'ACCOUNTS_PAYABLE', FALSE, 'INR', NULL, 0.00, 0.00, TRUE, TRUE, CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('2100', 'Salaries Payable', 'LIABILITY', 'SALARY_PAYABLE', FALSE, 'INR', NULL, 0.00, 0.00, TRUE, TRUE, CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('4000', 'Service & Project Revenue', 'REVENUE', 'REVENUE', FALSE, 'INR', NULL, 0.00, 0.00, TRUE, TRUE, CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('4100', 'Maintenance, Subscription & Other Income', 'REVENUE', 'REVENUE', FALSE, 'INR', NULL, 0.00, 0.00, TRUE, TRUE, CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('5000', 'Infrastructure & Cloud Expense', 'EXPENSE', 'INFRASTRUCTURE_EXPENSE', FALSE, 'INR', NULL, 0.00, 0.00, TRUE, TRUE, CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('5100', 'Software & API Subscriptions Expense', 'EXPENSE', 'SOFTWARE_EXPENSE', FALSE, 'INR', NULL, 0.00, 0.00, TRUE, TRUE, CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('5200', 'Employee Salaries & Payroll Expense', 'EXPENSE', 'PAYROLL_EXPENSE', FALSE, 'INR', NULL, 0.00, 0.00, TRUE, TRUE, CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('5300', 'Operational & Project Expenses', 'EXPENSE', 'OPERATING_EXPENSE', FALSE, 'INR', NULL, 0.00, 0.00, TRUE, TRUE, CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6));

CREATE TABLE financial_transactions (
    id BIGINT NOT NULL AUTO_INCREMENT,
    transaction_number VARCHAR(60) NOT NULL,
    transaction_type VARCHAR(40) NOT NULL,
    category VARCHAR(80) NOT NULL,
    amount DECIMAL(15, 2) NOT NULL,
    currency CHAR(3) NOT NULL DEFAULT 'INR',
    transaction_date DATE NOT NULL,
    source_module VARCHAR(60) NOT NULL,
    source_record_id BIGINT NULL,
    primary_account_id BIGINT NULL,
    payment_method VARCHAR(80) NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'POSTED',
    reversed_transaction_id BIGINT NULL,
    idempotency_key VARCHAR(120) NOT NULL,
    description VARCHAR(500) NOT NULL,
    created_by BIGINT NULL,
    created_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_fin_txn_number UNIQUE (transaction_number),
    CONSTRAINT uk_fin_txn_idempotency UNIQUE (idempotency_key),
    CONSTRAINT fk_fin_txn_account FOREIGN KEY (primary_account_id) REFERENCES financial_accounts (id) ON DELETE SET NULL,
    CONSTRAINT fk_fin_txn_reversed FOREIGN KEY (reversed_transaction_id) REFERENCES financial_transactions (id) ON DELETE SET NULL,
    CONSTRAINT fk_fin_txn_created_by FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_fin_txn_date_type ON financial_transactions (transaction_date, transaction_type);
CREATE INDEX idx_fin_txn_source ON financial_transactions (source_module, source_record_id);

CREATE TABLE financial_entries (
    id BIGINT NOT NULL AUTO_INCREMENT,
    transaction_id BIGINT NOT NULL,
    account_id BIGINT NOT NULL,
    project_id BIGINT NULL,
    entry_type VARCHAR(16) NOT NULL,
    amount DECIMAL(15, 2) NOT NULL,
    line_memo VARCHAR(300) NULL,
    created_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_fin_entry_txn FOREIGN KEY (transaction_id) REFERENCES financial_transactions (id) ON DELETE CASCADE,
    CONSTRAINT fk_fin_entry_account FOREIGN KEY (account_id) REFERENCES financial_accounts (id) ON DELETE RESTRICT,
    CONSTRAINT fk_fin_entry_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_fin_entry_account_created ON financial_entries (account_id, created_at);
CREATE INDEX idx_fin_entry_project ON financial_entries (project_id);

CREATE TABLE expense_categories (
    id BIGINT NOT NULL AUTO_INCREMENT,
    code VARCHAR(60) NOT NULL,
    label VARCHAR(120) NOT NULL,
    ledger_account_id BIGINT NOT NULL,
    is_infrastructure BOOLEAN NOT NULL DEFAULT FALSE,
    is_software BOOLEAN NOT NULL DEFAULT FALSE,
    is_payroll BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_exp_cat_code UNIQUE (code),
    CONSTRAINT fk_exp_cat_account FOREIGN KEY (ledger_account_id) REFERENCES financial_accounts (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO expense_categories (code, label, ledger_account_id, is_infrastructure, is_software, is_payroll, is_active, created_at)
SELECT 'INFRASTRUCTURE', 'Infrastructure', id, TRUE, FALSE, FALSE, TRUE, CURRENT_TIMESTAMP(6) FROM financial_accounts WHERE account_code = '5000';
INSERT INTO expense_categories (code, label, ledger_account_id, is_infrastructure, is_software, is_payroll, is_active, created_at)
SELECT 'CLOUD_HOSTING', 'Cloud Hosting', id, TRUE, FALSE, FALSE, TRUE, CURRENT_TIMESTAMP(6) FROM financial_accounts WHERE account_code = '5000';
INSERT INTO expense_categories (code, label, ledger_account_id, is_infrastructure, is_software, is_payroll, is_active, created_at)
SELECT 'SERVERS', 'Servers', id, TRUE, FALSE, FALSE, TRUE, CURRENT_TIMESTAMP(6) FROM financial_accounts WHERE account_code = '5000';
INSERT INTO expense_categories (code, label, ledger_account_id, is_infrastructure, is_software, is_payroll, is_active, created_at)
SELECT 'DATABASE_HOSTING', 'Database Hosting', id, TRUE, FALSE, FALSE, TRUE, CURRENT_TIMESTAMP(6) FROM financial_accounts WHERE account_code = '5000';
INSERT INTO expense_categories (code, label, ledger_account_id, is_infrastructure, is_software, is_payroll, is_active, created_at)
SELECT 'DOMAIN_SSL', 'Domain & SSL', id, TRUE, FALSE, FALSE, TRUE, CURRENT_TIMESTAMP(6) FROM financial_accounts WHERE account_code = '5000';
INSERT INTO expense_categories (code, label, ledger_account_id, is_infrastructure, is_software, is_payroll, is_active, created_at)
SELECT 'SOFTWARE_SUBSCRIPTIONS', 'Software Subscriptions', id, FALSE, TRUE, FALSE, TRUE, CURRENT_TIMESTAMP(6) FROM financial_accounts WHERE account_code = '5100';
INSERT INTO expense_categories (code, label, ledger_account_id, is_infrastructure, is_software, is_payroll, is_active, created_at)
SELECT 'API_SERVICES', 'API Services', id, FALSE, TRUE, FALSE, TRUE, CURRENT_TIMESTAMP(6) FROM financial_accounts WHERE account_code = '5100';
INSERT INTO expense_categories (code, label, ledger_account_id, is_infrastructure, is_software, is_payroll, is_active, created_at)
SELECT 'EMPLOYEE_SALARIES', 'Employee Salaries', id, FALSE, FALSE, TRUE, TRUE, CURRENT_TIMESTAMP(6) FROM financial_accounts WHERE account_code = '5200';
INSERT INTO expense_categories (code, label, ledger_account_id, is_infrastructure, is_software, is_payroll, is_active, created_at)
SELECT 'OFFICE_RENT', 'Office Rent', id, FALSE, FALSE, FALSE, TRUE, CURRENT_TIMESTAMP(6) FROM financial_accounts WHERE account_code = '5300';
INSERT INTO expense_categories (code, label, ledger_account_id, is_infrastructure, is_software, is_payroll, is_active, created_at)
SELECT 'ELECTRICITY', 'Electricity', id, FALSE, FALSE, FALSE, TRUE, CURRENT_TIMESTAMP(6) FROM financial_accounts WHERE account_code = '5300';
INSERT INTO expense_categories (code, label, ledger_account_id, is_infrastructure, is_software, is_payroll, is_active, created_at)
SELECT 'INTERNET', 'Internet', id, FALSE, FALSE, FALSE, TRUE, CURRENT_TIMESTAMP(6) FROM financial_accounts WHERE account_code = '5300';
INSERT INTO expense_categories (code, label, ledger_account_id, is_infrastructure, is_software, is_payroll, is_active, created_at)
SELECT 'MARKETING', 'Marketing', id, FALSE, FALSE, FALSE, TRUE, CURRENT_TIMESTAMP(6) FROM financial_accounts WHERE account_code = '5300';
INSERT INTO expense_categories (code, label, ledger_account_id, is_infrastructure, is_software, is_payroll, is_active, created_at)
SELECT 'ADVERTISING', 'Advertising', id, FALSE, FALSE, FALSE, TRUE, CURRENT_TIMESTAMP(6) FROM financial_accounts WHERE account_code = '5300';
INSERT INTO expense_categories (code, label, ledger_account_id, is_infrastructure, is_software, is_payroll, is_active, created_at)
SELECT 'DEVELOPMENT', 'Development', id, FALSE, FALSE, FALSE, TRUE, CURRENT_TIMESTAMP(6) FROM financial_accounts WHERE account_code = '5300';
INSERT INTO expense_categories (code, label, ledger_account_id, is_infrastructure, is_software, is_payroll, is_active, created_at)
SELECT 'MAINTENANCE', 'Maintenance', id, FALSE, FALSE, FALSE, TRUE, CURRENT_TIMESTAMP(6) FROM financial_accounts WHERE account_code = '5300';
INSERT INTO expense_categories (code, label, ledger_account_id, is_infrastructure, is_software, is_payroll, is_active, created_at)
SELECT 'TRAVEL', 'Travel', id, FALSE, FALSE, FALSE, TRUE, CURRENT_TIMESTAMP(6) FROM financial_accounts WHERE account_code = '5300';
INSERT INTO expense_categories (code, label, ledger_account_id, is_infrastructure, is_software, is_payroll, is_active, created_at)
SELECT 'HARDWARE', 'Hardware', id, FALSE, FALSE, FALSE, TRUE, CURRENT_TIMESTAMP(6) FROM financial_accounts WHERE account_code = '5300';
INSERT INTO expense_categories (code, label, ledger_account_id, is_infrastructure, is_software, is_payroll, is_active, created_at)
SELECT 'OTHER_EXPENSES', 'Other Expenses', id, FALSE, FALSE, FALSE, TRUE, CURRENT_TIMESTAMP(6) FROM financial_accounts WHERE account_code = '5300';

CREATE TABLE income_records (
    id BIGINT NOT NULL AUTO_INCREMENT,
    income_number VARCHAR(50) NOT NULL,
    source_type VARCHAR(40) NOT NULL,
    title VARCHAR(200) NOT NULL,
    organization_id BIGINT NULL,
    project_id BIGINT NULL,
    invoice_id BIGINT NULL,
    payment_id BIGINT NULL,
    account_id BIGINT NULL,
    amount DECIMAL(15, 2) NOT NULL,
    refunded_amount DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    currency CHAR(3) NOT NULL DEFAULT 'INR',
    payment_method VARCHAR(80) NOT NULL,
    transaction_reference VARCHAR(120) NULL,
    income_date DATE NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'PAID',
    ledger_transaction_id BIGINT NULL,
    attachment_path VARCHAR(500) NULL,
    notes TEXT NULL,
    created_by BIGINT NULL,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_income_number UNIQUE (income_number),
    CONSTRAINT uk_income_payment_id UNIQUE (payment_id),
    CONSTRAINT fk_income_org FOREIGN KEY (organization_id) REFERENCES organizations (id) ON DELETE SET NULL,
    CONSTRAINT fk_income_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE SET NULL,
    CONSTRAINT fk_income_invoice FOREIGN KEY (invoice_id) REFERENCES invoices (id) ON DELETE SET NULL,
    CONSTRAINT fk_income_payment FOREIGN KEY (payment_id) REFERENCES payments (id) ON DELETE CASCADE,
    CONSTRAINT fk_income_account FOREIGN KEY (account_id) REFERENCES financial_accounts (id) ON DELETE SET NULL,
    CONSTRAINT fk_income_txn FOREIGN KEY (ledger_transaction_id) REFERENCES financial_transactions (id) ON DELETE SET NULL,
    CONSTRAINT fk_income_created_by FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_income_date_status ON income_records (income_date, status);
CREATE INDEX idx_income_project ON income_records (project_id);

CREATE TABLE expense_records (
    id BIGINT NOT NULL AUTO_INCREMENT,
    expense_number VARCHAR(50) NOT NULL,
    legacy_expense_id BIGINT NULL,
    category_code VARCHAR(60) NOT NULL,
    title VARCHAR(200) NOT NULL,
    vendor_name VARCHAR(160) NULL,
    vendor_invoice_no VARCHAR(100) NULL,
    project_id BIGINT NULL,
    provider_name VARCHAR(120) NULL,
    service_type VARCHAR(80) NULL,
    expense_date DATE NOT NULL,
    due_date DATE NULL,
    amount DECIMAL(15, 2) NOT NULL,
    paid_amount DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    currency CHAR(3) NOT NULL DEFAULT 'INR',
    payment_status VARCHAR(24) NOT NULL DEFAULT 'UNPAID',
    approval_status VARCHAR(24) NOT NULL DEFAULT 'DRAFT',
    is_recurring BOOLEAN NOT NULL DEFAULT FALSE,
    recurrence_cycle VARCHAR(24) NULL,
    next_renewal_date DATE NULL,
    payment_account_id BIGINT NULL,
    payment_method VARCHAR(80) NULL,
    accrual_txn_id BIGINT NULL,
    payment_txn_id BIGINT NULL,
    approved_by BIGINT NULL,
    approved_at DATETIME(6) NULL,
    notes TEXT NULL,
    created_by BIGINT NULL,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_exp_rec_number UNIQUE (expense_number),
    CONSTRAINT uk_exp_rec_legacy UNIQUE (legacy_expense_id),
    CONSTRAINT fk_exp_rec_legacy FOREIGN KEY (legacy_expense_id) REFERENCES expenses (id) ON DELETE CASCADE,
    CONSTRAINT fk_exp_rec_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE SET NULL,
    CONSTRAINT fk_exp_rec_pay_acc FOREIGN KEY (payment_account_id) REFERENCES financial_accounts (id) ON DELETE SET NULL,
    CONSTRAINT fk_exp_rec_accrual_txn FOREIGN KEY (accrual_txn_id) REFERENCES financial_transactions (id) ON DELETE SET NULL,
    CONSTRAINT fk_exp_rec_pay_txn FOREIGN KEY (payment_txn_id) REFERENCES financial_transactions (id) ON DELETE SET NULL,
    CONSTRAINT fk_exp_rec_approved_by FOREIGN KEY (approved_by) REFERENCES users (id) ON DELETE SET NULL,
    CONSTRAINT fk_exp_rec_created_by FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_exp_rec_cat_date ON expense_records (category_code, expense_date);
CREATE INDEX idx_exp_rec_status ON expense_records (approval_status, payment_status);
CREATE INDEX idx_exp_rec_renewal ON expense_records (next_renewal_date);

CREATE TABLE employee_compensation (
    id BIGINT NOT NULL AUTO_INCREMENT,
    employee_id BIGINT NOT NULL,
    base_salary DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    default_allowances DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    default_deductions DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    currency CHAR(3) NOT NULL DEFAULT 'INR',
    effective_from DATE NOT NULL,
    bank_account_masked VARCHAR(60) NULL,
    notes VARCHAR(500) NULL,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_emp_comp_user UNIQUE (employee_id),
    CONSTRAINT fk_emp_comp_user FOREIGN KEY (employee_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE payroll_records (
    id BIGINT NOT NULL AUTO_INCREMENT,
    payroll_code VARCHAR(50) NOT NULL,
    employee_id BIGINT NOT NULL,
    pay_month VARCHAR(7) NOT NULL,
    base_salary DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    bonus DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    allowances DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    deductions DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    net_pay DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    currency CHAR(3) NOT NULL DEFAULT 'INR',
    payment_status VARCHAR(24) NOT NULL DEFAULT 'PENDING',
    payment_date DATE NULL,
    payment_account_id BIGINT NULL,
    payment_method VARCHAR(80) NULL,
    transaction_reference VARCHAR(120) NULL,
    project_id BIGINT NULL,
    accrual_txn_id BIGINT NULL,
    payment_txn_id BIGINT NULL,
    notes VARCHAR(500) NULL,
    created_by BIGINT NULL,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_payroll_code UNIQUE (payroll_code),
    CONSTRAINT uk_payroll_emp_month UNIQUE (employee_id, pay_month),
    CONSTRAINT fk_payroll_emp FOREIGN KEY (employee_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_payroll_acc FOREIGN KEY (payment_account_id) REFERENCES financial_accounts (id) ON DELETE SET NULL,
    CONSTRAINT fk_payroll_proj FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE SET NULL,
    CONSTRAINT fk_payroll_accrual_txn FOREIGN KEY (accrual_txn_id) REFERENCES financial_transactions (id) ON DELETE SET NULL,
    CONSTRAINT fk_payroll_pay_txn FOREIGN KEY (payment_txn_id) REFERENCES financial_transactions (id) ON DELETE SET NULL,
    CONSTRAINT fk_payroll_created_by FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_payroll_month_status ON payroll_records (pay_month, payment_status);

CREATE TABLE financial_budgets (
    id BIGINT NOT NULL AUTO_INCREMENT,
    budget_code VARCHAR(50) NOT NULL,
    name VARCHAR(150) NOT NULL,
    budget_type VARCHAR(40) NOT NULL,
    category_code VARCHAR(60) NULL,
    period_key VARCHAR(20) NOT NULL,
    project_id BIGINT NULL,
    allocated_amount DECIMAL(15, 2) NOT NULL,
    warning_threshold_pct INT NOT NULL DEFAULT 80,
    currency CHAR(3) NOT NULL DEFAULT 'INR',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    notes VARCHAR(500) NULL,
    created_by BIGINT NULL,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_fin_budget_code UNIQUE (budget_code),
    CONSTRAINT fk_fin_budget_proj FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE,
    CONSTRAINT fk_fin_budget_created_by FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_fin_budget_type_period ON financial_budgets (budget_type, period_key);

CREATE TABLE financial_attachments (
    id BIGINT NOT NULL AUTO_INCREMENT,
    entity_type VARCHAR(40) NOT NULL,
    entity_id BIGINT NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    content_type VARCHAR(120) NOT NULL,
    file_size BIGINT NOT NULL,
    storage_path VARCHAR(500) NOT NULL,
    uploaded_by BIGINT NULL,
    created_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_fin_att_user FOREIGN KEY (uploaded_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_fin_att_entity ON financial_attachments (entity_type, entity_id);

CREATE TABLE financial_reconciliations (
    id BIGINT NOT NULL AUTO_INCREMENT,
    account_id BIGINT NOT NULL,
    statement_date DATE NOT NULL,
    statement_balance DECIMAL(15, 2) NOT NULL,
    book_balance DECIMAL(15, 2) NOT NULL,
    variance_amount DECIMAL(15, 2) NOT NULL,
    status VARCHAR(24) NOT NULL,
    notes VARCHAR(500) NULL,
    reconciled_by BIGINT NULL,
    created_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_fin_rec_account FOREIGN KEY (account_id) REFERENCES financial_accounts (id) ON DELETE CASCADE,
    CONSTRAINT fk_fin_rec_user FOREIGN KEY (reconciled_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE financial_audit_logs (
    id BIGINT NOT NULL AUTO_INCREMENT,
    actor_user_id BIGINT NULL,
    action VARCHAR(80) NOT NULL,
    entity_type VARCHAR(60) NOT NULL,
    entity_id VARCHAR(80) NULL,
    before_json TEXT NULL,
    after_json TEXT NULL,
    ip_address VARCHAR(64) NULL,
    created_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_fin_audit_actor FOREIGN KEY (actor_user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_fin_audit_entity_created ON financial_audit_logs (entity_type, created_at);

INSERT INTO permissions (code, description, created_at, updated_at) VALUES
('finance:read', 'View company financial overview, ledger, P&L, cash flow, and reports', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('finance:write', 'Create income, expenses, accounts, transfers, payroll, and budgets', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('finance:approve', 'Approve expenses, execute reversals, and disburse payroll', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('finance:audit', 'View immutable financial audit logs and reconciliations', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6));

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
JOIN permissions p ON p.code IN ('finance:read', 'finance:write', 'finance:approve', 'finance:audit')
WHERE r.code = 'ADMIN';
