import { createBrowserRouter } from 'react-router-dom';
import { PublicLayout } from '@/app/layouts/PublicLayout';
import { AdminLayout } from '@/app/layouts/AdminLayout';
import { EmployeeLayout } from '@/app/layouts/EmployeeLayout';
import { ClientLayout } from '@/app/layouts/ClientLayout';
import { AuthPlaceholderPage } from '@/features/auth/pages/AuthPlaceholderPage';
import { NotFoundPage } from '@/features/auth/pages/NotFoundPage';
import { SessionExpiredPage } from '@/features/auth/pages/SessionExpiredPage';
import { UnauthorizedPage } from '@/features/auth/pages/UnauthorizedPage';
import { PortalFoundationPage } from '@/features/dashboard/pages/PortalFoundationPage';
import { AboutPage } from '@/features/website/pages/AboutPage';
import { BlogDetailPage } from '@/features/website/pages/BlogDetailPage';
import { BlogPage } from '@/features/website/pages/BlogPage';
import { CareerDetailPage } from '@/features/website/pages/CareerDetailPage';
import { CareersPage } from '@/features/website/pages/CareersPage';
import { CaseStudiesPage } from '@/features/website/pages/CaseStudiesPage';
import { CaseStudyDetailPage } from '@/features/website/pages/CaseStudyDetailPage';
import { ContactPage } from '@/features/website/pages/ContactPage';
import { FaqPage } from '@/features/website/pages/FaqPage';
import { HomePage } from '@/features/website/pages/HomePage';
import { IndustriesPage } from '@/features/website/pages/IndustriesPage';
import { ItConsultingPage } from '@/features/website/pages/ItConsultingPage';
import { PortfolioPage } from '@/features/website/pages/PortfolioPage';
import { PricingPage } from '@/features/website/pages/PricingPage';
import { PrivacyPage } from '@/features/website/pages/PrivacyPage';
import { ServiceDetailPage } from '@/features/website/pages/ServiceDetailPage';
import { ServicesPage } from '@/features/website/pages/ServicesPage';
import { TechnologiesPage } from '@/features/website/pages/TechnologiesPage';
import { TermsPage } from '@/features/website/pages/TermsPage';

/**
 * Route definitions shared between browser runtime and MemoryRouter tests.
 * Phase 2 wires all 19 public corporate website routes; Phase 3 will wire auth guards & session bootstrap.
 */
export function createAppRoutes() {
  return [
    {
      path: '/',
      element: <PublicLayout />,
      children: [
        {
          index: true,
          element: <HomePage />,
        },
        {
          path: 'about',
          element: <AboutPage />,
        },
        {
          path: 'services',
          element: <ServicesPage />,
        },
        {
          path: 'services/:slug',
          element: <ServiceDetailPage />,
        },
        {
          path: 'it-consulting',
          element: <ItConsultingPage />,
        },
        {
          path: 'industries',
          element: <IndustriesPage />,
        },
        {
          path: 'technologies',
          element: <TechnologiesPage />,
        },
        {
          path: 'portfolio',
          element: <PortfolioPage />,
        },
        {
          path: 'case-studies',
          element: <CaseStudiesPage />,
        },
        {
          path: 'case-studies/:slug',
          element: <CaseStudyDetailPage />,
        },
        {
          path: 'pricing',
          element: <PricingPage />,
        },
        {
          path: 'blog',
          element: <BlogPage />,
        },
        {
          path: 'blog/:slug',
          element: <BlogDetailPage />,
        },
        {
          path: 'careers',
          element: <CareersPage />,
        },
        {
          path: 'careers/:slug',
          element: <CareerDetailPage />,
        },
        {
          path: 'contact',
          element: <ContactPage />,
        },
        {
          path: 'faq',
          element: <FaqPage />,
        },
        {
          path: 'privacy',
          element: <PrivacyPage />,
        },
        {
          path: 'terms',
          element: <TermsPage />,
        },
        {
          path: 'auth/sign-in',
          element: <AuthPlaceholderPage mode="sign-in" />,
        },
        {
          path: 'auth/forgot-password',
          element: <AuthPlaceholderPage mode="forgot-password" />,
        },
        {
          path: 'auth/reset-password',
          element: <AuthPlaceholderPage mode="reset-password" />,
        },
        {
          path: 'unauthorized',
          element: <UnauthorizedPage />,
        },
        {
          path: 'session-expired',
          element: <SessionExpiredPage />,
        },
        {
          path: '*',
          element: <NotFoundPage />,
        },
      ],
    },
    {
      path: '/admin',
      element: <AdminLayout />,
      children: [
        {
          index: true,
          element: (
            <PortalFoundationPage
              title="Admin Portal Foundation"
              subtitle="Business management workspace shell for CRM, sales, projects, billing, and settings."
              boundaryNotice="Internal staff portal. Backend-confirmed roles and permissions will gate routes in Phase 3."
              badgeLabel="Admin Shell"
              badgeVariant="internal"
            />
          ),
        },
        {
          path: '*',
          element: (
            <PortalFoundationPage
              title="Admin Module Shell"
              subtitle="This route is scaffolded inside AdminLayout and awaits its scheduled feature phase."
              boundaryNotice="Internal staff portal. No endpoints or fake operational data are active in Phase 1."
              badgeLabel="Admin Shell"
              badgeVariant="internal"
            />
          ),
        },
      ],
    },
    {
      path: '/employee',
      element: <EmployeeLayout />,
      children: [
        {
          index: true,
          element: (
            <PortalFoundationPage
              title="Employee Portal Foundation"
              subtitle="Delivery workspace shell for assigned projects, tasks, team directory, and documents."
              boundaryNotice="Employee workspace will display only API-authorized records once Phase 3 and Phase 7 are integrated."
              badgeLabel="Employee Shell"
              badgeVariant="info"
            />
          ),
        },
        {
          path: '*',
          element: (
            <PortalFoundationPage
              title="Employee Module Shell"
              subtitle="This route is scaffolded inside EmployeeLayout and awaits its scheduled feature phase."
              boundaryNotice="Employee workspace will display only API-authorized records once Phase 3 and Phase 7 are integrated."
              badgeLabel="Employee Shell"
              badgeVariant="info"
            />
          ),
        },
      ],
    },
    {
      path: '/client',
      element: <ClientLayout />,
      children: [
        {
          index: true,
          element: (
            <PortalFoundationPage
              title="Client Portal Foundation"
              subtitle="Client-visible engagement workspace for milestones, deliverables, quotations, invoices, and support."
              boundaryNotice="Client-visible boundary: internal notes, private employee profiles, and staff-only activity must never render here."
              badgeLabel="Client-Visible Shell"
              badgeVariant="success"
            />
          ),
        },
        {
          path: '*',
          element: (
            <PortalFoundationPage
              title="Client Module Shell"
              subtitle="This route is scaffolded inside ClientLayout and awaits its scheduled feature phase."
              boundaryNotice="Client-visible boundary: internal notes, private employee profiles, and staff-only activity must never render here."
              badgeLabel="Client-Visible Shell"
              badgeVariant="success"
            />
          ),
        },
      ],
    },
  ];
}

export const router = createBrowserRouter(createAppRoutes());
