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
import { useEmployeeProjects } from '@/features/employee/hooks/useEmployeeQueries';
import {
  API_CONTRACT_PENDING_CODE,
  DEFAULT_EMPLOYEE_PAGE_SIZE,
} from '@/features/employee/services/employeeService';
import {
  formatProjectDateRange,
  getProjectStatusMeta,
  PROJECT_STATUSES,
} from '@/features/projects/constants/projectVocabulary';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

/**
 * Employee My Projects list page (`/employee/projects`).
 * Displays only projects authorized for the signed-in employee account.
 */
export function EmployeeProjectsPage() {
  useDocumentTitle('My Projects');

  const [search, setSearch] = React.useState('');
  const [status, setStatus] = React.useState('ALL');
  const [page, setPage] = React.useState(1);

  const projectsQuery = useEmployeeProjects({
    search,
    status,
    page,
    pageSize: DEFAULT_EMPLOYEE_PAGE_SIZE,
  });

  const data = projectsQuery.data;
  const projects = data?.items || [];
  const pagination = data?.pagination || {
    page: 1,
    pageSize: DEFAULT_EMPLOYEE_PAGE_SIZE,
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
            to={`/employee/projects/${row.id}`}
            className="font-semibold text-brand-blue hover:text-navy-800 hover:underline"
          >
            {row.name}
          </Link>
          <p className="text-xs text-ink-muted">
            {row.code ? `${row.code} · ` : ''}
            {row.clientName || 'Internal Engagement'}
          </p>
        </div>
      ),
    },
    {
      key: 'roleOnProject',
      header: 'Your Role',
      render: (row) => <span className="text-sm text-ink-primary">{row.roleOnProject || '—'}</span>,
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
      header: 'Schedule',
      render: (row) => (
        <span className="text-xs text-ink-muted">
          {formatProjectDateRange(row.startDate, row.targetEndDate)}
        </span>
      ),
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
            <Badge variant="info" icon={FolderKanban}>
              Employee Workspace
            </Badge>
            <Badge variant="neutral">Assigned Projects</Badge>
          </div>
          <h1 className="type-page-title">My Projects</h1>
          <p className="max-w-2xl text-sm text-ink-muted">
            Delivery engagements assigned to your account with milestone progress and authorized
            documents.
          </p>
        </div>

        <Button variant="outline" size="sm" asChild>
          <Link to="/employee">Back to Dashboard</Link>
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="text-base">Project Filters</CardTitle>
          <CardDescription>Filter your assigned projects by keyword or status.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="space-y-1.5 md:col-span-2">
              <Label htmlFor="employee-projects-search">Search My Projects</Label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                  aria-hidden="true"
                />
                <Input
                  id="employee-projects-search"
                  type="search"
                  placeholder="Search by project name, code, client, or role..."
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                  className="pl-9"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="employee-projects-status">Status</Label>
              <Select
                value={status}
                onValueChange={(value) => {
                  setStatus(value);
                  setPage(1);
                }}
              >
                <SelectTrigger id="employee-projects-status" aria-label="Filter projects by status">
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

          {search || status !== 'ALL' ? (
            <div className="mt-4 flex justify-end">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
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
          title="Employee Projects API Contract Pending"
          description={projectsQuery.error.message}
          onRetry={() => projectsQuery.refetch()}
        />
      ) : (
        <div className="space-y-4">
          <DataTable
            columns={columns}
            data={projects}
            caption="Assigned employee projects"
            isLoading={projectsQuery.isLoading}
            error={projectsQuery.error}
            onRetry={() => projectsQuery.refetch()}
            emptyTitle="No assigned projects found"
            emptyDescription="No authorized projects matched your current filters."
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
