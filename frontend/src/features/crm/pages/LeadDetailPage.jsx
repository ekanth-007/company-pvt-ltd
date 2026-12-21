import * as React from 'react';
import { Link, useParams } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { ArrowLeft, ArrowRightCircle, Building2, Loader2, Mail, Phone, Save } from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { ErrorState } from '@/components/feedback/ErrorState';
import { useToast } from '@/components/feedback/ToastProvider';
import { FormField } from '@/components/forms/FormField';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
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
import { ActivityTimeline } from '@/features/crm/components/ActivityTimeline';
import { CrmStatusBadge } from '@/features/crm/components/CrmStatusBadge';
import { CrmSubNav } from '@/features/crm/components/CrmSubNav';
import {
  CRM_PRIORITY_LEVELS,
  CRM_PRIORITY_META,
  ENQUIRY_LEAD_STATUS_META,
  ENQUIRY_LEAD_STATUSES,
} from '@/features/crm/constants/crmVocabulary';
import {
  useActivitiesList,
  useConvertLeadMutation,
  useLeadDetail,
  useUpdateLeadMutation,
} from '@/features/crm/hooks/useCrmQueries';
import { leadQualifySchema } from '@/features/crm/schemas/crmSchemas';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatDate } from '@/lib/utils/formatters';

export function LeadDetailPage() {
  const { id } = useParams();
  const { toast } = useToast();
  useDocumentTitle('Lead Detail');

  const [alsoCreateOpportunity, setAlsoCreateOpportunity] = React.useState(false);

  const detailQuery = useLeadDetail(id);
  const item = detailQuery.data?.item;
  const capabilities = detailQuery.data?.capabilities || {};

  const activitiesQuery = useActivitiesList(
    { entityType: 'LEAD', entityId: id, pageSize: 20 },
    { enabled: Boolean(item) }
  );

  const updateMutation = useUpdateLeadMutation();
  const convertMutation = useConvertLeadMutation();

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(leadQualifySchema),
    defaultValues: {
      status: 'NEW',
      priority: 'MEDIUM',
      ownerName: '',
      qualificationScore: '',
      timeline: '',
      qualificationNotes: '',
    },
  });

  React.useEffect(() => {
    if (item) {
      reset({
        status: item.status || 'NEW',
        priority: item.priority || 'MEDIUM',
        ownerName: item.ownerName || '',
        qualificationScore: item.qualificationScore ?? '',
        timeline: item.timeline || '',
        qualificationNotes: item.qualificationNotes || '',
      });
    }
  }, [item, reset]);

  const onSaveQualification = async (values) => {
    try {
      await updateMutation.mutateAsync({ id, payload: values });
      toast({
        title: 'Lead updated',
        description: 'Qualification details and ownership saved.',
        variant: 'success',
      });
    } catch (err) {
      if (err?.fieldErrors && typeof err.fieldErrors === 'object') {
        for (const [field, message] of Object.entries(err.fieldErrors)) {
          if (message) setError(field, { type: 'server', message: String(message) });
        }
      }
      toast({
        title: 'Update failed',
        description: err?.message || 'Unable to update lead.',
        variant: 'error',
      });
    }
  };

  const handleConvertLead = async () => {
    try {
      const result = await convertMutation.mutateAsync({
        id,
        options: {
          canConvert: capabilities.canConvert,
          payload: alsoCreateOpportunity ? { createOpportunity: true } : {},
        },
      });
      toast({
        title: 'Lead converted',
        description: result?.opportunity?.title
          ? `Converted to contact and opportunity (${result.opportunity.title}).`
          : result?.contact?.fullName
            ? `Converted to contact ${result.contact.fullName}.`
            : 'Lead converted successfully.',
        variant: 'success',
      });
    } catch (err) {
      toast({
        title: 'Lead conversion failed',
        description: err?.message || 'Unable to convert lead.',
        variant: 'error',
      });
    }
  };

  if (detailQuery.isLoading) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading lead detail">
        <CrmSubNav />
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (detailQuery.isError) {
    return (
      <div className="space-y-6">
        <CrmSubNav />
        <ErrorState
          title={
            detailQuery.error?.code === 'API_CONTRACT_PENDING'
              ? 'Lead API Contract Pending'
              : 'Unable to load lead'
          }
          description={detailQuery.error?.message}
          onRetry={() => detailQuery.refetch()}
        />
      </div>
    );
  }

  const canConvert = Boolean(capabilities.canConvert) && item.status !== 'CONVERTED';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="outline" size="sm" asChild>
          <Link to="/admin/crm/leads">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Leads</span>
          </Link>
        </Button>

        {item.status !== 'CONVERTED' ? (
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-ink-primary">
              <input
                type="checkbox"
                checked={alsoCreateOpportunity}
                onChange={(e) => setAlsoCreateOpportunity(e.target.checked)}
                disabled={!canConvert || convertMutation.isPending}
                className="h-4 w-4 rounded border-surface-border text-brand-blue"
              />
              <span>Also create Opportunity</span>
            </label>
            <Button
              variant="primary"
              size="sm"
              disabled={!canConvert || convertMutation.isPending}
              onClick={handleConvertLead}
            >
              {convertMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Converting...</span>
                </>
              ) : (
                <>
                  <ArrowRightCircle className="h-4 w-4" aria-hidden="true" />
                  <span>Convert Lead</span>
                </>
              )}
            </Button>
          </div>
        ) : (
          <Badge variant="success">Converted</Badge>
        )}
      </div>

      <CrmSubNav />

      {!capabilities.canConvert && item.status !== 'CONVERTED' ? (
        <Alert variant="warning" title="Lead Conversion Capability Pending">
          <p>Lead conversion is disabled until enabled by the backend API capability metadata.</p>
        </Alert>
      ) : null}

      {item.status === 'CONVERTED' && item.convertedEntitySummary ? (
        <Alert variant="success" title="Lead Converted">
          <p>Downstream records: {item.convertedEntitySummary}</p>
        </Alert>
      ) : null}

      <header className="space-y-2 rounded-none border border-surface-border border-t-2 border-t-navy-950 bg-surface-white p-5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="neutral">{item.id}</Badge>
          <CrmStatusBadge kind="lead" value={item.status} />
          <CrmStatusBadge kind="priority" value={item.priority} />
        </div>
        <h1 className="type-page-title">{item.name}</h1>
        <p className="text-sm text-ink-muted">
          Created {formatDate(item.createdAt)} · Source: {item.source || 'Direct'} · Service:{' '}
          <span className="font-medium text-ink-primary">{item.serviceInterest || '—'}</span>
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Prospect Profile</CardTitle>
            <CardDescription>Primary contact and organization details.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-ink-muted" aria-hidden="true" />
              <span className="font-medium text-navy-950">{item.company || '—'}</span>
            </div>
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-ink-muted" aria-hidden="true" />
              <span>{item.email || '—'}</span>
            </div>
            <div className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-ink-muted" aria-hidden="true" />
              <span>{item.phone || '—'}</span>
            </div>
            <div className="border-t border-surface-border pt-3 text-xs text-ink-muted">
              Qualification Score:{' '}
              <span className="font-semibold text-navy-950">
                {item.qualificationScore !== undefined && item.qualificationScore !== null
                  ? `${item.qualificationScore}/100`
                  : 'Not scored'}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Qualification &amp; Ownership</CardTitle>
            <CardDescription>
              Update qualification status, owner, score, and target timeline.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form noValidate onSubmit={handleSubmit(onSaveQualification)} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  id="lead-detail-status"
                  label="Status"
                  required
                  error={errors.status?.message}
                >
                  <Controller
                    name="status"
                    control={control}
                    render={({ field }) => (
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                        disabled={!capabilities.canUpdate || updateMutation.isPending}
                      >
                        <SelectTrigger id="lead-detail-status" aria-label="Lead status">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {ENQUIRY_LEAD_STATUSES.map((st) => (
                            <SelectItem key={st} value={st}>
                              {ENQUIRY_LEAD_STATUS_META[st].label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                </FormField>

                <FormField
                  id="lead-detail-priority"
                  label="Priority"
                  required
                  error={errors.priority?.message}
                >
                  <Controller
                    name="priority"
                    control={control}
                    render={({ field }) => (
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                        disabled={!capabilities.canUpdate || updateMutation.isPending}
                      >
                        <SelectTrigger id="lead-detail-priority" aria-label="Lead priority">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {CRM_PRIORITY_LEVELS.map((lvl) => (
                            <SelectItem key={lvl} value={lvl}>
                              {CRM_PRIORITY_META[lvl].label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                </FormField>

                <FormField id="lead-detail-owner" label="Owner" error={errors.ownerName?.message}>
                  <Input
                    placeholder="Assign owner"
                    disabled={!capabilities.canUpdate || updateMutation.isPending}
                    {...register('ownerName')}
                  />
                </FormField>

                <FormField
                  id="lead-detail-score"
                  label="Qualification Score (0-100)"
                  error={errors.qualificationScore?.message}
                >
                  <Input
                    type="number"
                    min="0"
                    max="100"
                    disabled={!capabilities.canUpdate || updateMutation.isPending}
                    {...register('qualificationScore')}
                  />
                </FormField>
              </div>

              <FormField
                id="lead-detail-timeline"
                label="Target Timeline"
                error={errors.timeline?.message}
              >
                <Input
                  placeholder="e.g. Q1 2027"
                  disabled={!capabilities.canUpdate || updateMutation.isPending}
                  {...register('timeline')}
                />
              </FormField>

              <FormField
                id="lead-detail-notes"
                label="Qualification Notes"
                error={errors.qualificationNotes?.message}
              >
                <Textarea
                  rows={3}
                  disabled={!capabilities.canUpdate || updateMutation.isPending}
                  {...register('qualificationNotes')}
                />
              </FormField>

              <Button
                type="submit"
                variant="primary"
                disabled={!capabilities.canUpdate || updateMutation.isPending}
              >
                {updateMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" aria-hidden="true" />
                    <span>Save Qualification</span>
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <ActivityTimeline
        activities={activitiesQuery.data?.items || []}
        isLoading={activitiesQuery.isLoading}
        error={activitiesQuery.error}
        onRetry={() => activitiesQuery.refetch()}
        canLogActivity={Boolean(capabilities.canLogActivity)}
        entityType="LEAD"
        entityId={id}
        entityLabel={item.name}
      />
    </div>
  );
}
