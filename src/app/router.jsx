import { createBrowserRouter } from 'react-router-dom';
import { PublicLayout } from '@/app/layouts/PublicLayout';
import { AdminLayout } from '@/app/layouts/AdminLayout';
import { EmployeeLayout } from '@/app/layouts/EmployeeLayout';
import { ClientLayout } from '@/app/layouts/ClientLayout';
import { AuthPlaceholderPage } from '@/features/auth/pages/AuthPlaceholderPage';
import { NotFoundPage } from '@/features/auth/pages/NotFoundPage';
import { SessionExpiredPage } from '@/features/auth/pages/SessionExpiredPage';
import { UnauthorizedPage } from '@/features/auth/pages/UnauthorizedPage';
import { PublicHomeFoundationPage } from '@/features/website/pages/PublicHomeFoundationPage';
import { PortalFoundationPage } from '@/features/dashboard/pages/PortalFoundationPage';

/**
 * Route definitions shared between browser runtime and MemoryRouter tests.
 * Phase 2 will add full public website routes; Phase 3 will wire auth guards & session bootstrap.
 */
export function createAppRoutes() {
  return [
    {
      path: '/',
      element: <PublicLayout />,
      children: [
        {
          index: true,
          element: <PublicHomeFoundationPage />,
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
