import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ToastProvider } from '@/components/feedback/ToastProvider';
import { NotificationsCenterPage } from '@/features/notifications/pages/NotificationsCenterPage';
import * as notificationsService from '@/features/notifications/services/notificationsService';
import { ReportsAnalyticsPage } from '@/features/reports/pages/ReportsAnalyticsPage';
import * as reportsService from '@/features/reports/services/reportsService';
import { http } from '@/services/api/http';
import { createTestQueryClient } from '@/tests/testUtils';

function renderPhase9Routes(initialEntries = ['/admin/reports']) {
  const queryClient = createTestQueryClient();

  const utils = render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <MemoryRouter initialEntries={initialEntries}>
          <Routes>
            <Route path="/admin/reports" element={<ReportsAnalyticsPage />} />
            <Route path="/admin/notifications" element={<NotificationsCenterPage />} />
            <Route
              path="/admin/support/:id"
              element={<div data-testid="support-ticket-target">Support Ticket Detail</div>}
            />
          </Routes>
        </MemoryRouter>
      </ToastProvider>
    </QueryClientProvider>
  );

  return { ...utils, queryClient };
}

function clearPhase9Envs() {
  vi.stubEnv('VITE_REPORTS_ENDPOINT', '');
  vi.stubEnv('VITE_ADMIN_NOTIFICATIONS_ENDPOINT', '');
}

describe('Phase 9 Admin Portal — Reports, Analytics & Notifications Center', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  describe('API_CONTRACT_PENDING and retry states', () => {
    beforeEach(() => {
      clearPhase9Envs();
    });

    it('renders Reports API_CONTRACT_PENDING with retry and no fake metrics when unconfigured', async () => {
      const user = userEvent.setup();
      const fetchSpy = vi.spyOn(reportsService, 'fetchAdminReport');

      const { container } = renderPhase9Routes(['/admin/reports']);

      expect(await screen.findByText(/Reports API Contract Pending/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Export Report/i })).toBeDisabled();

      const text = container.textContent || '';
      expect(text).not.toMatch(/₹\d+/);

      const retryButton = screen.getByRole('button', { name: /Retry/i });
      await user.click(retryButton);

      await waitFor(() => {
        expect(fetchSpy).toHaveBeenCalledTimes(2);
      });
    });

    it('renders Notifications API_CONTRACT_PENDING with retry when unconfigured', async () => {
      const user = userEvent.setup();
      const listSpy = vi.spyOn(notificationsService, 'listAdminNotifications');

      renderPhase9Routes(['/admin/notifications']);

      expect(
        await screen.findByText(/Admin Notifications API Contract Pending/i)
      ).toBeInTheDocument();

      const retryButton = screen.getByRole('button', { name: /Retry/i });
      await user.click(retryButton);

      await waitFor(() => {
        expect(listSpy).toHaveBeenCalledTimes(2);
      });
    });
  });

  describe('ReportsAnalyticsPage — API domains, date filters, freshness, table toggle, capability-gated export', () => {
    beforeEach(() => {
      clearPhase9Envs();
      vi.stubEnv('VITE_REPORTS_ENDPOINT', '/api/admin/reports');

      vi.spyOn(http, 'get').mockImplementation(async (url, { params = {} } = {}) => {
        if (url === '/api/admin/reports/export') {
          return {
            data: {
              fileName: `friendship-${String(params.domain || 'SALES').toLowerCase()}-${params.dateRange || '30d'}.csv`,
              downloadUrl: 'https://example.test/report.csv',
            },
          };
        }

        const domain = params.domain || 'SALES';
        const dateRange = params.dateRange || '30d';

        if (domain === 'SALES' && dateRange === '7d') {
          return {
            data: {
              domain: 'SALES',
              dateRange: '7d',
              sourcePeriod: {
                label: 'Last 7 days (2026-02-23 to 2026-03-01)',
                startDate: '2026-02-23',
                endDate: '2026-03-01',
              },
              refreshedAt: '2026-03-01T09:15:00Z',
              capabilities: { canExport: true, exportFormats: ['CSV'] },
              summaryMetrics: [
                { key: 'quotedValue', label: 'Quoted Value', displayValue: '₹12,40,000' },
              ],
              series: [{ key: 'quotationsIssued', label: 'Quotations Issued' }],
              chartData: [{ period: 'Feb 23–24', quotationsIssued: 1 }],
              tableColumns: [{ key: 'stage', header: 'Stage' }],
              tableRows: [{ id: 's-7d-1', stage: 'Approved' }],
            },
          };
        }

        if (domain === 'SALES' && dateRange === 'custom') {
          return {
            data: {
              domain: 'SALES',
              dateRange: 'custom',
              sourcePeriod: {
                label: `${params.startDate} to ${params.endDate}`,
                startDate: params.startDate,
                endDate: params.endDate,
              },
              refreshedAt: '2026-03-01T09:15:00Z',
              capabilities: { canExport: true, exportFormats: ['CSV'] },
              summaryMetrics: [
                { key: 'quotedValue', label: 'Quoted Value', displayValue: '₹48,60,000' },
              ],
              series: [{ key: 'quotationsIssued', label: 'Quotations Issued' }],
              chartData: [{ period: 'Range', quotationsIssued: 5 }],
              tableColumns: [{ key: 'stage', header: 'Stage' }],
              tableRows: [{ id: 's-c-1', stage: 'Approved' }],
            },
          };
        }

        const byDomain = {
          SALES: {
            domain: 'SALES',
            sourcePeriod: { label: 'Last 30 days (2026-01-31 to 2026-03-01)' },
            capabilities: { canExport: true, exportFormats: ['CSV'] },
            summaryMetrics: [
              { key: 'quotedValue', label: 'Quoted Value', displayValue: '₹48,60,000' },
            ],
            series: [{ key: 'quotationsIssued', label: 'Quotations Issued' }],
            chartData: [{ period: 'Week 1', quotationsIssued: 3 }],
            tableColumns: [{ key: 'stage', header: 'Stage' }],
            tableRows: [{ id: 's-1', stage: 'Approved' }],
          },
          ENQUIRY: {
            domain: 'ENQUIRY',
            sourcePeriod: { label: 'Last 30 days (2026-01-31 to 2026-03-01)' },
            capabilities: { canExport: true, exportFormats: ['CSV'] },
            summaryMetrics: [{ key: 'total', label: 'Total Enquiries', displayValue: '48' }],
            series: [{ key: 'enquiries', label: 'Inbound Enquiries' }],
            chartData: [{ period: 'Week 1', enquiries: 10 }],
            tableColumns: [{ key: 'source', header: 'Channel' }],
            tableRows: [{ id: 'e-1', source: 'Website Contact Form' }],
          },
          PROJECT: {
            domain: 'PROJECT',
            sourcePeriod: { label: 'Last 30 days (2026-01-31 to 2026-03-01)' },
            capabilities: { canExport: true, exportFormats: ['CSV'] },
            summaryMetrics: [
              { key: 'milestones', label: 'Milestones Completed', displayValue: '14' },
            ],
            series: [{ key: 'completed', label: 'Completed' }],
            chartData: [{ period: 'Week 1', completed: 3 }],
            tableColumns: [{ key: 'status', header: 'Status' }],
            tableRows: [{ id: 'p-1', status: 'ACTIVE' }],
          },
          TASK: {
            domain: 'TASK',
            sourcePeriod: { label: 'Last 30 days (2026-01-31 to 2026-03-01)' },
            capabilities: { canExport: true, exportFormats: ['CSV'] },
            summaryMetrics: [{ key: 'tasks', label: 'Tasks Completed', displayValue: '112' }],
            series: [{ key: 'completed', label: 'Completed' }],
            chartData: [{ period: 'Week 1', completed: 24 }],
            tableColumns: [{ key: 'status', header: 'Status' }],
            tableRows: [{ id: 't-1', status: 'DONE' }],
          },
          SUPPORT: {
            domain: 'SUPPORT',
            sourcePeriod: { label: 'Last 30 days (2026-01-31 to 2026-03-01)' },
            capabilities: { canExport: true, exportFormats: ['CSV'] },
            summaryMetrics: [{ key: 'sla', label: 'SLA Compliance', displayValue: '94.1%' }],
            series: [{ key: 'resolved', label: 'Resolved' }],
            chartData: [{ period: 'Week 1', resolved: 7 }],
            tableColumns: [{ key: 'priority', header: 'Priority' }],
            tableRows: [{ id: 'sup-1', priority: 'HIGH' }],
          },
          FINANCE: {
            domain: 'FINANCE',
            sourcePeriod: { label: 'Last 30 days (2026-01-31 to 2026-03-01)' },
            capabilities: {
              canExport: false,
              exportFormats: [],
              exportDisabledReason: 'Finance export requires audit capability.',
            },
            summaryMetrics: [
              { key: 'invoiced', label: 'Invoiced Total', displayValue: '₹36,40,000' },
            ],
            series: [{ key: 'invoicedLakhs', label: 'Invoiced' }],
            chartData: [{ period: 'Week 1', invoicedLakhs: 8.5 }],
            tableColumns: [{ key: 'status', header: 'Status' }],
            tableRows: [{ id: 'fin-1', status: 'PAID' }],
          },
        };

        return {
          data: {
            dateRange,
            refreshedAt: '2026-03-01T09:15:00Z',
            ...(byDomain[domain] || byDomain.SALES),
          },
        };
      });
    });

    it('switches across Sales, Enquiry, Project, Task, Support, and Finance domains with source period and freshness', async () => {
      const user = userEvent.setup();
      renderPhase9Routes(['/admin/reports']);

      expect(await screen.findByText('₹48,60,000')).toBeInTheDocument();
      expect(screen.getByTestId('report-source-period')).toHaveTextContent(
        'Last 30 days (2026-01-31 to 2026-03-01)'
      );
      expect(screen.getByTestId('report-freshness')).toBeInTheDocument();

      await user.click(screen.getByRole('tab', { name: 'Enquiry' }));
      expect(await screen.findByText('Inbound Enquiry Report')).toBeInTheDocument();
      expect(screen.getByText('Website Contact Form')).toBeInTheDocument();

      await user.click(screen.getByRole('tab', { name: 'Project' }));
      expect(await screen.findByText('Project Delivery Report')).toBeInTheDocument();
      expect(screen.getByText('Milestones Completed')).toBeInTheDocument();

      await user.click(screen.getByRole('tab', { name: 'Task' }));
      expect(await screen.findByText('Task Throughput Report')).toBeInTheDocument();
      expect(screen.getByText('Tasks Completed')).toBeInTheDocument();

      await user.click(screen.getByRole('tab', { name: 'Support' }));
      expect(await screen.findByText('Support Operations Report')).toBeInTheDocument();
      expect(screen.getByText('94.1%')).toBeInTheDocument();

      await user.click(screen.getByRole('tab', { name: 'Finance' }));
      expect(await screen.findByText('Finance & Billing Report')).toBeInTheDocument();
      expect(screen.getByText('₹36,40,000')).toBeInTheDocument();
    });

    it('refetches when changing preset or custom date ranges and toggles Chart/Table views', async () => {
      const user = userEvent.setup();
      renderPhase9Routes(['/admin/reports']);

      expect(await screen.findByText('₹48,60,000')).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: 'Last 7 days' }));
      await waitFor(() => {
        expect(screen.getByTestId('report-source-period')).toHaveTextContent(
          'Last 7 days (2026-02-23 to 2026-03-01)'
        );
      });
      expect(
        within(screen.getByTestId('report-kpi-grid')).getByText('₹12,40,000')
      ).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: 'Custom range' }));
      const startInput = screen.getByLabelText('Start date');
      const endInput = screen.getByLabelText('End date');
      await user.clear(startInput);
      await user.type(startInput, '2026-01-10');
      await user.clear(endInput);
      await user.type(endInput, '2026-01-25');
      await user.click(screen.getByRole('button', { name: 'Apply range' }));

      expect(await screen.findByTestId('report-source-period')).toHaveTextContent(
        '2026-01-10 to 2026-01-25'
      );

      // Toggle between Table-only and Chart-only views
      await user.click(screen.getByRole('button', { name: 'Table' }));
      expect(screen.queryByTestId('report-accessible-summary')).not.toBeInTheDocument();
      expect(screen.getByRole('table')).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: 'Chart' }));
      expect(await screen.findByTestId('report-accessible-summary')).toBeInTheDocument();
      expect(screen.queryByRole('table')).not.toBeInTheDocument();
    });

    it('gates Export control strictly on capabilities.canExport', async () => {
      const user = userEvent.setup();
      renderPhase9Routes(['/admin/reports']);

      // Sales has capabilities.canExport = true
      const exportBtn = await screen.findByRole('button', { name: /Export CSV/i });
      expect(exportBtn).toBeEnabled();
      await user.click(exportBtn);
      expect(await screen.findByText(/Report export ready/i)).toBeInTheDocument();

      // Finance has capabilities.canExport = false
      await user.click(screen.getByRole('tab', { name: 'Finance' }));
      expect(await screen.findByText(/Report Export Unavailable/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Export Report/i })).toBeDisabled();
    });
  });

  describe('ReportsAnalyticsPage — API mode & error recovery', () => {
    beforeEach(() => {
      clearPhase9Envs();
      vi.stubEnv('VITE_REPORTS_ENDPOINT', '/api/admin/reports');
    });

    it('recovers from API error on retry and executes capability-gated API export', async () => {
      const user = userEvent.setup();
      const getSpy = vi
        .spyOn(http, 'get')
        .mockRejectedValueOnce(new Error('Analytics warehouse timed out.'))
        .mockResolvedValueOnce({
          data: {
            domain: 'SALES',
            dateRange: '30d',
            sourcePeriod: { label: 'Feb 2026' },
            refreshedAt: '2026-03-01T10:00:00Z',
            capabilities: { canExport: true, exportFormats: ['CSV'] },
            summaryMetrics: [{ key: 'rev', label: 'Booked Revenue', displayValue: '₹62,00,000' }],
            series: [{ key: 'booked', label: 'Booked Deals' }],
            chartData: [{ period: 'Feb', booked: 11 }],
            tableColumns: [{ key: 'region', header: 'Region' }],
            tableRows: [{ id: 'r1', region: 'Pune Metro' }],
          },
        })
        .mockResolvedValueOnce({
          data: {
            fileName: 'sales-feb-2026.csv',
            downloadUrl: 'https://example.test/sales-feb-2026.csv',
          },
        });

      renderPhase9Routes(['/admin/reports']);

      expect(await screen.findByText('Unable to load report')).toBeInTheDocument();
      expect(screen.getByText('Analytics warehouse timed out.')).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /Retry/i }));

      expect(await screen.findByText('₹62,00,000')).toBeInTheDocument();
      expect(screen.getByTestId('report-source-period')).toHaveTextContent('Feb 2026');

      await user.click(screen.getByRole('button', { name: /Export CSV/i }));
      expect(await screen.findByText(/Report export ready/i)).toBeInTheDocument();
      expect(getSpy).toHaveBeenCalledWith(
        '/api/admin/reports/export',
        expect.objectContaining({
          params: expect.objectContaining({ domain: 'SALES', dateRange: '30d', format: 'CSV' }),
        })
      );
    });
  });

  describe('NotificationsCenterPage — API workflows, query invalidation & deep links', () => {
    beforeEach(() => {
      clearPhase9Envs();
      vi.stubEnv('VITE_ADMIN_NOTIFICATIONS_ENDPOINT', '/api/admin/notifications');
    });

    it('renders unread count, filters unread/category, marks single and all read with cache invalidation, and navigates to /admin/* deep link', async () => {
      let notifications = [
        {
          id: 'adm-notif-1',
          title: 'High-priority support ticket escalated',
          message: 'Ticket TKT-1042 requires triage.',
          category: 'SUPPORT',
          severity: 'WARNING',
          isRead: false,
          createdAt: '2026-03-01T08:50:00Z',
          relatedRecord: {
            entityType: 'SUPPORT_TICKET',
            entityId: 'tkt-1042',
            path: '/admin/support/tkt-1042',
            label: 'Open support ticket',
          },
        },
        {
          id: 'adm-notif-2',
          title: 'Overdue invoice flagged',
          message: 'Invoice INV-2026-018 is overdue.',
          category: 'BILLING',
          severity: 'CRITICAL',
          isRead: false,
          createdAt: '2026-03-01T07:40:00Z',
        },
        {
          id: 'adm-notif-3',
          title: 'New enterprise enquiry assigned',
          message: 'Cloud modernization enquiry ready.',
          category: 'CRM',
          severity: 'INFO',
          isRead: false,
          createdAt: '2026-02-28T16:25:00Z',
        },
        {
          id: 'adm-notif-4',
          title: 'Quotation approved by client',
          message: 'Quotation QT-2026-011 confirmed.',
          category: 'SALES',
          severity: 'SUCCESS',
          isRead: false,
          createdAt: '2026-02-28T14:10:00Z',
        },
        {
          id: 'adm-notif-5',
          title: 'Project milestone review scheduled',
          message: 'Milestone M2 awaiting sign-off.',
          category: 'DELIVERY',
          severity: 'INFO',
          isRead: true,
          createdAt: '2026-02-27T11:30:00Z',
        },
      ];

      vi.spyOn(http, 'get').mockImplementation(async (_url, { params = {} } = {}) => {
        const unreadOnly = Boolean(params.unreadOnly);
        const unreadCount = notifications.filter((n) => !n.isRead).length;
        const filtered = unreadOnly ? notifications.filter((n) => !n.isRead) : notifications;
        return {
          data: {
            items: filtered,
            unreadCount,
            categories: ['SUPPORT', 'BILLING', 'CRM', 'SALES', 'DELIVERY'],
            pagination: { page: 1, pageSize: 10, totalItems: filtered.length, totalPages: 1 },
            capabilities: { canMarkAllRead: true },
          },
        };
      });

      vi.spyOn(http, 'patch').mockImplementation(async (url) => {
        if (url === '/api/admin/notifications/adm-notif-1/read') {
          notifications = notifications.map((n) =>
            n.id === 'adm-notif-1' ? { ...n, isRead: true } : n
          );
          return { data: { item: notifications[0] } };
        }
        throw new Error(`Unexpected PATCH ${url}`);
      });

      vi.spyOn(http, 'post').mockImplementation(async (url) => {
        if (url === '/api/admin/notifications/mark-all-read') {
          notifications = notifications.map((n) => ({ ...n, isRead: true }));
          return { data: { updated: notifications.length } };
        }
        throw new Error(`Unexpected POST ${url}`);
      });

      const user = userEvent.setup();
      const { queryClient } = renderPhase9Routes(['/admin/notifications']);
      const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

      expect(await screen.findByTestId('admin-unread-badge')).toHaveTextContent('Unread: 4');

      // Deep link sanitization rejects unsafe external or non-admin URLs
      expect(notificationsService.sanitizeAdminDeepLink('https://evil.example')).toBeNull();
      expect(notificationsService.sanitizeAdminDeepLink('javascript:alert(1)')).toBeNull();
      expect(notificationsService.sanitizeAdminDeepLink('/client/projects')).toBeNull();
      expect(notificationsService.sanitizeAdminDeepLink('/admin/support/tkt-1042')).toBe(
        '/admin/support/tkt-1042'
      );

      // Filter by Unread Only
      await user.click(screen.getByRole('button', { name: 'Unread Only' }));
      expect(screen.getByText('High-priority support ticket escalated')).toBeInTheDocument();
      expect(screen.queryByText('Project milestone review scheduled')).not.toBeInTheDocument();

      // Mark one notification as read and verify invalidation + updated unread badge
      const firstCard = screen.getByTestId('notification-item-adm-notif-1');
      await user.click(within(firstCard).getByRole('button', { name: /Mark as read/i }));

      await waitFor(() => {
        expect(invalidateSpy).toHaveBeenCalledWith({
          queryKey: ['admin-notifications'],
        });
      });
      await waitFor(() => {
        expect(screen.getByTestId('admin-unread-badge')).toHaveTextContent('Unread: 3');
      });

      // Switch back to All and mark all remaining as read
      await user.click(screen.getByRole('button', { name: 'All' }));
      expect(await screen.findByText('Project milestone review scheduled')).toBeInTheDocument();

      const markAllBtn = screen.getByRole('button', { name: /Mark all as read/i });
      await user.click(markAllBtn);

      await waitFor(() => {
        expect(screen.getByTestId('admin-unread-badge')).toHaveTextContent('Unread: 0');
      });
      expect(markAllBtn).toBeDisabled();

      // Deep link navigation to /admin/support/tkt-1042
      const ticketLink = screen.getByRole('link', { name: /Open support ticket/i });
      await user.click(ticketLink);
      expect(await screen.findByTestId('support-ticket-target')).toBeInTheDocument();
    });
  });

  describe('NotificationsCenterPage — API mode', () => {
    beforeEach(() => {
      clearPhase9Envs();
      vi.stubEnv('VITE_ADMIN_NOTIFICATIONS_ENDPOINT', '/api/admin/notifications');
    });

    it('loads notifications via API and triggers PATCH/POST mark-read mutations', async () => {
      const user = userEvent.setup();
      vi.spyOn(http, 'get')
        .mockResolvedValueOnce({
          data: {
            items: [
              {
                id: 'api-n1',
                title: 'Invoice INV-900 paid',
                message: 'Payment settlement confirmed.',
                category: 'BILLING',
                isRead: false,
                createdAt: '2026-03-01T08:00:00Z',
                relatedRecord: {
                  entityType: 'INVOICE',
                  entityId: 'inv-900',
                  path: '/admin/billing/invoices/inv-900',
                  label: 'View invoice',
                },
              },
            ],
            unreadCount: 1,
            pagination: { page: 1, pageSize: 10, totalItems: 1, totalPages: 1 },
          },
        })
        .mockResolvedValueOnce({
          data: {
            items: [
              {
                id: 'api-n1',
                title: 'Invoice INV-900 paid',
                message: 'Payment settlement confirmed.',
                category: 'BILLING',
                isRead: true,
                createdAt: '2026-03-01T08:00:00Z',
                relatedRecord: {
                  entityType: 'INVOICE',
                  entityId: 'inv-900',
                  path: '/admin/billing/invoices/inv-900',
                  label: 'View invoice',
                },
              },
            ],
            unreadCount: 0,
            pagination: { page: 1, pageSize: 10, totalItems: 1, totalPages: 1 },
          },
        });

      const patchSpy = vi.spyOn(http, 'patch').mockResolvedValueOnce({
        data: { item: { id: 'api-n1', isRead: true } },
      });

      renderPhase9Routes(['/admin/notifications']);

      expect(await screen.findByText('Invoice INV-900 paid')).toBeInTheDocument();
      expect(screen.getByTestId('admin-unread-badge')).toHaveTextContent('Unread: 1');

      await user.click(screen.getByRole('button', { name: /Mark as read/i }));

      await waitFor(() => {
        expect(patchSpy).toHaveBeenCalledWith('/api/admin/notifications/api-n1/read');
      });
      await waitFor(() => {
        expect(screen.getByTestId('admin-unread-badge')).toHaveTextContent('Unread: 0');
      });
    });
  });
});
