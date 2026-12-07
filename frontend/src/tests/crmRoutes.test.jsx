import { screen } from '@testing-library/react';
import { ROLES } from '@/lib/constants/roles';
import { http } from '@/services/api/http';
import { renderWithRouter } from '@/tests/testUtils';

function mockAdminSession(role = ROLES.ADMIN) {
  vi.stubEnv('VITE_AUTH_ME_ENDPOINT', '/auth/me');
  vi.stubEnv('VITE_ADMIN_DASHBOARD_ENDPOINT', '/api/admin/dashboard');
  vi.stubEnv('VITE_CRM_ENQUIRIES_ENDPOINT', '/api/crm/enquiries');
  vi.stubEnv('VITE_CRM_LEADS_ENDPOINT', '/api/crm/leads');
  vi.stubEnv('VITE_CRM_CONTACTS_ENDPOINT', '/api/crm/contacts');
  vi.stubEnv('VITE_CRM_ORGANIZATIONS_ENDPOINT', '/api/crm/organizations');
  vi.stubEnv('VITE_CRM_ACTIVITIES_ENDPOINT', '/api/crm/activities');
  vi.stubEnv('VITE_CRM_OPPORTUNITIES_ENDPOINT', '/api/crm/opportunities');

  vi.spyOn(http, 'get').mockImplementation(async (url) => {
    if (url === '/auth/me') {
      return {
        data: {
          user: {
            id: 'u-admin-1',
            name: 'Asha Deshpande',
            email: 'asha@friendship.example',
            role,
          },
        },
      };
    }
    if (url === '/api/admin/dashboard') {
      return { data: { dateRange: '30d', kpis: {}, trends: [], recentActivity: [] } };
    }
    if (url === '/api/crm/enquiries/enq-101') {
      return {
        data: {
          item: {
            id: 'enq-101',
            name: 'Aarav Kulkarni',
            email: 'aarav@sahyadri-fintech.example.in',
            company: 'Sahyadri FinTech Solutions Pvt. Ltd.',
            serviceInterest: 'Custom Software Development',
            priority: 'HIGH',
            status: 'NEW',
            createdAt: '2026-11-18T09:15:00Z',
          },
        },
      };
    }
    if (url === '/api/crm/leads/lead-201') {
      return {
        data: {
          item: {
            id: 'lead-201',
            name: 'Vikramaditya Patwardhan',
            email: 'vikram@sahyadri-fintech.example.in',
            company: 'Sahyadri FinTech Solutions Pvt. Ltd.',
            serviceInterest: 'Enterprise Integrations',
            status: 'QUALIFIED',
            priority: 'HIGH',
            qualificationScore: 88,
            createdAt: '2026-11-14T10:30:00Z',
          },
        },
      };
    }
    if (url === '/api/crm/contacts/cnt-1') {
      return {
        data: {
          item: {
            id: 'cnt-1',
            fullName: 'Vikramaditya Patwardhan',
            email: 'vikram@sahyadri-fintech.example.in',
            jobTitle: 'VP Engineering',
            organizationId: 'org-1',
            organizationName: 'Sahyadri FinTech Solutions Pvt. Ltd.',
          },
        },
      };
    }
    if (url === '/api/crm/organizations/org-1') {
      return {
        data: {
          item: {
            id: 'org-1',
            name: 'Sahyadri FinTech Solutions Pvt. Ltd.',
            industry: 'Financial Services',
            location: 'Pune, Maharashtra',
            relatedContacts: [],
            relatedOpportunities: [],
            relatedProjects: [],
          },
        },
      };
    }
    if (url === '/api/crm/opportunities/opp-101') {
      return {
        data: {
          item: {
            id: 'opp-101',
            title: 'Enterprise Client Portal Modernization',
            organizationName: 'Sahyadri Precision Systems',
            stage: 'PROPOSAL',
            value: 1850000,
            currency: 'INR',
            ownerName: 'Ananya Kulkarni',
            stageHistory: [],
          },
        },
      };
    }
    return {
      data: {
        items: [],
        pagination: { page: 1, pageSize: 5, totalItems: 0, totalPages: 1 },
        total: 0,
      },
    };
  });
}

const PHASE_4_ADMIN_ROUTES = [
  { path: '/admin', heading: 'Admin Dashboard' },
  { path: '/admin/crm', heading: 'CRM Workspace' },
  { path: '/admin/enquiries', heading: 'Enquiries' },
  { path: '/admin/enquiries/enq-101', heading: 'Aarav Kulkarni' },
  { path: '/admin/crm/leads', heading: 'Leads' },
  { path: '/admin/crm/leads/lead-201', heading: 'Vikramaditya Patwardhan' },
  { path: '/admin/crm/contacts', heading: 'Contacts' },
  { path: '/admin/crm/contacts/cnt-1', heading: 'Vikramaditya Patwardhan' },
  { path: '/admin/crm/organizations', heading: 'Organizations' },
  { path: '/admin/crm/organizations/org-1', heading: 'Sahyadri FinTech Solutions Pvt. Ltd.' },
  { path: '/admin/crm/activities', heading: 'Activities' },
  { path: '/admin/opportunities', heading: 'Opportunities & Sales Pipeline' },
  { path: '/admin/opportunities/opp-101', heading: 'Enterprise Client Portal Modernization' },
];

describe('Phase 4 Admin Dashboard and CRM route integration', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it.each(PHASE_4_ADMIN_ROUTES)(
    'renders $path inside AdminLayout with expected heading',
    async ({ path, heading }) => {
      mockAdminSession(ROLES.ADMIN);
      renderWithRouter([path]);

      expect(await screen.findByRole('heading', { level: 1, name: heading })).toBeInTheDocument();
      expect(screen.getByRole('navigation', { name: 'Portal navigation' })).toBeInTheDocument();
    }
  );

  it('blocks EMPLOYEE users from /admin/crm with 403 UnauthorizedPage', async () => {
    mockAdminSession(ROLES.EMPLOYEE);
    renderWithRouter(['/admin/crm']);

    expect(await screen.findByRole('heading', { name: 'Access denied' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'CRM Workspace' })).not.toBeInTheDocument();
  });
});
