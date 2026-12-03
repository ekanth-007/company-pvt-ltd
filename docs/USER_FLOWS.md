# Friendship — User Journeys

## Visitor enquiry
Home → Services/Case Study → Contact CTA → enquiry form → client validation → approved API submission → server-confirmed success or recoverable error.

## Visitor careers
Careers → job detail → application form (only if backend contract exists) → upload/validation (if supported) → server confirmation.

## Staff authentication
Sign-in → backend session → current-user profile/permissions → correct portal dashboard → protected actions via backend. Session expiry returns user to a clear re-authentication state.

## Sales qualification
Enquiries → detail → review → activity → status update → lead conversion/link if supported → refresh relevant data.

## Quotation
Opportunity/client → create quotation → add items → backend validation/calculation → display returned totals → save/submit/approval as API allows → client-visible preview.

## Project delivery
Projects → project detail → milestones/tasks → assign/update task → activity updates → client-visible milestone/deliverable only through approved fields.

## Employee workflow
Employee dashboard → My Tasks → task detail → review → permitted status/comment update → server-confirmed refresh.

## Client workflow
Client dashboard → project → milestones/deliverables → document review → approval/feedback → support request. Never show internal notes or private employee records.

## Support workflow
Ticket list → ticket detail → reply or authorized assignment/status change → refreshed server state.

## Global states
Loading, empty, error/retry, validation failure, permission denied, session expired, successful mutation and network interruption.
