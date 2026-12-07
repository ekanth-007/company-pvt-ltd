import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, vi } from 'vitest';
import { AdminDashboardPage } from '@/features/dashboard/pages/AdminDashboardPage';
import * as adminDashboardService from '@/features/dashboard/services/adminDashboardService';
import { ROLES } from '@/lib/constants/roles';
import { http } from '@/services/api/http';

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
}

function createDeferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function renderAdminDashboard(props = {}, queryClient = makeQueryClient()) {
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <AdminDashboardPage {...props} />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('Phase 4 AdminDashboardPage', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('renders loading skeletons while session or dashboard metrics are loading', async () => {
    const { rerender } = render(
      <QueryClientProvider client={makeQueryClient()}>
        <MemoryRouter>
          <AdminDashboardPage isLoading />
        </MemoryRouter>
      </QueryClientProvider>
    );

    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
    expect(screen.getByTestId('admin-dashboard-loading')).toBeInTheDocument();

    vi.stubEnv('VITE_ADMIN_DASHBOARD_ENDPOINT', '/admin/dashboard/metrics');
    const deferred = createDeferred();
    vi.spyOn(http, 'get').mockReturnValue(deferred.promise);

    rerender(
      <QueryClientProvider client={makeQueryClient()}>
        <MemoryRouter>
          <AdminDashboardPage user={{ name: 'Ananya', role: ROLES.ADMIN }} isLoading={false} />
        </MemoryRouter>
      </QueryClientProvider>
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Admin Dashboard' })).toBeInTheDocument();
    expect(screen.getByTestId('admin-dashboard-loading')).toBeInTheDocument();

    deferred.resolve({
      data: {
        dateRange: '30d',
        kpis: { enquiries: { value: 12 } },
        trends: [],
        recentActivity: [],
      },
    });

    await waitFor(() => {
      expect(screen.queryByTestId('admin-dashboard-loading')).not.toBeInTheDocument();
    });
    expect(screen.getByText('12')).toBeInTheDocument();
  });

  it('shows API_CONTRACT_PENDING state with Retry and zero fake metrics when unconfigured', async () => {
    vi.stubEnv('VITE_ADMIN_DASHBOARD_ENDPOINT', '');

    const user = userEvent.setup();
    const fetchSpy = vi.spyOn(adminDashboardService, 'fetchAdminDashboardMetrics');

    const { container } = renderAdminDashboard({
      user: { name: 'Ananya', role: ROLES.ADMIN },
    });

    expect(screen.getByText('API Contract Pending')).toBeInTheDocument();
    expect(await screen.findByText('Dashboard metrics endpoint not connected')).toBeInTheDocument();

    const retryButton = screen.getByRole('button', { name: 'Retry' });
    expect(retryButton).toBeInTheDocument();

    const text = container.textContent || '';
    expect(text).not.toMatch(/\$\d+/);
    expect(text).not.toMatch(/\d+%/);

    await user.click(retryButton);
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledTimes(2);
    });
  });

  it('renders recoverable error state and retries when API request fails', async () => {
    vi.stubEnv('VITE_ADMIN_DASHBOARD_ENDPOINT', '/admin/dashboard/metrics');

    const user = userEvent.setup();
    const getSpy = vi
      .spyOn(http, 'get')
      .mockRejectedValueOnce(new Error('Reporting service temporarily unavailable.'))
      .mockResolvedValueOnce({
        data: {
          dateRange: '30d',
          kpis: {
            enquiries: { label: 'Enquiries', value: 19 },
            pipelineValue: { label: 'Pipeline Value', displayValue: '$95,000' },
          },
          trends: [{ period: 'Week 1', enquiries: 19, leads: 7 }],
          recentActivity: [],
        },
      });

    renderAdminDashboard({ user: { name: 'Ananya', role: ROLES.ADMIN } });

    expect(await screen.findByText('Unable to load dashboard metrics')).toBeInTheDocument();
    expect(screen.getByText('Reporting service temporarily unavailable.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Retry' }));

    await waitFor(() => {
      expect(getSpy).toHaveBeenCalledTimes(2);
    });
    expect(await screen.findByText('$95,000')).toBeInTheDocument();
    expect(screen.getByText('19')).toBeInTheDocument();
  });

  it('renders KPIs, trend chart, activity feed, and date filter refetch from API endpoint', async () => {
    vi.stubEnv('VITE_ADMIN_DASHBOARD_ENDPOINT', '/admin/dashboard/metrics');

    const user = userEvent.setup();
    const fetchSpy = vi.spyOn(adminDashboardService, 'fetchAdminDashboardMetrics');
    const getSpy = vi.spyOn(http, 'get').mockImplementation(async (_url, config) => {
      const range = config?.params?.dateRange;
      if (range === '7d') {
        return {
          data: {
            dateRange: '7d',
            generatedAt: '2026-03-01T09:00:00Z',
            kpis: {
              enquiries: { label: 'Enquiries', value: 14, displayValue: '14' },
              leads: { label: 'Qualified Leads', value: 8, displayValue: '8' },
              pipelineValue: { label: 'Pipeline Value', displayValue: '$42,000', currency: 'USD' },
              activeProjects: { label: 'Active Projects', value: 6, displayValue: '6' },
              supportWorkload: { label: 'Support Workload', value: 5, displayValue: '5 open' },
            },
            trends: [
              { period: 'Day 1', enquiries: 2, leads: 1, opportunities: 1 },
              { period: 'Day 2', enquiries: 3, leads: 1, opportunities: 0 },
            ],
            recentActivity: [
              {
                id: 'act-7d-1',
                type: 'enquiry',
                title: 'Cloud migration discovery enquiry received (Northstar Logistics)',
                actor: 'Website Enquiry Form',
                status: 'NEW',
                timestamp: '2026-03-01T08:30:00Z',
                to: '/admin/enquiries',
              },
            ],
          },
        };
      }

      return {
        data: {
          dateRange: '30d',
          generatedAt: '2026-03-01T09:00:00Z',
          kpis: {
            enquiries: { label: 'Enquiries', value: 48, displayValue: '48' },
            leads: { label: 'Qualified Leads', value: 23, displayValue: '23' },
            pipelineValue: { label: 'Pipeline Value', displayValue: '$148,500', currency: 'USD' },
            activeProjects: { label: 'Active Projects', value: 9, displayValue: '9' },
            supportWorkload: { label: 'Support Workload', value: 14, displayValue: '14 open' },
          },
          trends: [
            { period: 'Week 1', enquiries: 10, leads: 5, opportunities: 3 },
            { period: 'Week 2', enquiries: 12, leads: 6, opportunities: 4 },
            { period: 'Week 3', enquiries: 11, leads: 5, opportunities: 3 },
            { period: 'Week 4', enquiries: 15, leads: 7, opportunities: 4 },
          ],
          recentActivity: [
            {
              id: 'act-30d-1',
              type: 'enquiry',
              title: 'Enterprise portal modernization enquiry logged (Meridian Health)',
              actor: 'Inbound Triage',
              status: 'ASSIGNED',
              timestamp: '2026-03-01T08:10:00Z',
              to: '/admin/enquiries',
            },
          ],
        },
      };
    });

    renderAdminDashboard({ user: { name: 'Ananya', role: ROLES.SUPER_ADMIN } });

    expect(await screen.findByTestId('admin-kpi-grid')).toBeInTheDocument();
    expect(screen.getByText('48')).toBeInTheDocument();
    expect(screen.getByText('23')).toBeInTheDocument();
    expect(screen.getByText('$148,500')).toBeInTheDocument();
    expect(screen.getByText('9')).toBeInTheDocument();
    expect(screen.getByText('14 open')).toBeInTheDocument();

    // ChartContainer + accessible summary
    expect(screen.getByText('Operational Activity Trend')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /Trend chart for Last 30 days/i })).toBeInTheDocument();
    expect(screen.getByTestId('trend-accessible-summary')).toHaveTextContent('Week 4');

    // Recent activity feed
    expect(screen.getByRole('list', { name: 'Recent activity feed' })).toBeInTheDocument();
    expect(
      screen.getByText('Enterprise portal modernization enquiry logged (Meridian Health)')
    ).toBeInTheDocument();

    // Switch date range filter to 7d and verify refetch + updated metrics
    const sevenDaysBtn = screen.getByRole('button', { name: 'Last 7 days' });
    await user.click(sevenDaysBtn);

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith({ dateRange: '7d' });
      expect(getSpy).toHaveBeenCalledWith('/admin/dashboard/metrics', {
        params: { dateRange: '7d' },
      });
    });
    expect(await screen.findByText('$42,000')).toBeInTheDocument();
    expect(
      screen.getByText('Cloud migration discovery enquiry received (Northstar Logistics)')
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Last 7 days' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
  });

  it('renders only API-returned KPI capabilities and hides pending banners on live endpoint success', async () => {
    vi.stubEnv('VITE_ADMIN_DASHBOARD_ENDPOINT', '/reporting/admin-dashboard');

    const getSpy = vi.spyOn(http, 'get').mockResolvedValue({
      data: {
        dateRange: '90d',
        kpis: {
          enquiries: { label: 'Enquiries', value: 64 },
          activeProjects: { label: 'Active Projects', value: 7 },
        },
        trends: [
          { period: 'Jan', enquiries: 30 },
          { period: 'Feb', enquiries: 34 },
        ],
        recentActivity: [
          {
            id: 'live-1',
            type: 'project',
            title: 'Production rollout checklist approved',
            actor: 'PM',
            status: 'ACTIVE',
            timestamp: '2026-02-20T10:00:00Z',
          },
        ],
      },
    });

    renderAdminDashboard();

    expect(await screen.findByText('64')).toBeInTheDocument();
    expect(screen.getByText('7')).toBeInTheDocument();
    expect(getSpy).toHaveBeenCalledWith('/reporting/admin-dashboard', {
      params: { dateRange: '30d' },
    });

    expect(screen.queryByText('API Contract Pending')).not.toBeInTheDocument();
    expect(screen.queryByText('Pipeline Value')).not.toBeInTheDocument();
    expect(screen.queryByText('Support Workload')).not.toBeInTheDocument();
    expect(screen.getByText('Production rollout checklist approved')).toBeInTheDocument();
  });

  it('renders empty state when API returns no KPIs, trends, or activity', async () => {
    vi.stubEnv('VITE_ADMIN_DASHBOARD_ENDPOINT', '/reporting/admin-dashboard');

    vi.spyOn(http, 'get').mockResolvedValue({
      data: {
        dateRange: '30d',
        kpis: {},
        trends: [],
        recentActivity: [],
      },
    });

    renderAdminDashboard({ user: { name: 'Ananya', role: ROLES.ADMIN } });

    expect(await screen.findByText('No dashboard metrics available')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Refresh' })).toBeInTheDocument();
  });
});
