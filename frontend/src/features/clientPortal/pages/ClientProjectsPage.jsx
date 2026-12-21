import * as React from 'react';
import { Link } from 'react-router-dom';
import { FolderKanban, Search } from 'lucide-react';
import { ErrorState } from '@/components/feedback/ErrorState';
import { DataTable } from '@/components/tables/DataTable';
import { Pagination } from '@/components/tables/Pagination';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select';
import { ClientBoundaryNotice } from '@/features/clientPortal/components/ClientBoundaryNotice';
import { useClientProjects } from '@/features/clientPortal/hooks/useClientPortalQueries';
import {
  API_CONTRACT_PENDING_CODE,
  DEFAULT_CLIENT_PAGE_SIZE,
} from '@/features/clientPortal/services/clientPortalService';
import {
  formatProjectCurrency,
  formatProjectDateRange,
  getProjectStatusMeta,
  PROJECT_STATUSES,
} from '@/features/projects/constants/projectVocabulary';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

/**
 * Client Projects & Milestones directory (`/client/projects`).
 * Displays only projects explicitly scoped to the signed-in client account.
 */
export function ClientProjectsPage() {
  useDocumentTitle('Projects & Milestones');

  const [organizationId, setOrganizationId] = React.useState('ALL');
  const [search, setSearch] = React.useState('');
  const [status, setStatus] = React.useState('ALL');
  const [page, setPage] = React.useState(1);

  const projectsQuery = useClientProjects({
    organizationId,
    search,
    status,
    page,
    pageSize: DEFAULT_CLIENT_PAGE_SIZE,
  });

  const data = projectsQuery.data;
  const projects = data?.items || [];
  const organizations = data?.organizations || [];
  const pagination = data?.pagination || {
    page: 1,
    pageSize: DEFAULT_CLIENT_PAGE_SIZE,
    totalItems: 0,
    totalPages: 1,
  };
  const isContractPending = projectsQuery.error?.code === API_CONTRACT_PENDING_CODE;

  const columns = [
    {
      key: 'name',
      header: 'Project',
      render: (row) => (
        <div className="space-y-0.5">
          <Link
            to={`/client/projects/${row.id}`}
            className="font-semibold text-brand-blue hover:text-navy-800 hover:underline"
          >
            {row.name}
          </Link>
          <p className="text-xs text-ink-muted">
            {row.code ? `${row.code} · ` : ''}
            {row.organizationName}
          </p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => {
        const meta = getProjectStatusMeta(row.status);
        return <Badge variant={meta.variant}>{meta.label}</Badge>;
      },
    },
    {
      key: 'schedule',
      header: 'Target Schedule',
      render: (row) => (
        <span className="text-xs text-ink-muted">
          {formatProjectDateRange(row.startDate, row.targetEndDate)}
        </span>
      ),
    },
    {
      key: 'milestones',
      header: 'Milestones',
      render: (row) => (
        <span className="text-xs font-medium text-ink-primary">
          {typeof row.milestonesCount === 'number'
            ? `${row.completedMilestonesCount ?? 0}/${row.milestonesCount} completed`
            : row.currentMilestoneTitle || '—'}
        </span>
      ),
    },
    {
      key: 'budget',
      header: 'Budget & Balance',
      render: (row) => {
        if (row.budgetAmount == null && row.paidAmount == null) {
          return <span className="text-xs text-ink-muted">—</span>;
        }
        return (
          <div className="space-y-1 text-xs">
            <p className="font-semibold text-navy-950">
              {row.budgetAmount != null
                ? formatProjectCurrency(row.budgetAmount, row.currency)
                : '—'}
            </p>
            {Number(row.advancePaidAmount) > 0 ? (
              <p className="text-emerald-700">
                Advance Paid: {formatProjectCurrency(row.advancePaidAmount, row.currency)}
              </p>
            ) : (
              <p className="text-emerald-700">
                Paid: {formatProjectCurrency(row.paidAmount ?? 0, row.currency)}
              </p>
            )}
            {row.remainingAmount != null ? (
              <p
                className={
                  Number(row.remainingAmount) > 0 ? 'font-medium text-amber-700' : 'text-ink-muted'
                }
              >
                Remaining Due: {formatProjectCurrency(row.remainingAmount, row.currency)}
              </p>
            ) : null}
            {Number(row.remainingAmount) > 0 ? (
              <Link
                to={`/client/billing?tab=invoices&projectId=${row.id}`}
                className="inline-block font-semibold text-brand-blue hover:underline"
              >
                Pay Remaining →
              </Link>
            ) : null}
          </div>
        );
      },
    },
    {
      key: 'progressPercent',
      header: 'Progress',
      render: (row) => (
        <span className="text-xs font-semibold text-navy-950">
          {typeof row.progressPercent === 'number' ? `${row.progressPercent}%` : '—'}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-none border border-surface-border border-t-2 border-t-navy-950 bg-surface-white p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="success" icon={FolderKanban}>
              Client-Visible Workspace
            </Badge>
            <Badge variant="neutral">Projects &amp; Milestones</Badge>
          </div>
          <h1 className="type-page-title">Projects &amp; Milestones</h1>
          <p className="max-w-2xl text-sm text-ink-muted">
            Track client-approved project timelines, milestone completion, and shared deliverables.
          </p>
        </div>

        <Button variant="outline" size="sm" asChild>
          <Link to="/client">Back to Dashboard</Link>
        </Button>
      </div>

      <ClientBoundaryNotice />

      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="text-base">Filter Projects</CardTitle>
          <CardDescription>
            Filter your engagements by organization, keyword, or project status.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            <div className="space-y-1.5 md:col-span-2">
              <Label htmlFor="client-projects-search">Search Projects</Label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                  aria-hidden="true"
                />
                <Input
                  id="client-projects-search"
                  type="search"
                  placeholder="Search by project name, code, or organization..."
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                  className="pl-9"
                />
              </div>
            </div>

            {organizations.length > 1 ? (
              <div className="space-y-1.5">
                <Label htmlFor="client-projects-org">Organization</Label>
                <Select
                  value={organizationId}
                  onValueChange={(value) => {
                    setOrganizationId(value);
                    setPage(1);
                  }}
                >
                  <SelectTrigger id="client-projects-org" aria-label="Filter by organization">
                    <SelectValue placeholder="All organizations" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All organizations</SelectItem>
                    {organizations.map((org) => (
                      <SelectItem key={org.id} value={org.id}>
                        {org.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="client-projects-status">Status</Label>
              <Select
                value={status}
                onValueChange={(value) => {
                  setStatus(value);
                  setPage(1);
                }}
              >
                <SelectTrigger id="client-projects-status" aria-label="Filter projects by status">
                  <SelectValue placeholder="All statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All statuses</SelectItem>
                  {PROJECT_STATUSES.map((item) => (
                    <SelectItem key={item} value={item}>
                      {getProjectStatusMeta(item).label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {search || status !== 'ALL' || organizationId !== 'ALL' ? (
            <div className="mt-4 flex justify-end">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setOrganizationId('ALL');
                  setSearch('');
                  setStatus('ALL');
                  setPage(1);
                }}
              >
                Clear filters
              </Button>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {isContractPending ? (
        <ErrorState
          title="Client Projects API Contract Pending"
          description={projectsQuery.error.message}
          onRetry={() => projectsQuery.refetch()}
        />
      ) : (
        <div className="space-y-4">
          <DataTable
            columns={columns}
            data={projects}
            caption="Client-visible projects"
            isLoading={projectsQuery.isLoading}
            error={projectsQuery.error}
            onRetry={() => projectsQuery.refetch()}
            emptyTitle="No client projects found"
            emptyDescription="No client-visible projects matched your current filters."
          />

          {!projectsQuery.isLoading && !projectsQuery.error && projects.length > 0 ? (
            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              onPageChange={(nextPage) => setPage(nextPage)}
            />
          ) : null}
        </div>
      )}
    </div>
  );
}
