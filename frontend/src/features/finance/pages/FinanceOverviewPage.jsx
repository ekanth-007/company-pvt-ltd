import * as React from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Banknote,
  Building2,
  CreditCard,
  IndianRupee,
  Layers,
  Server,
  TrendingDown,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { ErrorState } from '@/components/feedback/ErrorState';
import { useToast } from '@/components/feedback/ToastProvider';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { FinancePageHeader } from '@/features/finance/components/FinancePageHeader';
import { FinancePeriodToolbar } from '@/features/finance/components/FinancePeriodToolbar';
import { useFinanceOverview } from '@/features/finance/hooks/useFinanceQueries';
import { financeService } from '@/features/finance/services/financeService';
import { formatInr, statusBadgeVariant } from '@/features/finance/utils/financeFormat';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

const CHART_COLORS = ['#0052cc', '#06b6d4', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444', '#64748b'];

function KpiTile({ label, value, hint, icon: Icon, tone = 'default' }) {
  const toneStyles = {
    default: 'text-navy-950',
    success: 'text-emerald-700',
    danger: 'text-rose-700',
    warning: 'text-amber-700',
    info: 'text-brand-blue',
  };
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-2">
          <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">{label}</p>
          {Icon ? <Icon className="h-4 w-4 shrink-0 text-brand-blue" aria-hidden="true" /> : null}
        </div>
        <p className={`mt-2 text-xl font-bold tracking-tight ${toneStyles[tone] || toneStyles.default}`}>
          {formatInr(value)}
        </p>
        {hint ? <p className="mt-1 text-xs text-ink-muted">{hint}</p> : null}
      </CardContent>
    </Card>
  );
}

export function FinanceOverviewPage() {
  useDocumentTitle('Financial Overview • Finance & Accounts');
  const toast = useToast();
  const [period, setPeriod] = React.useState('MONTHLY');
  const [startDate, setStartDate] = React.useState('');
  const [endDate, setEndDate] = React.useState('');

  const queryParams = React.useMemo(
    () => (period === 'CUSTOM' ? { period, startDate, endDate } : { period }),
    [period, startDate, endDate]
  );

  const overviewQuery = useFinanceOverview(queryParams);
  const data = overviewQuery.data;
  const k = data?.kpis;

  async function handleExport(format) {
    try {
      await financeService.exportReport({
        reportType: 'INCOME_STATEMENT',
        ...queryParams,
        format,
      });
    } catch (err) {
      toast.error({
        title: `Unable to export ${format}`,
        description: err?.message || 'Unexpected export error.',
      });
    }
  }

  return (
    <div className="space-y-6">
      <FinancePageHeader
        title="Financial Overview"
        subtitle="Real-time double-entry company financial position separating actual available cash from recognized revenue and accrued expenses."
        action={
          <>
            <Button asChild variant="outline" size="sm">
              <Link to="/admin/finance/income">Record Income</Link>
            </Button>
            <Button asChild variant="primary" size="sm">
              <Link to="/admin/finance/expenses">Record Expense</Link>
            </Button>
          </>
        }
      />

      <FinancePeriodToolbar
        period={period}
        onPeriodChange={setPeriod}
        startDate={startDate}
        onStartDateChange={setStartDate}
        endDate={endDate}
        onEndDateChange={setEndDate}
        loading={overviewQuery.isFetching}
        onRefresh={() => overviewQuery.refetch()}
        onExportPdf={() => handleExport('PDF')}
        onExportExcel={() => handleExport('EXCEL')}
      />

      {overviewQuery.isError ? (
        <ErrorState
          title="Unable to load financial overview"
          message={overviewQuery.error?.message || 'Could not query finance overview endpoint.'}
          onRetry={() => overviewQuery.refetch()}
        />
      ) : null}

      {k ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            <KpiTile label="1. Total Revenue" value={k.totalRevenue} hint="Recognized invoices + manual income" icon={IndianRupee} tone="info" />
            <KpiTile label="2. Total Money Received" value={k.totalMoneyReceived} hint="Settled cash inflows (excludes pending)" icon={ArrowDownRight} tone="success" />
            <KpiTile label="3. Total Expenses" value={k.totalExpenses} hint="Approved & posted business expenses" icon={ArrowUpRight} tone="danger" />
            <KpiTile label="4. Infrastructure Expenses" value={k.infrastructureExpenses} hint="Cloud, servers, DB, SSL, monitoring" icon={Server} />
            <KpiTile label="5. Employee Salary Expenses" value={k.employeeSalaryExpenses} hint="Payroll accrued & disbursed" icon={Users} />
            <KpiTile label="6. Software & Tools Expenses" value={k.softwareToolsExpenses} hint="SaaS subscriptions & API services" icon={Layers} />
            <KpiTile label="7. Operational Expenses" value={k.operationalExpenses} hint="Rent, utilities, marketing, travel, hardware" icon={Building2} />
            <KpiTile label="8. Actual Available Balance" value={k.actualAvailableBalance} hint="Bank + Cash + Clearing accounts" icon={Wallet} tone="success" />
            <KpiTile label="9. Pending Receivables" value={k.pendingReceivables} hint="Unpaid issued client invoices" icon={CreditCard} tone="warning" />
            <KpiTile label="10. Outstanding Payables" value={k.outstandingPayables} hint="Unpaid approved bills & salaries" icon={Banknote} tone="warning" />
            <KpiTile label="11. Net Profit" value={k.netProfit} hint="Recognized revenue minus expenses" icon={TrendingUp} tone="success" />
            <KpiTile label="12. Net Loss" value={k.netLoss} hint={Number(k.netLoss) > 0 ? 'Period operating deficit' : 'Profitable / break-even'} icon={TrendingDown} tone={Number(k.netLoss) > 0 ? 'danger' : 'default'} />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Income vs Expense Trend</CardTitle>
                <CardDescription>Accrued revenue vs recognized operating expenses over time</CardDescription>
              </CardHeader>
              <CardContent className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.monthlyTrend || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(val) => formatInr(val)} />
                    <Legend />
                    <Bar dataKey="income" name="Income (₹)" fill="#0052cc" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="expense" name="Expenses (₹)" fill="#ef4444" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Monthly Cash Flow</CardTitle>
                <CardDescription>Actual cash received vs cash disbursed from bank & cash accounts</CardDescription>
              </CardHeader>
              <CardContent className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.monthlyTrend || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(val) => formatInr(val)} />
                    <Legend />
                    <Line type="monotone" dataKey="cashIn" name="Cash In (₹)" stroke="#10b981" strokeWidth={2} />
                    <Line type="monotone" dataKey="cashOut" name="Cash Out (₹)" stroke="#f59e0b" strokeWidth={2} />
                    <Line type="monotone" dataKey="net" name="Net Cash (₹)" stroke="#0f172a" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle>Expense Category Breakdown</CardTitle>
                <CardDescription>Approved spending distribution</CardDescription>
              </CardHeader>
              <CardContent className="h-64">
                {(data.expenseBreakdown || []).length === 0 ? (
                  <p className="text-sm text-ink-muted">No posted expenses in the selected period.</p>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data.expenseBreakdown}
                        dataKey="amount"
                        nameKey="label"
                        cx="50%"
                        cy="50%"
                        outerRadius={78}
                      >
                        {data.expenseBreakdown.map((_, idx) => (
                          <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(val) => formatInr(val)} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Infrastructure Spending</CardTitle>
                <CardDescription>Cloud, hosting, DB, SSL & API spend</CardDescription>
              </CardHeader>
              <CardContent className="h-64">
                {(data.infrastructureBreakdown || []).length === 0 ? (
                  <p className="text-sm text-ink-muted">No infrastructure costs logged yet.</p>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.infrastructureBreakdown} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis type="number" tick={{ fontSize: 11 }} />
                      <YAxis type="category" dataKey="label" width={110} tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(val) => formatInr(val)} />
                      <Bar dataKey="amount" name="Spend (₹)" fill="#06b6d4" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Project-Wise Profitability</CardTitle>
                <CardDescription>Top project profit vs loss</CardDescription>
              </CardHeader>
              <CardContent className="h-64">
                {(data.projectProfitability || []).length === 0 ? (
                  <p className="text-sm text-ink-muted">No active project financial data yet.</p>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={(data.projectProfitability || []).slice(0, 6)}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="projectCode" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(val) => formatInr(val)} />
                      <Bar dataKey="profitOrLoss" name="Profit / Loss (₹)" fill="#10b981" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Pending Client Payments (Receivables)</CardTitle>
                <CardDescription>Open invoices — excluded from cash balance until settled</CardDescription>
              </CardHeader>
              <CardContent>
                {(data.pendingClientPayments || []).length === 0 ? (
                  <p className="text-sm text-ink-muted">All issued client invoices are settled.</p>
                ) : (
                  <div className="space-y-2">
                    {data.pendingClientPayments.map((inv) => (
                      <div key={inv.invoiceId} className="flex items-center justify-between rounded-lg border border-surface-border px-3 py-2 text-sm">
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-navy-950">{inv.invoiceNumber} — {inv.clientName}</p>
                          <p className="text-xs text-ink-muted">{inv.title} • Due {inv.dueDate || 'On receipt'}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-amber-700">{formatInr(inv.balanceDue)}</p>
                          <Badge variant={statusBadgeVariant(inv.status)}>{inv.status}</Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Budget vs Actual Spending</CardTitle>
                <CardDescription>Configured monthly & category spending thresholds</CardDescription>
              </CardHeader>
              <CardContent>
                {(data.budgetStatuses || []).length === 0 ? (
                  <p className="text-sm text-ink-muted">
                    No active budgets configured.{' '}
                    <Link to="/admin/finance/budgets" className="text-brand-blue underline">
                      Configure budgets
                    </Link>
                  </p>
                ) : (
                  <div className="space-y-3">
                    {data.budgetStatuses.map((b) => (
                      <div key={b.id} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-navy-950">
                            {b.name} ({b.periodKey})
                          </span>
                          <span className="flex items-center gap-1.5">
                            {b.overspent ? <AlertTriangle className="h-3.5 w-3.5 text-rose-600" /> : null}
                            <span>
                              {formatInr(b.actualSpent)} / {formatInr(b.allocatedAmount)} ({b.utilizedPercent}%)
                            </span>
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-surface-canvas">
                          <div
                            className={`h-full rounded-full ${
                              b.overspent ? 'bg-rose-600' : b.warningTriggered ? 'bg-amber-500' : 'bg-brand-blue'
                            }`}
                            style={{ width: `${Math.min(100, Math.max(0, b.utilizedPercent))}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Upcoming Recurring Expenses</CardTitle>
                <CardDescription>Scheduled cloud, domain, SSL & SaaS renewals</CardDescription>
              </CardHeader>
              <CardContent>
                {(data.upcomingRecurringExpenses || []).length === 0 ? (
                  <p className="text-sm text-ink-muted">No upcoming recurring bills scheduled.</p>
                ) : (
                  <div className="space-y-2">
                    {data.upcomingRecurringExpenses.map((exp) => (
                      <div key={exp.id} className="flex items-center justify-between rounded-lg border border-surface-border px-3 py-2 text-sm">
                        <div>
                          <p className="font-semibold text-navy-950">{exp.title}</p>
                          <p className="text-xs text-ink-muted">
                            {exp.providerName || exp.vendorName || exp.categoryLabel} • Renewal {exp.nextRenewalDate || 'TBD'}
                          </p>
                        </div>
                        <p className="font-semibold text-navy-950">{formatInr(exp.amount)}</p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Recent Financial Transactions</CardTitle>
                <CardDescription>Latest balanced double-entry ledger postings</CardDescription>
              </CardHeader>
              <CardContent>
                {(data.recentTransactions || []).length === 0 ? (
                  <p className="text-sm text-ink-muted">No ledger postings recorded yet.</p>
                ) : (
                  <div className="space-y-2">
                    {data.recentTransactions.slice(0, 8).map((txn) => (
                      <div key={txn.id} className="flex items-center justify-between rounded-lg border border-surface-border px-3 py-2 text-sm">
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-navy-950">
                            {txn.transactionNumber} — {txn.description}
                          </p>
                          <p className="text-xs text-ink-muted">
                            {txn.transactionDate} • {txn.transactionType} • {txn.accountName || 'Ledger'}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-navy-950">{formatInr(txn.amount)}</p>
                          <Badge variant={statusBadgeVariant(txn.status)}>{txn.status}</Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      ) : null}
    </div>
  );
}
