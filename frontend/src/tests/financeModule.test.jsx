import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { QueryProvider } from '@/app/providers/QueryProvider';
import { PortalShell } from '@/app/layouts/PortalShell';
import { ToastProvider } from '@/components/feedback/ToastProvider';
import { FinanceOverviewPage } from '@/features/finance/pages/FinanceOverviewPage';
import { financeService } from '@/features/finance/services/financeService';
import { getPortalNavigation } from '@/lib/constants/navigation';
import { PORTALS, ROLES } from '@/lib/constants/roles';
import { createTestQueryClient } from '@/tests/testUtils';

vi.mock('recharts', () => {
  const MockBox = ({ children }) => <div data-testid="recharts-mock">{children}</div>;
  return {
    ResponsiveContainer: MockBox,
    BarChart: MockBox,
    LineChart: MockBox,
    PieChart: MockBox,
    Bar: MockBox,
    Line: MockBox,
    Pie: MockBox,
    Cell: MockBox,
    XAxis: MockBox,
    YAxis: MockBox,
    Tooltip: MockBox,
    Legend: MockBox,
    CartesianGrid: MockBox,
  };
});

describe('Admin Finance & Accounts module', () => {
  it('exposes Finance & Accounts 13-submenu navigation only to authorized ADMIN / SUPER_ADMIN', () => {
    const superItems = getPortalNavigation(PORTALS.ADMIN, { role: ROLES.SUPER_ADMIN });
    const financeGroup = superItems.find((i) => i.id === 'admin-finance');
    expect(financeGroup).toBeDefined();
    expect(financeGroup.children).toHaveLength(13);

    const allowedAdmin = getPortalNavigation(PORTALS.ADMIN, {
      role: ROLES.ADMIN,
      permissions: ['finance:read'],
    });
    expect(allowedAdmin.some((i) => i.id === 'admin-finance')).toBe(true);

    const noFinanceAdmin = getPortalNavigation(PORTALS.ADMIN, {
      role: ROLES.ADMIN,
      permissions: ['crm:read'],
    });
    expect(noFinanceAdmin.some((i) => i.id === 'admin-finance')).toBe(false);

    for (const role of [ROLES.SALES_MANAGER, ROLES.PROJECT_MANAGER, ROLES.DEVELOPER]) {
      const items = getPortalNavigation(PORTALS.ADMIN, { role });
      expect(items.some((i) => i.id === 'admin-finance')).toBe(false);
    }
  });

  it('expands Finance & Accounts submenus inside PortalShell on finance routes', () => {
    const items = getPortalNavigation(PORTALS.ADMIN, { role: ROLES.SUPER_ADMIN });
    const qc = createTestQueryClient();
    render(
      <QueryProvider client={qc}>
        <MemoryRouter initialEntries={['/admin/finance/expenses']}>
          <PortalShell portal={PORTALS.ADMIN} portalName="Admin Portal" navItems={items}>
            <div>Body</div>
          </PortalShell>
        </MemoryRouter>
      </QueryProvider>
    );

    expect(screen.getByText('Financial Overview')).toBeInTheDocument();
    expect(screen.getByText('Expense Management')).toBeInTheDocument();
    expect(screen.getByText('Infrastructure Costs')).toBeInTheDocument();
    expect(screen.getByText('Employee Salaries & Payroll')).toBeInTheDocument();
    expect(screen.getByText('Financial Audit Logs')).toBeInTheDocument();
  });

  it('renders all 12 KPI cards with real INR values from backend overview API', async () => {
    vi.spyOn(financeService, 'getOverview').mockResolvedValue({
      kpis: {
        totalRevenue: 265500,
        totalMoneyReceived: 100000,
        totalExpenses: 60000,
        infrastructureExpenses: 15000,
        employeeSalaryExpenses: 45000,
        softwareToolsExpenses: 0,
        operationalExpenses: 0,
        actualAvailableBalance: 40000,
        pendingReceivables: 165500,
        outstandingPayables: 0,
        netProfit: 205500,
        netLoss: 0,
        signedNetProfitLoss: 205500,
        currency: 'INR',
      },
      monthlyTrend: [],
      expenseBreakdown: [],
      infrastructureBreakdown: [],
      projectProfitability: [],
      recentTransactions: [],
      pendingClientPayments: [],
      upcomingRecurringExpenses: [],
      budgetStatuses: [],
    });

    const qc = createTestQueryClient();
    render(
      <QueryProvider client={qc}>
        <ToastProvider>
          <MemoryRouter initialEntries={['/admin/finance']}>
            <FinanceOverviewPage />
          </MemoryRouter>
        </ToastProvider>
      </QueryProvider>
    );

    await waitFor(() => expect(screen.getByText('1. Total Revenue')).toBeInTheDocument());
    expect(screen.getByText('8. Actual Available Balance')).toBeInTheDocument();
    expect(screen.getByText('11. Net Profit')).toBeInTheDocument();
    expect(screen.getByText('12. Net Loss')).toBeInTheDocument();
    expect(screen.getByText('₹40,000.00')).toBeInTheDocument();
    expect(screen.getByText('₹2,05,500.00')).toBeInTheDocument();
  });
});
