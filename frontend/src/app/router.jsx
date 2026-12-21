import * as React from 'react';
import { createBrowserRouter } from 'react-router-dom';
import { AdminLayout } from '@/app/layouts/AdminLayout';
import { ClientLayout } from '@/app/layouts/ClientLayout';
import { EmployeeLayout } from '@/app/layouts/EmployeeLayout';
import { PublicLayout } from '@/app/layouts/PublicLayout';
import { RouteLoadingFallback } from '@/components/feedback/RouteLoadingFallback';
import { RouteGuard } from '@/features/auth/components/RouteGuard';
import { NotFoundPage } from '@/features/auth/pages/NotFoundPage';
import { SessionExpiredPage } from '@/features/auth/pages/SessionExpiredPage';
import { UnauthorizedPage } from '@/features/auth/pages/UnauthorizedPage';
import { ConnectedDashboard } from '@/features/dashboard/components/ConnectedDashboard';
import { PortalModuleShell } from '@/features/dashboard/components/PortalModuleShell';
import { HomePage } from '@/features/website/pages/HomePage';
import { PORTALS, ROLES } from '@/lib/constants/roles';

function lazyRoute(loader, exportName) {
  const LazyComponent = React.lazy(async () => {
    const mod = await loader();
    return { default: mod[exportName] };
  });

  return function LazyRouteElement(props) {
    return (
      <React.Suspense fallback={<RouteLoadingFallback />}>
        <LazyComponent {...props} />
      </React.Suspense>
    );
  };
}

// Auth pages
const ClientRegisterPage = lazyRoute(
  () => import('@/features/auth/pages/ClientRegisterPage'),
  'ClientRegisterPage'
);
const ForgotPasswordPage = lazyRoute(
  () => import('@/features/auth/pages/ForgotPasswordPage'),
  'ForgotPasswordPage'
);
const ResetPasswordPage = lazyRoute(
  () => import('@/features/auth/pages/ResetPasswordPage'),
  'ResetPasswordPage'
);
const SignInPage = lazyRoute(() => import('@/features/auth/pages/SignInPage'), 'SignInPage');

// Public website secondary pages (HomePage stays eager for LCP)
const AboutPage = lazyRoute(() => import('@/features/website/pages/AboutPage'), 'AboutPage');
const BlogDetailPage = lazyRoute(
  () => import('@/features/website/pages/BlogDetailPage'),
  'BlogDetailPage'
);
const BlogPage = lazyRoute(() => import('@/features/website/pages/BlogPage'), 'BlogPage');
const CareerDetailPage = lazyRoute(
  () => import('@/features/website/pages/CareerDetailPage'),
  'CareerDetailPage'
);
const CareersPage = lazyRoute(() => import('@/features/website/pages/CareersPage'), 'CareersPage');
const CaseStudiesPage = lazyRoute(
  () => import('@/features/website/pages/CaseStudiesPage'),
  'CaseStudiesPage'
);
const CaseStudyDetailPage = lazyRoute(
  () => import('@/features/website/pages/CaseStudyDetailPage'),
  'CaseStudyDetailPage'
);
const ContactPage = lazyRoute(() => import('@/features/website/pages/ContactPage'), 'ContactPage');
const FaqPage = lazyRoute(() => import('@/features/website/pages/FaqPage'), 'FaqPage');
const IndustriesPage = lazyRoute(
  () => import('@/features/website/pages/IndustriesPage'),
  'IndustriesPage'
);
const ItConsultingPage = lazyRoute(
  () => import('@/features/website/pages/ItConsultingPage'),
  'ItConsultingPage'
);
const PortfolioPage = lazyRoute(
  () => import('@/features/website/pages/PortfolioPage'),
  'PortfolioPage'
);
const PricingPage = lazyRoute(() => import('@/features/website/pages/PricingPage'), 'PricingPage');
const PrivacyPage = lazyRoute(() => import('@/features/website/pages/PrivacyPage'), 'PrivacyPage');
const ServiceDetailPage = lazyRoute(
  () => import('@/features/website/pages/ServiceDetailPage'),
  'ServiceDetailPage'
);
const ServicesPage = lazyRoute(
  () => import('@/features/website/pages/ServicesPage'),
  'ServicesPage'
);
const TechnologiesPage = lazyRoute(
  () => import('@/features/website/pages/TechnologiesPage'),
  'TechnologiesPage'
);
const TermsPage = lazyRoute(() => import('@/features/website/pages/TermsPage'), 'TermsPage');

// Admin portal pages
const AdminDashboardPage = lazyRoute(
  () => import('@/features/dashboard/pages/AdminDashboardPage'),
  'AdminDashboardPage'
);
const AdminBlogsPage = lazyRoute(
  () => import('@/features/blogs/pages/AdminBlogsPage'),
  'AdminBlogsPage'
);
const AdminAttendancePage = lazyRoute(
  () => import('@/features/attendance/pages/AdminAttendancePage'),
  'AdminAttendancePage'
);
const ClientDetailPage = lazyRoute(
  () => import('@/features/clients/pages/ClientDetailPage'),
  'ClientDetailPage'
);
const ClientsDirectoryPage = lazyRoute(
  () => import('@/features/clients/pages/ClientsDirectoryPage'),
  'ClientsDirectoryPage'
);
const ActivitiesPage = lazyRoute(
  () => import('@/features/crm/pages/ActivitiesPage'),
  'ActivitiesPage'
);
const ContactDetailPage = lazyRoute(
  () => import('@/features/crm/pages/ContactDetailPage'),
  'ContactDetailPage'
);
const ContactsDirectoryPage = lazyRoute(
  () => import('@/features/crm/pages/ContactsDirectoryPage'),
  'ContactsDirectoryPage'
);
const CrmWorkspacePage = lazyRoute(
  () => import('@/features/crm/pages/CrmWorkspacePage'),
  'CrmWorkspacePage'
);
const EnquiriesListPage = lazyRoute(
  () => import('@/features/crm/pages/EnquiriesListPage'),
  'EnquiriesListPage'
);
const EnquiryDetailPage = lazyRoute(
  () => import('@/features/crm/pages/EnquiryDetailPage'),
  'EnquiryDetailPage'
);
const LeadDetailPage = lazyRoute(
  () => import('@/features/crm/pages/LeadDetailPage'),
  'LeadDetailPage'
);
const LeadsListPage = lazyRoute(() => import('@/features/crm/pages/LeadsListPage'), 'LeadsListPage');
const OpportunitiesPipelinePage = lazyRoute(
  () => import('@/features/crm/pages/OpportunitiesPipelinePage'),
  'OpportunitiesPipelinePage'
);
const OpportunityDetailPage = lazyRoute(
  () => import('@/features/crm/pages/OpportunityDetailPage'),
  'OpportunityDetailPage'
);
const OrganizationDetailPage = lazyRoute(
  () => import('@/features/crm/pages/OrganizationDetailPage'),
  'OrganizationDetailPage'
);
const OrganizationsDirectoryPage = lazyRoute(
  () => import('@/features/crm/pages/OrganizationsDirectoryPage'),
  'OrganizationsDirectoryPage'
);
const DocumentsLibraryPage = lazyRoute(
  () => import('@/features/projects/pages/DocumentsLibraryPage'),
  'DocumentsLibraryPage'
);
const ProjectDetailPage = lazyRoute(
  () => import('@/features/projects/pages/ProjectDetailPage'),
  'ProjectDetailPage'
);
const ProjectsListPage = lazyRoute(
  () => import('@/features/projects/pages/ProjectsListPage'),
  'ProjectsListPage'
);
const QuotationDetailPage = lazyRoute(
  () => import('@/features/sales/pages/QuotationDetailPage'),
  'QuotationDetailPage'
);
const QuotationFormPage = lazyRoute(
  () => import('@/features/sales/pages/QuotationFormPage'),
  'QuotationFormPage'
);
const QuotationsListPage = lazyRoute(
  () => import('@/features/sales/pages/QuotationsListPage'),
  'QuotationsListPage'
);
const BillingOverviewPage = lazyRoute(
  () => import('@/features/billing/pages/BillingOverviewPage'),
  'BillingOverviewPage'
);
const InvoiceDetailPage = lazyRoute(
  () => import('@/features/billing/pages/InvoiceDetailPage'),
  'InvoiceDetailPage'
);
const FinanceOverviewPage = lazyRoute(
  () => import('@/features/finance/pages/FinanceOverviewPage'),
  'FinanceOverviewPage'
);
const FinanceIncomePage = lazyRoute(
  () => import('@/features/finance/pages/FinanceIncomePage'),
  'FinanceIncomePage'
);
const FinanceExpensesPage = lazyRoute(
  () => import('@/features/finance/pages/FinanceExpensesPage'),
  'FinanceExpensesPage'
);
const FinanceInfrastructurePage = lazyRoute(
  () => import('@/features/finance/pages/FinanceInfrastructurePage'),
  'FinanceInfrastructurePage'
);
const FinancePayrollPage = lazyRoute(
  () => import('@/features/finance/pages/FinancePayrollPage'),
  'FinancePayrollPage'
);
const FinanceAccountsPage = lazyRoute(
  () => import('@/features/finance/pages/FinanceAccountsPage'),
  'FinanceAccountsPage'
);
const FinanceStatementsPage = lazyRoute(
  () => import('@/features/finance/pages/FinanceStatementsPage'),
  'FinanceStatementsPage'
);
const FinanceBudgetsPage = lazyRoute(
  () => import('@/features/finance/pages/FinanceBudgetsPage'),
  'FinanceBudgetsPage'
);
const FinanceProjectsPage = lazyRoute(
  () => import('@/features/finance/pages/FinanceProjectsPage'),
  'FinanceProjectsPage'
);
const FinanceReportsPage = lazyRoute(
  () => import('@/features/finance/pages/FinanceReportsPage'),
  'FinanceReportsPage'
);
const FinanceAuditLogsPage = lazyRoute(
  () => import('@/features/finance/pages/FinanceAuditLogsPage'),
  'FinanceAuditLogsPage'
);
const NotificationsCenterPage = lazyRoute(
  () => import('@/features/notifications/pages/NotificationsCenterPage'),
  'NotificationsCenterPage'
);
const ReportsAnalyticsPage = lazyRoute(
  () => import('@/features/reports/pages/ReportsAnalyticsPage'),
  'ReportsAnalyticsPage'
);
const SupportTicketDetailPage = lazyRoute(
  () => import('@/features/support/pages/SupportTicketDetailPage'),
  'SupportTicketDetailPage'
);
const SupportTicketsPage = lazyRoute(
  () => import('@/features/support/pages/SupportTicketsPage'),
  'SupportTicketsPage'
);
const AdminProfilePage = lazyRoute(
  () => import('@/features/settings/pages/AdminProfilePage'),
  'AdminProfilePage'
);
const OrganizationSettingsPage = lazyRoute(
  () => import('@/features/settings/pages/OrganizationSettingsPage'),
  'OrganizationSettingsPage'
);
const UsersRolesPage = lazyRoute(
  () => import('@/features/settings/pages/UsersRolesPage'),
  'UsersRolesPage'
);
const TaskDetailPage = lazyRoute(
  () => import('@/features/tasks/pages/TaskDetailPage'),
  'TaskDetailPage'
);
const TasksWorkspacePage = lazyRoute(
  () => import('@/features/tasks/pages/TasksWorkspacePage'),
  'TasksWorkspacePage'
);
const PMWorklogsPage = lazyRoute(
  () => import('@/features/pm/pages/PMWorklogsPage'),
  'PMWorklogsPage'
);
const TeamDirectoryPage = lazyRoute(
  () => import('@/features/team/pages/TeamDirectoryPage'),
  'TeamDirectoryPage'
);
const AdminProjectRequestsPage = lazyRoute(
  () => import('@/features/company/pages/AdminProjectRequestsPage'),
  'AdminProjectRequestsPage'
);
const CompanyStructurePage = lazyRoute(
  () => import('@/features/company/pages/CompanyStructurePage'),
  'CompanyStructurePage'
);

// Employee portal pages
const EmployeeDashboardPage = lazyRoute(
  () => import('@/features/dashboard/pages/EmployeeDashboardPage'),
  'EmployeeDashboardPage'
);
const EmployeeAttendancePage = lazyRoute(
  () => import('@/features/employee/pages/EmployeeAttendancePage'),
  'EmployeeAttendancePage'
);
const EmployeeDocumentsPage = lazyRoute(
  () => import('@/features/employee/pages/EmployeeDocumentsPage'),
  'EmployeeDocumentsPage'
);
const EmployeeLeavePage = lazyRoute(
  () => import('@/features/employee/pages/EmployeeLeavePage'),
  'EmployeeLeavePage'
);
const EmployeeNotificationsPage = lazyRoute(
  () => import('@/features/employee/pages/EmployeeNotificationsPage'),
  'EmployeeNotificationsPage'
);
const EmployeeProfilePage = lazyRoute(
  () => import('@/features/employee/pages/EmployeeProfilePage'),
  'EmployeeProfilePage'
);
const EmployeeProjectDetailPage = lazyRoute(
  () => import('@/features/employee/pages/EmployeeProjectDetailPage'),
  'EmployeeProjectDetailPage'
);
const EmployeeProjectsPage = lazyRoute(
  () => import('@/features/employee/pages/EmployeeProjectsPage'),
  'EmployeeProjectsPage'
);
const EmployeeTaskDetailPage = lazyRoute(
  () => import('@/features/employee/pages/EmployeeTaskDetailPage'),
  'EmployeeTaskDetailPage'
);
const EmployeeTasksPage = lazyRoute(
  () => import('@/features/employee/pages/EmployeeTasksPage'),
  'EmployeeTasksPage'
);

// Client portal pages
const ClientDashboardPage = lazyRoute(
  () => import('@/features/dashboard/pages/ClientDashboardPage'),
  'ClientDashboardPage'
);
const ClientApprovalsPage = lazyRoute(
  () => import('@/features/clientPortal/pages/ClientApprovalsPage'),
  'ClientApprovalsPage'
);
const ClientBillingPage = lazyRoute(
  () => import('@/features/clientPortal/pages/ClientBillingPage'),
  'ClientBillingPage'
);
const ClientDocumentsPage = lazyRoute(
  () => import('@/features/clientPortal/pages/ClientDocumentsPage'),
  'ClientDocumentsPage'
);
const ClientNotificationsPage = lazyRoute(
  () => import('@/features/clientPortal/pages/ClientNotificationsPage'),
  'ClientNotificationsPage'
);
const ClientProfilePage = lazyRoute(
  () => import('@/features/clientPortal/pages/ClientProfilePage'),
  'ClientProfilePage'
);
const ClientProjectDetailPage = lazyRoute(
  () => import('@/features/clientPortal/pages/ClientProjectDetailPage'),
  'ClientProjectDetailPage'
);
const ClientProjectsPage = lazyRoute(
  () => import('@/features/clientPortal/pages/ClientProjectsPage'),
  'ClientProjectsPage'
);
const ClientProjectRequestsPage = lazyRoute(
  () => import('@/features/clientPortal/pages/ClientProjectRequestsPage'),
  'ClientProjectRequestsPage'
);
const ClientSupportDetailPage = lazyRoute(
  () => import('@/features/clientPortal/pages/ClientSupportDetailPage'),
  'ClientSupportDetailPage'
);
const ClientSupportPage = lazyRoute(
  () => import('@/features/clientPortal/pages/ClientSupportPage'),
  'ClientSupportPage'
);

/**
 * Route definitions shared between browser runtime and MemoryRouter tests.
 * Uses React.lazy + Suspense on portal, auth, and secondary website pages
 * while keeping HomePage and PublicLayout eager for fast initial LCP.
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
          path: 'crm',
          element: <CrmWorkspacePage />,
        },
        {
          path: 'crm/leads',
          element: <LeadsListPage />,
        },
        {
          path: 'crm/leads/:id',
          element: <LeadDetailPage />,
        },
        {
          path: 'crm/contacts',
          element: <ContactsDirectoryPage />,
        },
        {
          path: 'crm/contacts/:id',
          element: <ContactDetailPage />,
        },
        {
          path: 'crm/organizations',
          element: <OrganizationsDirectoryPage />,
        },
        {
          path: 'crm/organizations/:id',
          element: <OrganizationDetailPage />,
        },
        {
          path: 'crm/activities',
          element: <ActivitiesPage />,
        },
        {
          path: 'enquiries',
          element: <EnquiriesListPage />,
        },
        {
          path: 'enquiries/:id',
          element: <EnquiryDetailPage />,
        },
        {
          path: 'opportunities',
          element: <OpportunitiesPipelinePage />,
        },
        {
          path: 'opportunities/:id',
          element: <OpportunityDetailPage />,
        },
        {
          path: 'sales',
          element: <QuotationsListPage />,
        },
        {
          path: 'sales/quotations/new',
          element: <QuotationFormPage />,
        },
        {
          path: 'sales/quotations/:id',
          element: <QuotationDetailPage />,
        },
        {
          path: 'sales/quotations/:id/edit',
          element: <QuotationFormPage />,
        },
        {
          path: 'clients',
          element: <ClientsDirectoryPage />,
        },
        {
          path: 'clients/:id',
          element: <ClientDetailPage />,
        },
        {
          path: 'projects',
          element: <ProjectsListPage />,
        },
        {
          path: 'projects/:id',
          element: <ProjectDetailPage />,
        },
        {
          path: 'project-requests',
          element: <AdminProjectRequestsPage />,
        },
        {
          path: 'documents',
          element: <DocumentsLibraryPage />,
        },
        {
          path: 'tasks',
          element: <TasksWorkspacePage />,
        },
        {
          path: 'tasks/:id',
          element: <TaskDetailPage />,
        },
        {
          path: 'pm/worklogs',
          element: (
            <RouteGuard
              allowedRoles={[ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.PROJECT_MANAGER]}
            >
              <PMWorklogsPage />
            </RouteGuard>
          ),
        },
        {
          path: 'team',
          element: (
            <RouteGuard
              allowedRoles={[
                ROLES.SUPER_ADMIN,
                ROLES.ADMIN,
                ROLES.PROJECT_MANAGER,
                ROLES.DEVELOPER,
              ]}
            >
              <TeamDirectoryPage portal={PORTALS.ADMIN} />
            </RouteGuard>
          ),
        },
        {
          path: 'support',
          element: <SupportTicketsPage />,
        },
        {
          path: 'support/:id',
          element: <SupportTicketDetailPage />,
        },
        {
          path: 'finance',
          element: <RouteGuard allowedRoles={[ROLES.SUPER_ADMIN, ROLES.ADMIN]} />,
          children: [
            { index: true, element: <FinanceOverviewPage /> },
            { path: 'income', element: <FinanceIncomePage /> },
            { path: 'expenses', element: <FinanceExpensesPage /> },
            { path: 'infrastructure', element: <FinanceInfrastructurePage /> },
            { path: 'payroll', element: <FinancePayrollPage /> },
            { path: 'invoices', element: <BillingOverviewPage /> },
            { path: 'invoices/:id', element: <InvoiceDetailPage /> },
            { path: 'accounts', element: <FinanceAccountsPage /> },
            { path: 'cash-flow', element: <FinanceStatementsPage mode="CASH_FLOW" /> },
            { path: 'profit-loss', element: <FinanceStatementsPage mode="PROFIT_LOSS" /> },
            { path: 'budgets', element: <FinanceBudgetsPage /> },
            { path: 'projects', element: <FinanceProjectsPage /> },
            { path: 'reports', element: <FinanceReportsPage /> },
            { path: 'audit-logs', element: <FinanceAuditLogsPage /> },
          ],
        },
        {
          path: 'reports',
          element: <ReportsAnalyticsPage />,
        },
        {
          path: 'notifications',
          element: <NotificationsCenterPage />,
        },
        {
          path: 'users',
          element: (
            <RouteGuard allowedRoles={[ROLES.SUPER_ADMIN, ROLES.ADMIN]}>
              <UsersRolesPage />
            </RouteGuard>
          ),
        },
        {
          path: 'company',
          element: (
            <RouteGuard allowedRoles={[ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.PROJECT_MANAGER]}>
              <CompanyStructurePage />
            </RouteGuard>
          ),
        },
        {
          path: 'attendance',
          element: (
            <RouteGuard allowedRoles={[ROLES.SUPER_ADMIN, ROLES.ADMIN]}>
              <AdminAttendancePage />
            </RouteGuard>
          ),
        },
        {
          path: 'blogs',
          element: (
            <RouteGuard allowedRoles={[ROLES.SUPER_ADMIN, ROLES.ADMIN]}>
              <AdminBlogsPage />
            </RouteGuard>
          ),
        },
        {
          path: 'settings',
          element: (
            <RouteGuard allowedRoles={[ROLES.SUPER_ADMIN, ROLES.ADMIN]}>
              <OrganizationSettingsPage />
            </RouteGuard>
          ),
        },
        {
          path: 'profile',
          element: <AdminProfilePage />,
        },
        {
          path: '*',
          element: (
            <PortalModuleShell
              title="Admin Module Shell"
              subtitle="This route is protected inside AdminLayout."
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
          path: 'projects',
          element: <EmployeeProjectsPage />,
        },
        {
          path: 'projects/:id',
          element: <EmployeeProjectDetailPage />,
        },
        {
          path: 'tasks',
          element: <EmployeeTasksPage />,
        },
        {
          path: 'tasks/:id',
          element: <EmployeeTaskDetailPage />,
        },
        {
          path: 'pm/worklogs',
          element: (
            <RouteGuard allowedRoles={[ROLES.EMPLOYEE]}>
              <PMWorklogsPage />
            </RouteGuard>
          ),
        },
        {
          path: 'team',
          element: <TeamDirectoryPage portal={PORTALS.EMPLOYEE} />,
        },
        {
          path: 'documents',
          element: <EmployeeDocumentsPage />,
        },
        {
          path: 'attendance',
          element: <EmployeeAttendancePage />,
        },
        {
          path: 'leave-requests',
          element: <EmployeeLeavePage />,
        },
        {
          path: 'notifications',
          element: <EmployeeNotificationsPage />,
        },
        {
          path: 'profile',
          element: <EmployeeProfilePage />,
        },
        {
          path: '*',
          element: (
            <PortalModuleShell
              title="Employee Module Shell"
              subtitle="This route is protected and scaffolded inside EmployeeLayout."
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
      path: '/client/register',
      element: <ClientRegisterPage />,
    },
    {
      path: '/client/sign-in',
      element: <SignInPage mode="client" />,
    },
    {
      path: '/client',
      element: (
        <RouteGuard allowedPortals={[PORTALS.CLIENT]} signInPath="/client/register">
          <ClientLayout />
        </RouteGuard>
      ),
      children: [
        {
          index: true,
          element: <ConnectedDashboard Component={ClientDashboardPage} />,
        },
        {
          path: 'projects',
          element: <ClientProjectsPage />,
        },
        {
          path: 'projects/:id',
          element: <ClientProjectDetailPage />,
        },
        {
          path: 'requests',
          element: <ClientProjectRequestsPage />,
        },
        {
          path: 'documents',
          element: <ClientDocumentsPage />,
        },
        {
          path: 'billing',
          element: <ClientBillingPage />,
        },
        {
          path: 'approvals',
          element: <ClientApprovalsPage />,
        },
        {
          path: 'support',
          element: <ClientSupportPage />,
        },
        {
          path: 'support/:id',
          element: <ClientSupportDetailPage />,
        },
        {
          path: 'notifications',
          element: <ClientNotificationsPage />,
        },
        {
          path: 'profile',
          element: <ClientProfilePage />,
        },
        {
          path: '*',
          element: (
            <PortalModuleShell
              title="Client Module Shell"
              subtitle="This route is protected and scaffolded inside ClientLayout."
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
