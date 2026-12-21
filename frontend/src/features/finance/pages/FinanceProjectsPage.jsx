import { ErrorState } from '@/components/feedback/ErrorState';
import { DataTable } from '@/components/tables/DataTable';
import { Badge } from '@/components/ui/Badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { FinancePageHeader } from '@/features/finance/components/FinancePageHeader';
import { useFinanceProjectProfitability } from '@/features/finance/hooks/useFinanceQueries';
import { formatInr, statusBadgeVariant } from '@/features/finance/utils/financeFormat';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function FinanceProjectsPage() {
  useDocumentTitle('Project Profitability • Finance & Accounts');
  const projectsQuery = useFinanceProjectProfitability();
  const projects = projectsQuery.data || [];

  const columns = [
    {
      key: 'projectName',
      header: 'Project & Client',
      render: (p) => (
        <div>
          <p className="font-semibold text-navy-950">{p.projectCode} — {p.projectName}</p>
          <p className="text-xs text-ink-muted">{p.clientName} • <Badge variant={statusBadgeVariant(p.status)}>{p.status}</Badge></p>
        </div>
      ),
    },
    {
      key: 'contractValue',
      header: 'Contract & Receipts',
      render: (p) => (
        <div className="text-xs">
          <p className="font-semibold text-navy-950">Contract: {formatInr(p.contractValue)}</p>
          <p className="text-emerald-700">Received: {formatInr(p.totalPaymentsReceived)} (Adv {formatInr(p.advanceReceived)})</p>
          <p className="text-amber-700">Pending: {formatInr(p.pendingClientPayments)}</p>
        </div>
      ),
    },
    {
      key: 'totalProjectCost',
      header: 'Allocated Costs',
      render: (p) => (
        <div className="text-xs">
          <p className="font-semibold text-navy-950">Total Cost: {formatInr(p.totalProjectCost)}</p>
          <p className="text-ink-muted">
            Dev {formatInr(p.developmentExpenses)} • Emp {formatInr(p.employeeCostAllocation)} • Infra {formatInr(p.infrastructureAllocation)}
          </p>
        </div>
      ),
    },
    {
      key: 'profitOrLoss',
      header: 'Profit / Loss',
      render: (p) => (
        <div>
          <p className={`font-bold ${Number(p.profitOrLoss) >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
            {formatInr(p.profitOrLoss)}
          </p>
          <p className="text-xs text-ink-muted">{p.profitMarginPercent}% margin</p>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <FinancePageHeader
        title="Project-Wise Profitability"
        pageLabel="Project Profitability"
        subtitle="Real contract revenue, settled receipts, pending receivables, direct project costs, employee payroll allocation, and infrastructure cost per project."
      />

      {projectsQuery.isError ? (
        <ErrorState title="Unable to load project profitability" message={projectsQuery.error?.message} onRetry={() => projectsQuery.refetch()} />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Project Financial Margin Ledger</CardTitle>
            <CardDescription>{projects.length} company projects tracked</CardDescription>
          </CardHeader>
          <CardContent>
            <DataTable columns={columns} data={projects} loading={projectsQuery.isLoading} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
