import * as React from 'react';
import { Link } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { Controller, useForm } from 'react-hook-form';
import { http } from '@/services/api/http';
import { Eye, FolderKanban, Loader2, Plus, Search } from 'lucide-react';
import { ErrorState } from '@/components/feedback/ErrorState';
import { SuperAdminDeleteButton } from '@/components/feedback/SuperAdminDeleteButton';
import { useToast } from '@/components/feedback/ToastProvider';
import { FormField } from '@/components/forms/FormField';
import { DataTable } from '@/components/tables/DataTable';
import { Pagination } from '@/components/tables/Pagination';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import {
  PROJECT_STATUSES,
  formatProjectCurrency,
  formatProjectDateRange,
  getProjectStatusMeta,
} from '@/features/projects/constants/projectVocabulary';
import {
  useCreateProjectMutation,
  useDeleteProjectMutation,
  useProjectsList,
} from '@/features/projects/hooks/useProjectQueries';
import { projectSchema } from '@/features/projects/schemas/projectSchemas';
import { DEFAULT_PROJECTS_PAGE_SIZE } from '@/features/projects/services/projectsService';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

/**
 * Admin Projects list page (`/admin/projects`) with search, status/client filters,
 * pagination, capability-gated Create Project dialog, and API_CONTRACT_PENDING handling.
 */
export function ProjectsListPage() {
  useDocumentTitle('Projects');
  const { toast } = useToast();

  const [search, setSearch] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState('ALL');
  const [clientFilter, setClientFilter] = React.useState('ALL');
  const [page, setPage] = React.useState(1);
  const deleteProjectMutation = useDeleteProjectMutation();
  const [createOpen, setCreateOpen] = React.useState(false);

  const projectsQuery = useProjectsList({
    search: search.trim(),
    status: statusFilter === 'ALL' ? '' : statusFilter,
    client: clientFilter === 'ALL' ? '' : clientFilter,
    page,
    pageSize: DEFAULT_PROJECTS_PAGE_SIZE,
  });

  const createMutation = useCreateProjectMutation();
  const data = projectsQuery.data;
  const items = data?.items || [];
  const pagination = data?.pagination || { page: 1, totalPages: 1, totalItems: 0 };
  const clients = data?.filters?.clients || [];
  const capabilities = data?.capabilities || {};

  const {
    control,
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(projectSchema),
    defaultValues: {
      name: '',
      code: '',
      organizationId: '',
      clientName: '',
      clientId: '',
      status: 'PLANNING',
      ownerId: '',
      ownerName: '',
      startDate: '',
      targetEndDate: '',
      summary: '',
      internalNotes: '',
      teamMembersText: '',
      budgetAmount: '',
      currency: 'INR',
      requirementsText: '',
    },
  });

  const watchedOrgId = watch('organizationId');
  const watchedOwnerId = watch('ownerId');

  const clientOrgsQuery = useQuery({
    queryKey: ['projects', 'dialog-client-orgs'],
    queryFn: async () => {
      try {
        const { data: resData } = await http.get('/clients', { params: { page: 1, pageSize: 100 } });
        return Array.isArray(resData?.items) ? resData.items : [];
      } catch {
        return [];
      }
    },
    enabled: Boolean(createOpen),
  });

  const staffAssigneesQuery = useQuery({
    queryKey: ['projects', 'dialog-staff-owners'],
    queryFn: async () => {
      try {
        const { data: resData } = await http.get('/team/assignees');
        return Array.isArray(resData) ? resData : [];
      } catch {
        return [];
      }
    },
    enabled: Boolean(createOpen),
  });

  const clientOrgOptions = clientOrgsQuery.data || [];
  const staffOwnerOptions = staffAssigneesQuery.data || [];

  const onCreateProject = async (values) => {
    try {
      const numericBudget =
        values.budgetAmount !== '' && values.budgetAmount !== null && values.budgetAmount !== undefined
          ? Number(values.budgetAmount)
          : null;
      await createMutation.mutateAsync({
        ...values,
        organizationId: values.organizationId ? Number(values.organizationId) : undefined,
        ownerId: values.ownerId ? Number(values.ownerId) : undefined,
        budgetAmount: Number.isFinite(numericBudget) ? numericBudget : null,
        currency: values.currency || 'INR',
        startDate: values.startDate || null,
        targetEndDate: values.targetEndDate || null,
      }).then((result) => {
        const createdProjectId = result?.item?.id;
        if (createdProjectId != null) {
          try {
            sessionStorage.setItem('lastCreatedProjectId', String(createdProjectId));
          } catch {
            // sessionStorage may be unavailable in some environments; ignore gracefully
          }
        }
      });
      toast({
        title: 'Project created',
        description: `${values.name} added to delivery tracking.`,
        variant: 'success',
      });
      reset();
      setCreateOpen(false);
    } catch (err) {
      if (err?.fieldErrors && typeof err.fieldErrors === 'object') {
        for (const [field, message] of Object.entries(err.fieldErrors)) {
          if (message) setError(field, { type: 'server', message: String(message) });
        }
      }
      toast({
        title: 'Unable to create project',
        description: err?.message || 'Check your inputs and try again.',
        variant: 'error',
      });
    }
  };

  const columns = [
    {
      key: 'name',
      header: 'Project',
      render: (row) => (
        <div className="space-y-0.5">
          <Link
            to={`/admin/projects/${row.id}`}
            className="font-semibold text-navy-950 hover:text-brand-blue hover:underline"
          >
            {row.name}
          </Link>
          <p className="text-xs text-ink-muted">{row.code || row.id}</p>
        </div>
      ),
    },
    {
      key: 'clientName',
      header: 'Client',
      render: (row) => <span className="text-sm">{row.clientName || '—'}</span>,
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
      key: 'ownerName',
      header: 'Owner',
      render: (row) => <span className="text-sm">{row.ownerName || 'Unassigned'}</span>,
    },
    {
      key: 'schedule',
      header: 'Timeline',
      render: (row) => (
        <span className="text-xs text-ink-muted">
          {formatProjectDateRange(row.startDate, row.targetEndDate)}
        </span>
      ),
    },
    {
      key: 'budget',
      header: 'Budget & Payments',
      render: (row) => {
        if (row.budgetAmount == null && row.paidAmount == null) {
          return <span className="text-xs text-ink-muted">—</span>;
        }
        return (
          <div className="space-y-0.5 text-xs">
            <p className="font-semibold text-navy-950">
              Budget:{' '}
              {row.budgetAmount != null
                ? formatProjectCurrency(row.budgetAmount, row.currency)
                : 'Not set'}
            </p>
            <p className="text-emerald-700">
              Paid: {formatProjectCurrency(row.paidAmount ?? 0, row.currency)}
            </p>
            {row.remainingAmount != null ? (
              <p
                className={
                  Number(row.remainingAmount) > 0
                    ? 'font-medium text-amber-700'
                    : 'text-ink-muted'
                }
              >
                Due: {formatProjectCurrency(row.remainingAmount, row.currency)}
              </p>
            ) : null}
          </div>
        );
      },
    },
    {
      key: 'progressPercent',
      header: 'Progress',
      render: (row) => {
        const pct = Math.min(100, Math.max(0, Number(row.progressPercent) || 0));
        return (
          <div className="w-24 space-y-1">
            <span className="text-xs font-semibold text-navy-950">{pct}%</span>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-border">
              <div className="h-full rounded-full bg-brand-teal" style={{ width: `${pct}%` }} />
            </div>
          </div>
        );
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link to={`/admin/projects/${row.id}`}>
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>View</span>
            </Link>
          </Button>
          <SuperAdminDeleteButton
            entityLabel="project"
            itemName={row.name || row.code}
            onConfirm={() => deleteProjectMutation.mutateAsync(row.id)}
          />
        </div>
      ),
    },
  ];

  const isContractPending = projectsQuery.error?.code === 'API_CONTRACT_PENDING';

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="internal">
              <FolderKanban className="h-3 w-3" aria-hidden="true" />
              <span>Project Delivery</span>
            </Badge>
          </div>
          <h1 className="type-page-title">Projects</h1>
          <p className="text-sm text-ink-muted">
            Delivery engagements, milestone progress, activity streams, and visibility-scoped
            deliverables.
          </p>
        </div>

        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button variant="primary" size="sm" disabled={!capabilities.canCreate}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>New Project</span>
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create Delivery Project</DialogTitle>
              <DialogDescription>
                Register a project engagement. Keep client-visible summaries separate from internal
                staff delivery notes.
              </DialogDescription>
            </DialogHeader>

            <form noValidate onSubmit={handleSubmit(onCreateProject)} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <FormField
                  id="project-name"
                  label="Project Name"
                  required
                  error={errors.name?.message}
                >
                  <Input placeholder="Cloud API Gateway Phase 3" {...register('name')} />
                </FormField>
                <FormField id="project-code" label="Project Code" error={errors.code?.message}>
                  <Input placeholder="PRJ-SF-03" {...register('code')} />
                </FormField>
                <div className="space-y-2">
                  {clientOrgOptions.length > 0 ? (
                    <div>
                      <label htmlFor="project-client-select" className="mb-1 block text-xs font-medium text-ink-muted">
                        Select client organization
                      </label>
                      <select
                        id="project-client-select"
                        aria-label="Select client organization"
                        className="flex h-10 w-full rounded-md border border-surface-border bg-surface-white px-3 py-2 text-sm text-ink-primary"
                        value={watchedOrgId || ''}
                        onChange={(e) => {
                          const pickedId = e.target.value;
                          setValue('organizationId', pickedId);
                          const org = clientOrgOptions.find((o) => String(o.id) === pickedId);
                          if (org) {
                            setValue('clientName', org.name || '');
                            setValue('clientId', String(org.id));
                          }
                        }}
                      >
                        <option value="">Choose client organization...</option>
                        {clientOrgOptions.map((o) => (
                          <option key={o.id} value={String(o.id)}>
                            {o.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : null}
                  <FormField
                    id="project-client"
                    label="Client Name"
                    required
                    error={errors.clientName?.message}
                  >
                    <Input
                      placeholder="Sahyadri FinTech Solutions Pvt. Ltd."
                      {...register('clientName')}
                    />
                  </FormField>
                </div>
                <div className="space-y-2">
                  {staffOwnerOptions.length > 0 ? (
                    <div>
                      <label htmlFor="project-owner-select" className="mb-1 block text-xs font-medium text-ink-muted">
                        Select project manager
                      </label>
                      <select
                        id="project-owner-select"
                        aria-label="Select project manager"
                        className="flex h-10 w-full rounded-md border border-surface-border bg-surface-white px-3 py-2 text-sm text-ink-primary"
                        value={watchedOwnerId || ''}
                        onChange={(e) => {
                          const pickedId = e.target.value;
                          setValue('ownerId', pickedId);
                          const member = staffOwnerOptions.find((u) => String(u.id) === pickedId);
                          if (member) {
                            setValue('ownerName', member.name || member.fullName || '');
                          }
                        }}
                      >
                        <option value="">Choose project owner...</option>
                        {staffOwnerOptions.map((u) => (
                          <option key={u.id} value={String(u.id)}>
                            {u.name || u.fullName} ({u.role})
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : null}
                  <FormField
                    id="project-owner"
                    label="Project Owner"
                    required
                    error={errors.ownerName?.message}
                  >
                    <Input placeholder="Vikram Kulkarni" {...register('ownerName')} />
                  </FormField>
                </div>
                <FormField id="project-status" label="Status" error={errors.status?.message}>
                  <Controller
                    control={control}
                    name="status"
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger aria-label="Project status">
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                        <SelectContent>
                          {PROJECT_STATUSES.map((status) => (
                            <SelectItem key={status} value={status}>
                              {getProjectStatusMeta(status).label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                </FormField>
                <FormField
                  id="project-team"
                  label="Delivery Team (Comma-separated)"
                  error={errors.teamMembersText?.message}
                >
                  <Input
                    placeholder="Vikram Kulkarni (PM), Aditi Sharma (Tech Lead)"
                    {...register('teamMembersText')}
                  />
                </FormField>
                <FormField
                  id="project-start-date"
                  label="Start Date"
                  error={errors.startDate?.message}
                >
                  <Input type="date" {...register('startDate')} />
                </FormField>
                <FormField
                  id="project-end-date"
                  label="Target End Date"
                  error={errors.targetEndDate?.message}
                >
                  <Input type="date" {...register('targetEndDate')} />
                </FormField>
                <FormField
                  id="project-budget"
                  label="Project Budget"
                  error={errors.budgetAmount?.message}
                >
                  <Input
                    type="number"
                    min="0"
                    step="1"
                    placeholder="100000"
                    {...register('budgetAmount')}
                  />
                </FormField>
                <FormField
                  id="project-currency"
                  label="Currency"
                  error={errors.currency?.message}
                >
                  <Input placeholder="INR" {...register('currency')} />
                </FormField>
              </div>

              <FormField
                id="project-requirements"
                label="Functional Requirements"
                error={errors.requirementsText?.message}
              >
                <Textarea
                  rows={2}
                  placeholder="Key modules and functional acceptance requirements..."
                  {...register('requirementsText')}
                />
              </FormField>

              <FormField
                id="project-summary"
                label="Client-Visible Scope Summary"
                error={errors.summary?.message}
              >
                <Textarea
                  rows={2}
                  placeholder="High-level delivery objectives authorized for client views..."
                  {...register('summary')}
                />
              </FormField>

              <FormField
                id="project-internal-notes"
                label="Internal Staff Notes (Never Client-Visible)"
                error={errors.internalNotes?.message}
              >
                <Textarea
                  rows={2}
                  placeholder="Internal staffing, risk, or margin notes..."
                  {...register('internalNotes')}
                />
              </FormField>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setCreateOpen(false)}
                  disabled={createMutation.isPending}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" disabled={createMutation.isPending}>
                  {createMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Creating...</span>
                    </>
                  ) : (
                    <span>Create Project</span>
                  )}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </header>

      <div className="rounded-none border border-surface-border bg-surface-white p-4">
        <div className="grid gap-3 md:grid-cols-4">
          <div className="space-y-1.5 md:col-span-2">
            <Label htmlFor="projects-search">Search Projects</Label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-ink-muted"
                aria-hidden="true"
              />
              <Input
                id="projects-search"
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search project name, code, client, or owner..."
                className="pl-9"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="projects-status-filter">Status</Label>
            <Select
              value={statusFilter}
              onValueChange={(value) => {
                setStatusFilter(value);
                setPage(1);
              }}
            >
              <SelectTrigger id="projects-status-filter" aria-label="Filter by status">
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All statuses</SelectItem>
                {PROJECT_STATUSES.map((status) => (
                  <SelectItem key={status} value={status}>
                    {getProjectStatusMeta(status).label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="projects-client-filter">Client</Label>
            <Select
              value={clientFilter}
              onValueChange={(value) => {
                setClientFilter(value);
                setPage(1);
              }}
            >
              <SelectTrigger id="projects-client-filter" aria-label="Filter by client">
                <SelectValue placeholder="All clients" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All clients</SelectItem>
                {clients.map((clientName) => (
                  <SelectItem key={clientName} value={clientName}>
                    {clientName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {isContractPending ? (
        <ErrorState
          title="Projects API Contract Pending"
          description={projectsQuery.error?.message}
          onRetry={() => projectsQuery.refetch()}
        />
      ) : (
        <DataTable
          columns={columns}
          data={items}
          caption="Delivery Projects"
          isLoading={projectsQuery.isLoading}
          error={projectsQuery.error}
          onRetry={() => projectsQuery.refetch()}
          emptyTitle="No projects found"
          emptyDescription="Adjust your search or filters, or create a new delivery project."
        />
      )}

      {!projectsQuery.isLoading && !projectsQuery.isError && pagination.totalItems > 0 ? (
        <Pagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          onPageChange={setPage}
        />
      ) : null}
    </div>
  );
}
