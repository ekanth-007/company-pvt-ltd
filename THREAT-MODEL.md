# Threat model: Friendship IT Services & IT Consulting Platform
<!-- threat-model-format: 1 -->

## System
The repository contains a public corporate website and React/Vite admin, employee, and client portals in `frontend/`.
It also contains a Java/Spring Boot REST backend in `backend/` that handles authentication, business records, and payments.
The backend uses MySQL and JWT authentication; the frontend consumes the backend API and is also deployable as static assets.
Operators configure and deploy the backend and website; the actual production topology and environment values are not in this repository.
Tests, generated output, dependencies, and `.github/skills/security-audit/` are not assumed to ship as application code.

## Principals
- P1 Unauthenticated visitor: controls public-page inputs, request bodies, URLs, and headers. Trusted for nothing.
- P2 Authenticated client: controls requests made with their own account and organization membership. Trusted only for their own authorized records and actions.
- P3 Authenticated employee or administrator: controls requests available to their assigned roles and permissions. Trusted only for granted operations.
- P4 Payment provider: sends webhook requests and provider-originated event data. Trusted only after the backend verifies the provider signature.
- P5 Operator/deployer: controls deployment configuration, secrets, and infrastructure. Trusted to configure the service; actual settings are unknown here.

## Assets
- A1 Account credentials, access/refresh tokens, and account-recovery capabilities.
- A2 Client, employee, CRM, project, contract, support, and document data, including organization boundaries and internal-only content.
- A3 Invoice, payment, refund, and payment-status integrity.
- A4 Application and database integrity, including administrator authority and deployment secrets.

## Wanted
- W1 (assumed) A visitor or account holder must not gain access to another user's or organization's records. Where: S2, S3, S4.
- W2 (assumed) An unauthenticated or lower-privileged user must not gain administrator or other elevated account authority. Where: S2, S3.
- W3 (assumed) Forged or replayed payment events must not change payment or refund state. Where: S4.
- W4 (assumed) Untrusted public inputs must not cause unauthorized server-side effects or expose protected data. Where: S1, S3.
- W5 (assumed) Client-delivered code and public configuration must not expose credentials or act as the authority for backend authorization. Where: S5.

## Not wanted

## Validation
- V1 A report should identify the least-trusted principal, the input and route to the operation, the missing or bypassed control, and the affected asset or authority.
- V2 Use source evidence for each in-repository step. Deployment, proxy, identity-provider, and provider-console facts are unknown unless present in the checkout; do not infer them.
- V3 This audit is source-only: do not execute project-controlled code, tests, builds, or probe a deployed site.

## Surfaces
### S1 Public website and visitor API
- paths: `frontend/src/features/website/**`, `backend/src/main/java/com/friendship/controller/PublicWebsiteController.java`, `backend/src/main/java/com/friendship/security/AuthRateLimitFilter.java`
- reached by: P1
- input: Public-page form fields and HTTP request data to public endpoints.
- invariants:
  - I1 The public enquiry endpoint validates its request DTO and applies the configured request limit. Enforced: `backend/src/main/java/com/friendship/controller/PublicWebsiteController.java` `submitEnquiry`; `backend/src/main/java/com/friendship/security/AuthRateLimitFilter.java` `resolveLimit`.
- sinks: Public enquiry processing and persistence.

### S2 Authentication and session endpoints
- paths: `backend/src/main/java/com/friendship/controller/AuthController.java`, `backend/src/main/java/com/friendship/security/**`, `backend/src/main/java/com/friendship/service/AuthService.java`
- reached by: P1, P2, P3
- input: Credentials, recovery/refresh requests, cookies, and authorization headers.
- invariants:
  - I2 Requests outside the explicitly public matcher set require authentication. Enforced: `backend/src/main/java/com/friendship/security/SecurityConfig.java` `securityFilterChain`.
  - I3 A JWT is parsed and tied to a loaded, enabled, non-locked user before the filter establishes an authenticated principal. Enforced: `backend/src/main/java/com/friendship/security/JwtAuthenticationFilter.java` `doFilterInternal`.
- sinks: Account creation, login, token issuance/rotation/revocation, password recovery, and profile changes.

### S3 Authenticated business and portal APIs
- paths: `backend/src/main/java/com/friendship/controller/**`, `backend/src/main/java/com/friendship/service/**`, `frontend/src/features/**`
- reached by: P2, P3
- input: Authenticated API requests, record identifiers, filters, and business-operation payloads.
- invariants:
  - I4 Spring method security is enabled, and controller methods that declare `@PreAuthorize` policies are checked against the authenticated authority. Enforced: `backend/src/main/java/com/friendship/security/SecurityConfig.java` `@EnableMethodSecurity`; controller method annotations.
  - I5 Frontend route and role checks are UX controls only; backend authorization must decide access to protected operations. Enforced: `frontend/src/features/auth/components/RouteGuard.jsx` documentation and `backend/src/main/java/com/friendship/security/SecurityConfig.java` `securityFilterChain`.
- sinks: Reads and writes of user, organization, CRM, project, document, support, billing, and administrative records.

### S4 Payment and provider webhook processing
- paths: `backend/src/main/java/com/friendship/modules/payments/**`, `RAZORPAY_INTEGRATION.md`, `STRIPE_INTEGRATION.md`
- reached by: P2, P3, P4; webhook routes also receive unauthenticated network requests
- input: Payment requests, provider signatures, webhook bodies, and provider event identifiers.
- invariants:
  - I6 Provider webhook signatures are verified before event payloads are processed. Enforced: `backend/src/main/java/com/friendship/modules/payments/service/PaymentServiceImpl.java` `handleRazorpayWebhook` and `handleStripeWebhook`.
  - I7 Payment verification requests must pass provider signature verification before payment state is accepted. Enforced: `backend/src/main/java/com/friendship/modules/payments/service/PaymentServiceImpl.java` `verifyPayment`.
- sinks: Payment, refund, and invoice status transitions and transaction records.

### S5 Browser router and API client
- paths: `frontend/src/app/**`, `frontend/src/services/api/**`, `frontend/src/features/auth/**`
- reached by: P1, P2, P3; API responses are external input to the browser.
- input: Route navigation, browser-held session cookies, API responses, and public build-time `VITE_*` configuration.
- invariants:
  - I8 The browser client does not make local role checks authoritative and sends API requests through the configured backend client; backend authorization remains authoritative. Enforced: `frontend/src/features/auth/components/RouteGuard.jsx` and `frontend/src/services/api/http.js`.
- sinks: Presentation of protected data and authenticated API requests.

## Global invariants
- G1 Actual production origins, database reachability, proxy identity headers, cookie attributes, and secret injection are deployment facts not established by this repository; findings that depend on them must state the condition.
- G2 Client-side route visibility is not an authorization boundary; server-side authorization controls access to protected records and operations. Enforced: `backend/src/main/java/com/friendship/security/SecurityConfig.java` `securityFilterChain` and `frontend/src/features/auth/components/RouteGuard.jsx`.
