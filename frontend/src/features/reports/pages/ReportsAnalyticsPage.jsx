import * as React from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  Calendar,
  Clock,
  Download,
  RefreshCw,
  Table2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ChartContainer } from '@/components/charts/ChartContainer';
import { Alert } from '@/components/feedback/Alert';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { useToast } from '@/components/feedback/ToastProvider';
import { DataTable } from '@/components/tables/DataTable';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Skeleton } from '@/components/ui/Skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs';
import {
  useAdminReport,
  useExportAdminReportMutation,
} from '@/features/reports/hooks/useReportsQueries';
import {
  API_CONTRACT_PENDING_CODE,
  DEFAULT_REPORT_DATE_RANGE,
  DEFAULT_REPORT_DOMAIN,
  REPORT_DATE_RANGES,
  REPORT_DOMAINS,
} from '@/features/reports/services/reportsService';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

function formatFreshnessTimestamp(isoString) {
  if (!isoString) return 'Unavailable';
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return isoString;
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(parsed);
}

function ReportsSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading report metrics"
      data-testid="reports-loading"
      className="space-y-6"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, idx) => (
          <Card key={idx}>
            <CardHeader className="space-y-2 pb-2">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-8 w-24" />
            </CardHeader>
            <CardContent className="space-y-2">
              <Skeleton className="h-3.5 w-40" />
              <Skeleton className="h-3 w-24" />
            </CardContent>
          </Card>
        ))}
      </div>
      <ChartContainer
        title="Report Visualization"
        description="Loading server-sourced series..."
        isLoading
        height={300}
      />
    </div>
  );
}

function MetricCard({ metric }) {
  const TrendIcon =
    metric.trendDirection === 'up'
      ? TrendingUp
      : metric.trendDirection === 'down'
        ? TrendingDown
        : null;

  return (
    <Card>
      <CardHeader className="space-y-1.5 pb-2">
        <span className="text-xs font-semibold font-mono text-ink-muted">
          {metric.label}
        </span>
        <p className="text-2xl font-bold tracking-tight text-navy-950">{metric.displayValue}</p>
      </CardHeader>
      <CardContent className="space-y-1.5">
        {metric.detail ? <p className="text-xs text-ink-muted">{metric.detail}</p> : null}
        {metric.deltaLabel ? (
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-navy-800">
            {TrendIcon ? <TrendIcon className="h-3.5 w-3.5" aria-hidden="true" /> : null}
            <span>{metric.deltaLabel}</span>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

/**
 * Admin Reports & Analytics page (`/admin/reports`).
 * Displays server-sourced domain reports across Sales, Enquiry, Project, Task, Support, and Finance,
 * with date filters, source period & data freshness metadata, chart/table views, and capability-gated export.
 */
export function ReportsAnalyticsPage() {
  useDocumentTitle('Reports & Analytics');
  const { toast } = useToast();

  const [domain, setDomain] = React.useState(DEFAULT_REPORT_DOMAIN);
  const [dateRange, setDateRange] = React.useState(DEFAULT_REPORT_DATE_RANGE);
  const [customStartInput, setCustomStartInput] = React.useState('2026-02-01');
  const [customEndInput, setCustomEndInput] = React.useState('2026-03-01');
  const [appliedStartDate, setAppliedStartDate] = React.useState('2026-02-01');
  const [appliedEndDate, setAppliedEndDate] = React.useState('2026-03-01');
  const [viewMode, setViewMode] = React.useState('BOTH');

  const activeDomainMeta = REPORT_DOMAINS.find((item) => item.id === domain) || REPORT_DOMAINS[0];

  const reportQuery = useAdminReport({
    domain,
    dateRange,
    startDate: dateRange === 'custom' ? appliedStartDate : '',
    endDate: dateRange === 'custom' ? appliedEndDate : '',
  });

  const exportMutation = useExportAdminReportMutation({
    onSuccess: (result) => {
      toast({
        title: 'Report export ready',
        description: `${result.fileName} (${result.format})`,
        variant: 'success',
      });
    },
    onError: (error) => {
      toast({
        title: 'Export unavailable',
        description: error?.message || 'Unable to export the selected report.',
        variant: 'error',
      });
    },
  });

  const data = reportQuery.data;
  const isContractPending = reportQuery.error?.code === API_CONTRACT_PENDING_CODE;
  const canExport = Boolean(data && data.capabilities?.canExport === true);
  const freshnessIso = data?.refreshedAt || data?.generatedAt || '';

  const handleApplyCustomRange = (event) => {
    event.preventDefault();
    setAppliedStartDate(customStartInput);
    setAppliedEndDate(customEndInput);
  };

  const handleExport = () => {
    if (!canExport || !data) return;
    exportMutation.mutate({
      domain,
      dateRange,
      startDate: dateRange === 'custom' ? appliedStartDate : '',
      endDate: dateRange === 'custom' ? appliedEndDate : '',
      format: data.capabilities.exportFormats?.[0] || 'CSV',
      capabilities: data.capabilities,
    });
  };

  const showChart = viewMode === 'BOTH' || viewMode === 'CHART';
  const showTable = viewMode === 'BOTH' || viewMode === 'TABLE';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-none border border-surface-border border-t-2 border-t-navy-950 bg-surface-white p-5 lg:flex-row lg:items-center lg:justify-between lg:p-6">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="internal" icon={BarChart3}>
              Internal Staff
            </Badge>
            <Badge variant="info">Phase 9 Analytics</Badge>
            {data ? (
              <Badge variant={canExport ? 'success' : 'neutral'}>
                {canExport ? 'Export Enabled' : 'Export Unavailable'}
              </Badge>
            ) : null}
          </div>
          <h1 className="type-page-title">Reports & Analytics</h1>
          <p className="max-w-2xl text-sm text-ink-muted">
            Server-sourced operational reporting across Sales, Enquiry, Project, Task, Support, and
            Finance domains. All figures reflect backend calculations for the selected source
            period.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => reportQuery.refetch()}
            disabled={reportQuery.isFetching}
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Refresh</span>
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={!canExport || exportMutation.isPending}
            onClick={handleExport}
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>
              {exportMutation.isPending
                ? 'Exporting...'
                : `Export ${data?.capabilities?.exportFormats?.[0] || 'Report'}`}
            </span>
          </Button>
          <Button variant="outline" size="sm" asChild>
            <Link to="/admin">Dashboard</Link>
          </Button>
        </div>
      </div>

      {data && !canExport ? (
        <Alert variant="info" title="Report Export Unavailable">
          {data.capabilities?.exportDisabledReason ||
            'Export controls are disabled because backend capabilities.canExport is not enabled for this report.'}
        </Alert>
      ) : null}

      {exportMutation.isError ? (
        <Alert variant="error" title="Export Failed">
          {exportMutation.error?.message}
        </Alert>
      ) : null}

      <Tabs
        value={domain}
        onValueChange={(nextDomain) => {
          setDomain(nextDomain);
        }}
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <TabsList aria-label="Report domains" className="w-full justify-start lg:w-auto">
            {REPORT_DOMAINS.map((item) => (
              <TabsTrigger key={item.id} value={item.id}>
                {item.label}
              </TabsTrigger>
            ))}
          </TabsList>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted">
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Date range</span>
            </span>
            <div
              role="group"
              aria-label="Report date range filter"
              className="inline-flex flex-wrap items-center gap-1 rounded-md border border-surface-border bg-surface-white p-1"
            >
              {REPORT_DATE_RANGES.map((option) => {
                const isActive = dateRange === option.value;
                return (
                  <Button
                    key={option.value}
                    type="button"
                    size="sm"
                    variant={isActive ? 'primary' : 'ghost'}
                    aria-pressed={isActive}
                    onClick={() => setDateRange(option.value)}
                  >
                    {option.label}
                  </Button>
                );
              })}
            </div>
          </div>
        </div>

        {dateRange === 'custom' ? (
          <form
            onSubmit={handleApplyCustomRange}
            className="mt-3 flex flex-col gap-3 rounded-none border border-surface-border bg-surface-white p-4 sm:flex-row sm:items-end"
          >
            <div className="space-y-1.5">
              <Label htmlFor="report-start-date">Start date</Label>
              <Input
                id="report-start-date"
                type="date"
                value={customStartInput}
                onChange={(event) => setCustomStartInput(event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="report-end-date">End date</Label>
              <Input
                id="report-end-date"
                type="date"
                value={customEndInput}
                onChange={(event) => setCustomEndInput(event.target.value)}
              />
            </div>
            <Button type="submit" size="sm" variant="outline">
              Apply range
            </Button>
          </form>
        ) : null}

        {REPORT_DOMAINS.map((item) => (
          <TabsContent key={item.id} value={item.id} className="mt-4 space-y-6">
            {reportQuery.isLoading ? (
              <ReportsSkeleton />
            ) : isContractPending ? (
              <ErrorState
                title="Reports API Contract Pending"
                description={reportQuery.error.message}
                onRetry={() => reportQuery.refetch()}
                retryLabel="Retry"
              />
            ) : reportQuery.isError ? (
              <ErrorState
                title="Unable to load report"
                description={
                  reportQuery.error?.message ||
                  'We could not retrieve report metrics for the selected domain.'
                }
                onRetry={() => reportQuery.refetch()}
                retryLabel="Retry"
              />
            ) : !data || data.isEmpty ? (
              <EmptyState
                title={`No ${activeDomainMeta.label} report data`}
                description="No server-sourced metrics or summary rows were returned for this period."
                action={
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => reportQuery.refetch()}
                  >
                    <RefreshCw className="h-4 w-4" aria-hidden="true" />
                    <span>Retry</span>
                  </Button>
                }
              />
            ) : (
              <div className="space-y-6">
                <div className="flex flex-col gap-3 rounded-none border border-surface-border bg-surface-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-ink-muted">
                    <div>
                      <span className="font-semibold text-navy-950">Source period: </span>
                      <span data-testid="report-source-period">{data.sourcePeriod.label}</span>
                    </div>
                    <div className="inline-flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-brand-blue" aria-hidden="true" />
                      <span className="font-semibold text-navy-950">Data freshness: </span>
                      {freshnessIso ? (
                        <time dateTime={freshnessIso} data-testid="report-freshness">
                          {formatFreshnessTimestamp(freshnessIso)}
                        </time>
                      ) : (
                        <span data-testid="report-freshness">Unavailable</span>
                      )}
                    </div>
                  </div>

                  <div
                    role="group"
                    aria-label="Report display mode"
                    className="inline-flex items-center gap-1 rounded-md border border-surface-border bg-surface-canvas p-1"
                  >
                    <Button
                      type="button"
                      size="sm"
                      variant={viewMode === 'BOTH' ? 'primary' : 'ghost'}
                      aria-pressed={viewMode === 'BOTH'}
                      onClick={() => setViewMode('BOTH')}
                    >
                      Chart & Table
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={viewMode === 'CHART' ? 'primary' : 'ghost'}
                      aria-pressed={viewMode === 'CHART'}
                      onClick={() => setViewMode('CHART')}
                    >
                      <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Chart</span>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={viewMode === 'TABLE' ? 'primary' : 'ghost'}
                      aria-pressed={viewMode === 'TABLE'}
                      onClick={() => setViewMode('TABLE')}
                    >
                      <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Table</span>
                    </Button>
                  </div>
                </div>

                {data.summaryMetrics.length > 0 ? (
                  <div
                    className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
                    data-testid="report-kpi-grid"
                  >
                    {data.summaryMetrics.map((metric) => (
                      <MetricCard key={metric.key} metric={metric} />
                    ))}
                  </div>
                ) : null}

                {showChart ? (
                  <div className="space-y-2">
                    <ChartContainer
                      title={data.domainTitle}
                      description={data.domainDescription}
                      isEmpty={data.chartData.length === 0 || data.series.length === 0}
                      height={300}
                      ariaLabel={data.accessibleSummary}
                    >
                      {data.chartType === 'bar' ? (
                        <BarChart
                          data={data.chartData}
                          margin={{ top: 10, right: 16, left: 0, bottom: 0 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                          <XAxis dataKey="period" tick={{ fill: '#64748B', fontSize: 12 }} />
                          <YAxis allowDecimals={false} tick={{ fill: '#64748B', fontSize: 12 }} />
                          <Tooltip />
                          <Legend />
                          {data.series.map((seriesItem) => (
                            <Bar
                              key={seriesItem.key}
                              dataKey={seriesItem.key}
                              name={seriesItem.label}
                              fill={seriesItem.color}
                              radius={[4, 4, 0, 0]}
                            />
                          ))}
                        </BarChart>
                      ) : (
                        <AreaChart
                          data={data.chartData}
                          margin={{ top: 10, right: 16, left: 0, bottom: 0 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                          <XAxis dataKey="period" tick={{ fill: '#64748B', fontSize: 12 }} />
                          <YAxis allowDecimals={false} tick={{ fill: '#64748B', fontSize: 12 }} />
                          <Tooltip />
                          <Legend />
                          {data.series.map((seriesItem) => (
                            <Area
                              key={seriesItem.key}
                              type="monotone"
                              dataKey={seriesItem.key}
                              name={seriesItem.label}
                              stroke={seriesItem.color}
                              fill={seriesItem.color}
                              fillOpacity={0.14}
                              strokeWidth={2}
                            />
                          ))}
                        </AreaChart>
                      )}
                    </ChartContainer>
                    <p
                      className="rounded-md border border-surface-border bg-surface-canvas px-4 py-2.5 text-xs text-ink-muted"
                      data-testid="report-accessible-summary"
                    >
                      <span className="font-semibold text-navy-950">Accessible summary: </span>
                      {data.accessibleSummary}
                    </p>
                  </div>
                ) : null}

                {showTable ? (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">
                        {data.domainTitle} — Summary Table
                      </CardTitle>
                      <CardDescription>
                        Tabular breakdown for {data.sourcePeriod.label}.
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <DataTable
                        caption={`${data.domainTitle} summary table for ${data.sourcePeriod.label}`}
                        columns={data.tableColumns}
                        data={data.tableRows}
                        emptyTitle="No summary rows"
                        emptyDescription="No breakdown rows were returned for this report."
                      />
                    </CardContent>
                  </Card>
                ) : null}
              </div>
            )}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
