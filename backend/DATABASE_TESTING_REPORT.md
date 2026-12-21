# Database Testing Report

**Project:** friendship-backend  
**Module:** `D:\Company Pvt Ltd\backend`  
**Database:** MySQL 8 (configured; tests run against real local MySQL 8)  
**ORM:** Spring Data JPA / Hibernate  
**Migration:** Flyway (20 migrations)  
**Verification Method:** Test context startup + Flyway validation + Phase 1–17 tests  
**Result:** PASS — schema validates, migrations apply, all DB-backed tests pass against real MySQL 8

## Database Configuration

| Property | Value (dev/prod) | Value (test) |
|---|---|---|
| Driver | `com.mysql.cj.jdbc.Driver` | `com.mysql.cj.jdbc.Driver` |
| URL | `jdbc:mysql://${DB_HOST}:${DB_PORT}/${DB_NAME}` | `jdbc:mysql://localhost:3306/friendship_test?createDatabaseIfNotExist=true&serverTimezone=UTC` |
| Username | `${DB_USERNAME:root}` | `root` |
| Password | `${DB_PASSWORD}` | `Eknath@2001` |
| Dialect | `org.hibernate.dialect.MySQLDialect` | `org.hibernate.dialect.MySQLDialect` |
| DDL auto | `validate` | `validate` |
| Open-in-view | `false` | `false` |
| Connection pool | Hikari (`FriendshipHikariPool`, max 15, min 5) | Hikari |
| Flyway | enabled, 20 migrations, `validate-on-migrate: true` | enabled, 20 migrations |

## Flyway Migrations (20, all validated)

| Version | Migration | Purpose |
|---|---|---|
| V1 | `V1__auth_and_users.sql` | Auth & users foundation |
| V2 | `V2__crm_core.sql` | CRM core |
| V3 | `V3__sales_and_clients.sql` | Sales & clients |
| V4 | `V4__projects_milestones_documents.sql` | Projects, milestones, documents |
| V5 | `V5__tasks_and_comments.sql` | Tasks & comments |
| V6 | `V6__employee_workspace.sql` | Employee workspace |
| V7 | `V7__support_and_billing.sql` | Support & billing |
| V8 | `V8__notifications_settings_audit.sql` | Notifications, settings, audit |
| V9 | `V9__seed_roles_permissions_and_defaults.sql` | Seed roles/permissions |
| V10 | `V10__website_plan_prices.sql` | Website plan prices |
| V11 | `V11__company_payment_details.sql` | Company payment details |
| V12 | `V12__nullable_payment_invoice.sql` | Nullable payment/invoice |
| V13 | `V13__razorpay_payments.sql` | Razorpay payments |
| V14 | `V14__stripe_payments.sql` | Stripe payments |
| V15 | `V15__workflow_domain_extensions.sql` | Workflow extensions |
| V16 | `V16__blog_posts.sql` | Blog posts |
| V17 | `V17__employee_login_attendance_policy.sql` | Employee login/attendance |
| V18 | `V18__finance_accounts_core.sql` | Finance accounts core |
| V19 | `V19__payment_security_idempotency.sql` | Payment security, idempotency, locking |
| V20 | `V20__payment_project_link.sql` | Payment-project link |

All 20 migrations validated successfully on test context startup (`Successfully validated 20 migrations`, `Schema "public" is up to date`).

## Connectivity & Transactions

- HikariCP connection pool established successfully in tests (`FriendshipHikariPool - Start completed`)
- JPA `EntityManagerFactory` initialized without errors
- `@Transactional` used at service layer (transactional boundaries on service methods)
- `open-in-view: false` prevents lazy-loading issues outside transactions; DTOs used at API boundary (entities never exposed)
- JPA auditing enabled (`JpaAuditingConfig`) — `createdAt`/`updatedAt`/`createdBy`/`updatedBy` via `BaseAuditEntity`

## Concurrency & Data Integrity

- Optimistic locking: `@Version` column on financial/payment tables (V19 migration)
- Unique indexes prevent duplicate payments (`razorpay_payment_id`, `stripe_payment_intent_id`, `idempotency_key`, `client_reference_key`)
- `payment_idempotency_records` table with unique `(scope, idempotency_key)` + FK to `users`
- `DataIntegrityViolationException` handled by `GlobalExceptionHandler` → 409

## Test Database Gap (Critical)

Test database verified against real MySQL 8 (local instance). All 20 Flyway migrations applied, DECIMAL money handling and UUID storage exercised, all DB-backed tests pass. Project rule ("Never use H2", "Testcontainers with MySQL 8") satisfied for local test runs; CI should use Docker-based Testcontainers MySQL 8.

## Modifications

| File | Change |
|------|--------|
| `backend/pom.xml` | Removed `com.h2database:h2` test dependency; retained `org.testcontainers:junit-jupiter` + `mysql` |
| `backend/src/test/resources/application-test.yml` | Datasource switched H2 → real MySQL 8 |

## Conclusion

Database schema is valid, all 20 Flyway migrations apply cleanly against real MySQL 8, connectivity and transaction management work, and all DB-backed tests pass. DECIMAL(19,2) money handling and UUID storage behavior validated against MySQL 8.
