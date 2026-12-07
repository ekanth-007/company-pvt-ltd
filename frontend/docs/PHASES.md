# Friendship — Detailed 10-Phase Development Specification

This is the execution contract for Antigravity. Work sequentially. A phase is not complete until its acceptance gate passes and `TASKS.md` is updated. Do not skip ahead.

## Phase 1 — Frontend foundation and design system

### Build
- Vite + React + JavaScript (JS/JSX only)
- React Router route tree
- Tailwind design tokens and global typography
- shadcn/ui/Radix-based accessible primitives where useful
- Shared buttons, inputs, selects, textareas, cards, badges, dialogs, drawers, tabs, tables, pagination, skeletons, alerts, toasts, empty and error states
- Public, admin, employee and client layout shells
- Axios client configured through `VITE_API_BASE_URL`
- TanStack Query provider and query-key conventions
- Error boundary, 404 and unauthorized/session-expired states
- ESLint, Vitest and test setup
- `.env.example`, `.gitignore`, README setup instructions

### Routes/layout foundations
- Public layout
- Admin layout
- Employee layout
- Client layout
- Portal authentication route placeholders only until API contract exists

### Acceptance gate
- Install and dev server work
- Production build passes
- All layout shells render
- Responsive navigation primitives work
- Shared components have keyboard focus states
- No secrets or backend implementation in frontend

## Phase 2 — Complete public corporate website

### Routes
`/`, `/about`, `/services`, `/services/:slug`, `/it-consulting`, `/industries`, `/technologies`, `/portfolio`, `/case-studies`, `/case-studies/:slug`, `/pricing`, `/blog`, `/blog/:slug`, `/careers`, `/careers/:slug`, `/contact`, `/faq`, `/privacy`, `/terms`.

### Pages and functionality
- Home: hero, positioning, service highlights, process, industries, selected work, CTA
- About: company story, mission, values, approach, team section only with approved facts
- Services: service categories and detail navigation
- Service detail: problem, capabilities, process, deliverables, FAQ and enquiry CTA
- IT consulting: discovery, architecture, modernization and advisory offerings
- Industries: industry cards and relevant solution narratives
- Technologies: technology categories; do not imply certifications or partnerships without proof
- Portfolio/case studies: reusable listing/detail templates; sample content clearly labelled until approved
- Pricing: engagement models and scope disclaimers; no invented binding prices
- Blog: listing, categories, search and article detail
- Careers: role listing and detail; application UI only when API contract exists
- Contact: validated enquiry form with submission/loading/success/error states
- FAQ, privacy and terms: reviewed content placeholders must not be published as legal advice
- SEO metadata, social sharing metadata, semantic headings and accessible image text

### Acceptance gate
All listed routes render completed responsive pages, all navigation links work, forms validate, and no placeholder pages remain in Phase 2 routes.

## Phase 3 — Authentication and portal shells

### Build
- Sign-in page
- Forgot-password and reset-password screens only to the extent supported by backend contract
- Session bootstrap/current-user loading
- Sign-out
- Session-expired and unauthorized pages
- Role-aware navigation for SUPER_ADMIN, ADMIN, SALES_MANAGER, PROJECT_MANAGER, DEVELOPER, EMPLOYEE and CLIENT
- Admin, employee and client dashboards' structural shells
- Profile menu and notification entry point
- Route-level UX guards based on returned session/profile

### Security rules
- Never treat local storage role values as authority.
- Never implement authorization solely in React.
- Do not invent login or password-reset endpoints.
- Confirm token/cookie strategy with backend owner.

### Acceptance gate
Session states are handled; 401 and 403 are distinct; protected content does not flash before session bootstrap; role navigation is based on backend-provided profile/permissions.

## Phase 4 — Admin dashboard and CRM

### Dashboard
- KPI cards for enquiries, leads, pipeline, active projects and support workload where API supports them
- Trend charts and recent activity
- Date filters and loading/empty/error states
- No hardcoded production metrics

### CRM modules
- Enquiries: list, detail, source, service interest, priority, owner and status
- Leads: list, detail, qualification, owner, status and conversion action if API supports it
- Contacts: searchable directory and detail
- Organizations: company profile and related contacts/opportunities/projects
- Opportunities: value displayed from backend, stage, owner, expected close date
- Sales pipeline: Kanban/list views, stage filters and drag/drop only if mutation API supports it
- Activities: calls, emails, meetings, WhatsApp, tasks and notes as supported
- Search, filters, pagination, sorting and export only when API supports them

### Suggested UI status vocabulary
Enquiry/lead: NEW, ASSIGNED, CONTACTED, QUALIFIED, UNQUALIFIED, NURTURING, CONVERTED, LOST. Opportunity: NEW, CONTACTED, DISCOVERY, QUALIFIED, PROPOSAL, NEGOTIATION, WON, LOST. Confirm actual backend enums.

### Acceptance gate
CRM lists/details/forms have complete states; mutations use documented APIs; query invalidation works; no unsupported actions are presented as working.

## Phase 5 — Sales, quotations and client management

### Build
- Quotation list, detail, create/edit form and printable preview
- Client and organization directory/detail
- Quotation line-item editor using backend-defined fields
- Version/status history where API supports it
- Approval and send/share UI only where API supports it
- Contract metadata and document viewer
- Client contacts and relationship summary

### Financial integrity
The backend calculates and returns subtotal, discounts, taxes, totals, currency, balances and payment status. Frontend may format and display values but must not become the source of truth.

### Acceptance gate
Quotation data maps to the approved API contract; financial values are server-returned; preview is responsive/printable; client data is scoped by backend.

## Phase 6 — Project delivery, milestones and tasks

### Projects
- Project list, filters and detail
- Project overview, status, owner, client, dates and team
- Milestone timeline and progress
- Project activity feed
- Project documents and deliverables

### Tasks
- List, Kanban and calendar-style views where useful
- Task detail, description, priority, status, assignee, due date and project relation
- Create/edit/assign forms where APIs permit
- Comments and activity history
- Blocked and overdue indicators
- Search, filters and pagination

### Suggested status vocabulary
Projects: PLANNING, ACTIVE, ON_HOLD, COMPLETED, CLOSED, CANCELLED. Tasks: TODO, IN_PROGRESS, IN_REVIEW, TESTING, BLOCKED, DONE. Confirm backend enums.

### Acceptance gate
Project/task routes are complete; task actions follow returned permissions; dates are consistently formatted; client-visible information is separated from internal notes.

## Phase 7 — Employee portal

### Build
- Employee dashboard with assigned workload and upcoming due dates
- My Projects and project detail views
- My Tasks with filters and status updates
- Team directory and employee profile
- Documents relevant to employee's permissions
- Attendance and leave request interfaces only if backend endpoints and policy rules are documented
- Notification center and profile settings

### Acceptance gate
Employee views display only API-authorized records; all forms have server-error handling; attendance/leave controls are not falsely presented as operational without backend support.

## Phase 8 — Client portal

### Build
- Client dashboard
- Organization and project switcher if user has multiple projects
- Project overview and milestone progress
- Deliverables and shared documents
- Quotation and contract views
- Invoice and payment status views
- Approval request and feedback workflows
- Support ticket create/list/detail/reply
- Client profile and notification preferences

### Privacy requirements
- Never display internal notes, internal-only documents, private employee profiles, internal project comments or staff-only activity.
- Render only fields explicitly returned for client access by backend APIs.
- Do not infer client permission from route or hidden buttons.

### Acceptance gate
Every client route has loading/empty/error/permission states; internal data is not rendered; approval and feedback outcomes are server-confirmed.

## Phase 9 — Support, billing, reports and notifications

### Support
- Ticket list, filters, detail, conversation/replies, priority and status
- Staff assignment controls only for permitted roles
- Client-facing and internal notes must be visually and data-model separated

### Billing
- Invoice list/detail, due date, currency, server-returned amount and status
- Payment records and receipt metadata
- Download/print UI only when supported by backend
- Never collect or store payment card data in this frontend unless a separately approved payment-provider flow is integrated

### Reports and analytics
- Sales, enquiry, project, task, support and finance report views as available from APIs
- Date filters, chart/table views and accessible summaries
- Export only when supported
- Show source period and data freshness where available

### Notifications
- Notification list, unread indicator, mark-read action and navigation to related record if API supports it

### Acceptance gate
All displayed numbers are server-sourced; report filters work; support privacy boundaries are respected; notification states refresh correctly.

## Phase 10 — Settings, QA, security review and deployment readiness

### Settings
- User management
- Role and permission views
- Organization settings
- Profile and preferences
- Notification settings
- Public website content settings only if CMS APIs exist

### QA
- Unit tests for utilities and validation
- Component tests for forms, tables and navigation
- E2E tests for visitor enquiry, authentication, role landing, CRM, project/task and client portal journeys where backend is available
- Responsive checks at mobile/tablet/desktop
- Keyboard and screen-reader-oriented checks
- Session expiry, 401, 403, network failure and server validation scenarios
- Build and lint checks

### Deployment readiness
- Environment variables documented
- API base URL configured per environment
- CORS and authentication strategy coordinated with backend
- No secrets in Vite variables
- Production build verified
- README deployment and handover updated
- Known limitations and API dependencies documented

### Final acceptance gate
All approved routes and workflows are complete, tests/build pass, security boundaries are documented, and there are no unreviewed placeholders or fake production claims.
