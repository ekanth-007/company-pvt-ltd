import { Link } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { CalendarClock, Loader2, Lock } from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { useToast } from '@/components/feedback/ToastProvider';
import { FormField } from '@/components/forms/FormField';
import { DataTable } from '@/components/tables/DataTable';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Skeleton';
import { Textarea } from '@/components/ui/Textarea';
import {
  useEmployeeLeaveRequests,
  useSubmitLeaveRequestMutation,
} from '@/features/employee/hooks/useEmployeeQueries';
import {
  API_CONTRACT_PENDING_CODE,
  employeeLeaveRequestSchema,
  getEmployeeConfig,
} from '@/features/employee/services/employeeService';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

const selectClassName =
  'flex h-10 w-full rounded-md border border-surface-border bg-surface-white px-3 py-2 text-sm text-ink-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-surface-canvas disabled:opacity-60 aria-[invalid=true]:border-red-500';

/**
 * Employee Leave Requests page (`/employee/leave-requests`).
 * Strictly gated: leave submission remains disabled/non-operational with an explicit
 * "Backend Policy & API Pending" notice until backend leave policy APIs are confirmed.
 */
export function EmployeeLeavePage() {
  useDocumentTitle('Leave Requests');
  const { toast } = useToast();
  const { hasLeaveContract } = getEmployeeConfig();
  const leaveQuery = useEmployeeLeaveRequests();

  const form = useForm({
    resolver: zodResolver(employeeLeaveRequestSchema),
    defaultValues: {
      leaveType: '',
      startDate: '',
      endDate: '',
      reason: '',
    },
  });

  const submitMutation = useSubmitLeaveRequestMutation({
    onSuccess: () => {
      toast({
        title: 'Leave request submitted',
        description: 'Your request has been sent for backend policy workflow review.',
        variant: 'success',
      });
      form.reset({ leaveType: '', startDate: '', endDate: '', reason: '' });
    },
    onError: (err) => {
      if (err?.fieldErrors && typeof err.fieldErrors === 'object') {
        for (const [field, msg] of Object.entries(err.fieldErrors)) {
          if (['leaveType', 'startDate', 'endDate', 'reason'].includes(field)) {
            form.setError(field, { type: 'server', message: String(msg) });
          }
        }
      }
    },
  });

  const data = leaveQuery.data;
  const isContractPending = leaveQuery.error?.code === API_CONTRACT_PENDING_CODE;
  const policyConfirmed = Boolean(hasLeaveContract && data?.capabilities?.policyConfirmed);
  const canSubmit = policyConfirmed && Boolean(data?.capabilities?.canSubmitLeave);

  const columns = [
    { key: 'leaveType', header: 'Leave Type' },
    { key: 'startDate', header: 'Start Date' },
    { key: 'endDate', header: 'End Date' },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <Badge variant="neutral">{row.status || 'PENDING'}</Badge>,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-none border border-surface-border border-t-2 border-t-navy-950 bg-surface-white p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="info" icon={CalendarClock}>
              HR &amp; Policy
            </Badge>
            <Badge variant={policyConfirmed ? 'success' : 'warning'}>
              {policyConfirmed ? 'Policy Active' : 'Backend Policy & API Pending'}
            </Badge>
          </div>
          <h1 className="type-page-title">Leave Requests</h1>
          <p className="max-w-2xl text-sm text-ink-muted">
            Apply for time off and review balances according to backend-confirmed leave policies.
          </p>
        </div>

        <Button variant="outline" size="sm" asChild>
          <Link to="/employee">Back to Dashboard</Link>
        </Button>
      </div>

      {!policyConfirmed ? (
        <Alert variant="warning" title="Backend Policy & API Pending">
          {data?.policyMessage ||
            'Leave types, accrual balances, holiday rules, and approval workflows are non-operational until backend leave policy APIs (VITE_EMPLOYEE_LEAVE_ENDPOINT) are documented and confirmed.'}
        </Alert>
      ) : null}

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base">Request Leave</CardTitle>
              <CardDescription>
                {policyConfirmed
                  ? 'Submit a leave request for manager and HR policy validation.'
                  : 'Leave request controls are disabled until backend leave policy rules are confirmed.'}
              </CardDescription>
            </div>
            {!policyConfirmed ? (
              <Badge variant="neutral" icon={Lock}>
                Gated — Non-Operational
              </Badge>
            ) : null}
          </div>
        </CardHeader>
        <CardContent>
          {submitMutation.isError ? (
            <Alert variant="error" title="Leave request rejected" className="mb-4">
              {submitMutation.error?.message || 'Unable to submit leave request.'}
            </Alert>
          ) : null}

          <form
            onSubmit={form.handleSubmit((values) => submitMutation.mutate(values))}
            className="space-y-4"
            noValidate
          >
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <FormField
                id="leave-type"
                label="Leave Type"
                required
                error={form.formState.errors.leaveType?.message}
              >
                <select
                  {...form.register('leaveType')}
                  disabled={!canSubmit || submitMutation.isPending}
                  className={selectClassName}
                >
                  <option value="">
                    {policyConfirmed ? 'Select leave type' : 'Awaiting policy configuration'}
                  </option>
                  {(data?.leaveTypes || []).map((lt) => (
                    <option key={lt.value} value={lt.value}>
                      {lt.label}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField
                id="leave-start-date"
                label="Start Date"
                required
                error={form.formState.errors.startDate?.message}
              >
                <Input
                  type="date"
                  {...form.register('startDate')}
                  disabled={!canSubmit || submitMutation.isPending}
                />
              </FormField>

              <FormField
                id="leave-end-date"
                label="End Date"
                required
                error={form.formState.errors.endDate?.message}
              >
                <Input
                  type="date"
                  {...form.register('endDate')}
                  disabled={!canSubmit || submitMutation.isPending}
                />
              </FormField>
            </div>

            <FormField
              id="leave-reason"
              label="Reason"
              required
              error={form.formState.errors.reason?.message}
            >
              <Textarea
                rows={3}
                {...form.register('reason')}
                placeholder="Provide reason for leave..."
                disabled={!canSubmit || submitMutation.isPending}
              />
            </FormField>

            <Button type="submit" disabled={!canSubmit || submitMutation.isPending}>
              {submitMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Submitting...</span>
                </>
              ) : (
                <span>Submit Leave Request</span>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      {leaveQuery.isLoading ? (
        <Card>
          <CardContent className="space-y-3 p-6">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-24 w-full" />
          </CardContent>
        </Card>
      ) : isContractPending ? (
        <ErrorState
          title="Leave Requests API Contract Pending"
          description={leaveQuery.error.message}
          onRetry={() => leaveQuery.refetch()}
        />
      ) : leaveQuery.isError ? (
        <ErrorState
          title="Unable to load leave requests"
          description={leaveQuery.error.message}
          onRetry={() => leaveQuery.refetch()}
        />
      ) : !policyConfirmed ? (
        <EmptyState
          title="Leave History Awaiting Policy Confirmation"
          description="No fabricated leave balances or request history are displayed until backend HR policy APIs are active."
        />
      ) : (
        <DataTable
          columns={columns}
          data={data?.items || []}
          caption="Employee leave requests"
          emptyTitle="No leave requests"
          emptyDescription="You have not submitted any leave requests."
        />
      )}
    </div>
  );
}
