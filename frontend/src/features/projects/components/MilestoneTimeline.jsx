import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { Calendar, Eye, Flag, Loader2, Lock, Pencil, Plus } from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { useToast } from '@/components/feedback/ToastProvider';
import { FormField } from '@/components/forms/FormField';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { Textarea } from '@/components/ui/Textarea';
import {
  MILESTONE_STATUSES,
  VISIBILITY_SCOPES,
  formatProjectDate,
  getMilestoneStatusMeta,
  getVisibilityScopeMeta,
} from '@/features/projects/constants/projectVocabulary';
import {
  useCreateMilestoneMutation,
  useUpdateMilestoneMutation,
} from '@/features/projects/hooks/useProjectQueries';
import { milestoneSchema } from '@/features/projects/schemas/projectSchemas';

function toDateInputValue(isoString) {
  if (!isoString) return '';
  const str = String(isoString);
  return str.length >= 10 ? str.slice(0, 10) : str;
}

/**
 * Chronological Milestone Timeline with progress bars, explicit Client-Visible vs Internal Only
 * boundary treatment, and capability-gated create/update milestone dialogs.
 */
export function MilestoneTimeline({
  projectId,
  milestones = [],
  isLoading = false,
  error = null,
  onRetry,
  canManageMilestones = false,
}) {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingMilestone, setEditingMilestone] = React.useState(null);

  const createMutation = useCreateMilestoneMutation();
  const updateMutation = useUpdateMilestoneMutation();

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(milestoneSchema),
    defaultValues: {
      title: '',
      status: 'PLANNED',
      dueDate: '',
      progressPercent: 0,
      visibilityScope: 'CLIENT_VISIBLE',
      deliverableSummary: '',
      internalNotes: '',
    },
  });

  const openCreateDialog = () => {
    setEditingMilestone(null);
    reset({
      title: '',
      status: 'PLANNED',
      dueDate: '',
      progressPercent: 0,
      visibilityScope: 'CLIENT_VISIBLE',
      deliverableSummary: '',
      internalNotes: '',
    });
    setDialogOpen(true);
  };

  const openEditDialog = (milestone) => {
    setEditingMilestone(milestone);
    reset({
      title: milestone.title || '',
      status: milestone.status || 'PLANNED',
      dueDate: toDateInputValue(milestone.dueDate),
      progressPercent: Number(milestone.progressPercent) || 0,
      visibilityScope: milestone.visibilityScope || 'CLIENT_VISIBLE',
      deliverableSummary: milestone.deliverableSummary || '',
      internalNotes: milestone.internalNotes || '',
    });
    setDialogOpen(true);
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  const onSubmit = async (values) => {
    const normalizedPayload = {
      ...values,
      dueDate: values.dueDate.includes('T') ? values.dueDate : `${values.dueDate}T00:00:00Z`,
    };

    try {
      if (editingMilestone) {
        await updateMutation.mutateAsync({
          projectId,
          milestoneId: editingMilestone.id,
          payload: normalizedPayload,
        });
        toast({
          title: 'Milestone updated',
          description: `${values.title} progress and status saved.`,
          variant: 'success',
        });
      } else {
        await createMutation.mutateAsync({
          projectId,
          payload: normalizedPayload,
        });
        toast({
          title: 'Milestone created',
          description: `${values.title} added to the project timeline.`,
          variant: 'success',
        });
      }
      setDialogOpen(false);
    } catch (err) {
      if (err?.fieldErrors && typeof err.fieldErrors === 'object') {
        for (const [field, message] of Object.entries(err.fieldErrors)) {
          if (message) setError(field, { type: 'server', message: String(message) });
        }
      }
      toast({
        title: editingMilestone ? 'Unable to update milestone' : 'Unable to create milestone',
        description: err?.message || 'Check your milestone fields and try again.',
        variant: 'error',
      });
    }
  };

  const sortedMilestones = React.useMemo(() => {
    return [...milestones].sort((a, b) => {
      const aTime = a?.dueDate ? new Date(a.dueDate).getTime() : 0;
      const bTime = b?.dueDate ? new Date(b.dueDate).getTime() : 0;
      return aTime - bTime;
    });
  }, [milestones]);

  const clientVisibleCount = sortedMilestones.filter(
    (m) => m.visibilityScope === 'CLIENT_VISIBLE'
  ).length;
  const internalOnlyCount = sortedMilestones.length - clientVisibleCount;
  const overallProgress =
    sortedMilestones.length > 0
      ? Math.round(
          sortedMilestones.reduce((sum, item) => sum + (Number(item.progressPercent) || 0), 0) /
            sortedMilestones.length
        )
      : 0;

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <CardTitle className="text-base">Milestone Timeline &amp; Progress</CardTitle>
          <CardDescription>
            Delivery checkpoints with separated client-visible deliverables and internal-only staff
            notes.
          </CardDescription>
        </div>

        <Button
          type="button"
          variant="primary"
          size="sm"
          disabled={!canManageMilestones}
          onClick={openCreateDialog}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add Milestone</span>
        </Button>
      </CardHeader>

      <CardContent className="space-y-4">
        {isLoading ? (
          <div className="space-y-3" aria-busy="true" aria-label="Loading milestones">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : error ? (
          <ErrorState
            title={
              error?.code === 'API_CONTRACT_PENDING'
                ? 'Milestones API Contract Pending'
                : 'Unable to load milestones'
            }
            description={error?.message}
            onRetry={onRetry}
          />
        ) : sortedMilestones.length === 0 ? (
          <EmptyState
            icon={Flag}
            title="No milestones scheduled yet"
            description="Create delivery milestones to track progress, due dates, and client-visible deliverables."
          />
        ) : (
          <>
            <div className="rounded-none border border-surface-border bg-surface-canvas/60 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <p className="text-xs font-semibold font-mono text-ink-muted">
                    Overall Milestone Progress
                  </p>
                  <p className="text-sm font-semibold text-navy-950">
                    {overallProgress}% average across {sortedMilestones.length} milestones
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="success" icon={Eye}>
                    {clientVisibleCount} Client-Visible
                  </Badge>
                  <Badge variant="internal" icon={Lock}>
                    {internalOnlyCount} Internal Only
                  </Badge>
                </div>
              </div>
              <div
                className="mt-3 h-2 w-full overflow-hidden rounded-full bg-surface-border"
                role="progressbar"
                aria-label="Overall milestone completion"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={overallProgress}
              >
                <div
                  className="h-full rounded-full bg-brand-teal transition-[width]"
                  style={{ width: `${overallProgress}%` }}
                />
              </div>
            </div>

            {internalOnlyCount > 0 ? (
              <Alert variant="warning" title="Visibility Boundary Active">
                <p>
                  Items marked <strong>Internal Only</strong> and internal staff notes are strictly
                  excluded from client portal responses and views.
                </p>
              </Alert>
            ) : null}

            <ol className="relative space-y-4 border-l-2 border-surface-border pl-5">
              {sortedMilestones.map((milestone) => {
                const statusMeta = getMilestoneStatusMeta(milestone.status);
                const visibilityMeta = getVisibilityScopeMeta(milestone.visibilityScope);
                const isClientVisible = visibilityMeta.value === 'CLIENT_VISIBLE';
                const progress = Math.min(100, Math.max(0, Number(milestone.progressPercent) || 0));

                return (
                  <li
                    key={milestone.id}
                    className={`relative rounded-none border p-4 ${
                      isClientVisible
                        ? 'border-surface-border bg-surface-white'
                        : 'border-navy-800/30 bg-surface-canvas'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`absolute -left-[27px] top-5 h-3 w-3 rounded-full border-2 border-surface-white ${
                        milestone.status === 'COMPLETED'
                          ? 'bg-brand-teal'
                          : milestone.status === 'AT_RISK' || milestone.status === 'BLOCKED'
                            ? 'bg-amber-500'
                            : 'bg-brand-blue'
                      }`}
                    />

                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                          <Badge
                            variant={visibilityMeta.badgeVariant}
                            icon={isClientVisible ? Eye : Lock}
                          >
                            {visibilityMeta.label}
                          </Badge>
                          <span className="inline-flex items-center gap-1 text-xs text-ink-muted">
                            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Due {formatProjectDate(milestone.dueDate)}</span>
                          </span>
                        </div>
                        <h4 className="text-sm font-semibold text-navy-950">{milestone.title}</h4>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-navy-950">{progress}%</span>
                        {canManageMilestones ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => openEditDialog(milestone)}
                            aria-label={`Edit milestone ${milestone.title}`}
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Update</span>
                          </Button>
                        ) : null}
                      </div>
                    </div>

                    <div
                      className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-surface-border"
                      role="progressbar"
                      aria-label={`${milestone.title} progress`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={progress}
                    >
                      <div
                        className="h-full rounded-full bg-brand-blue transition-[width]"
                        style={{ width: `${progress}%` }}
                      />
                    </div>

                    {milestone.deliverableSummary ? (
                      <p className="mt-3 text-sm text-ink-primary">
                        {milestone.deliverableSummary}
                      </p>
                    ) : null}

                    {milestone.internalNotes ? (
                      <div
                        className="mt-3 rounded-md border border-navy-800/20 bg-navy-950/5 px-3 py-2 text-xs text-navy-950"
                        aria-label="Internal staff note"
                      >
                        <p className="inline-flex items-center gap-1.5 font-semibold">
                          <Lock className="h-3 w-3" aria-hidden="true" />
                          <span>Internal Staff Note (Not Client-Visible)</span>
                        </p>
                        <p className="mt-1 text-ink-muted">{milestone.internalNotes}</p>
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ol>
          </>
        )}
      </CardContent>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {editingMilestone ? 'Update Milestone' : 'Create Project Milestone'}
            </DialogTitle>
            <DialogDescription>
              Configure milestone progress, due date, and visibility scope. Internal staff notes are
              always stored separately from client-visible summaries.
            </DialogDescription>
          </DialogHeader>

          <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              id="milestone-title"
              label="Milestone Title"
              required
              error={errors.title?.message}
            >
              <Input
                placeholder="M3: UAT & Production Cutover"
                disabled={isPending}
                {...register('title')}
              />
            </FormField>

            <div className="grid gap-3 sm:grid-cols-2">
              <FormField
                id="milestone-status"
                label="Milestone Status"
                required
                error={errors.status?.message}
              >
                <Controller
                  control={control}
                  name="status"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger aria-label="Milestone status">
                        <SelectValue placeholder="Select status" />
                      </SelectTrigger>
                      <SelectContent>
                        {MILESTONE_STATUSES.map((status) => (
                          <SelectItem key={status} value={status}>
                            {getMilestoneStatusMeta(status).label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>

              <FormField
                id="milestone-visibility"
                label="Visibility Scope"
                required
                error={errors.visibilityScope?.message}
              >
                <Controller
                  control={control}
                  name="visibilityScope"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger aria-label="Milestone visibility scope">
                        <SelectValue placeholder="Select visibility" />
                      </SelectTrigger>
                      <SelectContent>
                        {VISIBILITY_SCOPES.map((scope) => (
                          <SelectItem key={scope} value={scope}>
                            {getVisibilityScopeMeta(scope).label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>

              <FormField
                id="milestone-due-date"
                label="Due Date"
                required
                error={errors.dueDate?.message}
              >
                <Input type="date" disabled={isPending} {...register('dueDate')} />
              </FormField>

              <FormField
                id="milestone-progress"
                label="Progress (%)"
                required
                error={errors.progressPercent?.message}
              >
                <Input
                  type="number"
                  min={0}
                  max={100}
                  disabled={isPending}
                  {...register('progressPercent')}
                />
              </FormField>
            </div>

            <FormField
              id="milestone-deliverable-summary"
              label="Deliverable Summary (Client-Facing when Client-Visible)"
              error={errors.deliverableSummary?.message}
            >
              <Textarea
                rows={2}
                placeholder="Key acceptance deliverables and checkpoint outcomes..."
                disabled={isPending}
                {...register('deliverableSummary')}
              />
            </FormField>

            <FormField
              id="milestone-internal-notes"
              label="Internal Staff Notes (Never Client-Visible)"
              error={errors.internalNotes?.message}
            >
              <Textarea
                rows={2}
                placeholder="Internal delivery risks, staffing notes, or QA blockers..."
                disabled={isPending}
                {...register('internalNotes')}
              />
            </FormField>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
                disabled={isPending}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary" disabled={isPending}>
                {isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <span>{editingMilestone ? 'Save Milestone' : 'Create Milestone'}</span>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
