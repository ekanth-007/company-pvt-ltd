import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ToastProvider } from '@/components/feedback/ToastProvider';
import { opportunityQueryKeys } from '@/features/crm/hooks/useOpportunityQueries';
import { OpportunitiesPipelinePage } from '@/features/crm/pages/OpportunitiesPipelinePage';
import { OpportunityDetailPage } from '@/features/crm/pages/OpportunityDetailPage';
import { http } from '@/services/api/http';
import { createTestQueryClient } from '@/tests/testUtils';

function renderPipelineApp(
  initialEntries = ['/admin/opportunities'],
  queryClient = createTestQueryClient()
) {
  return {
    queryClient,
    ...render(
      <MemoryRouter initialEntries={initialEntries}>
        <QueryClientProvider client={queryClient}>
          <ToastProvider>
            <Routes>
              <Route path="/admin/opportunities" element={<OpportunitiesPipelinePage />} />
              <Route path="/admin/opportunities/:id" element={<OpportunityDetailPage />} />
              <Route path="/admin/crm" element={<div>CRM Overview Page</div>} />
              <Route
                path="/admin/crm/organizations/:id"
                element={<div>Organization Detail Page</div>}
              />
              <Route path="/admin/crm/contacts/:id" element={<div>Contact Detail Page</div>} />
            </Routes>
          </ToastProvider>
        </QueryClientProvider>
      </MemoryRouter>
    ),
  };
}

describe('Phase 4 CRM Opportunities & Sales Pipeline', () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('shows API_CONTRACT_PENDING state without fake metrics when endpoint is unconfigured', async () => {
    vi.stubEnv('VITE_CRM_OPPORTUNITIES_ENDPOINT', '');

    renderPipelineApp(['/admin/opportunities']);

    expect(await screen.findByText('Opportunities API contract pending')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Try again/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /New Opportunity/i })).toBeDisabled();
    expect(screen.queryByText(/Enterprise Client Portal Modernization/i)).not.toBeInTheDocument();
  });

  it('shows API_CONTRACT_PENDING on opportunity detail route when unconfigured', async () => {
    vi.stubEnv('VITE_CRM_OPPORTUNITIES_ENDPOINT', '');

    renderPipelineApp(['/admin/opportunities/opp-101']);

    expect(await screen.findByText('Opportunity detail API contract pending')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /Back to Opportunities & Pipeline/i })
    ).toBeInTheDocument();
  });

  it('renders Kanban board and toggles to paginated List view from API endpoint', async () => {
    vi.stubEnv('VITE_CRM_OPPORTUNITIES_ENDPOINT', '/api/crm/opportunities');
    const user = userEvent.setup();

    const sampleOpportunities = [
      {
        id: 'opp-101',
        title: 'Enterprise Client Portal Modernization',
        organizationId: 'org-201',
        organizationName: 'Sahyadri Precision Systems',
        contactId: 'con-301',
        contactName: 'Rohan Deshmukh',
        stage: 'PROPOSAL',
        value: 1850000,
        currency: 'INR',
        ownerName: 'Ananya Kulkarni',
        expectedCloseDate: '2026-12-28',
      },
      {
        id: 'opp-103',
        title: 'Cloud Infrastructure Security Hardening',
        organizationName: 'Narmada FinServe Ltd.',
        stage: 'NEGOTIATION',
        value: 42000,
        currency: 'USD',
        ownerName: 'Ananya Kulkarni',
      },
      {
        id: 'opp-105',
        title: 'Support Knowledge Assistant Pilot',
        organizationName: 'Vindhya Retail Group',
        stage: 'NEW',
        value: null,
        currency: 'INR',
        ownerName: 'Vikram Nair',
      },
      {
        id: 'opp-107',
        title: 'Annual Application Maintenance Retainer',
        organizationName: 'Sahyadri Precision Systems',
        stage: 'WON',
        value: 720000,
        currency: 'INR',
        ownerName: 'Ananya Kulkarni',
      },
    ];

    vi.spyOn(http, 'get').mockImplementation(async (_url, { params = {} } = {}) => {
      const page = Number(params.page || 1);
      const pageSize = Number(params.pageSize || 10);
      return {
        data: {
          items: sampleOpportunities.slice(0, pageSize),
          total: 8,
          page,
          pageSize,
          totalPages: Math.max(1, Math.ceil(8 / pageSize)),
          capabilities: { canCreate: true, canMoveStage: true, canEdit: true },
        },
      };
    });

    renderPipelineApp(['/admin/opportunities']);

    expect(
      await screen.findByRole('region', { name: 'Sales pipeline Kanban board' })
    ).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Proposal stage column' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Won stage column' })).toBeInTheDocument();
    expect(screen.getByText('Enterprise Client Portal Modernization')).toBeInTheDocument();
    expect(screen.getByText(/18,50,000/)).toBeInTheDocument();
    expect(screen.getByText(/42,000/)).toBeInTheDocument();
    expect(screen.getByText('Pending quote')).toBeInTheDocument();

    // Switch to List View tab and test pagination
    await user.click(screen.getByRole('tab', { name: /List View/i }));

    expect(await screen.findByRole('table')).toBeInTheDocument();
    expect(screen.getByText(/Page/i).closest('p')).toHaveTextContent('Page 1 of 2');

    await user.click(screen.getByRole('button', { name: 'Next page' }));

    await waitFor(() => {
      expect(screen.getByText(/Page/i).closest('p')).toHaveTextContent('Page 2 of 2');
    });
  });

  it('filters opportunities by stage and search query with empty-state recovery', async () => {
    vi.stubEnv('VITE_CRM_OPPORTUNITIES_ENDPOINT', '/api/crm/opportunities');
    const user = userEvent.setup();

    const deals = [
      {
        id: 'opp-101',
        title: 'Enterprise Client Portal Modernization',
        organizationName: 'Sahyadri Precision Systems',
        stage: 'PROPOSAL',
        value: 1850000,
        currency: 'INR',
        ownerName: 'Ananya Kulkarni',
      },
      {
        id: 'opp-102',
        title: 'ERP & Logistics Data Integration',
        organizationName: 'Deccan Freight & Warehousing',
        stage: 'DISCOVERY',
        value: 950000,
        currency: 'INR',
        ownerName: 'Vikram Nair',
      },
    ];

    vi.spyOn(http, 'get').mockImplementation(async (_url, { params = {} } = {}) => {
      const stage = String(params.stage || 'ALL').toUpperCase();
      const needle = String(params.search || '')
        .trim()
        .toLowerCase();
      const filtered = deals.filter((item) => {
        if (stage !== 'ALL' && item.stage !== stage) return false;
        if (!needle) return true;
        return `${item.title} ${item.organizationName}`.toLowerCase().includes(needle);
      });
      return {
        data: {
          items: filtered,
          total: filtered.length,
          page: 1,
          pageSize: 50,
          totalPages: 1,
          capabilities: { canCreate: true, canMoveStage: true, canEdit: true },
        },
      };
    });

    renderPipelineApp(['/admin/opportunities']);

    await screen.findByText('Enterprise Client Portal Modernization');

    // Filter by PROPOSAL stage
    const stageSelect = screen.getByLabelText('Filter by stage');
    await user.selectOptions(stageSelect, 'PROPOSAL');

    await waitFor(() => {
      expect(screen.getByRole('region', { name: 'Proposal stage column' })).toBeInTheDocument();
      expect(
        screen.queryByRole('region', { name: 'Discovery stage column' })
      ).not.toBeInTheDocument();
    });
    expect(screen.getByText('Enterprise Client Portal Modernization')).toBeInTheDocument();

    // Search for an unmatched query -> empty state
    const searchInput = screen.getByLabelText('Search opportunities');
    await user.type(searchInput, 'no-such-deal-xyz');

    expect(await screen.findByText('No opportunities match your view')).toBeInTheDocument();

    // Clear filters -> restores items
    await user.click(screen.getAllByRole('button', { name: 'Clear filters' })[0]);

    await waitFor(() => {
      expect(screen.getByRole('region', { name: 'Discovery stage column' })).toBeInTheDocument();
    });
    expect(screen.getByText('ERP & Logistics Data Integration')).toBeInTheDocument();
  });

  it('validates and creates a new opportunity and moves stages with query invalidation', async () => {
    vi.stubEnv('VITE_CRM_OPPORTUNITIES_ENDPOINT', '/api/crm/opportunities');
    const user = userEvent.setup();
    const queryClient = createTestQueryClient();
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

    let deals = [
      {
        id: 'opp-101',
        title: 'Enterprise Client Portal Modernization',
        organizationName: 'Sahyadri Precision Systems',
        stage: 'PROPOSAL',
        value: 1850000,
        currency: 'INR',
        ownerName: 'Ananya Kulkarni',
      },
    ];

    vi.spyOn(http, 'get').mockImplementation(async () => ({
      data: {
        items: [...deals],
        total: deals.length,
        page: 1,
        pageSize: 50,
        totalPages: 1,
        capabilities: { canCreate: true, canMoveStage: true, canEdit: true },
      },
    }));

    vi.spyOn(http, 'patch').mockImplementation(async (url, body) => {
      if (url === '/api/crm/opportunities/opp-101') {
        deals = deals.map((d) => (d.id === 'opp-101' ? { ...d, stage: body.stage } : d));
        return { data: { item: deals[0] } };
      }
      throw new Error(`Unexpected PATCH ${url}`);
    });

    vi.spyOn(http, 'post').mockImplementation(async (_url, payload) => {
      const created = {
        id: 'opp-109',
        ...payload,
        value: Number(payload.value),
      };
      deals = [created, ...deals];
      return { data: { item: created } };
    });

    renderPipelineApp(['/admin/opportunities'], queryClient);

    await screen.findByText('Enterprise Client Portal Modernization');

    // Move stage on Kanban card via accessible select
    const cardStageSelect = screen.getByLabelText(
      'Change stage for Enterprise Client Portal Modernization'
    );
    await user.selectOptions(cardStageSelect, 'NEGOTIATION');

    await waitFor(() => {
      const negotiationCol = screen.getByRole('region', { name: 'Negotiation stage column' });
      expect(
        within(negotiationCol).getByText('Enterprise Client Portal Modernization')
      ).toBeInTheDocument();
    });

    expect(invalidateSpy).toHaveBeenCalledWith(
      expect.objectContaining({ queryKey: opportunityQueryKeys.lists() })
    );

    // Create Opportunity dialog validation + creation
    await user.click(screen.getByRole('button', { name: /New Opportunity/i }));
    const dialog = await screen.findByRole('dialog');

    await user.click(within(dialog).getByRole('button', { name: 'Create Opportunity' }));
    expect(
      await within(dialog).findByText(/Opportunity title must be at least 2 characters/i)
    ).toBeInTheDocument();

    await user.type(
      within(dialog).getByLabelText(/Opportunity title/i),
      'Data Warehouse Migration'
    );
    await user.type(within(dialog).getByLabelText(/Organization/i), 'Godavari Logistics');
    await user.type(within(dialog).getByLabelText(/Owner/i), 'Ananya Kulkarni');
    await user.type(within(dialog).getByLabelText(/Estimated value/i), '620000');

    await user.click(within(dialog).getByRole('button', { name: 'Create Opportunity' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(await screen.findByText('Data Warehouse Migration')).toBeInTheDocument();
  });

  it('renders OpportunityDetailPage and submits stage updates with list + detail invalidation', async () => {
    vi.stubEnv('VITE_CRM_OPPORTUNITIES_ENDPOINT', '/api/crm/opportunities');
    const user = userEvent.setup();
    const queryClient = createTestQueryClient();
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

    let opp = {
      id: 'opp-101',
      title: 'Enterprise Client Portal Modernization',
      organizationId: 'org-201',
      organizationName: 'Sahyadri Precision Systems',
      contactId: 'con-301',
      contactName: 'Rohan Deshmukh',
      stage: 'PROPOSAL',
      value: 1850000,
      currency: 'INR',
      ownerName: 'Ananya Kulkarni',
      expectedCloseDate: '2026-12-28',
      serviceInterest: 'Web Applications & Cloud Modernization',
      stageHistory: [
        {
          stage: 'PROPOSAL',
          note: 'Technical proposal shared.',
          changedAt: '2026-11-29T14:15:00Z',
          changedBy: 'Ananya Kulkarni',
        },
      ],
    };

    vi.spyOn(http, 'get').mockImplementation(async (url) => {
      if (url === '/api/crm/opportunities/opp-101') {
        return {
          data: {
            item: { ...opp },
            capabilities: { canCreate: true, canMoveStage: true, canEdit: true },
          },
        };
      }
      throw new Error(`Unexpected GET ${url}`);
    });

    vi.spyOn(http, 'patch').mockImplementation(async (url, body) => {
      if (url === '/api/crm/opportunities/opp-101') {
        opp = {
          ...opp,
          stage: body.stage,
          stageHistory: [
            {
              stage: body.stage,
              note: body.note,
              changedAt: '2026-12-05T10:00:00Z',
              changedBy: 'Ananya Kulkarni',
            },
            ...opp.stageHistory,
          ],
        };
        return { data: { item: { ...opp } } };
      }
      throw new Error(`Unexpected PATCH ${url}`);
    });

    renderPipelineApp(['/admin/opportunities/opp-101'], queryClient);

    expect(
      await screen.findByRole('heading', { name: 'Enterprise Client Portal Modernization' })
    ).toBeInTheDocument();
    expect(screen.getByText(/18,50,000/)).toBeInTheDocument();
    expect(screen.getByText(/Backend-returned \(INR\)/i)).toBeInTheDocument();
    expect(screen.getByText('Ananya Kulkarni')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Sahyadri Precision Systems' })).toHaveAttribute(
      'href',
      '/admin/crm/organizations/org-201'
    );
    expect(screen.getByRole('link', { name: 'Rohan Deshmukh' })).toHaveAttribute(
      'href',
      '/admin/crm/contacts/con-301'
    );

    await user.selectOptions(screen.getByLabelText(/Target stage/i), 'WON');
    await user.type(screen.getByLabelText(/Transition note/i), 'Signed SOW received');
    await user.click(screen.getByRole('button', { name: 'Save Stage Update' }));

    expect(await screen.findByText('Signed SOW received')).toBeInTheDocument();
    expect(invalidateSpy).toHaveBeenCalledWith(
      expect.objectContaining({ queryKey: opportunityQueryKeys.lists() })
    );
    expect(invalidateSpy).toHaveBeenCalledWith(
      expect.objectContaining({ queryKey: opportunityQueryKeys.detail('opp-101') })
    );
  });

  it('disables stage controls and displays backend summary when API capabilities.canMoveStage is false', async () => {
    vi.stubEnv('VITE_CRM_OPPORTUNITIES_ENDPOINT', '/api/crm/opportunities');

    vi.spyOn(http, 'get').mockResolvedValue({
      data: {
        items: [
          {
            id: 'srv-1',
            title: 'Core Banking API Gateway',
            organizationName: 'Western Co-op Bank',
            stage: 'QUALIFIED',
            value: 2500000,
            currency: 'INR',
            ownerName: 'Meera Joshi',
            expectedCloseDate: '2027-01-15',
          },
        ],
        total: 1,
        page: 1,
        pageSize: 50,
        totalPages: 1,
        capabilities: {
          canCreate: false,
          canMoveStage: false,
          canEdit: false,
        },
        summary: {
          serverTotals: [
            {
              label: 'Qualified Pipeline (Server)',
              currency: 'INR',
              amount: 2500000,
            },
          ],
        },
      },
    });
    const patchSpy = vi.spyOn(http, 'patch');

    renderPipelineApp(['/admin/opportunities']);

    expect(await screen.findByText('Core Banking API Gateway')).toBeInTheDocument();
    expect(screen.getByText('Stage transitions are read-only')).toBeInTheDocument();
    expect(screen.getByText('Qualified Pipeline (Server)')).toBeInTheDocument();
    expect(screen.getByText(/Backend-returned total \(INR\)/i)).toBeInTheDocument();

    expect(screen.getByRole('button', { name: /New Opportunity/i })).toBeDisabled();
    expect(screen.getByLabelText('Change stage for Core Banking API Gateway')).toBeDisabled();
    expect(patchSpy).not.toHaveBeenCalled();
  });
});
