import * as React from 'react';
import { Link } from 'react-router-dom';
import { WebsitePlanPricesCard } from '@/features/settings/components/WebsitePlanPricesCard';
import { AdminPaymentOverviewCard } from '@/features/payments/components/AdminPaymentOverviewCard';
import {
  Activity,
  ArrowRight,
  Bell,
  Briefcase,
  Calendar,
  FolderKanban,
  Inbox,
  LifeBuoy,
  RefreshCw,
  Settings,
  TrendingDown,
  TrendingUp,
  UserPlus,
} from 'lucide-react';
import { Area, AreaChart, CartesianGrid, Legend, Tooltip, XAxis, YAxis } from 'recharts';
import { ChartContainer } from '@/components/charts/ChartContainer';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { PortalShellBanner } from '@/features/dashboard/components/PortalShellBanner';
import { useAdminDashboard } from '@/features/dashboard/hooks/useAdminDashboard';
import {
  ADMIN_DASHBOARD_DATE_RANGES,
  DEFAULT_ADMIN_DASHBOARD_DATE_RANGE,
  getAdminDashboardConfig,
} from '@/features/dashboard/services/adminDashboardService';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import {
  ADMIN_NAV_ITEMS,
  getPortalNavigation,
  getPortalNotificationsPath,
  getPortalProfilePath,
} from '@/lib/constants/navigation';
import { PORTALS } from '@/lib/constants/roles';

const KPI_ICONS = {
  enquiries: Inbox,
  leads: UserPlus,
  pipelineValue: Briefcase,
  activeProjects: FolderKanban,
  supportWorkload: LifeBuoy,
};

function formatTimestamp(isoString) {
  if (!isoString) return '';
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return isoString;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(parsed);
}

function buildTrendAriaSummary(trends, trendSeries, dateRangeLabel) {
  if (!trends.length || !trendSeries.length) {
    return `No trend data available for ${dateRangeLabel}.`;
  }

  const latest = trends[trends.length - 1];
  const latestSummary = trendSeries
    .map((series) =>
      typeof latest[series.key] === 'number' ? `${series.label}: ${latest[series.key]}` : null
    )
    .filter(Boolean)
    .join(', ');

  return `Trend chart for ${dateRangeLabel} across ${trends.length} intervals. Latest interval (${latest.period}): ${latestSummary}.`;
}

function DashboardMetricsSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading dashboard metrics"
      className="space-y-6"
      data-testid="admin-dashboard-loading"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, idx) => (
          <Card key={idx}>
            <CardHeader className="space-y-2 pb-2">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-8 w-20" />
            </CardHeader>
            <CardContent className="space-y-2">
              <Skeleton className="h-3.5 w-36" />
              <Skeleton className="h-3 w-24" />
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <ChartContainer
            title="Operational Activity Trend"
            description="Loading trend series..."
            isLoading
            height={280}
          />
        </div>
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-36" />
            <Skeleton className="h-4 w-48" />
          </CardHeader>
          <CardContent className="space-y-3">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div key={idx} className="space-y-1.5 rounded-md border border-surface-border p-3">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function KpiCard({ kpi }) {
  const Icon = KPI_ICONS[kpi.key] || Activity;
  const TrendIcon =
    kpi.trendDirection === 'up' ? TrendingUp : kpi.trendDirection === 'down' ? TrendingDown : null;

  return (
    <Card className="flex flex-col justify-between">
      <CardHeader className="space-y-2 pb-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold font-mono text-ink-muted">
            {kpi.label}
          </span>
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-brand-blue/10 text-brand-blue">
            <Icon className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>
        <p className="text-2xl font-bold tracking-tight text-navy-950">{kpi.displayValue}</p>
      </CardHeader>

      <CardContent className="space-y-2 pb-4">
        {kpi.detail ? <p className="text-xs text-ink-muted">{kpi.detail}</p> : null}
        {kpi.deltaLabel ? (
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-navy-800">
            {TrendIcon ? <TrendIcon className="h-3.5 w-3.5" aria-hidden="true" /> : null}
            <span>{kpi.deltaLabel}</span>
          </div>
        ) : null}
      </CardContent>

      {kpi.to ? (
        <CardFooter className="py-3">
          <Link
            to={kpi.to}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-blue hover:text-navy-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2"
          >
            <span>View {kpi.label}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </CardFooter>
      ) : null}
    </Card>
  );
}

/**
 * Phase 4 Admin Dashboard (`/admin`).
 * Supports date range filtering, capability-driven KPI cards, Recharts trend chart,
 * recent activity feed, role-aware module navigation, and strict API/dev-fixture boundaries.
 */
export function AdminDashboardPage({ user = null, isLoading: isSessionLoading = false }) {
  useDocumentTitle('Admin Dashboard');

  const [dateRange, setDateRange] = React.useState(DEFAULT_ADMIN_DASHBOARD_DATE_RANGE);
  const { isConfigured } = getAdminDashboardConfig();

  const metricsQuery = useAdminDashboard({
    dateRange,
    enabled: !isSessionLoading,
  });

  const navItems = user ? getPortalNavigation(PORTALS.ADMIN, user) : ADMIN_NAV_ITEMS;
  const moduleItems = navItems.filter((item) => !item.end);

  const selectedRangeOption =
    ADMIN_DASHBOARD_DATE_RANGES.find((option) => option.value === dateRange) ||
    ADMIN_DASHBOARD_DATE_RANGES[1];

  const isContractPending =
    metricsQuery.error?.code === 'API_CONTRACT_PENDING' ||
    (!isConfigured && !metricsQuery.isSuccess && !metricsQuery.isError);

  const data = metricsQuery.data;
  const isMetricsLoading = isSessionLoading || metricsQuery.isPending;

  const trendAriaSummary = data
    ? buildTrendAriaSummary(data.trends, data.trendSeries, selectedRangeOption.label)
    : '';

  return (
    <div className="space-y-6">
      <PortalShellBanner
        title="Admin Dashboard"
        subtitle="Unified business operations overview across enquiries, CRM leads, pipeline value, active delivery projects, and support workload."
        portalBadge="Internal Staff"
        badgeVariant="internal"
        phaseBadge="Phase 4 Admin Dashboard"
        user={user}
        isLoading={isSessionLoading}
        boundaryTitle="Backend-Authoritative Access"
        boundaryMessage="Role-based navigation and dashboard views are usability controls only. The Spring Boot backend enforces authorization, scope, and financial calculations."
        boundaryVariant="info"
        apiReadinessTitle={isContractPending ? 'API Contract Pending' : undefined}
        apiReadinessMessage={
          isContractPending
            ? 'Configure VITE_ADMIN_DASHBOARD_ENDPOINT once the reporting contract is approved. No hardcoded production metrics are displayed.'
            : undefined
        }
        primaryAction={{
          label: 'Notifications',
          to: getPortalNotificationsPath(PORTALS.ADMIN),
          icon: Bell,
        }}
        secondaryAction={{
          label: 'Profile',
          to: getPortalProfilePath(PORTALS.ADMIN),
          icon: Settings,
        }}
      />

      <section aria-labelledby="admin-operations-heading" className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 id="admin-operations-heading" className="text-lg font-semibold text-navy-950">
              Operational Overview
            </h2>
            <p className="text-sm text-ink-muted">
              Server-sourced metrics for {selectedRangeOption.label.toLowerCase()}.
              {data?.generatedAt ? ` Updated ${formatTimestamp(data.generatedAt)}.` : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted">
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Period</span>
            </span>
            <div
              role="group"
              aria-label="Date range filter"
              className="inline-flex flex-wrap items-center gap-1 rounded-md border border-surface-border bg-surface-white p-1"
            >
              {ADMIN_DASHBOARD_DATE_RANGES.map((option) => {
                const isActive = dateRange === option.value;
                return (
                  <Button
                    key={option.value}
                    type="button"
                    size="sm"
                    variant={isActive ? 'primary' : 'ghost'}
                    aria-pressed={isActive}
                    disabled={isSessionLoading}
                    onClick={() => setDateRange(option.value)}
                  >
                    {option.label}
                  </Button>
                );
              })}
            </div>
          </div>
        </div>

        {isMetricsLoading ? (
          <DashboardMetricsSkeleton />
        ) : metricsQuery.isError ? (
          <ErrorState
            title={
              metricsQuery.error?.code === 'API_CONTRACT_PENDING'
                ? 'Dashboard metrics endpoint not connected'
                : 'Unable to load dashboard metrics'
            }
            description={
              metricsQuery.error?.message ||
              'We could not retrieve operational metrics for the selected date range.'
            }
            onRetry={() => metricsQuery.refetch()}
            retryLabel="Retry"
          />
        ) : data?.isEmpty ? (
          <EmptyState
            title="No dashboard metrics available"
            description="No enquiries, leads, pipeline, project, or support metrics were returned for the selected date range."
            action={
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => metricsQuery.refetch()}
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>Refresh</span>
              </Button>
            }
          />
        ) : (
          <div className="space-y-6">
            {data.kpis.length > 0 ? (
              <div
                className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5"
                data-testid="admin-kpi-grid"
              >
                {data.kpis.map((kpi) => (
                  <KpiCard key={kpi.key} kpi={kpi} />
                ))}
              </div>
            ) : null}

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
              <div className="xl:col-span-2 space-y-2">
                <ChartContainer
                  title="Operational Activity Trend"
                  description={`Enquiries, leads, and pipeline progression (${selectedRangeOption.label}).`}
                  isEmpty={data.trends.length === 0 || data.trendSeries.length === 0}
                  height={280}
                  ariaLabel={trendAriaSummary}
                >
                  <AreaChart data={data.trends} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="period" tick={{ fill: '#64748B', fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fill: '#64748B', fontSize: 12 }} />
                    <Tooltip />
                    <Legend />
                    {data.trendSeries.map((series) => (
                      <Area
                        key={series.key}
                        type="monotone"
                        dataKey={series.key}
                        name={series.label}
                        stroke={series.color}
                        fill={series.color}
                        fillOpacity={0.14}
                        strokeWidth={2}
                      />
                    ))}
                  </AreaChart>
                </ChartContainer>
                {data.trends.length > 0 && data.trendSeries.length > 0 ? (
                  <p className="sr-only" data-testid="trend-accessible-summary">
                    {trendAriaSummary}
                  </p>
                ) : null}
              </div>

              <Card className="flex flex-col">
                <CardHeader>
                  <CardTitle className="text-base">Recent Activity</CardTitle>
                  <CardDescription>
                    Latest CRM, delivery, and support events for {selectedRangeOption.label}.
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex-1">
                  {data.recentActivity.length === 0 ? (
                    <EmptyState
                      title="No recent activity"
                      description="No recent activity items were returned for this period."
                    />
                  ) : (
                    <ul className="space-y-3" aria-label="Recent activity feed">
                      {data.recentActivity.map((item) => (
                        <li
                          key={item.id}
                          className="rounded-none border border-surface-border bg-surface-canvas/50 p-3"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <Badge variant="info">{item.type}</Badge>
                            {item.status ? <Badge variant="neutral">{item.status}</Badge> : null}
                          </div>
                          <p className="mt-2 text-sm font-medium text-navy-950">{item.title}</p>
                          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
                            <span>{item.actor || 'System'}</span>
                            {item.timestamp ? (
                              <time dateTime={item.timestamp}>
                                {formatTimestamp(item.timestamp)}
                              </time>
                            ) : null}
                          </div>
                          {item.to ? (
                            <div className="mt-2">
                              <Link
                                to={item.to}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-blue hover:text-navy-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2"
                              >
                                <span>Inspect record</span>
                                <ArrowRight className="h-3 w-3" aria-hidden="true" />
                              </Link>
                            </div>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </section>

      <section aria-labelledby="admin-modules-heading" className="space-y-4">
        <div>
          <h2 id="admin-modules-heading" className="text-lg font-semibold text-navy-950">
            Admin Workspace Modules
          </h2>
          <p className="text-sm text-ink-muted">
            Role-aware quick navigation synchronized with Admin portal permissions.
          </p>
        </div>

        {isSessionLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <Card key={idx}>
                <CardHeader>
                  <Skeleton className="h-5 w-28" />
                  <Skeleton className="h-6 w-44" />
                  <Skeleton className="h-4 w-full" />
                </CardHeader>
                <CardFooter>
                  <Skeleton className="h-9 w-32" />
                </CardFooter>
              </Card>
            ))}
          </div>
        ) : moduleItems.length === 0 ? (
          <EmptyState
            title="No Admin modules assigned"
            description="Your current role or permission set does not include Admin portal modules."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {moduleItems.map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.id || item.to} className="flex flex-col justify-between">
                  <CardHeader className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-none border border-brand-blue/25 bg-brand-blue/10 text-brand-blue">
                        {Icon ? <Icon className="h-4 w-4" aria-hidden="true" /> : null}
                      </span>
                      {item.category ? <Badge variant="neutral">{item.category}</Badge> : null}
                    </div>
                    <CardTitle>{item.label}</CardTitle>
                    {item.description ? (
                      <CardDescription>{item.description}</CardDescription>
                    ) : null}
                  </CardHeader>
                  <CardFooter>
                    <Button variant="outline" size="sm" asChild className="w-full justify-between">
                      <Link to={item.to}>
                        <span>Open module</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </Button>
                  </CardFooter>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      <AdminPaymentOverviewCard />

      <WebsitePlanPricesCard />
    </div>
  );
}
