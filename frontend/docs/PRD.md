# Friendship — Full Product Requirements Document
**Company:** Friendship  
**Tagline:** Building Strong Connections Through Technology  
**Product:** Corporate Website + Business Management Platform  
**Delivery:** Frontend-first, with a separately developed Spring Boot backend  
**Target:** Startups, SMEs and growing businesses in Pune and across India

## 1. Product vision
Build a credible IT Services & IT Consulting company presence and a connected operating platform for Friendship's sales, delivery, employees and clients.

## 2. Product surfaces
1. Public corporate website
2. Admin/business portal
3. Employee portal
4. Client portal

## 3. Business service catalogue
Custom software; web applications; mobile applications; AI/ML and automation; cloud consulting; UI/UX; cybersecurity; IT consulting and digital transformation; enterprise integrations; maintenance and support.

## 4. Roles
- SUPER_ADMIN
- ADMIN
- SALES_MANAGER
- PROJECT_MANAGER
- DEVELOPER
- EMPLOYEE
- CLIENT

The backend is authoritative for authentication, permissions, organization scope and record access. Frontend route guards are usability controls only.

## 5. Full module requirements

### 5.1 Public website
Home, About, Services, Service Detail, IT Consulting, Industries, Technologies, Portfolio, Case Studies, Pricing/Engagement Models, Blog, Blog Detail, Careers, Job Detail, Contact, FAQs, Privacy, Terms, 404.
- Responsive navigation and footer
- Clear enquiry CTAs
- Contact form: name, email, phone, company, service interest, budget range, timeline, message and consent
- SEO title/description and social metadata
- No fabricated clients, testimonials, certifications, metrics or case studies

### 5.2 Admin/business portal
Dashboard; CRM; Enquiries; Leads; Contacts; Organizations; Opportunities; Sales Pipeline; Activities; Quotations; Clients; Projects; Milestones; Tasks; Team; Employees; Documents; Support; Invoices; Payments; Reports; Analytics; Notifications; Users; Roles; Permissions; Settings.

### 5.3 Employee portal
Dashboard; My Projects; My Tasks; Task Details; Team; Documents; Attendance; Leave Requests; Notifications; Profile. Attendance/leave actions depend on approved backend APIs.

### 5.4 Client portal
Dashboard; My Projects; Project Progress; Milestones; Deliverables; Documents; Quotations; Contracts; Invoices; Payments; Approvals; Feedback; Support Tickets; Profile. Never render internal notes or employee-private records.

## 6. Functional requirements
- Public visitors can navigate all published public pages.
- Enquiry forms validate locally and submit only through approved APIs.
- Authenticated users see navigation appropriate to backend-provided roles and permissions.
- Lists provide loading, empty, error, retry, filter, sort and pagination states as supported.
- Forms provide client validation and server validation mapping.
- Dashboard metrics come from APIs; development fixtures are clearly labelled.
- Financial totals, taxes, discounts and balances come from backend responses.
- File visibility and downloads follow backend authorization.
- Client-facing data is restricted to client-visible backend fields.

## 7. Non-functional requirements
Responsive from 360px; WCAG 2.2 AA-oriented accessibility; modular feature-first architecture; route-level code splitting where appropriate; centralized API client; documented environment setup; testable components; no secrets in browser bundles.

## 8. Out of scope
No backend implementation in this frontend repository. No database migrations or persistence. No invented API endpoints. No client-side authorization boundary. No client-side authoritative financial calculations.

## 9. Global definition of done
Every completed route has a finished layout, responsive behavior, meaningful content, working interactions, loading/empty/error/success states where relevant, accessibility checks and tests appropriate to its risk. No completed phase may contain placeholder pages for its promised functionality.

## 10. Phase-by-phase scope
See `PHASES.md` for detailed build instructions, deliverables and acceptance gates for all ten phases.
