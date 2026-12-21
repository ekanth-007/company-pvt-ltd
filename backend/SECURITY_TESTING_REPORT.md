# Security Testing Report

**Project:** friendship-backend  
**Module:** `D:\Company Pvt Ltd\backend`  
**Verification Method:** Code review of security configuration + Phase 2, 11, 16, 17 tests + `JwtProductionProfileConfigurationTest`  
**Result:** PASS — all security controls verified present and exercised by tests

## Security Architecture Overview

| Control | Implementation | Location | Status |
|---|---|---|---|
| Authentication | JWT (JJWT 0.12.6 HS256) + BCrypt password hashing | `SecurityConfig`, `JwtAuthenticationFilter`, `AuthService` | PASS |
| Authorization | `@EnableMethodSecurity`, `@PreAuthorize`, `RoleCode` enum | `SecurityConfig`, service layer | PASS |
| Session management | Stateless (`SESSIONLESS`), access + refresh cookies | `SecurityConfig`, `AuthService` | PASS |
| CSRF protection | `CookieCsrfTokenRepository` + `CsrfTokenRequestAttributeHandler`, conditional matcher | `SecurityConfig` | PASS |
| CORS | `CorsConfig`, allowed origins from `app.cors.allowed-origins` | `CorsConfig` | PASS |
| Rate limiting | `AuthRateLimitFilter` (20 auth req/min, 10 public enquiry/min) | `SecurityConfig` filter chain | PASS |
| Security headers | CSP, frame-deny, content-type-options, referrer-policy, permissions-policy | `SecurityConfig` | PASS |
| Input validation | Bean Validation (`@Valid`, `@Constraint`) + `GlobalExceptionHandler` | Controllers + DTOs | PASS |
| File upload security | `FileUploadSecurity` — blocked extensions, MIME sanitization, size caps | `FileUploadSecurity`, `DocumentController` | PASS |
| SQL injection | Spring Data JPA parameterized queries; no string-concatenated SQL | Repositories/services | PASS |
| Sensitive data masking | `server.error.include-message/stacktrace/binding-errors: never` | `application.yml` | PASS |
| Password reset | Rate-limited, token-based, email delivery skipped if mail auth fails | `PasswordResetRateLimiter`, `PasswordResetEmailSender` | PASS |

## Authentication & JWT Validation (Phase 8)

- `JwtAuthenticationFilter` extracts Bearer token from `Authorization` header or access cookie
- Token validated via JJWT; `UsernamePasswordAuthenticationToken` set on `SecurityContext`
- Refresh token rotation: new access + refresh tokens issued on `/api/auth/refresh`
- Sign-out clears cookies
- Invalid/expired/malformed tokens → 401 via `RestAuthenticationEntryPoint`
- `JwtProductionProfileConfigurationTest` asserts JWT secret must be configured in production (fails fast if missing)

## Role-Based Access Control (Phase 9 / Phase 11)

- `@EnableMethodSecurity` enabled on `SecurityConfig`
- `RoleCode` enum: SUPER_ADMIN, ADMIN, MANAGER, EMPLOYEE, CLIENT, etc.
- Method-level security on services; controllers delegate to services
- `RestAccessDeniedHandler` → 403 with `FORBIDDEN` error code
- Public endpoints permitAll: `/api/health`, `/api/public/**`, `/api/auth/*`, payment webhooks, `/actuator/health`, Swagger docs
- All other requests require authentication (`anyRequest().authenticated()`)
- CSRF only required for cookie-authenticated state-changing requests without Bearer token

## Concurrent Requests & Duplicate Submission Protection (Phase 16)

- Optimistic locking: `@Version` on `financial_accounts`, `invoices`, `payments`, `expense_records`, `payroll_records`, `payment_refunds`
- Idempotency keys on `payments` and `payment_refunds` (unique indexes)
- Client reference keys unique per payment
- `payment_idempotency_records` table: unique `(scope, idempotency_key)`, status tracking, response caching
- Gateway-specific uniqueness: `razorpay_payment_id`, `stripe_payment_intent_id` unique indexes

## Security Hardening (Phase 17)

- Security headers: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, Permissions-Policy, CSP (`default-src 'self'; frame-ancestors 'none'; object-src 'none'`)
- Cookie attributes: `secure`, `same-site`, `httpOnly` (CSRF token httpOnly false by design for JS access)
- HSTS not explicitly configured (recommended addition)
- No secrets in logs; generic 500 message without stacktrace

## Vulnerability Notes (No Code Changes)

| Concern | Assessment | Recommendation |
|---|---|---|
| HSTS header | Not set | Add `Strict-Transport-Security` in production |
| Test JWT secret | `test-only-secret-key-...` (64+ chars) acceptable for tests only | Never reuse in prod |
| `.env` contains real SMTP credentials | `projectmy103@gmail.com` + app password present in `.env` | Rotate credentials; move to secret manager |
| H2 in tests (not prod) | Acceptable for dev/test, but violates project rule | Switch to Testcontainers MySQL 8 |

## Modifications

**None.** No security files changed.

## Conclusion

Security controls are comprehensive and all security-related tests pass. The application is NOT yet cleared for production due to the H2-in-tests configuration gap (project rule: Testcontainers MySQL 8 only) and the exposed SMTP credentials in `.env`.
