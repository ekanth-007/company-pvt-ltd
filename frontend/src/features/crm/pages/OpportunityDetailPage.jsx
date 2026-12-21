import * as React from 'react';
import { Link, useParams } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import {
  ArrowLeft,
  Building2,
  Calendar,
  Clock,
  DollarSign,
  Loader2,
  Mail,
  User,
} from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { useToast } from '@/components/feedback/ToastProvider';
import { FormField } from '@/components/forms/FormField';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { Textarea } from '@/components/ui/Textarea';
import {
  useOpportunityDetail,
  useUpdateOpportunityStageMutation,
} from '@/features/crm/hooks/useOpportunityQueries';
import {
  getOpportunityStageMeta,
  OPPORTUNITY_STAGES,
  opportunityStageUpdateSchema,
} from '@/features/crm/schemas/opportunitySchemas';
import { API_CONTRACT_PENDING_CODE } from '@/features/crm/services/opportunityService';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatCurrencyDisplay, formatDate } from '@/lib/utils/formatters';

const selectClassName =
  'flex h-10 w-full rounded-md border border-surface-border bg-surface-white px-3 py-2 text-sm text-ink-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-surface-canvas disabled:opacity-60 aria-[invalid=true]:border-red-500';

function formatDetailValue(value, currency) {
  if (value === null || value === undefined || value === '') {
    return 'Pending quote';
  }
  return formatCurrencyDisplay(value, currency || 'INR');
}

export function OpportunityDetailPage() {
  const { id } = useParams();
  const { toast } = useToast();
  const { data, isLoading, error, refetch } = useOpportunityDetail(id);

  const opportunity = data?.item || null;
  const capabilities = data?.capabilities || {
    canCreate: false,
    canMoveStage: false,
    canEdit: false,
  };

  useDocumentTitle(
    opportunity?.title ? `${opportunity.title} — Opportunity` : 'Opportunity Detail'
  );

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(opportunityStageUpdateSchema),
    defaultValues: {
      stage: opportunity?.stage || 'NEW',
      note: '',
    },
  });

  React.useEffect(() => {
    if (opportunity?.stage) {
      reset({
        stage: opportunity.stage,
        note: '',
      });
    }
  }, [opportunity?.stage, reset]);

  const stageMutation = useUpdateOpportunityStageMutation({
    onSuccess: (result) => {
      const meta = getOpportunityStageMeta(result.item?.stage);
      toast({
        title: 'Opportunity stage updated',
        description: `Moved to ${meta.label}.`,
        variant: 'success',
      });
      reset({
        stage: result.item?.stage || opportunity?.stage || 'NEW',
        note: '',
      });
    },
    onError: (err) => {
      if (err?.fieldErrors && typeof err.fieldErrors === 'object') {
        if (err.fieldErrors.stage) {
          setError('stage', { type: 'server', message: String(err.fieldErrors.stage) });
        }
        if (err.fieldErrors.note) {
          setError('note', { type: 'server', message: String(err.fieldErrors.note) });
        }
      }
    },
  });

  const onSubmitStage = (values) => {
    if (!capabilities.canMoveStage || !opportunity?.id) return;
    stageMutation.mutate({
      id: opportunity.id,
      stage: values.stage,
      note: values.note,
    });
  };

  if (isLoading) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading opportunity details">
        <Skeleton className="h-8 w-64" />
        <div className="grid gap-4 md:grid-cols-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (error) {
    const isPending = error.code === API_CONTRACT_PENDING_CODE;
    return (
      <div className="space-y-4">
        <Link
          to="/admin/opportunities"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-blue hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Opportunities & Pipeline</span>
        </Link>
        <ErrorState
          title={
            isPending
              ? 'Opportunity detail API contract pending'
              : error.status === 404
                ? 'Opportunity not found'
                : 'Unable to load opportunity'
          }
          description={error.message}
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  if (!opportunity) {
    return (
      <div className="space-y-4">
        <Link
          to="/admin/opportunities"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-blue hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Opportunities & Pipeline</span>
        </Link>
        <EmptyState
          title="Opportunity not found"
          description="This opportunity record is unavailable or may have been removed."
          action={
            <Button asChild variant="outline" size="sm">
              <Link to="/admin/opportunities">Return to Pipeline</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const stageMeta = getOpportunityStageMeta(opportunity.stage);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <Link
            to="/admin/opportunities"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-blue hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Opportunities & Pipeline</span>
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="type-page-title">{opportunity.title}</h1>
            <Badge variant={stageMeta.badgeVariant}>{stageMeta.label}</Badge>
          </div>
          {opportunity.serviceInterest ? (
            <p className="text-sm text-ink-muted">
              Service interest:{' '}
              <span className="text-ink-primary">{opportunity.serviceInterest}</span>
            </p>
          ) : null}
        </div>
        <Button asChild size="sm" variant="primary">
          <Link
            to={`/admin/sales/quotations/new?opportunityId=${encodeURIComponent(opportunity.id)}${
              opportunity.organizationId ? `&organizationId=${encodeURIComponent(opportunity.organizationId)}` : ''
            }${opportunity.organizationName ? `&clientName=${encodeURIComponent(opportunity.organizationName)}` : ''}${
              opportunity.title ? `&title=${encodeURIComponent(opportunity.title)}` : ''
            }${opportunity.contactName ? `&contactName=${encodeURIComponent(opportunity.contactName)}` : ''}${
              opportunity.contactEmail ? `&contactEmail=${encodeURIComponent(opportunity.contactEmail)}` : ''
            }`}
          >
            Create Quotation
          </Link>
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-1.5 text-xs font-semibold font-mono text-ink-muted">
              <DollarSign className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Opportunity Value</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-bold text-navy-950">
              {formatDetailValue(opportunity.value, opportunity.currency)}
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              Backend-returned ({opportunity.currency || '—'})
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-semibold font-mono text-ink-muted">
              Pipeline Stage
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Badge variant={stageMeta.badgeVariant}>{stageMeta.label}</Badge>
            </div>
            <p className="mt-1.5 text-xs text-ink-muted">{stageMeta.description}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-1.5 text-xs font-semibold font-mono text-ink-muted">
              <User className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Owner</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-base font-semibold text-navy-950">{opportunity.ownerName}</p>
            <p className="mt-1 text-xs text-ink-muted">Assigned sales owner</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-1.5 text-xs font-semibold font-mono text-ink-muted">
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Expected Close Date</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-base font-semibold text-navy-950">
              {formatDate(opportunity.expectedCloseDate)}
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              Updated {formatDate(opportunity.updatedAt)}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Organization & Primary Contact</CardTitle>
              <CardDescription>
                Associated client organization and stakeholder links.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-md border border-surface-border bg-surface-canvas/50 p-4">
                <p className="flex items-center gap-1.5 text-xs font-semibold font-mono text-ink-muted">
                  <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Organization</span>
                </p>
                {opportunity.organizationId ? (
                  <Link
                    to={`/admin/crm/organizations/${opportunity.organizationId}`}
                    className="mt-1.5 inline-block text-sm font-semibold text-brand-blue hover:underline"
                  >
                    {opportunity.organizationName}
                  </Link>
                ) : (
                  <p className="mt-1.5 text-sm font-semibold text-navy-950">
                    {opportunity.organizationName}
                  </p>
                )}
              </div>

              <div className="rounded-md border border-surface-border bg-surface-canvas/50 p-4">
                <p className="flex items-center gap-1.5 text-xs font-semibold font-mono text-ink-muted">
                  <User className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Primary Contact</span>
                </p>
                {opportunity.contactName ? (
                  <div className="mt-1.5 space-y-1">
                    {opportunity.contactId ? (
                      <Link
                        to={`/admin/crm/contacts/${opportunity.contactId}`}
                        className="inline-block text-sm font-semibold text-brand-blue hover:underline"
                      >
                        {opportunity.contactName}
                      </Link>
                    ) : (
                      <p className="text-sm font-semibold text-navy-950">
                        {opportunity.contactName}
                      </p>
                    )}
                    {opportunity.contactEmail ? (
                      <p className="flex items-center gap-1.5 text-xs text-ink-muted">
                        <Mail className="h-3 w-3" aria-hidden="true" />
                        <span>{opportunity.contactEmail}</span>
                      </p>
                    ) : null}
                  </div>
                ) : (
                  <p className="mt-1.5 text-sm text-ink-muted">No primary contact linked.</p>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Scope & Deal Notes</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-line text-sm leading-relaxed text-ink-primary">
                {opportunity.notes || 'No notes recorded for this opportunity yet.'}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Stage Transition History</CardTitle>
              <CardDescription>Recorded pipeline updates for this opportunity.</CardDescription>
            </CardHeader>
            <CardContent>
              {opportunity.stageHistory?.length ? (
                <ol className="space-y-3">
                  {opportunity.stageHistory.map((entry, idx) => {
                    const entryMeta = getOpportunityStageMeta(entry.stage);
                    return (
                      <li
                        key={`${entry.stage}-${entry.changedAt || idx}`}
                        className="flex flex-col gap-1 rounded-md border border-surface-border bg-surface-canvas/40 p-3 sm:flex-row sm:items-start sm:justify-between"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant={entryMeta.badgeVariant}>{entryMeta.label}</Badge>
                            {entry.changedBy ? (
                              <span className="text-xs font-medium text-ink-muted">
                                by {entry.changedBy}
                              </span>
                            ) : null}
                          </div>
                          {entry.note ? (
                            <p className="text-sm text-ink-primary">{entry.note}</p>
                          ) : null}
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-1 text-xs text-ink-muted">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          <span>{formatDate(entry.changedAt)}</span>
                        </span>
                      </li>
                    );
                  })}
                </ol>
              ) : (
                <p className="text-sm text-ink-muted">No stage transition history returned yet.</p>
              )}
            </CardContent>
          </Card>
        </div>

        <div>
          <Card>
            <CardHeader>
              <CardTitle>Update Pipeline Stage</CardTitle>
              <CardDescription>
                Move this opportunity through approved sales stages.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {!capabilities.canMoveStage ? (
                <Alert variant="info" title="Stage updates disabled">
                  Backend capability <code>capabilities.canMoveStage</code> is required to move
                  pipeline stages.
                </Alert>
              ) : null}

              {stageMutation.error ? (
                <Alert variant="error" title="Could not update stage">
                  {stageMutation.error.message}
                </Alert>
              ) : null}

              <form onSubmit={handleSubmit(onSubmitStage)} className="space-y-4" noValidate>
                <FormField
                  id="detail-stage-select"
                  label="Target stage"
                  required
                  error={errors.stage?.message}
                >
                  <select
                    className={selectClassName}
                    disabled={!capabilities.canMoveStage || stageMutation.isPending}
                    {...register('stage')}
                  >
                    {OPPORTUNITY_STAGES.map((stage) => (
                      <option key={stage} value={stage}>
                        {getOpportunityStageMeta(stage).label}
                      </option>
                    ))}
                  </select>
                </FormField>

                <FormField
                  id="detail-stage-note"
                  label="Transition note"
                  hint="Optional context for the stage history log."
                  error={errors.note?.message}
                >
                  <Textarea
                    rows={3}
                    placeholder="e.g., Proposal sent to client procurement team"
                    disabled={!capabilities.canMoveStage || stageMutation.isPending}
                    {...register('note')}
                  />
                </FormField>

                <Button
                  type="submit"
                  className="w-full"
                  disabled={!capabilities.canMoveStage || stageMutation.isPending}
                >
                  {stageMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Updating Stage...</span>
                    </>
                  ) : (
                    <span>Save Stage Update</span>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
