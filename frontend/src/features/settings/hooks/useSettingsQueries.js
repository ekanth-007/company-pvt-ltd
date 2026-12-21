import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  DEFAULT_USERS_PAGE_SIZE,
  createUser,
  deleteUser,
  fetchAdminProfile,
  fetchCmsSettings,
  fetchNotificationSettings,
  fetchOrganizationSettings,
  fetchRolesMatrix,
  listUsers,
  toggleUserStatus,
  updateAdminProfile,
  updateCmsSettings,
  updateNotificationSettings,
  updateOrganizationSettings,
  updateUser,
} from '@/features/settings/services/settingsService';
import { queryKeys } from '@/lib/constants/queryKeys';

export const SETTINGS_QUERY_KEYS = Object.freeze({
  users: queryKeys.feature('admin-settings-users'),
  roles: queryKeys.feature('admin-settings-roles'),
  organization: queryKeys.feature('admin-settings-organization'),
  notifications: queryKeys.feature('admin-settings-notifications'),
  cms: queryKeys.feature('admin-settings-cms'),
  profile: queryKeys.feature('admin-settings-profile'),
});

function createSettingsRetryHandler(queryClient) {
  return (failureCount, error) => {
    if (
      error?.isConfigurationError ||
      error?.isUnauthorized ||
      error?.isForbidden ||
      error?.status === 404
    ) {
      return false;
    }
    const configuredRetry = queryClient.getDefaultOptions()?.queries?.retry;
    if (configuredRetry === false) {
      return false;
    }
    const maxRetries = typeof configuredRetry === 'number' ? configuredRetry : 1;
    return failureCount < maxRetries;
  };
}

export function useUsersList(params = {}, options = {}) {
  const queryClient = useQueryClient();
  const normalized = {
    search: params.search || '',
    role: params.role || 'ALL',
    status: params.status || 'ALL',
    page: params.page || 1,
    pageSize: params.pageSize || DEFAULT_USERS_PAGE_SIZE,
  };

  return useQuery({
    queryKey: SETTINGS_QUERY_KEYS.users.list(normalized),
    queryFn: () => listUsers(normalized),
    retry: createSettingsRetryHandler(queryClient),
    ...options,
  });
}

export function useCreateUserMutation(options = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...restOptions } = options;
  return useMutation({
    mutationFn: createUser,
    ...restOptions,
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: SETTINGS_QUERY_KEYS.users.all });
      queryClient.invalidateQueries({ queryKey: SETTINGS_QUERY_KEYS.roles.all });
      onSuccess?.(data, variables, context);
    },
  });
}

export function useUpdateUserMutation(options = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...restOptions } = options;
  return useMutation({
    mutationFn: ({ userId, payload }) => updateUser(userId, payload),
    ...restOptions,
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: SETTINGS_QUERY_KEYS.users.all });
      queryClient.invalidateQueries({ queryKey: SETTINGS_QUERY_KEYS.roles.all });
      onSuccess?.(data, variables, context);
    },
  });
}

export function useToggleUserStatusMutation(options = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...restOptions } = options;
  return useMutation({
    mutationFn: ({ userId, status }) => toggleUserStatus(userId, status),
    ...restOptions,
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: SETTINGS_QUERY_KEYS.users.all });
      onSuccess?.(data, variables, context);
    },
  });
}

export function useRolesMatrix(options = {}) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: SETTINGS_QUERY_KEYS.roles.list(),
    queryFn: fetchRolesMatrix,
    retry: createSettingsRetryHandler(queryClient),
    ...options,
  });
}

export function useOrganizationSettings(options = {}) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: SETTINGS_QUERY_KEYS.organization.detail('current'),
    queryFn: fetchOrganizationSettings,
    retry: createSettingsRetryHandler(queryClient),
    ...options,
  });
}

export function useUpdateOrganizationSettingsMutation(options = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...restOptions } = options;
  return useMutation({
    mutationFn: updateOrganizationSettings,
    ...restOptions,
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: SETTINGS_QUERY_KEYS.organization.all });
      queryClient.invalidateQueries({ queryKey: ['client-invoices'] });
      onSuccess?.(data, variables, context);
    },
  });
}

export function useNotificationSettings(options = {}) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: SETTINGS_QUERY_KEYS.notifications.detail('current'),
    queryFn: fetchNotificationSettings,
    retry: createSettingsRetryHandler(queryClient),
    ...options,
  });
}

export function useUpdateNotificationSettingsMutation(options = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...restOptions } = options;
  return useMutation({
    mutationFn: updateNotificationSettings,
    ...restOptions,
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: SETTINGS_QUERY_KEYS.notifications.all });
      onSuccess?.(data, variables, context);
    },
  });
}

export function useCmsSettings(options = {}) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: SETTINGS_QUERY_KEYS.cms.detail('current'),
    queryFn: fetchCmsSettings,
    retry: createSettingsRetryHandler(queryClient),
    ...options,
  });
}

export function useUpdateCmsSettingsMutation(options = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...restOptions } = options;
  return useMutation({
    mutationFn: updateCmsSettings,
    ...restOptions,
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: SETTINGS_QUERY_KEYS.cms.all });
      queryClient.invalidateQueries({ queryKey: ['public-website-plans'] });
      onSuccess?.(data, variables, context);
    },
  });
}

export function useAdminProfile(options = {}) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: SETTINGS_QUERY_KEYS.profile.detail('me'),
    queryFn: fetchAdminProfile,
    retry: createSettingsRetryHandler(queryClient),
    ...options,
  });
}

export function useUpdateAdminProfileMutation(options = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...restOptions } = options;
  return useMutation({
    mutationFn: updateAdminProfile,
    ...restOptions,
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: SETTINGS_QUERY_KEYS.profile.all });
      onSuccess?.(data, variables, context);
    },
  });
}

export function useDeleteUserMutation(options = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...restOptions } = options;
  return useMutation({
    mutationFn: (userId) => deleteUser(userId),
    ...restOptions,
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: SETTINGS_QUERY_KEYS.users.all });
      queryClient.invalidateQueries({ queryKey: SETTINGS_QUERY_KEYS.roles.all });
      onSuccess?.(data, variables, context);
    },
  });
}
