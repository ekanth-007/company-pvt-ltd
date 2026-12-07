import * as React from 'react';
import { Link } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Loader2, Save, Settings, ShieldCheck, UserCog } from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { ErrorState } from '@/components/feedback/ErrorState';
import { useToast } from '@/components/feedback/ToastProvider';
import { FormField } from '@/components/forms/FormField';
import { Breadcrumbs } from '@/components/navigation/Breadcrumbs';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Skeleton';
import {
  useAdminProfile,
  useUpdateAdminProfileMutation,
} from '@/features/settings/hooks/useSettingsQueries';
import {
  TIMEZONE_OPTIONS,
  adminProfileSchema,
  getRoleMeta,
} from '@/features/settings/schemas/settingsSchemas';
import {
  API_CONTRACT_PENDING_CODE,
  BACKEND_AUTHORITY_NOTICE,
} from '@/features/settings/services/settingsService';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatDate } from '@/lib/utils/formatters';

const selectClassName =
  'flex h-10 w-full rounded-md border border-surface-border bg-surface-white px-3 py-2 text-sm text-ink-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50';

const ADMIN_PROFILE_FIELDS = [
  'name',
  'phone',
  'jobTitle',
  'department',
  'timezone',
  'notifyNewEnquiries',
  'notifySupportEscalations',
  'notifyBillingAlerts',
  'notifySecurityAuditEvents',
  'notifyDailyDigest',
];

/**
 * Phase 10 Admin Profile & Notification Preferences Page (`/admin/profile`).
 */
export function AdminProfilePage() {
  useDocumentTitle('Admin Profile & Preferences');
  const { toast } = useToast();

  const profileQuery = useAdminProfile();
  const profile = profileQuery.data?.item || null;
  const canEdit =
    profileQuery.data?.capabilities?.canEditProfile !== false &&
    profileQuery.data?.capabilities?.canEditPreferences !== false;

  const form = useForm({
    resolver: zodResolver(adminProfileSchema),
    defaultValues: {
      name: '',
      phone: '',
      jobTitle: '',
      department: '',
      timezone: 'Asia/Kolkata',
      notifyNewEnquiries: true,
      notifySupportEscalations: true,
      notifyBillingAlerts: true,
      notifySecurityAuditEvents: true,
      notifyDailyDigest: false,
    },
  });

  React.useEffect(() => {
    if (profile) {
      form.reset({
        name: profile.name || '',
        phone: profile.phone || '',
        jobTitle: profile.jobTitle || '',
        department: profile.department || '',
        timezone: profile.timezone || 'Asia/Kolkata',
        notifyNewEnquiries: Boolean(profile.preferences?.notifyNewEnquiries ?? true),
        notifySupportEscalations: Boolean(profile.preferences?.notifySupportEscalations ?? true),
        notifyBillingAlerts: Boolean(profile.preferences?.notifyBillingAlerts ?? true),
        notifySecurityAuditEvents: Boolean(profile.preferences?.notifySecurityAuditEvents ?? true),
        notifyDailyDigest: Boolean(profile.preferences?.notifyDailyDigest ?? false),
      });
    }
  }, [profile, form]);

  const updateMutation = useUpdateAdminProfileMutation({
    onSuccess: () => {
      toast({
        title: 'Admin profile updated',
        description: 'Your profile details and notification preferences were saved.',
        variant: 'success',
      });
    },
    onError: (err) => {
      if (err?.fieldErrors && typeof err.fieldErrors === 'object') {
        for (const [field, msg] of Object.entries(err.fieldErrors)) {
          if (ADMIN_PROFILE_FIELDS.includes(field)) {
            form.setError(field, { type: 'server', message: String(msg) });
          }
        }
      }
    },
  });

  const isContractPending = profileQuery.error?.code === API_CONTRACT_PENDING_CODE;
  const roleMeta = getRoleMeta(profile?.role);

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: 'Admin', to: '/admin' }, { label: 'Profile & Preferences' }]} />

      <div className="flex flex-col gap-4 rounded-none border border-surface-border border-t-2 border-t-navy-950 bg-surface-white p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="internal" icon={UserCog}>
              Admin Account
            </Badge>
            {profile?.role ? (
              <Badge variant="info" icon={ShieldCheck}>
                {roleMeta.label}
              </Badge>
            ) : null}
          </div>
          <h1 className="type-page-title">Admin Profile &amp; Preferences</h1>
          <p className="max-w-2xl text-sm text-ink-muted">
            Review your backend-assigned administrative authority and customize your contact details
            and operational alert preferences.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link to="/admin/settings">
              <Settings className="h-4 w-4" aria-hidden="true" />
              <span>Organization Settings</span>
            </Link>
          </Button>
          <Button variant="outline" size="sm" asChild>
            <Link to="/admin">Back to Dashboard</Link>
          </Button>
        </div>
      </div>

      {profileQuery.isLoading ? (
        <Card>
          <CardContent className="space-y-4 p-6">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-32 w-full" />
          </CardContent>
        </Card>
      ) : isContractPending ? (
        <ErrorState
          title="Admin Profile API Contract Pending"
          description={profileQuery.error.message}
          onRetry={() => profileQuery.refetch()}
          retryLabel="Retry"
        />
      ) : profileQuery.isError ? (
        <ErrorState
          title="Unable to load admin profile"
          description={profileQuery.error.message}
          onRetry={() => profileQuery.refetch()}
          retryLabel="Retry"
        />
      ) : profile ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Account &amp; Authority Summary</CardTitle>
              <CardDescription>{BACKEND_AUTHORITY_NOTICE}</CardDescription>
            </CardHeader>
            <CardContent>
              <dl className="space-y-3 text-sm">
                <div>
                  <dt className="text-xs font-medium text-ink-muted">Account Name</dt>
                  <dd className="font-semibold text-navy-950">{profile.name}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-ink-muted">Work Email</dt>
                  <dd className="font-medium text-navy-950">{profile.email}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-ink-muted">Assigned Role</dt>
                  <dd className="font-medium text-navy-950">
                    {roleMeta.label} ({profile.role})
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-ink-muted">Department</dt>
                  <dd className="font-medium text-navy-950">{profile.department || '—'}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-ink-muted">Last Sign-In</dt>
                  <dd className="font-medium text-navy-950">{formatDate(profile.lastSignInAt)}</dd>
                </div>
                {profile.permissionsSummary?.length ? (
                  <div>
                    <dt className="text-xs font-medium text-ink-muted">
                      Backend Permission Scopes
                    </dt>
                    <dd className="mt-1 flex flex-wrap gap-1.5">
                      {profile.permissionsSummary.map((perm) => (
                        <Badge key={perm} variant="neutral">
                          {perm}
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
              <CardTitle className="text-base">
                Profile Details &amp; Notification Preferences
              </CardTitle>
              <CardDescription>
                Update your directory details and choose which administrative alerts you receive.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {updateMutation.isError ? (
                <Alert variant="error" title="Unable to save admin profile" className="mb-4">
                  {updateMutation.error?.message || 'Admin profile update failed.'}
                </Alert>
              ) : null}

              <form
                onSubmit={form.handleSubmit((values) => updateMutation.mutate(values))}
                className="space-y-5"
                noValidate
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <FormField
                    id="admin-profile-name"
                    label="Full Name"
                    required
                    error={form.formState.errors.name?.message}
                  >
                    <Input
                      {...form.register('name')}
                      disabled={!canEdit || updateMutation.isPending}
                    />
                  </FormField>

                  <FormField
                    id="admin-profile-phone"
                    label="Work Phone"
                    error={form.formState.errors.phone?.message}
                  >
                    <Input
                      {...form.register('phone')}
                      disabled={!canEdit || updateMutation.isPending}
                    />
                  </FormField>

                  <FormField
                    id="admin-profile-job-title"
                    label="Job Title"
                    error={form.formState.errors.jobTitle?.message}
                  >
                    <Input
                      {...form.register('jobTitle')}
                      disabled={!canEdit || updateMutation.isPending}
                    />
                  </FormField>

                  <FormField
                    id="admin-profile-department"
                    label="Department"
                    error={form.formState.errors.department?.message}
                  >
                    <Input
                      {...form.register('department')}
                      disabled={!canEdit || updateMutation.isPending}
                    />
                  </FormField>

                  <FormField
                    id="admin-profile-timezone"
                    label="Preferred Timezone"
                    required
                    error={form.formState.errors.timezone?.message}
                  >
                    <select
                      {...form.register('timezone')}
                      className={selectClassName}
                      disabled={!canEdit || updateMutation.isPending}
                    >
                      {TIMEZONE_OPTIONS.map((tz) => (
                        <option key={tz} value={tz}>
                          {tz}
                        </option>
                      ))}
                    </select>
                  </FormField>
                </div>

                <fieldset className="space-y-3 rounded-none border border-surface-border bg-surface-canvas/50 p-4">
                  <legend className="px-1 text-xs font-semibold font-mono text-ink-muted">
                    Personal Notification Preferences
                  </legend>

                  <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink-primary">
                    <input
                      type="checkbox"
                      {...form.register('notifyNewEnquiries')}
                      disabled={!canEdit || updateMutation.isPending}
                      className="h-4 w-4 rounded border-surface-border text-brand-blue focus:ring-brand-blue"
                    />
                    <span>Notify me about new inbound enquiries</span>
                  </label>

                  <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink-primary">
                    <input
                      type="checkbox"
                      {...form.register('notifySupportEscalations')}
                      disabled={!canEdit || updateMutation.isPending}
                      className="h-4 w-4 rounded border-surface-border text-brand-blue focus:ring-brand-blue"
                    />
                    <span>Notify me on escalated support tickets</span>
                  </label>

                  <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink-primary">
                    <input
                      type="checkbox"
                      {...form.register('notifyBillingAlerts')}
                      disabled={!canEdit || updateMutation.isPending}
                      className="h-4 w-4 rounded border-surface-border text-brand-blue focus:ring-brand-blue"
                    />
                    <span>Notify me on overdue invoices and payment receipts</span>
                  </label>

                  <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink-primary">
                    <input
                      type="checkbox"
                      {...form.register('notifySecurityAuditEvents')}
                      disabled={!canEdit || updateMutation.isPending}
                      className="h-4 w-4 rounded border-surface-border text-brand-blue focus:ring-brand-blue"
                    />
                    <span>Notify me on role changes and security audit alerts</span>
                  </label>

                  <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink-primary">
                    <input
                      type="checkbox"
                      {...form.register('notifyDailyDigest')}
                      disabled={!canEdit || updateMutation.isPending}
                      className="h-4 w-4 rounded border-surface-border text-brand-blue focus:ring-brand-blue"
                    />
                    <span>Send a daily administrative summary digest</span>
                  </label>
                </fieldset>

                <div className="flex justify-end">
                  <Button type="submit" disabled={!canEdit || updateMutation.isPending}>
                    {updateMutation.isPending ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        <span>Saving...</span>
                      </>
                    ) : (
                      <>
                        <Save className="h-4 w-4" aria-hidden="true" />
                        <span>Save Profile &amp; Preferences</span>
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
