import * as React from 'react';
import { Link } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Loader2, Save, UserCircle2 } from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { ErrorState } from '@/components/feedback/ErrorState';
import { useToast } from '@/components/feedback/ToastProvider';
import { FormField } from '@/components/forms/FormField';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Skeleton';
import { ClientBoundaryNotice } from '@/features/clientPortal/components/ClientBoundaryNotice';
import {
  useClientProfile,
  useUpdateClientProfileMutation,
} from '@/features/clientPortal/hooks/useClientPortalQueries';
import {
  API_CONTRACT_PENDING_CODE,
  clientProfileSchema,
} from '@/features/clientPortal/services/clientPortalService';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

const PROFILE_FORM_FIELDS = [
  'contactName',
  'phone',
  'jobTitle',
  'timezone',
  'notifyMilestoneUpdates',
  'notifyDeliverableShared',
  'notifyApprovalRequests',
  'notifyBillingUpdates',
  'notifySupportReplies',
];

/**
 * Client Profile & Notification Preferences page (`/client/profile`).
 */
export function ClientProfilePage() {
  useDocumentTitle('Profile & Preferences');
  const { toast } = useToast();

  const profileQuery = useClientProfile();
  const profile = profileQuery.data?.item || null;
  const canEdit =
    profileQuery.data?.capabilities?.canEditProfile !== false &&
    profileQuery.data?.capabilities?.canEditPreferences !== false;

  const form = useForm({
    resolver: zodResolver(clientProfileSchema),
    defaultValues: {
      contactName: '',
      phone: '',
      jobTitle: '',
      timezone: 'Asia/Kolkata',
      notifyMilestoneUpdates: true,
      notifyDeliverableShared: true,
      notifyApprovalRequests: true,
      notifyBillingUpdates: true,
      notifySupportReplies: true,
    },
  });

  React.useEffect(() => {
    if (profile) {
      form.reset({
        contactName: profile.contactName || '',
        phone: profile.phone || '',
        jobTitle: profile.jobTitle || '',
        timezone: profile.timezone || 'Asia/Kolkata',
        notifyMilestoneUpdates: Boolean(profile.preferences?.notifyMilestoneUpdates ?? true),
        notifyDeliverableShared: Boolean(profile.preferences?.notifyDeliverableShared ?? true),
        notifyApprovalRequests: Boolean(profile.preferences?.notifyApprovalRequests ?? true),
        notifyBillingUpdates: Boolean(profile.preferences?.notifyBillingUpdates ?? true),
        notifySupportReplies: Boolean(profile.preferences?.notifySupportReplies ?? true),
      });
    }
  }, [profile, form]);

  const updateMutation = useUpdateClientProfileMutation({
    onSuccess: () => {
      toast({
        title: 'Profile updated',
        description: 'Your contact details and notification preferences were saved.',
        variant: 'success',
      });
    },
    onError: (err) => {
      if (err?.fieldErrors && typeof err.fieldErrors === 'object') {
        for (const [field, msg] of Object.entries(err.fieldErrors)) {
          if (PROFILE_FORM_FIELDS.includes(field)) {
            form.setError(field, { type: 'server', message: String(msg) });
          }
        }
      }
    },
  });

  const isContractPending = profileQuery.error?.code === API_CONTRACT_PENDING_CODE;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-none border border-surface-border border-t-2 border-t-navy-950 bg-surface-white p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="success" icon={UserCircle2}>
              Client Account
            </Badge>
            {profile?.accountStatus ? (
              <Badge variant="neutral">Status: {profile.accountStatus}</Badge>
            ) : null}
          </div>
          <h1 className="type-page-title">Profile &amp; Notification Preferences</h1>
          <p className="max-w-2xl text-sm text-ink-muted">
            Review your organization account summary and manage your contact details and alert
            preferences.
          </p>
        </div>

        <Button variant="outline" size="sm" asChild>
          <Link to="/client">Back to Dashboard</Link>
        </Button>
      </div>

      <ClientBoundaryNotice />

      {profileQuery.isLoading ? (
        <Card>
          <CardContent className="space-y-4 p-6">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-32 w-full" />
          </CardContent>
        </Card>
      ) : isContractPending ? (
        <ErrorState
          title="Client Profile API Contract Pending"
          description={profileQuery.error.message}
          onRetry={() => profileQuery.refetch()}
        />
      ) : profileQuery.isError ? (
        <ErrorState
          title="Unable to load client profile"
          description={profileQuery.error.message}
          onRetry={() => profileQuery.refetch()}
        />
      ) : profile ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Organization &amp; Account</CardTitle>
              <CardDescription>
                Authoritative client account fields managed by the backend.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <dl className="space-y-3 text-sm">
                <div>
                  <dt className="text-xs font-medium text-ink-muted">Primary Contact</dt>
                  <dd className="font-semibold text-navy-950">{profile.contactName}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-ink-muted">Account Email</dt>
                  <dd className="font-medium text-navy-950">{profile.email}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-ink-muted">Primary Organization</dt>
                  <dd className="font-medium text-navy-950">{profile.organizationName || '—'}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-ink-muted">Portal Role</dt>
                  <dd className="font-medium text-navy-950">{profile.role}</dd>
                </div>
                {profile.organizations?.length ? (
                  <div>
                    <dt className="text-xs font-medium text-ink-muted">Accessible Organizations</dt>
                    <dd className="mt-1 flex flex-wrap gap-1.5">
                      {profile.organizations.map((org) => (
                        <Badge key={org.id} variant="neutral">
                          {org.name}
                        </Badge>
                      ))}
                    </dd>
                  </div>
                ) : null}
              </dl>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-base">Contact &amp; Notification Settings</CardTitle>
              <CardDescription>
                Update your contact details and choose which engagement alerts you receive.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {updateMutation.isError ? (
                <Alert variant="error" title="Unable to save profile" className="mb-4">
                  {updateMutation.error?.message || 'Profile update failed.'}
                </Alert>
              ) : null}

              <form
                onSubmit={form.handleSubmit((values) => updateMutation.mutate(values))}
                className="space-y-5"
                noValidate
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <FormField
                    id="client-profile-name"
                    label="Contact Name"
                    required
                    error={form.formState.errors.contactName?.message}
                  >
                    <Input
                      {...form.register('contactName')}
                      disabled={!canEdit || updateMutation.isPending}
                    />
                  </FormField>

                  <FormField
                    id="client-profile-phone"
                    label="Phone Number"
                    error={form.formState.errors.phone?.message}
                  >
                    <Input
                      {...form.register('phone')}
                      disabled={!canEdit || updateMutation.isPending}
                    />
                  </FormField>

                  <FormField
                    id="client-profile-job-title"
                    label="Role / Job Title"
                    error={form.formState.errors.jobTitle?.message}
                  >
                    <Input
                      {...form.register('jobTitle')}
                      disabled={!canEdit || updateMutation.isPending}
                    />
                  </FormField>

                  <FormField
                    id="client-profile-timezone"
                    label="Timezone"
                    error={form.formState.errors.timezone?.message}
                  >
                    <Input
                      {...form.register('timezone')}
                      disabled={!canEdit || updateMutation.isPending}
                    />
                  </FormField>
                </div>

                <fieldset className="space-y-3 rounded-none border border-surface-border bg-surface-canvas/50 p-4">
                  <legend className="px-1 text-xs font-semibold font-mono text-ink-muted">
                    Notification Preferences
                  </legend>

                  <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink-primary">
                    <input
                      type="checkbox"
                      {...form.register('notifyMilestoneUpdates')}
                      disabled={!canEdit || updateMutation.isPending}
                      className="h-4 w-4 rounded border-surface-border text-brand-blue focus:ring-brand-blue"
                    />
                    <span>Notify me on project milestone progress updates</span>
                  </label>

                  <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink-primary">
                    <input
                      type="checkbox"
                      {...form.register('notifyDeliverableShared')}
                      disabled={!canEdit || updateMutation.isPending}
                      className="h-4 w-4 rounded border-surface-border text-brand-blue focus:ring-brand-blue"
                    />
                    <span>Notify me when new deliverables or documents are shared</span>
                  </label>

                  <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink-primary">
                    <input
                      type="checkbox"
                      {...form.register('notifyApprovalRequests')}
                      disabled={!canEdit || updateMutation.isPending}
                      className="h-4 w-4 rounded border-surface-border text-brand-blue focus:ring-brand-blue"
                    />
                    <span>Notify me when deliverable sign-offs or approvals are requested</span>
                  </label>

                  <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink-primary">
                    <input
                      type="checkbox"
                      {...form.register('notifyBillingUpdates')}
                      disabled={!canEdit || updateMutation.isPending}
                      className="h-4 w-4 rounded border-surface-border text-brand-blue focus:ring-brand-blue"
                    />
                    <span>Notify me on quotations, invoices, and payment updates</span>
                  </label>

                  <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink-primary">
                    <input
                      type="checkbox"
                      {...form.register('notifySupportReplies')}
                      disabled={!canEdit || updateMutation.isPending}
                      className="h-4 w-4 rounded border-surface-border text-brand-blue focus:ring-brand-blue"
                    />
                    <span>Notify me when support tickets receive replies</span>
                  </label>
                </fieldset>

                <Button type="submit" disabled={!canEdit || updateMutation.isPending}>
                  {updateMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Saving changes...</span>
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" aria-hidden="true" />
                      <span>Save Profile</span>
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
