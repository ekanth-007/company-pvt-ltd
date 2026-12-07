# Friendship — Conceptual Data Model (Backend Alignment Only)

**This document is not a physical database schema.** The separate backend team owns tables, migrations, constraints and relationships. Do not generate migrations from this frontend document.

## Candidate entities
- User, Role, Permission
- Organization, EmployeeProfile, ClientContact
- Enquiry, Lead, Contact, Opportunity, Activity
- Quotation, QuotationItem, Contract
- Project, Milestone, Task, TaskComment
- Document, SupportTicket, TicketMessage
- Invoice, Payment
- Notification
- BlogPost, Service, PortfolioItem, CareerPosting (only if CMS/content APIs are planned)

## Conceptual relationships
- Organization has many client contacts and projects.
- Enquiry may be assigned to a user and converted to a lead.
- Lead may relate to an organization, contacts, activities and opportunities.
- Opportunity may have quotations.
- Project belongs to a client organization and has milestones, tasks and documents.
- Task belongs to a project and may have an assignee and comments.
- Support ticket belongs to a client/organization and may relate to a project.
- Invoice belongs to a client and may relate to a project; payments relate to invoices.
- Notification belongs to a recipient user and may reference a related record.

## Suggested status vocabularies (confirm backend enums)
Lead: NEW, ASSIGNED, CONTACTED, QUALIFIED, UNQUALIFIED, NURTURING, CONVERTED, LOST.  
Opportunity: NEW, CONTACTED, DISCOVERY, QUALIFIED, PROPOSAL, NEGOTIATION, WON, LOST.  
Project: PLANNING, ACTIVE, ON_HOLD, COMPLETED, CLOSED, CANCELLED.  
Task: TODO, IN_PROGRESS, IN_REVIEW, TESTING, BLOCKED, DONE.  
Support: OPEN, ASSIGNED, IN_PROGRESS, WAITING_FOR_CLIENT, RESOLVED, CLOSED.  
Invoice: DRAFT, ISSUED, UNPAID, PARTIALLY_PAID, PAID, OVERDUE, CANCELLED.

## API field requirements
Stable IDs; display names; status/priority; timestamps/timezone; owner/assignee; organization/project links; pagination; filter/sort metadata; visibility flags; permission rules; upload/download metadata.

## Integrity rules
Backend enforces organization scope and record visibility. Backend calculates all authoritative financial values. Client users must never receive internal-only data.
