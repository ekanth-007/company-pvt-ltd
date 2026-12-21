import * as React from 'react';
import { ErrorState } from '@/components/feedback/ErrorState';
import { useToast } from '@/components/feedback/ToastProvider';
import { Badge } from '@/components/ui/Badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { FinancePageHeader } from '@/features/finance/components/FinancePageHeader';
import { FinancePeriodToolbar, financeSelectClass } from '@/features/finance/components/FinancePeriodToolbar';
import { useFinanceReport } from '@/features/finance/hooks/useFinanceQueries';
import { REPORT_TYPES, financeService } from '@/features/finance/services/financeService';
import { formatInr } from '@/features/finance/utils/financeFormat';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function FinanceReportsPage() {
  useDocumentTitle('Financial Reports • Finance & Accounts');
  const toast = useToast();
  const [reportType, setReportType] = React.useState('INCOME_STATEMENT');
  const [period, setPeriod] = React.useState('MONTHLY');
  const [startDate, setStartDate] = React.useState('');
  const [endDate, setEndDate] = React.useState('');

  const params = React.useMemo(
    () => (period === 'CUSTOM' ? { reportType, period, startDate, endDate } : { reportType, period }),
    [reportType, period, startDate, endDate]
  );

  const reportQuery = useFinanceReport(params);
  const report = reportQuery.data;

  async function handleExport(format) {
    try {
      await financeService.exportReport({ ...params, format });
    } catch (err) {
      toast.error({ title: `Unable to export ${format}`, description: err?.message });
    }
  }

  return (
    <div className="space-y-6">
      <FinancePageHeader
        title="Financial Reports & Exports"
        pageLabel="Financial Reports"
        subtitle="16 real-time database financial reports with Daily, Weekly, Monthly, Quarterly, Yearly, and Custom filtering plus PDF and Excel (.xlsx) downloads."
      />

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-surface-border bg-surface-white p-3 shadow-soft">
        <label className="text-xs font-semibold uppercase tracking-wide text-ink-muted" htmlFor="report-type-select">
          Report
        </label>
        <select
          id="report-type-select"
          value={reportType}
          onChange={(e) => setReportType(e.target.value)}
          className={financeSelectClass + ' min-w-[260px]'}
        >
          {REPORT_TYPES.map((r) => (
            <option key={r.value} value={r.value}>{r.label}</option>
          ))}
        </select>
      </div>

      <FinancePeriodToolbar
        period={period}
        onPeriodChange={setPeriod}
        startDate={startDate}
        onStartDateChange={setStartDate}
        endDate={endDate}
        onEndDateChange={setEndDate}
        loading={reportQuery.isFetching}
        onRefresh={() => reportQuery.refetch()}
        onExportPdf={() => handleExport('PDF')}
        onExportExcel={() => handleExport('EXCEL')}
      />

      {reportQuery.isError ? (
        <ErrorState title="Unable to generate report" message={reportQuery.error?.message} onRetry={() => reportQuery.refetch()} />
      ) : null}

      {report ? (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle>{report.title}</CardTitle>
                <CardDescription>
                  Window: {report.startDate} to {report.endDate} ({report.period})
                </CardDescription>
              </div>
              <Badge variant="info">{(report.rows || []).length} rows</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {report.summary ? (
              <div className="grid gap-3 rounded-lg border border-surface-border bg-surface-canvas p-3 sm:grid-cols-4 text-xs">
                <div><span className="text-ink-muted">Total Revenue:</span> <strong className="text-navy-950">{formatInr(report.summary.totalRevenue)}</strong></div>
                <div><span className="text-ink-muted">Money Received:</span> <strong className="text-emerald-700">{formatInr(report.summary.totalMoneyReceived)}</strong></div>
                <div><span className="text-ink-muted">Total Expenses:</span> <strong className="text-rose-700">{formatInr(report.summary.totalExpenses)}</strong></div>
                <div><span className="text-ink-muted">Cash Balance:</span> <strong className="text-brand-blue">{formatInr(report.summary.actualAvailableBalance)}</strong></div>
              </div>
            ) : null}

            <div className="overflow-x-auto rounded-lg border border-surface-border">
              <table className="w-full text-left text-sm">
                <thead className="bg-surface-canvas text-xs uppercase text-ink-muted">
                  <tr>
                    {(report.columns || []).map((col, idx) => (
                      <th key={idx} className="px-4 py-2.5 font-semibold">{col}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-border">
                  {(report.rows || []).length === 0 ? (
                    <tr>
                      <td colSpan={(report.columns || []).length || 1} className="px-4 py-6 text-center text-ink-muted">
                        No records matched the selected report period.
                      </td>
                    </tr>
                  ) : (
                    report.rows.map((row, rIdx) => (
                      <tr key={rIdx} className="hover:bg-surface-canvas/50">
                        {row.map((cell, cIdx) => (
                          <td key={cIdx} className="px-4 py-2.5 text-ink-primary">{cell}</td>
                        ))}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
