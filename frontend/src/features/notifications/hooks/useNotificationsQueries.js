import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  DEFAULT_ADMIN_NOTIFICATIONS_PAGE_SIZE,
  getAdminUnreadNotificationsCount,
  listAdminNotifications,
  markAdminNotificationRead,
  markAllAdminNotificationsRead,
} from '@/features/notifications/services/notificationsService';
import { queryKeys } from '@/lib/constants/queryKeys';

export const ADMIN_NOTIFICATIONS_QUERY_KEYS = Object.freeze({
  notifications: queryKeys.feature('admin-notifications'),
  unreadCount: () => ['admin-notifications', 'unread-count'],
});

function createNotificationsRetryHandler(queryClient) {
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

/**
 * Query Admin Portal notifications list with filter, category, and pagination.
 */
export function useAdminNotifications(params = {}, options = {}) {
  const queryClient = useQueryClient();
  const normalized = {
    filter: params.filter || 'ALL',
    category: params.category || 'ALL',
    page: params.page || 1,
    pageSize: params.pageSize || DEFAULT_ADMIN_NOTIFICATIONS_PAGE_SIZE,
  };

  return useQuery({
    queryKey: ADMIN_NOTIFICATIONS_QUERY_KEYS.notifications.list(normalized),
    queryFn: () => listAdminNotifications(normalized),
    retry: createNotificationsRetryHandler(queryClient),
    ...options,
  });
}

/**
 * Query Admin Portal unread notifications count.
 */
export function useAdminUnreadNotificationsCount(options = {}) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: ADMIN_NOTIFICATIONS_QUERY_KEYS.unreadCount(),
    queryFn: () => getAdminUnreadNotificationsCount(),
    retry: createNotificationsRetryHandler(queryClient),
    ...options,
  });
}

/**
 * Mark a single Admin notification read and invalidate notifications cache.
 */
export function useMarkAdminNotificationReadMutation(options = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...restOptions } = options;

  return useMutation({
    mutationFn: markAdminNotificationRead,
    onSuccess: async (data, variables, context) => {
      await queryClient.invalidateQueries({
        queryKey: ADMIN_NOTIFICATIONS_QUERY_KEYS.notifications.all,
      });
      if (onSuccess) await onSuccess(data, variables, context);
    },
    ...restOptions,
  });
}

/**
 * Mark all Admin notifications read and invalidate notifications cache.
 */
export function useMarkAllAdminNotificationsReadMutation(options = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...restOptions } = options;

  return useMutation({
    mutationFn: markAllAdminNotificationsRead,
    onSuccess: async (data, variables, context) => {
      await queryClient.invalidateQueries({
        queryKey: ADMIN_NOTIFICATIONS_QUERY_KEYS.notifications.all,
      });
      if (onSuccess) await onSuccess(data, variables, context);
    },
    ...restOptions,
  });
}
