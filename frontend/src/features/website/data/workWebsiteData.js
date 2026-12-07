/**
 * Structured data for Friendship's public work showcase, case study templates,
 * engagement/pricing models, and editorial blog articles.
 *
 * Content integrity rules:
 * - Portfolio and case study entries are illustrative solution templates until
 *   explicitly approved by a client for public attribution.
 * - No fabricated client names, logos, testimonials, or production ROI metrics.
 * - Pricing models provide transparent structure and scope disclaimers with no
 *   invented binding prices.
 */

export const SAMPLE_TEMPLATE_LABEL = 'Sample Case Study Template — Illustrative';

export const WORK_CATEGORIES = [
  'All',
  'Web Platforms',
  'Enterprise Operations',
  'Cloud & Modernization',
  'AI & Automation',
];

export const PORTFOLIO_ITEMS = [
  {
    id: 'work-ops-portal',
    slug: 'unified-client-and-delivery-operations-portal',
    title: 'Unified Client & Delivery Operations Portal',
    category: 'Web Platforms',
    templateLabel: SAMPLE_TEMPLATE_LABEL,
    sectorContext: 'B2B Services & Multi-Team Delivery (Template)',
    summary:
      'Reference blueprint for connecting public lead intake, internal delivery tracking, and a strictly scoped client visibility portal.',
    highlights: [
      'Role-separated workspaces for operations, delivery staff, and client stakeholders',
      'Milestone tracking and document sharing with explicit visibility boundaries',
      'Contract-first REST integration designed for Spring Boot and React',
    ],
    capabilities: ['React', 'Spring Boot', 'REST APIs', 'RBAC', 'Audit Logging'],
    caseStudySlug: 'unified-client-and-delivery-operations-portal',
  },
  {
    id: 'work-erp-modernization',
    slug: 'legacy-erp-workflow-modernization',
    title: 'Legacy Workflow & Inventory Modernization',
    category: 'Cloud & Modernization',
    templateLabel: SAMPLE_TEMPLATE_LABEL,
    sectorContext: 'Mid-Market Manufacturing & Distribution (Template)',
    summary:
      'Phased modernization template replacing brittle spreadsheet and desktop workflows with modular web services and reliable reporting.',
    highlights: [
      'Strangler-fig migration plan preserving daily dispatch continuity',
      'Idempotent synchronization between warehouse records and finance exports',
      'Structured validation and role-based approval queues',
    ],
    capabilities: ['Java 17', 'MySQL', 'Docker', 'Modular Monolith', 'Automated QA'],
    caseStudySlug: 'legacy-erp-workflow-modernization',
  },
  {
    id: 'work-crm-quotation',
    slug: 'b2b-quotation-and-pipeline-workbench',
    title: 'B2B Quotation & Sales Pipeline Workbench',
    category: 'Enterprise Operations',
    templateLabel: SAMPLE_TEMPLATE_LABEL,
    sectorContext: 'Growing Consulting & Solutions Teams (Template)',
    summary:
      'Reference architecture for moving enquiry qualification, line-item quoting, and versioned proposal approvals into one auditable flow.',
    highlights: [
      'Server-authoritative pricing, tax, and discount calculation boundaries',
      'Enquiry-to-lead qualification trail with activity history',
      'Printable quotation preview and approval status tracking',
    ],
    capabilities: ['React Hook Form', 'Zod', 'Spring Security', 'OpenAPI', 'PDF Export'],
    caseStudySlug: 'b2b-quotation-and-pipeline-workbench',
  },
  {
    id: 'work-intake-triage',
    slug: 'assisted-support-triage-and-knowledge-routing',
    title: 'Assisted Support Triage & Knowledge Routing',
    category: 'AI & Automation',
    templateLabel: SAMPLE_TEMPLATE_LABEL,
    sectorContext: 'Service Desk & Customer Operations (Template)',
    summary:
      'Human-in-the-loop triage workflow template that classifies incoming requests, drafts structured summaries, and keeps internal notes private.',
    highlights: [
      'Deterministic routing rules paired with optional classification assistance',
      'Strict separation between client-visible replies and internal staff triage notes',
      'Confidence thresholds and human review before any external response',
    ],
    capabilities: ['Workflow Automation', 'REST Webhooks', 'Queue Processing', 'Guardrails'],
    caseStudySlug: 'assisted-support-triage-and-knowledge-routing',
  },
];

export const CASE_STUDY_TEMPLATES = [
  {
    slug: 'unified-client-and-delivery-operations-portal',
    title: 'Unified Client & Delivery Operations Portal',
    category: 'Web Platforms',
    templateLabel: SAMPLE_TEMPLATE_LABEL,
    timelineTemplate: 'Typical discovery + phased MVP cadence (scoped per engagement)',
    summary:
      'How Friendship structures a multi-surface web application separating public lead capture, internal operations, and client-visible milestones.',
    challenge: [
      'Growing service businesses often outgrow disconnected spreadsheets, chat threads, and email attachments for tracking client projects.',
      'Without clear data boundaries, teams risk either duplicating updates across tools or accidentally exposing internal delivery discussions to clients.',
    ],
    architectureApproach: [
      'Establish a single backend-authoritative domain model where enquiries, projects, milestones, deliverables, and support tickets share explicit visibility flags.',
      'Build distinct frontend route shells for Public, Admin, Employee, and Client workflows, ensuring the client portal renders only client-approved fields.',
      'Adopt contract-first OpenAPI specifications so frontend validation (Zod) and backend validation stay aligned across releases.',
    ],
    deliverables: [
      'Technical discovery brief, domain entity map, and role/permission matrix',
      'Responsive React + Tailwind design system with WCAG-oriented form and table primitives',
      'Spring Boot REST API integration layer with TanStack Query caching and error handling',
      'Automated component and end-to-end test suite for critical role boundaries',
    ],
    outcomeTemplate: {
      note: 'Illustrative Outcome Template — actual metrics are baselined and verified during client delivery.',
      dimensions: [
        'Single source of truth for client-visible milestone status and shared deliverables',
        'Reduced manual status-chasing across sales, delivery, and client stakeholders',
        'Auditable separation between internal delivery notes and external client updates',
      ],
    },
    technologies: ['React', 'Tailwind CSS', 'TanStack Query', 'Spring Boot', 'MySQL'],
  },
  {
    slug: 'legacy-erp-workflow-modernization',
    title: 'Legacy Workflow & Inventory Modernization',
    category: 'Cloud & Modernization',
    templateLabel: SAMPLE_TEMPLATE_LABEL,
    timelineTemplate: 'Phased discovery and incremental cutover (scoped per system)',
    summary:
      'Template for incrementally replacing aging operational spreadsheets and monolithic screens without disrupting day-to-day business continuity.',
    challenge: [
      'Operational teams frequently rely on legacy desktop forms or shared workbooks that lack audit trails, concurrent edit safety, and mobile access.',
      'A high-risk "big bang" rewrite often stalls because core business rules live undocumented inside day-to-day habits.',
    ],
    architectureApproach: [
      'Start with a focused process audit to map actual handoffs, approval gates, and exception flows before writing replacement screens.',
      'Introduce a clean API boundary around high-friction workflows first, running parallel verification checks during transition.',
      'Containerize services with reproducible environments, health checks, and structured operational logging.',
    ],
    deliverables: [
      'Legacy workflow inventory and phased migration roadmap',
      'Clean relational schema design and migration scripts with rollback verification',
      'Accessible web workbench for approvals, search, and exception handling',
      'Runbooks, environment configuration templates, and handover documentation',
    ],
    outcomeTemplate: {
      note: 'Illustrative Outcome Template — actual operational improvements are measured against agreed baseline criteria.',
      dimensions: [
        'Predictable incremental releases instead of risky all-at-once cutovers',
        'Clear audit history on inventory adjustments, approvals, and exports',
        'Lower onboarding effort for new operations staff via standardized UI patterns',
      ],
    },
    technologies: ['Java 17', 'Spring Boot', 'MySQL', 'React', 'Docker'],
  },
  {
    slug: 'b2b-quotation-and-pipeline-workbench',
    title: 'B2B Quotation & Sales Pipeline Workbench',
    category: 'Enterprise Operations',
    templateLabel: SAMPLE_TEMPLATE_LABEL,
    timelineTemplate: 'Discovery sprint + iterative release milestones',
    summary:
      'Template for standardizing enquiry intake, pipeline stage progression, and server-verified quotation generation for B2B teams.',
    challenge: [
      'Sales and delivery leads frequently assemble quotes manually in documents, causing version drift, inconsistent tax/discount handling, and slow handoffs to delivery.',
      'Enquiry context captured on the website rarely flows cleanly into structured qualification and project kickoff.',
    ],
    architectureApproach: [
      'Model enquiries, leads, organizations, opportunities, and quotations as linked lifecycle entities with clear status vocabularies.',
      'Enforce server-side calculation for subtotals, discounts, taxes, and balances while keeping the frontend focused on responsive editing and printable previews.',
      'Implement optimistic/invalidated query updates and clear validation feedback for multi-line-item forms.',
    ],
    deliverables: [
      'Structured CRM pipeline and quotation line-item UI workflows',
      'Printable and responsive quotation preview layout',
      'Role-aware review and approval state transitions backed by REST endpoints',
      'Unit and integration tests covering validation and error recovery states',
    ],
    outcomeTemplate: {
      note: 'Illustrative Outcome Template — commercial turnaround and accuracy targets are established per engagement.',
      dimensions: [
        'Elimination of client-side pricing calculation drift across quotation versions',
        'Clean handoff from qualified sales opportunity to project delivery setup',
        'Consistent status visibility across sales managers and leadership',
      ],
    },
    technologies: ['React Hook Form', 'Zod', 'Spring Boot', 'OpenAPI', 'Vitest'],
  },
  {
    slug: 'assisted-support-triage-and-knowledge-routing',
    title: 'Assisted Support Triage & Knowledge Routing',
    category: 'AI & Automation',
    templateLabel: SAMPLE_TEMPLATE_LABEL,
    timelineTemplate: 'Pilot workflow + guardrail validation phase',
    summary:
      'Template for introducing pragmatic automation into support ticket categorization and internal knowledge lookup while keeping humans in control.',
    challenge: [
      'Support teams spend significant time sorting incoming requests, identifying affected modules, and searching past resolutions.',
      'Unconstrained automation risks sending inaccurate replies or leaking internal context to external users.',
    ],
    architectureApproach: [
      'Pair deterministic metadata rules (account, priority, category) with optional AI-assisted classification and summary drafts visible only to staff.',
      'Require explicit human confirmation before any status change or client-facing response is published.',
      'Log every automated suggestion alongside human edits so teams can evaluate quality over time.',
    ],
    deliverables: [
      'Support ticket intake and staff triage workspace with separated internal notes',
      'Structured prompt/workflow boundaries with fallback to standard rule-based routing',
      'Evaluation checklist covering accuracy, privacy boundaries, and failure modes',
    ],
    outcomeTemplate: {
      note: 'Illustrative Outcome Template — evaluation benchmarks are defined on real ticket samples during pilot testing.',
      dimensions: [
        'Faster initial ticket categorization without sacrificing human oversight',
        'Zero unreviewed automated responses sent directly to clients',
        'Reusable internal knowledge capture from resolved support threads',
      ],
    },
    technologies: ['Python / Java Services', 'REST Webhooks', 'React', 'PostgreSQL / MySQL'],
  },
];

export const ENGAGEMENT_MODELS = [
  {
    id: 'fixed-scope-discovery-mvp',
    name: 'Fixed-Scope Discovery / MVP',
    badge: 'Well-defined scope',
    summary:
      'Best suited for validating a new product, scoping an architecture modernization, or delivering a clearly bounded first release.',
    howItWorks:
      'We begin with a structured discovery phase to lock down user flows, API contracts, and acceptance criteria, followed by milestone-based delivery.',
    bestFor: [
      'Startups and SMEs launching an initial v1 web or mobile platform',
      'Technical architecture audits and clickable/working prototypes',
      'Bounded feature modules with clear inputs and deliverables',
    ],
    commercialStructure:
      'Milestone-linked fixed fee established only after written scope sign-off. No binding quote is issued before discovery.',
  },
  {
    id: 'dedicated-team',
    name: 'Dedicated Team',
    badge: 'Long-term product velocity',
    summary:
      'A cross-functional Friendship engineering pod (frontend, backend, QA, and delivery lead) integrated with your product roadmap.',
    howItWorks:
      'The team operates in predictable sprint cadences with shared backlog prioritization, transparent velocity tracking, and direct engineering collaboration.',
    bestFor: [
      'Growing businesses building multi-phase platforms or internal portals',
      'Continuous product iteration where requirements evolve with user feedback',
      'Teams seeking dependable engineering capacity without lengthy hiring cycles',
    ],
    commercialStructure:
      'Monthly capacity retainer scaled to agreed team composition and sprint commitments, reviewed periodically as priorities shift.',
  },
  {
    id: 'advisory-retainer',
    name: 'Advisory Retainer',
    badge: 'Senior technical guidance',
    summary:
      'Ongoing architectural, security, code-review, and delivery governance support for internal engineering teams or founders.',
    howItWorks:
      'Scheduled architecture reviews, PR/design critiques, cloud & cost hygiene check-ins, and on-demand escalation for critical technical decisions.',
    bestFor: [
      'Founders or engineering leads needing an experienced sounding board',
      'Teams preparing for production launch, cloud migration, or vendor handoff',
      'Periodic security, accessibility, and performance readiness audits',
    ],
    commercialStructure:
      'Scoped monthly advisory hours with clearly defined response expectations and quarterly review checkpoints.',
  },
  {
    id: 'time-and-material',
    name: 'Time & Material',
    badge: 'Flexible execution',
    summary:
      'Transparent effort-based billing for evolving backlogs, legacy maintenance, integrations, and investigative engineering work.',
    howItWorks:
      'Work is planned in short iterations against prioritized tickets, with regular effort summaries and budget guardrails agreed upfront.',
    bestFor: [
      'Ongoing application maintenance, enhancements, and L2/L3 support',
      'Third-party API integrations with external dependencies or unknowns',
      'Targeted backlog burn-down where strict upfront specification is impractical',
    ],
    commercialStructure:
      'Agreed role-based effort rates billed against logged, approved work items within pre-approved monthly or sprint caps.',
  },
];

export const WEBSITE_DEVELOPMENT_PLANS = [
  {
    id: 'basic',
    tier: 'BASIC',
    name: 'Business Website',
    price: '₹2,999',
    badgeVariant: 'success',
    tagline: 'Perfect for startups, landing pages, local businesses & personal brands.',
    features: [
      'Up to 1–3 Pages Website',
      'Responsive Mobile-Friendly Design',
      'Modern UI/UX Layout',
      'Contact Form Integration',
      'WhatsApp & Chat Integration',
      'Basic SEO Setup',
      'Fast Loading Website',
      'Social Media Integration',
      'SSL Security Setup',
      'Google Map Integration',
      'Admin Panel Access',
      '1 Month Free Support',
    ],
    suitableFor: ['Freelancers', 'Small Stores', 'Consultations', 'Portfolios'],
  },
  {
    id: 'standard',
    tier: 'STANDARD',
    name: 'Professional Website',
    price: '₹4,999',
    badgeVariant: 'info',
    tagline: 'Ideal for growing businesses, service providers & portfolios.',
    features: [
      'Up to 4–5 Pages Website',
      'Fully Custom Premium Design',
      'Advanced UI/UX',
      'Speed Optimization',
      'SEO Optimized Structure',
      'Blog / News',
      'Lead Forms',
      'WhatsApp & Live Chat Integration',
      'Social Media Integration',
      'Gallery & Portfolio Section',
      'Basic On-Page SEO',
      'Security Optimization',
      'Admin Dashboard',
      'Google Analytics Integration',
      '2 Months Free Support',
    ],
    suitableFor: ['Agencies', 'Real Estate', 'Education', 'Corporates'],
  },
  {
    id: 'premium',
    tier: 'PREMIUM',
    name: 'Business Website',
    price: '₹12,999',
    badgeVariant: 'warning',
    tagline: 'Perfect for brands that need advanced features & performance.',
    features: [
      'Up to 15–20 Pages Website',
      'Fully Custom Premium Design',
      'Dynamic Website Development',
      'Advanced Animations & Effects',
      'Custom Contact & Inquiry Forms',
      'SEO Optimized Website',
      'Advanced Speed Optimization',
      'Blog & News Section',
      'Portfolio / Case Study Section',
      'CRM / API Integrations',
      'Booking / Appointment System',
      'Multi-Language Support',
      'Google Analytics & Search Console Setup',
      'Advanced Security Features',
      'Priority Support',
      '3 Months Free Support',
    ],
    suitableFor: ['Large Businesses', 'Healthcare', 'Travel', 'Finance', 'SaaS', 'Growing Brands'],
  },
  {
    id: 'enterprise',
    tier: 'ENTERPRISE',
    name: 'Custom Web Solution',
    price: '₹24,999+',
    badgeVariant: 'internal',
    tagline: 'Best for enterprise businesses & custom web applications.',
    features: [
      'Unlimited Pages',
      'Fully Custom UI/UX Design',
      'Custom Web Application Development',
      'Advanced Admin Panel',
      'API & CRM/ERP Integration',
      'Payment Gateway Integration',
      'Advanced Security & Firewall',
      'User Login & Membership',
      'Multi-Vendor / Marketplace Features',
      'Scalable Cloud Hosting Support',
      'SEO & Analytics Setup',
      'Dedicated Project Manager',
      'Priority Technical Support',
      'Ongoing Maintenance Support',
    ],
    suitableFor: ['Enterprise', 'Web Apps', 'Marketplaces', 'Large Organizations'],
  },
];

export const PRICING_SCOPE_FACTORS = [
  {
    title: 'Functional Complexity & Integrations',
    description:
      'Number of user roles, workflow approvals, third-party payment/ERP/CRM integrations, and custom reporting requirements.',
  },
  {
    title: 'Security, Compliance & Data Boundaries',
    description:
      'Role-based access depth, audit logging requirements, data residency expectations, and automated verification coverage.',
  },
  {
    title: 'Timeline & Team Composition',
    description:
      'Desired delivery pace, parallel workstreams, and mix of architecture, full-stack engineering, UI/UX, and QA specialists.',
  },
  {
    title: 'Post-Launch Support & SLA Expectations',
    description:
      'Ongoing monitoring, maintenance windows, enhancement capacity, and response-time commitments after go-live.',
  },
];

export const PRICING_FAQS = [
  {
    question: 'Why are fixed price numbers not listed on this page?',
    answer:
      'Publishing arbitrary flat prices without understanding integration complexity, security requirements, and timeline constraints leads to unrealistic estimates. Every formal quotation is prepared after an initial scoping conversation and written requirements alignment.',
  },
  {
    question: 'Can we start with a small discovery engagement before committing to a full build?',
    answer:
      'Yes. Many clients begin with a bounded Discovery & Architecture sprint that produces documented workflows, API contracts, and a realistic delivery plan before committing to full implementation.',
  },
  {
    question: 'Who owns the source code and documentation?',
    answer:
      'Ownership, licensing, and IP transfer terms are explicitly defined in the master services agreement and statement of work for each client engagement.',
  },
  {
    question: 'How are scope changes handled during delivery?',
    answer:
      'Any requested addition or change is evaluated for timeline and effort impact, documented clearly, and approved before work begins—preventing surprise billing.',
  },
];

export const BLOG_CATEGORIES = [
  'All',
  'Architecture',
  'Product Delivery',
  'Engineering Quality',
  'Cloud & Security',
];

export const BLOG_POSTS = [
  {
    slug: 'contract-first-delivery-for-react-and-spring-boot-teams',
    title: 'Contract-First Delivery for React and Spring Boot Teams',
    category: 'Architecture',
    publishedAt: 'Editorial Guide',
    readTime: '6 min read',
    authorRole: 'Friendship Architecture Practice',
    summary:
      'How aligning OpenAPI schemas, frontend Zod validation, and explicit permission boundaries prevents costly rework during multi-phase builds.',
    takeaways: [
      'Treat the backend API contract as the single source of truth for roles, totals, and enums.',
      'Use explicit dev-only mock boundaries rather than hardcoding fake production endpoints.',
      'Validate payloads consistently at both the browser form edge and server boundary.',
    ],
    sections: [
      {
        heading: 'Why Frontend-First Still Needs Clear API Boundaries',
        paragraphs: [
          'Building the user interface early helps stakeholders validate workflows before heavy backend investment. However, inventing undocumented endpoints inside UI components creates brittle assumptions that break during integration.',
          'At Friendship, we separate UI state management from transport contracts: forms and tables are built cleanly against expected domain shapes, while any unapproved endpoint remains explicitly gated behind configuration or isolated development flags.',
        ],
      },
      {
        heading: 'Keeping Authorization and Financial Math Server-Side',
        paragraphs: [
          'Frontend route guards improve usability by keeping navigation relevant, but they are never a security boundary. Role permissions, organization scoping, and quotation/invoice calculations belong authoritatively on the server.',
          'When frontend developers design components to render server-returned totals and permission flags directly, integrating the Spring Boot backend becomes predictable rather than a rewrite.',
        ],
      },
      {
        heading: 'Practical Checklist Before Sprint Integration',
        paragraphs: [
          'Before connecting a module to live APIs, verify request/response schemas, error field mappings, pagination metadata, and empty/error states. Doing this per feature module keeps releases calm and testable.',
        ],
      },
    ],
  },
  {
    slug: 'scoping-an-mvp-without-accumulating-early-rewrite-debt',
    title: 'Scoping an MVP Without Accumulating Early Rewrite Debt',
    category: 'Product Delivery',
    publishedAt: 'Editorial Guide',
    readTime: '5 min read',
    authorRole: 'Friendship Delivery Practice',
    summary:
      'A practical framework for startups and SMEs to launch lean while keeping data models, accessibility, and deployment paths clean.',
    takeaways: [
      'Cut scope by deferring secondary workflows—not by skipping validation, security, or tests.',
      'Design clear module boundaries so phase-two features plug in cleanly.',
      'Measure real operational bottlenecks before automating edge cases.',
    ],
    sections: [
      {
        heading: 'Lean Scope vs. Fragile Shortcuts',
        paragraphs: [
          'A focused MVP means solving one core workflow end-to-end with high reliability. Skipping input validation, access control, or error states rarely saves meaningful time—it simply shifts debugging into production.',
          'Instead, reduce breadth: launch with essential roles, clear status transitions, and straightforward reporting before adding complex automation.',
        ],
      },
      {
        heading: 'Modular Structure That Grows With You',
        paragraphs: [
          'Organizing code by business feature rather than dumping everything into shared folders lets growing teams iterate independently. When a startup expands from initial intake into full client portals and billing, clean feature modules preserve velocity.',
        ],
      },
    ],
  },
  {
    slug: 'building-accessible-enterprise-forms-and-data-tables',
    title: 'Building Accessible Enterprise Forms and Data Tables',
    category: 'Engineering Quality',
    publishedAt: 'Editorial Guide',
    readTime: '7 min read',
    authorRole: 'Friendship Frontend Practice',
    summary:
      'Why keyboard navigation, focus visibility, and clear status messaging make B2B applications faster and less error-prone for every user.',
    takeaways: [
      'Connect every input label, hint, and validation error with explicit ARIA attributes.',
      'Never rely on color alone to communicate status or validation failures.',
      'Design responsive layouts from 360px mobile screens up to wide desktop monitors.',
    ],
    sections: [
      {
        heading: 'Accessibility Is Operational Efficiency',
        paragraphs: [
          'In internal operations portals and client dashboards, users spend hours navigating forms, tables, and filters. Consistent keyboard focus indicators, logical heading hierarchy, and predictable Escape/Tab behavior directly reduce fatigue and data-entry errors.',
        ],
      },
      {
        heading: 'Handling Loading, Empty, and Recoverable Error States',
        paragraphs: [
          'Every list and detail view should distinguish cleanly between loading, zero matching records, and a failed network request with a clear retry action. Ambiguous blank screens erode user trust faster than almost any visual flaw.',
        ],
      },
    ],
  },
  {
    slug: 'pragmatic-cloud-readiness-for-growing-businesses',
    title: 'Pragmatic Cloud Readiness for Growing Businesses',
    category: 'Cloud & Security',
    publishedAt: 'Editorial Guide',
    readTime: '5 min read',
    authorRole: 'Friendship Cloud & Advisory Practice',
    summary:
      'Choosing boring, maintainable infrastructure foundations—observability, environment hygiene, and backups—before chasing unnecessary complexity.',
    takeaways: [
      'Keep secrets out of frontend bundles and version control at all times.',
      'Start with reproducible builds, health checks, and structured logs before adding orchestration overhead.',
      'Document environment variables and deployment dependencies as part of definition of done.',
    ],
    sections: [
      {
        heading: 'Match Infrastructure Complexity to Team Size',
        paragraphs: [
          'Small and mid-sized teams benefit most from predictable deployments, automated backups, and clear monitoring rather than premature microservice sprawl. A well-structured modular backend paired with a static CDN-backed React build covers a remarkably wide range of business needs.',
        ],
      },
      {
        heading: 'Non-Negotiable Hygiene From Day One',
        paragraphs: [
          'Strict CORS policies, environment-specific API base URLs, dependency auditing, and tested rollback steps cost little to establish early and protect the business as customer adoption grows.',
        ],
      },
    ],
  },
];
