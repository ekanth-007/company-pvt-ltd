import { http } from '@/services/api/http';

export async function getAdminAttendanceSummary(date) {
  const { data } = await http.get('/admin/attendance/summary', {
    params: date ? { date } : undefined,
  });
  return data;
}

export async function listAdminTodayAttendance(date) {
  const { data } = await http.get('/admin/attendance/today', {
    params: date ? { date } : undefined,
  });
  return Array.isArray(data) ? data : [];
}

export async function listAdminLoginAttempts(params = {}) {
  const { data } = await http.get('/admin/attendance/login-attempts', {
    params: {
      date: params.date || undefined,
      outcome: params.outcome && params.outcome !== 'ALL' ? params.outcome : undefined,
      employeeId: params.employeeId || undefined,
    },
  });
  return Array.isArray(data) ? data : [];
}

export async function listAdminLateRequests(params = {}) {
  const { data } = await http.get('/admin/attendance/late-requests', {
    params: {
      date: params.date || undefined,
      status: params.status && params.status !== 'ALL' ? params.status : undefined,
      employeeId: params.employeeId || undefined,
    },
  });
  return Array.isArray(data) ? data : [];
}

export async function listAdminAttendanceHistory(params = {}) {
  const { data } = await http.get('/admin/attendance/history', {
    params: {
      employeeId: params.employeeId || undefined,
      fromDate: params.fromDate || undefined,
      toDate: params.toDate || undefined,
      search: params.search || undefined,
    },
  });
  return Array.isArray(data) ? data : [];
}

export async function getAdminAttendancePolicy() {
  const { data } = await http.get('/admin/attendance/policy');
  return data;
}

export async function updateAdminAttendancePolicy(payload) {
  const { data } = await http.put('/admin/attendance/policy', payload);
  return data;
}

export async function approveEmployeeLateLogin({ employeeId, attendanceDate, reason, expiresAt }) {
  const { data } = await http.post(`/admin/attendance/late-approval/${employeeId}`, {
    attendanceDate: attendanceDate || undefined,
    reason: reason || undefined,
    expiresAt: expiresAt || undefined,
  });
  return data;
}

export async function rejectEmployeeLateLogin({ employeeId, attendanceDate, reason }) {
  const { data } = await http.post(`/admin/attendance/late-rejection/${employeeId}`, {
    attendanceDate: attendanceDate || undefined,
    reason: reason || undefined,
  });
  return data;
}

export async function revokeEmployeeLatePermission({ permissionId, reason }) {
  const { data } = await http.post(`/admin/attendance/revoke-permission/${permissionId}`, {
    reason: reason || undefined,
  });
  return data;
}

export async function downloadAdminAttendanceCsv(params = {}) {
  const response = await http.get('/admin/attendance/export', {
    params: {
      employeeId: params.employeeId || undefined,
      fromDate: params.fromDate || undefined,
      toDate: params.toDate || undefined,
      search: params.search || undefined,
    },
    responseType: 'blob',
  });
  const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'employee-attendance.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
}
