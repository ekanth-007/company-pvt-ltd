# Friendship — IT Services & IT Consulting Platform

**Tagline:** Building Strong Connections Through Technology.

This repository is the frontend project for the Friendship public corporate website and Admin, Employee, and Client portals (Phases 1–10 implemented, pending final Spring Boot OpenAPI contract wiring).

## Start here

1. Read `docs/PRD.md`.
2. Read `docs/PHASES.md` for requirements across all ten phases.
3. Read `TASKS.md` (mirrored in `docs/TASKS.md`) for phase progress.
4. Follow `docs/ARCHITECTURE.md`, `docs/DESIGN.md`, and `docs/TECH_STACK.md`.
5. Read `docs/DEPLOYMENT_AND_HANDOVER.md` before connecting the Spring Boot backend or deploying to staging/production.

## Frontend stack

React 18, Vite 5, JavaScript (ES2022+ `.js`/`.jsx` only), React Router v7, Tailwind CSS, Radix UI primitives, Lucide React, Axios, TanStack Query v5, React Hook Form, Zod, Recharts, ESLint, Prettier, Vitest, React Testing Library, and Playwright.

## Backend boundary

The Java Spring Boot backend is separate. Do not implement backend functionality or database migrations in this frontend workspace. Never invent endpoints. The backend is authoritative for authentication, roles/permissions, organization scope, business rules, data access, and financial totals.

## Prerequisites

- Node.js LTS (v20+ / v24+ verified)
- npm

## Setup

```bash
npm install
cp .env.example .env
npm run dev
```

On Windows PowerShell:

```powershell
npm install
Copy-Item .env.example .env
npm run dev
```

To explore portal workflows locally before backend endpoints are available, set `VITE_ENABLE_DEV_MOCKS=true` in your local `.env` only (**never** in staging or production).

## Available scripts

- `npm run dev` — start the Vite development server
- `npm run build` — build the production bundle into `dist/`
- `npm run preview` — preview the production build locally
- `npm run lint` — run ESLint across the repository
- `npm run format` — format files with Prettier
- `npm run format:check` — verify Prettier formatting
- `npm run test` — run Vitest unit, component, route, and QA/security tests once
- `npm run test:watch` — run Vitest in watch mode
- `npm run test:e2e` — run Playwright end-to-end tests against `http://127.0.0.1:5173` with `VITE_ENABLE_DEV_MOCKS=true` (requires local Chromium binary via `npx playwright install`)

## Environment variables

See `.env.example` and `docs/DEPLOYMENT_AND_HANDOVER.md` (§1 & §4) for the full list of variables:

- `VITE_API_BASE_URL` — public origin of the separate backend REST API (example: `http://localhost:8080/api`). **Never store secrets in `VITE_*` variables.**
- `VITE_ENABLE_DEV_MOCKS` — explicit opt-in (`false` by default) for isolated local development fixtures only. Must remain `false` in staging and production.
- `VITE_*_ENDPOINT` — optional module endpoint variables across Phases 2–10 (leave blank until confirmed by the Spring Boot OpenAPI specification; unconfigured modules surface `API_CONTRACT_PENDING`).

## Security boundaries & deployment handover

Full deployment, CORS, cookie/JWT strategy, security boundary, and backend handover details are documented in [`docs/DEPLOYMENT_AND_HANDOVER.md`](docs/DEPLOYMENT_AND_HANDOVER.md):

- **Zero secrets in client bundle:** No API keys, JWT signing secrets, or credentials belong in `VITE_*` variables or `src/`.
- **Backend-authoritative RBAC:** `RouteGuard` and navigation filters are UX controls only; Spring Security enforces all session, role, permission, and tenant checks.
- **Client-visible isolation:** Client portal services strip internal staff notes, internal comments, `INTERNAL_ONLY` documents, and private employee metadata, and backend APIs must enforce equivalent tenant/visibility filtering.
- **Backend-sourced financials & reports:** Quotations, invoices, taxes, balances, payment statuses, and report metrics are strictly server-returned (no payment card collection or storage).

## Known limitations & backend API dependencies

1. **Pending Spring Boot OpenAPI Contract:** Exact REST paths and DTOs are awaiting backend confirmation; until configured via `VITE_*_ENDPOINT`, protected modules render recoverable `API_CONTRACT_PENDING` states.
2. **In-Memory Dev Fixtures:** With `VITE_ENABLE_DEV_MOCKS=true`, auth sessions and mock edits live strictly in memory (never `localStorage`), resetting on full reload.
3. **Policy- & Capability-Gated Features:** Employee Attendance, Employee Leave Requests, Public Website CMS Settings (`VITE_CMS_SETTINGS_ENDPOINT`), report exports, and binary document/receipt downloads remain gated until backend policies and endpoints exist.
4. **SPA Hosting Fallback:** Production web servers/CDNs serving `dist/` must rewrite unknown paths to `index.html`.

## Documentation

All project specification and handover files live in `docs/`:

- `docs/PRD.md` — product scope
- `docs/PHASES.md` — detailed ten-phase specification
- `TASKS.md` / `docs/TASKS.md` — live checklist
- `docs/DESIGN.md` — visual system
- `docs/TECH_STACK.md` — technologies and standards
- `docs/ARCHITECTURE.md` — frontend architecture
- `docs/DATABASE_SCHEMA.md` — conceptual backend data model
- `docs/API_DOCUMENTATION.md` — API contract template
- `docs/USER_FLOWS.md` — user journeys
- `docs/ACCEPTANCE_CRITERIA.md` — phase and release gates
- `docs/DEPLOYMENT_AND_HANDOVER.md` — environment config, CORS/auth, security boundaries, API dependencies, and release checklist

## Content integrity

Do not publish fabricated customers, testimonials, certifications, pricing, or metrics. Clearly label development fixtures.
