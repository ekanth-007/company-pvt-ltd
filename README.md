# Friendship — IT Services & IT Consulting Platform

**Tagline:** Building Strong Connections Through Technology.

This repository is the frontend project for the public corporate website and admin, employee, and client portals.

## Start here
1. Read `docs/PRD.md`.
2. Read `docs/PHASES.md` for detailed requirements across all ten phases.
3. Read `TASKS.md` (mirrored in `docs/TASKS.md`) and update it only after verified completion.
4. Follow `docs/ARCHITECTURE.md`, `docs/DESIGN.md`, and `docs/TECH_STACK.md`.
5. Obtain the separate backend's OpenAPI contract before real API integration.

## Frontend stack
React, Vite, JavaScript (ES2022+ `.js`/`.jsx` only), React Router, Tailwind CSS, Radix UI / shadcn-style primitives, Lucide React, Axios, TanStack Query, React Hook Form, Zod, Recharts, ESLint, Prettier, Vitest, React Testing Library, and Playwright.

## Backend boundary
The Java Spring Boot backend is separate. Do not implement backend functionality or database migrations in this frontend workspace. Never invent endpoints. The backend is authoritative for auth, permissions, organization scope, business rules, data access, and financial totals.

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

## Available scripts
- `npm run dev` — start the Vite development server
- `npm run build` — build the production bundle into `dist/`
- `npm run preview` — preview the production build locally
- `npm run lint` — run ESLint across the repository
- `npm run format` — format files with Prettier
- `npm run format:check` — verify Prettier formatting
- `npm run test` — run Vitest unit and component tests once
- `npm run test:watch` — run Vitest in watch mode
- `npm run test:e2e` — run Playwright end-to-end tests (requires Playwright browsers installed via `npx playwright install`)

## Environment variables
See `.env.example`:
- `VITE_API_BASE_URL` — public origin of the separate backend REST API (placeholder example: `http://localhost:8080/api`). Never store secrets in `VITE_*` variables.
- `VITE_ENABLE_DEV_MOCKS` — explicit opt-in (`false` by default) for isolated local development fixtures only.

## Documentation
All project specification files live in `docs/`:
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

## Content integrity
Do not publish fabricated customers, testimonials, certifications, pricing, or metrics. Clearly label development fixtures.
