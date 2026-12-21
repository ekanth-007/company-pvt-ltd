import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ToastProvider } from '@/components/feedback/ToastProvider';
import { AuthContext } from '@/features/auth/providers/AuthProvider';
import { DocumentsLibraryPage } from '@/features/projects/pages/DocumentsLibraryPage';
import { ProjectDetailPage } from '@/features/projects/pages/ProjectDetailPage';
import { ProjectsListPage } from '@/features/projects/pages/ProjectsListPage';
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

const PROJECTS_ENDPOINT = '/api/v1/projects';
const DOCUMENTS_ENDPOINT = '/api/v1/documents';

const SAMPLE_PROJECTS = [
  {
    id: 'prj-201',
    code: 'PRJ-SF-01',
    name: 'Payments Gateway Modernization',
    clientId: 'cli-1',
    clientName: 'Sahyadri FinTech Solutions Pvt. Ltd.',
    status: 'ACTIVE',
    ownerName: 'Vikram Kulkarni',
    startDate: '2026-07-01T00:00:00Z',
    targetEndDate: '2027-03-31T00:00:00Z',
    progressPercent: 72,
    summary: 'Modernize UPI and NEFT payment settlement pipelines.',
    internalNotes: 'PCI-DSS pre-audit findings tracked with security team.',
    team: [
      { id: 'tm-1', name: 'Vikram Kulkarni', role: 'Project Owner' },
      { id: 'tm-2', name: 'Aditi Sharma', role: 'Lead Architect' },
    ],
  },
  {
    id: 'prj-202',
    code: 'PRJ-NM-02',
    name: 'Fleet Dispatch Automation',
    clientId: 'cli-4',
    clientName: 'Narmada Logistics Network',
    status: 'ON_HOLD',
    ownerName: 'Vikram Mehta',
    progressPercent: 40,
  },
  {
    id: 'prj-203',
    code: 'PRJ-KH-03',
    name: 'Patient Diagnostic Portal',
    clientId: 'cli-3',
    clientName: 'Kaveri Health Diagnostics',
    status: 'ACTIVE',
    ownerName: 'Ananya Rao',
    progressPercent: 55,
  },
  {
    id: 'prj-204',
    code: 'PRJ-DP-04',
    name: 'Chakan Telemetry Dashboard',
    clientId: 'cli-2',
    clientName: 'Deccan Precision Manufacturing',
    status: 'ACTIVE',
    ownerName: 'Sneha Joshi',
    progressPercent: 60,
  },
];

const SAMPLE_MILESTONES = [
  {
    id: 'ms-1',
    projectId: 'prj-201',
    title: 'M1: Domain Architecture & API Contract Sign-off',
    status: 'COMPLETED',
    dueDate: '2026-08-15',
    progressPercent: 100,
    visibilityScope: 'CLIENT_VISIBLE',
    deliverableSummary: 'Approved architecture blueprint.',
  },
  {
    id: 'ms-2',
    projectId: 'prj-201',
    title: 'M2: Settlement Sandbox Deployment',
    status: 'IN_PROGRESS',
    dueDate: '2026-10-30',
    progressPercent: 80,
    visibilityScope: 'CLIENT_VISIBLE',
    deliverableSummary: 'Sandbox API rollout.',
  },
  {
    id: 'ms-3',
    projectId: 'prj-201',
    title: 'M3: Production Cutover Readiness',
    status: 'PLANNED',
    dueDate: '2027-01-20',
    progressPercent: 20,
    visibilityScope: 'CLIENT_VISIBLE',
    deliverableSummary: 'Load test and cutover runbook.',
  },
  {
    id: 'ms-4',
    projectId: 'prj-201',
    title: 'Internal Security & PCI Pre-Audit Remediation',
    status: 'IN_PROGRESS',
    dueDate: '2026-11-15',
    progressPercent: 65,
    visibilityScope: 'INTERNAL_ONLY',
    internalNotes: 'Log redaction remediation.',
  },
];

const SAMPLE_ACTIVITY = [
  {
    id: 'act-1',
    projectId: 'prj-201',
    category: 'DELIVERY_UPDATE',
    title: 'Settlement sandbox deployed for client verification',
    summary: 'Sandbox webhook simulator available.',
    actorName: 'Vikram Kulkarni',
    visibilityScope: 'CLIENT_VISIBLE',
    occurredAt: '2026-09-20T10:00:00Z',
  },
  {
    id: 'act-2',
    projectId: 'prj-201',
    category: 'INTERNAL_NOTE',
    title: 'Security pre-audit triage & log sanitization fix',
    summary: 'Masking sensitive request fields.',
    actorName: 'Aditi Sharma',
    visibilityScope: 'INTERNAL_ONLY',
    occurredAt: '2026-09-21T14:30:00Z',
  },
];

const SAMPLE_DOCUMENTS = [
  {
    id: 'doc-1',
    projectId: 'prj-201',
    projectName: 'Payments Gateway Modernization',
    projectCode: 'PRJ-SF-01',
    title: 'Payments Gateway Architecture Blueprint',
    fileName: 'Payments_Architecture_v2.pdf',
    category: 'DELIVERABLE',
    visibilityScope: 'CLIENT_VISIBLE',
    version: 'v2.0',
    mimeType: 'application/pdf',
    fileSizeLabel: '2.1 MB',
    uploadedBy: 'Aditi Sharma',
    uploadedAt: '2026-08-18T11:00:00Z',
    description: 'Client-shared architecture specifications.',
    capabilities: { canPreview: true, canDownload: true },
  },
  {
    id: 'doc-2',
    projectId: 'prj-201',
    projectName: 'Payments Gateway Modernization',
    projectCode: 'PRJ-SF-01',
    title: 'Internal PCI Pre-Audit & Threat Model Notes',
    fileName: 'Internal_PCI_PreAudit_Notes.pdf',
    category: 'INTERNAL_NOTE',
    visibilityScope: 'INTERNAL_ONLY',
    version: 'v1.2',
    mimeType: 'application/pdf',
    fileSizeLabel: '940 KB',
    uploadedBy: 'Aditi Sharma',
    uploadedAt: '2026-09-12T16:00:00Z',
    description: 'Internal security assessment.',
    internalNotes: 'Restricted to internal delivery and security leads.',
    capabilities: { canPreview: true, canDownload: false },
  },
];

function renderProjectRoutes(initialEntries = ['/admin/projects'], authValue = null) {
  const queryClient = createTestQueryClient();
  const routeTree = (
    <MemoryRouter initialEntries={initialEntries}>
      <Routes>
        <Route path="/admin/projects" element={<ProjectsListPage />} />
        <Route path="/admin/projects/:id" element={<ProjectDetailPage />} />
        <Route path="/admin/documents" element={<DocumentsLibraryPage />} />
      </Routes>
    </MemoryRouter>
  );

  const utils = render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        {authValue ? (
          <AuthContext.Provider value={authValue}>{routeTree}</AuthContext.Provider>
        ) : (
          routeTree
        )}
      </ToastProvider>
    </QueryClientProvider>
  );

  return { ...utils, queryClient };
}

describe('Phase 6 Projects, Milestones & Documents Delivery', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  describe('API_CONTRACT_PENDING and retry handling', () => {
    it('renders API_CONTRACT_PENDING with retry on /admin/projects when endpoint is unconfigured', async () => {
      vi.stubEnv('VITE_PROJECTS_ENDPOINT', '');
      vi.stubEnv('VITE_DOCUMENTS_ENDPOINT', '');

      renderProjectRoutes(['/admin/projects']);

      expect(await screen.findByText(/Projects API Contract Pending/i)).toBeInTheDocument();
      expect(
        screen.getByText(/API_CONTRACT_PENDING: Projects endpoint is not configured/i)
      ).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Try again/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /New Project/i })).toBeDisabled();
    });

    it('renders API_CONTRACT_PENDING with retry on /admin/documents when documents endpoint is unconfigured', async () => {
      vi.stubEnv('VITE_PROJECTS_ENDPOINT', '');
      vi.stubEnv('VITE_DOCUMENTS_ENDPOINT', '');

      renderProjectRoutes(['/admin/documents']);

      expect(await screen.findByText(/Documents API Contract Pending/i)).toBeInTheDocument();
      expect(
        screen.getByText(/API_CONTRACT_PENDING: Documents Library endpoint is not configured/i)
      ).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Try again/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Register Document/i })).toBeDisabled();
    });

    it('shows API_CONTRACT_PENDING on Documents tab when VITE_PROJECTS_ENDPOINT is configured without VITE_DOCUMENTS_ENDPOINT', async () => {
      vi.stubEnv('VITE_PROJECTS_ENDPOINT', PROJECTS_ENDPOINT);
      vi.stubEnv('VITE_DOCUMENTS_ENDPOINT', '');

      const user = userEvent.setup();

      vi.spyOn(http, 'get').mockImplementation(async (url) => {
        if (url === `${PROJECTS_ENDPOINT}/prj-api-1`) {
          return {
            data: {
              item: {
                id: 'prj-api-1',
                code: 'PRJ-API-01',
                name: 'API Contract Project',
                clientName: 'Sahyadri FinTech Solutions Pvt. Ltd.',
                status: 'ACTIVE',
                ownerName: 'Vikram Kulkarni',
                startDate: '2026-08-01T00:00:00Z',
                targetEndDate: '2027-02-01T00:00:00Z',
                progressPercent: 50,
                summary: 'Client-visible summary from API.',
                internalNotes: 'Staff-only note from API.',
                team: [],
              },
              capabilities: { canUpdate: true, canManageMilestones: true },
            },
          };
        }
        return { data: { items: [] } };
      });

      renderProjectRoutes(['/admin/projects/prj-api-1']);

      expect(
        await screen.findByRole('heading', { name: 'API Contract Project' })
      ).toBeInTheDocument();

      await user.click(screen.getByRole('tab', { name: /Documents & Deliverables/i }));

      expect(await screen.findByText(/Documents API Contract Pending/i)).toBeInTheDocument();
      expect(
        screen.getByText(
          /API_CONTRACT_PENDING: Documents & Deliverables endpoint is not configured/i
        )
      ).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Try again/i })).toBeInTheDocument();
    });
  });

  describe('HTTP project list, filtering, pagination, and creation', () => {
    beforeEach(() => {
      vi.stubEnv('VITE_PROJECTS_ENDPOINT', PROJECTS_ENDPOINT);
      vi.stubEnv('VITE_DOCUMENTS_ENDPOINT', DOCUMENTS_ENDPOINT);
    });

    it('supports search, status and client filters, and pagination', async () => {
      const user = userEvent.setup();
      const clientsFilter = [
        'Deccan Precision Manufacturing',
        'Kaveri Health Diagnostics',
        'Narmada Logistics Network',
        'Sahyadri FinTech Solutions Pvt. Ltd.',
      ];

      vi.spyOn(http, 'get').mockImplementation(async (_url, config = {}) => {
        const { search = '', status = 'ALL', client = 'ALL', page = 1 } = config.params || {};
        if (status === 'ON_HOLD') {
          return {
            data: {
              items: [SAMPLE_PROJECTS[1]],
              pagination: { page: 1, pageSize: 5, totalItems: 1, totalPages: 1 },
              filters: { clients: clientsFilter },
              capabilities: { canCreate: true, canUpdate: true },
            },
          };
        }
        if (client === 'Kaveri Health Diagnostics') {
          return {
            data: {
              items: [SAMPLE_PROJECTS[2]],
              pagination: { page: 1, pageSize: 5, totalItems: 1, totalPages: 1 },
              filters: { clients: clientsFilter },
              capabilities: { canCreate: true, canUpdate: true },
            },
          };
        }
        if (search && search.toLowerCase().includes('chakan')) {
          return {
            data: {
              items: [SAMPLE_PROJECTS[3]],
              pagination: { page: 1, pageSize: 5, totalItems: 1, totalPages: 1 },
              filters: { clients: clientsFilter },
              capabilities: { canCreate: true, canUpdate: true },
            },
          };
        }
        if (page === 2) {
          return {
            data: {
              items: [
                {
                  id: 'prj-206',
                  code: 'PRJ-LI-06',
                  name: 'Legacy Inventory Portal Handover',
                  clientName: 'Deccan Precision Manufacturing',
                  status: 'COMPLETED',
                  ownerName: 'Sneha Joshi',
                  progressPercent: 100,
                },
              ],
              pagination: { page: 2, pageSize: 5, totalItems: 6, totalPages: 2 },
              filters: { clients: clientsFilter },
              capabilities: { canCreate: true, canUpdate: true },
            },
          };
        }
        return {
          data: {
            items: [SAMPLE_PROJECTS[0], SAMPLE_PROJECTS[1]],
            pagination: { page: 1, pageSize: 5, totalItems: 6, totalPages: 2 },
            filters: { clients: clientsFilter },
            capabilities: { canCreate: true, canUpdate: true },
          },
        };
      });

      renderProjectRoutes(['/admin/projects']);

      expect(await screen.findByText('Payments Gateway Modernization')).toBeInTheDocument();
      expect(screen.getByText(/Page/i)).toHaveTextContent('Page 1 of 2');

      await user.click(screen.getByRole('button', { name: /Next page/i }));
      expect(await screen.findByText('Legacy Inventory Portal Handover')).toBeInTheDocument();
      expect(screen.getByText(/Page/i)).toHaveTextContent('Page 2 of 2');

      await user.click(screen.getByRole('button', { name: /Previous page/i }));
      expect(await screen.findByText('Payments Gateway Modernization')).toBeInTheDocument();

      await user.click(screen.getByRole('combobox', { name: /Filter by status/i }));
      await user.click(await screen.findByRole('option', { name: 'On Hold' }));

      await waitFor(() => {
        expect(screen.getByText('Fleet Dispatch Automation')).toBeInTheDocument();
        expect(screen.queryByText('Payments Gateway Modernization')).not.toBeInTheDocument();
      });

      await user.click(screen.getByRole('combobox', { name: /Filter by status/i }));
      await user.click(await screen.findByRole('option', { name: 'All statuses' }));

      await user.click(screen.getByRole('combobox', { name: /Filter by client/i }));
      await user.click(await screen.findByRole('option', { name: 'Kaveri Health Diagnostics' }));

      await waitFor(() => {
        expect(screen.getByText('Patient Diagnostic Portal')).toBeInTheDocument();
        expect(screen.queryByText('Fleet Dispatch Automation')).not.toBeInTheDocument();
      });

      await user.click(screen.getByRole('combobox', { name: /Filter by client/i }));
      await user.click(await screen.findByRole('option', { name: 'All clients' }));

      await user.type(screen.getByLabelText(/Search Projects/i), 'Chakan');

      await waitFor(() => {
        expect(screen.getByText('Chakan Telemetry Dashboard')).toBeInTheDocument();
        expect(screen.queryByText('Patient Diagnostic Portal')).not.toBeInTheDocument();
      });
    });

    it('creates a new project with Zod validation and query invalidation', async () => {
      const user = userEvent.setup();
      let projectsList = [SAMPLE_PROJECTS[0]];

      vi.spyOn(http, 'get').mockImplementation(async () => ({
        data: {
          items: projectsList,
          pagination: { page: 1, pageSize: 5, totalItems: projectsList.length, totalPages: 1 },
          filters: { clients: ['Sahyadri FinTech Solutions Pvt. Ltd.'] },
          capabilities: { canCreate: true, canUpdate: true },
        },
      }));

      const postSpy = vi.spyOn(http, 'post').mockImplementation(async (_url, payload) => {
        const created = {
          id: 'prj-501',
          code: 'PRJ-501',
          name: payload.name,
          clientName: payload.clientName,
          ownerName: payload.ownerName,
          status: payload.status || 'PLANNING',
          progressPercent: 0,
        };
        projectsList = [created, ...projectsList];
        return { data: { item: created } };
      });

      const { queryClient } = renderProjectRoutes(['/admin/projects']);
      const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

      expect(await screen.findByText('Payments Gateway Modernization')).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /New Project/i }));
      const dialog = await screen.findByRole('dialog');

      await user.click(within(dialog).getByRole('button', { name: /Create Project/i }));
      expect(
        await within(dialog).findByText(/Project name must be at least 2 characters/i)
      ).toBeInTheDocument();

      await user.type(within(dialog).getByLabelText(/Project Name/i), 'Edge AI Vision Suite');
      await user.type(
        within(dialog).getByLabelText(/Client Name/i),
        'Deccan Precision Manufacturing'
      );
      await user.type(within(dialog).getByLabelText(/Project Owner/i), 'Vikram Kulkarni');
      await user.type(
        within(dialog).getByLabelText(/Client-Visible Scope Summary/i),
        'Defect inspection dashboard.'
      );
      await user.type(
        within(dialog).getByLabelText(/Internal Staff Notes/i),
        'Keep GPU benchmark numbers internal.'
      );

      await user.click(within(dialog).getByRole('button', { name: /Create Project/i }));

      expect(await screen.findByText('Edge AI Vision Suite')).toBeInTheDocument();
      expect(postSpy).toHaveBeenCalledWith(
        PROJECTS_ENDPOINT,
        expect.objectContaining({ name: 'Edge AI Vision Suite' })
      );
      expect(invalidateSpy).toHaveBeenCalled();
    });
  });

  describe('Project detail tabs, MilestoneTimeline, and visibility boundary treatment', () => {
    beforeEach(() => {
      vi.stubEnv('VITE_PROJECTS_ENDPOINT', PROJECTS_ENDPOINT);
      vi.stubEnv('VITE_DOCUMENTS_ENDPOINT', DOCUMENTS_ENDPOINT);
    });

    it('renders overview, milestone timeline, activity feed, and separated deliverables with visibility badges', async () => {
      const user = userEvent.setup();
      let milestonesList = [...SAMPLE_MILESTONES];

      vi.spyOn(http, 'get').mockImplementation(async (url) => {
        if (url === `${PROJECTS_ENDPOINT}/prj-201`) {
          return {
            data: {
              item: SAMPLE_PROJECTS[0],
              capabilities: { canUpdate: true, canManageMilestones: true },
            },
          };
        }
        if (url === `${PROJECTS_ENDPOINT}/prj-201/milestones`) {
          return {
            data: {
              items: milestonesList,
              pagination: { page: 1, pageSize: 25, totalItems: milestonesList.length, totalPages: 1 },
              capabilities: { canManageMilestones: true },
            },
          };
        }
        if (url === `${PROJECTS_ENDPOINT}/prj-201/activity`) {
          return {
            data: {
              items: SAMPLE_ACTIVITY,
              pagination: { page: 1, pageSize: 25, totalItems: SAMPLE_ACTIVITY.length, totalPages: 1 },
            },
          };
        }
        if (url === DOCUMENTS_ENDPOINT) {
          return {
            data: {
              items: SAMPLE_DOCUMENTS,
              pagination: { page: 1, pageSize: 25, totalItems: SAMPLE_DOCUMENTS.length, totalPages: 1 },
              capabilities: { canUploadMetadata: true },
            },
          };
        }
        return { data: { items: [] } };
      });

      vi.spyOn(http, 'post').mockImplementation(async (url, payload) => {
        if (url === `${PROJECTS_ENDPOINT}/prj-201/milestones`) {
          const created = {
            id: 'ms-501',
            projectId: 'prj-201',
            title: payload.title,
            status: payload.status || 'PLANNED',
            dueDate: payload.dueDate,
            progressPercent: Number(payload.progressPercent) || 0,
            visibilityScope: payload.visibilityScope || 'CLIENT_VISIBLE',
            deliverableSummary: payload.deliverableSummary || '',
          };
          milestonesList = [...milestonesList, created];
          return { data: { item: created } };
        }
        return { data: {} };
      });

      const { queryClient } = renderProjectRoutes(['/admin/projects/prj-201']);
      const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

      expect(
        await screen.findByRole('heading', { name: 'Payments Gateway Modernization' })
      ).toBeInTheDocument();

      // Overview separates Client-Visible Scope vs Internal-Only Notes
      const overview = screen.getByRole('region', { name: /Project overview/i });
      expect(within(overview).getByText('Client-Visible')).toBeInTheDocument();
      expect(within(overview).getByText('Internal Only')).toBeInTheDocument();
      expect(within(overview).getByText(/Internal Boundary/i)).toBeInTheDocument();
      expect(within(overview).getByText(/PCI-DSS pre-audit findings/i)).toBeInTheDocument();
      expect(within(overview).getByText('Aditi Sharma')).toBeInTheDocument();

      // Milestones tab active by default
      expect(
        await screen.findByText('M1: Domain Architecture & API Contract Sign-off')
      ).toBeInTheDocument();
      expect(screen.getByText('Internal Security & PCI Pre-Audit Remediation')).toBeInTheDocument();
      expect(screen.getByText(/Visibility Boundary Active/i)).toBeInTheDocument();
      expect(screen.getByText(/3 Client-Visible/i)).toBeInTheDocument();
      expect(screen.getByText(/1 Internal Only/i)).toBeInTheDocument();

      // Add Milestone with Zod validation + query invalidation
      await user.click(screen.getByRole('button', { name: /Add Milestone/i }));
      const msDialog = await screen.findByRole('dialog');

      await user.click(within(msDialog).getByRole('button', { name: /Create Milestone/i }));
      expect(
        await within(msDialog).findByText(/Milestone title must be at least 2 characters/i)
      ).toBeInTheDocument();

      await user.type(
        within(msDialog).getByLabelText(/Milestone Title/i),
        'M4: Hypercare Handover'
      );
      await user.type(within(msDialog).getByLabelText(/Due Date/i), '2027-04-15');
      await user.clear(within(msDialog).getByLabelText(/Progress/i));
      await user.type(within(msDialog).getByLabelText(/Progress/i), '25');
      await user.type(
        within(msDialog).getByLabelText(/Deliverable Summary/i),
        '30-day post-launch SLA transition.'
      );

      await user.click(within(msDialog).getByRole('button', { name: /Create Milestone/i }));
      expect(await screen.findByText('M4: Hypercare Handover')).toBeInTheDocument();
      expect(invalidateSpy).toHaveBeenCalled();

      // Switch to Activity Feed tab
      await user.click(screen.getByRole('tab', { name: /Activity Feed/i }));
      expect(
        await screen.findByText('Settlement sandbox deployed for client verification')
      ).toBeInTheDocument();
      expect(
        screen.getByText('Security pre-audit triage & log sanitization fix')
      ).toBeInTheDocument();

      // Switch to Documents & Deliverables tab
      await user.click(screen.getByRole('tab', { name: /Documents & Deliverables/i }));

      const clientSection = await screen.findByRole('region', {
        name: /Client-Visible Deliverables/i,
      });
      const internalSection = screen.getByRole('region', {
        name: /Internal-Only Staff Documents/i,
      });

      expect(
        within(clientSection).getByText('Payments Gateway Architecture Blueprint')
      ).toBeInTheDocument();
      expect(
        within(internalSection).getByText('Internal PCI Pre-Audit & Threat Model Notes')
      ).toBeInTheDocument();
      expect(
        within(internalSection).getByText(/Download restricted by backend policy/i)
      ).toBeInTheDocument();
      expect(
        within(internalSection).getByRole('button', {
          name: /Download Internal PCI Pre-Audit & Threat Model Notes/i,
        })
      ).toBeDisabled();
    });
  });

  describe('/admin/documents global library and capability gating', () => {
    beforeEach(() => {
      vi.stubEnv('VITE_PROJECTS_ENDPOINT', PROJECTS_ENDPOINT);
      vi.stubEnv('VITE_DOCUMENTS_ENDPOINT', DOCUMENTS_ENDPOINT);
    });

    it('filters by visibility scope and respects capability-gated downloads and user permissions', async () => {
      const user = userEvent.setup();

      vi.spyOn(http, 'get').mockImplementation(async (_url, config = {}) => {
        const { visibilityScope = 'ALL' } = config.params || {};
        const items =
          visibilityScope === 'INTERNAL_ONLY'
            ? SAMPLE_DOCUMENTS.filter((doc) => doc.visibilityScope === 'INTERNAL_ONLY')
            : SAMPLE_DOCUMENTS;
        return {
          data: {
            items,
            pagination: { page: 1, pageSize: 6, totalItems: items.length, totalPages: 1 },
            filters: {
              projects: [{ id: 'prj-201', name: 'Payments Gateway Modernization' }],
            },
            capabilities: { canUploadMetadata: true },
          },
        };
      });

      renderProjectRoutes(['/admin/documents'], {
        user: {
          id: 'u-dev-1',
          roles: ['DEVELOPER'],
          permissions: ['documents:read'],
        },
      });

      expect(
        await screen.findByText('Payments Gateway Architecture Blueprint')
      ).toBeInTheDocument();
      expect(screen.getByText('Read-Only Library Access')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Register Document/i })).toBeDisabled();

      // Filter by Internal Only
      await user.click(screen.getByRole('combobox', { name: /Filter by visibility/i }));
      await user.click(await screen.findByRole('option', { name: 'Internal Only' }));

      await waitFor(() => {
        expect(screen.getByText('Internal PCI Pre-Audit & Threat Model Notes')).toBeInTheDocument();
        expect(
          screen.queryByText('Payments Gateway Architecture Blueprint')
        ).not.toBeInTheDocument();
      });

      expect(
        screen.getByRole('button', {
          name: /Download Internal PCI Pre-Audit & Threat Model Notes/i,
        })
      ).toBeDisabled();

      // Open preview dialog for Internal Only document
      await user.click(
        screen.getByRole('button', {
          name: /Preview Internal PCI Pre-Audit & Threat Model Notes/i,
        })
      );
      const previewDialog = await screen.findByRole('dialog');
      expect(within(previewDialog).getByText('Internal-Only Staff Document')).toBeInTheDocument();
      expect(
        within(previewDialog).getByText(/Internal Staff Note \(Not Client-Visible\)/i)
      ).toBeInTheDocument();
      await user.click(within(previewDialog).getByRole('button', { name: /Close Preview/i }));
    });
  });

  describe('Project budget, advance payment, and remaining balance display', () => {
    it('displays project budget, advance paid, total paid, and remaining payment due on ProjectDetailPage', async () => {
      vi.stubEnv('VITE_PROJECTS_ENDPOINT', PROJECTS_ENDPOINT);
      vi.stubEnv('VITE_DOCUMENTS_ENDPOINT', DOCUMENTS_ENDPOINT);

      vi.spyOn(http, 'get').mockImplementation(async (url) => {
        if (url === `${PROJECTS_ENDPOINT}/prj-budget-1`) {
          return {
            data: {
              item: {
                id: 'prj-budget-1',
                code: 'PRJ-2026-BUD1',
                name: 'Portal Demo Website',
                clientName: 'client',
                status: 'ACTIVE',
                ownerName: 'Priya',
                startDate: '2026-12-18',
                targetEndDate: '2027-02-19',
                progressPercent: 100,
                budgetAmount: 50000,
                currency: 'INR',
                advancePaidAmount: 25000,
                invoicePaidAmount: 0,
                paidAmount: 25000,
                remainingAmount: 25000,
                summary: 'Client website build',
                internalNotes: 'Internal note',
                team: [],
              },
              capabilities: { canUpdate: true, canManageMilestones: true },
            },
          };
        }
        return { data: { items: [] } };
      });

      renderProjectRoutes(['/admin/projects/prj-budget-1']);

      expect(await screen.findByRole('heading', { name: 'Portal Demo Website' })).toBeInTheDocument();
      expect(screen.getByText('Budget & Payment Summary')).toBeInTheDocument();
      expect(screen.getByText('Project Budget')).toBeInTheDocument();
      expect(screen.getByText('Advance Paid')).toBeInTheDocument();
      expect(screen.getByText('Total Paid by Client')).toBeInTheDocument();
      expect(screen.getByText('Remaining Payment Due')).toBeInTheDocument();
      expect(screen.getByText('₹50,000.00')).toBeInTheDocument();
      expect(screen.getAllByText('₹25,000.00').length).toBeGreaterThanOrEqual(3);
    });
  });
});
