import { screen } from '@testing-library/react';
import { ROLES } from '@/lib/constants/roles';
import { http } from '@/services/api/http';
import { renderWithRouter } from '@/tests/testUtils';

function mockSession(role = ROLES.CLIENT) {
  vi.stubEnv('VITE_AUTH_ME_ENDPOINT', '/auth/me');
  vi.stubEnv('VITE_CLIENT_DASHBOARD_ENDPOINT', '/api/client/dashboard');
  vi.stubEnv('VITE_CLIENT_PROJECTS_ENDPOINT', '/api/client/projects');
  vi.stubEnv('VITE_CLIENT_DOCUMENTS_ENDPOINT', '/api/client/documents');
  vi.stubEnv('VITE_CLIENT_NOTIFICATIONS_ENDPOINT', '/api/client/notifications');
  vi.stubEnv('VITE_CLIENT_PROFILE_ENDPOINT', '/api/client/profile');
  vi.stubEnv('VITE_CLIENT_QUOTATIONS_ENDPOINT', '/api/client/quotations');
  vi.stubEnv('VITE_CLIENT_CONTRACTS_ENDPOINT', '/api/client/contracts');
  vi.stubEnv('VITE_CLIENT_INVOICES_ENDPOINT', '/api/client/invoices');
  vi.stubEnv('VITE_CLIENT_APPROVALS_ENDPOINT', '/api/client/approvals');
  vi.stubEnv('VITE_CLIENT_SUPPORT_ENDPOINT', '/api/client/support');

  vi.spyOn(http, 'get').mockImplementation(async (url) => {
    if (url === '/auth/me') {
      return {
        data: {
          user: {
            id: 'u-client-1',
            name: 'Meera Joshi',
            email: 'meera.joshi@sahyadri.example.com',
            role,
          },
        },
      };
    }
    if (url === '/api/client/projects/prj-c1') {
      return {
        data: {
          item: {
            id: 'prj-c1',
            name: 'Payments Gateway Modernization',
            organizationId: 'org-1',
            organizationName: 'Sahyadri FinTech Solutions Pvt. Ltd.',
            status: 'ACTIVE',
          },
          milestones: [],
          deliverables: [],
        },
      };
    }
    if (url === '/api/client/support/csup-501') {
      return {
        data: {
          item: {
            id: 'csup-501',
            ticketNumber: 'SUP-2026-501',
            subject: 'Staging SSO redirect URL needs updated callback domain',
            status: 'WAITING_ON_CLIENT',
            priority: 'HIGH',
            messages: [],
            capabilities: { canReply: true },
          },
        },
      };
    }
    if (url === '/api/client/dashboard') {
      return {
        data: {
          organizations: [],
          projects: [],
          milestones: [],
          recentDeliverables: [],
          summary: {},
        },
      };
    }
    if (url === '/api/client/profile') {
      return {
        data: {
          item: { id: 'client-user-1', contactName: 'Meera Joshi', preferences: {} },
        },
      };
    }
    return {
      data: {
        items: [],
        total: 0,
      },
    };
  });
}

const PHASE_8_CLIENT_ROUTES = [
  { path: '/client', heading: 'Client Dashboard' },
  { path: '/client/projects', heading: /Projects & Milestones/i },
  { path: '/client/projects/prj-c1', heading: 'Payments Gateway Modernization' },
  { path: '/client/documents', heading: /Shared Deliverables & Documents/i },
  { path: '/client/billing', heading: /Quotations, Contracts & Invoices/i },
  { path: '/client/approvals', heading: /Approvals & Feedback/i },
  { path: '/client/support', heading: 'Support Tickets' },
  {
    path: '/client/support/csup-501',
    heading: /Staging SSO redirect URL needs updated callback domain/i,
  },
  { path: '/client/notifications', heading: 'Notifications' },
  { path: '/client/profile', heading: /Profile & Notification Preferences/i },
];

describe('Phase 8 Client Portal route integration', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it.each(PHASE_8_CLIENT_ROUTES)(
    'renders $path inside ClientLayout for CLIENT',
    async ({ path, heading }) => {
      mockSession(ROLES.CLIENT);
      renderWithRouter([path]);

      expect(await screen.findByRole('heading', { name: heading })).toBeInTheDocument();
      expect(screen.getByRole('navigation', { name: 'Portal navigation' })).toBeInTheDocument();
      expect(screen.getAllByText('Client Portal').length).toBeGreaterThan(0);
    }
  );

  it('blocks ADMIN and EMPLOYEE from /client/* routes with 403 UnauthorizedPage', async () => {
    mockSession(ROLES.ADMIN);
    const adminView = renderWithRouter(['/client/billing']);
    expect(await screen.findByRole('heading', { name: 'Access denied' })).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: /Quotations, Contracts & Invoices/i })
    ).not.toBeInTheDocument();
    adminView.unmount();

    mockSession(ROLES.EMPLOYEE);
    renderWithRouter(['/client/support']);
    expect(await screen.findByRole('heading', { name: 'Access denied' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Support Tickets' })).not.toBeInTheDocument();
  });
});
