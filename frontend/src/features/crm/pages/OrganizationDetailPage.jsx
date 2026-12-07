import * as React from 'react';
import { Link, useParams } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { ArrowLeft, FolderKanban, Globe, Loader2, MapPin, Save, Target, Users } from 'lucide-react';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { useToast } from '@/components/feedback/ToastProvider';
import { FormField } from '@/components/forms/FormField';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs';
import { Textarea } from '@/components/ui/Textarea';
import { ActivityTimeline } from '@/features/crm/components/ActivityTimeline';
import { CrmStatusBadge } from '@/features/crm/components/CrmStatusBadge';
import { CrmSubNav } from '@/features/crm/components/CrmSubNav';
import {
  useActivitiesList,
  useOrganizationDetail,
  useUpdateOrganizationMutation,
} from '@/features/crm/hooks/useCrmQueries';
import { organizationSchema } from '@/features/crm/schemas/crmSchemas';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatCurrencyDisplay } from '@/lib/utils/formatters';

export function OrganizationDetailPage() {
  const { id } = useParams();
  const { toast } = useToast();
  useDocumentTitle('Organization Detail');

  const detailQuery = useOrganizationDetail(id);
  const item = detailQuery.data?.item;
  const capabilities = detailQuery.data?.capabilities || {};

  const activitiesQuery = useActivitiesList(
    { entityType: 'ORGANIZATION', entityId: id, pageSize: 20 },
    { enabled: Boolean(item) }
  );

  const updateMutation = useUpdateOrganizationMutation();

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(organizationSchema),
    defaultValues: {
      name: '',
      industry: '',
      website: '',
      location: '',
      size: '',
      accountOwner: '',
      notes: '',
    },
  });

  React.useEffect(() => {
    if (item) {
      reset({
        name: item.name || '',
        industry: item.industry || '',
        website: item.website || '',
        location: item.location || '',
        size: item.size || '',
        accountOwner: item.accountOwner || '',
        notes: item.notes || '',
      });
    }
  }, [item, reset]);

  const onSave = async (values) => {
    try {
      await updateMutation.mutateAsync({ id, payload: values });
      toast({
        title: 'Organization updated',
        description: 'Company profile details saved.',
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
        description: err?.message || 'Unable to update organization.',
        variant: 'error',
      });
    }
  };

  if (detailQuery.isLoading) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading organization profile">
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
              ? 'Organization API Contract Pending'
              : 'Unable to load organization'
          }
          description={detailQuery.error?.message}
          onRetry={() => detailQuery.refetch()}
        />
      </div>
    );
  }

  const relatedContacts = item.relatedContacts || item.contacts || [];
  const relatedOpportunities = item.relatedOpportunities || item.opportunities || [];
  const relatedProjects = item.relatedProjects || item.projects || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="outline" size="sm" asChild>
          <Link to="/admin/crm/organizations">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Organizations</span>
          </Link>
        </Button>
      </div>

      <CrmSubNav />

      <header className="space-y-2 rounded-none border border-surface-border border-t-2 border-t-navy-950 bg-surface-white p-5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="neutral">{item.id}</Badge>
          <Badge variant="accent">{item.industry || 'Industry Unspecified'}</Badge>
        </div>
        <h1 className="type-page-title">{item.name}</h1>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-4 w-4" aria-hidden="true" />
            <span>{item.location || 'Location unspecified'}</span>
          </span>
          {item.website ? (
            <span className="inline-flex items-center gap-1.5">
              <Globe className="h-4 w-4" aria-hidden="true" />
              <span>{item.website}</span>
            </span>
          ) : null}
          <span>Owner: {item.accountOwner || 'Unassigned'}</span>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Related CRM &amp; Delivery Records</CardTitle>
            <CardDescription>
              Contacts, opportunities, and delivery projects associated with this organization.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="contacts">
              <TabsList>
                <TabsTrigger value="contacts">
                  <Users className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                  <span>Contacts ({relatedContacts.length})</span>
                </TabsTrigger>
                <TabsTrigger value="opportunities">
                  <Target className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                  <span>Opportunities ({relatedOpportunities.length})</span>
                </TabsTrigger>
                <TabsTrigger value="projects">
                  <FolderKanban className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                  <span>Projects ({relatedProjects.length})</span>
                </TabsTrigger>
              </TabsList>

              <TabsContent value="contacts">
                {relatedContacts.length === 0 ? (
                  <EmptyState
                    title="No related contacts"
                    description="Contacts linked to this organization will appear here."
                  />
                ) : (
                  <ul className="space-y-2.5">
                    {relatedContacts.map((contact) => (
                      <li
                        key={contact.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-none border border-surface-border p-3"
                      >
                        <div>
                          <Link
                            to={`/admin/crm/contacts/${contact.id}`}
                            className="font-semibold text-navy-950 hover:text-brand-blue hover:underline"
                          >
                            {contact.fullName}
                          </Link>
                          <p className="text-xs text-ink-muted">
                            {[contact.jobTitle, contact.email].filter(Boolean).join(' · ')}
                          </p>
                        </div>
                        <Button variant="outline" size="sm" asChild>
                          <Link to={`/admin/crm/contacts/${contact.id}`}>View</Link>
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </TabsContent>

              <TabsContent value="opportunities">
                {relatedOpportunities.length === 0 ? (
                  <EmptyState
                    title="No related opportunities"
                    description="Opportunities linked to this organization will appear here."
                  />
                ) : (
                  <ul className="space-y-2.5">
                    {relatedOpportunities.map((opp) => (
                      <li
                        key={opp.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-none border border-surface-border p-3"
                      >
                        <div className="space-y-1">
                          <Link
                            to={`/admin/opportunities/${opp.id}`}
                            className="font-semibold text-navy-950 hover:text-brand-blue hover:underline"
                          >
                            {opp.title}
                          </Link>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                            <CrmStatusBadge kind="opportunity" value={opp.stage} />
                            {opp.amount !== undefined && opp.amount !== null ? (
                              <span className="font-medium text-ink-primary">
                                {formatCurrencyDisplay(opp.amount, opp.currency || 'INR')}
                              </span>
                            ) : null}
                          </div>
                        </div>
                        <Button variant="outline" size="sm" asChild>
                          <Link to={`/admin/opportunities/${opp.id}`}>Open Deal</Link>
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </TabsContent>

              <TabsContent value="projects">
                {relatedProjects.length === 0 ? (
                  <EmptyState
                    title="No related projects"
                    description="Active and historical delivery projects for this organization will appear here."
                  />
                ) : (
                  <ul className="space-y-2.5">
                    {relatedProjects.map((project) => (
                      <li
                        key={project.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-none border border-surface-border p-3"
                      >
                        <div className="space-y-1">
                          <p className="font-semibold text-navy-950">{project.name}</p>
                          <Badge variant="info">{project.status}</Badge>
                        </div>
                        <Button variant="outline" size="sm" asChild>
                          <Link to={`/admin/projects/${project.id}`}>Project Shell</Link>
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Edit Company Profile</CardTitle>
            <CardDescription>Update organization metadata and account owner.</CardDescription>
          </CardHeader>
          <CardContent>
            <form noValidate onSubmit={handleSubmit(onSave)} className="space-y-4">
              <FormField
                id="org-detail-name"
                label="Organization Name"
                required
                error={errors.name?.message}
              >
                <Input
                  disabled={!capabilities.canUpdate || updateMutation.isPending}
                  {...register('name')}
                />
              </FormField>

              <FormField
                id="org-detail-industry"
                label="Industry"
                required
                error={errors.industry?.message}
              >
                <Input
                  disabled={!capabilities.canUpdate || updateMutation.isPending}
                  {...register('industry')}
                />
              </FormField>

              <FormField id="org-detail-website" label="Website" error={errors.website?.message}>
                <Input
                  disabled={!capabilities.canUpdate || updateMutation.isPending}
                  {...register('website')}
                />
              </FormField>

              <FormField id="org-detail-location" label="Location" error={errors.location?.message}>
                <Input
                  disabled={!capabilities.canUpdate || updateMutation.isPending}
                  {...register('location')}
                />
              </FormField>

              <FormField
                id="org-detail-owner"
                label="Account Owner"
                error={errors.accountOwner?.message}
              >
                <Input
                  disabled={!capabilities.canUpdate || updateMutation.isPending}
                  {...register('accountOwner')}
                />
              </FormField>

              <FormField id="org-detail-notes" label="Notes" error={errors.notes?.message}>
                <Textarea
                  rows={3}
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
                    <span>Save Organization</span>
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
        entityType="ORGANIZATION"
        entityId={id}
        entityLabel={item.name}
      />
    </div>
  );
}
