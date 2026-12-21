import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ROLES } from '@/lib/constants/roles';
import { http } from '@/services/api/http';
import { renderWithRouter } from '@/tests/testUtils';

function mockAuthenticatedSession(user) {
  vi.stubEnv('VITE_AUTH_ME_ENDPOINT', '/auth/me');
  vi.stubEnv('VITE_AUTH_SIGNOUT_ENDPOINT', '/auth/sign-out');
  vi.spyOn(http, 'get').mockResolvedValue({ data: { user } });
}

describe('Layout shells and responsive role-aware navigation', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('renders PublicLayout with skip link, navigation, explore menu, and mobile drawer trigger', async () => {
    const user = userEvent.setup();
    renderWithRouter(['/']);

    expect(screen.getByRole('link', { name: 'Skip to main content' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Primary navigation' })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: /Practical Software Engineering & IT Consulting for Growing Businesses/i,
      })
    ).toBeInTheDocument();

    const exploreBtn = screen.getByRole('button', { name: /Explore/i });
    await user.click(exploreBtn);
    expect(await screen.findByRole('menuitem', { name: 'Technologies' })).toBeInTheDocument();
    await user.keyboard('{Escape}');

    const menuBtn = await screen.findByRole('button', { name: 'Open navigation menu' });
    await user.click(menuBtn);

    await waitFor(() => {
      expect(screen.getByRole('navigation', { name: 'Mobile navigation' })).toBeInTheDocument();
    });
  });

  it('renders AdminLayout with role-aware sidebar, breadcrumbs, profile menu, sign-out, and mobile drawer', async () => {
    const user = userEvent.setup();
    mockAuthenticatedSession({
      id: 'u-admin',
      name: 'Priya Deshmukh',
      email: 'priya@friendship.example',
      role: ROLES.ADMIN,
    });
    const postSpy = vi.spyOn(http, 'post').mockResolvedValue({ data: {} });

    renderWithRouter(['/admin']);

    expect(await screen.findByRole('heading', { name: 'Admin Dashboard' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'CRM & Leads' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Users & Roles' })).toBeInTheDocument();
    const notificationLinks = screen.getAllByRole('link', { name: 'Notifications' });
    expect(notificationLinks.length).toBeGreaterThanOrEqual(1);
    expect(notificationLinks[0]).toHaveAttribute('href', '/admin/notifications');

    const drawerBtn = screen.getByRole('button', { name: 'Open Admin Portal menu' });
    await user.click(drawerBtn);
    expect(await screen.findByText('Friendship — Admin Portal')).toBeInTheDocument();
    await user.keyboard('{Escape}');

    const accountBtn = await screen.findByRole('button', { name: 'Account menu' });
    await user.click(accountBtn);
    expect(await screen.findByText('priya@friendship.example')).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Profile' })).toHaveAttribute(
      'href',
      '/admin/profile'
    );

    await user.click(screen.getByRole('menuitem', { name: 'Sign Out' }));
    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith('/auth/sign-out');
      expect(screen.getByText('Portal Authentication')).toBeInTheDocument();
    });
  });

  it('filters AdminLayout sidebar navigation by backend role (SALES_MANAGER)', async () => {
    mockAuthenticatedSession({
      id: 'u-sales',
      name: 'Rohan Joshi',
      email: 'rohan@friendship.example',
      role: ROLES.SALES_MANAGER,
    });

    renderWithRouter(['/admin']);

    expect(
      await screen.findByRole('heading', { name: 'Sales Manager Dashboard' })
    ).toBeInTheDocument();
    expect(screen.getAllByText('Sales Manager Portal').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole('link', { name: 'CRM & Leads' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Users & Roles' })).not.toBeInTheDocument();
  });

  it('renders role-matched portal and dashboard names for PROJECT_MANAGER', async () => {
    mockAuthenticatedSession({
      id: 'u-pm',
      name: 'Siddharth Rao',
      email: 'siddharth@friendship.example',
      role: ROLES.PROJECT_MANAGER,
    });

    renderWithRouter(['/admin']);

    expect(
      await screen.findByRole('heading', { name: 'Project Manager Dashboard' })
    ).toBeInTheDocument();
    expect(screen.getAllByText('Project Manager Portal').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Project Delivery')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Projects' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Users & Roles' })).not.toBeInTheDocument();
  });

  it('renders EmployeeLayout with role-aware navigation, profile/notifications links, and permission filtering', async () => {
    const user = userEvent.setup();
    mockAuthenticatedSession({
      id: 'u-emp',
      name: 'Neha Kulkarni',
      email: 'neha@friendship.example',
      role: ROLES.EMPLOYEE,
      permissions: ['tasks:read'],
    });

    renderWithRouter(['/employee']);

    expect(await screen.findByRole('heading', { name: 'Employee Dashboard' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'My Tasks' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'My Projects' })).not.toBeInTheDocument();

    const notifLinks = screen.getAllByRole('link', { name: 'Notifications' });
    expect(notifLinks.some((link) => link.getAttribute('href') === '/employee/notifications')).toBe(
      true
    );

    const headerNotifLink = screen.getByTitle('Notifications');
    expect(headerNotifLink).toHaveAttribute('href', '/employee/notifications');

    await user.click(screen.getByRole('button', { name: 'Account menu' }));
    expect(await screen.findByRole('menuitem', { name: 'Profile' })).toHaveAttribute(
      'href',
      '/employee/profile'
    );
    expect(screen.getByRole('menuitem', { name: 'Notifications' })).toHaveAttribute(
      'href',
      '/employee/notifications'
    );
  });

  it('renders ClientLayout with client-visible boundary indicator', async () => {
    mockAuthenticatedSession({
      id: 'u-client',
      name: 'Vikram Shah',
      email: 'vikram@client.example',
      role: ROLES.CLIENT,
    });

    renderWithRouter(['/client']);

    expect(await screen.findByRole('heading', { name: 'Client Dashboard' })).toBeInTheDocument();
    expect(screen.getByText('Dedicated Client Workspace')).toBeInTheDocument();
    expect(screen.getByText('Client-Visible Data Scope')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Shared Deliverables' })).toBeInTheDocument();
    expect(screen.getByTitle('Notifications')).toHaveAttribute('href', '/client/notifications');
  });

  it('shows a blinking green dot on the header notification bell when unread updates exist and hides it when 0', async () => {
    vi.stubEnv('VITE_AUTH_ME_ENDPOINT', '/auth/me');
    vi.stubEnv('VITE_ADMIN_NOTIFICATIONS_ENDPOINT', '/notifications');

    let unreadCount = 3;
    vi.spyOn(http, 'get').mockImplementation(async (url) => {
      if (url === '/auth/me') {
        return {
          data: {
            user: {
              id: 'u-admin-dot',
              name: 'Asha Admin',
              email: 'asha@friendship.example',
              role: ROLES.ADMIN,
            },
          },
        };
      }
      if (url === '/notifications/unread-count') {
        return { data: { unreadCount } };
      }
      return { data: {} };
    });

    const { unmount } = renderWithRouter(['/admin']);

    const dot = await screen.findByTestId('notifications-unread-dot');
    expect(dot).toBeInTheDocument();
    expect(dot.innerHTML).toContain('animate-ping');
    expect(dot.innerHTML).toContain('bg-emerald-');
    expect(screen.getByTitle('Notifications (3 unread)')).toHaveAttribute(
      'href',
      '/admin/notifications'
    );

    unmount();

    unreadCount = 0;
    renderWithRouter(['/admin']);
    expect(await screen.findByRole('heading', { name: 'Admin Dashboard' })).toBeInTheDocument();
    expect(screen.queryByTestId('notifications-unread-dot')).not.toBeInTheDocument();
    expect(screen.getByTitle('Notifications')).toHaveAttribute('href', '/admin/notifications');
  });
});
