import * as React from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Columns3,
  List,
  OctagonAlert,
  Pencil,
  Plus,
  Search,
  UserPlus,
  X,
} from 'lucide-react';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { SuperAdminDeleteButton } from '@/components/feedback/SuperAdminDeleteButton';
import { useToast } from '@/components/feedback/ToastProvider';
import { DataTable } from '@/components/tables/DataTable';
import { Pagination } from '@/components/tables/Pagination';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Skeleton } from '@/components/ui/Skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs';
import { TaskCalendarView } from '@/features/tasks/components/TaskCalendarView';
import { TaskFormDialog } from '@/features/tasks/components/TaskFormDialog';
import { TaskKanbanBoard } from '@/features/tasks/components/TaskKanbanBoard';
import {
  formatTaskDate,
  getTaskPriorityMeta,
  getTaskStatusMeta,
  isTaskBlocked,
  isTaskOverdue,
  TASK_PRIORITIES,
  TASK_STATUSES,
} from '@/features/tasks/constants/taskVocabulary';
import {
  useDeleteTaskMutation,
  useReviewTaskMutation,
  useTaskReviewQueue,
  useTasksList,
  useUpdateTaskStatusMutation,
} from '@/features/tasks/hooks/useTaskQueries';
import {
  API_CONTRACT_PENDING_CODE,
  DEFAULT_TASKS_PAGE_SIZE,
} from '@/features/tasks/services/tasksService';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

const BOARD_PAGE_SIZE = 50;

const selectClassName =
  'flex h-10 w-full rounded-md border border-surface-border bg-surface-white px-3 py-2 text-sm text-ink-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-surface-canvas disabled:opacity-60';

function KanbanSkeleton() {
  return (
    <div
      className="grid gap-4 md:grid-cols-2 xl:grid-cols-3"
      aria-busy="true"
      aria-label="Loading tasks Kanban board"
    >
      {[0, 1, 2].map((col) => (
        <div
          key={col}
          className="space-y-3 rounded-none border border-surface-border bg-surface-white p-4"
        >
          <Skeleton className="h-6 w-28" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
      ))}
    </div>
  );
}

function CalendarSkeleton() {
  return (
    <div
      className="space-y-3 rounded-none border border-surface-border bg-surface-white p-4"
      aria-busy="true"
      aria-label="Loading tasks calendar"
    >
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

export function TasksWorkspacePage() {
  useDocumentTitle('Tasks Workspace');
  const { toast } = useToast();

  const [viewMode, setViewMode] = React.useState('list');
  const [search, setSearch] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState('ALL');
  const [priorityFilter, setPriorityFilter] = React.useState('ALL');
  const [assigneeFilter, setAssigneeFilter] = React.useState('ALL');
  const [blockedOnly, setBlockedOnly] = React.useState(false);
  const [overdueOnly, setOverdueOnly] = React.useState(false);
  const [page, setPage] = React.useState(1);

  const [dialogState, setDialogState] = React.useState({
    open: false,
    mode: 'create',
    task: null,
  });

  const activePageSize = viewMode === 'list' ? DEFAULT_TASKS_PAGE_SIZE : BOARD_PAGE_SIZE;
  const activePage = viewMode === 'list' ? page : 1;

  const { data, isLoading, error, refetch } = useTasksList({
    search,
    status: statusFilter,
    priority: priorityFilter,
    assignee: assigneeFilter,
    blockedOnly,
    overdueOnly,
    page: activePage,
    pageSize: activePageSize,
  });

  const statusMutation = useUpdateTaskStatusMutation({
    onSuccess: (result) => {
      const meta = getTaskStatusMeta(result.item?.status);
      toast({
        title: 'Task status updated',
        description: `${result.item?.title || 'Task'} moved to ${meta.label}.`,
        variant: 'success',
      });
    },
    onError: (err) => {
      toast({
        title: 'Could not update task status',
        description: err?.message || 'Status update failed.',
        variant: 'error',
      });
    },
  });
  const deleteTaskMutation = useDeleteTaskMutation();

  const tasks = data?.items || [];
  const assignees = data?.assignees || [];
  const capabilities = data?.capabilities || {
    canCreate: false,
    canEdit: false,
    canAssign: false,
    canChangeStatus: false,
    canComment: false,
  };

  const hasActiveFilters =
    Boolean(search.trim()) ||
    statusFilter !== 'ALL' ||
    priorityFilter !== 'ALL' ||
    assigneeFilter !== 'ALL' ||
    blockedOnly ||
    overdueOnly;

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('ALL');
    setPriorityFilter('ALL');
    setAssigneeFilter('ALL');
    setBlockedOnly(false);
    setOverdueOnly(false);
    setPage(1);
  };

  const handleStatusChange = React.useCallback(
    (task, nextStatus) => {
      if (!capabilities.canChangeStatus || !task?.id || !nextStatus || task.status === nextStatus) {
        return;
      }
      statusMutation.mutate({
        id: task.id,
        status: nextStatus,
      });
    },
    [capabilities.canChangeStatus, statusMutation]
  );

  const openCreateDialog = () => {
    if (!capabilities.canCreate) return;
    setDialogState({ open: true, mode: 'create', task: null });
  };

  const openEditDialog = React.useCallback(
    (task) => {
      if (!capabilities.canEdit) return;
      setDialogState({ open: true, mode: 'edit', task });
    },
    [capabilities.canEdit]
  );

  const openAssignDialog = React.useCallback(
    (task) => {
      if (!capabilities.canAssign) return;
      setDialogState({ open: true, mode: 'assign', task });
    },
    [capabilities.canAssign]
  );

  const columns = React.useMemo(
    () => [
      {
        key: 'title',
        header: 'Task',
        render: (row) => {
          const blocked = isTaskBlocked(row);
          const overdue = isTaskOverdue(row);
          return (
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <Link
                  to={`/admin/tasks/${row.id}`}
                  className="font-semibold text-navy-950 hover:text-brand-blue hover:underline"
                >
                  {row.title}
                </Link>
                {blocked ? (
                  <Badge variant="danger" icon={OctagonAlert}>
                    Blocked
                  </Badge>
                ) : null}
                {overdue ? (
                  <Badge variant="warning" icon={AlertTriangle}>
                    Overdue
                  </Badge>
                ) : null}
              </div>
              {row.projectName ? <p className="text-xs text-ink-muted">{row.projectName}</p> : null}
              {blocked && row.blockedReason ? (
                <p className="text-xs text-red-800">{row.blockedReason}</p>
              ) : null}
            </div>
          );
        },
      },
      {
        key: 'status',
        header: 'Status',
        render: (row) => {
          const meta = getTaskStatusMeta(row.status);
          return (
            <div className="space-y-1.5">
              <Badge variant={meta.variant}>{meta.label}</Badge>
              <div>
                <select
                  aria-label={`Change status for ${row.title}`}
                  value={row.status}
                  disabled={!capabilities.canChangeStatus || statusMutation.isPending}
                  onChange={(event) => handleStatusChange(row, event.target.value)}
                  className="h-8 rounded-md border border-surface-border bg-surface-white px-2 text-xs text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue disabled:cursor-not-allowed disabled:bg-surface-canvas disabled:opacity-60"
                >
                  {TASK_STATUSES.map((statusOption) => (
                    <option key={statusOption} value={statusOption}>
                      {getTaskStatusMeta(statusOption).label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          );
        },
      },
      {
        key: 'priority',
        header: 'Priority',
        render: (row) => {
          const priorityMeta = getTaskPriorityMeta(row.priority);
          return <Badge variant={priorityMeta.variant}>{priorityMeta.label}</Badge>;
        },
      },
      {
        key: 'assigneeName',
        header: 'Assignee',
        render: (row) => (
          <span className="text-sm text-ink-primary">{row.assigneeName || 'Unassigned'}</span>
        ),
      },
      {
        key: 'dueDate',
        header: 'Due Date',
        render: (row) => {
          const overdue = isTaskOverdue(row);
          return (
            <div className="space-y-0.5">
              <span className={overdue ? 'font-semibold text-amber-900' : 'text-ink-primary'}>
                {formatTaskDate(row.dueDate)}
              </span>
              {overdue ? <p className="text-[11px] font-medium text-amber-800">Past due</p> : null}
            </div>
          );
        },
      },
      {
        key: 'actions',
        header: 'Actions',
        render: (row) => (
          <div className="flex flex-wrap items-center gap-1.5">
            <Button asChild variant="outline" size="sm">
              <Link to={`/admin/tasks/${row.id}`}>View</Link>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!capabilities.canAssign}
              onClick={() => openAssignDialog(row)}
              aria-label={`Assign ${row.title}`}
            >
              <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!capabilities.canEdit}
              onClick={() => openEditDialog(row)}
              aria-label={`Edit ${row.title}`}
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
            <SuperAdminDeleteButton
              entityLabel="task"
              itemName={row.title}
              onConfirm={() => deleteTaskMutation.mutateAsync(row.id)}
            />
          </div>
        ),
      },
    ],
    [
      capabilities.canAssign,
      capabilities.canChangeStatus,
      capabilities.canEdit,
      deleteTaskMutation,
      handleStatusChange,
      openAssignDialog,
      openEditDialog,
      statusMutation.isPending,
    ]
  );

  const isPendingContract = error?.code === API_CONTRACT_PENDING_CODE;
  const blockedSummaryCount =
    data?.summary?.blockedCount ?? tasks.filter((item) => isTaskBlocked(item)).length;
  const overdueSummaryCount =
    data?.summary?.overdueCount ?? tasks.filter((item) => isTaskOverdue(item)).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="type-page-title">Tasks Workspace</h1>
          <p className="text-sm text-ink-muted">
            Coordinate delivery tasks across List, Kanban, and Calendar views. Actions and edits
            follow backend-returned permissions.
          </p>
        </div>

        <Button
          type="button"
          onClick={openCreateDialog}
          disabled={!capabilities.canCreate || Boolean(error)}
          title={
            capabilities.canCreate
              ? 'Create a new task'
              : 'Task creation requires backend create capability'
          }
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>New Task</span>
        </Button>
      </div>

      {!error && !isLoading ? (
        <div className="grid gap-3 sm:grid-cols-3" aria-label="Task workload summary">
          <Card>
            <CardContent className="flex items-center justify-between p-4">
              <div>
                <p className="text-xs font-semibold font-mono text-ink-muted">
                  Matching Tasks
                </p>
                <p className="mt-1 text-2xl font-bold text-navy-950">
                  {data?.total ?? tasks.length}
                </p>
              </div>
              <Badge variant="neutral">Total</Badge>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center justify-between p-4">
              <div>
                <p className="text-xs font-semibold font-mono text-ink-muted">
                  Blocked Tasks
                </p>
                <p className="mt-1 text-2xl font-bold text-red-900">{blockedSummaryCount}</p>
              </div>
              <Badge variant={blockedSummaryCount > 0 ? 'danger' : 'neutral'} icon={OctagonAlert}>
                Blocked
              </Badge>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center justify-between p-4">
              <div>
                <p className="text-xs font-semibold font-mono text-ink-muted">
                  Overdue Tasks
                </p>
                <p className="mt-1 text-2xl font-bold text-amber-900">{overdueSummaryCount}</p>
              </div>
              <Badge variant={overdueSummaryCount > 0 ? 'warning' : 'neutral'} icon={AlertTriangle}>
                Overdue
              </Badge>
            </CardContent>
          </Card>
        </div>
      ) : null}

      <Card>
        <CardContent className="space-y-4 p-4 sm:p-5">
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1">
              <Label htmlFor="tasks-search" className="text-xs text-ink-muted">
                Search tasks
              </Label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                  aria-hidden="true"
                />
                <Input
                  id="tasks-search"
                  aria-label="Search tasks"
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Title, project, assignee, or ID..."
                  className="pl-9"
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="tasks-status-filter" className="text-xs text-ink-muted">
                Status
              </Label>
              <select
                id="tasks-status-filter"
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(event) => {
                  setStatusFilter(event.target.value);
                  setPage(1);
                }}
                className={selectClassName}
              >
                <option value="ALL">All statuses</option>
                {TASK_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {getTaskStatusMeta(status).label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <Label htmlFor="tasks-priority-filter" className="text-xs text-ink-muted">
                Priority
              </Label>
              <select
                id="tasks-priority-filter"
                aria-label="Filter by priority"
                value={priorityFilter}
                onChange={(event) => {
                  setPriorityFilter(event.target.value);
                  setPage(1);
                }}
                className={selectClassName}
              >
                <option value="ALL">All priorities</option>
                {TASK_PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>
                    {getTaskPriorityMeta(priority).label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <Label htmlFor="tasks-assignee-filter" className="text-xs text-ink-muted">
                Assignee
              </Label>
              <select
                id="tasks-assignee-filter"
                aria-label="Filter by assignee"
                value={assigneeFilter}
                onChange={(event) => {
                  setAssigneeFilter(event.target.value);
                  setPage(1);
                }}
                className={selectClassName}
              >
                <option value="ALL">All assignees</option>
                {assignees.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-surface-border pt-3">
            <div className="flex flex-wrap items-center gap-4">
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
            </div>

            {hasActiveFilters ? (
              <Button type="button" variant="ghost" size="sm" onClick={resetFilters}>
                <X className="h-4 w-4" aria-hidden="true" />
                <span>Clear filters</span>
              </Button>
            ) : null}
          </div>
        </CardContent>
      </Card>

      {error ? (
        <ErrorState
          title={isPendingContract ? 'Tasks API contract pending' : 'Unable to load tasks'}
          description={error.message}
          onRetry={refetch}
        />
      ) : (
        <Tabs
          value={viewMode}
          onValueChange={(nextView) => {
            setViewMode(nextView);
            setPage(1);
          }}
        >
          <TabsList aria-label="Tasks workspace views">
            <TabsTrigger value="list">
              <List className="mr-1.5 h-4 w-4" aria-hidden="true" />
              List View
            </TabsTrigger>
            <TabsTrigger value="kanban">
              <Columns3 className="mr-1.5 h-4 w-4" aria-hidden="true" />
              Kanban Board
            </TabsTrigger>
            <TabsTrigger value="calendar">
              <CalendarDays className="mr-1.5 h-4 w-4" aria-hidden="true" />
              Calendar Schedule
            </TabsTrigger>
            <TabsTrigger value="review-queue">
              <CheckCircle2 className="mr-1.5 h-4 w-4" aria-hidden="true" />
              Review Queue
            </TabsTrigger>
          </TabsList>

          <TabsContent value="list" className="space-y-4">
            {!isLoading && tasks.length === 0 ? (
              <EmptyState
                title="No tasks match your filters"
                description="Try clearing search or filter criteria, or create a new task when permitted."
                action={
                  hasActiveFilters ? (
                    <Button type="button" variant="outline" size="sm" onClick={resetFilters}>
                      Clear filters
                    </Button>
                  ) : null
                }
              />
            ) : (
              <>
                <DataTable
                  columns={columns}
                  data={tasks}
                  caption="Tasks list"
                  isLoading={isLoading}
                  emptyTitle="No tasks match your filters"
                />
                {!isLoading && (data?.totalPages || 1) > 0 ? (
                  <Pagination
                    page={data?.page || page}
                    totalPages={data?.totalPages || 1}
                    onPageChange={setPage}
                  />
                ) : null}
              </>
            )}
          </TabsContent>

          <TabsContent value="kanban">
            {isLoading ? (
              <KanbanSkeleton />
            ) : tasks.length === 0 ? (
              <EmptyState
                title="No tasks match your filters"
                description="Adjust your search, status, priority, or assignee filters to view tasks on the Kanban board."
                action={
                  hasActiveFilters ? (
                    <Button type="button" variant="outline" size="sm" onClick={resetFilters}>
                      Clear filters
                    </Button>
                  ) : null
                }
              />
            ) : (
              <TaskKanbanBoard
                tasks={tasks}
                statusFilter={statusFilter}
                capabilities={capabilities}
                onStatusChange={handleStatusChange}
                onEditTask={openEditDialog}
                onAssignTask={openAssignDialog}
                isUpdatingStatus={statusMutation.isPending}
              />
            )}
          </TabsContent>

          <TabsContent value="calendar">
            {isLoading ? (
              <CalendarSkeleton />
            ) : tasks.length === 0 ? (
              <EmptyState
                title="No tasks match your filters"
                description="Clear active filters to inspect scheduled due dates on the calendar."
                action={
                  hasActiveFilters ? (
                    <Button type="button" variant="outline" size="sm" onClick={resetFilters}>
                      Clear filters
                    </Button>
                  ) : null
                }
              />
            ) : (
              <TaskCalendarView tasks={tasks} />
            )}
          </TabsContent>

          <TabsContent value="review-queue">
            <TaskReviewQueueTab enabled={viewMode === 'review-queue'} />
          </TabsContent>
        </Tabs>
      )}

      <TaskFormDialog
        open={dialogState.open}
        onOpenChange={(open) => setDialogState((prev) => ({ ...prev, open }))}
        mode={dialogState.mode}
        task={dialogState.task}
        capabilities={capabilities}
      />
    </div>
  );
}

function TaskReviewQueueTab({ enabled }) {
  const { toast } = useToast();
  const [feedbackById, setFeedbackById] = React.useState({});
  const queueQuery = useTaskReviewQueue({ page: 1, pageSize: 50 }, { enabled });
  const reviewMut = useReviewTaskMutation();

  const items = queueQuery.data?.items || [];

  const handleDecision = async (taskId, decision) => {
    const feedback = String(feedbackById[taskId] || '').trim();
    if (decision !== 'APPROVED' && !feedback) {
      toast({
        title: 'Feedback required',
        description: 'Enter review feedback explaining requested corrections before rejecting.',
        variant: 'error',
      });
      return;
    }
    try {
      await reviewMut.mutateAsync({ id: taskId, decision, feedback });
      toast({
        title: decision === 'APPROVED' ? 'Task approved & completed' : 'Task returned for revision',
        variant: decision === 'APPROVED' ? 'success' : 'info',
      });
    } catch (error) {
      toast({ title: 'Review failed', description: error?.message, variant: 'error' });
    }
  };

  if (queueQuery.isLoading) {
    return <p className="py-6 text-sm text-ink-muted">Loading submitted tasks awaiting review...</p>;
  }
  if (items.length === 0) {
    return (
      <EmptyState
        title="No tasks pending review"
        description="Tasks submitted for review by employees will appear here for approval or feedback."
      />
    );
  }
  return (
    <div className="space-y-3">
      {items.map((t) => (
        <Card key={t.id}>
          <CardContent className="space-y-3 pt-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <Link to={`/admin/tasks/${t.id}`} className="font-semibold text-brand-blue hover:underline">
                  {t.title}
                </Link>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Assignee: {t.assigneeName || 'Unassigned'} &bull; Project: {t.projectName || 'General'} &bull; Progress: {t.progressPercent ?? 100}%
                </p>
              </div>
              <Badge variant="accent">{getTaskStatusMeta(t.status).label}</Badge>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Input
                value={feedbackById[t.id] || ''}
                onChange={(e) => setFeedbackById((prev) => ({ ...prev, [t.id]: e.target.value }))}
                placeholder="Review feedback (required if rejecting)..."
                className="flex-1"
              />
              <div className="flex gap-2">
                <Button size="sm" disabled={reviewMut.isPending} onClick={() => handleDecision(t.id, 'APPROVED')}>
                  Approve
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={reviewMut.isPending}
                  onClick={() => handleDecision(t.id, 'REJECTED')}
                >
                  Reject
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
