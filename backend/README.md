# Friendship — Backend Platform (Java 21 · Spring Boot 3 · MySQL 8.0)

Production-grade REST API backend for the **Friendship — IT Services & IT Consulting Platform**, integrated with the React + Vite frontend in `../frontend`.

## Tech Stack
- **Java 21** + **Maven 3.9+**
- **Spring Boot 3.4.x** (Web, Security, Data JPA, Validation, Mail, Actuator)
- **MySQL 8.0+** (`friendship_db`) + **Flyway** migrations (`ddl-auto: validate`)
- **JWT** (`jjwt` 0.12.x) + **BCrypt** + Refresh-token rotation
- **SpringDoc OpenAPI / Swagger UI** (`/swagger-ui/index.html`)

## Local Development Setup

### 1. Install and Configure MySQL 8.0+
Ensure MySQL Server 8.0+ is running on `localhost:3306`.

### 2. Create `friendship_db`
```sql
CREATE DATABASE friendship_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env` (or export environment variables in your shell):
```powershell
Copy-Item .env.example .env
$env:DB_HOST="localhost"
$env:DB_PORT="3306"
$env:DB_NAME="friendship_db"
$env:DB_USERNAME="root"
$env:DB_PASSWORD="your_local_password"
$env:JWT_SECRET="your-at-least-64-char-random-secret"
```

### 4. Build, Migrate, and Run
```powershell
mvn clean test
mvn spring-boot:run
```
Flyway automatically applies migrations from `src/main/resources/db/migration/` (`V1__`..`V9__`) on startup.

### 5. Verify Endpoints & Swagger UI
- Health check: `http://localhost:8080/api/health`
- Swagger UI: `http://localhost:8080/swagger-ui/index.html`
- OpenAPI JSON: `http://localhost:8080/v3/api-docs`

### 6. Connect the Existing Frontend (`../frontend`)
In `../frontend/.env`:
```env
VITE_API_BASE_URL=http://localhost:8080/api
VITE_ENABLE_DEV_MOCKS=false
```

### 7. Production Build
Provision `JWT_SECRET` as a high-entropy deployment secret before starting with the `prod` profile. The application fails to start if it is missing; do not use the local-development value from `.env.example` in production.

```powershell
mvn clean package
java -jar target/friendship-backend-0.1.0-SNAPSHOT.jar --spring.profiles.active=prod
```
