# Friendship — Frontend Architecture

## High-level flow
User → React Router → role-specific layout → feature page → TanStack Query hook → feature API service → centralized Axios client → separate REST backend.

## Suggested structure
```text
src/
  app/
    App.jsx
    router.jsx
    providers/
    layouts/
      PublicLayout.jsx
      AdminLayout.jsx
      EmployeeLayout.jsx
      ClientLayout.jsx
  components/
    ui/
    forms/
    tables/
    charts/
    navigation/
    feedback/
  features/
    auth/
    website/
    dashboard/
    crm/
    sales/
    clients/
    projects/
    tasks/
    team/
    documents/
    support/
    billing/
    reports/
    notifications/
    settings/
  services/api/
    http.js
  hooks/
  lib/
    constants/
    utils/
    validation/
  styles/
  tests/
```

## Feature module convention
A feature may contain `pages/`, `components/`, `services/`, `hooks/`, `schemas/`, `utils/` and `__tests__/`. Keep shared UI generic and business features isolated.

## Route principles
Public routes are open. Portal routes require backend-confirmed session. Role-aware route wrappers improve UX but are not security controls. Backend must authorize every protected request.

## Data flow
Page → query/mutation hook → feature service → Axios → API. TanStack Query manages cache and invalidation. Map server responses only when necessary; retain server values as source of truth.

## Security and privacy
No secrets in browser code. No trusting local role claims. No internal records in client portal. Avoid logging tokens or personal data. Handle 401, 403 and session expiry distinctly.

## Mock policy
Fixtures are permitted only for local development behind explicit opt-in. Never silently mask production API failures. Clearly label demo data.
