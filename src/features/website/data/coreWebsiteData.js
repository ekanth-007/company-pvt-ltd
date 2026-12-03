/**
 * Structured public website content for Friendship core pages.
 * Content rules: honest capabilities for startups, SMEs, and growing businesses
 * in Pune and across India. No fabricated clients, testimonials, metrics,
 * certifications, partnerships, or binding prices.
 */

export const BRAND_INFO = {
  name: 'Friendship',
  tagline: 'Building Strong Connections Through Technology',
  category: 'IT Services & IT Consulting',
  region: 'Pune & across India',
  audience: 'Startups, SMEs, and growing businesses',
};

export const HOME_CONTENT = {
  seo: {
    title: 'IT Services & Consulting',
    description:
      'Friendship — Building Strong Connections Through Technology. Custom software engineering, web and mobile applications, cloud consulting, and IT advisory for startups, SMEs, and growing businesses in Pune and across India.',
  },
  hero: {
    eyebrow: 'Building Strong Connections Through Technology',
    title: 'Practical Software Engineering & IT Consulting for Growing Businesses',
    description:
      'Friendship partners with startups, SMEs, and growing enterprises in Pune and across India to design, build, modernize, and support dependable digital products and connected business platforms.',
    primaryCta: { label: 'Start an Enquiry', to: '/contact' },
    secondaryCta: { label: 'Explore Services', to: '/services' },
    highlights: [
      {
        label: 'Focus',
        value: 'Full-lifecycle software & IT advisory',
      },
      {
        label: 'Serving',
        value: 'Startups, SMEs & growing teams across India',
      },
      {
        label: 'Approach',
        value: 'Transparent architecture, security & delivery',
      },
    ],
  },
  positioning: {
    eyebrow: 'Why Friendship',
    title: 'Engineering clarity from discovery to long-term operations',
    description:
      'Technology decisions shape how quickly your team can serve customers, adapt workflows, and scale safely. We combine product engineering with hands-on IT consulting so your systems stay maintainable as your business evolves.',
    pillars: [
      {
        title: 'Connected Systems',
        description:
          'We design customer-facing portals, internal operational tools, and API integrations that work together cleanly instead of creating data silos.',
      },
      {
        title: 'Structured Delivery',
        description:
          'Clear milestones, documented architecture decisions, and reviewable progress keep stakeholders aligned from initial scoping through launch.',
      },
      {
        title: 'Security & Maintainability',
        description:
          'Role-based access boundaries, input validation, automated testing, and readable codebases are built into delivery from the start.',
      },
      {
        title: 'Collaborative Partnership',
        description:
          'Whether augmenting an existing product team or delivering an end-to-end build, we communicate directly with founders, product owners, and engineering leads.',
      },
    ],
  },
  process: {
    eyebrow: 'How We Work',
    title: 'A disciplined delivery process built for predictability',
    description:
      'Every engagement follows a clear progression so scope, technical risks, and ownership remain visible at each step.',
    steps: [
      {
        step: '01',
        title: 'Discovery & Alignment',
        description:
          'Clarify business goals, user roles, operational bottlenecks, and integration constraints before writing production code.',
      },
      {
        step: '02',
        title: 'Architecture & Experience Design',
        description:
          'Define data models, API contracts, UI flows, and security boundaries with practical technology choices.',
      },
      {
        step: '03',
        title: 'Iterative Engineering & QA',
        description:
          'Build in focused, testable increments with automated checks, responsive verification, and regular stakeholder reviews.',
      },
      {
        step: '04',
        title: 'Launch, Handover & Support',
        description:
          'Deploy cleanly with documentation, operational runbooks, and ongoing maintenance or advisory support as needed.',
      },
    ],
  },
  selectedCapabilities: {
    eyebrow: 'Selected Capabilities',
    title: 'Platforms and solutions we help organizations build',
    description:
      'Explore representative capability areas and sample engagement templates across web platforms, enterprise portals, and digital modernization.',
    items: [
      {
        title: 'Customer & Partner Portals',
        category: 'Web Applications',
        description:
          'Role-aware portals for client onboarding, project tracking, document sharing, and structured support workflows.',
        to: '/services/web-applications',
      },
      {
        title: 'Connected Business Operations (CRM & Delivery)',
        category: 'Custom Software',
        description:
          'Unified internal tools connecting lead intake, quotations, project milestones, and team workload visibility.',
        to: '/services/custom-software',
      },
      {
        title: 'Legacy Modernization & API Integration',
        category: 'Enterprise Integrations',
        description:
          'Incremental refactoring of monolithic or spreadsheet-heavy processes into maintainable services and clean APIs.',
        to: '/services/enterprise-integrations',
      },
    ],
  },
  cta: {
    title: 'Planning a new product, portal, or technology upgrade?',
    description:
      'Share your goals, timeline, and technical context with Friendship. We will review your enquiry and follow up to discuss practical next steps.',
    primaryAction: { label: 'Start an Enquiry', to: '/contact' },
    secondaryAction: { label: 'View Engagement Models', to: '/pricing' },
  },
};

export const ABOUT_CONTENT = {
  seo: {
    title: 'About Friendship',
    description:
      'Learn about Friendship, an IT Services & IT Consulting company focused on building strong connections through technology for startups, SMEs, and growing businesses.',
  },
  hero: {
    eyebrow: 'About Friendship',
    title: 'Building Strong Connections Through Technology',
    description:
      'Friendship is an IT Services & IT Consulting company based in Pune, working with startups, SMEs, and growing businesses across India to turn complex operational needs into dependable software.',
  },
  story: {
    title: 'Our Purpose & Story',
    paragraphs: [
      'Growing businesses often outgrow disconnected spreadsheets, ad-hoc tools, and rigid off-the-shelf software before they are ready for heavy enterprise suites. Friendship exists to bridge that gap with thoughtful engineering and honest IT advisory.',
      'Our name reflects how we approach technology and client relationships alike: building strong connections between business goals and engineering execution, between internal teams and customers, and between reliable legacy foundations and modern cloud capabilities.',
    ],
  },
  missionVision: [
    {
      label: 'Mission',
      title: 'Deliver practical, transparent technology',
      description:
        'Equip startups, SMEs, and growing organizations with well-engineered software, clear architecture, and dependable support without unnecessary complexity.',
    },
    {
      label: 'Approach',
      title: 'Long-term maintainability over quick patches',
      description:
        'We prioritize clean code, explicit API contracts, accessible interfaces, and documented handover so your internal team retains clarity and control.',
    },
  ],
  values: [
    {
      title: 'Clarity Over Hype',
      description:
        'We recommend technologies and architectures based on your team capacity, budget constraints, and product lifecycle—not passing trends.',
    },
    {
      title: 'Honest Communication',
      description:
        'Scope trade-offs, technical risks, and realistic timelines are surfaced early so there are no surprises during delivery.',
    },
    {
      title: 'Quality & Accessibility',
      description:
        'Responsive design, keyboard accessibility, and automated testing are treated as core engineering responsibilities.',
    },
    {
      title: 'Shared Ownership',
      description:
        'We document decisions, keep repositories clean, and work alongside your stakeholders so knowledge stays with your organization.',
    },
  ],
  disciplines: {
    title: 'Multidisciplinary Engineering & Advisory Capabilities',
    description:
      'Our delivery model brings together complementary software disciplines tailored to each engagement—without inflated layers or opaque handoffs.',
    groups: [
      {
        title: 'Product Architecture & IT Consulting',
        description:
          'Technical discovery, system design, API boundary planning, and modernization roadmaps aligned with business priorities.',
      },
      {
        title: 'Full-Stack Application Engineering',
        description:
          'Modern JavaScript/React frontends paired with structured backend services such as Java/Spring Boot and relational databases.',
      },
      {
        title: 'UI/UX & Frontend Systems',
        description:
          'Accessible, mobile-first component libraries, clear information architecture, and consistent design tokens.',
      },
      {
        title: 'Cloud, Security & Ongoing Care',
        description:
          'Deployment readiness, environment hygiene, security-conscious engineering practices, and structured post-launch maintenance.',
      },
    ],
  },
  cta: {
    title: 'Let us discuss how Friendship can support your roadmap',
    description:
      'Whether you need an advisory review or an engineering delivery partner, we welcome a straightforward conversation.',
    primaryAction: { label: 'Contact Our Team', to: '/contact' },
    secondaryAction: { label: 'Explore Services', to: '/services' },
  },
};

export const SERVICES_CATALOG = [
  {
    slug: 'custom-software',
    title: 'Custom Software',
    category: 'Engineering',
    shortSummary:
      'Tailored business applications, internal platforms, and workflow systems designed around your exact operational rules.',
    problem:
      'Off-the-shelf tools often force growing teams into awkward workarounds, manual spreadsheet reconciliation, and disconnected approvals.',
    capabilities: [
      'Domain-driven workflow applications for sales, operations, inventory, and service delivery',
      'Role-based internal portals with clear permission and audit boundaries',
      'Modular REST API design and relational data modeling',
      'Automated test suites and maintainable documentation for long-term ownership',
    ],
    process: [
      'Map existing manual or fragmented workflows and identify core domain entities',
      'Define system architecture, API contracts, and user role boundaries',
      'Deliver functional milestones incrementally with stakeholder verification',
      'Provide deployment packaging, handover documentation, and support options',
    ],
    deliverables: [
      'System architecture & domain specification',
      'Source code repository with lint, build, and test coverage',
      'Role-based UI modules and API integration layer',
      'Environment configuration and handover guide',
    ],
    faq: [
      {
        question: 'When should we choose custom software over an off-the-shelf SaaS tool?',
        answer:
          'Custom software makes sense when your core workflows, pricing logic, multi-role permissions, or customer portal requirements cannot be cleanly supported without fragile workarounds across multiple SaaS subscriptions.',
      },
      {
        question: 'Can custom software integrate with our existing accounting or CRM tools?',
        answer:
          'Yes. We design clean integration boundaries so your custom platform exchanges data reliably with existing systems where APIs or export formats are available.',
      },
    ],
  },
  {
    slug: 'web-applications',
    title: 'Web Applications',
    category: 'Engineering',
    shortSummary:
      'Responsive, accessible web platforms, SaaS products, and client/employee portals built for speed and clarity.',
    problem:
      'Slow, inconsistent, or hard-to-navigate web interfaces create friction for customers and slow down daily operations for internal staff.',
    capabilities: [
      'Single-page and modular React web applications with clean routing and state management',
      'Public marketing sites paired with authenticated admin, employee, and client portals',
      'Accessible forms, tables, dashboards, and responsive layouts from 360px mobile to desktop',
      'Performance optimization, code splitting, and SEO-friendly metadata foundations',
    ],
    process: [
      'Define user journeys, information architecture, and responsive breakpoints',
      'Establish reusable design tokens and accessible UI primitives',
      'Implement API-backed views with explicit loading, empty, and error states',
      'Verify cross-browser behavior, keyboard navigation, and production build integrity',
    ],
    deliverables: [
      'Responsive web application frontend and design system components',
      'Validated forms and structured API client modules',
      'Component and end-to-end test coverage for critical journeys',
      'Production build and deployment configuration notes',
    ],
    faq: [
      {
        question: 'Do your web applications support mobile and tablet users?',
        answer:
          'Yes. Every layout is designed to work cleanly from 360px mobile screens up through tablet and desktop viewports.',
      },
      {
        question: 'Can you build both a public website and authenticated portals together?',
        answer:
          'Yes. We regularly structure platforms where a public corporate site connects cleanly to role-specific portals while keeping public and private data strictly separated.',
      },
    ],
  },
  {
    slug: 'mobile-applications',
    title: 'Mobile Applications',
    category: 'Engineering',
    shortSummary:
      'Cross-platform and companion mobile experiences that connect field teams, customers, and core business backends.',
    problem:
      'Teams working on the move and mobile-first customers struggle when critical workflows are locked inside desktop-only interfaces.',
    capabilities: [
      'Cross-platform mobile app architecture focused on shared API contracts',
      'Offline-aware UX patterns and reliable synchronization strategies',
      'Secure authentication flows and device-appropriate navigation patterns',
      'Companion mobile portals for field staff, approvals, and customer self-service',
    ],
    process: [
      'Assess whether a responsive web app, PWA, or native/cross-platform mobile build fits best',
      'Design touch-friendly flows and define backend API requirements',
      'Develop and test across target screen sizes and network conditions',
      'Prepare release checklists and store-readiness documentation',
    ],
    deliverables: [
      'Mobile architecture recommendation and UX wireframes',
      'Cross-platform mobile application codebase',
      'API integration and authentication flow handling',
      'Testing and release readiness checklist',
    ],
    faq: [
      {
        question: 'How do you help decide between a responsive web app and a dedicated mobile app?',
        answer:
          'We evaluate offline requirements, device hardware needs, user frequency, and maintenance budget during discovery so you do not over-invest before validating the workflow.',
      },
      {
        question: 'Can a mobile app share the same backend as our web portal?',
        answer:
          'Yes. Designing a single well-versioned REST API allows web and mobile clients to share business logic and security rules cleanly.',
      },
    ],
  },
  {
    slug: 'ai-ml-automation',
    title: 'AI/ML & Automation',
    category: 'Intelligence & Workflow',
    shortSummary:
      'Practical workflow automation, document processing pipelines, and human-in-the-loop AI integrations.',
    problem:
      'Repetitive triage, manual data entry, and unstructured document review consume skilled team hours and introduce avoidable errors.',
    capabilities: [
      'Deterministic workflow automation connecting forms, notifications, and internal queues',
      'Structured extraction and classification workflows with human review checkpoints',
      'Search, summarization, and internal knowledge assistance integrated safely into portals',
      'Guardrails for privacy, validation, and fallback handling when automated outputs vary',
    ],
    process: [
      'Identify high-friction repetitive workflows where automation creates measurable clarity',
      'Define data boundaries, privacy rules, and human-approval gates',
      'Build and test automation pipelines with clear error and fallback states',
      'Monitor accuracy and refine prompts, rules, or thresholds with your team',
    ],
    deliverables: [
      'Automation feasibility and data-boundary assessment',
      'Integrated workflow scripts or API-connected automation services',
      'Validation and audit logging patterns',
      'Operational guide for exception handling',
    ],
    faq: [
      {
        question: 'Do we need massive datasets to benefit from automation?',
        answer:
          'No. Many growing businesses see immediate value from rule-based workflow automation and structured API orchestration before introducing custom machine learning models.',
      },
      {
        question: 'How do you handle sensitive business data in AI-assisted features?',
        answer:
          'We design explicit data-minimization boundaries, avoid exposing internal records to unapproved external services, and keep humans in control of consequential actions.',
      },
    ],
  },
  {
    slug: 'cloud-consulting',
    title: 'Cloud Consulting',
    category: 'Infrastructure & Operations',
    shortSummary:
      'Pragmatic cloud architecture, environment setup, migration planning, and cost-conscious deployment practices.',
    problem:
      'Unstructured cloud setups lead to fragile deployments, unclear environment drift, surprise infrastructure bills, and security blind spots.',
    capabilities: [
      'Cloud architecture reviews and environment separation (dev, staging, production)',
      'Containerized deployment workflows and CI/CD pipeline structuring',
      'Database backup, observability, and health-check readiness planning',
      'Right-sizing infrastructure to match actual startup and SME traffic patterns',
    ],
    process: [
      'Audit current hosting, deployment steps, and single points of failure',
      'Design a clean, repeatable environment and CI/CD blueprint',
      'Execute staged migration or infrastructure setup with rollback plans',
      'Document operational runbooks and hand over access controls cleanly',
    ],
    deliverables: [
      'Cloud topology and environment separation plan',
      'CI/CD build and deployment configuration',
      'Backup, logging, and monitoring checklist',
      'Infrastructure handover documentation',
    ],
    faq: [
      {
        question: 'Do you lock clients into a single cloud provider?',
        answer:
          'No. We choose hosting and cloud primitives suited to your workload, team skills, and compliance needs, keeping deployments portable where practical.',
      },
      {
        question: 'Are you an officially certified partner of specific cloud vendors?',
        answer:
          'No—we state our capabilities transparently without claiming unverified vendor badges or partner tiers. Our recommendations are vendor-neutral and grounded in engineering fit.',
      },
    ],
  },
  {
    slug: 'ui-ux',
    title: 'UI/UX',
    category: 'Design & Experience',
    shortSummary:
      'User-centered product design, design systems, and accessible interfaces tailored for real business workflows.',
    problem:
      'Cluttered screens, inconsistent components, and unclear navigation increase training time, user errors, and support requests.',
    capabilities: [
      'Information architecture, user flow mapping, and wireframe prototyping',
      'Reusable design token systems and accessible component libraries',
      'Complex workflow simplification for CRM, operations, and client portals',
      'WCAG-oriented contrast, keyboard navigation, and responsive layout verification',
    ],
    process: [
      'Understand user roles, daily tasks, and pain points across devices',
      'Structure navigation, page hierarchy, and core interaction patterns',
      'Build consistent UI tokens and interactive component states',
      'Validate usability and accessibility with real content before handoff',
    ],
    deliverables: [
      'User flow maps and responsive layout specifications',
      'Design token definitions (color, typography, spacing, focus states)',
      'Accessible reusable UI components',
      'UX review findings and polish recommendations',
    ],
    faq: [
      {
        question: 'Can you redesign an existing application without rebuilding the whole backend?',
        answer:
          'Yes. We often modernize frontend UX, navigation, and component consistency incrementally on top of existing APIs.',
      },
      {
        question: 'How do you treat accessibility in UI/UX work?',
        answer:
          'Accessibility is built into contrast ratios, semantic headings, keyboard focus rings, form labels, and screen-reader announcements rather than bolted on at the end.',
      },
    ],
  },
  {
    slug: 'cybersecurity',
    title: 'Cybersecurity',
    category: 'Security & Trust',
    shortSummary:
      'Application security reviews, access-control architecture, and secure SDLC practices to protect business data.',
    problem:
      'Rapidly built applications often ship with weak authorization checks, leaked configuration details, or missing validation boundaries.',
    capabilities: [
      'Role-based access control (RBAC) and data-visibility boundary design',
      'Frontend and API security posture reviews (CORS, session handling, input validation)',
      'Dependency hygiene, secret-management discipline, and environment hardening',
      'Security-focused code reviews aligned with OWASP web application risks',
    ],
    process: [
      'Map sensitive assets, user roles, and trust boundaries across the system',
      'Review authentication, authorization, and data-exposure pathways',
      'Prioritize actionable remediation steps with engineering teams',
      'Establish ongoing verification checks in CI and code review',
    ],
    deliverables: [
      'Trust-boundary and role-access review',
      'Prioritized application security findings and remediation guidance',
      'Secure configuration and secret-handling checklist',
      'Verification test recommendations for authorization edge cases',
    ],
    faq: [
      {
        question: 'Where should authorization checks live in a web platform?',
        answer:
          'Authoritative authentication, role checks, and record-scoping must always be enforced on the backend. Frontend route guards exist for usability only.',
      },
      {
        question: 'Do you issue formal compliance certifications?',
        answer:
          'No. We help strengthen engineering security practices and prepare technical readiness, while formal audits or certifications are conducted by accredited assessors.',
      },
    ],
  },
  {
    slug: 'it-consulting-digital-transformation',
    title: 'IT Consulting & Digital Transformation',
    category: 'Advisory',
    shortSummary:
      'Strategic technology roadmaps, vendor-neutral architecture advice, and phased modernization for growing organizations.',
    problem:
      'Decision-makers face competing technology choices and legacy bottlenecks without an objective technical roadmap tied to business priorities.',
    capabilities: [
      'Technical discovery workshops and build-vs-buy evaluations',
      'System architecture blueprints and phased modernization planning',
      'Workflow digitization from spreadsheets and manual handoffs to structured platforms',
      'Engineering process advisory covering code quality, testing, and release governance',
    ],
    process: [
      'Assess current systems, team workflows, and operational bottlenecks',
      'Evaluate practical options with trade-offs across cost, risk, and maintainability',
      'Deliver a phased roadmap with clear milestones and ownership boundaries',
      'Support execution through technical oversight or hands-on engineering',
    ],
    deliverables: [
      'Current-state assessment and bottleneck analysis',
      'Target architecture and phased transformation roadmap',
      'Build-vs-buy and integration recommendations',
      'Execution readiness brief for internal or partner teams',
    ],
    faq: [
      {
        question:
          'Can we engage Friendship purely for discovery and architecture before committing to a build?',
        answer:
          'Yes. Fixed-scope discovery and advisory engagements help validate requirements, technical feasibility, and realistic scope before full implementation.',
      },
      {
        question: 'Do you work with non-technical founders and business leaders?',
        answer:
          'Yes. We translate technical trade-offs into clear business impact, risks, and phased options so leadership can decide with confidence.',
      },
    ],
  },
  {
    slug: 'enterprise-integrations',
    title: 'Enterprise Integrations',
    category: 'Systems & Data',
    shortSummary:
      'Reliable API orchestration, data synchronization, and third-party system connectivity across your business stack.',
    problem:
      'When CRM, billing, inventory, and support systems do not talk to each other, teams waste hours re-entering data and chasing discrepancies.',
    capabilities: [
      'REST API integration layers and webhook processing pipelines',
      'Data mapping, validation, and idempotent synchronization between platforms',
      'Legacy system wrapping to expose structured data safely to modern portals',
      'Error handling, retry patterns, and reconciliation visibility',
    ],
    process: [
      'Inventory source and target systems, data ownership, and sync frequency needs',
      'Design canonical data schemas, error handling, and idempotency rules',
      'Implement and test integration flows against realistic edge cases',
      'Provide monitoring hooks and failure-recovery documentation',
    ],
    deliverables: [
      'Integration architecture and data-mapping specification',
      'API adapter and synchronization modules',
      'Validation, retry, and failure-handling test suite',
      'Integration operations and troubleshooting guide',
    ],
    faq: [
      {
        question: 'How do you prevent duplicate records or silent sync failures?',
        answer:
          'We design explicit validation schemas, idempotency keys where supported, structured error logging, and clear surfacing of sync issues for operators.',
      },
      {
        question: 'What if an older system has limited API support?',
        answer:
          'We evaluate available connectors, scheduled file exchanges, or incremental adapter services while documenting reliability boundaries clearly.',
      },
    ],
  },
  {
    slug: 'maintenance-support',
    title: 'Maintenance & Support',
    category: 'Reliability',
    shortSummary:
      'Structured post-launch care, bug triage, dependency updates, and incremental feature evolution.',
    problem:
      'Software degrades quickly after launch when dependencies age, edge-case bugs pile up, and nobody owns ongoing stability.',
    capabilities: [
      'Structured issue triage, root-cause debugging, and regression fixes',
      'Scheduled framework, library, and security dependency updates',
      'Performance diagnostics, accessibility fixes, and UI polish',
      'Incremental enhancements guided by real user feedback',
    ],
    process: [
      'Onboard onto the codebase with environment, build, and test verification',
      'Establish triage priorities and clear communication channels',
      'Deliver tested patches, dependency upgrades, and small improvements',
      'Provide concise release notes and technical health summaries',
    ],
    deliverables: [
      'Codebase onboarding and health baseline review',
      'Prioritized issue resolution and regression fixes',
      'Dependency update and build-verification log',
      'Periodic engineering status summaries',
    ],
    faq: [
      {
        question: 'Can Friendship maintain an application built by another team?',
        answer:
          'Yes, starting with a structured codebase and environment review so we can establish reliable builds, tests, and safe change workflows.',
      },
      {
        question: 'How are support scopes structured?',
        answer:
          'Ongoing maintenance is scoped through clear retainer or time-and-material models aligned to your release cadence and priority expectations.',
      },
    ],
  },
];

export const IT_CONSULTING_CONTENT = {
  seo: {
    title: 'IT Consulting & Advisory',
    description:
      'Technical discovery, system architecture, legacy modernization, and ongoing IT advisory from Friendship for startups, SMEs, and growing enterprises.',
  },
  hero: {
    eyebrow: 'IT Consulting & Digital Transformation',
    title: 'Technology Advisory Grounded in Engineering Reality',
    description:
      'Make confident architecture, modernization, and delivery decisions before committing major engineering budgets. Friendship advises founders, operations heads, and technology leaders across Pune and India.',
    primaryCta: { label: 'Request a Consulting Discussion', to: '/contact' },
    secondaryCta: { label: 'View Engagement Models', to: '/pricing' },
  },
  offerings: [
    {
      id: 'discovery',
      title: 'Technical Discovery & Scoping',
      tag: 'Pre-Build Clarity',
      description:
        'Turn high-level business objectives into concrete functional boundaries, user roles, technical risks, and a realistic delivery plan.',
      outcomes: [
        'Validated scope and phased MVP definition',
        'Build-vs-buy and integration trade-off analysis',
        'Role and data-boundary mapping across public and internal surfaces',
      ],
    },
    {
      id: 'architecture',
      title: 'System & API Architecture',
      tag: 'Foundation Design',
      description:
        'Design clean boundaries between frontend applications, backend services, databases, and third-party APIs so systems scale cleanly.',
      outcomes: [
        'Modular frontend and REST API architecture blueprint',
        'Authentication, RBAC, and tenant/organization scoping patterns',
        'Testing, observability, and deployment readiness standards',
      ],
    },
    {
      id: 'modernization',
      title: 'Legacy Modernization',
      tag: 'Incremental Upgrade',
      description:
        'Replace brittle spreadsheets, aging portals, or tightly coupled monoliths step by step without halting day-to-day operations.',
      outcomes: [
        'Risk-ranked assessment of existing workflows and technical debt',
        'Strangler-pattern or phased migration plan with minimal disruption',
        'Modern accessible web interfaces over structured APIs',
      ],
    },
    {
      id: 'advisory',
      title: 'Ongoing Technology Advisory',
      tag: 'Leadership Partner',
      description:
        'Periodic architecture reviews, vendor evaluations, code-quality governance, and engineering mentorship for growing teams.',
      outcomes: [
        'Independent review of architecture proposals and pull requests',
        'Engineering standards, CI/CD, and QA maturity guidance',
        'Clear technical communication for executive and non-technical stakeholders',
      ],
    },
  ],
  whenToEngage: [
    'You are preparing to build a customer or operations platform and need a clear blueprint before hiring or contracting.',
    'Manual spreadsheets and disconnected SaaS tools are slowing down sales, quotations, project tracking, or client reporting.',
    'An existing codebase has become hard to change safely and needs a practical refactoring roadmap.',
    'You want an objective second opinion on architecture, security boundaries, or delivery sequencing.',
  ],
  cta: {
    title: 'Need clarity before your next build or system upgrade?',
    description:
      'Tell us about your current systems and objectives. We will help scope a practical consulting or discovery engagement.',
    primaryAction: { label: 'Schedule an Enquiry', to: '/contact' },
    secondaryAction: { label: 'Explore All Services', to: '/services' },
  },
};

export const INDUSTRIES_CONTENT = {
  seo: {
    title: 'Industries We Serve',
    description:
      'How Friendship supports startups, SaaS ventures, professional services, manufacturing SMEs, healthcare operations, and commerce teams with practical software and IT consulting.',
  },
  hero: {
    eyebrow: 'Industries',
    title: 'Tailored Technology Solutions Across Growing Sectors',
    description:
      'While every organization has unique operational rules, recurring software challenges appear across industries. Below are the sectors where our engineering and consulting capabilities deliver direct operational clarity.',
  },
  industries: [
    {
      slug: 'startups-saas',
      name: 'Startups & SaaS Ventures',
      summary:
        'Helping early- and growth-stage founders move from validated idea to maintainable web products and multi-role customer platforms.',
      challenges: [
        'Balancing rapid MVP delivery with clean architecture that will not require an immediate rewrite',
        'Building reliable onboarding, role permissions, and billing-ready workflows',
      ],
      solutions: [
        'Phased product engineering with React, modular APIs, and automated test coverage',
        'Technical discovery to keep initial scope focused and verifiable',
      ],
    },
    {
      slug: 'professional-services',
      name: 'Professional & B2B Services',
      summary:
        'Connecting enquiry intake, CRM pipelines, quotations, project milestones, and client-visible portals for consulting and service firms.',
      challenges: [
        'Tracking leads, proposals, active engagements, and support tickets across scattered spreadsheets',
        'Keeping internal delivery notes strictly separated from client-facing updates',
      ],
      solutions: [
        'Unified business operations portals with clear Admin, Employee, and Client boundaries',
        'Documented approval workflows, milestone visibility, and structured support desks',
      ],
    },
    {
      slug: 'manufacturing-industrial-smes',
      name: 'Manufacturing & Industrial SMEs',
      summary:
        'Digitizing dealer portals, order tracking, quality checklists, and operational reporting for regional and multi-site businesses.',
      challenges: [
        'Manual order follow-ups, inventory status blind spots, and slow reporting across plants or distributors',
        'Connecting legacy ERP exports with modern web interfaces for staff and partners',
      ],
      solutions: [
        'Custom web dashboards, partner portals, and structured API integration layers',
        'Mobile-friendly operational forms for floor and field teams',
      ],
    },
    {
      slug: 'retail-ecommerce',
      name: 'Retail, Distribution & D2C Commerce',
      summary:
        'Supporting catalog operations, order workflows, customer support portals, and backend integrations for growing commerce teams.',
      challenges: [
        'Synchronizing product, order, and fulfilment status across storefronts and internal operations',
        'Managing customer enquiries and post-purchase support cleanly',
      ],
      solutions: [
        'Enterprise API integrations, operational dashboards, and responsive web storefronts or portals',
        'Workflow automation to reduce manual order reconciliation',
      ],
    },
    {
      slug: 'healthcare-wellness-operations',
      name: 'Healthcare & Wellness Operations',
      summary:
        'Building structured administrative, scheduling, and client communication workflows with strong access-control discipline.',
      challenges: [
        'Ensuring strict role-based separation between staff records, operational notes, and patient/client views',
        'Replacing error-prone paper or chat-based coordination with auditable workflows',
      ],
      solutions: [
        'Role-scoped web portals designed around least-privilege access principles',
        'Clear validation, audit-friendly workflows, and accessible user interfaces',
      ],
    },
    {
      slug: 'education-training',
      name: 'Education & Training Organizations',
      summary:
        'Modernizing learner portals, cohort operations, enquiry management, and administrative reporting.',
      challenges: [
        'Coordinating student enquiries, enrollments, schedules, and support across separate tools',
        'Delivering accessible web portals that work reliably on low-bandwidth and mobile devices',
      ],
      solutions: [
        'Mobile-first web applications with clean accessibility and intuitive navigation',
        'Integrated enquiry-to-enrollment CRM and cohort tracking modules',
      ],
    },
  ],
  cta: {
    title: 'Do not see your exact niche listed?',
    description:
      'Our engineering principles adapt to your domain rules. Share your operational workflow and we will explore the right technical fit.',
    primaryAction: { label: 'Discuss Your Industry Needs', to: '/contact' },
    secondaryAction: { label: 'View Services', to: '/services' },
  },
};

export const TECHNOLOGIES_CONTENT = {
  seo: {
    title: 'Technologies',
    description:
      'Core frontend, backend, data, cloud, and quality engineering technologies used by Friendship. Listed technologies represent working engineering capabilities without implied vendor certifications or partnerships.',
  },
  hero: {
    eyebrow: 'Technology Stack',
    title: 'Proven, Maintainable Technologies Chosen for Long-Term Fit',
    description:
      'We favor widely adopted, well-documented technologies with strong ecosystems—making it straightforward for your internal team to hire, maintain, and evolve what we build together.',
  },
  disclaimer: {
    title: 'Transparency Note on Technology Listings',
    description:
      'The technologies listed on this page reflect Friendship’s engineering capabilities and preferred stack choices. Listing a technology or platform does not imply official vendor partnership, formal certification, or endorsement.',
  },
  categories: [
    {
      id: 'frontend',
      title: 'Frontend & User Interface',
      description:
        'Accessible, responsive web interfaces built with modular component architectures.',
      items: [
        'React & Modern JavaScript (ES2022+)',
        'Vite & Modular Frontend Tooling',
        'Tailwind CSS & Design Token Systems',
        'Radix UI / Accessible Component Primitives',
        'React Router, TanStack Query, React Hook Form & Zod',
        'Recharts for structured data visualization',
      ],
    },
    {
      id: 'backend',
      title: 'Backend & API Engineering',
      description: 'Structured, secure server architectures and well-documented RESTful services.',
      items: [
        'Java 17+ & Spring Boot',
        'Spring Security & Role-Based Access Control',
        'RESTful APIs & OpenAPI / Swagger Contracts',
        'Node.js Services & Integration Middleware',
        'Webhook & Asynchronous Job Orchestration',
      ],
    },
    {
      id: 'data',
      title: 'Databases & Persistence',
      description:
        'Reliable relational modeling, query discipline, and structured data boundaries.',
      items: [
        'MySQL & Relational Schema Design',
        'PostgreSQL',
        'Transactional Data Modeling & Migration Discipline',
        'Caching & Session Architecture Patterns',
      ],
    },
    {
      id: 'cloud-devops',
      title: 'Cloud, Containers & Delivery',
      description: 'Repeatable builds, environment separation, and deployment readiness.',
      items: [
        'Containerization with Docker',
        'CI/CD Pipelines (GitHub Actions & Automated Checks)',
        'Linux Server & Managed Cloud Environments',
        'Environment Configuration & Secrets Hygiene',
      ],
    },
    {
      id: 'quality-testing',
      title: 'Quality, Testing & Security Practices',
      description: 'Verification built into daily development rather than left until launch.',
      items: [
        'Vitest & React Testing Library',
        'Playwright End-to-End Verification',
        'ESLint, Prettier & Accessibility Linting (jsx-a11y)',
        'OWASP-Informed Code & API Boundary Reviews',
      ],
    },
    {
      id: 'ai-automation',
      title: 'Automation & Applied AI',
      description: 'Practical workflow automation with clear validation and human oversight.',
      items: [
        'API-Driven Workflow & Notification Automation',
        'Document & Text Classification Pipelines',
        'Human-in-the-Loop Review Interfaces',
        'Structured Prompt & Output Validation Patterns',
      ],
    },
  ],
  cta: {
    title: 'Evaluating a stack for your next product or modernization?',
    description:
      'We can review your existing architecture and recommend pragmatic, maintainable technology choices.',
    primaryAction: { label: 'Talk With Our Engineers', to: '/contact' },
    secondaryAction: { label: 'IT Consulting Services', to: '/it-consulting' },
  },
};
