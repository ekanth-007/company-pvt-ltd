import { Link } from 'react-router-dom';
import { CalendarCheck, Clock, Loader2, Lock } from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { useToast } from '@/components/feedback/ToastProvider';
import { DataTable } from '@/components/tables/DataTable';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import {
  useEmployeeAttendance,
  useEmployeeAttendanceActionMutation,
} from '@/features/employee/hooks/useEmployeeQueries';
import {
  API_CONTRACT_PENDING_CODE,
  getEmployeeConfig,
} from '@/features/employee/services/employeeService';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

/**
 * Employee Attendance page (`/employee/attendance`).
 * Strictly gated: controls remain non-operational with an explicit "Backend Policy & API Pending"
 * state until backend attendance endpoints and HR policy rules are confirmed.
 */
export function EmployeeAttendancePage() {
  useDocumentTitle('Attendance');
  const { toast } = useToast();
  const { hasAttendanceContract } = getEmployeeConfig();
  const attendanceQuery = useEmployeeAttendance();

  const actionMutation = useEmployeeAttendanceActionMutation({
    onSuccess: (_data, action) => {
      toast({
        title: action === 'CHECK_IN' ? 'Checked in' : 'Checked out',
        description: 'Attendance event recorded by backend.',
        variant: 'success',
      });
    },
  });

  const data = attendanceQuery.data;
  const isContractPending = attendanceQuery.error?.code === API_CONTRACT_PENDING_CODE;
  const policyConfirmed = Boolean(hasAttendanceContract && data?.capabilities?.policyConfirmed);

  const canCheckIn = policyConfirmed && Boolean(data?.capabilities?.canCheckIn);
  const canCheckOut = policyConfirmed && Boolean(data?.capabilities?.canCheckOut);

  const columns = [
    { key: 'date', header: 'Date' },
    { key: 'checkIn', header: 'Check In' },
    { key: 'checkOut', header: 'Check Out' },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <Badge variant="neutral">{row.status || '—'}</Badge>,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-none border border-surface-border border-t-2 border-t-navy-950 bg-surface-white p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="info" icon={CalendarCheck}>
              HR &amp; Policy
            </Badge>
            <Badge variant={policyConfirmed ? 'success' : 'warning'}>
              {policyConfirmed ? 'Policy Active' : 'Backend Policy & API Pending'}
            </Badge>
          </div>
          <h1 className="type-page-title">Attendance</h1>
          <p className="max-w-2xl text-sm text-ink-muted">
            Daily check-in, check-out, and shift attendance logs governed by backend HR policy
            rules.
          </p>
        </div>

        <Button variant="outline" size="sm" asChild>
          <Link to="/employee">Back to Dashboard</Link>
        </Button>
      </div>

      {!policyConfirmed ? (
        <Alert variant="warning" title="Backend Policy & API Pending">
          {data?.policyMessage ||
            'Attendance tracking, shift schedules, and check-in/check-out actions are non-operational until backend attendance endpoints (VITE_EMPLOYEE_ATTENDANCE_ENDPOINT) and HR policy rules are documented and confirmed.'}
        </Alert>
      ) : null}

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base">Attendance Actions</CardTitle>
              <CardDescription>
                {policyConfirmed
                  ? 'Submit your server-validated check-in or check-out event.'
                  : 'Action controls are disabled until backend attendance policy rules are confirmed.'}
              </CardDescription>
            </div>
            {!policyConfirmed ? (
              <Badge variant="neutral" icon={Lock}>
                Gated — Non-Operational
              </Badge>
            ) : null}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {actionMutation.isError ? (
            <Alert variant="error" title="Attendance action failed">
              {actionMutation.error?.message || 'Unable to record attendance event.'}
            </Alert>
          ) : null}

          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="primary"
              disabled={!canCheckIn || actionMutation.isPending}
              onClick={() => actionMutation.mutate('CHECK_IN')}
            >
              {actionMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Clock className="h-4 w-4" aria-hidden="true" />
              )}
              <span>Check In</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              disabled={!canCheckOut || actionMutation.isPending}
              onClick={() => actionMutation.mutate('CHECK_OUT')}
            >
              <Clock className="h-4 w-4" aria-hidden="true" />
              <span>Check Out</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {attendanceQuery.isLoading ? (
        <Card>
          <CardContent className="space-y-3 p-6">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-24 w-full" />
          </CardContent>
        </Card>
      ) : isContractPending ? (
        <ErrorState
          title="Attendance API Contract Pending"
          description={attendanceQuery.error.message}
          onRetry={() => attendanceQuery.refetch()}
        />
      ) : attendanceQuery.isError ? (
        <ErrorState
          title="Unable to load attendance"
          description={attendanceQuery.error.message}
          onRetry={() => attendanceQuery.refetch()}
        />
      ) : !policyConfirmed ? (
        <EmptyState
          title="Attendance Logs Awaiting Policy Confirmation"
          description="No attendance history or simulated check-in metrics are displayed while backend HR policy rules remain pending."
        />
      ) : (
        <DataTable
          columns={columns}
          data={data?.items || []}
          caption="Employee attendance log"
          emptyTitle="No attendance records"
          emptyDescription="No attendance entries have been recorded for your account yet."
        />
      )}
    </div>
  );
}
