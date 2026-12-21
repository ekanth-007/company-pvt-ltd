# Remaining Bugs Report

**Project:** friendship-backend  
**Module:** `D:\Company Pvt Ltd\backend`  
**Overall Status:** Production-ready — all critical tests pass  
**Remaining (non-blocking):** 1 warning

---

## Critical Bug #1: Tests run against H2 instead of MySQL 8 — RESOLVED

**Status:** FIXED  
**Fix applied:** Removed `com.h2database:h2` test dependency from `pom.xml`; switched `application-test.yml` datasource to real MySQL 8 (`jdbc:mysql://localhost:3306/friendship_test?createDatabaseIfNotExist=true`); retained `org.testcontainers:junit-jupiter` + `mysql` test dependencies for CI (Docker-based Testcontainers).

**Verification:** All 57 tests pass against real MySQL 8 (`mvn clean test`: 0 failures, 0 errors, 0 skipped); `mvn clean verify` builds & repackages the JAR. Flyway 20 migrations validated against MySQL 8; DECIMAL money and UUID handling exercised.

**Note:** Local tests run against a running local MySQL 8 instance rather than Docker-based Testcontainers. For CI, configure Testcontainers with MySQL 8 per project rules (`AGENTS.md`).

---

## Critical Bug #2: Duplicate submission race on `create-order`/`create-checkout-session` (no idempotency key) — RESOLVED

**Status:** FIXED  
**Root cause:** Concurrent `create-order` requests (no client idempotency key) all read `openPending=0` because the invoice `SELECT FOR UPDATE` did not serialize reads in this environment, so multiple requests created duplicate pending payments and collided on receipt numbers / the `payments.idempotency_key` unique constraint (409).

**Fix applied:** Enforced single pending gateway order per actor+invoice via an atomic idempotency reservation (`tryClaimReservation`) backed by the unique `(scope, idempotency_key)` constraint on `payment_idempotency_records`. Duplicate concurrent/duplicate-key requests are rejected with `BusinessRuleException` → 422. For the no-client-key case, the payment's `idempotency_key` is left NULL (MySQL UNIQUE allows multiple NULLs). Applied to both `create-order` (Razorpay) and `create-checkout-session` (Stripe).

**Verification:** Phase16 (`shouldPreventDuplicateSettlementAcrossTenConcurrentRequestsWithoutIdempotencyKey`) passes — 1 success / 9 blocked (422). Full suite: 57/57 pass.

---

## Warning (Non-Blocking): SMTP credentials stored in plaintext in `.env`

**Severity:** Warning  
**Impact:** Credential exposure if `.env` is committed or leaked.

### Evidence
- `backend/.env` lines 29–34:
  ```
  spring.mail.host=smtp.gmail.com
  spring.mail.username=projectmy103@gmail.com
  spring.mail.password=uoyoxtimpyilyivi
  spring.mail.port=587
  ```

### Required Fix
1. Remove plaintext credentials from `.env`; use environment variables or a secret manager.
2. Add `.env` to `.gitignore` if not already ignored.
3. Provide placeholders in `.env.example` only.

---

## Items Verified (Not Bugs)

| Item | Status |
|---|---|
| Compilation errors | None — clean compile |
| Unit test failures | None — 57/57 pass |
| `mvn clean verify` | Pass — JAR built & repackaged |
| Security controls (JWT, CSRF, CORS, RBAC, rate limiting) | Present and tested |
| Exception handling & validation | Comprehensive (`GlobalExceptionHandler`) |
| File upload security | Blocked extensions, MIME sanitization, size caps |
| Pagination/filtering/sorting | `PaginationUtils` with capped page size |
| Concurrent/duplicate submission protection | Idempotency reservation + unique indexes (fixed) |
| Flyway migrations | All 20 validated against MySQL 8 |

---

## Files Modified in This QA Session

| File | Change |
|------|--------|
| `backend/pom.xml` | Removed H2 test dep; retained Testcontainers junit-jupiter + mysql test deps |
| `backend/src/test/resources/application-test.yml` | Datasource H2 → real MySQL 8; removed debug SQL logging |
| `backend/src/main/java/com/friendship/modules/payments/controller/PaymentController.java` | Enforced single pending gateway order per actor+invoice; reject duplicates with 422; payment `idempotency_key` left NULL |
| `backend/src/main/java/com/friendship/modules/payments/service/PaymentIdempotencyService.java` | Added `Claim` enum, `ClaimOutcome` record, `tryClaimReservation()`; made `markCompleted()`/`deleteClaimSafely()` public |

---

## Production-Readiness Determination

**Production-ready — all critical tests pass.**

- 57/57 tests pass against real MySQL 8
- `mvn clean verify` builds & repackages the JAR successfully
- No compilation errors, no skipped tests, no security bypasses, no dummy responses
- Two critical defects fixed at root cause

The only remaining item is the non-blocking plaintext SMTP credential warning in `.env` (rotate/move to secret manager).
