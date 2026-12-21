import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  completeProjectByAdmin,
  createBillingExpense,
  createDepartment,
  createDesignation,
  createTeam,
  decideAdminLeaveRequest,
  decideAdminProjectRequest,
  deactivateDepartment,
  deactivateDesignation,
  deactivateTeam,
  deleteBillingExpense,
  listAdminAttendance,
  listAdminLeaveRequests,
  listAdminProjectRequests,
  listBillingExpenses,
  listDepartments,
  listDesignations,
  listProjectStatusHistory,
  listStaffUsersForSelection,
  listTeams,
  updateBillingExpenseStatus,
  updateDepartment,
  updateDesignation,
  updateTeam,
} from '@/features/company/services/companyWorkflowService';
import { PROJECTS_QUERY_KEYS } from '@/features/projects/hooks/useProjectQueries';

export const COMPANY_QUERY_KEYS = Object.freeze({
  departments: ['company', 'departments'],
  designations: (deptId) => ['company', 'designations', deptId || 'ALL'],
  teams: ['company', 'teams'],
  leave: (status) => ['company', 'leave', status || 'ALL'],
  attendance: ['company', 'attendance'],
  projectRequests: (params) => ['company', 'project-requests', params || {}],
  expenses: (params) => ['billing', 'expenses', params || {}],
  staffUsers: ['company', 'staff-users'],
  projectStatusHistory: (projectId) => ['projects', 'status-history', projectId],
});

export function useDepartments() {
  return useQuery({ queryKey: COMPANY_QUERY_KEYS.departments, queryFn: listDepartments });
}

export function useDepartmentMutations() {
  const qc = useQueryClient();
  const inv = () => {
    qc.invalidateQueries({ queryKey: COMPANY_QUERY_KEYS.departments });
    qc.invalidateQueries({ queryKey: ['company', 'designations'] });
    qc.invalidateQueries({ queryKey: COMPANY_QUERY_KEYS.teams });
  };
  return {
    create: useMutation({ mutationFn: createDepartment, onSuccess: inv }),
    update: useMutation({ mutationFn: ({ id, payload }) => updateDepartment(id, payload), onSuccess: inv }),
    deactivate: useMutation({ mutationFn: deactivateDepartment, onSuccess: inv }),
  };
}

export function useDesignations(departmentId) {
  return useQuery({
    queryKey: COMPANY_QUERY_KEYS.designations(departmentId),
    queryFn: () => listDesignations(departmentId),
  });
}

export function useDesignationMutations() {
  const qc = useQueryClient();
  const inv = () => qc.invalidateQueries({ queryKey: ['company', 'designations'] });
  return {
    create: useMutation({ mutationFn: createDesignation, onSuccess: inv }),
    update: useMutation({ mutationFn: ({ id, payload }) => updateDesignation(id, payload), onSuccess: inv }),
    deactivate: useMutation({ mutationFn: deactivateDesignation, onSuccess: inv }),
  };
}

export function useTeams() {
  return useQuery({ queryKey: COMPANY_QUERY_KEYS.teams, queryFn: listTeams });
}

export function useTeamMutations() {
  const qc = useQueryClient();
  const inv = () => qc.invalidateQueries({ queryKey: COMPANY_QUERY_KEYS.teams });
  return {
    create: useMutation({ mutationFn: createTeam, onSuccess: inv }),
    update: useMutation({ mutationFn: ({ id, payload }) => updateTeam(id, payload), onSuccess: inv }),
    deactivate: useMutation({ mutationFn: deactivateTeam, onSuccess: inv }),
  };
}

export function useAdminLeaveRequests(status = 'ALL', options = {}) {
  return useQuery({
    queryKey: COMPANY_QUERY_KEYS.leave(status),
    queryFn: () => listAdminLeaveRequests(status),
    enabled: options.enabled ?? true,
  });
}

export function useDecideLeaveMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }) => decideAdminLeaveRequest(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['company', 'leave'] }),
  });
}

export function useAdminAttendance(options = {}) {
  return useQuery({
    queryKey: COMPANY_QUERY_KEYS.attendance,
    queryFn: listAdminAttendance,
    enabled: options.enabled ?? true,
  });
}

export function useAdminProjectRequests(params = {}) {
  return useQuery({
    queryKey: COMPANY_QUERY_KEYS.projectRequests(params),
    queryFn: () => listAdminProjectRequests(params),
  });
}

export function useDecideProjectRequestMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }) => decideAdminProjectRequest(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['company', 'project-requests'] });
      qc.invalidateQueries({ queryKey: PROJECTS_QUERY_KEYS.projects.all });
    },
  });
}

export function useStaffUsersSelection(enabled = true) {
  return useQuery({
    queryKey: COMPANY_QUERY_KEYS.staffUsers,
    queryFn: listStaffUsersForSelection,
    enabled,
  });
}

export function useBillingExpenses(params = {}) {
  return useQuery({
    queryKey: COMPANY_QUERY_KEYS.expenses(params),
    queryFn: () => listBillingExpenses(params),
  });
}

export function useExpenseMutations() {
  const qc = useQueryClient();
  const inv = () => {
    qc.invalidateQueries({ queryKey: ['billing', 'expenses'] });
    qc.invalidateQueries({ queryKey: ['admin-finance'] });
  };
  return {
    create: useMutation({ mutationFn: createBillingExpense, onSuccess: inv }),
    updateStatus: useMutation({
      mutationFn: ({ id, payload }) => updateBillingExpenseStatus(id, payload),
      onSuccess: inv,
    }),
    remove: useMutation({ mutationFn: deleteBillingExpense, onSuccess: inv }),
  };
}

export function useProjectStatusHistory(projectId) {
  return useQuery({
    queryKey: COMPANY_QUERY_KEYS.projectStatusHistory(projectId),
    queryFn: () => listProjectStatusHistory(projectId),
    enabled: Boolean(projectId),
  });
}

export function useCompleteProjectMutation(projectId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (note) => completeProjectByAdmin(projectId, note),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: PROJECTS_QUERY_KEYS.projects.detail(projectId) });
      qc.invalidateQueries({ queryKey: PROJECTS_QUERY_KEYS.projects.all });
      qc.invalidateQueries({ queryKey: PROJECTS_QUERY_KEYS.activity.all });
      qc.invalidateQueries({ queryKey: COMPANY_QUERY_KEYS.projectStatusHistory(projectId) });
    },
  });
}
