import { createBrowserRouter } from 'react-router-dom';
import { PublicLayout } from '@/app/layouts/PublicLayout';
import { AdminLayout } from '@/app/layouts/AdminLayout';
import { EmployeeLayout } from '@/app/layouts/EmployeeLayout';
import { ClientLayout } from '@/app/layouts/ClientLayout';
import { RouteGuard } from '@/features/auth/components/RouteGuard';
import { ForgotPasswordPage } from '@/features/auth/pages/ForgotPasswordPage';
import { NotFoundPage } from '@/features/auth/pages/NotFoundPage';
import { ResetPasswordPage } from '@/features/auth/pages/ResetPasswordPage';
import { SessionExpiredPage } from '@/features/auth/pages/SessionExpiredPage';
import { SignInPage } from '@/features/auth/pages/SignInPage';
import { UnauthorizedPage } from '@/features/auth/pages/UnauthorizedPage';
import { ConnectedDashboard } from '@/features/dashboard/components/ConnectedDashboard';
import { PortalModuleShell } from '@/features/dashboard/components/PortalModuleShell';
import { AdminDashboardPage } from '@/features/dashboard/pages/AdminDashboardPage';
import { ClientDashboardPage } from '@/features/dashboard/pages/ClientDashboardPage';
import { EmployeeDashboardPage } from '@/features/dashboard/pages/EmployeeDashboardPage';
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
import { PORTALS } from '@/lib/constants/roles';

/**
 * Route definitions shared between browser runtime and MemoryRouter tests.
 * Phase 3 wires SignIn/ForgotPassword/ResetPassword, RouteGuard UX wrappers,
 * and role-aware Admin, Employee, and Client dashboard shells.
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
          element: <SignInPage />,
        },
        {
          path: 'auth/forgot-password',
          element: <ForgotPasswordPage />,
        },
        {
          path: 'auth/reset-password',
          element: <ResetPasswordPage />,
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
      element: (
        <RouteGuard allowedPortals={[PORTALS.ADMIN]}>
          <AdminLayout />
        </RouteGuard>
      ),
      children: [
        {
          index: true,
          element: <ConnectedDashboard Component={AdminDashboardPage} />,
        },
        {
          path: '*',
          element: (
            <PortalModuleShell
              title="Admin Module Shell"
              subtitle="This route is protected and scaffolded inside AdminLayout for its scheduled Phase 4–10 module."
              boundaryNotice="Internal staff portal. Backend-authoritative permissions govern all API operations."
              badgeLabel="Admin Shell"
              badgeVariant="internal"
              dashboardPath="/admin"
            />
          ),
        },
      ],
    },
    {
      path: '/employee',
      element: (
        <RouteGuard allowedPortals={[PORTALS.EMPLOYEE]}>
          <EmployeeLayout />
        </RouteGuard>
      ),
      children: [
        {
          index: true,
          element: <ConnectedDashboard Component={EmployeeDashboardPage} />,
        },
        {
          path: '*',
          element: (
            <PortalModuleShell
              title="Employee Module Shell"
              subtitle="This route is protected and scaffolded inside EmployeeLayout for its scheduled Phase 7 module."
              boundaryNotice="Employee workspace will display only API-authorized employee records."
              badgeLabel="Employee Shell"
              badgeVariant="info"
              dashboardPath="/employee"
            />
          ),
        },
      ],
    },
    {
      path: '/client',
      element: (
        <RouteGuard allowedPortals={[PORTALS.CLIENT]}>
          <ClientLayout />
        </RouteGuard>
      ),
      children: [
        {
          index: true,
          element: <ConnectedDashboard Component={ClientDashboardPage} />,
        },
        {
          path: '*',
          element: (
            <PortalModuleShell
              title="Client Module Shell"
              subtitle="This route is protected and scaffolded inside ClientLayout for its scheduled Phase 8 module."
              boundaryNotice="Client-visible boundary: internal notes, private employee profiles, and staff-only activity must never render here."
              badgeLabel="Client-Visible Shell"
              badgeVariant="success"
              dashboardPath="/client"
            />
          ),
        },
      ],
    },
  ];
}

export const router = createBrowserRouter(createAppRoutes());
