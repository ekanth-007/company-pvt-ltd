import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CalendarClock, Cloud, Server } from 'lucide-react';
import { ErrorState } from '@/components/feedback/ErrorState';
import { DataTable } from '@/components/tables/DataTable';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { FinancePageHeader } from '@/features/finance/components/FinancePageHeader';
import { useFinanceInfrastructure } from '@/features/finance/hooks/useFinanceQueries';
import { formatInr, statusBadgeVariant } from '@/features/finance/utils/financeFormat';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function FinanceInfrastructurePage() {
  useDocumentTitle('Infrastructure Costs • Finance & Accounts');
  const infraQuery = useFinanceInfrastructure();
  const data = infraQuery.data;

  const columns = [
    {
      key: 'title',
      header: 'Service / Subscription',
      render: (row) => (
        <div>
          <p className="font-semibold text-navy-950">{row.title}</p>
          <p className="text-xs text-ink-muted">
            {row.providerName || row.vendorName || 'Unspecified'} • {row.categoryLabel}
          </p>
        </div>
      ),
    },
    {
      key: 'recurrence',
      header: 'Renewal',
      render: (row) => (
        <span className="text-xs text-ink-muted">
          {row.recurring ? `${row.recurrenceCycle || 'MONTHLY'} • Next: ${row.nextRenewalDate || 'TBD'}` : 'One-time'}
        </span>
      ),
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (row) => <span className="font-semibold text-navy-950">{formatInr(row.amount)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <div className="flex gap-1">
          <Badge variant={statusBadgeVariant(row.approvalStatus)}>{row.approvalStatus}</Badge>
          <Badge variant={statusBadgeVariant(row.paymentStatus)}>{row.paymentStatus}</Badge>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <FinancePageHeader
        title="Infrastructure Cost Management"
        pageLabel="Infrastructure Costs"
        subtitle="Track AWS, cloud servers, databases, domains, SSL, monitoring, backup and API subscription run rates and renewals."
        action={
          <Button asChild variant="primary" size="sm">
            <Link to="/admin/finance/expenses">Add Infrastructure Expense</Link>
          </Button>
        }
      />

      {infraQuery.isError ? (
        <ErrorState title="Unable to load infrastructure metrics" message={infraQuery.error?.message} onRetry={() => infraQuery.refetch()} />
      ) : null}

      {data ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card><CardContent className="p-4"><p className="text-xs text-ink-muted">Monthly Run Rate</p><p className="mt-1 text-xl font-bold text-navy-950">{formatInr(data.monthlyRunRate)}</p></CardContent></Card>
            <Card><CardContent className="p-4"><p className="text-xs text-ink-muted">Annual Projected Cost</p><p className="mt-1 text-xl font-bold text-navy-950">{formatInr(data.annualProjectedCost)}</p></CardContent></Card>
            <Card><CardContent className="p-4"><p className="text-xs text-ink-muted">Actual Infra Spend</p><p className="mt-1 text-xl font-bold text-rose-700">{formatInr(data.actualInfraSpend)}</p></CardContent></Card>
            <Card><CardContent className="p-4"><p className="text-xs text-ink-muted">Infra Budget Allocated</p><p className="mt-1 text-xl font-bold text-brand-blue">{formatInr(data.infraBudgetAllocated)}</p></CardContent></Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><Cloud className="h-4 w-4 text-brand-blue" />Provider-Wise Breakdown</CardTitle>
                <CardDescription>Total spend per cloud/vendor</CardDescription>
              </CardHeader>
              <CardContent className="h-64">
                {(data.providerBreakdown || []).length === 0 ? (
                  <p className="text-sm text-ink-muted">No provider expenses logged yet.</p>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.providerBreakdown}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(val) => formatInr(val)} />
                      <Bar dataKey="amount" name="Spend (₹)" fill="#0052cc" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><CalendarClock className="h-4 w-4 text-brand-blue" />Upcoming Renewals</CardTitle>
                <CardDescription>Domains, SSL certificates, and cloud subscriptions due next</CardDescription>
              </CardHeader>
              <CardContent>
                {(data.upcomingRenewals || []).length === 0 ? (
                  <p className="text-sm text-ink-muted">No recurring infrastructure renewals scheduled.</p>
                ) : (
                  <div className="space-y-2">
                    {data.upcomingRenewals.map((r) => (
                      <div key={r.id} className="flex items-center justify-between rounded-lg border border-surface-border px-3 py-2 text-sm">
                        <div>
                          <p className="font-semibold text-navy-950">{r.title}</p>
                          <p className="text-xs text-ink-muted">{r.providerName || r.vendorName} • Due {r.nextRenewalDate}</p>
                        </div>
                        <p className="font-semibold text-navy-950">{formatInr(r.amount)}</p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Server className="h-4 w-4 text-brand-blue" />Infrastructure Expense Register</CardTitle>
            </CardHeader>
            <CardContent>
              <DataTable columns={columns} data={data.items || []} emptyMessage="No infrastructure expenses found." />
            </CardContent>
          </Card>
        </>
      ) : null}
    </div>
  );
}
