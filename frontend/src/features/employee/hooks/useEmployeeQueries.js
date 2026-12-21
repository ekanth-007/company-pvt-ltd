import * as React from 'react';
import {
  QueryClient,
  QueryClientContext,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import {
  addEmployeeTaskComment,
  DEFAULT_EMPLOYEE_PAGE_SIZE,
  getEmployeeAttendance,
  getEmployeeDashboard,
  getEmployeeLeaveRequests,
  getEmployeeProfile,
  getEmployeeProject,
  getEmployeeTask,
  getEmployeeUnreadNotificationsCount,
  listEmployeeDocuments,
  listEmployeeNotifications,
  listEmployeeProjects,
  listEmployeeTasks,
  markAllEmployeeNotificationsRead,
  markEmployeeNotificationRead,
  recordEmployeeAttendanceAction,
  startEmployeeTask,
  submitEmployeeLeaveRequest,
  submitEmployeeTask,
  updateEmployeeProfile,
  updateEmployeeTaskStatus,
  uploadEmployeeTaskAttachment,
} from '@/features/employee/services/employeeService';
import { queryKeys } from '@/lib/constants/queryKeys';

export const EMPLOYEE_QUERY_KEYS = Object.freeze({
  dashboard: queryKeys.feature('employee-dashboard'),
  projects: queryKeys.feature('employee-projects'),
  tasks: queryKeys.feature('employee-tasks'),
  documents: queryKeys.feature('employee-documents'),
  attendance: queryKeys.feature('employee-attendance'),
  leave: queryKeys.feature('employee-leave'),
  notifications: {
    ...queryKeys.feature('employee-notifications'),
    unreadCount: () => ['employee-notifications', 'unread-count'],
  },
  profile: queryKeys.feature('employee-profile'),
});

function shouldRetryEmployeeQuery(failureCount, error) {
  if (
    error?.isConfigurationError ||
    error?.isUnauthorized ||
    error?.isForbidden ||
    error?.status === 404
  ) {
    return false;
  }
  return failureCount < 1;
}

/**
 * Employee Dashboard query hook with safe QueryClient fallback for standalone renders.
 */
export function useEmployeeDashboard({ enabled = true } = {}) {
  const contextQueryClient = React.useContext(QueryClientContext);
  const [fallbackQueryClient] = React.useState(
    () =>
      contextQueryClient ||
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: false,
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  const activeQueryClient = contextQueryClient || fallbackQueryClient;

  return useQuery(
    {
      queryKey: EMPLOYEE_QUERY_KEYS.dashboard.all,
      queryFn: () => getEmployeeDashboard(),
      enabled,
      retry: (failureCount, error) => {
        if (error?.isConfigurationError || error?.isUnauthorized || error?.isForbidden) {
          return false;
        }
        const configuredRetry = activeQueryClient.getDefaultOptions()?.queries?.retry;
        if (configuredRetry === false) return false;
        const maxRetries = typeof configuredRetry === 'number' ? configuredRetry : 1;
        return failureCount < maxRetries;
      },
    },
    activeQueryClient
  );
}

export function useEmployeeProjects(params = {}, options = {}) {
  const normalized = {
    search: params.search || '',
    status: params.status || 'ALL',
    page: params.page || 1,
    pageSize: params.pageSize || DEFAULT_EMPLOYEE_PAGE_SIZE,
  };
  return useQuery({
    queryKey: EMPLOYEE_QUERY_KEYS.projects.list(normalized),
    queryFn: () => listEmployeeProjects(normalized),
    retry: shouldRetryEmployeeQuery,
    ...options,
  });
}

export function useEmployeeProjectDetail(id, options = {}) {
  return useQuery({
    queryKey: EMPLOYEE_QUERY_KEYS.projects.detail(id),
    queryFn: () => getEmployeeProject(id),
    enabled: Boolean(id) && (options.enabled ?? true),
    retry: shouldRetryEmployeeQuery,
    ...options,
  });
}

export function useEmployeeTasks(params = {}, options = {}) {
  const normalized = {
    search: params.search || '',
    status: params.status || 'ALL',
    priority: params.priority || 'ALL',
    overdueOnly: Boolean(params.overdueOnly),
    blockedOnly: Boolean(params.blockedOnly),
    page: params.page || 1,
    pageSize: params.pageSize || DEFAULT_EMPLOYEE_PAGE_SIZE,
  };
  return useQuery({
    queryKey: EMPLOYEE_QUERY_KEYS.tasks.list(normalized),
    queryFn: () => listEmployeeTasks(normalized),
    retry: shouldRetryEmployeeQuery,
    ...options,
  });
}

export function useEmployeeTaskDetail(id, options = {}) {
  return useQuery({
    queryKey: EMPLOYEE_QUERY_KEYS.tasks.detail(id),
    queryFn: () => getEmployeeTask(id),
    enabled: Boolean(id) && (options.enabled ?? true),
    retry: shouldRetryEmployeeQuery,
    ...options,
  });
}

export function useUpdateEmployeeTaskStatusMutation(options = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...restOptions } = options;

  return useMutation({
    mutationFn: updateEmployeeTaskStatus,
    onSuccess: async (data, variables, context) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: EMPLOYEE_QUERY_KEYS.tasks.lists() }),
        queryClient.invalidateQueries({ queryKey: EMPLOYEE_QUERY_KEYS.dashboard.all }),
        queryClient.invalidateQueries({ queryKey: EMPLOYEE_QUERY_KEYS.projects.details() }),
        variables?.id
          ? queryClient.invalidateQueries({
              queryKey: EMPLOYEE_QUERY_KEYS.tasks.detail(variables.id),
            })
          : Promise.resolve(),
      ]);
      if (onSuccess) await onSuccess(data, variables, context);
    },
    ...restOptions,
  });
}

export function useAddEmployeeTaskCommentMutation(options = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...restOptions } = options;

  return useMutation({
    mutationFn: addEmployeeTaskComment,
    onSuccess: async (data, variables, context) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: EMPLOYEE_QUERY_KEYS.tasks.lists() }),
        variables?.id
          ? queryClient.invalidateQueries({
              queryKey: EMPLOYEE_QUERY_KEYS.tasks.detail(variables.id),
            })
          : Promise.resolve(),
      ]);
      if (onSuccess) await onSuccess(data, variables, context);
    },
    ...restOptions,
  });
}

export function useStartEmployeeTaskMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: startEmployeeTask,
    onSuccess: async (_data, id) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: EMPLOYEE_QUERY_KEYS.dashboard.all }),
        queryClient.invalidateQueries({ queryKey: EMPLOYEE_QUERY_KEYS.tasks.lists() }),
        queryClient.invalidateQueries({ queryKey: EMPLOYEE_QUERY_KEYS.projects.details() }),
        id ? queryClient.invalidateQueries({ queryKey: EMPLOYEE_QUERY_KEYS.tasks.detail(id) }) : Promise.resolve(),
      ]);
    },
  });
}

export function useSubmitEmployeeTaskMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: submitEmployeeTask,
    onSuccess: async (_data, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: EMPLOYEE_QUERY_KEYS.dashboard.all }),
        queryClient.invalidateQueries({ queryKey: EMPLOYEE_QUERY_KEYS.tasks.lists() }),
        queryClient.invalidateQueries({ queryKey: EMPLOYEE_QUERY_KEYS.projects.details() }),
        variables?.id
          ? queryClient.invalidateQueries({ queryKey: EMPLOYEE_QUERY_KEYS.tasks.detail(variables.id) })
          : Promise.resolve(),
      ]);
    },
  });
}

export function useUploadEmployeeTaskAttachmentMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: uploadEmployeeTaskAttachment,
    onSuccess: async (_data, variables) => {
      if (variables?.id) {
        await Promise.all([
          queryClient.invalidateQueries({
            queryKey: EMPLOYEE_QUERY_KEYS.tasks.detail(variables.id),
          }),
          queryClient.invalidateQueries({ queryKey: EMPLOYEE_QUERY_KEYS.projects.details() }),
        ]);
      }
    },
  });
}

export function useEmployeeDocuments(params = {}, options = {}) {
  const normalized = {
    search: params.search || '',
    category: params.category || 'ALL',
    projectId: params.projectId || 'ALL',
    page: params.page || 1,
    pageSize: params.pageSize || DEFAULT_EMPLOYEE_PAGE_SIZE,
  };
  return useQuery({
    queryKey: EMPLOYEE_QUERY_KEYS.documents.list(normalized),
    queryFn: () => listEmployeeDocuments(normalized),
    retry: shouldRetryEmployeeQuery,
    ...options,
  });
}

export function useEmployeeAttendance(options = {}) {
  return useQuery({
    queryKey: EMPLOYEE_QUERY_KEYS.attendance.all,
    queryFn: () => getEmployeeAttendance(),
    retry: shouldRetryEmployeeQuery,
    ...options,
  });
}

export function useEmployeeAttendanceActionMutation(options = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...restOptions } = options;

  return useMutation({
    mutationFn: recordEmployeeAttendanceAction,
    onSuccess: async (data, variables, context) => {
      await queryClient.invalidateQueries({ queryKey: EMPLOYEE_QUERY_KEYS.attendance.all });
      if (onSuccess) await onSuccess(data, variables, context);
    },
    ...restOptions,
  });
}

export function useEmployeeLeaveRequests(options = {}) {
  return useQuery({
    queryKey: EMPLOYEE_QUERY_KEYS.leave.all,
    queryFn: () => getEmployeeLeaveRequests(),
    retry: shouldRetryEmployeeQuery,
    ...options,
  });
}

export function useSubmitLeaveRequestMutation(options = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...restOptions } = options;

  return useMutation({
    mutationFn: submitEmployeeLeaveRequest,
    onSuccess: async (data, variables, context) => {
      await queryClient.invalidateQueries({ queryKey: EMPLOYEE_QUERY_KEYS.leave.all });
      if (onSuccess) await onSuccess(data, variables, context);
    },
    ...restOptions,
  });
}

export function useEmployeeNotifications(params = {}, options = {}) {
  const normalized = {
    filter: params.filter || 'ALL',
    page: params.page || 1,
    pageSize: params.pageSize || 10,
  };
  return useQuery({
    queryKey: EMPLOYEE_QUERY_KEYS.notifications.list(normalized),
    queryFn: () => listEmployeeNotifications(normalized),
    retry: shouldRetryEmployeeQuery,
    ...options,
  });
}

export function useEmployeeUnreadNotificationsCount(options = {}) {
  return useQuery({
    queryKey: EMPLOYEE_QUERY_KEYS.notifications.unreadCount(),
    queryFn: () => getEmployeeUnreadNotificationsCount(),
    retry: shouldRetryEmployeeQuery,
    ...options,
  });
}

export function useMarkNotificationReadMutation(options = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...restOptions } = options;

  return useMutation({
    mutationFn: markEmployeeNotificationRead,
    onSuccess: async (data, variables, context) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: EMPLOYEE_QUERY_KEYS.notifications.all }),
        queryClient.invalidateQueries({ queryKey: EMPLOYEE_QUERY_KEYS.dashboard.all }),
      ]);
      if (onSuccess) await onSuccess(data, variables, context);
    },
    ...restOptions,
  });
}

export function useMarkAllNotificationsReadMutation(options = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...restOptions } = options;

  return useMutation({
    mutationFn: markAllEmployeeNotificationsRead,
    onSuccess: async (data, variables, context) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: EMPLOYEE_QUERY_KEYS.notifications.all }),
        queryClient.invalidateQueries({ queryKey: EMPLOYEE_QUERY_KEYS.dashboard.all }),
      ]);
      if (onSuccess) await onSuccess(data, variables, context);
    },
    ...restOptions,
  });
}

export function useEmployeeProfile(options = {}) {
  return useQuery({
    queryKey: EMPLOYEE_QUERY_KEYS.profile.all,
    queryFn: () => getEmployeeProfile(),
    retry: shouldRetryEmployeeQuery,
    ...options,
  });
}

export function useUpdateEmployeeProfileMutation(options = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...restOptions } = options;

  return useMutation({
    mutationFn: updateEmployeeProfile,
    onSuccess: async (data, variables, context) => {
      await queryClient.invalidateQueries({ queryKey: EMPLOYEE_QUERY_KEYS.profile.all });
      if (onSuccess) await onSuccess(data, variables, context);
    },
    ...restOptions,
  });
}
