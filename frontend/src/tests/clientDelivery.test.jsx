import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ToastProvider } from '@/components/feedback/ToastProvider';
import { ClientDocumentsPage } from '@/features/clientPortal/pages/ClientDocumentsPage';
import { ClientNotificationsPage } from '@/features/clientPortal/pages/ClientNotificationsPage';
import { ClientProfilePage } from '@/features/clientPortal/pages/ClientProfilePage';
import { ClientProjectDetailPage } from '@/features/clientPortal/pages/ClientProjectDetailPage';
import { ClientProjectsPage } from '@/features/clientPortal/pages/ClientProjectsPage';
import {
  sanitizeClientDocument,
  sanitizeClientMilestone,
  sanitizeClientNotification,
  sanitizeClientProfile,
  sanitizeClientProject,
} from '@/features/clientPortal/services/clientPortalService';
import { ClientDashboardPage } from '@/features/dashboard/pages/ClientDashboardPage';
import { ROLES } from '@/lib/constants/roles';
import { http } from '@/services/api/http';
import { createTestQueryClient } from '@/tests/testUtils';

if (typeof Element !== 'undefined') {
  if (!Element.prototype.hasPointerCapture) {
    Element.prototype.hasPointerCapture = () => false;
  }
  if (!Element.prototype.releasePointerCapture) {
    Element.prototype.releasePointerCapture = () => {};
  }
  if (!Element.prototype.scrollIntoView) {
    Element.prototype.scrollIntoView = () => {};
  }
}

function renderClientRoutes(initialEntries = ['/client']) {
  const queryClient = createTestQueryClient();

  const utils = render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <MemoryRouter initialEntries={initialEntries}>
          <Routes>
            <Route
              path="/client"
              element={<ClientDashboardPage user={{ name: 'Meera Joshi', role: ROLES.CLIENT }} />}
            />
            <Route path="/client/projects" element={<ClientProjectsPage />} />
            <Route path="/client/projects/:id" element={<ClientProjectDetailPage />} />
            <Route path="/client/documents" element={<ClientDocumentsPage />} />
            <Route path="/client/notifications" element={<ClientNotificationsPage />} />
            <Route path="/client/profile" element={<ClientProfilePage />} />
          </Routes>
        </MemoryRouter>
      </ToastProvider>
    </QueryClientProvider>
  );

  return { ...utils, queryClient };
}

function clearAllClientEnvs() {
  vi.stubEnv('VITE_CLIENT_DASHBOARD_ENDPOINT', '');
  vi.stubEnv('VITE_CLIENT_PROJECTS_ENDPOINT', '');
  vi.stubEnv('VITE_CLIENT_DOCUMENTS_ENDPOINT', '');
  vi.stubEnv('VITE_CLIENT_NOTIFICATIONS_ENDPOINT', '');
  vi.stubEnv('VITE_CLIENT_PROFILE_ENDPOINT', '');
}

describe('Phase 8 Client Portal — Delivery, Documents, Notifications & Profile', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  describe('API_CONTRACT_PENDING and retry states', () => {
    beforeEach(() => {
      clearAllClientEnvs();
    });

    it('renders API_CONTRACT_PENDING with retry across Dashboard, Projects, Project Detail, Documents, Notifications, and Profile', async () => {
      const routesAndHeadings = [
        ['/client', /Client Dashboard API Contract Pending/i],
        ['/client/projects', /Client Projects API Contract Pending/i],
        ['/client/projects/prj-c1', /Client Project API Contract Pending/i],
        ['/client/documents', /Client Documents API Contract Pending/i],
        ['/client/notifications', /Client Notifications API Contract Pending/i],
        ['/client/profile', /Client Profile API Contract Pending/i],
      ];

      for (const [route, expectedHeading] of routesAndHeadings) {
        const { unmount } = renderClientRoutes([route]);
        expect(await screen.findByText(expectedHeading)).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /Try again/i })).toBeInTheDocument();
        unmount();
      }
    });
  });

  describe('HTTP API Client Portal workflows', () => {
    let state;

    beforeEach(() => {
      clearAllClientEnvs();
      vi.stubEnv('VITE_CLIENT_DASHBOARD_ENDPOINT', '/api/client/dashboard');
      vi.stubEnv('VITE_CLIENT_PROJECTS_ENDPOINT', '/api/client/projects');
      vi.stubEnv('VITE_CLIENT_DOCUMENTS_ENDPOINT', '/api/client/documents');
      vi.stubEnv('VITE_CLIENT_NOTIFICATIONS_ENDPOINT', '/api/client/notifications');
      vi.stubEnv('VITE_CLIENT_PROFILE_ENDPOINT', '/api/client/profile');

      state = {
        organizations: [
          { id: 'org-1', name: 'Sahyadri FinTech Solutions Pvt. Ltd.', code: 'ORG-SF' },
          { id: 'org-2', name: 'Deccan Logistics & Warehousing', code: 'ORG-DL' },
        ],
        projects: [
          {
            id: 'prj-c1',
            code: 'PRJ-SF-01',
            name: 'Payments Gateway Modernization',
            organizationId: 'org-1',
            organizationName: 'Sahyadri FinTech Solutions Pvt. Ltd.',
            status: 'ACTIVE',
            progressPercent: 64,
            milestones: [
              {
                id: 'ms-c1',
                projectId: 'prj-c1',
                title: 'Architecture & Security Sign-Off',
                status: 'COMPLETED',
                progressPercent: 100,
              },
              {
                id: 'ms-c2',
                projectId: 'prj-c1',
                title: 'Phase 2 Settlement Webhook Integration',
                status: 'IN_PROGRESS',
                progressPercent: 65,
              },
            ],
          },
          {
            id: 'prj-c2',
            code: 'PRJ-SF-02',
            name: 'Compliance Audit Reporting Portal',
            organizationId: 'org-1',
            organizationName: 'Sahyadri FinTech Solutions Pvt. Ltd.',
            status: 'PLANNING',
            progressPercent: 25,
            milestones: [
              {
                id: 'ms-c4',
                projectId: 'prj-c2',
                title: 'Discovery & Data Mapping Sign-Off',
                status: 'IN_PROGRESS',
                progressPercent: 50,
              },
            ],
          },
          {
            id: 'prj-c3',
            code: 'PRJ-DL-01',
            name: 'Fleet Telemetry & Dispatch App',
            organizationId: 'org-2',
            organizationName: 'Deccan Logistics & Warehousing',
            status: 'COMPLETED',
            progressPercent: 100,
            milestones: [
              {
                id: 'ms-c5',
                projectId: 'prj-c3',
                title: 'Production Handover & Closure',
                status: 'COMPLETED',
                progressPercent: 100,
              },
            ],
          },
        ],
        documents: [
          {
            id: 'cdoc-1',
            projectId: 'prj-c1',
            projectName: 'Payments Gateway Modernization',
            organizationId: 'org-1',
            title: 'Gateway Integration Architecture Brief',
            fileName: 'sahyadri-gateway-architecture-v2.pdf',
            category: 'ARCHITECTURE',
            version: 'v2.0',
            visibilityScope: 'CLIENT_VISIBLE',
            capabilities: { canPreview: true, canDownload: true },
          },
          {
            id: 'cdoc-2',
            projectId: 'prj-c1',
            projectName: 'Payments Gateway Modernization',
            organizationId: 'org-1',
            title: 'Phase 2 UAT Test Readiness Summary',
            fileName: 'phase2-uat-readiness-v1.pdf',
            category: 'TEST_REPORT',
            version: 'v1.0',
            visibilityScope: 'CLIENT_VISIBLE',
            capabilities: { canPreview: true, canDownload: false },
          },
          {
            id: 'cdoc-4',
            projectId: 'prj-c3',
            projectName: 'Fleet Telemetry & Dispatch App',
            organizationId: 'org-2',
            title: 'Fleet Telemetry Handover & Operations Guide',
            fileName: 'deccan-fleet-handover-v1.pdf',
            category: 'DELIVERABLE',
            version: 'v1.2',
            visibilityScope: 'CLIENT_VISIBLE',
            capabilities: { canPreview: true, canDownload: true },
          },
        ],
        notifications: [
          {
            id: 'cn-1',
            title: 'New deliverable shared for review',
            message: 'Phase 2 UAT Test Readiness Summary shared.',
            category: 'Deliverable',
            isRead: false,
            createdAt: '2026-12-04T11:20:00Z',
            relatedPath: '/client/documents',
            relatedLabel: 'Open Shared Deliverables',
            visibilityScope: 'CLIENT_VISIBLE',
          },
          {
            id: 'cn-2',
            title: 'Milestone progress updated',
            message: 'Phase 2 reached 65% completion.',
            category: 'Milestone',
            isRead: false,
            createdAt: '2026-12-03T17:45:00Z',
            relatedPath: '/client/projects/prj-c1',
            relatedLabel: 'View Project Progress',
            visibilityScope: 'CLIENT_VISIBLE',
          },
          {
            id: 'cn-3',
            title: 'Architecture brief approved',
            message: 'Architecture & Security Sign-Off completed.',
            category: 'Milestone',
            isRead: true,
            createdAt: '2026-11-30T14:10:00Z',
            relatedPath: '/client/projects/prj-c1',
            relatedLabel: 'View Project',
            visibilityScope: 'CLIENT_VISIBLE',
          },
        ],
        profile: {
          id: 'client-user-1',
          contactName: 'Meera Joshi',
          email: 'meera.joshi@sahyadrifintech.example',
          organizationName: 'Sahyadri FinTech Solutions Pvt. Ltd.',
          role: 'CLIENT',
          accountStatus: 'ACTIVE',
          phone: '+91 20 5555 0148',
          jobTitle: 'VP Engineering & Technology',
          timezone: 'Asia/Kolkata',
          organizations: [
            { id: 'org-1', name: 'Sahyadri FinTech Solutions Pvt. Ltd.', code: 'ORG-SF' },
            { id: 'org-2', name: 'Deccan Logistics & Warehousing', code: 'ORG-DL' },
          ],
          preferences: {
            notifyMilestoneUpdates: true,
            notifyDeliverableShared: true,
            notifyApprovalRequests: true,
            notifyBillingUpdates: true,
            notifySupportReplies: true,
          },
        },
      };

      vi.spyOn(http, 'get').mockImplementation(async (url, config = {}) => {
        const params = config.params || {};
        if (url === '/api/client/dashboard') {
          const selectedOrgId = params.organizationId || 'org-1';
          const scopedProjects = state.projects.filter((p) => p.organizationId === selectedOrgId);
          const selectedProject =
            scopedProjects.find((p) => p.id === params.projectId) || scopedProjects[0] || null;
          const milestones = selectedProject?.milestones || [];
          const recentDeliverables = state.documents.filter(
            (d) => !selectedProject || d.projectId === selectedProject.id
          );
          return {
            data: {
              organizations: state.organizations,
              projects: state.projects,
              selectedOrganizationId: selectedOrgId,
              selectedProjectId: selectedProject?.id || '',
              milestones,
              recentDeliverables,
              summary: {
                activeProjectsCount: scopedProjects.length,
                completedMilestonesCount: milestones.filter((m) => m.status === 'COMPLETED').length,
                totalMilestonesCount: milestones.length,
                sharedDeliverablesCount: recentDeliverables.length,
                unreadNotificationsCount: state.notifications.filter((n) => !n.isRead).length,
              },
            },
          };
        }
        if (url === '/api/client/projects') {
          const search = String(params.search || '').toLowerCase();
          const items = state.projects.filter(
            (p) => !search || p.name.toLowerCase().includes(search)
          );
          return {
            data: {
              items,
              organizations: state.organizations,
              total: items.length,
            },
          };
        }
        if (url.startsWith('/api/client/projects/')) {
          const id = url.split('/').pop();
          const project = state.projects.find((p) => p.id === id);
          return {
            data: {
              item: project,
              milestones: project?.milestones || [],
              deliverables: state.documents.filter((d) => d.projectId === id),
            },
          };
        }
        if (url === '/api/client/documents') {
          const search = String(params.search || '').toLowerCase();
          const items = state.documents.filter(
            (d) => !search || d.title.toLowerCase().includes(search)
          );
          return {
            data: {
              items,
              total: items.length,
              filters: { organizations: state.organizations, projects: state.projects },
            },
          };
        }
        if (url === '/api/client/notifications') {
          const unreadCount = state.notifications.filter((n) => !n.isRead).length;
          const items = params.unreadOnly
            ? state.notifications.filter((n) => !n.isRead)
            : state.notifications;
          return { data: { items, unreadCount, total: items.length } };
        }
        if (url === '/api/client/profile') {
          return {
            data: {
              item: state.profile,
              capabilities: { canEditProfile: true, canEditPreferences: true },
            },
          };
        }
        return { data: {} };
      });

      vi.spyOn(http, 'patch').mockImplementation(async (url, body) => {
        if (url.startsWith('/api/client/notifications/') && url.endsWith('/read')) {
          const id = url.split('/')[4];
          const notif = state.notifications.find((n) => n.id === id);
          if (notif) notif.isRead = true;
          return { data: { item: notif } };
        }
        if (url === '/api/client/profile') {
          state.profile = {
            ...state.profile,
            ...body,
            preferences: {
              notifyMilestoneUpdates: Boolean(body.notifyMilestoneUpdates),
              notifyDeliverableShared: Boolean(body.notifyDeliverableShared),
              notifyApprovalRequests: Boolean(body.notifyApprovalRequests),
              notifyBillingUpdates: Boolean(body.notifyBillingUpdates),
              notifySupportReplies: Boolean(body.notifySupportReplies),
            },
          };
          return { data: { item: state.profile } };
        }
        return { data: {} };
      });

      vi.spyOn(http, 'post').mockImplementation(async (url) => {
        if (url === '/api/client/notifications/mark-all-read') {
          state.notifications = state.notifications.map((n) => ({ ...n, isRead: true }));
          return { data: { updated: state.notifications.length } };
        }
        return { data: {} };
      });
    });

    it('renders ClientDashboardPage with org/project switcher, overview summary, and milestone progress', async () => {
      const user = userEvent.setup();
      renderClientRoutes(['/client']);

      expect(
        await screen.findByRole('heading', { level: 3, name: 'Payments Gateway Modernization' })
      ).toBeInTheDocument();
      expect(screen.getByText('64% complete')).toBeInTheDocument();
      expect(screen.getByText('Architecture & Security Sign-Off')).toBeInTheDocument();
      expect(screen.getByText('Phase 2 Settlement Webhook Integration')).toBeInTheDocument();

      // Switch project within first organization
      const projectSelect = screen.getByRole('combobox', { name: /Switch active project/i });
      await user.click(projectSelect);
      await user.click(
        screen.getByRole('option', { name: /PRJ-SF-02 — Compliance Audit Reporting Portal/i })
      );

      expect(
        await screen.findByRole('heading', { level: 3, name: 'Compliance Audit Reporting Portal' })
      ).toBeInTheDocument();
      expect(screen.getByText('25% complete')).toBeInTheDocument();
      expect(screen.getByText('Discovery & Data Mapping Sign-Off')).toBeInTheDocument();

      // Switch organization
      const orgSelect = screen.getByRole('combobox', { name: /Switch organization/i });
      await user.click(orgSelect);
      await user.click(screen.getByRole('option', { name: /Deccan Logistics & Warehousing/i }));

      expect(
        await screen.findByRole('heading', { level: 3, name: 'Fleet Telemetry & Dispatch App' })
      ).toBeInTheDocument();
      expect(screen.getByText('100% complete')).toBeInTheDocument();
      expect(screen.getByText('Production Handover & Closure')).toBeInTheDocument();
    });

    it('supports ClientProjectsPage search/filters and ClientProjectDetailPage milestones & deliverables', async () => {
      const user = userEvent.setup();
      renderClientRoutes(['/client/projects']);

      expect(await screen.findByText('Payments Gateway Modernization')).toBeInTheDocument();
      expect(screen.getByText('Compliance Audit Reporting Portal')).toBeInTheDocument();
      expect(screen.getByText('Fleet Telemetry & Dispatch App')).toBeInTheDocument();

      const searchInput = screen.getByLabelText(/Search Projects/i);
      await user.type(searchInput, 'Telemetry');

      await waitFor(() => {
        expect(screen.getByText('Fleet Telemetry & Dispatch App')).toBeInTheDocument();
        expect(screen.queryByText('Payments Gateway Modernization')).not.toBeInTheDocument();
      });

      await user.click(screen.getByRole('button', { name: /Clear filters/i }));
      expect(await screen.findByText('Payments Gateway Modernization')).toBeInTheDocument();

      await user.click(screen.getByRole('link', { name: 'Payments Gateway Modernization' }));

      expect(
        await screen.findByRole('heading', { level: 3, name: 'Payments Gateway Modernization' })
      ).toBeInTheDocument();
      expect(screen.getByText('Architecture & Security Sign-Off')).toBeInTheDocument();

      await user.click(screen.getByRole('tab', { name: /Shared Deliverables/i }));
      expect(await screen.findByText('Gateway Integration Architecture Brief')).toBeInTheDocument();
      expect(screen.getByText('Phase 2 UAT Test Readiness Summary')).toBeInTheDocument();
    });

    it('renders ClientDocumentsPage with capability-gated preview and download controls', async () => {
      const user = userEvent.setup();
      renderClientRoutes(['/client/documents']);

      expect(await screen.findByText('Gateway Integration Architecture Brief')).toBeInTheDocument();
      expect(screen.getByText('Phase 2 UAT Test Readiness Summary')).toBeInTheDocument();

      const downloadRestrictedBtn = screen.getByRole('button', {
        name: /Download restricted for Phase 2 UAT Test Readiness Summary/i,
      });
      expect(downloadRestrictedBtn).toBeDisabled();

      const downloadAllowedBtn = screen.getByRole('button', {
        name: /Download Gateway Integration Architecture Brief/i,
      });
      expect(downloadAllowedBtn).toBeEnabled();

      await user.click(
        screen.getByRole('button', { name: /Preview Phase 2 UAT Test Readiness Summary/i })
      );

      const dialog = await screen.findByRole('dialog');
      expect(within(dialog).getByText(/Preview-Only Access/i)).toBeInTheDocument();
      await user.click(within(dialog).getByRole('button', { name: /^Close$/i }));

      const searchInput = screen.getByLabelText(/Search Deliverables/i);
      await user.type(searchInput, 'Handover');
      await waitFor(() => {
        expect(screen.getByText('Fleet Telemetry Handover & Operations Guide')).toBeInTheDocument();
        expect(
          screen.queryByText('Gateway Integration Architecture Brief')
        ).not.toBeInTheDocument();
      });
    });

    it('supports ClientNotificationsPage unread filter, mark-read, mark-all-read, and safe deep links', async () => {
      const user = userEvent.setup();
      renderClientRoutes(['/client/notifications']);

      expect(await screen.findByText('Unread: 2')).toBeInTheDocument();
      expect(screen.getByText('New deliverable shared for review')).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /Open Shared Deliverables/i })).toHaveAttribute(
        'href',
        '/client/documents'
      );

      const markReadButtons = screen.getAllByRole('button', { name: /Mark as read/i });
      await user.click(markReadButtons[0]);

      expect(await screen.findByText('Unread: 1')).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /Unread Only/i }));
      expect(await screen.findByText('Milestone progress updated')).toBeInTheDocument();
      expect(screen.queryByText('Architecture brief approved')).not.toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /Mark all as read/i }));
      expect(await screen.findByText('Unread: 0')).toBeInTheDocument();
    });

    it('updates ClientProfilePage contact details and notification preferences', async () => {
      const user = userEvent.setup();
      renderClientRoutes(['/client/profile']);

      const nameInput = await screen.findByLabelText(/Contact Name/i);
      expect(nameInput).toHaveValue('Meera Joshi');

      const phoneInput = screen.getByLabelText(/Phone Number/i);
      await user.clear(phoneInput);
      await user.type(phoneInput, '+91 20 5555 0199');

      const billingCheckbox = screen.getByLabelText(
        /Notify me on quotations, invoices, and payment updates/i
      );
      expect(billingCheckbox).toBeChecked();
      await user.click(billingCheckbox);
      expect(billingCheckbox).not.toBeChecked();

      await user.click(screen.getByRole('button', { name: /Save Profile/i }));
      expect(await screen.findByText(/Profile updated/i)).toBeInTheDocument();
    });
  });

  describe('Privacy boundary & sanitizer enforcement', () => {
    it('strips internalNotes, internalComments, staffNotes, internalDocuments, privateEmployeeInfo, and INTERNAL_ONLY records in service sanitizers', () => {
      expect(
        sanitizeClientProject({
          id: 'p1',
          name: 'Hidden Internal Project',
          visibility: 'INTERNAL_ONLY',
        })
      ).toBeNull();

      const sanitizedProject = sanitizeClientProject({
        id: 'p2',
        name: 'Client Portal Project',
        organizationId: 'org-1',
        organizationName: 'Acme Corp',
        internalNotes: 'SECRET_INTERNAL_PROJECT_NOTE',
        internalComments: ['SECRET_COMMENT'],
        staffNotes: 'SECRET_STAFF_NOTE',
        internalDocuments: [{ id: 'idoc', title: 'SECRET_INTERNAL_DOC' }],
        privateEmployeeInfo: { salary: 'SECRET_SALARY', personalPhone: '9999999999' },
        deliveryLead: {
          name: 'Vikram Kulkarni',
          roleTitle: 'Delivery Lead',
          personalEmail: 'vikram-private@example.com',
          salary: '100000',
        },
      });
      expect(JSON.stringify(sanitizedProject)).not.toMatch(/SECRET_|personalEmail|salary/);

      expect(
        sanitizeClientMilestone({
          id: 'm1',
          title: 'Secret Staff Milestone',
          visibilityScope: 'INTERNAL_ONLY',
        })
      ).toBeNull();

      expect(
        sanitizeClientDocument({
          id: 'd1',
          title: 'Internal Runbook Secret',
          visibility: 'INTERNAL_ONLY',
        })
      ).toBeNull();

      const sanitizedNotification = sanitizeClientNotification({
        id: 'n1',
        title: 'Client Alert',
        message: 'Safe message',
        staffNotes: 'SECRET_STAFF_ALERT',
        relatedPath: '/admin/crm/leads/1',
      });
      expect(sanitizedNotification.relatedPath).toBeNull();
      expect(JSON.stringify(sanitizedNotification)).not.toMatch(/SECRET_STAFF_ALERT/);

      const sanitizedProfile = sanitizeClientProfile({
        id: 'u1',
        contactName: 'Meera Joshi',
        email: 'meera@example.com',
        privateEmployeeInfo: { hrNotes: 'SECRET_HR_NOTE' },
        internalNotes: 'SECRET_ACCOUNT_NOTE',
      });
      expect(JSON.stringify(sanitizedProfile)).not.toMatch(/SECRET_/);
    });

    it('never renders internal notes, internal-only documents, private employee info, or staff-only activity returned by API endpoints', async () => {
      clearAllClientEnvs();
      vi.stubEnv('VITE_CLIENT_DASHBOARD_ENDPOINT', '/api/client/dashboard');
      vi.stubEnv('VITE_CLIENT_PROJECTS_ENDPOINT', '/api/client/projects');
      vi.stubEnv('VITE_CLIENT_DOCUMENTS_ENDPOINT', '/api/client/documents');
      vi.stubEnv('VITE_CLIENT_NOTIFICATIONS_ENDPOINT', '/api/client/notifications');
      vi.stubEnv('VITE_CLIENT_PROFILE_ENDPOINT', '/api/client/profile');

      vi.spyOn(http, 'get').mockImplementation(async (url) => {
        if (url === '/api/client/dashboard') {
          return {
            data: {
              organizations: [{ id: 'org-1', name: 'Acme Corp' }],
              projects: [
                {
                  id: 'prj-1',
                  name: 'Public Client Project',
                  organizationId: 'org-1',
                  organizationName: 'Acme Corp',
                  status: 'ACTIVE',
                  progressPercent: 70,
                  internalNotes: 'LEAK_DASHBOARD_INTERNAL_NOTE',
                  privateEmployeeInfo: { name: 'LEAK_PRIVATE_EMPLOYEE_PROFILE' },
                  staffNotes: 'LEAK_STAFF_NOTE',
                },
                {
                  id: 'prj-hidden',
                  name: 'LEAK_INTERNAL_ONLY_PROJECT',
                  organizationId: 'org-1',
                  visibility: 'INTERNAL_ONLY',
                },
              ],
              milestones: [
                {
                  id: 'ms-1',
                  title: 'Client Milestone',
                  status: 'IN_PROGRESS',
                  progressPercent: 70,
                  internalNotes: 'LEAK_MILESTONE_INTERNAL_NOTE',
                },
                {
                  id: 'ms-secret',
                  title: 'LEAK_INTERNAL_MILESTONE',
                  visibilityScope: 'INTERNAL_ONLY',
                },
              ],
              recentDeliverables: [
                {
                  id: 'doc-public',
                  title: 'Client Architecture Pack',
                  fileName: 'arch.pdf',
                  category: 'ARCHITECTURE',
                  visibility: 'CLIENT_VISIBLE',
                  internalNotes: 'LEAK_DOC_INTERNAL_NOTE',
                },
                {
                  id: 'doc-secret',
                  title: 'LEAK_INTERNAL_ONLY_DOCUMENT',
                  fileName: 'secret-runbook.pdf',
                  visibility: 'INTERNAL_ONLY',
                },
              ],
              summary: {
                activeProjectsCount: 1,
                completedMilestonesCount: 0,
                totalMilestonesCount: 1,
                sharedDeliverablesCount: 1,
                unreadNotificationsCount: 1,
              },
            },
          };
        }

        if (url === '/api/client/documents') {
          return {
            data: {
              items: [
                {
                  id: 'doc-public',
                  title: 'Client Architecture Pack',
                  fileName: 'arch.pdf',
                  category: 'ARCHITECTURE',
                  visibility: 'CLIENT_VISIBLE',
                  internalComments: 'LEAK_DOC_INTERNAL_COMMENT',
                  capabilities: { canPreview: true, canDownload: true },
                },
                {
                  id: 'doc-internal',
                  title: 'LEAK_INTERNAL_ONLY_DOCUMENT',
                  fileName: 'internal-only.pdf',
                  visibility: 'INTERNAL_ONLY',
                },
              ],
            },
          };
        }

        if (url === '/api/client/profile') {
          return {
            data: {
              item: {
                id: 'c-1',
                contactName: 'Meera Joshi',
                email: 'meera@example.com',
                organizationName: 'Acme Corp',
                internalNotes: 'LEAK_PROFILE_INTERNAL_NOTE',
                privateEmployeeInfo: { note: 'LEAK_PRIVATE_EMPLOYEE_PROFILE' },
                preferences: {
                  notifyMilestoneUpdates: true,
                  notifyDeliverableShared: true,
                  notifyApprovalRequests: true,
                  notifyBillingUpdates: true,
                  notifySupportReplies: true,
                },
              },
            },
          };
        }

        return { data: { items: [] } };
      });

      // Check Dashboard
      const dashRender = renderClientRoutes(['/client']);
      expect(await screen.findByText('Public Client Project')).toBeInTheDocument();
      expect(screen.getByText('Client Milestone')).toBeInTheDocument();
      expect(screen.getByText('Client Architecture Pack')).toBeInTheDocument();
      expect(dashRender.container.textContent).not.toMatch(/LEAK_/);
      dashRender.unmount();

      // Check Documents
      const docsRender = renderClientRoutes(['/client/documents']);
      expect(await screen.findByText('Client Architecture Pack')).toBeInTheDocument();
      expect(docsRender.container.textContent).not.toMatch(/LEAK_/);
      docsRender.unmount();

      // Check Profile
      const profRender = renderClientRoutes(['/client/profile']);
      expect(await screen.findByDisplayValue('Meera Joshi')).toBeInTheDocument();
      expect(profRender.container.textContent).not.toMatch(/LEAK_/);
      profRender.unmount();
    });

    it('maps server validation fieldErrors cleanly on ClientProfilePage', async () => {
      clearAllClientEnvs();
      vi.stubEnv('VITE_CLIENT_PROFILE_ENDPOINT', '/api/client/profile');

      vi.spyOn(http, 'get').mockResolvedValue({
        data: {
          item: {
            id: 'c-1',
            contactName: 'Meera Joshi',
            email: 'meera@example.com',
            organizationName: 'Acme Corp',
            phone: '+91 20 5555 0148',
            preferences: {
              notifyMilestoneUpdates: true,
              notifyDeliverableShared: true,
              notifyApprovalRequests: true,
              notifyBillingUpdates: true,
              notifySupportReplies: true,
            },
          },
        },
      });

      vi.spyOn(http, 'patch').mockRejectedValue({
        status: 422,
        code: 'VALIDATION_ERROR',
        message: 'Profile validation failed.',
        fieldErrors: {
          phone: 'Phone number format is invalid for your region.',
        },
      });

      const user = userEvent.setup();
      renderClientRoutes(['/client/profile']);

      await screen.findByDisplayValue('Meera Joshi');
      await user.click(screen.getByRole('button', { name: /Save Profile/i }));

      expect(
        await screen.findByText('Phone number format is invalid for your region.')
      ).toBeInTheDocument();
    });

    it('renders project budget, advance paid, and remaining balance on ClientProjectDetailPage', async () => {
      clearAllClientEnvs();
      vi.stubEnv('VITE_CLIENT_PROJECTS_ENDPOINT', '/api/client/projects');

      vi.spyOn(http, 'get').mockImplementation(async (url) => {
        if (url === '/api/client/projects/prj-c-1') {
          return {
            data: {
              item: {
                id: 'prj-c-1',
                code: 'PRJ-2026-C1',
                name: 'Portal Demo Website',
                organizationId: '3',
                organizationName: 'client',
                status: 'ACTIVE',
                progressPercent: 100,
                budgetAmount: 50000,
                currency: 'INR',
                advancePaidAmount: 25000,
                paidAmount: 25000,
                remainingAmount: 25000,
                visibilityScope: 'CLIENT_VISIBLE',
              },
              milestones: [],
              deliverables: [],
            },
          };
        }
        return { data: { items: [] } };
      });

      renderClientRoutes(['/client/projects/prj-c-1']);

      expect(await screen.findByRole('heading', { name: 'Portal Demo Website' })).toBeInTheDocument();
      expect(screen.getByText('Project Budget')).toBeInTheDocument();
      expect(screen.getByText('Advance / Paid')).toBeInTheDocument();
      expect(screen.getByText('Remaining Balance')).toBeInTheDocument();
      expect(screen.getByText('₹50,000.00')).toBeInTheDocument();
      expect(screen.getAllByText('₹25,000.00').length).toBeGreaterThanOrEqual(2);
    });
  });
});
