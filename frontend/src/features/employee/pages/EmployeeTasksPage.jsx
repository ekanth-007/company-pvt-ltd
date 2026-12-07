import * as React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, CheckSquare, OctagonAlert, Search } from 'lucide-react';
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
import { useEmployeeTasks } from '@/features/employee/hooks/useEmployeeQueries';
import {
  API_CONTRACT_PENDING_CODE,
  DEFAULT_EMPLOYEE_PAGE_SIZE,
} from '@/features/employee/services/employeeService';
import {
  formatTaskDate,
  getTaskPriorityMeta,
  getTaskStatusMeta,
  isTaskBlocked,
  isTaskOverdue,
  TASK_PRIORITIES,
  TASK_STATUSES,
} from '@/features/tasks/constants/taskVocabulary';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

/**
 * Employee My Tasks list page (`/employee/tasks`).
 */
export function EmployeeTasksPage() {
  useDocumentTitle('My Tasks');

  const [search, setSearch] = React.useState('');
  const [status, setStatus] = React.useState('ALL');
  const [priority, setPriority] = React.useState('ALL');
  const [overdueOnly, setOverdueOnly] = React.useState(false);
  const [blockedOnly, setBlockedOnly] = React.useState(false);
  const [page, setPage] = React.useState(1);

  const tasksQuery = useEmployeeTasks({
    search,
    status,
    priority,
    overdueOnly,
    blockedOnly,
    page,
    pageSize: DEFAULT_EMPLOYEE_PAGE_SIZE,
  });

  const data = tasksQuery.data;
  const tasks = data?.items || [];
  const pagination = data?.pagination || {
    page: 1,
    pageSize: DEFAULT_EMPLOYEE_PAGE_SIZE,
    totalItems: 0,
    totalPages: 1,
  };
  const summary = data?.summary;
  const isContractPending = tasksQuery.error?.code === API_CONTRACT_PENDING_CODE;

  const columns = [
    {
      key: 'title',
      header: 'Task',
      render: (row) => (
        <div className="space-y-1">
          <Link
            to={`/employee/tasks/${row.id}`}
            className="font-semibold text-brand-blue hover:text-navy-800 hover:underline"
          >
            {row.title}
          </Link>
          <p className="text-xs text-ink-muted">{row.projectName || 'Assigned Task'}</p>
        </div>
      ),
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (row) => {
        const meta = getTaskPriorityMeta(row.priority);
        return <Badge variant={meta.variant}>{meta.label}</Badge>;
      },
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => {
        const meta = getTaskStatusMeta(row.status);
        return (
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant={meta.variant}>{meta.label}</Badge>
            {isTaskBlocked(row) ? (
              <Badge variant="danger" icon={OctagonAlert}>
                Blocked
              </Badge>
            ) : null}
          </div>
        );
      },
    },
    {
      key: 'dueDate',
      header: 'Due Date',
      render: (row) => {
        const overdue = isTaskOverdue(row);
        return (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-medium text-ink-primary">
              {formatTaskDate(row.dueDate)}
            </span>
            {overdue ? (
              <Badge variant="danger" icon={AlertTriangle}>
                Overdue
              </Badge>
            ) : null}
          </div>
        );
      },
    },
    {
      key: 'actions',
      header: 'Action',
      render: (row) => (
        <Button variant="outline" size="sm" asChild>
          <Link to={`/employee/tasks/${row.id}`}>Update / View</Link>
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-none border border-surface-border border-t-2 border-t-navy-950 bg-surface-white p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="info" icon={CheckSquare}>
              Employee Workspace
            </Badge>
            {summary ? (
              <>
                <Badge variant="neutral">Total: {summary.total}</Badge>
                <Badge variant={summary.overdueCount > 0 ? 'danger' : 'neutral'}>
                  Overdue: {summary.overdueCount}
                </Badge>
                <Badge variant={summary.blockedCount > 0 ? 'warning' : 'neutral'}>
                  Blocked: {summary.blockedCount}
                </Badge>
              </>
            ) : null}
          </div>
          <h1 className="type-page-title">My Tasks</h1>
          <p className="max-w-2xl text-sm text-ink-muted">
            Track your assigned tasks, filter by status or priority, and submit permitted status
            updates and comments.
          </p>
        </div>

        <Button variant="outline" size="sm" asChild>
          <Link to="/employee">Back to Dashboard</Link>
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="text-base">Task Filters</CardTitle>
          <CardDescription>Filter assigned tasks by keyword, status, or priority.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            <div className="space-y-1.5 md:col-span-2">
              <Label htmlFor="employee-tasks-search">Search My Tasks</Label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                  aria-hidden="true"
                />
                <Input
                  id="employee-tasks-search"
                  type="search"
                  placeholder="Search by task title, ID, or project..."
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
              <Label htmlFor="employee-tasks-status">Status</Label>
              <Select
                value={status}
                onValueChange={(value) => {
                  setStatus(value);
                  setPage(1);
                }}
              >
                <SelectTrigger id="employee-tasks-status" aria-label="Filter tasks by status">
                  <SelectValue placeholder="All statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All statuses</SelectItem>
                  {TASK_STATUSES.map((item) => (
                    <SelectItem key={item} value={item}>
                      {getTaskStatusMeta(item).label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="employee-tasks-priority">Priority</Label>
              <Select
                value={priority}
                onValueChange={(value) => {
                  setPriority(value);
                  setPage(1);
                }}
              >
                <SelectTrigger id="employee-tasks-priority" aria-label="Filter tasks by priority">
                  <SelectValue placeholder="All priorities" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All priorities</SelectItem>
                  {TASK_PRIORITIES.map((item) => (
                    <SelectItem key={item} value={item}>
                      {getTaskPriorityMeta(item).label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4">
              <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-ink-primary">
                <input
                  type="checkbox"
                  checked={overdueOnly}
                  onChange={(event) => {
                    setOverdueOnly(event.target.checked);
                    setPage(1);
                  }}
                  className="h-4 w-4 rounded border-surface-border text-brand-blue focus:ring-brand-blue"
                />
                <span>Overdue only</span>
              </label>

              <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-ink-primary">
                <input
                  type="checkbox"
                  checked={blockedOnly}
                  onChange={(event) => {
                    setBlockedOnly(event.target.checked);
                    setPage(1);
                  }}
                  className="h-4 w-4 rounded border-surface-border text-brand-blue focus:ring-brand-blue"
                />
                <span>Blocked only</span>
              </label>
            </div>

            {search || status !== 'ALL' || priority !== 'ALL' || overdueOnly || blockedOnly ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearch('');
                  setStatus('ALL');
                  setPriority('ALL');
                  setOverdueOnly(false);
                  setBlockedOnly(false);
                  setPage(1);
                }}
              >
                Clear filters
              </Button>
            ) : null}
          </div>
        </CardContent>
      </Card>

      {isContractPending ? (
        <ErrorState
          title="Employee Tasks API Contract Pending"
          description={tasksQuery.error.message}
          onRetry={() => tasksQuery.refetch()}
        />
      ) : (
        <div className="space-y-4">
          <DataTable
            columns={columns}
            data={tasks}
            caption="Assigned employee tasks"
            isLoading={tasksQuery.isLoading}
            error={tasksQuery.error}
            onRetry={() => tasksQuery.refetch()}
            emptyTitle="No matching tasks"
            emptyDescription="No assigned tasks matched your current filter selection."
          />

          {!tasksQuery.isLoading && !tasksQuery.error && tasks.length > 0 ? (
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
