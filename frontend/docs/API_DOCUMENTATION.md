# Friendship — API Integration Contract Template

Exact endpoints are not known yet. This document lists the contract needed from the separate backend. Do not invent paths or request/response payloads.

## Configuration
`VITE_API_BASE_URL` — example local origin `http://localhost:8080/api`. This is a placeholder configuration, not a confirmed endpoint.

## Contract groups required
1. Auth: sign-in, sign-out, current user, refresh/session, password recovery
2. Public website: published services/content, enquiry submission, career listing/application
3. CRM: enquiries, leads, contacts, organizations, opportunities, activities
4. Sales: quotations, quotation items, approvals, quotation status
5. Clients: client organization and contacts
6. Projects: project list/detail, milestones, progress, deliverables
7. Tasks: list/detail/create/update/assign/status/comments
8. Team: employee directory/profile
9. Documents: metadata, upload, download, access control
10. Support: tickets, messages, assignment, status
11. Billing: invoices, payments, receipts
12. Reports: dashboard metrics and report datasets
13. Settings: users, roles, permissions, organization preferences
14. Notifications: list, unread count, mark read

## Each endpoint contract must specify
HTTP method and path; auth requirement; required role/permission; query parameters; request schema; response schema; pagination; error schema; validation errors; idempotency/retry rules; rate limits; file size/type limits; audit behavior.

## Axios requirements
Centralized instance, configured base URL and timeout, approved auth behavior, consistent error normalization, no token logging, separate 401/403 handling.

## Financial rules
Amounts, taxes, discounts, totals, balances and payment status must be backend-returned. Frontend formats and displays only.

## Contract onboarding checklist
- [ ] Receive OpenAPI/Swagger file
- [ ] Confirm auth/session design
- [ ] Confirm pagination and sorting
- [ ] Confirm error/validation format
- [ ] Confirm file storage/upload contract
- [ ] Confirm permission payload
- [ ] Map API operations to feature services
- [ ] Add contract-based tests
