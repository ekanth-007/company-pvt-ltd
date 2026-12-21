import * as React from 'react';
import { ErrorState } from '@/components/feedback/ErrorState';
import { useToast } from '@/components/feedback/ToastProvider';
import { Badge } from '@/components/ui/Badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { FinancePageHeader } from '@/features/finance/components/FinancePageHeader';
import { FinancePeriodToolbar } from '@/features/finance/components/FinancePeriodToolbar';
import { useFinanceCashFlow, useFinanceProfitLoss } from '@/features/finance/hooks/useFinanceQueries';
import { financeService } from '@/features/finance/services/financeService';
import { formatInr, statusBadgeVariant } from '@/features/finance/utils/financeFormat';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function FinanceStatementsPage({ mode = 'CASH_FLOW' }) {
  const isCashFlow = mode === 'CASH_FLOW';
  useDocumentTitle(`${isCashFlow ? 'Cash Flow Statement' : 'Profit & Loss Statement'} • Finance & Accounts`);
  const toast = useToast();
  const [period, setPeriod] = React.useState('MONTHLY');
  const [startDate, setStartDate] = React.useState('');
  const [endDate, setEndDate] = React.useState('');

  const params = React.useMemo(
    () => (period === 'CUSTOM' ? { period, startDate, endDate } : { period }),
    [period, startDate, endDate]
  );

  const cashFlowQuery = useFinanceCashFlow(params);
  const pnlQuery = useFinanceProfitLoss(params);
  const activeQuery = isCashFlow ? cashFlowQuery : pnlQuery;
  const data = activeQuery.data;

  async function handleExport(format) {
    try {
      await financeService.exportReport({
        reportType: isCashFlow ? 'CASH_FLOW' : 'PROFIT_LOSS',
        ...params,
        format,
      });
    } catch (err) {
      toast.error({ title: 'Export failed', description: err?.message });
    }
  }

  return (
    <div className="space-y-6">
      <FinancePageHeader
        title={isCashFlow ? 'Cash Flow Statement' : 'Profit & Loss (P&L) Statement'}
        pageLabel={isCashFlow ? 'Cash Flow' : 'Profit & Loss'}
        subtitle={
          isCashFlow
            ? 'Actual cash inflows and outflows across Bank, Cash, and Payment Gateway accounts.'
            : 'Accrual-basis recognized revenue minus recognized business expenses across all categories.'
        }
      />

      <FinancePeriodToolbar
        period={period}
        onPeriodChange={setPeriod}
        startDate={startDate}
        onStartDateChange={setStartDate}
        endDate={endDate}
        onEndDateChange={setEndDate}
        loading={activeQuery.isFetching}
        onRefresh={() => activeQuery.refetch()}
        onExportPdf={() => handleExport('PDF')}
        onExportExcel={() => handleExport('EXCEL')}
      />

      {activeQuery.isError ? (
        <ErrorState title="Unable to load statement" message={activeQuery.error?.message} onRetry={() => activeQuery.refetch()} />
      ) : null}

      {data && isCashFlow ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card><CardContent className="p-4"><p className="text-xs text-ink-muted">Total Cash Inflows</p><p className="mt-1 text-xl font-bold text-emerald-700">{formatInr(data.cashInflows)}</p></CardContent></Card>
            <Card><CardContent className="p-4"><p className="text-xs text-ink-muted">Total Cash Outflows</p><p className="mt-1 text-xl font-bold text-rose-700">{formatInr(data.totalOutflows)}</p></CardContent></Card>
            <Card><CardContent className="p-4"><p className="text-xs text-ink-muted">Net Cash Flow</p><p className="mt-1 text-xl font-bold text-navy-950">{formatInr(data.netCashFlow)}</p></CardContent></Card>
            <Card><CardContent className="p-4"><p className="text-xs text-ink-muted">Closing Cash Balance</p><p className="mt-1 text-xl font-bold text-brand-blue">{formatInr(data.closingAvailableCashBalance)}</p></CardContent></Card>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Card><CardContent className="p-4"><p className="text-xs text-ink-muted">Expense Payments</p><p className="mt-1 text-lg font-semibold text-navy-950">{formatInr(data.expenseOutflows)}</p></CardContent></Card>
            <Card><CardContent className="p-4"><p className="text-xs text-ink-muted">Payroll Disbursements</p><p className="mt-1 text-lg font-semibold text-navy-950">{formatInr(data.payrollOutflows)}</p></CardContent></Card>
            <Card><CardContent className="p-4"><p className="text-xs text-ink-muted">Client Refunds</p><p className="mt-1 text-lg font-semibold text-rose-700">{formatInr(data.refundOutflows)}</p></CardContent></Card>
          </div>
          <Card>
            <CardHeader><CardTitle>6-Month Cash Flow Breakdown</CardTitle><CardDescription>{(data.monthlySeries || []).length} monthly buckets</CardDescription></CardHeader>
            <CardContent className="space-y-2">
              {(data.monthlySeries || []).map((m) => (
                <div key={m.label} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-surface-border px-3 py-2 text-sm">
                  <span className="font-semibold text-navy-950">{m.label}</span>
                  <div className="flex flex-wrap items-center gap-4 text-xs">
                    <span className="text-emerald-700">Cash In: <strong>{formatInr(m.cashIn)}</strong></span>
                    <span className="text-rose-700">Cash Out: <strong>{formatInr(m.cashOut)}</strong></span>
                    <Badge variant={statusBadgeVariant(Number(m.cashIn) - Number(m.cashOut) >= 0 ? 'PAID' : 'REJECTED')}>
                      Net: {formatInr(Number(m.cashIn || 0) - Number(m.cashOut || 0))}
                    </Badge>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </>
      ) : null}

      {data && !isCashFlow ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card><CardContent className="p-4"><p className="text-xs text-ink-muted">Recognized Revenue</p><p className="mt-1 text-xl font-bold text-brand-blue">{formatInr(data.recognizedRevenue)}</p></CardContent></Card>
            <Card><CardContent className="p-4"><p className="text-xs text-ink-muted">Recognized Expenses</p><p className="mt-1 text-xl font-bold text-rose-700">{formatInr(data.totalExpenses)}</p></CardContent></Card>
            <Card><CardContent className="p-4"><p className="text-xs text-ink-muted">Net Profit / Loss</p><p className={`mt-1 text-xl font-bold ${Number(data.signedNetProfitLoss) >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>{formatInr(data.signedNetProfitLoss)}</p></CardContent></Card>
            <Card><CardContent className="p-4"><p className="text-xs text-ink-muted">Actual Available Cash (Reference)</p><p className="mt-1 text-xl font-bold text-navy-950">{formatInr(data.actualCashBalance)}</p></CardContent></Card>
          </div>
          <Card>
            <CardHeader><CardTitle>Expense Breakdown in Statement Period</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {(data.expenseBreakdown || []).map((row) => (
                <div key={row.categoryCode} className="flex items-center justify-between rounded-lg border border-surface-border px-3 py-2 text-sm">
                  <span className="font-medium text-navy-950">{row.label}</span>
                  <span className="font-semibold text-navy-950">{formatInr(row.amount)} ({row.sharePercent}%)</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </>
      ) : null}
    </div>
  );
}
