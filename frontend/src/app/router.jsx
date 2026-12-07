import { createBrowserRouter } from 'react-router-dom';
import { PublicLayout } from '@/app/layouts/PublicLayout';
import { AdminLayout } from '@/app/layouts/AdminLayout';
import { EmployeeLayout } from '@/app/layouts/EmployeeLayout';
import { ClientLayout } from '@/app/layouts/ClientLayout';
import { RouteGuard } from '@/features/auth/components/RouteGuard';
import { ClientRegisterPage } from '@/features/auth/pages/ClientRegisterPage';
import { ForgotPasswordPage } from '@/features/auth/pages/ForgotPasswordPage';
import { NotFoundPage } from '@/features/auth/pages/NotFoundPage';
import { ResetPasswordPage } from '@/features/auth/pages/ResetPasswordPage';
import { SessionExpiredPage } from '@/features/auth/pages/SessionExpiredPage';
import { SignInPage } from '@/features/auth/pages/SignInPage';
import { UnauthorizedPage } from '@/features/auth/pages/UnauthorizedPage';
import { ClientDetailPage } from '@/features/clients/pages/ClientDetailPage';
import { ClientsDirectoryPage } from '@/features/clients/pages/ClientsDirectoryPage';
import { ActivitiesPage } from '@/features/crm/pages/ActivitiesPage';
import { ContactDetailPage } from '@/features/crm/pages/ContactDetailPage';
import { ContactsDirectoryPage } from '@/features/crm/pages/ContactsDirectoryPage';
import { CrmWorkspacePage } from '@/features/crm/pages/CrmWorkspacePage';
import { EnquiriesListPage } from '@/features/crm/pages/EnquiriesListPage';
import { EnquiryDetailPage } from '@/features/crm/pages/EnquiryDetailPage';
import { LeadDetailPage } from '@/features/crm/pages/LeadDetailPage';
import { LeadsListPage } from '@/features/crm/pages/LeadsListPage';
import { OpportunitiesPipelinePage } from '@/features/crm/pages/OpportunitiesPipelinePage';
import { OpportunityDetailPage } from '@/features/crm/pages/OpportunityDetailPage';
import { OrganizationDetailPage } from '@/features/crm/pages/OrganizationDetailPage';
import { OrganizationsDirectoryPage } from '@/features/crm/pages/OrganizationsDirectoryPage';
import { DocumentsLibraryPage } from '@/features/projects/pages/DocumentsLibraryPage';
import { ProjectDetailPage } from '@/features/projects/pages/ProjectDetailPage';
import { ProjectsListPage } from '@/features/projects/pages/ProjectsListPage';
import { QuotationDetailPage } from '@/features/sales/pages/QuotationDetailPage';
import { QuotationFormPage } from '@/features/sales/pages/QuotationFormPage';
import { QuotationsListPage } from '@/features/sales/pages/QuotationsListPage';
import { BillingOverviewPage } from '@/features/billing/pages/BillingOverviewPage';
import { InvoiceDetailPage } from '@/features/billing/pages/InvoiceDetailPage';
import { NotificationsCenterPage } from '@/features/notifications/pages/NotificationsCenterPage';
import { ReportsAnalyticsPage } from '@/features/reports/pages/ReportsAnalyticsPage';
import { SupportTicketDetailPage } from '@/features/support/pages/SupportTicketDetailPage';
import { SupportTicketsPage } from '@/features/support/pages/SupportTicketsPage';
import { AdminProfilePage } from '@/features/settings/pages/AdminProfilePage';
import { OrganizationSettingsPage } from '@/features/settings/pages/OrganizationSettingsPage';
import { UsersRolesPage } from '@/features/settings/pages/UsersRolesPage';
import { TaskDetailPage } from '@/features/tasks/pages/TaskDetailPage';
import { TasksWorkspacePage } from '@/features/tasks/pages/TasksWorkspacePage';
import { ConnectedDashboard } from '@/features/dashboard/components/ConnectedDashboard';
import { PortalModuleShell } from '@/features/dashboard/components/PortalModuleShell';
import { AdminDashboardPage } from '@/features/dashboard/pages/AdminDashboardPage';
import { ClientDashboardPage } from '@/features/dashboard/pages/ClientDashboardPage';
import { EmployeeDashboardPage } from '@/features/dashboard/pages/EmployeeDashboardPage';
import { EmployeeAttendancePage } from '@/features/employee/pages/EmployeeAttendancePage';
import { EmployeeDocumentsPage } from '@/features/employee/pages/EmployeeDocumentsPage';
import { EmployeeLeavePage } from '@/features/employee/pages/EmployeeLeavePage';
import { EmployeeNotificationsPage } from '@/features/employee/pages/EmployeeNotificationsPage';
import { EmployeeProfilePage } from '@/features/employee/pages/EmployeeProfilePage';
import { EmployeeProjectDetailPage } from '@/features/employee/pages/EmployeeProjectDetailPage';
import { EmployeeProjectsPage } from '@/features/employee/pages/EmployeeProjectsPage';
import { EmployeeTaskDetailPage } from '@/features/employee/pages/EmployeeTaskDetailPage';
import { EmployeeTasksPage } from '@/features/employee/pages/EmployeeTasksPage';
import { ClientApprovalsPage } from '@/features/clientPortal/pages/ClientApprovalsPage';
import { ClientBillingPage } from '@/features/clientPortal/pages/ClientBillingPage';
import { ClientDocumentsPage } from '@/features/clientPortal/pages/ClientDocumentsPage';
import { ClientNotificationsPage } from '@/features/clientPortal/pages/ClientNotificationsPage';
import { ClientProfilePage } from '@/features/clientPortal/pages/ClientProfilePage';
import { ClientProjectDetailPage } from '@/features/clientPortal/pages/ClientProjectDetailPage';
import { ClientProjectsPage } from '@/features/clientPortal/pages/ClientProjectsPage';
import { ClientSupportDetailPage } from '@/features/clientPortal/pages/ClientSupportDetailPage';
import { ClientSupportPage } from '@/features/clientPortal/pages/ClientSupportPage';
import { TeamDirectoryPage } from '@/features/team/pages/TeamDirectoryPage';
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
 * Phase 4 wires the Admin Dashboard and all CRM & Sales Pipeline routes inside /admin.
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
          path: 'team',
          element: <TeamDirectoryPage portal={PORTALS.ADMIN} />,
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
          path: 'billing',
          element: <BillingOverviewPage />,
        },
        {
          path: 'billing/invoices/:id',
          element: <InvoiceDetailPage />,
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
          element: <UsersRolesPage />,
        },
        {
          path: 'settings',
          element: <OrganizationSettingsPage />,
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
