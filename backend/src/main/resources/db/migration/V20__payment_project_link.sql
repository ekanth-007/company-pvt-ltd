ALTER TABLE payments ADD COLUMN project_id BIGINT NULL;
ALTER TABLE payments ADD CONSTRAINT fk_payments_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE SET NULL;
CREATE INDEX idx_payments_project ON payments (project_id);
