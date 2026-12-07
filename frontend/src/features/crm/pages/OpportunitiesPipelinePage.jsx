import * as React from 'react';
import { Link } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { ArrowLeft, Calendar, Columns3, List, Loader2, Plus, Search, User, X } from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { SuperAdminDeleteButton } from '@/components/feedback/SuperAdminDeleteButton';
import { useToast } from '@/components/feedback/ToastProvider';
import { FormField } from '@/components/forms/FormField';
import { DataTable } from '@/components/tables/DataTable';
import { Pagination } from '@/components/tables/Pagination';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Skeleton } from '@/components/ui/Skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs';
import { Textarea } from '@/components/ui/Textarea';
import {
  useCreateOpportunityMutation,
  useDeleteOpportunityMutation,
  useOpportunitiesList,
  useUpdateOpportunityStageMutation,
} from '@/features/crm/hooks/useOpportunityQueries';
import {
  getOpportunityStageMeta,
  OPPORTUNITY_CURRENCIES,
  OPPORTUNITY_STAGES,
  opportunityCreateDefaultValues,
  opportunityCreateSchema,
} from '@/features/crm/schemas/opportunitySchemas';
import { API_CONTRACT_PENDING_CODE } from '@/features/crm/services/opportunityService';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatCurrencyDisplay, formatDate } from '@/lib/utils/formatters';

const LIST_PAGE_SIZE = 5;
const KANBAN_PAGE_SIZE = 50;

const CREATE_FORM_FIELDS = new Set([
  'title',
  'organizationName',
  'contactName',
  'stage',
  'value',
  'currency',
  'ownerName',
  'expectedCloseDate',
  'serviceInterest',
  'notes',
]);

const selectClassName =
  'flex h-10 w-full rounded-md border border-surface-border bg-surface-white px-3 py-2 text-sm text-ink-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-surface-canvas disabled:opacity-60 aria-[invalid=true]:border-red-500';

function formatOpportunityMoney(value, currency) {
  if (value === null || value === undefined || value === '') {
    return 'Pending quote';
  }
  return formatCurrencyDisplay(value, currency || 'INR');
}

function KanbanSkeleton() {
  return (
    <div
      className="grid gap-4 md:grid-cols-2 xl:grid-cols-4"
      aria-busy="true"
      aria-label="Loading pipeline board"
    >
      {[0, 1, 2, 3].map((col) => (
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

function CreateOpportunityDialog({ open, onOpenChange, canCreate }) {
  const { toast } = useToast();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(opportunityCreateSchema),
    defaultValues: opportunityCreateDefaultValues,
  });

  const createMutation = useCreateOpportunityMutation({
    onSuccess: (result) => {
      toast({
        title: 'Opportunity created',
        description: `${result.item?.title || 'Opportunity'} was added to the pipeline.`,
        variant: 'success',
      });
      reset(opportunityCreateDefaultValues);
      onOpenChange(false);
    },
    onError: (error) => {
      if (error?.fieldErrors && typeof error.fieldErrors === 'object') {
        for (const [field, message] of Object.entries(error.fieldErrors)) {
          if (CREATE_FORM_FIELDS.has(field) && message) {
            setError(field, { type: 'server', message: String(message) });
          }
        }
      }
    },
  });

  const handleClose = (nextOpen) => {
    if (!nextOpen) {
      createMutation.reset();
    }
    onOpenChange(nextOpen);
  };

  const onSubmit = (values) => {
    if (!canCreate) return;
    createMutation.mutate(values);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>New Opportunity</DialogTitle>
          <DialogDescription>
            Create a sales pipeline record. Monetary values and currencies are persisted and
            validated by the backend.
          </DialogDescription>
        </DialogHeader>

        {createMutation.error ? (
          <Alert variant="error" title="Could not create opportunity">
            {createMutation.error.message}
          </Alert>
        ) : null}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <FormField
            id="create-opp-title"
            label="Opportunity title"
            required
            error={errors.title?.message}
          >
            <Input placeholder="e.g., Cloud Migration & Portal Upgrade" {...register('title')} />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="create-opp-org"
              label="Organization"
              required
              error={errors.organizationName?.message}
            >
              <Input placeholder="Client company name" {...register('organizationName')} />
            </FormField>

            <FormField
              id="create-opp-contact"
              label="Primary contact"
              error={errors.contactName?.message}
            >
              <Input placeholder="Stakeholder name" {...register('contactName')} />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <FormField
              id="create-opp-stage"
              label="Initial stage"
              required
              error={errors.stage?.message}
            >
              <select className={selectClassName} {...register('stage')}>
                {OPPORTUNITY_STAGES.map((stage) => {
                  const meta = getOpportunityStageMeta(stage);
                  return (
                    <option key={stage} value={stage}>
                      {meta.label}
                    </option>
                  );
                })}
              </select>
            </FormField>

            <FormField
              id="create-opp-value"
              label="Estimated value"
              hint="Optional; backend-authoritative"
              error={errors.value?.message}
            >
              <Input
                type="number"
                step="any"
                min="0"
                placeholder="e.g., 500000"
                {...register('value')}
              />
            </FormField>

            <FormField id="create-opp-currency" label="Currency" error={errors.currency?.message}>
              <select className={selectClassName} {...register('currency')}>
                {OPPORTUNITY_CURRENCIES.map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </select>
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="create-opp-owner"
              label="Owner"
              required
              error={errors.ownerName?.message}
            >
              <Input placeholder="Sales owner name" {...register('ownerName')} />
            </FormField>

            <FormField
              id="create-opp-close-date"
              label="Expected close date"
              error={errors.expectedCloseDate?.message}
            >
              <Input type="date" {...register('expectedCloseDate')} />
            </FormField>
          </div>

          <FormField
            id="create-opp-service"
            label="Service interest"
            error={errors.serviceInterest?.message}
          >
            <Input
              placeholder="e.g., Custom Software, Cloud Consulting"
              {...register('serviceInterest')}
            />
          </FormField>

          <FormField id="create-opp-notes" label="Notes" error={errors.notes?.message}>
            <Textarea
              rows={3}
              placeholder="Scope summary or next action..."
              {...register('notes')}
            />
          </FormField>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => handleClose(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!canCreate || createMutation.isPending}>
              {createMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Saving...</span>
                </>
              ) : (
                <span>Create Opportunity</span>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function OpportunitiesPipelinePage() {
  useDocumentTitle('Opportunities & Sales Pipeline');
  const { toast } = useToast();
  const deleteOpportunityMutation = useDeleteOpportunityMutation();

  const [viewMode, setViewMode] = React.useState('kanban');
  const [search, setSearch] = React.useState('');
  const [stageFilter, setStageFilter] = React.useState('ALL');
  const [page, setPage] = React.useState(1);
  const [isCreateOpen, setIsCreateOpen] = React.useState(false);
  const [draggedId, setDraggedId] = React.useState(null);
  const [activeDropStage, setActiveDropStage] = React.useState(null);

  const pageSize = viewMode === 'kanban' ? KANBAN_PAGE_SIZE : LIST_PAGE_SIZE;

  const { data, isLoading, isFetching, error, refetch } = useOpportunitiesList({
    search,
    stage: stageFilter,
    page: viewMode === 'kanban' ? 1 : page,
    pageSize,
  });

  const stageMutation = useUpdateOpportunityStageMutation({
    onSuccess: (result) => {
      const meta = getOpportunityStageMeta(result.item?.stage);
      toast({
        title: 'Stage updated',
        description: `${result.item?.title || 'Opportunity'} moved to ${meta.label}.`,
        variant: 'success',
      });
    },
    onError: (err) => {
      toast({
        title: 'Could not update stage',
        description: err?.message || 'Stage transition failed.',
        variant: 'error',
      });
    },
  });

  const capabilities = data?.capabilities || {
    canCreate: false,
    canMoveStage: false,
    canEdit: false,
  };
  const opportunities = React.useMemo(() => data?.items || [], [data?.items]);
  const hasActiveFilters = Boolean(search.trim()) || stageFilter !== 'ALL';

  const visibleColumns = React.useMemo(() => {
    if (stageFilter !== 'ALL') {
      return OPPORTUNITY_STAGES.filter((stage) => stage === stageFilter);
    }
    return OPPORTUNITY_STAGES;
  }, [stageFilter]);

  const groupedByStage = React.useMemo(() => {
    const groups = {};
    for (const stage of OPPORTUNITY_STAGES) {
      groups[stage] = [];
    }
    for (const item of opportunities) {
      if (!groups[item.stage]) {
        groups[item.stage] = [];
      }
      groups[item.stage].push(item);
    }
    return groups;
  }, [opportunities]);

  const handleSearchChange = (event) => {
    setSearch(event.target.value);
    setPage(1);
  };

  const handleStageFilterChange = (event) => {
    setStageFilter(event.target.value);
    setPage(1);
  };

  const handleClearFilters = () => {
    setSearch('');
    setStageFilter('ALL');
    setPage(1);
  };

  const handleViewModeChange = (nextMode) => {
    setViewMode(nextMode);
    setPage(1);
  };

  const handleMoveStage = React.useCallback(
    (opportunity, nextStage) => {
      if (!capabilities.canMoveStage) return;
      if (!opportunity?.id || !nextStage || opportunity.stage === nextStage) return;
      stageMutation.mutate({
        id: opportunity.id,
        stage: nextStage,
      });
    },
    [capabilities.canMoveStage, stageMutation]
  );

  const listColumns = React.useMemo(
    () => [
      {
        key: 'title',
        header: 'Opportunity',
        render: (row) => (
          <div className="space-y-0.5">
            <Link
              to={`/admin/opportunities/${row.id}`}
              className="font-semibold text-navy-950 hover:text-brand-blue hover:underline"
            >
              {row.title}
            </Link>
            {row.serviceInterest ? (
              <p className="text-xs text-ink-muted">{row.serviceInterest}</p>
            ) : null}
          </div>
        ),
      },
      {
        key: 'organizationName',
        header: 'Organization & Contact',
        render: (row) => (
          <div className="space-y-0.5">
            <p className="font-medium text-ink-primary">{row.organizationName}</p>
            {row.contactName ? <p className="text-xs text-ink-muted">{row.contactName}</p> : null}
          </div>
        ),
      },
      {
        key: 'stage',
        header: 'Stage',
        render: (row) => {
          const meta = getOpportunityStageMeta(row.stage);
          return <Badge variant={meta.badgeVariant}>{meta.label}</Badge>;
        },
      },
      {
        key: 'value',
        header: 'Value (Backend)',
        render: (row) => (
          <div className="space-y-0.5">
            <span className="font-medium text-navy-950">
              {formatOpportunityMoney(row.value, row.currency)}
            </span>
            {row.value !== null && row.value !== undefined ? (
              <p className="text-[11px] text-ink-muted">{row.currency}</p>
            ) : null}
          </div>
        ),
      },
      {
        key: 'ownerName',
        header: 'Owner',
        render: (row) => <span className="text-sm text-ink-primary">{row.ownerName}</span>,
      },
      {
        key: 'expectedCloseDate',
        header: 'Expected Close',
        render: (row) => (
          <span className="text-sm text-ink-muted">{formatDate(row.expectedCloseDate)}</span>
        ),
      },
      {
        key: 'actions',
        header: 'Stage & Detail',
        render: (row) => (
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label={`Change stage for ${row.title}`}
              value={row.stage}
              disabled={!capabilities.canMoveStage || stageMutation.isPending}
              onChange={(event) => handleMoveStage(row, event.target.value)}
              className="h-8 rounded-md border border-surface-border bg-surface-white px-2 text-xs text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue disabled:cursor-not-allowed disabled:bg-surface-canvas disabled:opacity-60"
            >
              {OPPORTUNITY_STAGES.map((stage) => (
                <option key={stage} value={stage}>
                  {getOpportunityStageMeta(stage).label}
                </option>
              ))}
            </select>
            <Button asChild variant="outline" size="sm">
              <Link to={`/admin/opportunities/${row.id}`}>View</Link>
            </Button>
            <SuperAdminDeleteButton
              entityLabel="opportunity"
              itemName={row.title}
              onConfirm={() => deleteOpportunityMutation.mutateAsync(row.id)}
            />
          </div>
        ),
      },
    ],
    [capabilities.canMoveStage, deleteOpportunityMutation, handleMoveStage, stageMutation.isPending]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <Link
            to="/admin/crm"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-blue hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to CRM Overview</span>
          </Link>
          <h1 className="type-page-title">Opportunities & Sales Pipeline</h1>
          <p className="text-sm text-ink-muted">
            Manage qualified opportunities across pipeline stages. Monetary values and currencies
            are displayed strictly as returned by the backend.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            disabled={!capabilities.canCreate}
            title={
              capabilities.canCreate
                ? 'Create a new opportunity'
                : 'Creation requires backend create capability'
            }
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New Opportunity</span>
          </Button>
        </div>
      </div>

      {!isLoading && !error && data && !capabilities.canMoveStage ? (
        <Alert variant="info" title="Stage transitions are read-only">
          Move-stage controls and drag-and-drop are disabled because the backend response did not
          grant <code>capabilities.canMoveStage</code>.
        </Alert>
      ) : null}

      {data?.summary?.serverTotals?.length ? (
        <section
          aria-label="Backend-calculated pipeline summary"
          className="grid gap-3 sm:grid-cols-3"
        >
          {data.summary.serverTotals.map((entry) => (
            <Card key={`${entry.label}-${entry.currency}`}>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-ink-muted">{entry.label}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xl font-bold text-navy-950">
                  {formatCurrencyDisplay(entry.amount, entry.currency)}
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  Backend-returned total ({entry.currency})
                </p>
              </CardContent>
            </Card>
          ))}
        </section>
      ) : null}

      <Card>
        <CardContent className="p-4 sm:p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="grid flex-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="opportunity-search">Search opportunities</Label>
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                    aria-hidden="true"
                  />
                  <Input
                    id="opportunity-search"
                    value={search}
                    onChange={handleSearchChange}
                    placeholder="Title, organization, contact, or owner..."
                    className="pl-9 pr-9"
                  />
                  {search ? (
                    <button
                      type="button"
                      aria-label="Clear search"
                      onClick={() => {
                        setSearch('');
                        setPage(1);
                      }}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-ink-muted hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="opportunity-stage-filter">Filter by stage</Label>
                <select
                  id="opportunity-stage-filter"
                  value={stageFilter}
                  onChange={handleStageFilterChange}
                  className={selectClassName}
                >
                  <option value="ALL">All stages</option>
                  {OPPORTUNITY_STAGES.map((stage) => (
                    <option key={stage} value={stage}>
                      {getOpportunityStageMeta(stage).label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              {!isLoading && !error && data ? (
                <p className="type-meta" aria-live="polite">
                  {data.total} {data.total === 1 ? 'opportunity' : 'opportunities'}
                  {isFetching ? ' (refreshing...)' : ''}
                </p>
              ) : null}
              {hasActiveFilters ? (
                <Button type="button" variant="ghost" size="sm" onClick={handleClearFilters}>
                  Clear filters
                </Button>
              ) : null}
            </div>
          </div>
        </CardContent>
      </Card>

      {error ? (
        <ErrorState
          title={
            error.code === API_CONTRACT_PENDING_CODE
              ? 'Opportunities API contract pending'
              : 'Unable to load opportunities'
          }
          description={error.message}
          onRetry={() => refetch()}
        />
      ) : (
        <Tabs value={viewMode} onValueChange={handleViewModeChange}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <TabsList aria-label="Pipeline view mode">
              <TabsTrigger value="kanban" className="gap-1.5">
                <Columns3 className="h-4 w-4" aria-hidden="true" />
                <span>Board View</span>
              </TabsTrigger>
              <TabsTrigger value="list" className="gap-1.5">
                <List className="h-4 w-4" aria-hidden="true" />
                <span>List View</span>
              </TabsTrigger>
            </TabsList>

            <p className="type-meta">
              Values reflect individual backend records; no frontend-calculated pipeline sums are
              asserted.
            </p>
          </div>

          <TabsContent value="kanban">
            {isLoading ? (
              <KanbanSkeleton />
            ) : opportunities.length === 0 ? (
              <EmptyState
                title="No opportunities match your view"
                description={
                  hasActiveFilters
                    ? 'Adjust your search query or stage filter to see matching opportunities.'
                    : 'No opportunity records have been returned yet.'
                }
                action={
                  hasActiveFilters ? (
                    <Button variant="outline" size="sm" onClick={handleClearFilters}>
                      Clear filters
                    </Button>
                  ) : null
                }
              />
            ) : (
              <div
                className="flex gap-4 overflow-x-auto pb-2"
                role="region"
                aria-label="Sales pipeline Kanban board"
              >
                {visibleColumns.map((stage) => {
                  const meta = getOpportunityStageMeta(stage);
                  const columnItems = groupedByStage[stage] || [];
                  const isDropTarget = capabilities.canMoveStage && activeDropStage === stage;

                  return (
                    <section
                      key={stage}
                      data-stage={stage}
                      aria-label={`${meta.label} stage column`}
                      onDragOver={
                        capabilities.canMoveStage
                          ? (event) => {
                              event.preventDefault();
                              if (activeDropStage !== stage) {
                                setActiveDropStage(stage);
                              }
                            }
                          : undefined
                      }
                      onDragLeave={
                        capabilities.canMoveStage
                          ? () => {
                              if (activeDropStage === stage) {
                                setActiveDropStage(null);
                              }
                            }
                          : undefined
                      }
                      onDrop={
                        capabilities.canMoveStage
                          ? (event) => {
                              event.preventDefault();
                              setActiveDropStage(null);
                              const droppedId =
                                event.dataTransfer.getData('text/plain') || draggedId;
                              setDraggedId(null);
                              const target = opportunities.find((item) => item.id === droppedId);
                              if (target) {
                                handleMoveStage(target, stage);
                              }
                            }
                          : undefined
                      }
                      className={`flex min-w-[270px] flex-1 flex-col rounded-none border p-3 transition-colors ${
                        isDropTarget
                          ? 'border-brand-blue bg-brand-blue/5'
                          : 'border-surface-border bg-surface-canvas/70'
                      }`}
                    >
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <Badge variant={meta.badgeVariant}>{meta.label}</Badge>
                        <span className="rounded-full bg-surface-white px-2 py-0.5 text-xs font-semibold text-ink-muted">
                          {columnItems.length}
                        </span>
                      </div>

                      <div className="space-y-3">
                        {columnItems.length === 0 ? (
                          <p className="rounded-md border border-dashed border-surface-border bg-surface-white/60 px-3 py-6 text-center text-xs text-ink-muted">
                            No records in {meta.label}
                          </p>
                        ) : (
                          columnItems.map((opp) => (
                            <article
                              key={opp.id}
                              draggable={capabilities.canMoveStage}
                              onDragStart={
                                capabilities.canMoveStage
                                  ? (event) => {
                                      setDraggedId(opp.id);
                                      event.dataTransfer.setData('text/plain', opp.id);
                                    }
                                  : undefined
                              }
                              onDragEnd={() => {
                                setDraggedId(null);
                                setActiveDropStage(null);
                              }}
                              className="rounded-md border border-surface-border bg-surface-white p-3.5"
                            >
                              <div className="space-y-1.5">
                                <Link
                                  to={`/admin/opportunities/${opp.id}`}
                                  className="block text-sm font-semibold text-navy-950 hover:text-brand-blue hover:underline"
                                >
                                  {opp.title}
                                </Link>
                                <p className="text-xs font-medium text-ink-muted">
                                  {opp.organizationName}
                                </p>
                              </div>

                              <dl className="mt-3 space-y-1.5 border-t border-surface-border pt-2.5 text-xs">
                                <div className="flex items-center justify-between gap-2">
                                  <dt className="text-ink-muted">Value</dt>
                                  <dd className="font-semibold text-navy-950">
                                    {formatOpportunityMoney(opp.value, opp.currency)}
                                  </dd>
                                </div>
                                <div className="flex items-center justify-between gap-2">
                                  <dt className="inline-flex items-center gap-1 text-ink-muted">
                                    <User className="h-3 w-3" aria-hidden="true" />
                                    <span>Owner</span>
                                  </dt>
                                  <dd className="text-ink-primary">{opp.ownerName}</dd>
                                </div>
                                <div className="flex items-center justify-between gap-2">
                                  <dt className="inline-flex items-center gap-1 text-ink-muted">
                                    <Calendar className="h-3 w-3" aria-hidden="true" />
                                    <span>Close</span>
                                  </dt>
                                  <dd className="text-ink-primary">
                                    {formatDate(opp.expectedCloseDate)}
                                  </dd>
                                </div>
                              </dl>

                              <div className="mt-3 space-y-1 border-t border-surface-border pt-2.5">
                                <label
                                  htmlFor={`board-stage-${opp.id}`}
                                  className="block text-[11px] font-medium text-ink-muted"
                                >
                                  Move stage
                                </label>
                                <select
                                  id={`board-stage-${opp.id}`}
                                  aria-label={`Change stage for ${opp.title}`}
                                  value={opp.stage}
                                  disabled={!capabilities.canMoveStage || stageMutation.isPending}
                                  onChange={(event) => handleMoveStage(opp, event.target.value)}
                                  className="h-8 w-full rounded-md border border-surface-border bg-surface-white px-2 text-xs text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue disabled:cursor-not-allowed disabled:bg-surface-canvas disabled:opacity-60"
                                >
                                  {OPPORTUNITY_STAGES.map((optionStage) => (
                                    <option key={optionStage} value={optionStage}>
                                      {getOpportunityStageMeta(optionStage).label}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </article>
                          ))
                        )}
                      </div>
                    </section>
                  );
                })}
              </div>
            )}
          </TabsContent>

          <TabsContent value="list" className="space-y-4">
            <DataTable
              columns={listColumns}
              data={opportunities}
              caption="Sales opportunities table"
              isLoading={isLoading}
              emptyTitle="No opportunities match your view"
              emptyDescription={
                hasActiveFilters
                  ? 'Try clearing your search or stage filter to view opportunities.'
                  : 'No opportunity records have been returned yet.'
              }
            />
            {!isLoading && opportunities.length > 0 ? (
              <Pagination
                page={data?.page || page}
                totalPages={data?.totalPages || 1}
                onPageChange={setPage}
              />
            ) : null}
          </TabsContent>
        </Tabs>
      )}

      <CreateOpportunityDialog
        open={isCreateOpen}
        onOpenChange={setIsCreateOpen}
        canCreate={capabilities.canCreate}
      />
    </div>
  );
}
