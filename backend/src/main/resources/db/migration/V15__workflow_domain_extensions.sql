-- Phase 3: Complete IT company workflow schema extensions.
-- Adds departments, designations, teams, project requests, project status history,
-- task progress/reviews/attachments, client-PM messaging, client feedback, and expenses.

CREATE TABLE departments (
    id BIGINT NOT NULL AUTO_INCREMENT,
    name VARCHAR(120) NOT NULL,
    code VARCHAR(40) NOT NULL,
    head_user_id BIGINT NULL,
    description TEXT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_departments_name UNIQUE (name),
    CONSTRAINT uk_departments_code UNIQUE (code),
    CONSTRAINT fk_departments_head FOREIGN KEY (head_user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE designations (
    id BIGINT NOT NULL AUTO_INCREMENT,
    name VARCHAR(120) NOT NULL,
    department_id BIGINT NULL,
    level_label VARCHAR(60) NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_designations_name UNIQUE (name),
    CONSTRAINT fk_designations_dept FOREIGN KEY (department_id) REFERENCES departments (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE teams (
    id BIGINT NOT NULL AUTO_INCREMENT,
    name VARCHAR(120) NOT NULL,
    department_id BIGINT NULL,
    leader_id BIGINT NULL,
    description TEXT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_teams_name UNIQUE (name),
    CONSTRAINT fk_teams_dept FOREIGN KEY (department_id) REFERENCES departments (id) ON DELETE SET NULL,
    CONSTRAINT fk_teams_leader FOREIGN KEY (leader_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE team_members (
    id BIGINT NOT NULL AUTO_INCREMENT,
    team_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,
    role_in_team VARCHAR(60) NOT NULL DEFAULT 'MEMBER',
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_team_member UNIQUE (team_id, user_id),
    CONSTRAINT fk_team_members_team FOREIGN KEY (team_id) REFERENCES teams (id) ON DELETE CASCADE,
    CONSTRAINT fk_team_members_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE project_requests (
    id BIGINT NOT NULL AUTO_INCREMENT,
    request_code VARCHAR(50) NOT NULL,
    organization_id BIGINT NOT NULL,
    requested_by_id BIGINT NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    required_services_json TEXT NULL,
    budget_amount DECIMAL(14, 2) NULL,
    currency VARCHAR(10) NOT NULL DEFAULT 'INR',
    expected_deadline DATE NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    review_notes TEXT NULL,
    reviewed_by_id BIGINT NULL,
    reviewed_at DATETIME(6) NULL,
    created_project_id BIGINT NULL,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_project_requests_code UNIQUE (request_code),
    CONSTRAINT fk_project_requests_org FOREIGN KEY (organization_id) REFERENCES organizations (id) ON DELETE CASCADE,
    CONSTRAINT fk_project_requests_requester FOREIGN KEY (requested_by_id) REFERENCES users (id) ON DELETE SET NULL,
    CONSTRAINT fk_project_requests_reviewer FOREIGN KEY (reviewed_by_id) REFERENCES users (id) ON DELETE SET NULL,
    CONSTRAINT fk_project_requests_project FOREIGN KEY (created_project_id) REFERENCES projects (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_project_requests_org_status ON project_requests (organization_id, status);
CREATE INDEX idx_project_requests_status ON project_requests (status);

ALTER TABLE documents ADD COLUMN project_request_id BIGINT NULL;
ALTER TABLE documents ADD CONSTRAINT fk_documents_project_request FOREIGN KEY (project_request_id) REFERENCES project_requests (id) ON DELETE SET NULL;
CREATE INDEX idx_documents_project_request ON documents (project_request_id);

ALTER TABLE projects ADD COLUMN budget_amount DECIMAL(14, 2) NULL;
ALTER TABLE projects ADD COLUMN currency VARCHAR(10) NOT NULL DEFAULT 'INR';
ALTER TABLE projects ADD COLUMN requirements_text TEXT NULL;
ALTER TABLE projects ADD COLUMN project_request_id BIGINT NULL;
ALTER TABLE projects ADD COLUMN completed_at DATETIME(6) NULL;
ALTER TABLE projects ADD COLUMN verified_by_id BIGINT NULL;
ALTER TABLE projects ADD COLUMN client_confirmed_at DATETIME(6) NULL;
ALTER TABLE projects ADD COLUMN client_confirmed_by_id BIGINT NULL;
ALTER TABLE projects ADD CONSTRAINT fk_projects_request FOREIGN KEY (project_request_id) REFERENCES project_requests (id) ON DELETE SET NULL;
ALTER TABLE projects ADD CONSTRAINT fk_projects_verifier FOREIGN KEY (verified_by_id) REFERENCES users (id) ON DELETE SET NULL;
ALTER TABLE projects ADD CONSTRAINT fk_projects_client_confirmer FOREIGN KEY (client_confirmed_by_id) REFERENCES users (id) ON DELETE SET NULL;

CREATE TABLE project_status_history (
    id BIGINT NOT NULL AUTO_INCREMENT,
    project_id BIGINT NOT NULL,
    from_status VARCHAR(30) NULL,
    to_status VARCHAR(30) NOT NULL,
    changed_by_id BIGINT NULL,
    note TEXT NULL,
    changed_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_project_status_history_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE,
    CONSTRAINT fk_project_status_history_actor FOREIGN KEY (changed_by_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_project_status_history_project ON project_status_history (project_id, changed_at);

ALTER TABLE tasks ADD COLUMN progress_percent INT NOT NULL DEFAULT 0;
ALTER TABLE tasks ADD COLUMN created_by_id BIGINT NULL;
ALTER TABLE tasks ADD COLUMN reviewer_id BIGINT NULL;
ALTER TABLE tasks ADD COLUMN submitted_at DATETIME(6) NULL;
ALTER TABLE tasks ADD COLUMN reviewed_at DATETIME(6) NULL;
ALTER TABLE tasks ADD COLUMN review_feedback TEXT NULL;
ALTER TABLE tasks ADD CONSTRAINT fk_tasks_creator FOREIGN KEY (created_by_id) REFERENCES users (id) ON DELETE SET NULL;
ALTER TABLE tasks ADD CONSTRAINT fk_tasks_reviewer FOREIGN KEY (reviewer_id) REFERENCES users (id) ON DELETE SET NULL;

CREATE TABLE task_attachments (
    id BIGINT NOT NULL AUTO_INCREMENT,
    task_id BIGINT NOT NULL,
    uploaded_by_id BIGINT NULL,
    file_name VARCHAR(255) NOT NULL,
    storage_key VARCHAR(500) NOT NULL,
    mime_type VARCHAR(120) NULL,
    file_size_bytes BIGINT NULL,
    attachment_type VARCHAR(40) NOT NULL DEFAULT 'WORK_SUBMISSION',
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_task_attachments_task FOREIGN KEY (task_id) REFERENCES tasks (id) ON DELETE CASCADE,
    CONSTRAINT fk_task_attachments_uploader FOREIGN KEY (uploaded_by_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_task_attachments_task ON task_attachments (task_id);

CREATE TABLE task_reviews (
    id BIGINT NOT NULL AUTO_INCREMENT,
    task_id BIGINT NOT NULL,
    reviewer_id BIGINT NULL,
    submitted_by_id BIGINT NULL,
    decision VARCHAR(30) NOT NULL,
    feedback TEXT NULL,
    created_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_task_reviews_task FOREIGN KEY (task_id) REFERENCES tasks (id) ON DELETE CASCADE,
    CONSTRAINT fk_task_reviews_reviewer FOREIGN KEY (reviewer_id) REFERENCES users (id) ON DELETE SET NULL,
    CONSTRAINT fk_task_reviews_submitter FOREIGN KEY (submitted_by_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_task_reviews_task ON task_reviews (task_id, created_at);

CREATE TABLE project_messages (
    id BIGINT NOT NULL AUTO_INCREMENT,
    project_id BIGINT NOT NULL,
    sender_id BIGINT NULL,
    sender_role VARCHAR(40) NOT NULL,
    body TEXT NOT NULL,
    attachment_document_id BIGINT NULL,
    visibility_scope VARCHAR(30) NOT NULL DEFAULT 'CLIENT_VISIBLE',
    created_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_project_messages_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE,
    CONSTRAINT fk_project_messages_sender FOREIGN KEY (sender_id) REFERENCES users (id) ON DELETE SET NULL,
    CONSTRAINT fk_project_messages_doc FOREIGN KEY (attachment_document_id) REFERENCES documents (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_project_messages_project ON project_messages (project_id, created_at);

CREATE TABLE client_feedback (
    id BIGINT NOT NULL AUTO_INCREMENT,
    project_id BIGINT NOT NULL,
    organization_id BIGINT NOT NULL,
    submitted_by_id BIGINT NULL,
    rating INT NULL,
    feedback_type VARCHAR(40) NOT NULL DEFAULT 'GENERAL',
    comment TEXT NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'OPEN',
    handled_by_id BIGINT NULL,
    handled_at DATETIME(6) NULL,
    resolution_note TEXT NULL,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_client_feedback_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE,
    CONSTRAINT fk_client_feedback_org FOREIGN KEY (organization_id) REFERENCES organizations (id) ON DELETE CASCADE,
    CONSTRAINT fk_client_feedback_submitter FOREIGN KEY (submitted_by_id) REFERENCES users (id) ON DELETE SET NULL,
    CONSTRAINT fk_client_feedback_handler FOREIGN KEY (handled_by_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_client_feedback_project ON client_feedback (project_id, status);

CREATE TABLE expenses (
    id BIGINT NOT NULL AUTO_INCREMENT,
    expense_code VARCHAR(50) NOT NULL,
    project_id BIGINT NULL,
    category VARCHAR(60) NOT NULL,
    title VARCHAR(200) NOT NULL,
    amount DECIMAL(14, 2) NOT NULL,
    currency VARCHAR(10) NOT NULL DEFAULT 'INR',
    expense_date DATE NOT NULL,
    recorded_by_id BIGINT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'RECORDED',
    notes TEXT NULL,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_expenses_code UNIQUE (expense_code),
    CONSTRAINT fk_expenses_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE SET NULL,
    CONSTRAINT fk_expenses_recorder FOREIGN KEY (recorded_by_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_expenses_project ON expenses (project_id);
CREATE INDEX idx_expenses_date ON expenses (expense_date);

-- Add new granular permissions for Phase 3-8 workflows
INSERT INTO permissions (code, description, created_at, updated_at) VALUES
('departments:read', 'Read company departments and designations', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('departments:write', 'Create and update departments and designations', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('teams:read', 'Read company teams and workloads', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('teams:write', 'Create and update teams and team members', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('project_requests:read', 'Read client project requests', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('project_requests:write', 'Review, approve, and reject client project requests', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('expenses:read', 'Read company and project expenses', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('expenses:write', 'Record and manage expenses', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('client.requests:read', 'Read own client project requests', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('client.requests:write', 'Submit client project requests', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('client.messages:read', 'Read and send client-PM project messages', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6));

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r JOIN permissions p ON p.code IN (
    'departments:read', 'departments:write', 'teams:read', 'teams:write',
    'project_requests:read', 'project_requests:write', 'expenses:read', 'expenses:write'
) WHERE r.code = 'ADMIN';

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r JOIN permissions p ON p.code IN (
    'departments:read', 'teams:read', 'project_requests:read'
) WHERE r.code = 'PROJECT_MANAGER';

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r JOIN permissions p ON p.code IN (
    'client.requests:read', 'client.requests:write', 'client.messages:read'
) WHERE r.code = 'CLIENT';
