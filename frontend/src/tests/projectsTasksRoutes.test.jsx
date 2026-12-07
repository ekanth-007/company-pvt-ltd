import { screen } from '@testing-library/react';
import { ROLES } from '@/lib/constants/roles';
import { http } from '@/services/api/http';
import { renderWithRouter } from '@/tests/testUtils';

function mockSession(role = ROLES.ADMIN) {
  vi.stubEnv('VITE_AUTH_ME_ENDPOINT', '/auth/me');
  vi.stubEnv('VITE_PROJECTS_ENDPOINT', '/api/v1/projects');
  vi.stubEnv('VITE_DOCUMENTS_ENDPOINT', '/api/v1/documents');
  vi.stubEnv('VITE_TASKS_ENDPOINT', '/api/v1/tasks');

  vi.spyOn(http, 'get').mockImplementation(async (url) => {
    if (url === '/auth/me') {
      return {
        data: {
          user: {
            id: 'u-pm-1',
            name: 'Vikram Kulkarni',
            email: 'vikram@friendship.example',
            role,
          },
        },
      };
    }

    if (url === '/api/v1/projects') {
      return {
        data: {
          items: [
            {
              id: 'prj-201',
              name: 'Payments Gateway Modernization',
              code: 'PRJ-201',
              clientName: 'Sahyadri FinTech',
              status: 'ACTIVE',
              ownerName: 'Vikram Kulkarni',
            },
          ],
          pagination: { page: 1, pageSize: 5, totalItems: 1, totalPages: 1 },
        },
      };
    }

    if (url === '/api/v1/projects/prj-201/milestones' || url === '/api/v1/projects/prj-201/activity') {
      return {
        data: {
          items: [],
          pagination: { page: 1, pageSize: 25, totalItems: 0, totalPages: 1 },
        },
      };
    }

    if (url === '/api/v1/projects/prj-201') {
      return {
        data: {
          item: {
            id: 'prj-201',
            name: 'Payments Gateway Modernization',
            code: 'PRJ-201',
            clientName: 'Sahyadri FinTech',
            status: 'ACTIVE',
            ownerName: 'Vikram Kulkarni',
          },
        },
      };
    }

    if (url === '/api/v1/documents') {
      return {
        data: {
          items: [],
          pagination: { page: 1, pageSize: 6, totalItems: 0, totalPages: 1 },
        },
      };
    }

    if (url === '/api/v1/tasks') {
      return {
        data: {
          items: [
            {
              id: 'tsk-101',
              title: 'Implement OAuth2 PKCE callback handler',
              status: 'IN_PROGRESS',
              priority: 'HIGH',
              assigneeName: 'Ananya Kulkarni',
            },
          ],
          total: 1,
          page: 1,
          pageSize: 5,
          totalPages: 1,
        },
      };
    }

    if (url === '/api/v1/tasks/tsk-101') {
      return {
        data: {
          item: {
            id: 'tsk-101',
            title: 'Implement OAuth2 PKCE callback handler',
            description: 'Wire session exchange callback and CSRF state verification.',
            status: 'IN_PROGRESS',
            priority: 'HIGH',
            assigneeName: 'Ananya Kulkarni',
            projectId: 'prj-201',
            projectName: 'Payments Gateway Modernization',
            comments: [],
            activityHistory: [],
          },
        },
      };
    }

    throw new Error(`Unexpected GET URL in projectsTasksRoutes test: ${url}`);
  });
}

const PHASE_6_ROUTES = [
  { path: '/admin/projects', heading: 'Projects' },
  { path: '/admin/projects/prj-201', heading: 'Payments Gateway Modernization' },
  { path: '/admin/documents', heading: /Documents & Deliverables/i },
  { path: '/admin/tasks', heading: 'Tasks Workspace' },
  { path: '/admin/tasks/tsk-101', heading: 'Implement OAuth2 PKCE callback handler' },
];

describe('Phase 6 Projects, Documents & Tasks route integration', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it.each(PHASE_6_ROUTES)(
    'renders $path inside AdminLayout for ADMIN',
    async ({ path, heading }) => {
      mockSession(ROLES.ADMIN);
      renderWithRouter([path]);

      expect(await screen.findByRole('heading', { level: 1, name: heading })).toBeInTheDocument();
      expect(screen.getByRole('navigation', { name: 'Portal navigation' })).toBeInTheDocument();
    }
  );

  it('blocks CLIENT and EMPLOYEE roles from Phase 6 admin routes with 403 UnauthorizedPage', async () => {
    mockSession(ROLES.CLIENT);
    const { unmount } = renderWithRouter(['/admin/projects']);
    expect(await screen.findByRole('heading', { name: 'Access denied' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Projects' })).not.toBeInTheDocument();
    unmount();

    mockSession(ROLES.EMPLOYEE);
    renderWithRouter(['/admin/tasks']);
    expect(await screen.findByRole('heading', { name: 'Access denied' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Tasks Workspace' })).not.toBeInTheDocument();
  });
});
