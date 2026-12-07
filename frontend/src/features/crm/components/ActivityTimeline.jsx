import * as React from 'react';
import { Link } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { Loader2, Plus } from 'lucide-react';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { useToast } from '@/components/feedback/ToastProvider';
import { FormField } from '@/components/forms/FormField';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { Textarea } from '@/components/ui/Textarea';
import { CrmStatusBadge } from '@/features/crm/components/CrmStatusBadge';
import {
  ACTIVITY_TYPE_META,
  ACTIVITY_TYPES,
  CRM_ENTITY_LABELS,
  CRM_ENTITY_TYPES,
} from '@/features/crm/constants/crmVocabulary';
import { useCreateActivityMutation } from '@/features/crm/hooks/useCrmQueries';
import { activitySchema } from '@/features/crm/schemas/crmSchemas';
import { formatDate } from '@/lib/utils/formatters';

function getEntityLink(entityType, entityId) {
  if (!entityType || !entityId) return null;
  switch (String(entityType).toUpperCase()) {
    case 'ENQUIRY':
      return `/admin/enquiries/${entityId}`;
    case 'LEAD':
      return `/admin/crm/leads/${entityId}`;
    case 'CONTACT':
      return `/admin/crm/contacts/${entityId}`;
    case 'ORGANIZATION':
      return `/admin/crm/organizations/${entityId}`;
    case 'OPPORTUNITY':
      return `/admin/opportunities/${entityId}`;
    default:
      return null;
  }
}

/**
 * Reusable CRM Activity Timeline with optional capability-gated Log Activity dialog.
 */
export function ActivityTimeline({
  title = 'Activity Timeline',
  description = 'Calls, emails, meetings, WhatsApp messages, tasks, and internal notes.',
  activities = [],
  isLoading = false,
  error = null,
  onRetry,
  canLogActivity = false,
  entityType = '',
  entityId = '',
  entityLabel = '',
  showEntityLink = false,
  emptyTitle = 'No activities logged yet',
  emptyDescription = 'Logged calls, emails, meetings, WhatsApp updates, tasks, and notes will appear here.',
}) {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const createMutation = useCreateActivityMutation();

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(activitySchema),
    defaultValues: {
      type: 'CALL',
      subject: '',
      summary: '',
      entityType: entityType || '',
      entityId: entityId || '',
      entityLabel: entityLabel || '',
      ownerName: '',
    },
  });

  React.useEffect(() => {
    if (dialogOpen) {
      reset({
        type: 'CALL',
        subject: '',
        summary: '',
        entityType: entityType || '',
        entityId: entityId || '',
        entityLabel: entityLabel || '',
        ownerName: '',
      });
    }
  }, [dialogOpen, entityType, entityId, entityLabel, reset]);

  const onSubmit = async (values) => {
    try {
      await createMutation.mutateAsync(values);
      toast({
        title: 'Activity logged',
        description: `${ACTIVITY_TYPE_META[values.type]?.label || values.type} activity recorded.`,
        variant: 'success',
      });
      setDialogOpen(false);
    } catch (err) {
      if (err?.fieldErrors && typeof err.fieldErrors === 'object') {
        for (const [field, message] of Object.entries(err.fieldErrors)) {
          if (message) {
            setError(field, { type: 'server', message: String(message) });
          }
        }
      }
      toast({
        title: 'Unable to log activity',
        description: err?.message || 'Please check the form and try again.',
        variant: 'error',
      });
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <CardTitle className="text-base">{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>

        {canLogActivity ? (
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="primary" size="sm">
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Log Activity</span>
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Log CRM Activity</DialogTitle>
                <DialogDescription>
                  Record a call, email, meeting, WhatsApp update, task, or internal note.
                </DialogDescription>
              </DialogHeader>
              <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  id="activity-type"
                  label="Activity Type"
                  required
                  error={errors.type?.message}
                >
                  <Controller
                    name="type"
                    control={control}
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger id="activity-type">
                          <SelectValue placeholder="Select activity type" />
                        </SelectTrigger>
                        <SelectContent>
                          {ACTIVITY_TYPES.map((type) => (
                            <SelectItem key={type} value={type}>
                              {ACTIVITY_TYPE_META[type].label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                </FormField>

                <FormField
                  id="activity-subject"
                  label="Subject"
                  required
                  error={errors.subject?.message}
                >
                  <Input
                    placeholder="Discovery call summary or follow-up item"
                    disabled={createMutation.isPending}
                    {...register('subject')}
                  />
                </FormField>

                <FormField
                  id="activity-summary"
                  label="Summary"
                  required
                  error={errors.summary?.message}
                >
                  <Textarea
                    rows={4}
                    placeholder="Capture key outcomes, next steps, or client context..."
                    disabled={createMutation.isPending}
                    {...register('summary')}
                  />
                </FormField>

                {!entityType ? (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <FormField
                      id="activity-entity-type"
                      label="Related Record Type"
                      error={errors.entityType?.message}
                    >
                      <Controller
                        name="entityType"
                        control={control}
                        render={({ field }) => (
                          <Select
                            value={field.value || 'NONE'}
                            onValueChange={(val) => field.onChange(val === 'NONE' ? '' : val)}
                          >
                            <SelectTrigger id="activity-entity-type">
                              <SelectValue placeholder="Optional record type" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="NONE">None</SelectItem>
                              {CRM_ENTITY_TYPES.map((type) => (
                                <SelectItem key={type} value={type}>
                                  {CRM_ENTITY_LABELS[type]}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      />
                    </FormField>
                    <FormField
                      id="activity-entity-label"
                      label="Related Record Name / ID"
                      error={errors.entityLabel?.message}
                    >
                      <Input
                        placeholder="e.g. Sahyadri FinTech"
                        disabled={createMutation.isPending}
                        {...register('entityLabel')}
                      />
                    </FormField>
                  </div>
                ) : null}

                <FormField
                  id="activity-owner"
                  label="Logged By / Owner"
                  error={errors.ownerName?.message}
                >
                  <Input
                    placeholder="e.g. Rohan Deshmukh"
                    disabled={createMutation.isPending}
                    {...register('ownerName')}
                  />
                </FormField>

                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setDialogOpen(false)}
                    disabled={createMutation.isPending}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" variant="primary" disabled={createMutation.isPending}>
                    {createMutation.isPending ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        <span>Saving...</span>
                      </>
                    ) : (
                      <span>Save Activity</span>
                    )}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        ) : null}
      </CardHeader>

      <CardContent>
        {isLoading ? (
          <div className="space-y-3" aria-busy="true" aria-label="Loading activities">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        ) : error ? (
          <ErrorState
            title={
              error?.code === 'API_CONTRACT_PENDING'
                ? 'Activities API Contract Pending'
                : 'Unable to load activities'
            }
            description={error?.message}
            onRetry={onRetry}
          />
        ) : activities.length === 0 ? (
          <EmptyState title={emptyTitle} description={emptyDescription} />
        ) : (
          <ol className="space-y-3">
            {activities.map((activity) => {
              const link = showEntityLink
                ? getEntityLink(activity.entityType, activity.entityId)
                : null;
              return (
                <li
                  key={activity.id}
                  className="rounded-none border border-surface-border bg-surface-canvas/50 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <CrmStatusBadge kind="activity" value={activity.type} />
                      <h4 className="text-sm font-semibold text-navy-950">{activity.subject}</h4>
                    </div>
                    <span className="text-xs text-ink-muted">
                      {formatDate(activity.occurredAt, {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-ink-primary">{activity.summary}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-muted">
                    {activity.ownerName ? <span>Owner: {activity.ownerName}</span> : null}
                    {activity.entityLabel || activity.entityId ? (
                      <span>
                        Record:{' '}
                        {link ? (
                          <Link
                            to={link}
                            className="font-medium text-brand-blue underline hover:text-navy-800"
                          >
                            {activity.entityLabel || activity.entityId}
                          </Link>
                        ) : (
                          <span>{activity.entityLabel || activity.entityId}</span>
                        )}
                      </span>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
