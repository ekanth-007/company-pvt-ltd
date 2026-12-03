# Friendship — Global and Phase Acceptance Criteria

## Global
- [ ] Setup works from README
- [ ] Lint, tests and production build pass
- [ ] Every promised route is implemented before its phase is marked done
- [ ] Mobile/tablet/desktop layouts are checked
- [ ] Keyboard navigation and focus visibility work
- [ ] Forms have labels and useful validation feedback
- [ ] Lists/details/forms include relevant loading, empty, error and success states
- [ ] No secrets in frontend bundle
- [ ] No invented API endpoints
- [ ] No fake production metrics or claims
- [ ] No internal-only data in client portal

## Phase gates
- Phase 1: project installs, layouts/components/providers/router work and build passes.
- Phase 2: all public routes are complete, navigable, responsive and content-reviewed.
- Phase 3: session bootstrap, logout, role-aware navigation and 401/403 states work against approved auth contract.
- Phase 4: CRM pages support API-backed search/filter/pagination and mutations with correct states.
- Phase 5: quotation/client flows use approved API contract and backend-sourced totals.
- Phase 6: projects/milestones/tasks work with correct assignment and visibility boundaries.
- Phase 7: employee workspace only exposes authorized employee data.
- Phase 8: client workspace only exposes client-visible data and supports server-confirmed approvals/feedback.
- Phase 9: support, billing, reports and notifications use server data and respect privacy.
- Phase 10: settings, accessibility, regression, critical E2E, build and deployment checks pass.

## Release gate
All ten phases accepted, known limitations documented, API dependencies resolved or explicitly listed, and no incomplete placeholder screens in completed scope.
