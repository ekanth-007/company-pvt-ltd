import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  approveEmployeeLateLogin,
  getAdminAttendancePolicy,
  getAdminAttendanceSummary,
  listAdminAttendanceHistory,
  listAdminLateRequests,
  listAdminLoginAttempts,
  listAdminTodayAttendance,
  rejectEmployeeLateLogin,
  revokeEmployeeLatePermission,
  updateAdminAttendancePolicy,
} from '@/features/attendance/services/adminAttendanceService';

const BASE_KEY = ['admin-attendance-monitoring'];

export function useAdminAttendanceSummary(date) {
  return useQuery({
    queryKey: [...BASE_KEY, 'summary', date || 'today'],
    queryFn: () => getAdminAttendanceSummary(date),
  });
}

export function useAdminTodayAttendance(date) {
  return useQuery({
    queryKey: [...BASE_KEY, 'today', date || 'today'],
    queryFn: () => listAdminTodayAttendance(date),
  });
}

export function useAdminLoginAttempts(params = {}) {
  return useQuery({
    queryKey: [...BASE_KEY, 'attempts', params],
    queryFn: () => listAdminLoginAttempts(params),
  });
}

export function useAdminLateRequests(params = {}) {
  return useQuery({
    queryKey: [...BASE_KEY, 'late-requests', params],
    queryFn: () => listAdminLateRequests(params),
  });
}

export function useAdminAttendanceHistory(params = {}) {
  return useQuery({
    queryKey: [...BASE_KEY, 'history', params],
    queryFn: () => listAdminAttendanceHistory(params),
  });
}

export function useAdminAttendancePolicy() {
  return useQuery({
    queryKey: [...BASE_KEY, 'policy'],
    queryFn: getAdminAttendancePolicy,
  });
}

export function useAdminAttendanceActions() {
  const queryClient = useQueryClient();
  const invalidateAll = () => queryClient.invalidateQueries({ queryKey: BASE_KEY });

  const approveMutation = useMutation({
    mutationFn: approveEmployeeLateLogin,
    onSuccess: invalidateAll,
  });

  const rejectMutation = useMutation({
    mutationFn: rejectEmployeeLateLogin,
    onSuccess: invalidateAll,
  });

  const revokeMutation = useMutation({
    mutationFn: revokeEmployeeLatePermission,
    onSuccess: invalidateAll,
  });

  const policyMutation = useMutation({
    mutationFn: updateAdminAttendancePolicy,
    onSuccess: invalidateAll,
  });

  return {
    approveMutation,
    rejectMutation,
    revokeMutation,
    policyMutation,
  };
}
