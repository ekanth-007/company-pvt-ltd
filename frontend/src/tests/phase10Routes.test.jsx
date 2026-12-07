import { screen } from '@testing-library/react';
import { ROLES } from '@/lib/constants/roles';
import { http } from '@/services/api/http';
import { renderWithRouter } from '@/tests/testUtils';

function mockSession(role = ROLES.ADMIN) {
  vi.stubEnv('VITE_AUTH_ME_ENDPOINT', '/auth/me');
  vi.stubEnv('VITE_USERS_ENDPOINT', '/api/admin/users');
  vi.stubEnv('VITE_ROLES_ENDPOINT', '/api/admin/roles');
  vi.stubEnv('VITE_ORG_SETTINGS_ENDPOINT', '/api/admin/settings/organization');
  vi.stubEnv('VITE_NOTIFICATION_SETTINGS_ENDPOINT', '/api/admin/settings/notifications');
  vi.stubEnv('VITE_ADMIN_PROFILE_ENDPOINT', '/api/admin/profile');

  vi.spyOn(http, 'get').mockImplementation(async (url) => {
    if (url === '/auth/me') {
      return {
        data: {
          user: {
            id: 'u-admin-1',
            name: 'Vikram Kulkarni',
            email: 'vikram@friendship.example',
            role,
          },
        },
      };
    }
    if (url === '/api/admin/profile') {
      return {
        data: {
          item: {
            id: 'adm-101',
            name: 'Vikram Kulkarni',
            email: 'vikram@friendship.example',
            role,
            preferences: {},
          },
        },
      };
    }
    return {
      data: {
        items: [],
        roles: [],
        matrix: [],
        item: {},
        pagination: { page: 1, pageSize: 5, totalItems: 0, totalPages: 1 },
      },
    };
  });
}

const PHASE_10_ROUTES = [
  { path: '/admin/users', heading: /Users, Roles & Permissions/i },
  { path: '/admin/settings', heading: /Organization & Platform Settings/i },
  { path: '/admin/profile', heading: /Admin Profile & Preferences/i },
];

describe('Phase 10 Settings, Users, Roles & Admin Profile route integration', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it.each(PHASE_10_ROUTES)(
    'renders $path inside AdminLayout for ADMIN',
    async ({ path, heading }) => {
      mockSession(ROLES.ADMIN);
      renderWithRouter([path]);

      expect(await screen.findByRole('heading', { name: heading })).toBeInTheDocument();
      expect(screen.getByRole('navigation', { name: 'Portal navigation' })).toBeInTheDocument();
      expect(screen.getAllByText('Admin Portal').length).toBeGreaterThan(0);
    }
  );

  it('blocks EMPLOYEE and CLIENT roles from Phase 10 admin routes with 403 UnauthorizedPage', async () => {
    mockSession(ROLES.EMPLOYEE);
    const employeeUsers = renderWithRouter(['/admin/users']);
    expect(await screen.findByRole('heading', { name: 'Access denied' })).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: /Users, Roles & Permissions/i })
    ).not.toBeInTheDocument();
    employeeUsers.unmount();

    mockSession(ROLES.CLIENT);
    const clientSettings = renderWithRouter(['/admin/settings']);
    expect(await screen.findByRole('heading', { name: 'Access denied' })).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: /Organization & Platform Settings/i })
    ).not.toBeInTheDocument();
    clientSettings.unmount();

    mockSession(ROLES.CLIENT);
    renderWithRouter(['/admin/profile']);
    expect(await screen.findByRole('heading', { name: 'Access denied' })).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: /Admin Profile & Preferences/i })
    ).not.toBeInTheDocument();
  });
});
