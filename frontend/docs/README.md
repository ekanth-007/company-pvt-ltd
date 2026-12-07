# Friendship — IT Services & IT Consulting Platform

**Tagline:** Building Strong Connections Through Technology.

This repository is the frontend project for the public corporate website and admin, employee and client portals.

## Start here
1. Read `PRD.md`.
2. Read `PHASES.md` for detailed requirements across all ten phases.
3. Read `TASKS.md` and update it only after verified completion.
4. Follow `ARCHITECTURE.md`, `DESIGN.md` and `TECH_STACK.md`.
5. Obtain the separate backend's OpenAPI contract before real API integration.

## Frontend stack
React, Vite, JavaScript, React Router, Tailwind CSS, shadcn/ui, Axios, TanStack Query, React Hook Form, Zod, Recharts, Vitest, React Testing Library and Playwright.

## Backend boundary
The Java Spring Boot backend is separate. Do not implement backend functionality or database migrations in this frontend workspace. Never invent endpoints. The backend is authoritative for auth, permissions, organization scope, business rules, data access and financial totals.

## Setup (after frontend scaffold exists)
```bash
npm install
cp .env.example .env
npm run dev
```

## Documentation
- PRD.md — product scope
- PHASES.md — detailed ten-phase specification
- TASKS.md — live checklist
- DESIGN.md — visual system
- TECH_STACK.md — technologies and standards
- ARCHITECTURE.md — frontend architecture
- DATABASE_SCHEMA.md — conceptual backend data model
- API_DOCUMENTATION.md — API contract template
- USER_FLOWS.md — user journeys
- ACCEPTANCE_CRITERIA.md — phase and release gates
- .env.example — environment template

## Content integrity
Do not publish fabricated customers, testimonials, certifications, pricing or metrics. Clearly label development fixtures.
