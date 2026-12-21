ALTER TABLE attendance_records ADD COLUMN late_permission_id BIGINT NULL;
ALTER TABLE attendance_records ADD COLUMN working_minutes BIGINT NULL;
ALTER TABLE attendance_records ADD COLUMN check_in_ip VARCHAR(64) NULL;
ALTER TABLE attendance_records ADD COLUMN attendance_notes VARCHAR(500) NULL;

CREATE INDEX idx_attendance_records_work_date ON attendance_records (work_date);

CREATE TABLE office_attendance_policies (
    id BIGINT NOT NULL,
    office_start_time VARCHAR(10) NOT NULL,
    strict_cutoff_time VARCHAR(10) NOT NULL,
    late_starts_time VARCHAR(10) NOT NULL,
    office_end_time VARCHAR(10) NOT NULL,
    timezone VARCHAR(64) NOT NULL DEFAULT 'Asia/Kolkata',
    working_days_csv VARCHAR(120) NOT NULL DEFAULT 'MONDAY,TUESDAY,WEDNESDAY,THURSDAY,FRIDAY',
    holidays_csv TEXT NULL,
    updated_by BIGINT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_office_policy_updated_by FOREIGN KEY (updated_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO office_attendance_policies (
    id, office_start_time, strict_cutoff_time, late_starts_time, office_end_time,
    timezone, working_days_csv, holidays_csv, updated_at
) VALUES (
    1, '10:00', '10:00', '10:01', '17:00',
    'Asia/Kolkata', 'MONDAY,TUESDAY,WEDNESDAY,THURSDAY,FRIDAY', '', CURRENT_TIMESTAMP(6)
);

CREATE TABLE employee_late_login_permissions (
    id BIGINT NOT NULL AUTO_INCREMENT,
    employee_id BIGINT NOT NULL,
    attendance_date DATE NOT NULL,
    approval_status VARCHAR(24) NOT NULL DEFAULT 'PENDING',
    requested_login_at DATETIME(6) NULL,
    approved_by_admin_id BIGINT NULL,
    approval_reason VARCHAR(500) NULL,
    approved_at DATETIME(6) NULL,
    expires_at DATETIME(6) NULL,
    revoked_at DATETIME(6) NULL,
    revoked_by_admin_id BIGINT NULL,
    revoked_reason VARCHAR(500) NULL,
    used_at DATETIME(6) NULL,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_late_perm_employee FOREIGN KEY (employee_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_late_perm_approved_by FOREIGN KEY (approved_by_admin_id) REFERENCES users (id) ON DELETE SET NULL,
    CONSTRAINT fk_late_perm_revoked_by FOREIGN KEY (revoked_by_admin_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_late_perm_emp_date ON employee_late_login_permissions (employee_id, attendance_date);
CREATE INDEX idx_late_perm_status_date ON employee_late_login_permissions (approval_status, attendance_date);

ALTER TABLE attendance_records
    ADD CONSTRAINT fk_attendance_late_perm
        FOREIGN KEY (late_permission_id) REFERENCES employee_late_login_permissions (id) ON DELETE SET NULL;

CREATE TABLE employee_login_attempts (
    id BIGINT NOT NULL AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    email VARCHAR(255) NOT NULL,
    employee_code VARCHAR(40) NULL,
    attempted_at DATETIME(6) NOT NULL,
    attendance_date DATE NOT NULL,
    outcome VARCHAR(32) NOT NULL,
    rejection_reason VARCHAR(64) NULL,
    late_permission_id BIGINT NULL,
    ip_address VARCHAR(64) NULL,
    device_info VARCHAR(500) NULL,
    created_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_login_attempt_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_login_attempt_perm FOREIGN KEY (late_permission_id) REFERENCES employee_late_login_permissions (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_login_attempts_user_date ON employee_login_attempts (user_id, attendance_date);
CREATE INDEX idx_login_attempts_outcome_date ON employee_login_attempts (outcome, attendance_date);

CREATE TABLE attendance_audit_logs (
    id BIGINT NOT NULL AUTO_INCREMENT,
    employee_id BIGINT NOT NULL,
    actor_user_id BIGINT NULL,
    attendance_id BIGINT NULL,
    permission_id BIGINT NULL,
    action VARCHAR(64) NOT NULL,
    details_json TEXT NULL,
    ip_address VARCHAR(64) NULL,
    created_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_att_audit_employee FOREIGN KEY (employee_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_att_audit_actor FOREIGN KEY (actor_user_id) REFERENCES users (id) ON DELETE SET NULL,
    CONSTRAINT fk_att_audit_record FOREIGN KEY (attendance_id) REFERENCES attendance_records (id) ON DELETE SET NULL,
    CONSTRAINT fk_att_audit_perm FOREIGN KEY (permission_id) REFERENCES employee_late_login_permissions (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_att_audit_emp_created ON attendance_audit_logs (employee_id, created_at);

INSERT INTO permissions (code, description, created_at, updated_at) VALUES
('attendance:manage', 'Monitor employee attendance and approve or revoke late logins', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6));

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
JOIN permissions p ON p.code = 'attendance:manage'
WHERE r.code = 'ADMIN';
