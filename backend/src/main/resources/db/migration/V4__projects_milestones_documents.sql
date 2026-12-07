CREATE TABLE projects (
    id BIGINT NOT NULL AUTO_INCREMENT,
    code VARCHAR(40) NOT NULL,
    name VARCHAR(200) NOT NULL,
    organization_id BIGINT NOT NULL,
    owner_id BIGINT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'PLANNING',
    start_date DATE NULL,
    target_end_date DATE NULL,
    progress_percent INT NOT NULL DEFAULT 0,
    summary TEXT NULL,
    internal_notes TEXT NULL,
    deleted_at DATETIME(6) NULL,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_projects_code UNIQUE (code),
    CONSTRAINT fk_projects_org FOREIGN KEY (organization_id) REFERENCES organizations (id) ON DELETE RESTRICT,
    CONSTRAINT fk_projects_owner FOREIGN KEY (owner_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_projects_org ON projects (organization_id);
CREATE INDEX idx_projects_status ON projects (status);

CREATE TABLE project_members (
    id BIGINT NOT NULL AUTO_INCREMENT,
    project_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,
    role_label VARCHAR(80) NOT NULL DEFAULT 'Contributor',
    created_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_project_member UNIQUE (project_id, user_id),
    CONSTRAINT fk_project_members_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE,
    CONSTRAINT fk_project_members_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE milestones (
    id BIGINT NOT NULL AUTO_INCREMENT,
    project_id BIGINT NOT NULL,
    title VARCHAR(200) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'PLANNED',
    due_date DATE NULL,
    progress_percent INT NOT NULL DEFAULT 0,
    visibility_scope VARCHAR(30) NOT NULL DEFAULT 'INTERNAL_ONLY',
    deliverable_summary TEXT NULL,
    internal_notes TEXT NULL,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_milestones_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_milestones_project_vis ON milestones (project_id, visibility_scope);

CREATE TABLE documents (
    id BIGINT NOT NULL AUTO_INCREMENT,
    project_id BIGINT NULL,
    milestone_id BIGINT NULL,
    organization_id BIGINT NULL,
    uploaded_by_id BIGINT NULL,
    title VARCHAR(200) NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    storage_key VARCHAR(500) NULL,
    category VARCHAR(60) NOT NULL DEFAULT 'DELIVERABLE',
    version VARCHAR(30) NOT NULL DEFAULT '1.0',
    mime_type VARCHAR(120) NULL,
    file_size_bytes BIGINT NULL,
    file_size_label VARCHAR(40) NULL,
    visibility_scope VARCHAR(30) NOT NULL DEFAULT 'INTERNAL_ONLY',
    description TEXT NULL,
    internal_notes TEXT NULL,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_documents_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE SET NULL,
    CONSTRAINT fk_documents_milestone FOREIGN KEY (milestone_id) REFERENCES milestones (id) ON DELETE SET NULL,
    CONSTRAINT fk_documents_org FOREIGN KEY (organization_id) REFERENCES organizations (id) ON DELETE SET NULL,
    CONSTRAINT fk_documents_uploader FOREIGN KEY (uploaded_by_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_documents_project_vis ON documents (project_id, visibility_scope);
CREATE INDEX idx_documents_org_vis ON documents (organization_id, visibility_scope);

CREATE TABLE project_activities (
    id BIGINT NOT NULL AUTO_INCREMENT,
    project_id BIGINT NOT NULL,
    actor_id BIGINT NULL,
    actor_name VARCHAR(150) NULL,
    action VARCHAR(80) NOT NULL,
    summary TEXT NOT NULL,
    visibility_scope VARCHAR(30) NOT NULL DEFAULT 'INTERNAL_ONLY',
    created_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_project_activities_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE,
    CONSTRAINT fk_project_activities_actor FOREIGN KEY (actor_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE deliverable_approvals (
    id BIGINT NOT NULL AUTO_INCREMENT,
    reference_code VARCHAR(50) NOT NULL,
    project_id BIGINT NOT NULL,
    milestone_id BIGINT NULL,
    organization_id BIGINT NOT NULL,
    title VARCHAR(200) NOT NULL,
    category VARCHAR(60) NOT NULL DEFAULT 'DELIVERABLE',
    summary TEXT NULL,
    deliverables_text TEXT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    due_date DATE NULL,
    decided_at DATETIME(6) NULL,
    decided_by_id BIGINT NULL,
    client_comment TEXT NULL,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_approvals_ref UNIQUE (reference_code),
    CONSTRAINT fk_approvals_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE,
    CONSTRAINT fk_approvals_milestone FOREIGN KEY (milestone_id) REFERENCES milestones (id) ON DELETE SET NULL,
    CONSTRAINT fk_approvals_org FOREIGN KEY (organization_id) REFERENCES organizations (id) ON DELETE CASCADE,
    CONSTRAINT fk_approvals_decider FOREIGN KEY (decided_by_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
