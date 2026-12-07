# Friendship — Deployment Readiness & Backend Handover Guide

> **Platform:** Friendship — IT Services & IT Consulting Platform Frontend  
> **Stack:** Vite 5 · React 18 · JavaScript (ES2022+) · Tailwind CSS · Radix UI · TanStack Query v5 · Axios · React Hook Form · Zod  
> **Scope:** Phases 1–10 Frontend Complete (awaiting approved Spring Boot OpenAPI contract for live backend integration)

---

## 1. Environment Variables Per Environment

All frontend configuration is read from Vite `VITE_*` variables. **Never store secrets, private keys, database passwords, JWT signing keys, or OAuth client secrets in `VITE_*` variables**, because Vite inlines every `VITE_*` variable into the static client bundle.

### 1.1 Core Runtime Variables

| Variable                | Local Dev (API)             | Local Dev (Mock UI Mode)    | Staging                                      | Production                           | Purpose                                                                                                   |
| ----------------------- | --------------------------- | --------------------------- | -------------------------------------------- | ------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| `VITE_API_BASE_URL`     | `http://localhost:8080/api` | `http://localhost:8080/api` | `https://staging-api.friendship.example/api` | `https://api.friendship.example/api` | Base URL used by `src/services/api/http.js` (`getApiBaseUrl()` strips trailing slashes).                  |
| `VITE_ENABLE_DEV_MOCKS` | `false`                     | `true`                      | `false`                                      | `false`                              | Explicit opt-in for in-memory development fixtures only. **Must remain `false` in Staging & Production.** |

> [!CAUTION]
> Never deploy with `VITE_ENABLE_DEV_MOCKS=true`. When `VITE_ENABLE_DEV_MOCKS` is `false` and an endpoint variable is blank, modules cleanly render an explicit `API_CONTRACT_PENDING` / unconfigured state instead of fabricating production data.

### 1.2 Optional Module Endpoint Variables (`VITE_*_ENDPOINT`)

The frontend never invents unapproved backend routes. Leave each variable blank until the Spring Boot OpenAPI/Swagger contract confirms the exact path (relative to `VITE_API_BASE_URL`, or absolute origin URL if required):

#### Phase 2 & 3 — Public Website & Authentication

- `VITE_PUBLIC_ENQUIRY_ENDPOINT` — Public contact/enquiry submission (`ContactPage`)
- `VITE_AUTH_SIGNIN_ENDPOINT` — Portal sign-in (`SignInPage`)
- `VITE_AUTH_SIGNOUT_ENDPOINT` — Session sign-out (`PortalShell`, `SignInPage`)
- `VITE_AUTH_ME_ENDPOINT` — Current-user session bootstrap & profile/roles/permissions (`AuthProvider`)
- `VITE_AUTH_FORGOT_PASSWORD_ENDPOINT` — Password recovery request (`ForgotPasswordPage`)
- `VITE_AUTH_RESET_PASSWORD_ENDPOINT` — Password reset confirmation (`ResetPasswordPage`)

#### Phase 4 — Admin Dashboard & CRM

- `VITE_ADMIN_DASHBOARD_ENDPOINT` — Admin KPI cards, trends, and recent activity
- `VITE_CRM_ENQUIRIES_ENDPOINT` — Enquiries list, detail, assignment, status, and lead conversion
- `VITE_CRM_LEADS_ENDPOINT` — Leads list, detail, qualification, and conversion
- `VITE_CRM_CONTACTS_ENDPOINT` — Contacts directory and detail
- `VITE_CRM_ORGANIZATIONS_ENDPOINT` — Organizations directory, detail, and related records
- `VITE_CRM_ACTIVITIES_ENDPOINT` — Calls, emails, meetings, WhatsApp, tasks, and notes timeline
- `VITE_CRM_OPPORTUNITIES_ENDPOINT` — Opportunities list, detail, and pipeline stage actions

#### Phase 5 — Sales, Quotations & Client Management

- `VITE_SALES_QUOTATIONS_ENDPOINT` — Quotations list/detail/create/edit, line items, status/approvals, server totals
- `VITE_CLIENTS_ENDPOINT` — Client organizations directory and detail
- `VITE_CONTRACTS_ENDPOINT` — Contract metadata and document viewer

#### Phase 6 — Project Delivery, Milestones & Tasks

- `VITE_PROJECTS_ENDPOINT` — Projects list/detail, milestones, activity feed, visibility-scoped items
- `VITE_DOCUMENTS_ENDPOINT` — Project documents/deliverables metadata, upload, download
- `VITE_TASKS_ENDPOINT` — Tasks list/Kanban/calendar, detail, assignment, status, comments

#### Phase 7 — Employee Portal

- `VITE_EMPLOYEE_DASHBOARD_ENDPOINT` — Assigned workload summary & upcoming due dates
- `VITE_EMPLOYEE_PROJECTS_ENDPOINT` — Projects assigned to the authenticated employee
- `VITE_EMPLOYEE_TASKS_ENDPOINT` — Employee tasks & permitted status/comment updates
- `VITE_TEAM_ENDPOINT` — Staff/team directory (`TeamDirectoryPage`)
- `VITE_EMPLOYEE_DOCUMENTS_ENDPOINT` — Employee-authorized documents
- `VITE_EMPLOYEE_ATTENDANCE_ENDPOINT` — Attendance tracking (renders policy-pending notice until approved)
- `VITE_EMPLOYEE_LEAVE_ENDPOINT` — Leave requests (renders policy-pending notice until approved)
- `VITE_EMPLOYEE_PROFILE_ENDPOINT` — Employee profile & notification preferences
- `VITE_EMPLOYEE_NOTIFICATIONS_ENDPOINT` — Employee notification center (also falls back to `VITE_NOTIFICATIONS_ENDPOINT` if set)

#### Phase 8 — Client Portal

- `VITE_CLIENT_DASHBOARD_ENDPOINT` — Client-visible summary and org/project switcher data
- `VITE_CLIENT_PROJECTS_ENDPOINT` — Client-scoped projects and client-visible milestones
- `VITE_CLIENT_DOCUMENTS_ENDPOINT` — Shared deliverables & download authorization
- `VITE_CLIENT_NOTIFICATIONS_ENDPOINT` — Client notification center
- `VITE_CLIENT_PROFILE_ENDPOINT` — Client profile & preferences
- `VITE_CLIENT_QUOTATIONS_ENDPOINT` — Client-visible quotations
- `VITE_CLIENT_CONTRACTS_ENDPOINT` — Client-visible contracts
- `VITE_CLIENT_INVOICES_ENDPOINT` — Client invoices & server-returned payment status
- `VITE_CLIENT_APPROVALS_ENDPOINT` — Client deliverable approval & feedback submissions
- `VITE_CLIENT_SUPPORT_ENDPOINT` — Client-visible support tickets and replies

#### Phase 9 — Support, Billing, Reports & Admin Notifications

- `VITE_SUPPORT_TICKETS_ENDPOINT` — Staff support queue, client replies, and internal staff notes
- `VITE_BILLING_INVOICES_ENDPOINT` — Admin invoices list/detail and receipt metadata
- `VITE_BILLING_PAYMENTS_ENDPOINT` — Server-returned payment records
- `VITE_REPORTS_ENDPOINT` — Sales, enquiry, delivery, support, and finance report datasets
- `VITE_ADMIN_NOTIFICATIONS_ENDPOINT` — Admin notification list, unread state, and mark-read actions

#### Phase 10 — Settings, User Management & Roles

- `VITE_USERS_ENDPOINT` — User management directory, invite/create, edit, status updates
- `VITE_ROLES_ENDPOINT` — Role definitions & permission matrix
- `VITE_ORG_SETTINGS_ENDPOINT` — Organization configuration & defaults
- `VITE_NOTIFICATION_SETTINGS_ENDPOINT` — Platform notification rules & escalation defaults
- `VITE_CMS_SETTINGS_ENDPOINT` — Public website content/banner/maintenance settings (if CMS API exists)
- `VITE_ADMIN_PROFILE_ENDPOINT` — Signed-in admin profile & personal notification preferences

---

## 2. CORS & Spring Boot Authentication Strategy

### 2.1 Centralized Axios Client Configuration

Defined in `src/services/api/http.js`:

- `withCredentials: true` is enabled by default so Spring Boot **HttpOnly, Secure, SameSite cookies** (session cookies or HttpOnly JWT cookies) are automatically transmitted on cross-origin/same-site API calls.
- `timeout: 15000` (15 seconds).
- Default headers: `Accept: application/json`, `Content-Type: application/json`.
- Error normalization (`normalizeApiError`) strips Axios `config` and request `headers`, preventing accidental exposure of auth headers or cookies in UI logs or error states.

### 2.2 Spring Boot Coordination Requirements

1. **Cookie-Based Session / HttpOnly JWT (Recommended):**
   - Issue `HttpOnly; Secure; SameSite=Lax` (or `SameSite=None; Secure` if frontend and API are on distinct domains) cookies from the Spring Boot auth controller.
   - Avoid returning long-lived raw tokens for `localStorage` persistence; the frontend intentionally does **not** store tokens or roles in `localStorage`/`sessionStorage`.
2. **CORS Policy on Spring Boot:**
   - `allowCredentials(true)` **must** be paired with explicit allowed origins (never `*`), e.g.:
     - Local dev: `http://localhost:5173`, `http://127.0.0.1:5173`
     - Staging: `https://staging.friendship.example`
     - Production: `https://friendship.example`
   - Expose `X-Session-Expired` header via `exposedHeaders` if using header-based session expiry signaling (`Access-Control-Expose-Headers: X-Session-Expired`).
   - Allow methods `GET, POST, PUT, PATCH, DELETE, OPTIONS` and standard headers (`Content-Type`, `Accept`, `X-XSRF-TOKEN` if CSRF token cookie is enabled).
3. **Distinct 401 vs `SESSION_EXPIRED` vs 403 Semantics:**
   - `401 Unauthorized` (unauthenticated): Redirects active sessions to `/auth/sign-in` and clears TanStack Query caches.
   - `401` with `data.code === 'SESSION_EXPIRED' | 'TOKEN_EXPIRED'`, header `x-session-expired: true`, or message containing `"session expired"` / `"token expired"`: Clears caches and routes to `/session-expired`.
   - `403 Forbidden`: Authenticated user lacks permission; routes to `/unauthorized` without logging the user out.
4. **Validation Error Contract (`400` / `422`):**
   - Return `{ code, message, fieldErrors: { fieldName: "Error message" } }` so React Hook Form mutations map `fieldErrors` directly onto accessible form inputs (`aria-invalid="true"`).

---

## 3. Security Boundaries

1. **Zero Secrets in Frontend Bundle:**
   - No API secrets, private keys, signing keys, or credentials exist in `src/` or `.env.example`.
   - Verified by automated QA test suite (`src/tests/qaSecurityAndUtils.test.jsx`).
2. **Backend-Authoritative RBAC & Session Verification:**
   - `RouteGuard` (`src/features/auth/components/RouteGuard.jsx`) and `getPortalNavigation()` (`src/lib/constants/navigation.js`) provide UX gating and loading skeletons (preventing protected content flash before `/auth/me` bootstrap resolves).
   - Role/permission checks in React are **never** a security boundary. Spring Security / Spring Boot endpoints must authorize every request using the authenticated server session.
   - Dev-mock sessions (`devMockSessionUser`) exist strictly in memory when `VITE_ENABLE_DEV_MOCKS=true` and are never written to `localStorage` or `sessionStorage`.
3. **Client-Visible Data Isolation:**
   - Client portal endpoints (`VITE_CLIENT_*`) must only return records scoped to the client's authenticated organization(s) and tagged `CLIENT_VISIBLE`.
   - Staff-only fields (`internalNotes`, `INTERNAL_ONLY` task comments/activity, private employee records, internal support notes) must never be returned by client APIs or rendered in `/client/*` views.
4. **Backend-Calculated Financials:**
   - All quotation subtotals, discounts, tax breakdowns, grand totals, invoice amounts, balances, and payment statuses are backend-returned.
   - `formatCurrencyDisplay()` in `src/lib/utils/formatters.js` is strictly display-only; no payment card numbers or sensitive PCI data are collected or stored in this frontend.

---

## 4. Complete API Contract Dependencies (Phases 2–10)

| Phase | Domain                     | Required Backend Contract & Operations                                                                                                                                                                       | Expected Frontend Env Var(s)                                                                                                                                                                                                                                                                                                                      |
| ----- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2     | Public Website             | Submit public enquiry (`POST`), optional published CMS/careers feed                                                                                                                                          | `VITE_PUBLIC_ENQUIRY_ENDPOINT`                                                                                                                                                                                                                                                                                                                    |
| 3     | Auth & Session             | Sign-in (`POST`), sign-out (`POST`), current user profile/roles/permissions (`GET`), forgot/reset password (`POST`)                                                                                          | `VITE_AUTH_SIGNIN_ENDPOINT`, `VITE_AUTH_SIGNOUT_ENDPOINT`, `VITE_AUTH_ME_ENDPOINT`, `VITE_AUTH_FORGOT_PASSWORD_ENDPOINT`, `VITE_AUTH_RESET_PASSWORD_ENDPOINT`                                                                                                                                                                                     |
| 4     | Admin & CRM                | Dashboard KPIs/trends/activity (`GET`); Enquiries, Leads, Contacts, Organizations, Opportunities, Activities CRUD/status/conversion/pagination                                                               | `VITE_ADMIN_DASHBOARD_ENDPOINT`, `VITE_CRM_ENQUIRIES_ENDPOINT`, `VITE_CRM_LEADS_ENDPOINT`, `VITE_CRM_CONTACTS_ENDPOINT`, `VITE_CRM_ORGANIZATIONS_ENDPOINT`, `VITE_CRM_ACTIVITIES_ENDPOINT`, `VITE_CRM_OPPORTUNITIES_ENDPOINT`                                                                                                                     |
| 5     | Sales & Clients            | Quotations list/detail/create/edit/approve/send with server totals; Client org directory/detail; Contracts metadata/viewer                                                                                   | `VITE_SALES_QUOTATIONS_ENDPOINT`, `VITE_CLIENTS_ENDPOINT`, `VITE_CONTRACTS_ENDPOINT`                                                                                                                                                                                                                                                              |
| 6     | Projects & Tasks           | Projects list/detail/milestones/activity (`GET`/`POST`/`PATCH`); Documents metadata/upload/download with visibility scope; Tasks list/Kanban/calendar/create/edit/assign/status/comments                     | `VITE_PROJECTS_ENDPOINT`, `VITE_DOCUMENTS_ENDPOINT`, `VITE_TASKS_ENDPOINT`                                                                                                                                                                                                                                                                        |
| 7     | Employee Portal            | Employee dashboard, assigned projects/tasks, team directory, documents, profile, notifications, optional policy-backed attendance/leave                                                                      | `VITE_EMPLOYEE_DASHBOARD_ENDPOINT`, `VITE_EMPLOYEE_PROJECTS_ENDPOINT`, `VITE_EMPLOYEE_TASKS_ENDPOINT`, `VITE_TEAM_ENDPOINT`, `VITE_EMPLOYEE_DOCUMENTS_ENDPOINT`, `VITE_EMPLOYEE_ATTENDANCE_ENDPOINT`, `VITE_EMPLOYEE_LEAVE_ENDPOINT`, `VITE_EMPLOYEE_PROFILE_ENDPOINT`, `VITE_EMPLOYEE_NOTIFICATIONS_ENDPOINT`                                    |
| 8     | Client Portal              | Client-scoped dashboard, projects/milestones, shared deliverables + download URLs, client quotations/contracts/invoices, approvals/feedback (`POST`), support tickets (`GET`/`POST`), notifications, profile | `VITE_CLIENT_DASHBOARD_ENDPOINT`, `VITE_CLIENT_PROJECTS_ENDPOINT`, `VITE_CLIENT_DOCUMENTS_ENDPOINT`, `VITE_CLIENT_NOTIFICATIONS_ENDPOINT`, `VITE_CLIENT_PROFILE_ENDPOINT`, `VITE_CLIENT_QUOTATIONS_ENDPOINT`, `VITE_CLIENT_CONTRACTS_ENDPOINT`, `VITE_CLIENT_INVOICES_ENDPOINT`, `VITE_CLIENT_APPROVALS_ENDPOINT`, `VITE_CLIENT_SUPPORT_ENDPOINT` |
| 9     | Support, Billing & Reports | Support ticket queue/replies/internal notes/assignment; Invoices, payments, receipt download; Report datasets & exports; Admin notifications                                                                 | `VITE_SUPPORT_TICKETS_ENDPOINT`, `VITE_BILLING_INVOICES_ENDPOINT`, `VITE_BILLING_PAYMENTS_ENDPOINT`, `VITE_REPORTS_ENDPOINT`, `VITE_ADMIN_NOTIFICATIONS_ENDPOINT`                                                                                                                                                                                 |
| 10    | Settings & Governance      | Users CRUD/invite/status; Roles/permissions matrix; Org settings; Notification settings; Optional CMS settings; Admin profile                                                                                | `VITE_USERS_ENDPOINT`, `VITE_ROLES_ENDPOINT`, `VITE_ORG_SETTINGS_ENDPOINT`, `VITE_NOTIFICATION_SETTINGS_ENDPOINT`, `VITE_CMS_SETTINGS_ENDPOINT`, `VITE_ADMIN_PROFILE_ENDPOINT`                                                                                                                                                                    |

---

## 5. Known Limitations

1. **Pending Spring Boot OpenAPI Contract:** Exact REST paths, pagination query keys, enum codes, and DTO schemas are not finalized yet. Until configured via `VITE_*_ENDPOINT` env vars, protected modules surface `API_CONTRACT_PENDING` alerts rather than guessing endpoints.
2. **In-Memory Dev Mock Persistence:** When `VITE_ENABLE_DEV_MOCKS=true`, auth sessions and mutations are kept strictly in JavaScript memory (`devMockSessionUser` and module stores) so `localStorage` is never treated as auth authority. A full page reload resets the mock session.
3. **Policy-Gated HR & CMS Features:** Employee Attendance, Employee Leave Requests, and Public Website CMS controls remain capability-gated until backend HR policies and CMS contracts are approved.
4. **File Upload / Receipt / Binary Downloads:** Printable previews work via browser print styles, while binary document downloads and receipt PDFs rely on backend-provided signed/authorized URLs.
5. **Client-Side SPA Hosting Requirement:** Deploying the built `dist/` bundle requires SPA fallback routing (`index.html` for unknown paths) on Nginx, CloudFront, or Spring Boot static resource handlers so deep links (`/admin/projects/prj-201`, `/client/billing`) resolve properly.

---

## 6. Deployment & Handover Checklist

- [ ] Confirm `VITE_ENABLE_DEV_MOCKS=false` in staging and production build pipelines.
- [ ] Populate `VITE_API_BASE_URL` and all approved `VITE_*_ENDPOINT` values from the Spring Boot OpenAPI specification.
- [ ] Verify Spring Boot CORS `allowedOrigins` and `allowCredentials(true)` match deployed frontend origin(s).
- [ ] Confirm HttpOnly session/JWT cookie attributes (`Secure`, `SameSite`) and `401` / `SESSION_EXPIRED` / `403` / `fieldErrors` payloads match `src/services/api/http.js`.
- [ ] Configure web server / CDN SPA fallback to `index.html` and set `Cache-Control: no-cache` on `index.html` with immutable caching on `/assets/*`.
- [ ] Run full pre-release verification:
  - `npm run lint`
  - `npm run format:check`
  - `npm run test`
  - `npm run build`
  - `VITE_ENABLE_DEV_MOCKS=true npm run test:e2e` (against local dev/preview server)
- [ ] Perform post-deploy smoke test against staging backend: visitor enquiry, staff/client login, 401/403 separation, quotation server totals, and client portal data boundary.
