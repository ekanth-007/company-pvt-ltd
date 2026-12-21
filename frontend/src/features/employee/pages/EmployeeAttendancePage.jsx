import { Link } from 'react-router-dom';
import {
  CalendarCheck,
  CheckCircle2,
  Clock,
  Loader2,
  Lock,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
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
import { formatDate, formatDateTime } from '@/lib/utils/formatters';

function statusBadgeVariant(status) {
  switch (String(status || '').toUpperCase()) {
    case 'PRESENT':
    case 'APPROVED':
    case 'CHECKED_IN':
    case 'CHECKED_OUT':
      return 'success';
    case 'LATE':
    case 'PENDING':
      return 'warning';
    case 'ABSENT':
    case 'REJECTED':
    case 'REVOKED':
    case 'EXPIRED':
      return 'danger';
    default:
      return 'neutral';
  }
}

/**
 * Employee Attendance page (`/employee/attendance`).
 * Preserves policy-gating when backend policy/endpoint is unconfirmed, and renders
 * Today's status, Check-in/Check-out, Late Login Approval, Monthly Summary, Calendar,
 * and Denied Login Attempts once backend policy is active.
 */
export function EmployeeAttendancePage() {
  useDocumentTitle('My Attendance');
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

  const summary = data?.summary || {};
  const todayRec = summary.todayRecord || null;
  const lateApproval = summary.lateApproval || null;
  const monthlySummary = summary.monthlySummary || null;
  const calendarDays = Array.isArray(summary.calendarDays) ? summary.calendarDays : [];
  const deniedAttempts = Array.isArray(summary.deniedAttempts) ? summary.deniedAttempts : [];
  const policy = summary.policy || null;

  const columns = [
    { key: 'date', header: 'Date', render: (row) => formatDate(row.date) },
    {
      key: 'checkInAt',
      header: 'Check In',
      render: (row) =>
        row.checkInAt ? formatDateTime(row.checkInAt) : row.checkIn || '—',
    },
    {
      key: 'checkOutAt',
      header: 'Check Out',
      render: (row) =>
        row.checkOutAt ? formatDateTime(row.checkOutAt) : row.checkOut || 'Open / Pending',
    },
    {
      key: 'workingDurationLabel',
      header: 'Working Duration',
      render: (row) => row.workingDurationLabel || '—',
    },
    {
      key: 'status',
      header: 'Attendance Type',
      render: (row) => (
        <Badge variant={statusBadgeVariant(row.status)}>{row.status || '—'}</Badge>
      ),
    },
  ];

  const deniedColumns = [
    {
      key: 'attemptedAt',
      header: 'Attempted Time',
      render: (row) => formatDateTime(row.attemptedAt),
    },
    {
      key: 'attendanceDate',
      header: 'Date',
      render: (row) => formatDate(row.attendanceDate),
    },
    {
      key: 'rejectionReason',
      header: 'Reason',
      render: (row) => <Badge variant="danger">{row.rejectionReason || 'LATE_LOGIN'}</Badge>,
    },
    { key: 'ipAddress', header: 'IP Address', render: (row) => row.ipAddress || '—' },
    {
      key: 'deviceInfo',
      header: 'Device',
      render: (row) => (
        <span className="line-clamp-1 max-w-[220px] text-xs text-ink-muted">
          {row.deviceInfo || '—'}
        </span>
      ),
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
            {policyConfirmed && policy ? (
              <Badge variant="neutral">
                Cutoff: 10:00 AM ({policy.timezone || 'Asia/Kolkata'})
              </Badge>
            ) : null}
          </div>
          <h1 className="type-page-title">Attendance</h1>
          <p className="max-w-2xl text-sm text-ink-muted">
            Automatic attendance recorded by server login time, daily check-out, late login
            approval status, monthly summary, and denied login history.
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

      {policyConfirmed ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base">Today&apos;s Attendance</CardTitle>
                  <CardDescription>
                    {summary.workDate ? `Work Date: ${formatDate(summary.workDate)}` : 'Current Shift'}
                  </CardDescription>
                </div>
                <Badge variant={statusBadgeVariant(todayRec?.status || summary.currentStatus)}>
                  {todayRec?.status || summary.currentStatus || 'NOT_CHECKED_IN'}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
              <div>
                <p className="text-xs text-ink-muted">Status</p>
                <p className="font-semibold text-navy-950">
                  {summary.currentStatus || 'NOT_CHECKED_IN'}
                </p>
              </div>
              <div>
                <p className="text-xs text-ink-muted">Attendance Type</p>
                <p className="font-semibold text-navy-950">{todayRec?.status || '—'}</p>
              </div>
              <div>
                <p className="text-xs text-ink-muted">Check-in Time</p>
                <p className="font-semibold text-navy-950">
                  {todayRec?.checkInAt ? formatDateTime(todayRec.checkInAt) : '—'}
                </p>
              </div>
              <div>
                <p className="text-xs text-ink-muted">Check-out Time</p>
                <p className="font-semibold text-navy-950">
                  {todayRec?.checkOutAt ? formatDateTime(todayRec.checkOutAt) : 'Not checked out'}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base">Late Login Approval</CardTitle>
                <Badge variant={statusBadgeVariant(lateApproval?.status)}>
                  {lateApproval?.status || 'NONE'}
                </Badge>
              </div>
              <CardDescription>Admin authorization status for today</CardDescription>
            </CardHeader>
            <CardContent className="space-y-1.5 text-sm">
              <p className="text-xs text-ink-muted">Reason / Note</p>
              <p className="font-medium text-ink-primary">
                {lateApproval?.revokedReason ||
                  lateApproval?.reason ||
                  'No late login approval needed or requested today.'}
              </p>
              {lateApproval?.expiresAt ? (
                <p className="text-xs text-ink-muted">
                  Valid until: {formatDateTime(lateApproval.expiresAt)}
                </p>
              ) : null}
            </CardContent>
          </Card>
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base">Attendance Actions</CardTitle>
              <CardDescription>
                {policyConfirmed
                  ? 'Attendance type (PRESENT / LATE) is strictly set by backend server time. Record your check-out when leaving.'
                  : 'Action controls are disabled until backend attendance policy rules are confirmed.'}
              </CardDescription>
            </div>
            {!policyConfirmed ? (
              <Badge variant="neutral" icon={Lock}>
                Gated — Non-Operational
              </Badge>
            ) : (
              <Badge variant="internal" icon={ShieldCheck}>
                Read-Only Status
              </Badge>
            )}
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
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>Check Out</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {policyConfirmed && monthlySummary ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Present Days ({monthlySummary.month})</CardDescription>
              <CardTitle className="text-2xl text-status-success">
                {monthlySummary.presentDays ?? 0}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Late (Approved)</CardDescription>
              <CardTitle className="text-2xl text-status-warning">
                {monthlySummary.lateDays ?? 0}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Total Working Time</CardDescription>
              <CardTitle className="text-2xl text-navy-950">
                {monthlySummary.totalWorkingLabel || '0h 0m'}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-1">
                <ShieldAlert className="h-3.5 w-3.5 text-status-danger" aria-hidden="true" />
                <span>Denied Login Attempts</span>
              </CardDescription>
              <CardTitle className="text-2xl text-status-danger">
                {monthlySummary.deniedAttemptsCount ?? deniedAttempts.length}
              </CardTitle>
            </CardHeader>
          </Card>
        </div>
      ) : null}

      {policyConfirmed && calendarDays.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Monthly Attendance Calendar</CardTitle>
            <CardDescription>Daily attendance overview for {monthlySummary?.month}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-7 gap-2 text-center text-xs">
              {calendarDays.map((day) => {
                const variant =
                  day.status === 'PRESENT'
                    ? 'border-status-success/40 bg-status-success/10 text-status-success'
                    : day.status === 'LATE'
                      ? 'border-status-warning/40 bg-status-warning/10 text-status-warning'
                      : day.status === 'ABSENT'
                        ? 'border-status-danger/40 bg-status-danger/10 text-status-danger'
                        : 'border-surface-border bg-surface-subtle/40 text-ink-muted';
                return (
                  <div
                    key={day.date}
                    title={`${day.date} (${day.dayOfWeek}): ${day.status}`}
                    className={`rounded border p-2 ${variant}`}
                  >
                    <p className="font-semibold">{day.dayOfMonth}</p>
                    <p className="truncate text-[10px]">{day.status === 'UPCOMING' || day.status === 'NONE' ? day.dayOfWeek.slice(0, 3) : day.status}</p>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      ) : null}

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
        <div className="space-y-6">
          <DataTable
            columns={columns}
            data={data?.items || []}
            caption="Employee attendance log"
            emptyTitle="No attendance records"
            emptyDescription="No attendance entries have been recorded for your account yet."
          />

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Previous Denied Login Attempts</CardTitle>
              <CardDescription>
                Post-10:00 AM login attempts recorded while Admin approval was absent or expired.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <DataTable
                columns={deniedColumns}
                data={deniedAttempts}
                caption="Denied login attempts"
                emptyTitle="No denied login attempts"
                emptyDescription="All recent logins complied with the 10:00 AM cutoff or had Admin approval."
              />
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
