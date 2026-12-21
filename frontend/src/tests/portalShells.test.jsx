import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryProvider } from '@/app/providers/QueryProvider';
import { AdminDashboardPage } from '@/features/dashboard/pages/AdminDashboardPage';
import { ClientDashboardPage } from '@/features/dashboard/pages/ClientDashboardPage';
import { EmployeeDashboardPage } from '@/features/dashboard/pages/EmployeeDashboardPage';
import {
  ADMIN_NAV_ITEMS,
  CLIENT_NAV_ITEMS,
  EMPLOYEE_NAV_ITEMS,
  getPortalNavigation,
  getPortalNotificationsPath,
  getPortalProfilePath,
} from '@/lib/constants/navigation';
import { PORTALS, ROLES } from '@/lib/constants/roles';
import { createTestQueryClient } from '@/tests/testUtils';

function renderInRouter(ui) {
  const queryClient = createTestQueryClient();
  return render(
    <QueryProvider client={queryClient}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryProvider>
  );
}

function labelsOf(items) {
  return items.map((item) => item.label);
}

describe('Role-aware navigation builder', () => {
  it('defines unique routes across ADMIN_NAV_ITEMS, EMPLOYEE_NAV_ITEMS, and CLIENT_NAV_ITEMS', () => {
    for (const list of [ADMIN_NAV_ITEMS, EMPLOYEE_NAV_ITEMS, CLIENT_NAV_ITEMS]) {
      expect(list.length).toBeGreaterThan(0);
      const paths = list.map((item) => item.to);
      expect(new Set(paths).size).toBe(paths.length);
    }
  });

  it('returns full Admin navigation including Users & Roles and Settings for SUPER_ADMIN and ADMIN', () => {
    for (const role of [ROLES.SUPER_ADMIN, ROLES.ADMIN]) {
      const items = getPortalNavigation(PORTALS.ADMIN, { role });
      const labels = labelsOf(items);
      expect(labels).toContain('Dashboard');
      expect(labels).toContain('CRM & Leads');
      expect(labels).toContain('Sales & Quotations');
      expect(labels).toContain('Projects');
      expect(labels).toContain('Users & Roles');
      expect(labels).toContain('Settings');
      expect(items.length).toBe(ADMIN_NAV_ITEMS.length);
    }
  });

  it('scopes Admin navigation appropriately for SALES_MANAGER', () => {
    const items = getPortalNavigation(PORTALS.ADMIN, { role: ROLES.SALES_MANAGER });
    const labels = labelsOf(items);

    expect(labels).toEqual(
      expect.arrayContaining([
        'Dashboard',
        'CRM & Leads',
        'Enquiries',
        'Opportunities & Pipeline',
        'Sales & Quotations',
        'Clients',
        'Documents',
        'Reports & Analytics',
        'Notifications',
        'PM Worklogs',
      ])
    );
    expect(labels).not.toContain('Projects');
    expect(labels).not.toContain('Tasks');
    expect(labels).not.toContain('Team');
    expect(labels).not.toContain('Users & Roles');
    expect(labels).not.toContain('Finance & Accounts');
    expect(labels).not.toContain('Settings');
  });

  it('scopes Admin navigation appropriately for PROJECT_MANAGER and DEVELOPER', () => {
    const pmLabels = labelsOf(getPortalNavigation(PORTALS.ADMIN, { role: ROLES.PROJECT_MANAGER }));
    expect(pmLabels).toEqual(
      expect.arrayContaining([
        'Dashboard',
        'Clients',
        'Projects',
        'Tasks',
        'Team',
        'Documents',
        'Support',
        'Reports & Analytics',
        'Notifications',
        'PM Worklogs',
      ])
    );
    expect(pmLabels).not.toContain('CRM & Leads');
    expect(pmLabels).not.toContain('Sales & Quotations');
    expect(pmLabels).not.toContain('Users & Roles');
    expect(pmLabels).not.toContain('Settings');

    const devLabels = labelsOf(getPortalNavigation(PORTALS.ADMIN, { role: ROLES.DEVELOPER }));
    expect(devLabels).toEqual(
      expect.arrayContaining([
        'Dashboard',
        'Projects',
        'Tasks',
        'Team',
        'Documents',
        'Support',
        'Notifications',
        'PM Worklogs',
      ])
    );
    expect(devLabels).not.toContain('CRM & Leads');
    expect(devLabels).not.toContain('Billing');
    expect(devLabels).not.toContain('Reports & Analytics');
    expect(devLabels).not.toContain('Users & Roles');
    expect(devLabels).not.toContain('Settings');
  });

  it('isolates EMPLOYEE and CLIENT roles to their respective portals', () => {
    const employeeInEmp = getPortalNavigation(PORTALS.EMPLOYEE, { role: ROLES.EMPLOYEE });
    expect(employeeInEmp.length).toBe(EMPLOYEE_NAV_ITEMS.length);
    expect(labelsOf(employeeInEmp)).toEqual(
      expect.arrayContaining(['Dashboard', 'My Projects', 'My Tasks', 'PM Worklogs', 'Team Directory', 'Profile'])
    );
    expect(getPortalNavigation(PORTALS.ADMIN, { role: ROLES.EMPLOYEE })).toEqual([]);
    expect(getPortalNavigation(PORTALS.CLIENT, { role: ROLES.EMPLOYEE })).toEqual([]);

    const clientInClient = getPortalNavigation(PORTALS.CLIENT, { role: ROLES.CLIENT });
    expect(clientInClient.length).toBe(CLIENT_NAV_ITEMS.length);
    expect(labelsOf(clientInClient)).toEqual(
      expect.arrayContaining([
        'Dashboard',
        'Projects & Milestones',
        'Shared Deliverables',
        'Quotations & Invoices',
        'Approvals & Feedback',
        'Support Tickets',
        'Profile',
      ])
    );
    expect(labelsOf(clientInClient)).not.toContain('PM Worklogs');
    expect(getPortalNavigation(PORTALS.ADMIN, { role: ROLES.CLIENT })).toEqual([]);
    expect(getPortalNavigation(PORTALS.EMPLOYEE, { role: ROLES.CLIENT })).toEqual([]);
  });

  it('returns empty navigation when user is missing or lacks roles', () => {
    expect(getPortalNavigation(PORTALS.ADMIN, null)).toEqual([]);
    expect(getPortalNavigation(PORTALS.EMPLOYEE, undefined)).toEqual([]);
    expect(getPortalNavigation(PORTALS.CLIENT, {})).toEqual([]);
    expect(getPortalNavigation('UNKNOWN', { role: ROLES.ADMIN })).toEqual([]);
  });

  it('filters portal navigation by backend-provided user.permissions when present', () => {
    const restrictedAdmin = getPortalNavigation(PORTALS.ADMIN, {
      role: ROLES.ADMIN,
      permissions: ['crm:read', 'reports.read'],
    });
    expect(labelsOf(restrictedAdmin)).toEqual([
      'Dashboard',
      'CRM & Leads',
      'Reports & Analytics',
      'Notifications',
    ]);

    const wildcardAdmin = getPortalNavigation(PORTALS.ADMIN, {
      role: ROLES.ADMIN,
      permissions: ['*'],
    });
    expect(wildcardAdmin.length).toBe(ADMIN_NAV_ITEMS.length);
  });

  it('returns portal-specific notifications and profile paths', () => {
    expect(getPortalNotificationsPath(PORTALS.ADMIN)).toBe('/admin/notifications');
    expect(getPortalNotificationsPath('employee')).toBe('/employee/notifications');
    expect(getPortalNotificationsPath(PORTALS.CLIENT)).toBe('/client/notifications');

    expect(getPortalProfilePath(PORTALS.ADMIN)).toBe('/admin/profile');
    expect(getPortalProfilePath(PORTALS.EMPLOYEE)).toBe('/employee/profile');
    expect(getPortalProfilePath('client')).toBe('/client/profile');
  });
});

describe('Phase 3 portal dashboard structural shells', () => {
  it('renders AdminDashboardPage with structural slots, role-scoped modules, and no fake production metrics', () => {
    const { container } = renderInRouter(
      <AdminDashboardPage user={{ name: 'Ananya', role: ROLES.SALES_MANAGER }} />
    );

    expect(document.title).toBe('Sales Manager Dashboard | Friendship');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Sales Manager Dashboard' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: 'Sales Manager Workspace Modules' })
    ).toBeInTheDocument();
    expect(screen.queryByText('Role: SALES_MANAGER')).not.toBeInTheDocument();
    expect(screen.queryByText('Internal Staff')).not.toBeInTheDocument();
    expect(screen.getByText('Backend-Authoritative Access')).toBeInTheDocument();
    expect(screen.getByText('API Contract Pending')).toBeInTheDocument();

    expect(screen.getByRole('heading', { level: 3, name: 'CRM & Leads' })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 3, name: 'Sales & Quotations' })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { level: 3, name: 'Users & Roles' })
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 3, name: 'Settings' })).not.toBeInTheDocument();

    expect(screen.queryByRole('link', { name: 'Notifications' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Profile' })).toHaveAttribute('href', '/admin/profile');

    const text = container.textContent || '';
    expect(text).not.toMatch(/\$\d+/);
    expect(text).not.toMatch(/\d+%/);
  });

  it('renders EmployeeDashboardPage with assigned workspace modules and policy-pending HR notice', () => {
    const { container } = renderInRouter(
      <EmployeeDashboardPage user={{ name: 'Rohan', role: ROLES.EMPLOYEE }} />
    );

    expect(document.title).toBe('Employee Dashboard | Friendship');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Employee Dashboard' })
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'My Projects' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'My Tasks' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Attendance' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Leave Requests' })).toBeInTheDocument();

    expect(screen.queryByRole('link', { name: 'Notifications' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Profile' })).toHaveAttribute(
      'href',
      '/employee/profile'
    );

    const text = container.textContent || '';
    expect(text).not.toMatch(/\$\d+/);
    expect(text).not.toMatch(/\d+%/);
  });

  it('renders ClientDashboardPage strictly scoped to client-visible modules without internal sections', () => {
    const { container } = renderInRouter(
      <ClientDashboardPage user={{ name: 'Meera', role: ROLES.CLIENT }} />
    );

    expect(document.title).toBe('Client Dashboard | Friendship');
    expect(screen.getByRole('heading', { level: 1, name: 'Client Dashboard' })).toBeInTheDocument();
    expect(screen.queryByText('Client-Visible Workspace')).not.toBeInTheDocument();
    expect(screen.getByText('Client-Visible Data Scope')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 3, name: 'Projects & Milestones' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 3, name: 'Shared Deliverables' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 3, name: 'Quotations & Invoices' })
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Support Tickets' })).toBeInTheDocument();

    // Privacy boundary: internal staff sections or notes must never appear
    const text = container.textContent || '';
    expect(text).not.toMatch(/Internal Staff/i);
    expect(text).not.toMatch(/Internal Notes/i);
    expect(text).not.toMatch(/Private Employee/i);
    expect(text).not.toMatch(/CRM & Leads/i);
    expect(text).not.toMatch(/Users & Roles/i);
    expect(text).not.toMatch(/Attendance/i);
    expect(text).not.toMatch(/\$\d+/);
    expect(text).not.toMatch(/\d+%/);
  });

  it('renders skeleton state cleanly when isLoading is true', () => {
    renderInRouter(<AdminDashboardPage isLoading />);
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { level: 3, name: 'CRM & Leads' })
    ).not.toBeInTheDocument();
  });
});
