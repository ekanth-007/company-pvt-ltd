import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ToastProvider } from '@/components/feedback/ToastProvider';
import { ActivitiesPage } from '@/features/crm/pages/ActivitiesPage';
import { ContactDetailPage } from '@/features/crm/pages/ContactDetailPage';
import { ContactsDirectoryPage } from '@/features/crm/pages/ContactsDirectoryPage';
import { CrmWorkspacePage } from '@/features/crm/pages/CrmWorkspacePage';
import { EnquiriesListPage } from '@/features/crm/pages/EnquiriesListPage';
import { EnquiryDetailPage } from '@/features/crm/pages/EnquiryDetailPage';
import { LeadDetailPage } from '@/features/crm/pages/LeadDetailPage';
import { LeadsListPage } from '@/features/crm/pages/LeadsListPage';
import { OrganizationDetailPage } from '@/features/crm/pages/OrganizationDetailPage';
import { OrganizationsDirectoryPage } from '@/features/crm/pages/OrganizationsDirectoryPage';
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

function renderCrmRoutes(initialEntries = ['/admin/crm']) {
  const queryClient = createTestQueryClient();
  const utils = render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <MemoryRouter initialEntries={initialEntries}>
          <Routes>
            <Route path="/admin/crm" element={<CrmWorkspacePage />} />
            <Route path="/admin/enquiries" element={<EnquiriesListPage />} />
            <Route path="/admin/enquiries/:id" element={<EnquiryDetailPage />} />
            <Route path="/admin/crm/leads" element={<LeadsListPage />} />
            <Route path="/admin/crm/leads/:id" element={<LeadDetailPage />} />
            <Route path="/admin/crm/contacts" element={<ContactsDirectoryPage />} />
            <Route path="/admin/crm/contacts/:id" element={<ContactDetailPage />} />
            <Route path="/admin/crm/organizations" element={<OrganizationsDirectoryPage />} />
            <Route path="/admin/crm/organizations/:id" element={<OrganizationDetailPage />} />
            <Route path="/admin/crm/activities" element={<ActivitiesPage />} />
          </Routes>
        </MemoryRouter>
      </ToastProvider>
    </QueryClientProvider>
  );
  return { ...utils, queryClient };
}

describe('Phase 4 CRM Core', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  describe('API-unconfigured (API_CONTRACT_PENDING) states & capability safety', () => {
    it('shows API_CONTRACT_PENDING state on CrmWorkspacePage without fabricated numbers', async () => {
      vi.stubEnv('VITE_CRM_ENQUIRIES_ENDPOINT', '');
      vi.stubEnv('VITE_CRM_LEADS_ENDPOINT', '');
      vi.stubEnv('VITE_CRM_CONTACTS_ENDPOINT', '');
      vi.stubEnv('VITE_CRM_ORGANIZATIONS_ENDPOINT', '');
      vi.stubEnv('VITE_CRM_ACTIVITIES_ENDPOINT', '');

      renderCrmRoutes(['/admin/crm']);

      expect(
        await screen.findByText(
          /API_CONTRACT_PENDING — Backend CRM Endpoints Not Configured/i,
          {},
          { timeout: 3000 }
        )
      ).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /Open Enquiries/i })).toHaveAttribute(
        'href',
        '/admin/enquiries'
      );
      expect(screen.getByRole('link', { name: /Open Leads/i })).toHaveAttribute(
        'href',
        '/admin/crm/leads'
      );
      expect(screen.getByRole('link', { name: /Open Opportunities & Pipeline/i })).toHaveAttribute(
        'href',
        '/admin/opportunities'
      );
      expect(screen.getByRole('button', { name: /Retry/i })).toBeInTheDocument();
    });

    it('shows API_CONTRACT_PENDING with retry and disables export/create actions when unconfigured', async () => {
      vi.stubEnv('VITE_CRM_ENQUIRIES_ENDPOINT', '');

      renderCrmRoutes(['/admin/enquiries']);

      expect(await screen.findByText(/Unable to load table/i)).toBeInTheDocument();
      expect(
        screen.getByText(/API_CONTRACT_PENDING: CRM Enquiries endpoint is not configured/i)
      ).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Try again/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Export Unavailable/i })).toBeDisabled();
    });

    it('gates conversion actions in API mode when backend capability flags are false', async () => {
      vi.stubEnv('VITE_CRM_LEADS_ENDPOINT', '/crm/leads');
      vi.stubEnv('VITE_CRM_ACTIVITIES_ENDPOINT', '/crm/activities');

      vi.spyOn(http, 'get').mockImplementation(async (url) => {
        if (url === '/crm/leads/lead-api-1') {
          return {
            data: {
              item: {
                id: 'lead-api-1',
                name: 'API Lead',
                email: 'lead@api.test',
                company: 'API Corp',
                serviceInterest: 'Cloud Consulting',
                status: 'QUALIFIED',
                priority: 'HIGH',
                ownerName: 'Rohan',
                qualificationScore: 80,
                createdAt: '2026-11-18T10:00:00Z',
              },
              capabilities: {
                canUpdate: true,
                canConvert: false,
                canLogActivity: true,
              },
            },
          };
        }
        return {
          data: { items: [], pagination: { page: 1, pageSize: 20, totalItems: 0, totalPages: 1 } },
        };
      });

      renderCrmRoutes(['/admin/crm/leads/lead-api-1']);

      expect(await screen.findByRole('heading', { name: 'API Lead' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Convert Lead/i })).toBeDisabled();
      expect(screen.getByText(/Lead Conversion Capability Pending/i)).toBeInTheDocument();
    });
  });

  describe('API mode workflows, filtering, pagination, and query invalidation', () => {
    beforeEach(() => {
      vi.stubEnv('VITE_CRM_ENQUIRIES_ENDPOINT', '/api/crm/enquiries');
      vi.stubEnv('VITE_CRM_LEADS_ENDPOINT', '/api/crm/leads');
      vi.stubEnv('VITE_CRM_CONTACTS_ENDPOINT', '/api/crm/contacts');
      vi.stubEnv('VITE_CRM_ORGANIZATIONS_ENDPOINT', '/api/crm/organizations');
      vi.stubEnv('VITE_CRM_ACTIVITIES_ENDPOINT', '/api/crm/activities');
    });

    it('supports Enquiries search, status/priority filter, sorting, and pagination', async () => {
      const enquiries = [
        {
          id: 'enq-101',
          name: 'Aarav Kulkarni',
          email: 'aarav@sahyadri.example',
          company: 'Sahyadri FinTech',
          serviceInterest: 'Custom Software Development',
          priority: 'HIGH',
          status: 'NEW',
          ownerName: 'Rohan Deshmukh',
          createdAt: '2026-11-18T09:15:00Z',
        },
        {
          id: 'enq-102',
          name: 'Sneha Gokhale',
          email: 'sneha@deccan.example',
          company: 'Deccan Precision',
          serviceInterest: 'AI/ML & Automation',
          priority: 'URGENT',
          status: 'ASSIGNED',
          ownerName: 'Ananya Joshi',
          createdAt: '2026-11-17T14:30:00Z',
        },
        {
          id: 'enq-103',
          name: 'Karan Mehta',
          email: 'karan@aravalli.example',
          company: 'Aravalli Retail',
          serviceInterest: 'Web Applications',
          priority: 'MEDIUM',
          status: 'CONTACTED',
          ownerName: 'Meera Kulkarni',
          createdAt: '2026-11-16T11:05:00Z',
        },
        {
          id: 'enq-104',
          name: 'Divya Iyer',
          email: 'divya@kaveri.example',
          company: 'Kaveri Health Diagnostics',
          serviceInterest: 'Cybersecurity Assessment',
          priority: 'HIGH',
          status: 'QUALIFIED',
          ownerName: 'Rohan Deshmukh',
          createdAt: '2026-11-15T16:40:00Z',
        },
        {
          id: 'enq-105',
          name: 'Siddharth Bansal',
          email: 'siddharth@marwar.example',
          company: 'Marwar Crafts',
          serviceInterest: 'UI/UX Design',
          priority: 'LOW',
          status: 'NURTURING',
          ownerName: 'Meera Kulkarni',
          createdAt: '2026-11-12T08:50:00Z',
        },
        {
          id: 'enq-106',
          name: 'Ritu Sharma',
          email: 'ritu@malwa.example',
          company: 'Malwa Foods',
          serviceInterest: 'Enterprise Integrations',
          priority: 'MEDIUM',
          status: 'NEW',
          ownerName: '',
          createdAt: '2026-11-10T13:20:00Z',
        },
      ];

      vi.spyOn(http, 'get').mockImplementation(async (_url, { params = {} } = {}) => {
        const search = String(params.search || '')
          .trim()
          .toLowerCase();
        const status = String(params.status || '').toUpperCase();
        const priority = String(params.priority || '').toUpperCase();
        const filtered = enquiries.filter((item) => {
          if (status && status !== 'ALL' && item.status !== status) return false;
          if (priority && priority !== 'ALL' && item.priority !== priority) return false;
          if (search) {
            const haystack = `${item.name} ${item.email} ${item.company}`.toLowerCase();
            if (!haystack.includes(search)) return false;
          }
          return true;
        });
        const page = Number(params.page || 1);
        const pageSize = Number(params.pageSize || 5);
        const totalItems = filtered.length;
        const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
        const start = (page - 1) * pageSize;
        return {
          data: {
            items: filtered.slice(start, start + pageSize),
            pagination: { page, pageSize, totalItems, totalPages },
            capabilities: { canCreate: false, canUpdate: true, canExport: false },
          },
        };
      });

      const user = userEvent.setup();
      renderCrmRoutes(['/admin/enquiries']);

      expect(await screen.findByText('Aarav Kulkarni')).toBeInTheDocument();
      expect(screen.getByText(/Page/i)).toHaveTextContent('Page 1 of 2');
      expect(screen.getByRole('button', { name: /Export Unavailable/i })).toBeDisabled();

      await user.click(screen.getByRole('button', { name: /Next page/i }));
      expect(await screen.findByText('Ritu Sharma')).toBeInTheDocument();
      expect(screen.getByText(/Page/i)).toHaveTextContent('Page 2 of 2');

      await user.click(screen.getByRole('button', { name: /Previous page/i }));
      expect(await screen.findByText('Aarav Kulkarni')).toBeInTheDocument();

      await user.click(screen.getByRole('combobox', { name: /Filter by priority/i }));
      await user.click(await screen.findByRole('option', { name: 'Urgent' }));

      await waitFor(() => {
        expect(screen.getByText('Sneha Gokhale')).toBeInTheDocument();
        expect(screen.queryByText('Aarav Kulkarni')).not.toBeInTheDocument();
      });

      await user.click(screen.getByRole('combobox', { name: /Filter by priority/i }));
      await user.click(await screen.findByRole('option', { name: 'All priorities' }));

      const searchInput = screen.getByLabelText(/Search Enquiries/i);
      await user.type(searchInput, 'Kaveri');

      await waitFor(() => {
        expect(screen.getByText('Divya Iyer')).toBeInTheDocument();
        expect(screen.queryByText('Sneha Gokhale')).not.toBeInTheDocument();
      });
    });

    it('updates Enquiry status/owner and converts Enquiry to Lead with query invalidation', async () => {
      let enquiry = {
        id: 'enq-101',
        name: 'Aarav Kulkarni',
        email: 'aarav@sahyadri.example',
        phone: '+91 98221 10001',
        company: 'Sahyadri FinTech Solutions Pvt. Ltd.',
        serviceInterest: 'Custom Software Development',
        source: 'Website Contact Form',
        priority: 'HIGH',
        status: 'NEW',
        ownerName: 'Rohan Deshmukh',
        message: 'Need a scalable partner portal.',
        notes: '',
        createdAt: '2026-11-18T09:15:00Z',
      };
      const leads = [];

      vi.spyOn(http, 'get').mockImplementation(async (url) => {
        if (url === '/api/crm/enquiries/enq-101') {
          return {
            data: {
              item: { ...enquiry },
              capabilities: {
                canUpdate: true,
                canConvertToLead: enquiry.status !== 'CONVERTED',
                canLogActivity: true,
              },
            },
          };
        }
        if (url === '/api/crm/leads') {
          return {
            data: {
              items: [...leads],
              pagination: { page: 1, pageSize: 5, totalItems: leads.length, totalPages: 1 },
              capabilities: { canCreate: true, canUpdate: true, canConvert: true },
            },
          };
        }
        const matchedLead = leads.find((l) => url === `/api/crm/leads/${l.id}`);
        if (matchedLead) {
          return {
            data: {
              item: { ...matchedLead },
              capabilities: { canUpdate: true, canConvert: true, canLogActivity: true },
            },
          };
        }
        return {
          data: { items: [], pagination: { page: 1, pageSize: 20, totalItems: 0, totalPages: 1 } },
        };
      });

      vi.spyOn(http, 'patch').mockImplementation(async (url, payload) => {
        if (url === '/api/crm/enquiries/enq-101') {
          enquiry = { ...enquiry, ...payload };
          return {
            data: {
              item: { ...enquiry },
              capabilities: { canUpdate: true, canConvertToLead: true, canLogActivity: true },
            },
          };
        }
        throw new Error(`Unexpected PATCH ${url}`);
      });

      vi.spyOn(http, 'post').mockImplementation(async (url) => {
        if (url === '/api/crm/enquiries/enq-101/convert') {
          const createdLead = {
            id: 'lead-901',
            name: enquiry.name,
            email: enquiry.email,
            company: enquiry.company,
            serviceInterest: enquiry.serviceInterest,
            source: 'Converted Enquiry (enq-101)',
            status: 'NEW',
            priority: enquiry.priority,
            ownerName: enquiry.ownerName,
            createdAt: '2026-11-18T10:00:00Z',
          };
          leads.unshift(createdLead);
          enquiry = { ...enquiry, status: 'CONVERTED', convertedLeadId: createdLead.id };
          return { data: { enquiry, lead: createdLead } };
        }
        throw new Error(`Unexpected POST ${url}`);
      });

      const user = userEvent.setup();
      const { queryClient } = renderCrmRoutes(['/admin/enquiries/enq-101']);
      const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

      expect(await screen.findByRole('heading', { name: 'Aarav Kulkarni' })).toBeInTheDocument();

      const ownerInput = screen.getByLabelText(/^Owner$/i);
      await user.clear(ownerInput);
      await user.type(ownerInput, 'Meera Kulkarni');

      await user.click(screen.getByRole('combobox', { name: /Enquiry status/i }));
      await user.click(await screen.findByRole('option', { name: 'Qualified' }));

      await user.click(screen.getByRole('button', { name: /Save Enquiry Changes/i }));

      await waitFor(() => {
        expect(invalidateSpy).toHaveBeenCalled();
      });

      await user.click(screen.getByRole('button', { name: /Convert to Lead/i }));

      expect(await screen.findByText(/Converted Enquiry \(enq-101\)/i)).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: 'Aarav Kulkarni' })).toBeInTheDocument();
    });

    it('creates a Lead with Zod validation, qualifies it, and converts it with query invalidation', async () => {
      const leads = [
        {
          id: 'lead-204',
          name: 'Nandini Rane',
          email: 'nandini@konkan.example',
          company: 'Konkan Marine Engineering',
          serviceInterest: 'Cloud Consulting',
          status: 'NURTURING',
          priority: 'MEDIUM',
          ownerName: 'Meera Kulkarni',
          qualificationScore: 70,
          createdAt: '2026-11-09T11:25:00Z',
        },
      ];

      vi.spyOn(http, 'get').mockImplementation(async (url) => {
        if (url === '/api/crm/leads') {
          return {
            data: {
              items: [...leads],
              pagination: { page: 1, pageSize: 5, totalItems: leads.length, totalPages: 1 },
              capabilities: { canCreate: true, canUpdate: true, canConvert: true },
            },
          };
        }
        const match = leads.find((l) => url === `/api/crm/leads/${l.id}`);
        if (match) {
          return {
            data: {
              item: { ...match },
              capabilities: {
                canUpdate: true,
                canConvert: match.status !== 'CONVERTED',
                canLogActivity: true,
              },
            },
          };
        }
        return {
          data: { items: [], pagination: { page: 1, pageSize: 20, totalItems: 0, totalPages: 1 } },
        };
      });

      vi.spyOn(http, 'post').mockImplementation(async (url, payload) => {
        if (url === '/api/crm/leads') {
          const created = {
            id: 'lead-902',
            ...payload,
            qualificationScore: 0,
            convertedEntitySummary: null,
            createdAt: '2026-11-18T12:00:00Z',
          };
          leads.unshift(created);
          return {
            data: {
              item: created,
              capabilities: { canUpdate: true, canConvert: true, canLogActivity: true },
            },
          };
        }
        if (url === '/api/crm/leads/lead-902/convert') {
          const idx = leads.findIndex((l) => l.id === 'lead-902');
          leads[idx] = {
            ...leads[idx],
            status: 'CONVERTED',
            convertedEntitySummary: 'Contact cnt-901 · Organization org-901',
          };
          return {
            data: {
              lead: leads[idx],
              contact: { id: 'cnt-901', fullName: leads[idx].name },
              organization: { id: 'org-901', name: leads[idx].company },
            },
          };
        }
        throw new Error(`Unexpected POST ${url}`);
      });

      vi.spyOn(http, 'patch').mockImplementation(async (url, payload) => {
        if (url === '/api/crm/leads/lead-902') {
          const idx = leads.findIndex((l) => l.id === 'lead-902');
          leads[idx] = {
            ...leads[idx],
            ...payload,
            qualificationScore: Number(payload.qualificationScore),
          };
          return {
            data: {
              item: leads[idx],
              capabilities: { canUpdate: true, canConvert: true, canLogActivity: true },
            },
          };
        }
        throw new Error(`Unexpected PATCH ${url}`);
      });

      const user = userEvent.setup();
      const { queryClient } = renderCrmRoutes(['/admin/crm/leads']);
      const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

      expect(await screen.findByText('Nandini Rane')).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /New Lead/i }));
      const dialog = await screen.findByRole('dialog');

      await user.click(within(dialog).getByRole('button', { name: /Create Lead/i }));
      expect(
        await within(dialog).findByText(/Lead name must be at least 2 characters/i)
      ).toBeInTheDocument();

      await user.type(within(dialog).getByLabelText(/Full Name/i), 'Rohan Bhosale');
      await user.type(within(dialog).getByLabelText(/Work Email/i), 'rohan@bhosale-tech.in');
      await user.type(within(dialog).getByLabelText(/Company/i), 'Bhosale Tech Pvt. Ltd.');
      await user.type(within(dialog).getByLabelText(/Service Interest/i), 'AI/ML & Automation');

      await user.click(within(dialog).getByRole('button', { name: /Create Lead/i }));

      expect(await screen.findByText('Rohan Bhosale')).toBeInTheDocument();
      expect(invalidateSpy).toHaveBeenCalled();

      await user.click(screen.getByRole('link', { name: 'Rohan Bhosale' }));
      expect(await screen.findByRole('heading', { name: 'Rohan Bhosale' })).toBeInTheDocument();

      const scoreInput = screen.getByLabelText(/Qualification Score/i);
      await user.clear(scoreInput);
      await user.type(scoreInput, '92');

      await user.click(screen.getByRole('button', { name: /Save Qualification/i }));
      await waitFor(() => {
        expect(screen.getByText('92/100')).toBeInTheDocument();
      });

      await user.click(screen.getByRole('button', { name: /Convert Lead/i }));
      expect(await screen.findByText(/Downstream records:/i)).toBeInTheDocument();
    });

    it('supports Contacts directory search, create, and Contact detail with linked organization', async () => {
      const contacts = [
        {
          id: 'cnt-1',
          fullName: 'Vikramaditya Patwardhan',
          email: 'vikram@sahyadri.example',
          phone: '+91 98220 11223',
          jobTitle: 'VP Engineering',
          organizationId: 'org-1',
          organizationName: 'Sahyadri FinTech Solutions Pvt. Ltd.',
          organization: {
            id: 'org-1',
            name: 'Sahyadri FinTech Solutions Pvt. Ltd.',
            industry: 'Financial Services',
          },
          createdAt: '2026-10-09T10:00:00Z',
        },
        {
          id: 'cnt-6',
          fullName: 'Nandini Rane',
          email: 'nandini@konkan.example',
          phone: '+91 98210 66778',
          jobTitle: 'IT Infrastructure Manager',
          organizationId: 'org-6',
          organizationName: 'Konkan Marine Engineering',
          createdAt: '2026-11-07T14:50:00Z',
        },
      ];

      vi.spyOn(http, 'get').mockImplementation(async (url, { params = {} } = {}) => {
        if (url === '/api/crm/contacts') {
          const needle = String(params.search || '')
            .trim()
            .toLowerCase();
          const filtered = needle
            ? contacts.filter((c) => c.fullName.toLowerCase().includes(needle))
            : contacts;
          return {
            data: {
              items: filtered,
              pagination: { page: 1, pageSize: 5, totalItems: filtered.length, totalPages: 1 },
              capabilities: { canCreate: true, canUpdate: true, canLogActivity: true },
            },
          };
        }
        const match = contacts.find((c) => url === `/api/crm/contacts/${c.id}`);
        if (match) {
          return {
            data: {
              item: { ...match },
              capabilities: { canUpdate: true, canLogActivity: true },
            },
          };
        }
        return {
          data: { items: [], pagination: { page: 1, pageSize: 20, totalItems: 0, totalPages: 1 } },
        };
      });

      vi.spyOn(http, 'post').mockImplementation(async (url, payload) => {
        if (url === '/api/crm/contacts') {
          const created = { id: 'cnt-901', ...payload, createdAt: '2026-11-18T12:00:00Z' };
          contacts.unshift(created);
          return {
            data: {
              item: created,
              capabilities: { canUpdate: true, canLogActivity: true },
            },
          };
        }
        throw new Error(`Unexpected POST ${url}`);
      });

      const user = userEvent.setup();
      renderCrmRoutes(['/admin/crm/contacts']);

      expect(await screen.findByText('Nandini Rane')).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /New Contact/i }));
      const dialog = await screen.findByRole('dialog');
      await user.type(within(dialog).getByLabelText(/Full Name/i), 'Kavita Deshmukh');
      await user.type(within(dialog).getByLabelText(/Email/i), 'kavita@deccan.example.in');
      await user.type(within(dialog).getByLabelText(/Job Title/i), 'CTO');
      await user.click(within(dialog).getByRole('button', { name: /Create Contact/i }));

      expect(await screen.findByText('Kavita Deshmukh')).toBeInTheDocument();

      await user.type(screen.getByLabelText(/Search Contacts/i), 'Vikramaditya');
      await waitFor(() => {
        expect(screen.getByText('Vikramaditya Patwardhan')).toBeInTheDocument();
        expect(screen.queryByText('Kavita Deshmukh')).not.toBeInTheDocument();
      });

      await user.click(screen.getByRole('link', { name: 'Vikramaditya Patwardhan' }));
      expect(
        await screen.findByRole('heading', { name: 'Vikramaditya Patwardhan' })
      ).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /View Organization/i })).toHaveAttribute(
        'href',
        '/admin/crm/organizations/org-1'
      );
    });

    it('supports Organizations directory search and Organization detail with related contacts, opportunities, and projects', async () => {
      const organizations = [
        {
          id: 'org-2',
          name: 'Deccan Precision Manufacturing',
          industry: 'Industrial Manufacturing',
          location: 'Chakan, Pune',
          size: '201-500 employees',
          accountOwner: 'Ananya Joshi',
        },
        {
          id: 'org-1',
          name: 'Sahyadri FinTech Solutions Pvt. Ltd.',
          industry: 'Financial Services',
          location: 'Pune, Maharashtra',
          size: '51-200 employees',
          accountOwner: 'Rohan Deshmukh',
          relatedContacts: [
            {
              id: 'cnt-1',
              fullName: 'Vikramaditya Patwardhan',
              email: 'vikram@sahyadri.example',
              jobTitle: 'VP Engineering',
            },
          ],
          relatedOpportunities: [
            {
              id: 'opp-101',
              title: 'Core Banking API Modernization',
              stage: 'PROPOSAL',
              amount: 2450000,
              currency: 'INR',
            },
          ],
          relatedProjects: [
            {
              id: 'prj-201',
              name: 'Payments Gateway Discovery Sprint',
              status: 'ACTIVE',
            },
          ],
        },
      ];

      vi.spyOn(http, 'get').mockImplementation(async (url, { params = {} } = {}) => {
        if (url === '/api/crm/organizations') {
          const needle = String(params.search || '')
            .trim()
            .toLowerCase();
          const filtered = needle
            ? organizations.filter((o) => o.name.toLowerCase().includes(needle))
            : organizations;
          return {
            data: {
              items: filtered,
              pagination: { page: 1, pageSize: 5, totalItems: needle ? filtered.length : 6, totalPages: needle ? 1 : 2 },
              capabilities: { canCreate: true, canUpdate: true, canLogActivity: true },
            },
          };
        }
        if (url === '/api/crm/organizations/org-1') {
          return {
            data: {
              item: organizations[1],
              capabilities: { canUpdate: true, canLogActivity: true },
            },
          };
        }
        return {
          data: { items: [], pagination: { page: 1, pageSize: 20, totalItems: 0, totalPages: 1 } },
        };
      });

      const user = userEvent.setup();
      renderCrmRoutes(['/admin/crm/organizations']);

      expect(await screen.findByText('Deccan Precision Manufacturing')).toBeInTheDocument();
      expect(screen.getByText(/Page/i)).toHaveTextContent('Page 1 of 2');

      await user.type(screen.getByLabelText(/Search Organizations/i), 'Sahyadri');
      await waitFor(() => {
        expect(screen.getByText('Sahyadri FinTech Solutions Pvt. Ltd.')).toBeInTheDocument();
      });

      await user.click(screen.getByRole('link', { name: 'Sahyadri FinTech Solutions Pvt. Ltd.' }));
      expect(
        await screen.findByRole('heading', { name: 'Sahyadri FinTech Solutions Pvt. Ltd.' })
      ).toBeInTheDocument();

      expect(screen.getByText('Vikramaditya Patwardhan')).toBeInTheDocument();

      await user.click(screen.getByRole('tab', { name: /Opportunities/i }));
      expect(await screen.findByText('Core Banking API Modernization')).toBeInTheDocument();

      await user.click(screen.getByRole('tab', { name: /Projects/i }));
      expect(await screen.findByText('Payments Gateway Discovery Sprint')).toBeInTheDocument();
    });

    it('supports Activities filtering and logging a new WhatsApp activity with query invalidation', async () => {
      const activities = [
        {
          id: 'act-301',
          type: 'CALL',
          subject: 'Architecture discovery call with Sahyadri FinTech',
          summary: 'Reviewed current monolith bottlenecks.',
          entityType: 'LEAD',
          entityId: 'lead-201',
          entityLabel: 'Vikramaditya Patwardhan',
          ownerName: 'Rohan Deshmukh',
          occurredAt: '2026-11-18T11:00:00Z',
        },
        {
          id: 'act-302',
          type: 'WHATSAPP',
          subject: 'Confirmed plant visit slot with Deccan Precision',
          summary: 'Shared meeting agenda via WhatsApp Business thread.',
          entityType: 'ENQUIRY',
          entityId: 'enq-102',
          entityLabel: 'Sneha Gokhale',
          ownerName: 'Ananya Joshi',
          occurredAt: '2026-11-17T16:20:00Z',
        },
      ];

      vi.spyOn(http, 'get').mockImplementation(async (url, { params = {} } = {}) => {
        if (url === '/api/crm/activities') {
          const type = String(params.type || 'ALL').toUpperCase();
          const filtered =
            type && type !== 'ALL' ? activities.filter((a) => a.type === type) : activities;
          return {
            data: {
              items: [...filtered],
              pagination: { page: 1, pageSize: 5, totalItems: filtered.length, totalPages: 1 },
              capabilities: { canCreate: true, canLogActivity: true },
            },
          };
        }
        throw new Error(`Unexpected GET ${url}`);
      });

      vi.spyOn(http, 'post').mockImplementation(async (url, payload) => {
        if (url === '/api/crm/activities') {
          const created = {
            id: 'act-901',
            ...payload,
            occurredAt: '2026-11-18T14:00:00Z',
          };
          activities.unshift(created);
          return {
            data: {
              item: created,
              capabilities: { canLogActivity: true },
            },
          };
        }
        throw new Error(`Unexpected POST ${url}`);
      });

      const user = userEvent.setup();
      const { queryClient } = renderCrmRoutes(['/admin/crm/activities']);
      const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

      expect(
        await screen.findByText('Architecture discovery call with Sahyadri FinTech')
      ).toBeInTheDocument();

      await user.click(screen.getByRole('combobox', { name: /Filter by activity type/i }));
      await user.click(await screen.findByRole('option', { name: 'WhatsApp' }));

      await waitFor(() => {
        expect(
          screen.getByText('Confirmed plant visit slot with Deccan Precision')
        ).toBeInTheDocument();
        expect(
          screen.queryByText('Architecture discovery call with Sahyadri FinTech')
        ).not.toBeInTheDocument();
      });

      await user.click(screen.getByRole('button', { name: /Log Activity/i }));
      const dialog = await screen.findByRole('dialog');

      await user.click(within(dialog).getByRole('combobox', { name: /Activity Type/i }));
      await user.click(await screen.findByRole('option', { name: 'WhatsApp' }));

      await user.type(within(dialog).getByLabelText(/Subject/i), 'Follow-up WhatsApp confirmation');
      await user.type(
        within(dialog).getByLabelText(/Summary/i),
        'Confirmed architecture workshop schedule with engineering lead.'
      );

      await user.click(within(dialog).getByRole('button', { name: /Save Activity/i }));

      expect(await screen.findByText('Follow-up WhatsApp confirmation')).toBeInTheDocument();
      expect(invalidateSpy).toHaveBeenCalled();
    });
  });
});
