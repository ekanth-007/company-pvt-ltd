/**
 * Structured data for Friendship's Phase 2 engagement, careers, FAQ, and legal pages.
 * All careers, FAQ, privacy, and terms entries are clearly marked as reviewed
 * templates/placeholders until backend APIs and legal sign-off are finalized.
 */

export const CAREERS_META = {
  noticeTitle: 'Illustrative Role Templates — Direct Applications Pending API Contract',
  noticeDescription:
    'These role profiles illustrate the engineering, design, and delivery capabilities Friendship builds around. Online job applications will open once the careers backend API contract is approved.',
};

export const CAREER_CULTURE_PRINCIPLES = [
  {
    id: 'craft-reliability',
    title: 'Engineering Craft & Reliability',
    description:
      'We value maintainable architectures, automated testing, and predictable delivery over rushed shortcuts.',
  },
  {
    id: 'transparent-collaboration',
    title: 'Transparent Collaboration',
    description:
      'Engineers, designers, and delivery leads work directly with stakeholders so expectations stay clear from discovery to release.',
  },
  {
    id: 'accessible-by-default',
    title: 'Accessible & Thoughtful UX',
    description:
      'Every interface we build prioritizes keyboard navigation, clear hierarchy, and responsive usability across devices.',
  },
  {
    id: 'continuous-growth',
    title: 'Continuous Learning',
    description:
      'Structured code reviews, architecture discussions, and practical mentorship support steady growth across stacks.',
  },
];

export const CAREER_ROLE_TEMPLATES = [
  {
    slug: 'full-stack-react-java-engineer',
    title: 'Full-Stack Engineer (React & Spring Boot)',
    department: 'Engineering',
    location: 'Pune, India (Hybrid)',
    employmentType: 'Full-Time',
    experienceRange: '3–6 years',
    isTemplate: true,
    templateLabel: 'Sample Role Template',
    summary:
      'Build modular React web applications backed by RESTful Spring Boot services, structured validation, and reliable automated test suites.',
    responsibilities: [
      'Design and implement accessible frontend features using React, Tailwind CSS, TanStack Query, and React Hook Form.',
      'Collaborate with backend engineers to integrate OpenAPI-defined REST endpoints and handle loading, validation, and error states cleanly.',
      'Write unit and integration tests using Vitest, React Testing Library, and backend test suites.',
      'Participate in peer code reviews, architecture planning, and milestone delivery reviews.',
    ],
    qualifications: [
      'Practical experience building production web applications with React and Java / Spring Boot.',
      'Solid understanding of REST APIs, relational data modeling, and browser security fundamentals.',
      'Comfort writing clean, testable JavaScript (ES2022+) and structured backend code.',
      'Clear written and verbal communication skills for client and cross-functional collaboration.',
    ],
    niceToHave: [
      'Experience with WCAG 2.2 accessibility practices and responsive UI systems.',
      'Familiarity with CI/CD pipelines, Docker, and cloud deployment workflows.',
    ],
  },
  {
    slug: 'frontend-ui-accessibility-engineer',
    title: 'Frontend UI & Accessibility Engineer',
    department: 'Engineering',
    location: 'Pune, India (Hybrid)',
    employmentType: 'Full-Time',
    experienceRange: '2–5 years',
    isTemplate: true,
    templateLabel: 'Sample Role Template',
    summary:
      'Craft cohesive design systems, multi-role portal interfaces, and responsive corporate web experiences with strong accessibility standards.',
    responsibilities: [
      'Translate product specifications and design tokens into reusable, keyboard-accessible React components.',
      'Maintain consistent loading, empty, validation, and error feedback across public and portal workflows.',
      'Optimize bundle performance, semantic HTML structure, and cross-device responsiveness from 360px upward.',
      'Verify UI behavior with Vitest, React Testing Library, and Playwright end-to-end checks.',
    ],
    qualifications: [
      'Strong command of modern React, semantic HTML5, CSS/Tailwind CSS, and accessible component patterns.',
      'Experience with form validation libraries such as React Hook Form and Zod.',
      'Working knowledge of ARIA attributes, focus management, and color-contrast guidelines.',
    ],
    niceToHave: [
      'Experience with Radix UI primitives and Recharts data visualizations.',
      'Track record maintaining shared component libraries across multiple portals.',
    ],
  },
  {
    slug: 'cloud-platform-devops-engineer',
    title: 'Cloud & DevOps Engineer',
    department: 'Cloud & DevOps',
    location: 'Pune, India (Hybrid)',
    employmentType: 'Full-Time',
    experienceRange: '3–6 years',
    isTemplate: true,
    templateLabel: 'Sample Role Template',
    summary:
      'Support repeatable build pipelines, environment configuration, observability, and secure cloud infrastructure for client platforms.',
    responsibilities: [
      'Establish reproducible CI/CD workflows for frontend and Java/Spring Boot backend repositories.',
      'Manage environment isolation, secret handling practices, and zero-secret frontend deployment configurations.',
      'Configure structured logging, health checks, and baseline monitoring across staging and production environments.',
      'Partner with delivery teams on release readiness, backups, and security hardening reviews.',
    ],
    qualifications: [
      'Hands-on experience with Linux environments, containerization, and CI/CD automation.',
      'Familiarity with major cloud platforms, DNS/TLS setup, and reverse proxy configuration.',
      'Disciplined approach to least-privilege access control and infrastructure documentation.',
    ],
    niceToHave: [
      'Infrastructure-as-Code experience (e.g., Terraform) and automated security scanning.',
      'Experience supporting multi-environment MySQL and Spring Boot deployments.',
    ],
  },
  {
    slug: 'product-ui-ux-designer',
    title: 'Product UI/UX Designer',
    department: 'Design',
    location: 'Pune, India (Hybrid)',
    employmentType: 'Full-Time',
    experienceRange: '2–5 years',
    isTemplate: true,
    templateLabel: 'Sample Role Template',
    summary:
      'Shape clear user journeys, enterprise dashboard layouts, and design systems for startups, SMEs, and growing businesses.',
    responsibilities: [
      'Run discovery wireframing and information architecture reviews for web platforms and business portals.',
      'Maintain visual consistency across public marketing pages and dense operational workflows.',
      'Design explicit states for empty views, validation errors, permissions, and mobile navigation.',
      'Collaborate closely with frontend engineers during implementation and visual QA.',
    ],
    qualifications: [
      'Portfolio demonstrating clear problem-solving across SaaS, CRM, or B2B web workflows.',
      'Strong grasp of typography, spacing hierarchy, design tokens, and responsive breakpoints.',
      'Understanding of accessibility constraints including contrast and keyboard focus visibility.',
    ],
    niceToHave: [
      'Experience collaborating directly in component-driven frontend codebases.',
      'Familiarity with design-to-code handoff using Tailwind CSS scales.',
    ],
  },
  {
    slug: 'technical-project-delivery-lead',
    title: 'Technical Delivery & Project Lead',
    department: 'Advisory & Delivery',
    location: 'Pune, India (Hybrid)',
    employmentType: 'Full-Time',
    experienceRange: '5+ years',
    isTemplate: true,
    templateLabel: 'Sample Role Template',
    summary:
      'Guide discovery scoping, milestone planning, risk management, and client communication across custom software engagements.',
    responsibilities: [
      'Lead requirement workshops with client stakeholders and translate business goals into phased delivery plans.',
      'Coordinate engineering, design, and QA milestones while keeping scope, risks, and dependencies transparent.',
      'Facilitate sprint reviews, release acceptance gates, and handover documentation.',
      'Support pre-sales technical scoping alongside Friendship advisory leadership.',
    ],
    qualifications: [
      'Proven experience delivering custom web, mobile, or enterprise integration software projects.',
      'Strong analytical and stakeholder communication skills with startups and SME leadership.',
      'Ability to spot technical, schedule, and scope risks early and propose practical mitigations.',
    ],
    niceToHave: [
      'Background as a software engineer or solutions architect.',
      'Experience structuring discovery-to-MVP and retainer delivery models.',
    ],
  },
];

export const CAREER_DEPARTMENTS = [
  'All',
  ...Array.from(new Set(CAREER_ROLE_TEMPLATES.map((role) => role.department))),
];

/**
 * Look up a career role template by URL slug.
 * @param {string | undefined} slug
 */
export function getCareerRoleBySlug(slug) {
  if (!slug) return undefined;
  return CAREER_ROLE_TEMPLATES.find((role) => role.slug === slug);
}

export const FAQ_META = {
  noticeTitle: 'Reviewed Content Placeholders — Informational Guidance Only',
  noticeDescription:
    'These answers provide general information about how Friendship structures enquiries and delivery engagements. They are reviewed content placeholders and do not constitute legal advice or binding contractual commitments.',
};

export const FAQ_CATEGORIES = [
  {
    id: 'engagement-delivery',
    title: 'Engagement & Delivery',
    description: 'How Friendship plans, scopes, and executes software and consulting projects.',
    items: [
      {
        id: 'faq-discovery-process',
        category: 'Engagement & Delivery',
        question: 'How does Friendship start a new software or consulting engagement?',
        answer:
          'Most engagements begin with an initial discovery conversation to understand your business goals, current systems, timeline, and constraints. From there, we recommend either a focused discovery sprint or a phased implementation plan with clear milestones.',
      },
      {
        id: 'faq-company-stage',
        category: 'Engagement & Delivery',
        question: 'Do you work only with large enterprises, or also with startups and SMEs?',
        answer:
          'Friendship works with startups, SMEs, and growing businesses in Pune and across India. Our delivery structure scales from focused MVP builds and product modernization to multi-module business platforms.',
      },
      {
        id: 'faq-progress-visibility',
        category: 'Engagement & Delivery',
        question: 'How do clients track progress during active delivery?',
        answer:
          'We organize work into defined milestones, regular sprint demos, and written status updates. As the Friendship Client Portal rolls out alongside approved backend APIs, clients will also have unified milestone, deliverable, and support visibility.',
      },
    ],
  },
  {
    id: 'pricing-contracts',
    title: 'Pricing & Engagement Models',
    description: 'How estimates, scope changes, and commercial models are approached.',
    items: [
      {
        id: 'faq-pricing-estimates',
        category: 'Pricing & Engagement Models',
        question: 'Why does the website show budget ranges instead of fixed public prices?',
        answer:
          'Software and consulting effort depends heavily on integration complexity, compliance requirements, data migration scope, and target timelines. We share engagement models openly and prepare tailored written proposals after reviewing your actual scope.',
      },
      {
        id: 'faq-engagement-models',
        category: 'Pricing & Engagement Models',
        question: 'Which engagement models are typically available?',
        answer:
          'Depending on how well-defined the requirements are, engagements are usually structured as Fixed-Scope Discovery/MVP, Dedicated Team, Advisory Retainer, or Time & Material. Specific terms are always confirmed in a signed agreement.',
      },
    ],
  },
  {
    id: 'security-privacy',
    title: 'Security & Confidentiality',
    description: 'General practices around enquiry data, access boundaries, and code ownership.',
    items: [
      {
        id: 'faq-nda-confidentiality',
        category: 'Security & Confidentiality',
        question:
          'Can we sign an NDA before sharing detailed architecture or business requirements?',
        answer:
          'Yes. While initial contact enquiries only require high-level project context, mutual confidentiality terms can be put in place before detailed technical documentation or proprietary workflows are shared.',
      },
      {
        id: 'faq-ip-ownership',
        category: 'Security & Confidentiality',
        question: 'How are intellectual property and code ownership handled?',
        answer:
          'Intellectual property ownership, licensing of pre-existing libraries, and deliverable handover terms are explicitly defined in the governing services agreement for each engagement.',
      },
    ],
  },
  {
    id: 'support-maintenance',
    title: 'Maintenance & Technical Support',
    description: 'Post-launch stabilization, upgrades, and ongoing engineering support.',
    items: [
      {
        id: 'faq-post-launch-support',
        category: 'Maintenance & Technical Support',
        question: 'Does Friendship provide maintenance and support after launch?',
        answer:
          'Yes. Teams can continue with structured maintenance and support retainers covering dependency updates, bug resolution, performance monitoring, and incremental feature enhancements.',
      },
      {
        id: 'faq-existing-codebase',
        category: 'Maintenance & Technical Support',
        question: 'Can you audit or modernize an existing application built by another team?',
        answer:
          'Yes. Through our IT Consulting and modernization services, we review existing codebases, identify reliability or security gaps, and propose incremental improvements without unnecessary rewrites.',
      },
    ],
  },
];

export const PRIVACY_META = {
  title: 'Privacy Policy (Draft Template)',
  statusLabel: 'Draft Policy Template — Reviewed Content Placeholder',
  lastReviewedLabel: 'Template status: Pending formal legal counsel sign-off',
  legalNoticeTitle: 'Important Notice: Draft Policy Placeholder — Not Legal Advice',
  legalNoticeDescription:
    'This Privacy Policy page is a reviewed content placeholder prepared during frontend development. It does not constitute legal advice and must be reviewed and approved by qualified legal counsel before production reliance.',
};

export const PRIVACY_SECTIONS = [
  {
    id: 'overview',
    title: '1. Overview & Placeholder Scope',
    paragraphs: [
      'This draft Privacy Policy template describes how Friendship intends to handle information collected through its public corporate website and enquiry workflows.',
      'Operational details, retention periods, and statutory disclosures in this template remain subject to legal review and alignment with finalized backend data-processing systems.',
    ],
  },
  {
    id: 'information-collected',
    title: '2. Information You Provide Voluntarily',
    paragraphs: [
      'When you submit an enquiry through our Contact page, we request business contact and project scoping details so our team can evaluate and respond to your request.',
    ],
    bullets: [
      'Contact details such as your full name, work email address, phone number (if provided), and company or organization name.',
      'Project context including service interest, indicative budget range, target timeline, and your enquiry message.',
      'Confirmation of your consent to be contacted regarding your enquiry.',
    ],
  },
  {
    id: 'technical-data',
    title: '3. Technical & Security Information',
    paragraphs: [
      'Standard web hosting, API gateways, and security controls may process technical request metadata (such as browser type, timestamps, and error diagnostics) to maintain service reliability and prevent abuse.',
      'This frontend application does not embed third-party advertising trackers or store sensitive authentication secrets in browser storage.',
    ],
  },
  {
    id: 'how-we-use-data',
    title: '4. Intended Use of Information',
    paragraphs: ['Information submitted through public website forms is intended to be used for:'],
    bullets: [
      'Reviewing project enquiries and responding with relevant consultation or scoping information.',
      'Maintaining internal sales and project communication records in accordance with authorized company workflows.',
      'Protecting website availability, diagnosing errors, and preventing automated spam or misuse.',
    ],
  },
  {
    id: 'sharing-and-security',
    title: '5. Access Boundaries & Security Practices',
    paragraphs: [
      'Access to enquiry and client records inside connected Friendship portals is governed by backend authentication and role-based authorization.',
      'We aim to share information only with authorized personnel or essential infrastructure providers required to deliver requested communications or services, subject to finalized vendor and legal agreements.',
    ],
  },
  {
    id: 'your-choices',
    title: '6. Corrections, Removal & Privacy Enquiries',
    paragraphs: [
      'If you have submitted an enquiry and would like to update or request deletion of your contact details, you may reach out through our Contact page once production communication channels are published.',
    ],
  },
];

export const TERMS_META = {
  title: 'Terms of Use (Draft Template)',
  statusLabel: 'Draft Terms Template — Reviewed Content Placeholder',
  lastReviewedLabel: 'Template status: Pending formal legal counsel sign-off',
  legalNoticeTitle: 'Important Notice: Draft Terms Placeholder — Not Legal Advice',
  legalNoticeDescription:
    'These Terms of Use are a reviewed content placeholder and do not constitute legal advice. Commercial engagements, deliverables, SLAs, and liability terms are governed solely by separately executed written agreements.',
};

export const TERMS_SECTIONS = [
  {
    id: 'placeholder-status',
    title: '1. Placeholder Status & Acceptance',
    paragraphs: [
      'This Terms of Use template outlines proposed rules for accessing and using the Friendship public website. By browsing this website, you acknowledge that all published descriptions, templates, and sample materials are informational.',
      'Nothing on this public website creates a binding service contract, offer, or client-vendor relationship unless formalized in a mutually signed Master Services Agreement, Statement of Work, or similar written contract.',
    ],
  },
  {
    id: 'permitted-use',
    title: '2. Permitted Use of the Website',
    paragraphs: [
      'Visitors may use this website for lawful evaluation of Friendship services and capabilities. You agree not to:',
    ],
    bullets: [
      'Attempt unauthorized access to connected portals, APIs, or hosting infrastructure.',
      'Submit automated spam, misleading enquiries, or malicious payloads through public forms.',
      'Copy, scrape, or redistribute website materials in a manner that misrepresents Friendship’s identity or endorsements.',
    ],
  },
  {
    id: 'illustrative-content',
    title: '3. Illustrative Content, Templates & Estimates',
    paragraphs: [
      'Case study templates, career role templates, indicative budget ranges, and FAQ answers are provided for general planning context only.',
      'Any project timelines, deliverables, or financial figures are confirmed exclusively through written proposals and signed engagement agreements.',
    ],
  },
  {
    id: 'intellectual-property',
    title: '4. Intellectual Property',
    paragraphs: [
      'Unless stated otherwise, branding, copy, layout structure, and custom visual assets published on this website belong to Friendship or are used under appropriate rights.',
      'Ownership of custom software deliverables created for clients is governed by the applicable client services agreement.',
    ],
  },
  {
    id: 'disclaimers',
    title: '5. Disclaimers & Liability Template',
    paragraphs: [
      'This website and its informational content are provided on an "as-available" basis during development and review without warranties of uninterrupted availability or legal completeness.',
      'Final limitation-of-liability, indemnification, and jurisdiction clauses must be inserted and approved by legal counsel prior to formal publication.',
    ],
  },
  {
    id: 'updates-contact',
    title: '6. Revisions & Questions',
    paragraphs: [
      'Friendship may update these draft terms as legal review progresses and backend services are connected. Questions regarding website terms or commercial agreements may be directed via the Contact page.',
    ],
  },
];
