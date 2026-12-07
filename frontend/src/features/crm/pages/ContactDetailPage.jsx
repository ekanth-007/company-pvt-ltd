import * as React from 'react';
import { Link, useParams } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { ArrowLeft, Briefcase, Building2, Loader2, Mail, Phone, Save } from 'lucide-react';
import { ErrorState } from '@/components/feedback/ErrorState';
import { useToast } from '@/components/feedback/ToastProvider';
import { FormField } from '@/components/forms/FormField';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Skeleton';
import { Textarea } from '@/components/ui/Textarea';
import { ActivityTimeline } from '@/features/crm/components/ActivityTimeline';
import { CrmSubNav } from '@/features/crm/components/CrmSubNav';
import {
  useActivitiesList,
  useContactDetail,
  useUpdateContactMutation,
} from '@/features/crm/hooks/useCrmQueries';
import { contactSchema } from '@/features/crm/schemas/crmSchemas';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function ContactDetailPage() {
  const { id } = useParams();
  const { toast } = useToast();
  useDocumentTitle('Contact Detail');

  const detailQuery = useContactDetail(id);
  const item = detailQuery.data?.item;
  const capabilities = detailQuery.data?.capabilities || {};

  const activitiesQuery = useActivitiesList(
    { entityType: 'CONTACT', entityId: id, pageSize: 20 },
    { enabled: Boolean(item) }
  );

  const updateMutation = useUpdateContactMutation();

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      fullName: '',
      email: '',
      phone: '',
      jobTitle: '',
      organizationId: '',
      organizationName: '',
      notes: '',
    },
  });

  React.useEffect(() => {
    if (item) {
      reset({
        fullName: item.fullName || '',
        email: item.email || '',
        phone: item.phone || '',
        jobTitle: item.jobTitle || '',
        organizationId: item.organizationId || '',
        organizationName: item.organizationName || '',
        notes: item.notes || '',
      });
    }
  }, [item, reset]);

  const onSave = async (values) => {
    try {
      await updateMutation.mutateAsync({ id, payload: values });
      toast({
        title: 'Contact updated',
        description: 'Contact profile changes saved.',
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
        description: err?.message || 'Unable to update contact.',
        variant: 'error',
      });
    }
  };

  if (detailQuery.isLoading) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading contact profile">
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
              ? 'Contact API Contract Pending'
              : 'Unable to load contact'
          }
          description={detailQuery.error?.message}
          onRetry={() => detailQuery.refetch()}
        />
      </div>
    );
  }

  const orgId = item.organization?.id || item.organizationId;
  const orgName = item.organization?.name || item.organizationName;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="outline" size="sm" asChild>
          <Link to="/admin/crm/contacts">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Contacts</span>
          </Link>
        </Button>
      </div>

      <CrmSubNav />

      <header className="space-y-2 rounded-none border border-surface-border border-t-2 border-t-navy-950 bg-surface-white p-5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="neutral">{item.id}</Badge>
        </div>
        <h1 className="type-page-title">{item.fullName}</h1>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <Briefcase className="h-4 w-4" aria-hidden="true" />
            <span>{item.jobTitle || 'Stakeholder'}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Mail className="h-4 w-4" aria-hidden="true" />
            <span>{item.email || '—'}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Phone className="h-4 w-4" aria-hidden="true" />
            <span>{item.phone || '—'}</span>
          </span>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Linked Organization</CardTitle>
            <CardDescription>Associated company account in CRM.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {orgId ? (
              <div className="space-y-2">
                <div className="flex items-center gap-2 font-semibold text-navy-950">
                  <Building2 className="h-4 w-4 text-brand-blue" aria-hidden="true" />
                  <span>{orgName || orgId}</span>
                </div>
                {item.organization?.industry ? (
                  <p className="text-xs text-ink-muted">Industry: {item.organization.industry}</p>
                ) : null}
                <Button variant="outline" size="sm" asChild>
                  <Link to={`/admin/crm/organizations/${orgId}`}>View Organization</Link>
                </Button>
              </div>
            ) : (
              <p className="text-ink-muted">
                {orgName ? `Organization: ${orgName}` : 'No linked organization recorded.'}
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Edit Contact Profile</CardTitle>
            <CardDescription>Maintain stakeholder contact details and notes.</CardDescription>
          </CardHeader>
          <CardContent>
            <form noValidate onSubmit={handleSubmit(onSave)} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  id="contact-detail-name"
                  label="Full Name"
                  required
                  error={errors.fullName?.message}
                >
                  <Input
                    disabled={!capabilities.canUpdate || updateMutation.isPending}
                    {...register('fullName')}
                  />
                </FormField>
                <FormField
                  id="contact-detail-email"
                  label="Email"
                  required
                  error={errors.email?.message}
                >
                  <Input
                    type="email"
                    disabled={!capabilities.canUpdate || updateMutation.isPending}
                    {...register('email')}
                  />
                </FormField>
                <FormField id="contact-detail-phone" label="Phone" error={errors.phone?.message}>
                  <Input
                    disabled={!capabilities.canUpdate || updateMutation.isPending}
                    {...register('phone')}
                  />
                </FormField>
                <FormField
                  id="contact-detail-title"
                  label="Job Title"
                  error={errors.jobTitle?.message}
                >
                  <Input
                    disabled={!capabilities.canUpdate || updateMutation.isPending}
                    {...register('jobTitle')}
                  />
                </FormField>
              </div>

              <FormField id="contact-detail-notes" label="Notes" error={errors.notes?.message}>
                <Textarea
                  rows={3}
                  disabled={!capabilities.canUpdate || updateMutation.isPending}
                  {...register('notes')}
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
                    <span>Save Contact</span>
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
        entityType="CONTACT"
        entityId={id}
        entityLabel={item.fullName}
      />
    </div>
  );
}
