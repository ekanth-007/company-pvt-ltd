import * as React from 'react';
import {
  Ban,
  CalendarClock,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { ErrorState } from '@/components/feedback/ErrorState';
import { useToast } from '@/components/feedback/ToastProvider';
import { FormField } from '@/components/forms/FormField';
import { Breadcrumbs } from '@/components/navigation/Breadcrumbs';
import { DataTable } from '@/components/tables/DataTable';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs';
import { Textarea } from '@/components/ui/Textarea';
import {
  useAdminAttendanceActions,
  useAdminAttendanceHistory,
  useAdminAttendancePolicy,
  useAdminAttendanceSummary,
  useAdminLateRequests,
  useAdminLoginAttempts,
  useAdminTodayAttendance,
} from '@/features/attendance/hooks/useAdminAttendanceQueries';
import { downloadAdminAttendanceCsv } from '@/features/attendance/services/adminAttendanceService';
import { useStaffUsersSelection } from '@/features/company/hooks/useCompanyWorkflow';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatDate, formatDateTime } from '@/lib/utils/formatters';

const selectClassName =
  'flex h-10 w-full rounded-md border border-surface-border bg-surface-white px-3 py-2 text-sm text-ink-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50';

const DAYS_OF_WEEK = [
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
  'SUNDAY',
];

function statusBadgeVariant(status) {
  switch (String(status || '').toUpperCase()) {
    case 'PRESENT':
    case 'APPROVED':
    case 'ALLOWED_ON_TIME':
      return 'success';
    case 'LATE':
    case 'ALLOWED_LATE_APPROVED':
    case 'PENDING':
      return 'warning';
    case 'ABSENT':
    case 'REJECTED':
    case 'REVOKED':
    case 'EXPIRED':
    case 'DENIED_LATE_LOGIN':
    case 'DENIED_HOLIDAY':
      return 'danger';
    default:
      return 'neutral';
  }
}

export function AdminAttendancePage() {
  useDocumentTitle('Attendance & Login Monitoring');
  const { toast } = useToast();
  const [activeTab, setActiveTab] = React.useState('approvals');
  const [selectedDate, setSelectedDate] = React.useState('');

  // History filters
  const [histEmployeeId, setHistEmployeeId] = React.useState('');
  const [histFrom, setHistFrom] = React.useState('');
  const [histTo, setHistTo] = React.useState('');
  const [histSearch, setHistSearch] = React.useState('');
  const [exportingCsv, setExportingCsv] = React.useState(false);

  // Approval / Rejection / Revoke / Grant modals
  const [actionDialog, setActionDialog] = React.useState(null); // { mode: 'APPROVE'|'REJECT'|'REVOKE'|'GRANT', row? }
  const [actionReason, setActionReason] = React.useState('');
  const [actionExpiry, setActionExpiry] = React.useState('');
  const [grantEmployeeId, setGrantEmployeeId] = React.useState('');
  const [grantDate, setGrantDate] = React.useState('');
  const [detailRow, setDetailRow] = React.useState(null);

  // Policy form state
  const [policyTimezone, setPolicyTimezone] = React.useState('Asia/Kolkata');
  const [policyWorkingDays, setPolicyWorkingDays] = React.useState([
    'MONDAY',
    'TUESDAY',
    'WEDNESDAY',
    'THURSDAY',
    'FRIDAY',
  ]);
  const [policyHolidaysText, setPolicyHolidaysText] = React.useState('');

  const summaryQuery = useAdminAttendanceSummary(selectedDate || undefined);
  const todayQuery = useAdminTodayAttendance(selectedDate || undefined);
  const lateRequestsQuery = useAdminLateRequests({ date: selectedDate || undefined });
  const attemptsQuery = useAdminLoginAttempts({ date: selectedDate || undefined });
  const historyQuery = useAdminAttendanceHistory({
    employeeId: histEmployeeId || undefined,
    fromDate: histFrom || undefined,
    toDate: histTo || undefined,
    search: histSearch || undefined,
  });
  const policyQuery = useAdminAttendancePolicy();
  const staffQuery = useStaffUsersSelection(true);

  const { approveMutation, rejectMutation, revokeMutation, policyMutation } =
    useAdminAttendanceActions();

  const employeeOptions = React.useMemo(
    () => (staffQuery.data || []).filter((u) => u.role === 'EMPLOYEE' || !u.role),
    [staffQuery.data]
  );

  React.useEffect(() => {
    if (policyQuery.data) {
      setPolicyTimezone(policyQuery.data.timezone || 'Asia/Kolkata');
      setPolicyWorkingDays(policyQuery.data.workingDays || ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY']);
      setPolicyHolidaysText((policyQuery.data.holidays || []).join(', '));
    }
  }, [policyQuery.data]);

  const summary = summaryQuery.data;
  const activeDate = selectedDate || summary?.attendanceDate || '';

  const openActionModal = (mode, row = null) => {
    setActionDialog({ mode, row });
    setActionReason('');
    setActionExpiry('');
    setGrantEmployeeId(row?.employeeId ? String(row.employeeId) : '');
    setGrantDate(row?.attendanceDate || activeDate || '');
  };

  const handleConfirmAction = async (e) => {
    e.preventDefault();
    if (!actionDialog) return;
    const { mode, row } = actionDialog;
    try {
      if (mode === 'APPROVE') {
        await approveMutation.mutateAsync({
          employeeId: row.employeeId,
          attendanceDate: row.attendanceDate || activeDate || undefined,
          reason: actionReason.trim() || 'Approved by Admin',
          expiresAt: actionExpiry ? new Date(actionExpiry).toISOString() : undefined,
        });
        toast({
          title: 'Late login approved',
          description: `${row.employeeName} can now sign in for ${row.attendanceDate}.`,
          variant: 'success',
        });
      } else if (mode === 'GRANT') {
        if (!grantEmployeeId) return;
        await approveMutation.mutateAsync({
          employeeId: Number(grantEmployeeId),
          attendanceDate: grantDate || activeDate || undefined,
          reason: actionReason.trim() || 'Pre-approved late login by Admin',
          expiresAt: actionExpiry ? new Date(actionExpiry).toISOString() : undefined,
        });
        toast({
          title: 'Late login permission granted',
          description: 'Employee has been notified and can now sign in cleanly.',
          variant: 'success',
        });
      } else if (mode === 'REJECT') {
        await rejectMutation.mutateAsync({
          employeeId: row.employeeId,
          attendanceDate: row.attendanceDate || activeDate || undefined,
          reason: actionReason.trim() || 'Late login request rejected by Admin',
        });
        toast({
          title: 'Late login rejected',
          description: `${row.employeeName}'s late login request was rejected.`,
          variant: 'info',
        });
      } else if (mode === 'REVOKE') {
        await revokeMutation.mutateAsync({
          permissionId: row.id,
          reason: actionReason.trim() || 'Permission revoked by Admin',
        });
        toast({
          title: 'Permission revoked',
          description: `Revoked late login approval for ${row.employeeName}.`,
          variant: 'warning',
        });
      }
      setActionDialog(null);
    } catch (err) {
      toast({
        title: 'Action failed',
        description: err?.message || 'Unable to process late login action.',
        variant: 'error',
      });
    }
  };

  const applyHistoryPreset = (preset) => {
    const baseStr = summary?.attendanceDate || new Date().toISOString().slice(0, 10);
    const base = new Date(`${baseStr}T00:00:00Z`);
    if (preset === 'TODAY') {
      setHistFrom(baseStr);
      setHistTo(baseStr);
    } else if (preset === 'WEEK') {
      const start = new Date(base);
      start.setUTCDate(start.getUTCDate() - 6);
      setHistFrom(start.toISOString().slice(0, 10));
      setHistTo(baseStr);
    } else if (preset === 'MONTH') {
      setHistFrom(`${baseStr.slice(0, 7)}-01`);
      setHistTo(baseStr);
    } else {
      setHistFrom('');
      setHistTo('');
      setHistEmployeeId('');
      setHistSearch('');
    }
  };

  const handleExportCsv = async () => {
    setExportingCsv(true);
    try {
      await downloadAdminAttendanceCsv({
        employeeId: histEmployeeId || undefined,
        fromDate: histFrom || undefined,
        toDate: histTo || undefined,
        search: histSearch || undefined,
      });
    } catch (err) {
      toast({
        title: 'Export failed',
        description: err?.message || 'Unable to download attendance CSV.',
        variant: 'error',
      });
    } finally {
      setExportingCsv(false);
    }
  };

  const toggleWorkingDay = (day) => {
    setPolicyWorkingDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleSavePolicy = async (e) => {
    e.preventDefault();
    const holidays = policyHolidaysText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    try {
      await policyMutation.mutateAsync({
        timezone: policyTimezone.trim(),
        workingDays: policyWorkingDays,
        holidays,
      });
      toast({
        title: 'Policy updated',
        description: 'Office working days and holidays updated.',
        variant: 'success',
      });
    } catch (err) {
      toast({
        title: 'Policy update failed',
        description: err?.message || 'Unable to update office attendance policy.',
        variant: 'error',
      });
    }
  };

  const todayColumns = [
    {
      key: 'employeeName',
      header: 'Employee Name',
      render: (row) => (
        <div>
          <p className="font-semibold text-navy-950">{row.employeeName}</p>
          <p className="text-xs text-ink-muted">{row.email}</p>
        </div>
      ),
    },
    { key: 'employeeCode', header: 'Employee ID' },
    {
      key: 'checkInAt',
      header: 'Check-in Time',
      render: (row) => (row.checkInAt ? formatDateTime(row.checkInAt) : '—'),
    },
    {
      key: 'checkOutAt',
      header: 'Check-out Time',
      render: (row) => (row.checkOutAt ? formatDateTime(row.checkOutAt) : 'Not checked out'),
    },
    {
      key: 'status',
      header: 'Attendance Status',
      render: (row) => <Badge variant={statusBadgeVariant(row.status)}>{row.status}</Badge>,
    },
    { key: 'workingDurationLabel', header: 'Total Working Hours' },
  ];

  const attemptColumns = [
    {
      key: 'employeeName',
      header: 'Employee Name',
      render: (row) => (
        <div>
          <p className="font-semibold text-navy-950">{row.employeeName}</p>
          <p className="text-xs text-ink-muted">{row.email}</p>
        </div>
      ),
    },
    { key: 'employeeCode', header: 'Employee ID' },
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
      header: 'Rejection / Outcome',
      render: (row) => (
        <div className="space-y-1">
          <Badge variant={statusBadgeVariant(row.outcome)}>
            {row.rejectionReason || row.outcome}
          </Badge>
        </div>
      ),
    },
    { key: 'ipAddress', header: 'IP Address', render: (row) => row.ipAddress || '—' },
    {
      key: 'deviceInfo',
      header: 'Device Info',
      render: (row) => (
        <span className="line-clamp-2 max-w-[220px] text-xs text-ink-muted">
          {row.deviceInfo || 'Unknown client'}
        </span>
      ),
    },
  ];

  const lateRequestColumns = [
    {
      key: 'employeeName',
      header: 'Employee Name',
      render: (row) => (
        <div>
          <p className="font-semibold text-navy-950">{row.employeeName}</p>
          <p className="text-xs text-ink-muted">{row.employeeCode}</p>
        </div>
      ),
    },
    {
      key: 'requestedLoginAt',
      header: 'Requested / Date',
      render: (row) => (
        <div className="text-xs">
          <p className="font-medium text-ink-primary">{formatDate(row.attendanceDate)}</p>
          <p className="text-ink-muted">
            {row.requestedLoginAt ? formatDateTime(row.requestedLoginAt) : 'Pre-approved'}
          </p>
        </div>
      ),
    },
    {
      key: 'approvalStatus',
      header: 'Approval Status',
      render: (row) => (
        <Badge variant={statusBadgeVariant(row.approvalStatus)}>{row.approvalStatus}</Badge>
      ),
    },
    {
      key: 'approvedByAdminName',
      header: 'Approved By & Time',
      render: (row) =>
        row.approvedByAdminName ? (
          <div className="text-xs">
            <p className="font-medium text-ink-primary">{row.approvedByAdminName}</p>
            <p className="text-ink-muted">{formatDateTime(row.approvedAt)}</p>
          </div>
        ) : (
          '—'
        ),
    },
    {
      key: 'approvalReason',
      header: 'Reason',
      render: (row) => <span className="text-xs">{row.approvalReason || '—'}</span>,
    },
    {
      key: 'expiresAt',
      header: 'Permission Expiry',
      render: (row) => (row.expiresAt ? formatDateTime(row.expiresAt) : '—'),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="flex flex-wrap gap-1.5">
          {row.approvalStatus === 'PENDING' || row.approvalStatus === 'REJECTED' ? (
            <Button
              type="button"
              size="sm"
              variant="primary"
              onClick={() => openActionModal('APPROVE', row)}
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Approve</span>
            </Button>
          ) : null}
          {row.approvalStatus === 'PENDING' ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => openActionModal('REJECT', row)}
            >
              <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reject</span>
            </Button>
          ) : null}
          {row.approvalStatus === 'APPROVED' ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => openActionModal('REVOKE', row)}
            >
              <Ban className="h-3.5 w-3.5 text-status-danger" aria-hidden="true" />
              <span>Revoke</span>
            </Button>
          ) : null}
          <Button type="button" size="sm" variant="ghost" onClick={() => setDetailRow(row)}>
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Details</span>
          </Button>
        </div>
      ),
    },
  ];

  const historyColumns = [
    ...todayColumns.slice(0, 2),
    { key: 'workDate', header: 'Work Date', render: (row) => formatDate(row.workDate) },
    ...todayColumns.slice(2),
  ];

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: 'Dashboard', to: '/admin' },
          { label: 'Attendance & Login Monitoring' },
        ]}
      />

      <div className="flex flex-col gap-3 rounded-none border border-surface-border border-t-2 border-t-navy-950 bg-surface-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="internal" icon={ShieldCheck}>
            Strict 10:00 AM Cutoff Policy
          </Badge>
          {summary ? (
            <Badge variant={summary.holiday ? 'danger' : summary.workingDay ? 'success' : 'warning'}>
              {summary.holiday
                ? 'Company Holiday'
                : summary.workingDay
                  ? `Working Day · ${summary.serverTime}`
                  : `Non-Working Day · ${summary.serverTime}`}
            </Badge>
          ) : null}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight text-navy-950">
              Attendance &amp; Login Monitoring
            </h1>
            <p className="text-sm text-ink-muted">
              Monitor real-time employee logins, approve or revoke late login access, inspect denied
              attempts, and export attendance history.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Input
              type="date"
              aria-label="Monitoring date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-40"
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                summaryQuery.refetch();
                todayQuery.refetch();
                lateRequestsQuery.refetch();
                attemptsQuery.refetch();
              }}
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Refresh</span>
            </Button>
            <Button type="button" variant="primary" onClick={() => openActionModal('GRANT')}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Grant Late Login</span>
            </Button>
          </div>
        </div>
      </div>

      {summaryQuery.error ? (
        <ErrorState
          title="Unable to load attendance overview"
          description={summaryQuery.error?.message || 'Error loading attendance monitoring summary.'}
          onRetry={() => summaryQuery.refetch()}
        />
      ) : null}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Total Employees</span>
            </CardDescription>
            <CardTitle className="text-2xl text-navy-950">
              {summary?.totalEmployees ?? 0}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <UserCheck className="h-3.5 w-3.5 text-status-success" aria-hidden="true" />
              <span>Present Today</span>
            </CardDescription>
            <CardTitle className="text-2xl text-status-success">
              {summary?.presentToday ?? 0}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-status-warning" aria-hidden="true" />
              <span>Late Today</span>
            </CardDescription>
            <CardTitle className="text-2xl text-status-warning">{summary?.lateToday ?? 0}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Absent Today</CardDescription>
            <CardTitle className="text-2xl text-ink-primary">{summary?.absentToday ?? 0}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <CalendarClock className="h-3.5 w-3.5 text-brand-blue" aria-hidden="true" />
              <span>Pending Late Requests</span>
            </CardDescription>
            <CardTitle className="text-2xl text-brand-blue">
              {summary?.pendingLateRequests ?? 0}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <ShieldAlert className="h-3.5 w-3.5 text-status-danger" aria-hidden="true" />
              <span>Denied Logins</span>
            </CardDescription>
            <CardTitle className="text-2xl text-status-danger">
              {summary?.deniedLoginAttempts ?? 0}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="flex-wrap">
          <TabsTrigger value="approvals">Late Approvals &amp; Denied Attempts</TabsTrigger>
          <TabsTrigger value="today">Today&apos;s Attendance</TabsTrigger>
          <TabsTrigger value="history">Attendance History</TabsTrigger>
          <TabsTrigger value="policy">Office Timing &amp; Working Days</TabsTrigger>
        </TabsList>

        <TabsContent value="approvals" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Late Login Approval Management</CardTitle>
              <CardDescription>
                Review denied post-10:00 AM employee login requests, approve or reject entry, or
                revoke active permissions.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <DataTable
                columns={lateRequestColumns}
                data={lateRequestsQuery.data || []}
                caption="Late login permissions"
                isLoading={lateRequestsQuery.isLoading}
                emptyTitle="No late login requests for this date"
                emptyDescription="Employees who attempt login after 10:00 AM IST will appear here automatically."
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Login Attempt Audit Feed</CardTitle>
              <CardDescription>
                All employee login attempts tracked by backend server clock, including IP and device
                headers.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <DataTable
                columns={attemptColumns}
                data={attemptsQuery.data || []}
                caption="Employee login attempts"
                isLoading={attemptsQuery.isLoading}
                emptyTitle="No login attempts recorded"
                emptyDescription="Login attempts for the selected date will appear here."
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="today">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Today&apos;s Attendance</CardTitle>
              <CardDescription>
                Server-created attendance records upon successful employee sign-in and manual
                check-out.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <DataTable
                columns={todayColumns}
                data={todayQuery.data || []}
                caption="Today attendance records"
                isLoading={todayQuery.isLoading}
                emptyTitle="No attendance entries for this date"
                emptyDescription="Attendance entries are created automatically when employees sign in."
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history">
          <Card>
            <CardHeader className="gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <CardTitle className="text-base">Employee Attendance History</CardTitle>
                <CardDescription>
                  Filter daily, weekly, monthly, or employee-wise records and export CSV.
                </CardDescription>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" size="sm" variant="outline" onClick={() => applyHistoryPreset('TODAY')}>
                  Daily (Today)
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={() => applyHistoryPreset('WEEK')}>
                  Weekly (7d)
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={() => applyHistoryPreset('MONTH')}>
                  Monthly
                </Button>
                <Button type="button" size="sm" variant="ghost" onClick={() => applyHistoryPreset('CLEAR')}>
                  Reset
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="primary"
                  disabled={exportingCsv}
                  onClick={handleExportCsv}
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{exportingCsv ? 'Exporting...' : 'Export CSV'}</span>
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                <div>
                  <Label htmlFor="hist-emp-select" className="text-xs">
                    Employee
                  </Label>
                  <select
                    id="hist-emp-select"
                    value={histEmployeeId}
                    onChange={(e) => setHistEmployeeId(e.target.value)}
                    className={selectClassName}
                  >
                    <option value="">All Employees</option>
                    {employeeOptions.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.name} ({emp.email})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label htmlFor="hist-from" className="text-xs">
                    From Date
                  </Label>
                  <Input
                    id="hist-from"
                    type="date"
                    value={histFrom}
                    onChange={(e) => setHistFrom(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="hist-to" className="text-xs">
                    To Date
                  </Label>
                  <Input
                    id="hist-to"
                    type="date"
                    value={histTo}
                    onChange={(e) => setHistTo(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="hist-search" className="text-xs">
                    Search Name / Email
                  </Label>
                  <Input
                    id="hist-search"
                    value={histSearch}
                    onChange={(e) => setHistSearch(e.target.value)}
                    placeholder="Filter employee..."
                  />
                </div>
              </div>

              <DataTable
                columns={historyColumns}
                data={historyQuery.data || []}
                caption="Attendance history"
                isLoading={historyQuery.isLoading}
                emptyTitle="No matching attendance records"
                emptyDescription="Adjust the date range or employee filter to view records."
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="policy">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Office Timing &amp; Working Days Policy</CardTitle>
              <CardDescription>
                Cutoff rules are enforced strictly by the Spring Boot server clock.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <Alert variant="info" title="Active Cutoff Enforcement">
                Office Start &amp; Strict Cutoff: <strong>10:00 AM</strong> · Late Login Starts:{' '}
                <strong>10:01 AM</strong> · Office Closing: <strong>05:00 PM</strong> (
                {policyTimezone}). Applies strictly to <code>EMPLOYEE</code> accounts only.
              </Alert>

              <form onSubmit={handleSavePolicy} className="space-y-4">
                <FormField id="policy-timezone" label="Server Policy Timezone" required>
                  <Input
                    id="policy-timezone"
                    value={policyTimezone}
                    onChange={(e) => setPolicyTimezone(e.target.value)}
                    placeholder="Asia/Kolkata"
                  />
                </FormField>

                <div className="space-y-2">
                  <Label>Working Days</Label>
                  <div className="flex flex-wrap gap-2">
                    {DAYS_OF_WEEK.map((day) => {
                      const active = policyWorkingDays.includes(day);
                      return (
                        <Button
                          key={day}
                          type="button"
                          size="sm"
                          variant={active ? 'primary' : 'outline'}
                          onClick={() => toggleWorkingDay(day)}
                        >
                          {day.slice(0, 3)}
                        </Button>
                      );
                    })}
                  </div>
                </div>

                <FormField
                  id="policy-holidays"
                  label="Company Holidays (YYYY-MM-DD comma-separated)"
                >
                  <Input
                    id="policy-holidays"
                    value={policyHolidaysText}
                    onChange={(e) => setPolicyHolidaysText(e.target.value)}
                    placeholder="2026-12-25, 2027-01-26"
                  />
                </FormField>

                <Button type="submit" variant="primary" disabled={policyMutation.isPending}>
                  Save Working Days &amp; Holidays
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Approve / Reject / Revoke / Grant Dialog */}
      <Dialog
        open={Boolean(actionDialog)}
        onOpenChange={(next) => !next && setActionDialog(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {actionDialog?.mode === 'APPROVE'
                ? 'Approve Late Login Request'
                : actionDialog?.mode === 'GRANT'
                  ? 'Grant Late Login Permission'
                  : actionDialog?.mode === 'REJECT'
                    ? 'Reject Late Login Request'
                    : 'Revoke Late Login Permission'}
            </DialogTitle>
            <DialogDescription>
              {actionDialog?.row
                ? `${actionDialog.row.employeeName} (${actionDialog.row.attendanceDate})`
                : 'Select an employee and date to authorize late login.'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleConfirmAction} className="space-y-4">
            {actionDialog?.mode === 'GRANT' ? (
              <>
                <FormField id="grant-emp-select" label="Employee" required>
                  <select
                    id="grant-emp-select"
                    value={grantEmployeeId}
                    onChange={(e) => setGrantEmployeeId(e.target.value)}
                    className={selectClassName}
                    required
                  >
                    <option value="">Select Employee...</option>
                    {employeeOptions.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.name} ({emp.email})
                      </option>
                    ))}
                  </select>
                </FormField>
                <FormField id="grant-date" label="Attendance Date" required>
                  <Input
                    id="grant-date"
                    type="date"
                    value={grantDate}
                    onChange={(e) => setGrantDate(e.target.value)}
                    required
                  />
                </FormField>
              </>
            ) : null}

            <FormField
              id="action-reason"
              label={
                actionDialog?.mode === 'REVOKE'
                  ? 'Revocation Reason'
                  : actionDialog?.mode === 'REJECT'
                    ? 'Rejection Reason'
                    : 'Approval Reason'
              }
            >
              <Textarea
                id="action-reason"
                rows={3}
                value={actionReason}
                onChange={(e) => setActionReason(e.target.value)}
                placeholder="Enter reason for audit trail..."
              />
            </FormField>

            {actionDialog?.mode === 'APPROVE' || actionDialog?.mode === 'GRANT' ? (
              <FormField id="action-expiry" label="Permission Expiry (Optional)">
                <Input
                  id="action-expiry"
                  type="datetime-local"
                  value={actionExpiry}
                  onChange={(e) => setActionExpiry(e.target.value)}
                />
              </FormField>
            ) : null}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setActionDialog(null)}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                disabled={
                  approveMutation.isPending ||
                  rejectMutation.isPending ||
                  revokeMutation.isPending
                }
              >
                Confirm
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Detail Modal */}
      <Dialog open={Boolean(detailRow)} onOpenChange={(next) => !next && setDetailRow(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Late Login Permission Details</DialogTitle>
            <DialogDescription>
              Permission #{detailRow?.id} · {detailRow?.employeeName} ({detailRow?.employeeCode})
            </DialogDescription>
          </DialogHeader>
          {detailRow ? (
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-ink-muted">Date</dt>
                <dd className="font-medium">{formatDate(detailRow.attendanceDate)}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-ink-muted">Status</dt>
                <dd>
                  <Badge variant={statusBadgeVariant(detailRow.approvalStatus)}>
                    {detailRow.approvalStatus}
                  </Badge>
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-ink-muted">Requested At</dt>
                <dd>{detailRow.requestedLoginAt ? formatDateTime(detailRow.requestedLoginAt) : '—'}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-ink-muted">Approved / Reviewed By</dt>
                <dd>{detailRow.approvedByAdminName || '—'}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-ink-muted">Reason</dt>
                <dd className="text-right">{detailRow.approvalReason || '—'}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-ink-muted">Expires At</dt>
                <dd>{detailRow.expiresAt ? formatDateTime(detailRow.expiresAt) : '—'}</dd>
              </div>
              {detailRow.revokedAt ? (
                <div className="flex justify-between gap-2">
                  <dt className="text-ink-muted">Revoked By / Reason</dt>
                  <dd className="text-right">
                    {detailRow.revokedByAdminName || 'Admin'} ({detailRow.revokedReason || 'Revoked'})
                  </dd>
                </div>
              ) : null}
            </dl>
          ) : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDetailRow(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
