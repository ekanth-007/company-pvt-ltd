import * as React from 'react';
import {
  QueryClient,
  QueryClientContext,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import {
  DEFAULT_CLIENT_PAGE_SIZE,
  getClientDashboard,
  getClientProfile,
  getClientProject,
  getClientUnreadNotificationsCount,
  listClientDocuments,
  listClientNotifications,
  listClientProjects,
  markAllClientNotificationsRead,
  markClientNotificationRead,
  updateClientProfile,
} from '@/features/clientPortal/services/clientPortalService';
import { queryKeys } from '@/lib/constants/queryKeys';

export const CLIENT_PORTAL_QUERY_KEYS = Object.freeze({
  dashboard: queryKeys.feature('client-dashboard'),
  projects: queryKeys.feature('client-projects'),
  documents: queryKeys.feature('client-documents'),
  notifications: {
    ...queryKeys.feature('client-notifications'),
    unreadCount: () => ['client-notifications', 'unread-count'],
  },
  profile: queryKeys.feature('client-profile'),
});

function shouldRetryClientQuery(failureCount, error) {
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
 * Client Dashboard query hook with safe QueryClient fallback for standalone renders.
 */
export function useClientDashboard({ organizationId = '', projectId = '', enabled = true } = {}) {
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
  const scopeParams = {
    organizationId: organizationId || '',
    projectId: projectId || '',
  };

  return useQuery(
    {
      queryKey: [...CLIENT_PORTAL_QUERY_KEYS.dashboard.all, scopeParams],
      queryFn: () => getClientDashboard(scopeParams),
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

export function useClientProjects(params = {}, options = {}) {
  const normalized = {
    organizationId: params.organizationId || 'ALL',
    search: params.search || '',
    status: params.status || 'ALL',
    page: params.page || 1,
    pageSize: params.pageSize || DEFAULT_CLIENT_PAGE_SIZE,
  };
  return useQuery({
    queryKey: CLIENT_PORTAL_QUERY_KEYS.projects.list(normalized),
    queryFn: () => listClientProjects(normalized),
    retry: shouldRetryClientQuery,
    ...options,
  });
}

export function useClientProjectDetail(id, options = {}) {
  return useQuery({
    queryKey: CLIENT_PORTAL_QUERY_KEYS.projects.detail(id),
    queryFn: () => getClientProject(id),
    enabled: Boolean(id) && (options.enabled ?? true),
    retry: shouldRetryClientQuery,
    ...options,
  });
}

export function useClientDocuments(params = {}, options = {}) {
  const normalized = {
    organizationId: params.organizationId || 'ALL',
    projectId: params.projectId || 'ALL',
    category: params.category || 'ALL',
    search: params.search || '',
    page: params.page || 1,
    pageSize: params.pageSize || DEFAULT_CLIENT_PAGE_SIZE,
  };
  return useQuery({
    queryKey: CLIENT_PORTAL_QUERY_KEYS.documents.list(normalized),
    queryFn: () => listClientDocuments(normalized),
    retry: shouldRetryClientQuery,
    ...options,
  });
}

export function useClientNotifications(params = {}, options = {}) {
  const normalized = {
    filter: params.filter || 'ALL',
    page: params.page || 1,
    pageSize: params.pageSize || 10,
  };
  return useQuery({
    queryKey: CLIENT_PORTAL_QUERY_KEYS.notifications.list(normalized),
    queryFn: () => listClientNotifications(normalized),
    retry: shouldRetryClientQuery,
    ...options,
  });
}

export function useClientUnreadNotificationsCount(options = {}) {
  return useQuery({
    queryKey: CLIENT_PORTAL_QUERY_KEYS.notifications.unreadCount(),
    queryFn: () => getClientUnreadNotificationsCount(),
    retry: shouldRetryClientQuery,
    ...options,
  });
}

export function useMarkClientNotificationReadMutation(options = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...restOptions } = options;

  return useMutation({
    mutationFn: markClientNotificationRead,
    onSuccess: async (data, variables, context) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: CLIENT_PORTAL_QUERY_KEYS.notifications.all }),
        queryClient.invalidateQueries({ queryKey: CLIENT_PORTAL_QUERY_KEYS.dashboard.all }),
      ]);
      if (onSuccess) await onSuccess(data, variables, context);
    },
    ...restOptions,
  });
}

export function useMarkAllClientNotificationsReadMutation(options = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...restOptions } = options;

  return useMutation({
    mutationFn: markAllClientNotificationsRead,
    onSuccess: async (data, variables, context) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: CLIENT_PORTAL_QUERY_KEYS.notifications.all }),
        queryClient.invalidateQueries({ queryKey: CLIENT_PORTAL_QUERY_KEYS.dashboard.all }),
      ]);
      if (onSuccess) await onSuccess(data, variables, context);
    },
    ...restOptions,
  });
}

export function useClientProfile(options = {}) {
  return useQuery({
    queryKey: CLIENT_PORTAL_QUERY_KEYS.profile.all,
    queryFn: () => getClientProfile(),
    retry: shouldRetryClientQuery,
    ...options,
  });
}

export function useUpdateClientProfileMutation(options = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...restOptions } = options;

  return useMutation({
    mutationFn: updateClientProfile,
    onSuccess: async (data, variables, context) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: CLIENT_PORTAL_QUERY_KEYS.profile.all }),
        queryClient.invalidateQueries({ queryKey: CLIENT_PORTAL_QUERY_KEYS.dashboard.all }),
      ]);
      if (onSuccess) await onSuccess(data, variables, context);
    },
    ...restOptions,
  });
}
