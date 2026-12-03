# Friendship — Technology Stack and Engineering Standards

## Frontend (this repository)
- Node.js LTS
- Vite
- React
- JavaScript ES2022+ (`.js`/`.jsx` only)
- React Router
- Tailwind CSS
- shadcn/ui/Radix UI
- Lucide React
- Axios
- TanStack Query
- React Hook Form + Zod
- Recharts
- Vitest + React Testing Library
- Playwright
- ESLint + Prettier

## Separate backend target
Java 17+; Spring Boot; Spring Security; JWT or backend-approved session strategy; MySQL; REST; OpenAPI/Swagger. This is a separate project and must not be implemented in the frontend workspace.

## Engineering rules
- Feature-first modular architecture
- No giant components
- Centralized HTTP client
- API service modules per feature
- Query keys and mutations standardized
- JSDoc for complex API shapes
- `VITE_API_BASE_URL` for public API origin only
- Never put secrets in Vite variables
- Backend owns auth, permission checks, organization scope, business rules and financial calculations
- No invented endpoints; use approved OpenAPI contract
- Development mocks isolated behind explicit dev-only switch
- Pin dependencies in lockfile and review security/licensing

## Quality gates
`npm run lint`, `npm run test`, `npm run build`, and `npm run test:e2e` where configured.
