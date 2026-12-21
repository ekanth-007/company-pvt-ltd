import { Download, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { PERIOD_OPTIONS } from '@/features/finance/services/financeService';

export const financeSelectClass =
  'flex h-10 rounded-md border border-surface-border bg-surface-white px-3 py-2 text-sm text-ink-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue';

export function FinancePeriodToolbar({
  period,
  onPeriodChange,
  startDate,
  onStartDateChange,
  endDate,
  onEndDateChange,
  onRefresh,
  onExportPdf,
  onExportExcel,
  loading = false,
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-surface-border bg-surface-white p-3 shadow-soft">
      <select
        aria-label="Financial period filter"
        value={period}
        onChange={(e) => onPeriodChange(e.target.value)}
        className={financeSelectClass}
      >
        {PERIOD_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>

      {period === 'CUSTOM' ? (
        <>
          <Input
            type="date"
            aria-label="Start date"
            value={startDate}
            onChange={(e) => onStartDateChange(e.target.value)}
            className="w-40"
          />
          <Input
            type="date"
            aria-label="End date"
            value={endDate}
            onChange={(e) => onEndDateChange(e.target.value)}
            className="w-40"
          />
        </>
      ) : null}

      <div className="ml-auto flex flex-wrap items-center gap-2">
        {onRefresh ? (
          <Button type="button" variant="outline" size="sm" onClick={onRefresh} disabled={loading}>
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Refresh</span>
          </Button>
        ) : null}
        {onExportPdf ? (
          <Button type="button" variant="outline" size="sm" onClick={onExportPdf}>
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export PDF</span>
          </Button>
        ) : null}
        {onExportExcel ? (
          <Button type="button" variant="primary" size="sm" onClick={onExportExcel}>
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export Excel</span>
          </Button>
        ) : null}
      </div>
    </div>
  );
}
