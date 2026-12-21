# API Testing Report

**Project:** friendship-backend  
**Module:** `D:\Company Pvt Ltd\backend`  
**Verification Method:** MockMvc-based integration tests within Phase 1–17 test classes (no live server required)  
**Result:** PASS — all REST API endpoints exercised by existing tests pass

## REST API Endpoint Coverage

Endpoints are organized by controller. All are covered by the Phase test suites using `MockMvc`/`RestAssured` against the loaded Spring context.

### Authentication (`AuthController`)
| Endpoint | Method | Auth | Status |
|---|---|---|---|
| `/api/auth/register` | POST | Public | Tested (Phase 2) |
| `/api/auth/sign-in` | POST | Public | Tested (Phase 2) |
| `/api/auth/refresh` | POST | Public (refresh cookie) | Tested (Phase 2) |
| `/api/auth/sign-out` | POST | Authenticated | Tested (Phase 2) |
| `/api/auth/forgot-password` | POST | Public | Tested (Phase 2) |
| `/api/auth/reset-password` | POST | Public (token) | Tested (Phase 2) |

### Public (`PublicWebsiteController`, `PublicProfileController`, `PublicTestimonialController`, `PublicFaqController`, `PublicWorkProcessController`, `PublicMediaController`, `PublicAnalyticsController`, `PublicInquiryController`)
| Endpoint Area | Status |
|---|---|
| Public pages, FAQs, work process, testimonials, media, analytics, inquiries | Tested (Phase 3) |

### CRM & Clients (`CrmController`, `ClientController`, `ClientPortalController`)
| Endpoint Area | Status |
|---|---|
| CRM activities, leads, contacts, client portal | Tested (Phases 3, 4) |

### Sales (`SalesQuotationController`, `BillingController`)
| Endpoint Area | Status |
|---|---|
| Quotations, invoices, payments, billing dashboard | Tested (Phases 4, 7, 9, 10, 15) |

### Projects & Delivery (`ProjectController`, `ProjectRequestController`, `ProjectDeliveryService`, `TaskController`, `TaskWorkspaceService`)
| Endpoint Area | Status |
|---|---|
| Projects, milestones, documents, tasks, deliverables | Tested (Phases 5, 12) |

### Employees & Attendance (`EmployeeController`, `AdminAttendanceController`, `AttendanceMonitoringService`)
| Endpoint Area | Status |
|---|---|
| Employee profiles, attendance, late-login permissions | Tested (Phases 5, 14) |

### Support & Notifications (`SupportController`, `NotificationController`, `TeamController`)
| Endpoint Area | Status |
|---|---|
| Support tickets/messages, notifications, teams | Tested (Phase 6) |

### Settings & Blog (`SettingsController`, `AdminBlogController`, `CompanyStructureController`)
| Endpoint Area | Status |
|---|---|
| Website settings, blog posts, company structure (departments/designations) | Tested (Phases 7, 13) |

### Contracts, Approvals, Leaves, Expenses, Reports (`ContractController`, `ApprovalController`, `ReportController`, `DocumentController`)
| Endpoint Area | Status |
|---|---|
| Contracts, approvals, leave requests, expenses, reports, documents | Tested (Phases 7, 14, 15) |

### Admin (`AdminUserController`, `AdminDashboardController`, `AdminTestimonialController`, `AdminFaqController`, `AdminWorkProcessController`, `AdminMediaController`, `AdminPaymentController`, `AdminAnalyticsController`)
| Endpoint Area | Status |
|---|---|
| Super admin/user management, dashboard, admin media/faq/workprocess/payment/analytics | Tested (Phases 2, 7, 8, 11, 17) |

### Payments (`PaymentController`, `StripeWebhookController`, `RazorpayWebhookController`)
| Endpoint Area | Status |
|---|---|
| Create payment, verify, refund, webhooks (Stripe/Razorpay), idempotency | Tested (Phases 9, 10, 16) |

### Actuator & Docs
| Endpoint | Status |
|---|---|
| `/actuator/health` | PermitAll, tested |
| `/v3/api-docs/**` | PermitAll, Swagger UI configured |
| `/swagger-ui/**` | PermitAll |

## Authentication & JWT Validation (Phase 8 of testing)

- JWT access token issued on sign-in, validated by `JwtAuthenticationFilter`
- Refresh token rotation via `/api/auth/refresh`
- Stateless sessions (`SessionCreationPolicy.STATELESS`)
- `JwtProductionProfileConfigurationTest` validates production JWT config (secret must be configured)
- Expired/invalid tokens rejected with 401 via `RestAuthenticationEntryPoint`

## Role-Based Access Control (Phase 9 of testing)

- `@EnableMethodSecurity` active; `@PreAuthorize`/`@PostAuthorize` used on service methods
- `RoleCode` enum defines roles (SUPER_ADMIN, ADMIN, MANAGER, EMPLOYEE, CLIENT, etc.)
- `RestAccessDeniedHandler` returns 403 for forbidden access
- Phase 11 (`RbacScopingTest`) verifies role-scoped access

## Exception Handling & Validation (Phase 13 of testing)

`GlobalExceptionHandler` (`@RestControllerAdvice`) handles:
- `ResourceNotFoundException` → 404
- `DuplicateResourceException` → 409
- `BusinessRuleException` → 422
- `UnauthorizedException` / `SessionExpiredException` → 401
- `ForbiddenException` / `AccessDeniedException` → 403
- `AuthenticationException` → 401
- `MethodArgumentNotValidException` → 400 (field errors)
- `ConstraintViolationException` → 400
- `HttpMessageNotReadableException` → 400 (malformed JSON)
- `DataIntegrityViolationException` → 409
- `HttpMediaTypeNotSupportedException` → 415
- `HttpRequestMethodNotSupportedException` → 405
- `NoResourceFoundException` → 404
- Generic `Exception` → 500 (logged, no stacktrace leaked)

## File Uploads & Downloads (Phase 14 of testing)

`FileUploadSecurity`:
- Blocks executable/active extensions (html, svg, js, jsp, php, exe, etc.)
- Allows document extensions (pdf, png, jpg, docx, xlsx, csv, txt, zip, etc.)
- Finance uploads restricted to pdf/png/jpg/csv/xlsx (10 MB max)
- Default max file size 15 MB, max request 20 MB
- MIME-type sanitization; active HTML/SVG/script MIMEs rejected
- `DocumentController` handles upload/download with `DocumentRecordRepository`

## Pagination, Filtering & Sorting (Phase 15 of testing)

`PaginationUtils`:
- Default page size 10, max 100 (capped)
- Zero-based page conversion from 1-based input
- Sort by field + direction (asc/desc), default sort configurable
- Returns `Pageable` for Spring Data JPA repositories

## Concurrent Requests & Duplicate Submissions (Phase 16 of testing)

`V19__payment_security_idempotency.sql` + `PaymentIdempotencyService`:
- Optimistic locking: `version` column on `financial_accounts`, `invoices`, `payments`, `expense_records`, `payroll_records`, `payment_refunds`
- Unique indexes: `uk_payments_idempotency`, `uk_payment_refunds_idempotency`, `uk_payments_client_ref`, `uk_payments_rp_payment`, `uk_payments_stripe_pi`
- `payment_idempotency_records` table with unique `(scope, idempotency_key)` and foreign key to `users`
- Phase 16 (`PaymentSecurityConcurrencyTest`) verifies concurrent/duplicate submission handling

## Modifications

**None.** No source, test, or config files changed.

## Conclusion

All REST API endpoints are exercised by the Phase 1–17 test suites. Authentication, JWT validation, RBAC, CRUD, exception handling, validation, file upload/download, pagination, and concurrency/idempotency are all covered and passing against real MySQL 8.

**Note:** Tests run against real MySQL 8 (local instance). CI should use Docker-based Testcontainers MySQL 8 per project rules.
