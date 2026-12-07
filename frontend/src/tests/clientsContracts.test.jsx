import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ToastProvider } from '@/components/feedback/ToastProvider';
import { ClientDetailPage } from '@/features/clients/pages/ClientDetailPage';
import { ClientsDirectoryPage } from '@/features/clients/pages/ClientsDirectoryPage';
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

const CLIENTS_ENDPOINT = '/api/v1/clients';
const CONTRACTS_ENDPOINT = '/api/v1/contracts';

const SAMPLE_CLIENTS = [
  {
    id: 'cli-1',
    clientCode: 'CL-2026-001',
    name: 'Sahyadri FinTech Solutions Pvt. Ltd.',
    industry: 'Financial Services',
    status: 'ACTIVE',
    location: 'Pune, Maharashtra',
    accountOwner: 'Rohan Deshmukh',
    billingEmail: 'accounts@sahyadri-fintech.example.in',
    currency: 'INR',
    activeContractsCount: 2,
    totalContractValue: 4250000,
    billedTotal: 2750000,
    outstandingBalance: 450000,
    paymentStatus: 'PARTIALLY_PAID',
    linkedQuotations: [
      {
        id: 'qt-501',
        quotationNumber: 'QT-2026-0501',
        title: 'Core Banking API Gateway Phase 2',
        status: 'APPROVED',
        grandTotal: 1850000,
        currency: 'INR',
      },
    ],
    linkedProjects: [
      {
        id: 'prj-101',
        code: 'PRJ-101',
        name: 'Payments Gateway Modernization',
        status: 'ACTIVE',
        progressPercent: 72,
      },
    ],
  },
  {
    id: 'cli-2',
    clientCode: 'CL-2026-002',
    name: 'Deccan Precision Manufacturing',
    industry: 'Manufacturing',
    status: 'ONBOARDING',
    location: 'Nashik, Maharashtra',
    accountOwner: 'Sneha Joshi',
    currency: 'INR',
    activeContractsCount: 1,
    totalContractValue: 1800000,
    billedTotal: 600000,
    outstandingBalance: 0,
    paymentStatus: 'PAID',
  },
  {
    id: 'cli-3',
    clientCode: 'CL-2026-003',
    name: 'Kaveri Health Diagnostics',
    industry: 'Healthcare',
    status: 'ACTIVE',
    location: 'Bengaluru, Karnataka',
    accountOwner: 'Ananya Rao',
    currency: 'INR',
    activeContractsCount: 1,
    totalContractValue: 2100000,
    billedTotal: 1400000,
    outstandingBalance: 200000,
    paymentStatus: 'PARTIALLY_PAID',
  },
  {
    id: 'cli-4',
    clientCode: 'CL-2026-004',
    name: 'Narmada Logistics Network',
    industry: 'Logistics',
    status: 'ACTIVE',
    location: 'Ahmedabad, Gujarat',
    accountOwner: 'Vikram Mehta',
    currency: 'INR',
    activeContractsCount: 1,
    totalContractValue: 1500000,
    billedTotal: 1500000,
    outstandingBalance: 0,
    paymentStatus: 'PAID',
  },
];

const SAMPLE_CONTACTS = [
  {
    id: 'cc-1',
    clientId: 'cli-1',
    fullName: 'Vikramaditya Patwardhan',
    email: 'vikram@sahyadri-fintech.example.in',
    phone: '+91-9822011122',
    jobTitle: 'CTO',
    department: 'Engineering',
    isPrimary: true,
  },
  {
    id: 'cc-2',
    clientId: 'cli-1',
    fullName: 'Shruti Kulkarni',
    email: 'shruti@sahyadri-fintech.example.in',
    phone: '+91-9822033344',
    jobTitle: 'Finance Lead',
    department: 'Finance',
    isPrimary: false,
  },
];

const SAMPLE_CONTRACTS = [
  {
    id: 'ctr-101',
    clientId: 'cli-1',
    contractNumber: 'CTR-2026-101',
    title: 'Master Services Agreement — Digital Banking Platform',
    type: 'MSA',
    status: 'ACTIVE',
    effectiveDate: '2026-01-15',
    endDate: '2027-01-14',
    contractValue: 2800000,
    currency: 'INR',
    document: {
      fileName: 'Sahyadri_FinTech_MSA_2026_Executed.pdf',
      mimeType: 'application/pdf',
      fileSizeLabel: '1.84 MB',
      checksumSha256: 'e3b0c44298fc1c149afbf4c8996fb924',
      uploadedAt: '2026-01-15T10:30:00Z',
      previewUrl: 'https://files.example.invalid/sahyadri-msa.pdf',
      downloadUrl: 'https://files.example.invalid/sahyadri-msa-download.pdf',
      pageCount: 12,
    },
    capabilities: { canPreview: true, canDownload: true },
  },
  {
    id: 'ctr-102',
    clientId: 'cli-1',
    contractNumber: 'CTR-2026-102',
    title: 'Statement of Work — Core Banking Security Addendum',
    type: 'SOW',
    status: 'ACTIVE',
    effectiveDate: '2026-02-01',
    endDate: '2026-12-31',
    contractValue: 1450000,
    currency: 'INR',
    document: {
      fileName: 'Sahyadri_Security_SOW_Restricted.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 845120,
      uploadedAt: '2026-02-01T09:00:00Z',
    },
    capabilities: { canPreview: true, canDownload: false },
  },
];

function renderClientRoutes(initialEntries = ['/admin/clients']) {
  const queryClient = createTestQueryClient();
  const utils = render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <MemoryRouter initialEntries={initialEntries}>
          <Routes>
            <Route path="/admin/clients" element={<ClientsDirectoryPage />} />
            <Route path="/admin/clients/:id" element={<ClientDetailPage />} />
          </Routes>
        </MemoryRouter>
      </ToastProvider>
    </QueryClientProvider>
  );
  return { ...utils, queryClient };
}

describe('Phase 5 Client Management & Contracts', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  describe('API_CONTRACT_PENDING and server-returned balance integrity', () => {
    it('renders API_CONTRACT_PENDING with retry when client endpoint is unconfigured', async () => {
      vi.stubEnv('VITE_CLIENTS_ENDPOINT', '');
      vi.stubEnv('VITE_CONTRACTS_ENDPOINT', '');

      renderClientRoutes(['/admin/clients']);

      expect(await screen.findByText(/Clients API Contract Pending/i)).toBeInTheDocument();
      expect(
        screen.getByText(/API_CONTRACT_PENDING: Clients endpoint is not configured/i)
      ).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Try again/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /New Client/i })).toBeDisabled();
    });

    it('displays server-returned balances and shows API_CONTRACT_PENDING on Contracts tab when contracts endpoint is missing', async () => {
      vi.stubEnv('VITE_CLIENTS_ENDPOINT', CLIENTS_ENDPOINT);
      vi.stubEnv('VITE_CONTRACTS_ENDPOINT', '');

      const user = userEvent.setup();

      vi.spyOn(http, 'get').mockImplementation(async (url) => {
        if (url === `${CLIENTS_ENDPOINT}/cli-api-1`) {
          return {
            data: {
              item: {
                id: 'cli-api-1',
                clientCode: 'CL-API-901',
                name: 'Godavari Cloud Corp',
                industry: 'Cloud Infrastructure',
                status: 'ACTIVE',
                currency: 'INR',
                activeContractsCount: 3,
                totalContractValue: 5400000,
                billedTotal: 3100000,
                outstandingBalance: 975000,
                paymentStatus: 'OVERDUE',
                linkedQuotations: [],
                linkedProjects: [],
              },
              capabilities: {
                canUpdate: true,
                canAddContact: true,
              },
            },
          };
        }
        if (url === `${CLIENTS_ENDPOINT}/cli-api-1/contacts`) {
          return {
            data: {
              items: [],
              pagination: { page: 1, pageSize: 10, totalItems: 0, totalPages: 1 },
            },
          };
        }
        return { data: { items: [] } };
      });

      renderClientRoutes(['/admin/clients/cli-api-1']);

      expect(
        await screen.findByRole('heading', { name: 'Godavari Cloud Corp' })
      ).toBeInTheDocument();

      // Server-returned balances displayed cleanly without client calculation
      const summarySection = screen.getByRole('region', { name: /Client relationship summary/i });
      expect(within(summarySection).getByText('₹9,75,000.00')).toBeInTheDocument();
      expect(within(summarySection).getByText('₹31,00,000.00')).toBeInTheDocument();
      expect(within(summarySection).getByText('₹54,00,000.00')).toBeInTheDocument();
      expect(within(summarySection).getByText('Overdue')).toBeInTheDocument();

      await user.click(screen.getByRole('tab', { name: /Contracts & Documents/i }));

      expect(await screen.findByText(/Contracts API Contract Pending/i)).toBeInTheDocument();
      expect(
        screen.getByText(/API_CONTRACT_PENDING: Contracts endpoint is not configured/i)
      ).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Try again/i })).toBeInTheDocument();
    });
  });

  describe('HTTP client directory search, filtering, pagination, and creation', () => {
    beforeEach(() => {
      vi.stubEnv('VITE_CLIENTS_ENDPOINT', CLIENTS_ENDPOINT);
      vi.stubEnv('VITE_CONTRACTS_ENDPOINT', CONTRACTS_ENDPOINT);
    });

    it('supports search, status and industry filtering, and pagination with server-returned balances', async () => {
      const user = userEvent.setup();

      vi.spyOn(http, 'get').mockImplementation(async (_url, config = {}) => {
        const { search = '', status = 'ALL', industry = 'ALL', page = 1 } = config.params || {};
        const industries = ['Financial Services', 'Healthcare', 'Logistics', 'Manufacturing'];

        if (status === 'ONBOARDING') {
          return {
            data: {
              items: [SAMPLE_CLIENTS[1]],
              pagination: { page: 1, pageSize: 5, totalItems: 1, totalPages: 1 },
              filters: { industries },
              capabilities: { canCreate: true, canUpdate: true, canAddContact: true },
            },
          };
        }
        if (industry === 'Healthcare') {
          return {
            data: {
              items: [SAMPLE_CLIENTS[2]],
              pagination: { page: 1, pageSize: 5, totalItems: 1, totalPages: 1 },
              filters: { industries },
              capabilities: { canCreate: true, canUpdate: true, canAddContact: true },
            },
          };
        }
        if (search && search.toLowerCase().includes('narmada')) {
          return {
            data: {
              items: [SAMPLE_CLIENTS[3]],
              pagination: { page: 1, pageSize: 5, totalItems: 1, totalPages: 1 },
              filters: { industries },
              capabilities: { canCreate: true, canUpdate: true, canAddContact: true },
            },
          };
        }
        if (page === 2) {
          return {
            data: {
              items: [
                {
                  id: 'cli-6',
                  clientCode: 'CL-2026-006',
                  name: 'Konkan Marine Engineering',
                  industry: 'Logistics',
                  status: 'ACTIVE',
                  currency: 'INR',
                  activeContractsCount: 1,
                  totalContractValue: 1200000,
                  outstandingBalance: 100000,
                  paymentStatus: 'PARTIALLY_PAID',
                },
              ],
              pagination: { page: 2, pageSize: 5, totalItems: 6, totalPages: 2 },
              filters: { industries },
              capabilities: { canCreate: true, canUpdate: true, canAddContact: true },
            },
          };
        }
        return {
          data: {
            items: [SAMPLE_CLIENTS[0], SAMPLE_CLIENTS[1]],
            pagination: { page: 1, pageSize: 5, totalItems: 6, totalPages: 2 },
            filters: { industries },
            capabilities: { canCreate: true, canUpdate: true, canAddContact: true },
          },
        };
      });

      renderClientRoutes(['/admin/clients']);

      expect(await screen.findByText('Sahyadri FinTech Solutions Pvt. Ltd.')).toBeInTheDocument();
      expect(screen.getByText('₹4,50,000.00')).toBeInTheDocument();
      expect(screen.getByText(/Page/i)).toHaveTextContent('Page 1 of 2');

      await user.click(screen.getByRole('button', { name: /Next page/i }));
      expect(await screen.findByText('Konkan Marine Engineering')).toBeInTheDocument();
      expect(screen.getByText(/Page/i)).toHaveTextContent('Page 2 of 2');

      await user.click(screen.getByRole('button', { name: /Previous page/i }));
      expect(await screen.findByText('Sahyadri FinTech Solutions Pvt. Ltd.')).toBeInTheDocument();

      await user.click(screen.getByRole('combobox', { name: /Filter by status/i }));
      await user.click(await screen.findByRole('option', { name: 'Onboarding' }));

      await waitFor(() => {
        expect(screen.getByText('Deccan Precision Manufacturing')).toBeInTheDocument();
        expect(screen.queryByText('Sahyadri FinTech Solutions Pvt. Ltd.')).not.toBeInTheDocument();
      });

      await user.click(screen.getByRole('combobox', { name: /Filter by status/i }));
      await user.click(await screen.findByRole('option', { name: 'All statuses' }));

      await user.click(screen.getByRole('combobox', { name: /Filter by industry/i }));
      await user.click(await screen.findByRole('option', { name: 'Healthcare' }));

      await waitFor(() => {
        expect(screen.getByText('Kaveri Health Diagnostics')).toBeInTheDocument();
        expect(screen.queryByText('Deccan Precision Manufacturing')).not.toBeInTheDocument();
      });

      await user.click(screen.getByRole('combobox', { name: /Filter by industry/i }));
      await user.click(await screen.findByRole('option', { name: 'All industries' }));

      const searchInput = screen.getByLabelText(/Search Clients/i);
      await user.type(searchInput, 'Narmada');

      await waitFor(() => {
        expect(screen.getByText('Narmada Logistics Network')).toBeInTheDocument();
        expect(screen.queryByText('Kaveri Health Diagnostics')).not.toBeInTheDocument();
      });
    });

    it('creates a new client with Zod validation and invalidates directory queries', async () => {
      const user = userEvent.setup();
      let clientsList = [SAMPLE_CLIENTS[0]];

      vi.spyOn(http, 'get').mockImplementation(async () => ({
        data: {
          items: clientsList,
          pagination: { page: 1, pageSize: 5, totalItems: clientsList.length, totalPages: 1 },
          filters: { industries: ['Financial Services', 'Robotics & Automation'] },
          capabilities: { canCreate: true, canUpdate: true, canAddContact: true },
        },
      }));

      const postSpy = vi.spyOn(http, 'post').mockImplementation(async (_url, payload) => {
        const created = {
          id: 'cli-951',
          clientCode: 'CL-2026-951',
          name: payload.name,
          industry: payload.industry,
          status: payload.status || 'ACTIVE',
          location: payload.location || '',
          accountOwner: payload.accountOwner || '',
          currency: 'INR',
          activeContractsCount: 0,
          totalContractValue: 0,
          billedTotal: 0,
          outstandingBalance: 0,
          paymentStatus: 'NO_BALANCE',
        };
        clientsList = [created, ...clientsList];
        return { data: { item: created } };
      });

      const { queryClient } = renderClientRoutes(['/admin/clients']);
      const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

      expect(await screen.findByText('Sahyadri FinTech Solutions Pvt. Ltd.')).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /New Client/i }));
      const dialog = await screen.findByRole('dialog');

      await user.click(within(dialog).getByRole('button', { name: /Create Client/i }));
      expect(
        await within(dialog).findByText(/Client name must be at least 2 characters/i)
      ).toBeInTheDocument();

      await user.type(
        within(dialog).getByLabelText(/Client Name/i),
        'Panchavati Robotics Pvt. Ltd.'
      );
      await user.type(within(dialog).getByLabelText(/Industry/i), 'Robotics & Automation');
      await user.type(within(dialog).getByLabelText(/Location/i), 'Pune, Maharashtra');
      await user.type(within(dialog).getByLabelText(/Account Manager/i), 'Meera Kulkarni');

      await user.click(within(dialog).getByRole('button', { name: /Create Client/i }));

      expect(await screen.findByText('Panchavati Robotics Pvt. Ltd.')).toBeInTheDocument();
      expect(postSpy).toHaveBeenCalledWith(
        CLIENTS_ENDPOINT,
        expect.objectContaining({ name: 'Panchavati Robotics Pvt. Ltd.' })
      );
      expect(invalidateSpy).toHaveBeenCalled();
    });
  });

  describe('Client detail tabs, add contact invalidation, and ContractMetadataViewer', () => {
    beforeEach(() => {
      vi.stubEnv('VITE_CLIENTS_ENDPOINT', CLIENTS_ENDPOINT);
      vi.stubEnv('VITE_CONTRACTS_ENDPOINT', CONTRACTS_ENDPOINT);
    });

    it('renders relationship summary, tabs, adds a contact with query invalidation, and views contracts', async () => {
      const user = userEvent.setup();
      let contactsList = [...SAMPLE_CONTACTS];

      vi.spyOn(http, 'get').mockImplementation(async (url) => {
        if (url === `${CLIENTS_ENDPOINT}/cli-1`) {
          return {
            data: {
              item: SAMPLE_CLIENTS[0],
              contacts: contactsList,
              contracts: SAMPLE_CONTRACTS,
              capabilities: { canUpdate: true, canAddContact: true },
            },
          };
        }
        if (url === `${CLIENTS_ENDPOINT}/cli-1/contacts`) {
          return {
            data: {
              items: contactsList,
              pagination: { page: 1, pageSize: 10, totalItems: contactsList.length, totalPages: 1 },
            },
          };
        }
        if (url === CONTRACTS_ENDPOINT) {
          return {
            data: {
              items: SAMPLE_CONTRACTS,
              pagination: { page: 1, pageSize: 10, totalItems: SAMPLE_CONTRACTS.length, totalPages: 1 },
            },
          };
        }
        if (url === `${CONTRACTS_ENDPOINT}/ctr-101`) {
          return {
            data: {
              item: SAMPLE_CONTRACTS[0],
              capabilities: SAMPLE_CONTRACTS[0].capabilities,
            },
          };
        }
        if (url === `${CONTRACTS_ENDPOINT}/ctr-102`) {
          return {
            data: {
              item: SAMPLE_CONTRACTS[1],
              capabilities: SAMPLE_CONTRACTS[1].capabilities,
            },
          };
        }
        return { data: { items: [] } };
      });

      vi.spyOn(http, 'post').mockImplementation(async (url, payload) => {
        if (url === `${CLIENTS_ENDPOINT}/cli-1/contacts`) {
          const created = {
            id: 'cc-951',
            clientId: 'cli-1',
            fullName: payload.fullName,
            email: payload.email,
            jobTitle: payload.jobTitle || '',
            isPrimary: Boolean(payload.isPrimary),
          };
          contactsList = [created, ...contactsList];
          return { data: { item: created } };
        }
        return { data: {} };
      });

      const { queryClient } = renderClientRoutes(['/admin/clients/cli-1']);
      const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

      expect(
        await screen.findByRole('heading', { name: 'Sahyadri FinTech Solutions Pvt. Ltd.' })
      ).toBeInTheDocument();

      const summarySection = screen.getByRole('region', { name: /Client relationship summary/i });
      expect(within(summarySection).getByText('₹4,50,000.00')).toBeInTheDocument();
      expect(within(summarySection).getByText('₹27,50,000.00')).toBeInTheDocument();
      expect(within(summarySection).getByText('₹42,50,000.00')).toBeInTheDocument();
      expect(within(summarySection).getByText('Partially Paid')).toBeInTheDocument();

      // Contacts tab active by default
      expect(await screen.findByText('Vikramaditya Patwardhan')).toBeInTheDocument();
      expect(screen.getByText('Shruti Kulkarni')).toBeInTheDocument();

      // Add Contact + Zod validation + query invalidation
      await user.click(screen.getByRole('button', { name: /Add Contact/i }));
      const contactDialog = await screen.findByRole('dialog');

      await user.click(within(contactDialog).getByRole('button', { name: /Save Contact/i }));
      expect(
        await within(contactDialog).findByText(/Full name must be at least 2 characters/i)
      ).toBeInTheDocument();

      await user.type(within(contactDialog).getByLabelText(/Full Name/i), 'Anjali Deshpande');
      await user.type(
        within(contactDialog).getByLabelText(/Work Email/i),
        'anjali@sahyadri-fintech.example.in'
      );
      await user.type(within(contactDialog).getByLabelText(/Role \/ Job Title/i), 'VP Product');
      await user.click(within(contactDialog).getByLabelText(/Primary Contact/i));

      await user.click(within(contactDialog).getByRole('button', { name: /Save Contact/i }));

      expect(await screen.findByText('Anjali Deshpande')).toBeInTheDocument();
      expect(invalidateSpy).toHaveBeenCalled();

      // Contracts & Documents tab + ContractMetadataViewer
      await user.click(screen.getByRole('tab', { name: /Contracts & Documents/i }));

      expect(await screen.findByText('Sahyadri_FinTech_MSA_2026_Executed.pdf')).toBeInTheDocument();
      expect(screen.getByText('application/pdf')).toBeInTheDocument();
      expect(screen.getAllByText('1.84 MB').length).toBeGreaterThanOrEqual(1);

      const previewButton = screen.getByRole('button', { name: /Preview Document/i });
      const downloadButton = screen.getByRole('button', { name: /Download Document/i });
      expect(previewButton).toBeEnabled();
      expect(downloadButton).toBeEnabled();

      // Open accessible Document Viewer Dialog
      await user.click(previewButton);
      const viewerDialog = await screen.findByRole('dialog');
      expect(
        within(viewerDialog).getByRole('heading', {
          name: 'Sahyadri_FinTech_MSA_2026_Executed.pdf',
        })
      ).toBeInTheDocument();
      expect(
        within(viewerDialog).getByTitle('Preview of Sahyadri_FinTech_MSA_2026_Executed.pdf')
      ).toBeInTheDocument();
      await user.click(within(viewerDialog).getByRole('button', { name: /Close Viewer/i }));

      // Switch to restricted contract ctr-102 (canDownload: false)
      await user.click(
        screen.getByRole('button', {
          name: /Statement of Work — Core Banking Security Addendum/i,
        })
      );

      expect(await screen.findByText('Sahyadri_Security_SOW_Restricted.pdf')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Download Document/i })).toBeDisabled();
      expect(
        screen.getByText(/Download is disabled by backend authorization policy/i)
      ).toBeInTheDocument();

      // Linked Quotations & Projects tab
      await user.click(screen.getByRole('tab', { name: /Linked Quotations & Projects/i }));

      expect(await screen.findByText('Core Banking API Gateway Phase 2')).toBeInTheDocument();
      expect(screen.getByText('₹18,50,000.00')).toBeInTheDocument();
      expect(screen.getByText('Payments Gateway Modernization')).toBeInTheDocument();
    });
  });
});
