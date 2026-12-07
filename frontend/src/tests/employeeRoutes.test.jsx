import { screen } from '@testing-library/react';
import { ROLES } from '@/lib/constants/roles';
import { http } from '@/services/api/http';
import { renderWithRouter } from '@/tests/testUtils';

function mockSession(role = ROLES.EMPLOYEE) {
  vi.stubEnv('VITE_AUTH_ME_ENDPOINT', '/auth/me');
  vi.stubEnv('VITE_EMPLOYEE_DASHBOARD_ENDPOINT', '/api/v1/employee/dashboard');
  vi.stubEnv('VITE_EMPLOYEE_PROJECTS_ENDPOINT', '/api/v1/employee/projects');
  vi.stubEnv('VITE_EMPLOYEE_TASKS_ENDPOINT', '/api/v1/employee/tasks');
  vi.stubEnv('VITE_TEAM_ENDPOINT', '/api/v1/team');
  vi.stubEnv('VITE_EMPLOYEE_DOCUMENTS_ENDPOINT', '/api/v1/employee/documents');
  vi.stubEnv('VITE_EMPLOYEE_ATTENDANCE_ENDPOINT', '/api/v1/employee/attendance');
  vi.stubEnv('VITE_EMPLOYEE_LEAVE_ENDPOINT', '/api/v1/employee/leave');
  vi.stubEnv('VITE_EMPLOYEE_NOTIFICATIONS_ENDPOINT', '/api/v1/employee/notifications');
  vi.stubEnv('VITE_EMPLOYEE_PROFILE_ENDPOINT', '/api/v1/employee/profile');

  vi.spyOn(http, 'get').mockImplementation(async (url) => {
    if (url === '/auth/me') {
      return {
        data: {
          user: {
            id: 'u-emp-1',
            name: 'Ananya Kulkarni',
            email: 'ananya@friendship.example',
            role,
          },
        },
      };
    }
    if (url === '/api/v1/employee/projects/prj-201') {
      return {
        data: {
          item: {
            id: 'prj-201',
            name: 'Payments Gateway Modernization',
            status: 'ACTIVE',
          },
          milestones: [],
          tasks: [],
          documents: [],
        },
      };
    }
    if (url === '/api/v1/employee/tasks/tsk-101') {
      return {
        data: {
          item: {
            id: 'tsk-101',
            title: 'Implement OAuth2 PKCE callback handler',
            status: 'IN_PROGRESS',
            priority: 'HIGH',
          },
          capabilities: { canChangeStatus: true, canComment: true },
        },
      };
    }
    if (url === '/api/v1/employee/attendance') {
      return {
        data: { policyConfirmed: false, items: [], capabilities: { policyConfirmed: false } },
      };
    }
    if (url === '/api/v1/employee/leave') {
      return {
        data: {
          policyConfirmed: false,
          leaveTypes: [],
          balances: [],
          items: [],
          capabilities: { policyConfirmed: false },
        },
      };
    }
    if (url === '/api/v1/employee/profile') {
      return {
        data: {
          item: { id: 'emp-101', name: 'Ananya Kulkarni', preferences: {} },
        },
      };
    }
    return {
      data: {
        items: [],
        total: 0,
        summary: {},
      },
    };
  });
}

const PHASE_7_EMPLOYEE_ROUTES = [
  { path: '/employee', heading: 'Employee Dashboard' },
  { path: '/employee/projects', heading: 'My Projects' },
  { path: '/employee/projects/prj-201', heading: 'Payments Gateway Modernization' },
  { path: '/employee/tasks', heading: 'My Tasks' },
  { path: '/employee/tasks/tsk-101', heading: 'Implement OAuth2 PKCE callback handler' },
  { path: '/employee/team', heading: 'Team Directory' },
  { path: '/employee/documents', heading: 'Documents' },
  { path: '/employee/attendance', heading: 'Attendance' },
  { path: '/employee/leave-requests', heading: 'Leave Requests' },
  { path: '/employee/notifications', heading: 'Notifications' },
  { path: '/employee/profile', heading: /Profile & Preferences/i },
];

describe('Phase 7 Employee Portal & Team Directory route integration', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it.each(PHASE_7_EMPLOYEE_ROUTES)(
    'renders $path inside EmployeeLayout for EMPLOYEE',
    async ({ path, heading }) => {
      mockSession(ROLES.EMPLOYEE);
      renderWithRouter([path]);

      expect(await screen.findByRole('heading', { name: heading })).toBeInTheDocument();
      expect(screen.getByRole('navigation', { name: 'Portal navigation' })).toBeInTheDocument();
      expect(screen.getAllByText('Employee Portal').length).toBeGreaterThan(0);
    }
  );

  it('renders /admin/team inside AdminLayout for ADMIN', async () => {
    mockSession(ROLES.ADMIN);
    renderWithRouter(['/admin/team']);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Team Directory' })
    ).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Portal navigation' })).toBeInTheDocument();
    expect(screen.getAllByText('Admin Portal').length).toBeGreaterThan(0);
    expect(screen.getByText('Admin Workspace')).toBeInTheDocument();
  });

  it('blocks CLIENT and ADMIN from /employee/* and blocks EMPLOYEE from /admin/team with 403 UnauthorizedPage', async () => {
    mockSession(ROLES.CLIENT);
    const clientView = renderWithRouter(['/employee/tasks']);
    expect(await screen.findByRole('heading', { name: 'Access denied' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'My Tasks' })).not.toBeInTheDocument();
    clientView.unmount();

    mockSession(ROLES.ADMIN);
    const adminView = renderWithRouter(['/employee']);
    expect(await screen.findByRole('heading', { name: 'Access denied' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Employee Dashboard' })).not.toBeInTheDocument();
    adminView.unmount();

    mockSession(ROLES.EMPLOYEE);
    renderWithRouter(['/admin/team']);
    expect(await screen.findByRole('heading', { name: 'Access denied' })).toBeInTheDocument();
  });
});
