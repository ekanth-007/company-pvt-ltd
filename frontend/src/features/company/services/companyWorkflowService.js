import { http } from '@/services/api/http';

export async function listDepartments() {
  const { data } = await http.get('/admin/departments');
  return Array.isArray(data) ? data : [];
}

export async function createDepartment(payload) {
  const { data } = await http.post('/admin/departments', payload);
  return data;
}

export async function updateDepartment(id, payload) {
  const { data } = await http.put(`/admin/departments/${id}`, payload);
  return data;
}

export async function deactivateDepartment(id) {
  const { data } = await http.delete(`/admin/departments/${id}`);
  return data;
}

export async function listDesignations(departmentId) {
  const { data } = await http.get('/admin/designations', {
    params: departmentId ? { departmentId } : undefined,
  });
  return Array.isArray(data) ? data : [];
}

export async function createDesignation(payload) {
  const { data } = await http.post('/admin/designations', payload);
  return data;
}

export async function updateDesignation(id, payload) {
  const { data } = await http.put(`/admin/designations/${id}`, payload);
  return data;
}

export async function deactivateDesignation(id) {
  const { data } = await http.delete(`/admin/designations/${id}`);
  return data;
}

export async function listTeams() {
  const { data } = await http.get('/admin/teams');
  return Array.isArray(data) ? data : [];
}

export async function createTeam(payload) {
  const { data } = await http.post('/admin/teams', payload);
  return data;
}

export async function updateTeam(id, payload) {
  const { data } = await http.put(`/admin/teams/${id}`, payload);
  return data;
}

export async function deactivateTeam(id) {
  const { data } = await http.delete(`/admin/teams/${id}`);
  return data;
}

export async function listAdminLeaveRequests(status = 'ALL') {
  const { data } = await http.get('/admin/leave', { params: { status } });
  return Array.isArray(data) ? data : [];
}

export async function decideAdminLeaveRequest(id, payload) {
  const { data } = await http.patch(`/admin/leave/${id}`, payload);
  return data;
}

export async function listAdminAttendance() {
  const { data } = await http.get('/admin/attendance');
  return Array.isArray(data) ? data : [];
}

export async function listAdminProjectRequests(params = {}) {
  const { data } = await http.get('/project-requests', { params });
  return {
    items: Array.isArray(data?.items) ? data.items : [],
    pagination: data?.pagination || { page: 1, pageSize: 20, totalItems: 0, totalPages: 1 },
    summary: data?.summary || {},
    capabilities: data?.capabilities || {},
  };
}

export async function decideAdminProjectRequest(id, payload) {
  const { data } = await http.post(`/project-requests/${id}/decision`, payload);
  return data;
}

export async function listStaffUsersForSelection() {
  const { data } = await http.get('/team/assignees');
  return Array.isArray(data) ? data : [];
}

export async function listBillingExpenses(params = {}) {
  const { data } = await http.get('/billing/expenses', { params });
  return {
    items: Array.isArray(data?.items) ? data.items : [],
    pagination: data?.pagination || { page: 1, pageSize: 20, totalItems: 0, totalPages: 1 },
    summary: data?.summary || { totalAmount: 0 },
  };
}

export async function createBillingExpense(payload) {
  const { data } = await http.post('/billing/expenses', payload);
  return data;
}

export async function updateBillingExpenseStatus(id, payload) {
  const { data } = await http.patch(`/billing/expenses/${id}/status`, payload);
  return data;
}

export async function deleteBillingExpense(id) {
  const { data } = await http.delete(`/billing/expenses/${id}`);
  return data;
}

export async function completeProjectByAdmin(projectId, note) {
  const { data } = await http.post(`/projects/${projectId}/complete`, { note: note || null });
  return data;
}

export async function listProjectStatusHistory(projectId) {
  const { data } = await http.get(`/projects/${projectId}/status-history`);
  return Array.isArray(data) ? data : [];
}
