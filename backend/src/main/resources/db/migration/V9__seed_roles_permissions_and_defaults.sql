-- Seed structural RBAC roles, frontend-aligned permissions, and singleton settings defaults.
-- No fake production metrics or customer records are seeded here.

INSERT INTO roles (code, name, description, portal_scope, created_at, updated_at) VALUES
('SUPER_ADMIN', 'Super Admin', 'Full platform administration and governance across all modules.', 'ADMIN', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('ADMIN', 'Admin', 'Operations and business administration across CRM, delivery, billing, and users.', 'ADMIN', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('SALES_MANAGER', 'Sales Manager', 'Manages enquiries, leads, contacts, organizations, opportunities, quotations, and sales reports.', 'ADMIN', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('PROJECT_MANAGER', 'Project Manager', 'Manages delivery projects, milestones, tasks, team directory, documents, and delivery reports.', 'ADMIN', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('DEVELOPER', 'Developer', 'Staff delivery member accessing assigned projects, tasks, documents, and support.', 'ADMIN', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('EMPLOYEE', 'Employee', 'Internal employee workspace user accessing assigned projects, tasks, team, and documents.', 'EMPLOYEE', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('CLIENT', 'Client', 'External client portal user scoped strictly to their organization and client-visible records.', 'CLIENT', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6));

INSERT INTO permissions (code, description, created_at, updated_at) VALUES
('*', 'Wildcard full access', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('admin:access', 'Access admin portal', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('crm:read', 'Read CRM records', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('crm:write', 'Create and update CRM records', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('enquiries:read', 'Read inbound enquiries', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('opportunities:read', 'Read opportunities and pipeline', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('quotations:read', 'Read sales quotations', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('quotations:write', 'Create, update, and send quotations', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('clients:read', 'Read client organizations and contracts', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('clients:write', 'Create and update client organizations and contacts', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('projects:read', 'Read projects and milestones', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('projects:write', 'Create and update projects, milestones, and documents', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('tasks:read', 'Read tasks and comments', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('tasks:write', 'Create, assign, and update tasks', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('team:read', 'Read internal team directory', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('documents:read', 'Read authorized documents', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('support:read', 'Read support tickets', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('support:write', 'Reply, assign, and update support tickets', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('billing:read', 'Read invoices and payments', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('billing:write', 'Create invoices and record verified payments', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('reports:read', 'Read reports and analytics', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('users:read', 'Read users and roles', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('users:write', 'Create and update users', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('settings:read', 'Read organization and platform settings', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('settings:write', 'Update organization and platform settings', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('employee:access', 'Access employee portal', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('attendance:read', 'Read personal attendance records', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('leave:read', 'Read personal leave requests', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('client:access', 'Access client portal', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('client.projects:read', 'Read client-visible projects and milestones', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('client.documents:read', 'Read client-visible deliverables and documents', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('client.billing:read', 'Read client quotations, contracts, and invoices', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('client.approvals:read', 'Read and act on client deliverable approvals', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('client.support:read', 'Read and create client support tickets', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6));

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r JOIN permissions p ON p.code = '*'
WHERE r.code = 'SUPER_ADMIN';

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r JOIN permissions p ON p.code IN (
    'admin:access', 'crm:read', 'crm:write', 'enquiries:read', 'opportunities:read',
    'quotations:read', 'quotations:write', 'clients:read', 'clients:write',
    'projects:read', 'projects:write', 'tasks:read', 'tasks:write', 'team:read',
    'documents:read', 'support:read', 'support:write', 'billing:read', 'billing:write',
    'reports:read', 'users:read', 'users:write', 'settings:read', 'settings:write'
) WHERE r.code = 'ADMIN';

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r JOIN permissions p ON p.code IN (
    'admin:access', 'crm:read', 'crm:write', 'enquiries:read', 'opportunities:read',
    'quotations:read', 'quotations:write', 'clients:read', 'clients:write',
    'documents:read', 'billing:read', 'reports:read'
) WHERE r.code = 'SALES_MANAGER';

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r JOIN permissions p ON p.code IN (
    'admin:access', 'clients:read', 'projects:read', 'projects:write',
    'tasks:read', 'tasks:write', 'team:read', 'documents:read',
    'support:read', 'support:write', 'reports:read'
) WHERE r.code = 'PROJECT_MANAGER';

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r JOIN permissions p ON p.code IN (
    'admin:access', 'projects:read', 'tasks:read', 'tasks:write',
    'team:read', 'documents:read', 'support:read'
) WHERE r.code = 'DEVELOPER';

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r JOIN permissions p ON p.code IN (
    'employee:access', 'projects:read', 'tasks:read', 'tasks:write',
    'team:read', 'documents:read', 'attendance:read', 'leave:read'
) WHERE r.code = 'EMPLOYEE';

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r JOIN permissions p ON p.code IN (
    'client:access', 'client.projects:read', 'client.documents:read',
    'client.billing:read', 'client.approvals:read', 'client.support:read'
) WHERE r.code = 'CLIENT';

INSERT INTO organization_settings (
    id, company_name, legal_name, support_email, support_phone, website_url,
    default_timezone, default_currency, gst_or_tax_id, business_address, updated_at
) VALUES (
    1, 'Friendship', 'Friendship IT Services & Consulting Pvt. Ltd.',
    'support@friendship.local', NULL, 'http://localhost:5173',
    'Asia/Kolkata', 'INR', NULL, 'Pune, Maharashtra, India', CURRENT_TIMESTAMP(6)
);

INSERT INTO notification_settings (
    id, digest_frequency, escalation_email, enable_email_notifications,
    enable_in_app_notifications, notify_on_new_enquiry, notify_on_quotation_approval,
    notify_on_support_escalation, notify_on_invoice_overdue, updated_at
) VALUES (
    1, 'DAILY', 'ops@friendship.local', TRUE, TRUE, TRUE, TRUE, TRUE, TRUE, CURRENT_TIMESTAMP(6)
);

INSERT INTO cms_settings (
    id, site_title, meta_description, announcement_banner_enabled,
    announcement_banner_text, maintenance_mode, updated_at
) VALUES (
    1, 'Friendship — Building Strong Connections Through Technology',
    'IT Services & IT Consulting platform for startups, SMEs, and growing businesses.',
    FALSE, NULL, FALSE, CURRENT_TIMESTAMP(6)
);
