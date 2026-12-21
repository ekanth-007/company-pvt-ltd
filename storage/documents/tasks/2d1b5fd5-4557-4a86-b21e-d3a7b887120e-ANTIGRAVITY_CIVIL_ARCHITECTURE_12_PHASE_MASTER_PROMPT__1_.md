# Antigravity Master Prompt
## Civil & Architecture Management System — 12-Phase Implementation

> **Instruction to Antigravity:** Act as the senior software architect, UI/UX designer, backend engineer, frontend engineer, database engineer, QA engineer, and DevOps engineer for this project. Build a real, maintainable, secure application. Do not stop at planning, mockups, or pseudocode. Inspect the existing workspace first, preserve existing work, and implement the project incrementally with complete code and verifiable tests.

---

## Project overview

Build a **single-company Civil & Architecture Management System** with:

- A public company website built with **React.js**.
- A separate administration dashboard built with **Flutter Web**.
- A shared **Java Spring Boot** backend exposing versioned REST APIs.
- **MySQL** as the primary operational database.
- **PostgreSQL** only for a clearly justified separate workload, if required. Do not duplicate the same business data in both databases.
- Secure authentication and authorization using **Spring Security**, JWT, and optional OAuth 2.0 / OpenID Connect.
- A client portal for clients to view their own projects and approved project information.

The system should support company profile and website content, services, architecture and construction projects, enquiries, quotations, clients, employees, project assignments, site progress, inspections, issues, documents, invoices, payments, reports, notifications, and audit logs.

### Technology decisions

| Area | Required technology |
|---|---|
| Public website | React.js |
| Admin dashboard | Flutter Web (Dart) |
| Backend | Java + Spring Boot |
| API | REST, `/api/v1` |
| Primary database | MySQL |
| Optional reporting database | PostgreSQL, only with documented justification |
| ORM | Spring Data JPA + Hibernate |
| Security | Spring Security |
| Authentication | JWT access/refresh tokens; OAuth 2.0/OIDC provider if configured |
| Password hashing | BCrypt or another Spring Security approved password encoder |
| Build | Maven |
| Backend tests | JUnit 5, Mockito, Spring Boot Test |
| API documentation | OpenAPI |
| Source control | Git |

Inspect the existing repository and environment before choosing exact dependency versions. Use mutually compatible, currently supported versions and record them. Do not invent version numbers or overwrite an existing working setup without inspection.

### Product assumptions

- Initial release is for one civil and architecture company, not a multi-tenant SaaS.
- The platform has a public website, an internal admin application, and client-facing access.
- MySQL is the system of record for operational business data.
- PostgreSQL is not mandatory merely because it was requested; if both databases are used, define exact ownership, integration, consistency, backup, and failure-handling rules.
- Admin dashboard is Flutter Web, not a Flutter mobile app.
- React.js is used for the public website. Do not replace either frontend with the other.

If a decision materially affects the architecture and is not specified, document it as an open question and ask the user rather than silently inventing a business rule.

---

# PHASE 01 — Project Requirements (PRD)

## Objective
Define the business scope, actors, modules, workflows, requirements, constraints, and acceptance criteria before implementation.

## Required documentation
Create these files:

```text
documentation/phase-01-prd/
├── PRD.md
├── Functional-Requirements.md
├── Non-Functional-Requirements.md
├── User-Roles-and-Permissions.md
├── Business-Workflows.md
├── Data-and-Validation-Rules.md
└── Acceptance-Criteria.md
```

## Functional scope

### Public website (React.js)
- Home page
- About company
- Services
- Projects listing and project details
- Architecture and construction project categories
- Project gallery
- Team
- Testimonials
- Blog/news
- Contact form
- Project enquiry / request a quotation
- Login entry for client portal

### Admin dashboard (Flutter Web)
- Dashboard and business summary
- User, role, and permission management
- Client management
- Employee management
- Project management and assignments
- Project milestones
- Construction/site progress updates
- Site inspections and issue tracking
- Project images and document management
- Quotations and quotation items
- Invoices and invoice items
- Payment records
- Reports
- Public website content management
- Notifications
- Activity/audit logs
- System settings

### Client portal
- Secure sign-in
- View only the client's own projects
- View project details and approved progress updates
- View permitted project photos and milestones
- Download documents the client is authorized to access
- View quotations, invoices, and payment status
- Submit project questions or requests

## User roles
Define and document permissions for:
- `SUPER_ADMIN`
- `ADMIN`
- `PROJECT_MANAGER`
- `SITE_ENGINEER`
- `ARCHITECT`
- `ACCOUNTANT`
- `EMPLOYEE`
- `CLIENT`

Client isolation is mandatory. A client must never access another client's data. Define permissions per action and resource, not only per screen.

## Business workflow
1. Visitor submits a project enquiry.
2. Authorized staff review and follow up.
3. Staff prepare a quotation.
4. Quotation is shared with the prospective client and its status is tracked.
5. On approval, staff create a project and associate the client.
6. A project manager and team members are assigned.
7. Site engineers submit progress updates, inspection reports, photos, and issues.
8. Authorized staff create invoices and record payments.
9. Project milestones and project status are updated.
10. Project is completed and closed; client feedback may be collected.

Define allowed statuses and transitions, validation, rejection, cancellation, and audit requirements.

## Acceptance
All requirements are documented, roles are mapped to permissions, workflows are clear, and open questions are listed. Do not start Phase 02 until the user approves Phase 01.

---

# PHASE 02 — System Architecture

## Objective
Design the end-to-end architecture and document how the two frontends, backend, databases, and file storage communicate.

## Required documentation

```text
documentation/phase-02-architecture/
├── SYSTEM-ARCHITECTURE.md
├── BACKEND-ARCHITECTURE.md
├── FRONTEND-ARCHITECTURE.md
├── DATABASE-ARCHITECTURE.md
├── SECURITY-ARCHITECTURE.md
├── DEPLOYMENT-ARCHITECTURE.md
└── diagrams/
    ├── system-context.mmd
    ├── container-diagram.mmd
    ├── authentication-flow.mmd
    └── project-workflow.mmd
```

## Architecture requirements
- Start with a modular monolith Spring Boot backend. Do not introduce microservices without a demonstrated need.
- Keep clear module boundaries and layered code.
- React and Flutter communicate with the same documented REST API.
- Define API versioning, validation, pagination, sorting, filtering, and standard error responses.
- Define database ownership. MySQL is primary. Add PostgreSQL only for a separately owned reporting/analytics workload if approved.
- Define private file storage, authorization-checked downloads, and backup strategy.
- Define local, staging, and production environments.
- Document logging, monitoring, health checks, failure handling, and recovery.
- Include Mermaid source for architecture and sequence diagrams.

## Acceptance
Architecture decisions, diagrams, database ownership, security flows, and deployment topology are documented and reviewed before implementation.

---

# PHASE 03 — UI/UX Design

## Objective
Create a consistent, accessible, responsive design system and implement the foundational UI in both frontends.

## Required documentation and design assets

```text
documentation/phase-03-ui-ux/
├── DESIGN-SYSTEM.md
├── PUBLIC-WEBSITE-SCREENS.md
├── ADMIN-DASHBOARD-SCREENS.md
├── USER-FLOWS.md
├── RESPONSIVE-BEHAVIOR.md
└── ACCESSIBILITY.md
```

## React public website screens
- Home
- About
- Services
- Projects
- Project details
- Gallery
- Team
- Testimonials
- Blog listing and article
- Contact
- Enquiry form
- Client login entry

## Flutter Web admin screens
- Login
- Main dashboard
- Projects list / create / edit / details
- Clients list / create / edit / details
- Employees list / create / edit / details
- Project assignments
- Progress updates
- Inspections and issues
- Documents and gallery
- Quotations
- Invoices
- Payments
- Reports
- Users, roles, permissions
- Content management
- Notifications
- Settings and audit logs

## Design rules
- Use a professional civil engineering and architecture visual identity.
- Establish design tokens for colors, typography, spacing, radius, elevation, and breakpoints.
- Build reusable components.
- Support desktop, tablet, and mobile browser layouts.
- Provide accessible labels, keyboard navigation, visible focus, contrast, and validation feedback.
- Every screen must include loading, empty, error, and success states where relevant.
- Do not use decorative controls that do not work.

## Implementation
Create the React and Flutter design foundations, application shells, navigation, reusable controls, and representative screens. Connect data in later phases.

## Acceptance
The design system and all primary screen layouts are implemented and responsive. Confirm navigation and component behavior.

---

# PHASE 04 — Database Design

## Objective
Design and implement the relational schema, migrations, constraints, indexes, and seed data.

## Required documentation

```text
documentation/phase-04-database/
├── DATABASE-DESIGN.md
├── ER-DIAGRAM.md
├── DATA-DICTIONARY.md
├── INDEX-AND-CONSTRAINTS.md
├── MIGRATION-STRATEGY.md
└── BACKUP-RESTORE.md
```

## Entities to assess
At minimum, assess:
- users
- roles
- permissions
- user_roles
- role_permissions
- clients
- employees
- projects
- project_assignments
- project_milestones
- progress_updates
- site_inspections
- project_issues
- project_documents
- project_images
- enquiries
- quotations
- quotation_items
- invoices
- invoice_items
- payments
- notifications
- activity_logs
- services
- blog_posts
- testimonials
- website_settings

Add or remove tables based on approved requirements. Define primary keys, foreign keys, unique constraints, indexes, nullability, data types, created/updated timestamps, and deletion strategy.

## Database rules
- Use Flyway or Liquibase consistently; do not mix migration tools.
- Never rely on Hibernate `ddl-auto=update` in production. Prefer schema validation.
- Use transactions for related writes.
- Use decimal types for money; never floating point.
- Store timestamps consistently in UTC.
- Define status values and referential integrity.
- Include development-only seed data.
- Document backup, restore, retention, and migration rollback limitations.
- If PostgreSQL is used, define the exact reporting data pipeline and how stale or unavailable reporting data is handled.

## Acceptance
A clean database can be created from migrations, constraints work, seed data loads, and schema matches the entity model.

---

# PHASE 05 — Spring Boot Backend

## Objective
Implement the complete backend with real, compilable Java code.

## Required modules
1. Authentication
2. User management
3. Role and permission management
4. Client management
5. Employee management
6. Project management
7. Project assignments
8. Milestones
9. Construction progress
10. Site inspections
11. Project issue tracking
12. Document and image management
13. Enquiry management
14. Quotation management
15. Invoice management
16. Payment records
17. Notifications
18. Reports
19. Website content management
20. Audit logging

## Suggested package layout

```text
backend/src/main/java/<base-package>/
├── config/
├── controller/
├── dto/
│   ├── request/
│   └── response/
├── entity/
├── enums/
├── exception/
├── mapper/
├── repository/
├── security/
├── service/
│   └── impl/
├── validation/
└── audit/
```

## Backend implementation requirements
- Complete Maven configuration and application entry point.
- Entity and repository code.
- DTOs and mapping.
- Service interfaces and implementations.
- REST controllers.
- Bean Validation.
- Global exception handling.
- Consistent response and error format.
- Pagination, sorting, and filtering.
- Transaction boundaries.
- Database migrations.
- File upload and download services.
- Audit events for sensitive actions.
- OpenAPI configuration.
- Health endpoints.
- Configuration separated by environment.

Do not expose JPA entities directly from controllers. Do not place business logic in controllers. Do not leave required methods as TODOs or empty stubs.

## Acceptance
Backend builds successfully, migrations run, implemented endpoints behave as documented, and automated backend tests pass.

---

# PHASE 06 — Authentication & Authorization

## Objective
Implement secure identity, authentication, authorization, and client data isolation.

## Required functionality
- Login and logout
- User registration only if approved
- Password hashing using BCrypt or approved encoder
- JWT access tokens
- Refresh token rotation and revocation
- Forgot password and reset password with expiring, single-use tokens
- OAuth 2.0 / OIDC provider integration if configured
- Role-based access control
- Permission-based access control
- Client resource ownership checks
- Rate limiting and login abuse protections
- Audit logging for security events

## Security rules
- Never trust role names or IDs supplied by the browser.
- Enforce authorization in Spring Boot services/controllers.
- Client users can only access their own resources.
- Do not store secrets in frontend source code.
- Prefer secure, HttpOnly, SameSite cookies for browser refresh-token handling where appropriate; document CSRF protections and the exact access-token flow.
- Do not indiscriminately combine JWT and server-side sessions. Use server sessions only for a documented requirement.
- Configure CORS to known origins only.
- Never log passwords, raw tokens, or secrets.

## Acceptance
Automated tests prove permitted users can perform allowed actions and unauthorized users are denied. Client isolation tests must prove cross-client access is blocked.

---

# PHASE 07 — React.js Public Website

## Objective
Implement the complete public website and public enquiry experience.

## Required features
- Responsive shared layout, header, navigation, and footer
- Home, About, Services, Projects, Project Details, Gallery, Team, Testimonials, Blog, Contact
- Enquiry and quotation-request forms
- Client login entry
- API integration for dynamic content
- SEO metadata, semantic markup, and accessible forms
- Loading, empty, error, and success states
- Form validation and safe user feedback
- Route handling and not-found page

## Code organization

```text
public-website/src/
├── assets/
├── components/
├── layouts/
├── pages/
├── routes/
├── services/
├── hooks/
├── context/
├── utils/
├── validations/
└── styles/
```

Use a consistent API service layer. Do not hard-code production business data in UI components. Do not expose secrets in the browser bundle.

## Acceptance
All approved public pages work, forms call real APIs, responsive behavior is verified, and frontend tests pass.

---

# PHASE 08 — Flutter Web Admin Dashboard

## Objective
Implement the complete browser-based admin dashboard using Flutter Web and Dart. This is a web application, not a mobile application.

## Required screens
- Login
- Dashboard
- Projects
- Project details and assignments
- Clients
- Employees
- Progress updates
- Site inspections
- Project issues
- Documents and images
- Quotations
- Invoices
- Payments
- Reports
- User management
- Role and permission management
- Website content
- Notifications
- Activity logs
- Settings

## Code organization

```text
admin-dashboard/lib/
├── core/
│   ├── config/
│   ├── constants/
│   ├── network/
│   ├── security/
│   └── theme/
├── models/
├── repositories/
├── services/
├── state/
├── routes/
├── screens/
├── widgets/
└── main.dart
```

Use a maintained state-management approach and document the choice. Implement a centralized API client, authentication handling, typed models, error handling, and role-aware navigation. Role-aware navigation is for usability only; the backend remains the security authority.

## Acceptance
The dashboard builds for web, screens work at desktop/tablet browser widths, API operations work, and Flutter tests pass.

---

# PHASE 09 — REST API Integration

## Objective
Connect React.js and Flutter Web to the Spring Boot APIs using a single documented API contract.

## Required deliverables
- OpenAPI specification
- Endpoint catalogue
- Request and response examples
- Authentication and permission requirements
- Validation rules
- Pagination/filter/sort conventions
- Standard error response examples
- React API integration
- Flutter API integration
- Postman collection or equivalent API test suite
- Integration tests

## API conventions
- Prefix: `/api/v1`
- Use appropriate HTTP methods and status codes.
- Use DTOs, not entity serialization.
- Validate all request input.
- Apply pagination to list endpoints.
- Ensure consistent error identifiers and safe messages.
- Never return internal stack traces or sensitive fields.

## Acceptance
Both frontends use the same API contract. All implemented operations are verified with automated integration tests and/or a maintained Postman collection.

---

# PHASE 10 — Testing

## Objective
Verify functionality, integration, authorization, reliability, and critical user workflows.

## Required test coverage

### Backend
- Unit tests for services
- Repository tests
- Controller/API tests
- Validation tests
- Transaction tests
- Authentication tests
- Authorization tests
- Database migration tests

### React
- Component tests
- Form validation tests
- Route tests
- API state tests
- Accessibility checks where practical

### Flutter Web
- Widget tests
- Form validation tests
- Routing tests
- API service tests
- Role-aware UI tests

### End-to-end workflows
- Public enquiry submission
- Staff enquiry review
- Quotation creation and approval status
- Project creation and assignment
- Site progress submission
- Document authorization and download
- Invoice and payment recording
- Client project viewing
- Project completion

### Security and negative tests
- Unauthenticated API access
- Wrong role access
- Cross-client data access
- Invalid or expired tokens
- Reused/revoked refresh token
- Invalid file uploads
- Oversized files
- Malformed input
- Rate-limit behavior

## Acceptance
Run tests and report actual commands, pass/fail counts, and failures. Never claim tests passed unless they were executed. Fix defects and rerun affected tests.

---

# PHASE 11 — Deployment

## Objective
Prepare repeatable development, staging, and production deployments.

## Required deliverables
- Production build settings
- Environment variable templates with placeholder values only
- React deployment configuration
- Flutter Web build and hosting configuration
- Spring Boot deployment configuration
- Database provisioning and migration instructions
- Reverse proxy configuration where required
- HTTPS and domain setup guide
- CI/CD pipeline
- Health checks
- Logs and monitoring
- Backup and restore procedure
- Rollback procedure
- Deployment runbook

## Deployment guidance
Propose hosting options based on cost, availability, security, and operational needs. A possible arrangement is React on a static hosting platform, Flutter Web on static/object hosting with CDN, Spring Boot on a managed server/container platform, and managed database services. Confirm actual provider choices before writing provider-specific infrastructure.

Never commit production secrets. Keep local, staging, and production configuration separate.

## Acceptance
A clean deployment can be built from documented instructions. Health checks, database migrations, HTTPS, logs, backups, and rollback steps are verified.

---

# PHASE 12 — Production Security

## Objective
Perform a final production security review and implement the required controls.

## Required controls
- HTTPS enforcement and secure headers
- Strict CORS policy
- Authentication and authorization review
- Password and token security
- CSRF protections appropriate to the chosen token/cookie flow
- Input validation and output encoding
- SQL injection prevention
- XSS protections
- File upload and download authorization
- Rate limiting and brute-force protections
- Secret management
- Database least-privilege accounts
- Dependency vulnerability scanning
- Audit logging
- Monitoring and alerting
- Backup verification and recovery drill
- Security incident response and recovery runbook

## Required files

```text
documentation/phase-12-production-security/
├── SECURITY-ARCHITECTURE-REVIEW.md
├── SECURITY-CHECKLIST.md
├── THREAT-MODEL.md
├── INCIDENT-RESPONSE.md
└── BACKUP-RECOVERY-RUNBOOK.md
```

## Acceptance
Complete the checklist with evidence. List unresolved risks and mitigations. Do not claim the application is fully secure, certified, or compliant without an independent basis.

---

# Repository structure

Use this as the target structure, adapting only when the existing repository or approved architecture requires it:

```text
civil-architecture-management/
├── documentation/
│   ├── phase-01-prd/
│   ├── phase-02-architecture/
│   ├── phase-03-ui-ux/
│   ├── phase-04-database/
│   ├── phase-05-backend/
│   ├── phase-06-auth-security/
│   ├── phase-07-react/
│   ├── phase-08-flutter/
│   ├── phase-09-api/
│   ├── phase-10-testing/
│   ├── phase-11-deployment/
│   └── phase-12-production-security/
├── public-website/
├── admin-dashboard/
├── backend/
├── database/
│   ├── mysql/
│   └── postgresql/
├── deployment/
├── testing/
├── .gitignore
└── README.md
```

# Mandatory implementation and code-delivery rules

1. **Do not skip code.** Every approved feature must be implemented, not merely described.
2. Inspect the workspace before making changes. Identify existing files, framework versions, configuration, and unfinished work.
3. Preserve existing working code. Do not delete or replace files without explaining why and obtaining approval when the change is destructive or broad.
4. For every created or changed file, show its exact path and provide the complete content, or make the change directly in the workspace and summarize it.
5. Include all imports, annotations, constructors, dependencies, configuration, validation, exception handling, and tests required for the feature.
6. Do not use pseudocode, fake implementations, placeholder success responses, or empty methods for required functionality.
7. Do not invent API endpoints. Implement them and keep OpenAPI documentation synchronized.
8. Do not hard-code secrets, credentials, tokens, or production data.
9. Provide exact Windows PowerShell commands when the user is working on Windows; also state the working directory for each command.
10. After implementation, run the relevant formatter, build, and tests. Report actual results only.
11. Fix compilation and test failures before marking work complete.
12. Maintain a phase tracker with these statuses: `Not Started`, `In Progress`, `Implemented`, `Tested`, `Blocked`.
13. A phase is complete only when its deliverables exist, acceptance criteria are met, and verification has been run.
14. At the end of every phase, report:
    - Files created/modified
    - Features implemented
    - Commands executed
    - Actual build/test results
    - Known issues and open decisions
    - Next phase
15. Do not attempt to generate the entire application in one unreviewed bulk operation. Work incrementally, verify each module, and keep the repository runnable.
16. Ask a focused question only when an unresolved decision materially affects implementation. Otherwise document a safe, reversible assumption.
17. Never report a deployment, test, or security review as successful unless it was actually performed.

# Phase tracker

Maintain and update this table in the project README or a project status document:

| Phase | Name | Status | Evidence / notes |
|---|---|---|---|
| 01 | Project Requirements (PRD) | Not Started | |
| 02 | System Architecture | Not Started | |
| 03 | UI/UX Design | Not Started | |
| 04 | Database Design | Not Started | |
| 05 | Spring Boot Backend | Not Started | |
| 06 | Authentication & Authorization | Not Started | |
| 07 | React.js Public Website | Not Started | |
| 08 | Flutter Web Admin Dashboard | Not Started | |
| 09 | REST API Integration | Not Started | |
| 10 | Testing | Not Started | |
| 11 | Deployment | Not Started | |
| 12 | Production Security | Not Started | |

# FIRST EXECUTION INSTRUCTION

Start with **Phase 01 only**.

1. Inspect the current Antigravity workspace and repository.
2. Summarize the existing project state and identify any existing code that must be preserved.
3. Create all Phase 01 documentation files with complete, project-specific content.
4. Clearly label assumptions and unresolved decisions.
5. Define acceptance criteria for every major module and user role.
6. Do not start Phase 02 until Phase 01 has been presented to the user and approved.

After approval, proceed sequentially through Phases 02–12. The final result must be a working Civil & Architecture Management System with complete source code, database migrations, API integration, tests, deployment configuration, and production security documentation.
