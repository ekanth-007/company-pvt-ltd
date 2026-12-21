CREATE TABLE blog_posts (
    id BIGINT NOT NULL AUTO_INCREMENT,
    slug VARCHAR(180) NOT NULL,
    title VARCHAR(220) NOT NULL,
    category VARCHAR(80) NOT NULL,
    published_label VARCHAR(80) NOT NULL DEFAULT 'Editorial Guide',
    read_time VARCHAR(40) NOT NULL DEFAULT '5 min read',
    author_role VARCHAR(120) NOT NULL DEFAULT 'Friendship Editorial Team',
    summary VARCHAR(1000) NOT NULL,
    takeaways_json TEXT NOT NULL,
    sections_json LONGTEXT NOT NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'PUBLISHED',
    published_at DATETIME(6) NULL,
    created_by BIGINT NULL,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_blog_posts_slug UNIQUE (slug),
    CONSTRAINT fk_blog_posts_created_by FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL,
    INDEX idx_blog_posts_status_published (status, published_at),
    INDEX idx_blog_posts_category (category)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO permissions (code, description, created_at, updated_at) VALUES
('blogs:read', 'Read blog posts in admin CMS', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)),
('blogs:write', 'Create, edit, publish, and delete blog posts', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6));

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
JOIN permissions p ON p.code IN ('blogs:read', 'blogs:write')
WHERE r.code = 'ADMIN';

INSERT INTO blog_posts (
    slug, title, category, published_label, read_time, author_role,
    summary, takeaways_json, sections_json, status, published_at, created_at, updated_at
) VALUES
(
    'contract-first-delivery-for-react-and-spring-boot-teams',
    'Contract-First Delivery for React and Spring Boot Teams',
    'Architecture',
    'Editorial Guide',
    '6 min read',
    'Friendship Architecture Practice',
    'How aligning OpenAPI schemas, frontend Zod validation, and explicit permission boundaries prevents costly rework during multi-phase builds.',
    '["Treat the backend API contract as the single source of truth for roles, totals, and enums.","Use explicit dev-only mock boundaries rather than hardcoding fake production endpoints.","Validate payloads consistently at both the browser form edge and server boundary."]',
    '[{"heading":"Why Frontend-First Still Needs Clear API Boundaries","paragraphs":["Building the user interface early helps stakeholders validate workflows before heavy backend investment. However, inventing undocumented endpoints inside UI components creates brittle assumptions that break during integration.","At Friendship, we separate UI state management from transport contracts: forms and tables are built cleanly against expected domain shapes, while any unapproved endpoint remains explicitly gated behind configuration or isolated development flags."]},{"heading":"Keeping Authorization and Financial Math Server-Side","paragraphs":["Frontend route guards improve usability by keeping navigation relevant, but they are never a security boundary. Role permissions, organization scoping, and quotation/invoice calculations belong authoritatively on the server.","When frontend developers design components to render server-returned totals and permission flags directly, integrating the Spring Boot backend becomes predictable rather than a rewrite."]},{"heading":"Practical Checklist Before Sprint Integration","paragraphs":["Before connecting a module to live APIs, verify request/response schemas, error field mappings, pagination metadata, and empty/error states. Doing this per feature module keeps releases calm and testable."]}]',
    'PUBLISHED',
    '2026-10-01 09:00:00.000000',
    CURRENT_TIMESTAMP(6),
    CURRENT_TIMESTAMP(6)
),
(
    'scoping-an-mvp-without-accumulating-early-rewrite-debt',
    'Scoping an MVP Without Accumulating Early Rewrite Debt',
    'Product Delivery',
    'Editorial Guide',
    '5 min read',
    'Friendship Delivery Practice',
    'A practical framework for startups and SMEs to launch lean while keeping data models, accessibility, and deployment paths clean.',
    '["Cut scope by deferring secondary workflows—not by skipping validation, security, or tests.","Design clear module boundaries so phase-two features plug in cleanly.","Measure real operational bottlenecks before automating edge cases."]',
    '[{"heading":"Lean Scope vs. Fragile Shortcuts","paragraphs":["A focused MVP means solving one core workflow end-to-end with high reliability. Skipping input validation, access control, or error states rarely saves meaningful time—it simply shifts debugging into production.","Instead, reduce breadth: launch with essential roles, clear status transitions, and straightforward reporting before adding complex automation."]},{"heading":"Modular Structure That Grows With You","paragraphs":["Organizing code by business feature rather than dumping everything into shared folders lets growing teams iterate independently. When a startup expands from initial intake into full client portals and billing, clean feature modules preserve velocity."]}]',
    'PUBLISHED',
    '2026-10-02 09:00:00.000000',
    CURRENT_TIMESTAMP(6),
    CURRENT_TIMESTAMP(6)
),
(
    'building-accessible-enterprise-forms-and-data-tables',
    'Building Accessible Enterprise Forms and Data Tables',
    'Engineering Quality',
    'Editorial Guide',
    '7 min read',
    'Friendship Frontend Practice',
    'Why keyboard navigation, focus visibility, and clear status messaging make B2B applications faster and less error-prone for every user.',
    '["Connect every input label, hint, and validation error with explicit ARIA attributes.","Never rely on color alone to communicate status or validation failures.","Design responsive layouts from 360px mobile screens up to wide desktop monitors."]',
    '[{"heading":"Accessibility Is Operational Efficiency","paragraphs":["In internal operations portals and client dashboards, users spend hours navigating forms, tables, and filters. Consistent keyboard focus indicators, logical heading hierarchy, and predictable Escape/Tab behavior directly reduce fatigue and data-entry errors."]},{"heading":"Handling Loading, Empty, and Recoverable Error States","paragraphs":["Every list and detail view should distinguish cleanly between loading, zero matching records, and a failed network request with a clear retry action. Ambiguous blank screens erode user trust faster than almost any visual flaw."]}]',
    'PUBLISHED',
    '2026-10-03 09:00:00.000000',
    CURRENT_TIMESTAMP(6),
    CURRENT_TIMESTAMP(6)
),
(
    'pragmatic-cloud-readiness-for-growing-businesses',
    'Pragmatic Cloud Readiness for Growing Businesses',
    'Cloud & Security',
    'Editorial Guide',
    '5 min read',
    'Friendship Cloud & Advisory Practice',
    'Choosing boring, maintainable infrastructure foundations—observability, environment hygiene, and backups—before chasing unnecessary complexity.',
    '["Keep secrets out of frontend bundles and version control at all times.","Start with reproducible builds, health checks, and structured logs before adding orchestration overhead.","Document environment variables and deployment dependencies as part of definition of done."]',
    '[{"heading":"Match Infrastructure Complexity to Team Size","paragraphs":["Small and mid-sized teams benefit most from predictable deployments, automated backups, and clear monitoring rather than premature microservice sprawl. A well-structured modular backend paired with a static CDN-backed React build covers a remarkably wide range of business needs."]},{"heading":"Non-Negotiable Hygiene From Day One","paragraphs":["Strict CORS policies, environment-specific API base URLs, dependency auditing, and tested rollback steps cost little to establish early and protect the business as customer adoption grows."]}]',
    'PUBLISHED',
    '2026-10-04 09:00:00.000000',
    CURRENT_TIMESTAMP(6),
    CURRENT_TIMESTAMP(6)
);
