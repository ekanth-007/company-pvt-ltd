import { screen } from '@testing-library/react';
import { ROLES } from '@/lib/constants/roles';
import { http } from '@/services/api/http';
import { renderWithRouter } from '@/tests/testUtils';

function mockSessionAndApis(role = ROLES.ADMIN) {
  vi.stubEnv('VITE_AUTH_ME_ENDPOINT', '/auth/me');
  vi.stubEnv('VITE_SALES_QUOTATIONS_ENDPOINT', '/api/sales/quotations');
  vi.stubEnv('VITE_CLIENTS_ENDPOINT', '/api/v1/clients');
  vi.stubEnv('VITE_CONTRACTS_ENDPOINT', '/api/v1/contracts');

  vi.spyOn(http, 'get').mockImplementation(async (url) => {
    if (url === '/auth/me') {
      return {
        data: {
          user: {
            id: 'u-sales-1',
            name: 'Kiran Deshmukh',
            email: 'kiran@friendship.example',
            role,
          },
        },
      };
    }
    if (url === '/api/sales/quotations') {
      return {
        data: {
          items: [],
          page: 1,
          pageSize: 5,
          total: 0,
          totalPages: 1,
          capabilities: { canCreate: true, canEdit: true },
        },
      };
    }
    if (url === '/api/sales/quotations/qt-501') {
      return {
        data: {
          item: {
            id: 'qt-501',
            quotationNumber: 'QT-2026-0501',
            version: 2,
            title: 'Enterprise Client Portal Modernization Proposal',
            clientName: 'Sahyadri Precision Systems',
            status: 'PENDING_APPROVAL',
            currency: 'INR',
            subtotal: 500000,
            discountTotal: 0,
            taxTotal: 90000,
            grandTotal: 590000,
            balance: 590000,
            items: [],
          },
          capabilities: { canEdit: true, canApprove: true },
        },
      };
    }
    if (url === '/api/v1/clients') {
      return {
        data: {
          items: [],
          pagination: { page: 1, pageSize: 5, totalItems: 0, totalPages: 1 },
          filters: { industries: [] },
          capabilities: { canCreate: true },
        },
      };
    }
    if (url === '/api/v1/clients/cli-1') {
      return {
        data: {
          item: {
            id: 'cli-1',
            clientCode: 'CL-2026-001',
            name: 'Sahyadri FinTech Solutions Pvt. Ltd.',
            industry: 'Financial Services',
            status: 'ACTIVE',
            currency: 'INR',
            linkedQuotations: [],
            linkedProjects: [],
          },
          contacts: [],
          contracts: [],
          capabilities: { canUpdate: true, canAddContact: true },
        },
      };
    }
    if (url === '/api/v1/clients/cli-1/contacts' || url === '/api/v1/contracts') {
      return {
        data: {
          items: [],
          pagination: { page: 1, pageSize: 10, totalItems: 0, totalPages: 1 },
        },
      };
    }
    return { data: {} };
  });
}

const PHASE_5_ROUTES = [
  { path: '/admin/sales', heading: /Sales & Quotations/i },
  { path: '/admin/sales/quotations/new', heading: 'Create Quotation' },
  {
    path: '/admin/sales/quotations/qt-501',
    heading: 'Enterprise Client Portal Modernization Proposal',
  },
  { path: '/admin/sales/quotations/qt-501/edit', heading: /Edit Quotation/i },
  { path: '/admin/clients', heading: 'Clients' },
  { path: '/admin/clients/cli-1', heading: 'Sahyadri FinTech Solutions Pvt. Ltd.' },
];

describe('Phase 5 Sales, Quotations & Clients route integration', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it.each(PHASE_5_ROUTES)(
    'renders $path inside AdminLayout for ADMIN',
    async ({ path, heading }) => {
      mockSessionAndApis(ROLES.ADMIN);
      renderWithRouter([path]);

      expect(await screen.findByRole('heading', { level: 1, name: heading })).toBeInTheDocument();
      expect(screen.getByRole('navigation', { name: 'Portal navigation' })).toBeInTheDocument();
    }
  );

  it('blocks CLIENT and EMPLOYEE roles from Phase 5 admin routes with 403 UnauthorizedPage', async () => {
    mockSessionAndApis(ROLES.CLIENT);
    const { unmount } = renderWithRouter(['/admin/sales']);
    expect(await screen.findByRole('heading', { name: 'Access denied' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /Sales & Quotations/i })).not.toBeInTheDocument();
    unmount();

    mockSessionAndApis(ROLES.EMPLOYEE);
    renderWithRouter(['/admin/clients']);
    expect(await screen.findByRole('heading', { name: 'Access denied' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Clients' })).not.toBeInTheDocument();
  });
});
