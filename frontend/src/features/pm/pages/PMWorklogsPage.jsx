import * as React from 'react';
import { useLocation } from 'react-router-dom';
import { Plus, Trash2, Clock, FileText, Calendar } from 'lucide-react';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { useToast } from '@/components/feedback/ToastProvider';
import { DataTable } from '@/components/tables/DataTable';
import { Pagination } from '@/components/tables/Pagination';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { Textarea } from '@/components/ui/Textarea';
import {
  approveWorklog,
  createWorklog,
  deleteWorklog,
  listWorklogs,
  parsePositiveNumericId,
} from '@/features/pm/services/pmWorklogService';
import { getProjectsConfig, listProjects } from '@/features/projects/services/projectsService';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

const WORKLOG_STATUSES = ['LOGGED', 'SUBMITTED', 'APPROVED', 'REJECTED'];

const statusMeta = {
  LOGGED: { label: 'Logged', variant: 'neutral' },
  SUBMITTED: { label: 'Submitted', variant: 'info' },
  APPROVED: { label: 'Approved', variant: 'success' },
  REJECTED: { label: 'Rejected', variant: 'destructive' },
};

const selectClassName =
  'flex h-10 w-full rounded-md border border-surface-border bg-surface-white px-3 py-2 text-sm text-ink-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-surface-canvas disabled:opacity-60';

function formatDate(value) {
  if (!value) return '';
  return String(value).slice(0, 10);
}

function sanitizePositiveIdInput(value) {
  const raw = String(value ?? '').trim();
  if (!raw || !/^\d+$/.test(raw)) return '';
  const parsed = Number(raw);
  return Number.isSafeInteger(parsed) && parsed > 0 ? String(parsed) : '';
}

export function PMWorklogsPage() {
  useDocumentTitle('PM Worklogs');
  const location = useLocation();
  const { toast } = useToast();

  const [worklogs, setWorklogs] = React.useState([]);
  const [projects, setProjects] = React.useState([]);
  const [projectsLoading, setProjectsLoading] = React.useState(false);
  const [total, setTotal] = React.useState(0);
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);
  const [totalPages, setTotalPages] = React.useState(1);
  const [capabilities, setCapabilities] = React.useState({ canApprove: false, canCreate: true });

  const [filters, setFilters] = React.useState({
    projectId: '',
    userId: '',
    dateFrom: '',
    dateTo: '',
    status: '',
  });
  const [userFilterInput, setUserFilterInput] = React.useState('');
  const [userFilterError, setUserFilterError] = React.useState('');

  const [dialog, setDialog] = React.useState({ open: false });
  const [form, setForm] = React.useState({
    projectId: '',
    taskId: '',
    workDate: '',
    hours: '',
    description: '',
  });
  const [formError, setFormError] = React.useState('');

  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState(null);
  const [submitting, setSubmitting] = React.useState(false);

  const loadWorklogs = React.useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await listWorklogs({
        projectId: sanitizePositiveIdInput(filters.projectId) || undefined,
        userId: sanitizePositiveIdInput(filters.userId) || undefined,
        dateFrom: filters.dateFrom || undefined,
        dateTo: filters.dateTo || undefined,
        page,
        pageSize,
      });
      setWorklogs(result.items || []);
      setTotal(result.total || 0);
      setPage(result.page || page);
      setPageSize(result.pageSize || pageSize);
      setTotalPages(result.totalPages || 1);
      setCapabilities(result.capabilities || { canApprove: false, canCreate: true });
    } catch (err) {
      setError(err);
      toast({ title: 'Unable to load worklogs', description: err?.message, variant: 'error' });
    } finally {
      setIsLoading(false);
    }
  }, [filters, page, pageSize, toast]);

  React.useEffect(() => {
    loadWorklogs();
  }, [loadWorklogs]);

  React.useEffect(() => {
    let active = true;
    const { hasProjectsContract } = getProjectsConfig();
    if (!hasProjectsContract) {
      return () => {
        active = false;
      };
    }

    setProjectsLoading(true);
    listProjects({ page: 1, pageSize: 100 })
      .then((result) => {
        if (!active) return;
        const options = (result.items || [])
          .map((project) => {
            const id = sanitizePositiveIdInput(project?.id);
            if (!id) return null;
            const name = String(project?.name || project?.title || `Project #${id}`).trim();
            return { id, name };
          })
          .filter(Boolean);
        setProjects(options);
      })
      .catch(() => {
        // Roles without projects list permission still see projects derived from returned worklogs.
      })
      .finally(() => {
        if (active) setProjectsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  React.useEffect(() => {
    const locationSearch = new URLSearchParams(location.search);
    const urlProjectId = sanitizePositiveIdInput(locationSearch.get('projectId'));
    const sessionProjectId = sanitizePositiveIdInput(
      sessionStorage.getItem('lastCreatedProjectId') || ''
    );
    const projectId = urlProjectId || sessionProjectId;
    if (projectId) {
      setForm((prev) => (prev.projectId ? prev : { ...prev, projectId }));
      if (urlProjectId) {
        setFilters((prev) => (prev.projectId ? prev : { ...prev, projectId: urlProjectId }));
      }
    }
  }, [location.search]);

  const projectOptions = React.useMemo(() => {
    const map = new Map();
    for (const project of projects) {
      map.set(project.id, project.name);
    }
    for (const entry of worklogs) {
      if (entry.projectId && !map.has(entry.projectId)) {
        map.set(entry.projectId, entry.projectName || `Project #${entry.projectId}`);
      }
    }
    if (filters.projectId && !map.has(filters.projectId)) {
      map.set(filters.projectId, `Project #${filters.projectId}`);
    }
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [projects, worklogs, filters.projectId]);

  const handleApprove = React.useCallback(
    async (id) => {
      try {
        await approveWorklog(id);
        toast({ title: 'Worklog approved', variant: 'success' });
        loadWorklogs();
      } catch (err) {
        toast({ title: 'Approval failed', description: err?.message, variant: 'error' });
      }
    },
    [loadWorklogs, toast]
  );

  const handleDelete = React.useCallback(
    async (id) => {
      if (!window.confirm('Delete this worklog entry?')) return;
      try {
        await deleteWorklog(id);
        toast({ title: 'Worklog deleted', variant: 'success' });
        loadWorklogs();
      } catch (err) {
        toast({ title: 'Delete failed', description: err?.message, variant: 'error' });
      }
    },
    [loadWorklogs, toast]
  );

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');
    let validProjectId;
    let validTaskId;
    try {
      validProjectId = parsePositiveNumericId(form.projectId, 'projectId', { required: true });
      validTaskId = parsePositiveNumericId(form.taskId, 'taskId');
    } catch (validationErr) {
      setFormError(validationErr.message);
      return;
    }

    const parsedHours = Number(form.hours);
    if (!Number.isFinite(parsedHours) || parsedHours < 0.25) {
      setFormError('Hours must be at least 0.25.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        projectId: validProjectId,
        taskId: validTaskId ?? null,
        workDate: form.workDate || undefined,
        hours: parsedHours,
        description: form.description || undefined,
      };
      await createWorklog(payload);
      toast({ title: 'Worklog created', variant: 'success' });
      setDialog({ open: false });
      setForm({ projectId: '', taskId: '', workDate: '', hours: '', description: '' });
      setFormError('');
      loadWorklogs();
    } catch (err) {
      setFormError(err?.message || 'Unable to log worklog.');
      toast({ title: 'Create failed', description: err?.message, variant: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const columns = React.useMemo(
    () => [
      {
        key: 'id',
        header: 'ID',
        render: (row) => (
          <span className="text-xs font-mono text-ink-muted">{row.id}</span>
        ),
      },
      {
        key: 'project',
        header: 'Project',
        render: (row) => (
          <div className="space-y-1">
            <span className="font-semibold text-navy-950">{row.projectName || 'Project'}</span>
            {row.taskTitle ? (
              <span className="text-xs text-ink-muted">Task: {row.taskTitle}</span>
            ) : null}
          </div>
        ),
      },
      {
        key: 'user',
        header: 'Logged By',
        render: (row) => (
          <div className="space-y-1">
            <span className="font-semibold text-navy-950">{row.userName || 'User'}</span>
            <span className="text-xs text-ink-muted">{formatDate(row.workDate)}</span>
          </div>
        ),
      },
      {
        key: 'hours',
        header: 'Hours',
        render: (row) => (
          <span className="font-mono font-semibold text-navy-950">
            {row.hours.toFixed(2)} hrs
          </span>
        ),
      },
      {
        key: 'status',
        header: 'Status',
        render: (row) => {
          const meta = statusMeta[row.status] || statusMeta.LOGGED;
          return <Badge variant={meta.variant}>{meta.label}</Badge>;
        },
      },
      {
        key: 'description',
        header: 'Description',
        render: (row) => (
          <span className="text-sm text-ink-primary line-clamp-1">
            {row.description || '—'}
          </span>
        ),
      },
      {
        key: 'actions',
        header: 'Actions',
        render: (row) => (
          <div className="flex flex-wrap items-center gap-1.5">
            {capabilities.canApprove && row.status === 'LOGGED' ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleApprove(row.id)}
                disabled={submitting}
                aria-label={`Approve worklog ${row.id}`}
              >
                Approve
              </Button>
            ) : null}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleDelete(row.id)}
              disabled={submitting}
              aria-label={`Delete worklog ${row.id}`}
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
        ),
      },
    ],
    [capabilities.canApprove, submitting, handleApprove, handleDelete]
  );

  const totalHours = worklogs.reduce((sum, w) => sum + w.hours, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="type-page-title">PM Worklogs</h1>
          <p className="text-sm text-ink-muted">
            Project time tracking. Staff log their own hours; project managers approve entries.
          </p>
        </div>
        <Button
          type="button"
          onClick={() => setDialog({ open: true })}
          disabled={!capabilities.canCreate || Boolean(error) || isLoading}
          title={
            capabilities.canCreate
              ? 'Log time for a project'
              : 'Worklog creation requires backend create capability'
          }
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Log Worklog</span>
        </Button>
      </div>

      {error && (
        <ErrorState
          title="Unable to load worklogs"
          description={error.message}
          onRetry={loadWorklogs}
        />
      )}

      {!error && (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <Card>
              <CardContent className="flex items-center justify-between p-4">
                <div>
                  <p className="text-xs font-semibold font-mono text-ink-muted">Total Hours</p>
                  <p className="mt-1 text-2xl font-bold text-navy-950">
                    {totalHours.toFixed(2)}
                  </p>
                </div>
                <Badge variant="neutral" icon={Clock}>
                  Logged
                </Badge>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex items-center justify-between p-4">
                <div>
                  <p className="text-xs font-semibold font-mono text-ink-muted">Entries</p>
                  <p className="mt-1 text-2xl font-bold text-navy-950">
                    {worklogs.length}
                  </p>
                </div>
                <Badge variant="neutral" icon={FileText}>
                  Entries
                </Badge>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardContent className="space-y-4 p-4 sm:p-5">
              <div className="grid gap-3 md:grid-cols-4">
                <div className="space-y-1">
                  <Label htmlFor="pm-project-filter" className="text-xs text-ink-muted">
                    Project
                  </Label>
                  <select
                    id="pm-project-filter"
                    aria-label="Filter by project"
                    className={selectClassName}
                    value={filters.projectId}
                    disabled={projectsLoading && projectOptions.length === 0}
                    onChange={(e) => {
                      const nextProjectId = sanitizePositiveIdInput(e.target.value);
                      setFilters((prev) => ({ ...prev, projectId: nextProjectId }));
                      setPage(1);
                    }}
                  >
                    <option value="">All projects</option>
                    {projectOptions.map((project) => (
                      <option key={project.id} value={project.id}>
                        {project.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="pm-user-filter" className="text-xs text-ink-muted">
                    User ID
                  </Label>
                  <Input
                    id="pm-user-filter"
                    aria-label="Filter by user"
                    inputMode="numeric"
                    value={userFilterInput}
                    onChange={(e) => {
                      const raw = e.target.value;
                      setUserFilterInput(raw);
                      const trimmed = raw.trim();
                      if (!trimmed) {
                        setUserFilterError('');
                        setFilters((prev) => ({ ...prev, userId: '' }));
                        setPage(1);
                        return;
                      }
                      if (!/^\d+$/.test(trimmed) || Number(trimmed) <= 0) {
                        setUserFilterError('User ID must be a positive number.');
                        return;
                      }
                      setUserFilterError('');
                      setFilters((prev) => ({ ...prev, userId: String(Number(trimmed)) }));
                      setPage(1);
                    }}
                    placeholder="Numeric User ID..."
                  />
                  {userFilterError ? (
                    <p className="text-xs text-red-600" role="alert">
                      {userFilterError}
                    </p>
                  ) : null}
                </div>
                <div className="space-y-1">
                  <Label htmlFor="pm-date-from" className="text-xs text-ink-muted">
                    Date From
                  </Label>
                  <Input
                    id="pm-date-from"
                    type="date"
                    value={filters.dateFrom}
                    onChange={(e) => {
                      setFilters((prev) => ({ ...prev, dateFrom: e.target.value }));
                      setPage(1);
                    }}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="pm-date-to" className="text-xs text-ink-muted">
                    Date To
                  </Label>
                  <Input
                    id="pm-date-to"
                    type="date"
                    value={filters.dateTo}
                    onChange={(e) => {
                      setFilters((prev) => ({ ...prev, dateTo: e.target.value }));
                      setPage(1);
                    }}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="pm-status-filter" className="text-xs text-ink-muted">
                    Status
                  </Label>
                  <Select
                    id="pm-status-filter"
                    value={filters.status}
                    onValueChange={(value) => {
                      setFilters((prev) => ({ ...prev, status: value }));
                      setPage(1);
                    }}
                  >
                    <SelectTrigger className={selectClassName}>
                      <SelectValue placeholder="All statuses" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">All statuses</SelectItem>
                      {WORKLOG_STATUSES.map((s) => (
                        <SelectItem key={s} value={s}>
                          {statusMeta[s].label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex items-end gap-2">
                <Button type="button" variant="outline" size="sm" onClick={loadWorklogs}>
                  <Calendar className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                  Apply filters
                </Button>
                {(
                  filters.projectId ||
                  filters.userId ||
                  userFilterInput ||
                  filters.dateFrom ||
                  filters.dateTo ||
                  filters.status
                ) && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setFilters({
                        projectId: '',
                        userId: '',
                        dateFrom: '',
                        dateTo: '',
                        status: '',
                      });
                      setUserFilterInput('');
                      setUserFilterError('');
                      setPage(1);
                    }}
                  >
                    Clear
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-4 p-4 sm:p-5">
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-sm font-semibold text-navy-950">Worklog Entries</h2>
                <span className="text-xs text-ink-muted">
                  Showing {worklogs.length} of {total}
                </span>
              </div>
              {isLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Skeleton className="h-8 w-32" />
                </div>
              ) : worklogs.length === 0 ? (
                <EmptyState
                  title="No worklog entries"
                  description="Log time for a project to see entries here."
                  action={
                    capabilities.canCreate ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setDialog({ open: true })}
                      >
                        Log Worklog
                      </Button>
                    ) : null
                  }
                />
              ) : (
                <>
                  <DataTable
                    columns={columns}
                    data={worklogs}
                    caption="Worklog entries"
                    isLoading={isLoading}
                    emptyTitle="No worklog entries"
                  />
                  {totalPages > 0 && (
                    <Pagination
                      page={page}
                      totalPages={totalPages}
                      onPageChange={setPage}
                    />
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </>
      )}

      <Dialog
        open={dialog.open}
        onOpenChange={(open) => {
          if (!open) setFormError('');
          setDialog({ open });
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Log Worklog</DialogTitle>
            <DialogDescription>
              Record time spent on a project. Hours are logged under your own account.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 pt-2">
            {formError ? (
              <p className="text-xs font-medium text-red-600" role="alert">
                {formError}
              </p>
            ) : null}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="wl-project-id">
                  Project <span className="text-red-600">*</span>
                </Label>
                {projectOptions.length > 0 ? (
                  <select
                    id="wl-project-id"
                    aria-label="Project"
                    className={selectClassName}
                    value={form.projectId}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        projectId: sanitizePositiveIdInput(e.target.value),
                      }))
                    }
                    required
                  >
                    <option value="">Select a project...</option>
                    {projectOptions.map((project) => (
                      <option key={project.id} value={project.id}>
                        {project.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <Input
                    id="wl-project-id"
                    type="number"
                    min="1"
                    step="1"
                    value={form.projectId}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, projectId: e.target.value }))
                    }
                    required
                    placeholder="e.g. 101"
                  />
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="wl-task-id">Task ID (optional)</Label>
                <Input
                  id="wl-task-id"
                  type="number"
                  min="1"
                  step="1"
                  value={form.taskId}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, taskId: e.target.value }))
                  }
                  placeholder="e.g. 205"
                />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="wl-work-date">
                  Work Date <span className="text-red-600">*</span>
                </Label>
                <Input
                  id="wl-work-date"
                  type="date"
                  value={form.workDate}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, workDate: e.target.value }))
                  }
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="wl-hours">
                  Hours <span className="text-red-600">*</span>
                </Label>
                <Input
                  id="wl-hours"
                  type="number"
                  step="0.25"
                  min="0.25"
                  value={form.hours}
                  onChange={(e) => setForm((prev) => ({ ...prev, hours: e.target.value }))}
                  required
                  placeholder="e.g. 4.00"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="wl-description">Description</Label>
              <Textarea
                id="wl-description"
                value={form.description}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, description: e.target.value }))
                }
                placeholder="What did you work on?"
                rows={3}
                maxLength={1000}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialog({ open: false })}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Logging...' : 'Log Worklog'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
