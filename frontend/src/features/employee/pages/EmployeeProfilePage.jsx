import * as React from 'react';
import { Link } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Loader2, Save, UserCheck } from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { ErrorState } from '@/components/feedback/ErrorState';
import { useToast } from '@/components/feedback/ToastProvider';
import { FormField } from '@/components/forms/FormField';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Skeleton';
import { Textarea } from '@/components/ui/Textarea';
import {
  useEmployeeProfile,
  useUpdateEmployeeProfileMutation,
} from '@/features/employee/hooks/useEmployeeQueries';
import {
  API_CONTRACT_PENDING_CODE,
  employeeProfileSchema,
} from '@/features/employee/services/employeeService';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

/**
 * Employee Profile & Notification Preferences page (`/employee/profile`).
 */
export function EmployeeProfilePage() {
  useDocumentTitle('Profile & Preferences');
  const { toast } = useToast();

  const profileQuery = useEmployeeProfile();
  const profile = profileQuery.data?.item || null;
  const canEdit = profileQuery.data?.capabilities?.canEditPreferences !== false;

  const form = useForm({
    resolver: zodResolver(employeeProfileSchema),
    defaultValues: {
      phone: '',
      location: '',
      bio: '',
      notifyTaskAssignments: true,
      notifyDueDateReminders: true,
      notifyProjectUpdates: true,
      notifyDailyDigest: false,
    },
  });

  React.useEffect(() => {
    if (profile) {
      form.reset({
        phone: profile.phone || '',
        location: profile.location || '',
        bio: profile.bio || '',
        notifyTaskAssignments: Boolean(profile.preferences?.notifyTaskAssignments ?? true),
        notifyDueDateReminders: Boolean(profile.preferences?.notifyDueDateReminders ?? true),
        notifyProjectUpdates: Boolean(profile.preferences?.notifyProjectUpdates ?? true),
        notifyDailyDigest: Boolean(profile.preferences?.notifyDailyDigest ?? false),
      });
    }
  }, [profile, form]);

  const updateMutation = useUpdateEmployeeProfileMutation({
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
          if (
            [
              'phone',
              'location',
              'bio',
              'notifyTaskAssignments',
              'notifyDueDateReminders',
              'notifyProjectUpdates',
              'notifyDailyDigest',
            ].includes(field)
          ) {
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
            <Badge variant="info" icon={UserCheck}>
              Employee Account
            </Badge>
            {profile?.employeeCode ? (
              <Badge variant="neutral">ID: {profile.employeeCode}</Badge>
            ) : null}
          </div>
          <h1 className="type-page-title">Profile &amp; Preferences</h1>
          <p className="max-w-2xl text-sm text-ink-muted">
            Review your organizational profile and manage contact and notification preferences.
          </p>
        </div>

        <Button variant="outline" size="sm" asChild>
          <Link to="/employee">Back to Dashboard</Link>
        </Button>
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
          title="Employee Profile API Contract Pending"
          description={profileQuery.error.message}
          onRetry={() => profileQuery.refetch()}
        />
      ) : profileQuery.isError ? (
        <ErrorState
          title="Unable to load employee profile"
          description={profileQuery.error.message}
          onRetry={() => profileQuery.refetch()}
        />
      ) : profile ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Employment Summary</CardTitle>
              <CardDescription>
                Authoritative organizational fields managed by the backend.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <dl className="space-y-3 text-sm">
                <div>
                  <dt className="text-xs font-medium text-ink-muted">Full Name</dt>
                  <dd className="font-semibold text-navy-950">{profile.name}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-ink-muted">Work Email</dt>
                  <dd className="font-medium text-navy-950">{profile.email}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-ink-muted">Role / Designation</dt>
                  <dd className="font-medium text-navy-950">{profile.roleTitle || profile.role}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-ink-muted">Department</dt>
                  <dd className="font-medium text-navy-950">{profile.department || '—'}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-ink-muted">Reporting Manager</dt>
                  <dd className="font-medium text-navy-950">{profile.reportingTo || '—'}</dd>
                </div>
              </dl>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-base">Contact &amp; Notification Settings</CardTitle>
              <CardDescription>
                Update your directory contact information and alert preferences.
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
                    id="employee-profile-phone"
                    label="Work Phone"
                    error={form.formState.errors.phone?.message}
                  >
                    <Input
                      {...form.register('phone')}
                      disabled={!canEdit || updateMutation.isPending}
                    />
                  </FormField>

                  <FormField
                    id="employee-profile-location"
                    label="Work Location"
                    error={form.formState.errors.location?.message}
                  >
                    <Input
                      {...form.register('location')}
                      disabled={!canEdit || updateMutation.isPending}
                    />
                  </FormField>
                </div>

                <FormField
                  id="employee-profile-bio"
                  label="Role Bio"
                  error={form.formState.errors.bio?.message}
                >
                  <Textarea
                    rows={3}
                    {...form.register('bio')}
                    disabled={!canEdit || updateMutation.isPending}
                  />
                </FormField>

                <fieldset className="space-y-3 rounded-none border border-surface-border bg-surface-canvas/50 p-4">
                  <legend className="px-1 text-xs font-semibold font-mono text-ink-muted">
                    Notification Preferences
                  </legend>

                  <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink-primary">
                    <input
                      type="checkbox"
                      {...form.register('notifyTaskAssignments')}
                      disabled={!canEdit || updateMutation.isPending}
                      className="h-4 w-4 rounded border-surface-border text-brand-blue focus:ring-brand-blue"
                    />
                    <span>Notify me when tasks are assigned to me</span>
                  </label>

                  <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink-primary">
                    <input
                      type="checkbox"
                      {...form.register('notifyDueDateReminders')}
                      disabled={!canEdit || updateMutation.isPending}
                      className="h-4 w-4 rounded border-surface-border text-brand-blue focus:ring-brand-blue"
                    />
                    <span>Send upcoming due-date reminders</span>
                  </label>

                  <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink-primary">
                    <input
                      type="checkbox"
                      {...form.register('notifyProjectUpdates')}
                      disabled={!canEdit || updateMutation.isPending}
                      className="h-4 w-4 rounded border-surface-border text-brand-blue focus:ring-brand-blue"
                    />
                    <span>Notify me on project milestone and document updates</span>
                  </label>

                  <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink-primary">
                    <input
                      type="checkbox"
                      {...form.register('notifyDailyDigest')}
                      disabled={!canEdit || updateMutation.isPending}
                      className="h-4 w-4 rounded border-surface-border text-brand-blue focus:ring-brand-blue"
                    />
                    <span>Receive daily workload digest email</span>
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
