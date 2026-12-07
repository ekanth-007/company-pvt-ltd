import * as React from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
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
  useConvertEnquiryToLeadMutation,
  useEnquiryDetail,
  useUpdateEnquiryMutation,
} from '@/features/crm/hooks/useCrmQueries';
import { enquiryUpdateSchema } from '@/features/crm/schemas/crmSchemas';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatDate } from '@/lib/utils/formatters';

export function EnquiryDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  useDocumentTitle('Enquiry Detail');

  const detailQuery = useEnquiryDetail(id);
  const item = detailQuery.data?.item;
  const capabilities = detailQuery.data?.capabilities || {};

  const activitiesQuery = useActivitiesList(
    { entityType: 'ENQUIRY', entityId: id, pageSize: 20 },
    { enabled: Boolean(item) }
  );

  const updateMutation = useUpdateEnquiryMutation();
  const convertMutation = useConvertEnquiryToLeadMutation();

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(enquiryUpdateSchema),
    defaultValues: {
      status: 'NEW',
      priority: 'MEDIUM',
      ownerName: '',
      notes: '',
    },
  });

  React.useEffect(() => {
    if (item) {
      reset({
        status: item.status || 'NEW',
        priority: item.priority || 'MEDIUM',
        ownerName: item.ownerName || '',
        notes: item.notes || '',
      });
    }
  }, [item, reset]);

  const onUpdate = async (values) => {
    try {
      await updateMutation.mutateAsync({ id, payload: values });
      toast({
        title: 'Enquiry updated',
        description: 'Status, priority, and owner details saved.',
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
        description: err?.message || 'Unable to update enquiry.',
        variant: 'error',
      });
    }
  };

  const handleConvertToLead = async () => {
    try {
      const result = await convertMutation.mutateAsync({
        id,
        options: { canConvertToLead: capabilities.canConvertToLead },
      });
      toast({
        title: 'Enquiry converted to lead',
        description: result?.lead?.id
          ? `Created lead ${result.lead.id}.`
          : 'Enquiry has been converted to a lead.',
        variant: 'success',
      });
      if (result?.lead?.id) {
        navigate(`/admin/crm/leads/${result.lead.id}`);
      }
    } catch (err) {
      toast({
        title: 'Conversion failed',
        description: err?.message || 'Unable to convert enquiry.',
        variant: 'error',
      });
    }
  };

  if (detailQuery.isLoading) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading enquiry detail">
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
              ? 'Enquiry API Contract Pending'
              : 'Unable to load enquiry'
          }
          description={detailQuery.error?.message}
          onRetry={() => detailQuery.refetch()}
        />
      </div>
    );
  }

  const canConvert = Boolean(capabilities.canConvertToLead) && item.status !== 'CONVERTED';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="outline" size="sm" asChild>
          <Link to="/admin/enquiries">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Enquiries</span>
          </Link>
        </Button>

        <div className="flex flex-wrap items-center gap-2">
          {item.status === 'CONVERTED' && item.convertedLeadId ? (
            <Button variant="outline" size="sm" asChild>
              <Link to={`/admin/crm/leads/${item.convertedLeadId}`}>
                <ArrowRightCircle className="h-4 w-4" aria-hidden="true" />
                <span>View Converted Lead</span>
              </Link>
            </Button>
          ) : (
            <Button
              variant="primary"
              size="sm"
              disabled={!canConvert || convertMutation.isPending}
              onClick={handleConvertToLead}
            >
              {convertMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Converting...</span>
                </>
              ) : (
                <>
                  <ArrowRightCircle className="h-4 w-4" aria-hidden="true" />
                  <span>Convert to Lead</span>
                </>
              )}
            </Button>
          )}
        </div>
      </div>

      <CrmSubNav />

      {!capabilities.canConvertToLead && item.status !== 'CONVERTED' ? (
        <Alert variant="warning" title="Conversion Capability Pending">
          <p>
            Enquiry-to-Lead conversion is disabled until supported by the backend API capability
            metadata.
          </p>
        </Alert>
      ) : null}

      <header className="space-y-2 rounded-none border border-surface-border border-t-2 border-t-navy-950 bg-surface-white p-5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="neutral">{item.id}</Badge>
          <CrmStatusBadge kind="enquiry" value={item.status} />
          <CrmStatusBadge kind="priority" value={item.priority} />
        </div>
        <h1 className="type-page-title">{item.name}</h1>
        <p className="text-sm text-ink-muted">
          Received {formatDate(item.createdAt)} · Source: {item.source || 'Direct'} · Service:{' '}
          <span className="font-medium text-ink-primary">{item.serviceInterest || '—'}</span>
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Enquiry Context</CardTitle>
            <CardDescription>Prospect contact details and submitted project scope.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              <div className="space-y-1">
                <dt className="text-xs font-medium text-ink-muted">Company</dt>
                <dd className="flex items-center gap-1.5 font-medium text-navy-950">
                  <Building2 className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                  <span>{item.company || '—'}</span>
                </dd>
              </div>
              <div className="space-y-1">
                <dt className="text-xs font-medium text-ink-muted">Email</dt>
                <dd className="flex items-center gap-1.5 text-ink-primary">
                  <Mail className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                  <span>{item.email || '—'}</span>
                </dd>
              </div>
              <div className="space-y-1">
                <dt className="text-xs font-medium text-ink-muted">Phone</dt>
                <dd className="flex items-center gap-1.5 text-ink-primary">
                  <Phone className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                  <span>{item.phone || '—'}</span>
                </dd>
              </div>
              <div className="space-y-1">
                <dt className="text-xs font-medium text-ink-muted">Budget &amp; Timeline</dt>
                <dd className="text-ink-primary">
                  {[item.budgetRange, item.timeline].filter(Boolean).join(' · ') || '—'}
                </dd>
              </div>
            </dl>

            <div className="rounded-none border border-surface-border bg-surface-canvas/50 p-4">
              <p className="text-xs font-semibold font-mono text-ink-muted">
                Enquiry Message
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-primary">
                {item.message || 'No message body provided.'}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Triage &amp; Assignment</CardTitle>
            <CardDescription>Update status, priority, and assigned owner.</CardDescription>
          </CardHeader>
          <CardContent>
            <form noValidate onSubmit={handleSubmit(onUpdate)} className="space-y-4">
              <FormField id="enq-status" label="Status" required error={errors.status?.message}>
                <Controller
                  name="status"
                  control={control}
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={field.onChange}
                      disabled={!capabilities.canUpdate || updateMutation.isPending}
                    >
                      <SelectTrigger id="enq-status" aria-label="Enquiry status">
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
                id="enq-priority"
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
                      <SelectTrigger id="enq-priority" aria-label="Enquiry priority">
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

              <FormField id="enq-owner" label="Owner" error={errors.ownerName?.message}>
                <Input
                  placeholder="Assign sales owner"
                  disabled={!capabilities.canUpdate || updateMutation.isPending}
                  {...register('ownerName')}
                />
              </FormField>

              <FormField id="enq-notes" label="Triage Notes" error={errors.notes?.message}>
                <Textarea
                  rows={3}
                  placeholder="Internal review notes..."
                  disabled={!capabilities.canUpdate || updateMutation.isPending}
                  {...register('notes')}
                />
              </FormField>

              <Button
                type="submit"
                variant="primary"
                className="w-full"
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
                    <span>Save Enquiry Changes</span>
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
        entityType="ENQUIRY"
        entityId={id}
        entityLabel={item.name}
      />
    </div>
  );
}
