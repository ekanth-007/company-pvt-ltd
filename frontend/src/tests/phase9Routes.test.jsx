import { screen } from '@testing-library/react';
import { ROLES } from '@/lib/constants/roles';
import { http } from '@/services/api/http';
import { renderWithRouter } from '@/tests/testUtils';

function mockSession(role = ROLES.ADMIN) {
  vi.stubEnv('VITE_AUTH_ME_ENDPOINT', '/auth/me');
  vi.stubEnv('VITE_SUPPORT_TICKETS_ENDPOINT', '/api/admin/support/tickets');
  vi.stubEnv('VITE_BILLING_INVOICES_ENDPOINT', '/api/admin/billing/invoices');
  vi.stubEnv('VITE_BILLING_PAYMENTS_ENDPOINT', '/api/admin/billing/payments');
  vi.stubEnv('VITE_REPORTS_ENDPOINT', '/api/admin/reports');
  vi.stubEnv('VITE_ADMIN_NOTIFICATIONS_ENDPOINT', '/api/admin/notifications');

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
    if (url === '/api/admin/support/tickets/sup-901') {
      return {
        data: {
          item: {
            id: 'sup-901',
            ticketNumber: 'SUP-2026-0901',
            subject: 'Staging SSO callback URL needs updated production domain',
            status: 'IN_PROGRESS',
            priority: 'HIGH',
            clientName: 'Sahyadri Precision Systems',
            clientMessages: [],
            internalNotes: [],
          },
        },
      };
    }
    if (url === '/api/admin/billing/invoices/inv-801') {
      return {
        data: {
          item: {
            id: 'inv-801',
            invoiceNumber: 'INV-2026-0801',
            title: 'Milestone 1 — Discovery & Architecture Sign-Off',
            clientName: 'Sahyadri Precision Systems',
            currency: 'INR',
            grandTotal: 590000,
            paidAmount: 590000,
            balanceDue: 0,
            paymentStatus: 'PAID',
            items: [],
            paymentRecords: [],
          },
        },
      };
    }
    return {
      data: {
        items: [],
        pagination: { page: 1, pageSize: 10, totalItems: 0, totalPages: 1 },
        summaryMetrics: [],
        chartData: [],
        tableColumns: [],
        tableRows: [],
      },
    };
  });
}

const PHASE_9_ROUTES = [
  { path: '/admin/support', heading: 'Support Tickets' },
  {
    path: '/admin/support/sup-901',
    heading: /Staging SSO callback URL needs updated production domain/i,
  },
  { path: '/admin/finance/invoices', heading: /Billing, Invoices & Payment Records/i },
  {
    path: '/admin/finance/invoices/inv-801',
    heading: /Milestone 1 — Discovery & Architecture Sign-Off/i,
  },
  { path: '/admin/reports', heading: /Reports & Analytics/i },
  { path: '/admin/notifications', heading: 'Notifications Center' },
];

describe('Phase 9 Support, Billing, Reports & Notifications route integration', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it.each(PHASE_9_ROUTES)(
    'renders $path inside AdminLayout for ADMIN',
    async ({ path, heading }) => {
      mockSession(ROLES.ADMIN);
      renderWithRouter([path]);

      expect(await screen.findByRole('heading', { name: heading })).toBeInTheDocument();
      expect(screen.getByRole('navigation', { name: 'Portal navigation' })).toBeInTheDocument();
      expect(screen.getAllByText('Admin Portal').length).toBeGreaterThan(0);
    }
  );

  it('blocks CLIENT and EMPLOYEE roles from Phase 9 admin routes with 403 UnauthorizedPage', async () => {
    mockSession(ROLES.CLIENT);
    const clientView = renderWithRouter(['/admin/support']);
    expect(await screen.findByRole('heading', { name: 'Access denied' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Support Tickets' })).not.toBeInTheDocument();
    clientView.unmount();

    mockSession(ROLES.EMPLOYEE);
    const employeeBilling = renderWithRouter(['/admin/finance/invoices']);
    expect(await screen.findByRole('heading', { name: 'Access denied' })).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: /Billing, Invoices & Payment Records/i })
    ).not.toBeInTheDocument();
    employeeBilling.unmount();

    mockSession(ROLES.EMPLOYEE);
    renderWithRouter(['/admin/reports']);
    expect(await screen.findByRole('heading', { name: 'Access denied' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /Reports & Analytics/i })).not.toBeInTheDocument();
  });
});
