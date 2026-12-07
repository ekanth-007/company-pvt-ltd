import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  DEFAULT_SUPPORT_PAGE_SIZE,
  assignSupportTicket,
  deleteSupportTicket,
  getSupportTicketDetail,
  listSupportTickets,
  postSupportTicketMessage,
  updateSupportTicketMeta,
} from '@/features/support/services/supportService';
import { queryKeys } from '@/lib/constants/queryKeys';

export const SUPPORT_QUERY_KEYS = Object.freeze(queryKeys.feature('admin-support'));

function shouldRetrySupportQuery(failureCount, error) {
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

export function useSupportTickets(params = {}, options = {}) {
  const normalized = {
    search: params.search || '',
    status: params.status || 'ALL',
    priority: params.priority || 'ALL',
    page: params.page || 1,
    pageSize: params.pageSize || DEFAULT_SUPPORT_PAGE_SIZE,
  };

  return useQuery({
    queryKey: SUPPORT_QUERY_KEYS.list(normalized),
    queryFn: () => listSupportTickets(normalized),
    retry: shouldRetrySupportQuery,
    ...options,
  });
}

export function useSupportTicketDetail(id, options = {}) {
  return useQuery({
    queryKey: SUPPORT_QUERY_KEYS.detail(id),
    queryFn: () => getSupportTicketDetail(id),
    enabled: Boolean(id) && (options.enabled ?? true),
    retry: shouldRetrySupportQuery,
    ...options,
  });
}

export function usePostSupportMessageMutation(options = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...restOptions } = options;

  return useMutation({
    mutationFn: postSupportTicketMessage,
    onSuccess: async (data, variables, context) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: SUPPORT_QUERY_KEYS.lists() }),
        variables?.id
          ? queryClient.invalidateQueries({ queryKey: SUPPORT_QUERY_KEYS.detail(variables.id) })
          : Promise.resolve(),
      ]);
      onSuccess?.(data, variables, context);
    },
    ...restOptions,
  });
}

export function useUpdateSupportTicketMetaMutation(options = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...restOptions } = options;

  return useMutation({
    mutationFn: updateSupportTicketMeta,
    onSuccess: async (data, variables, context) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: SUPPORT_QUERY_KEYS.lists() }),
        variables?.id
          ? queryClient.invalidateQueries({ queryKey: SUPPORT_QUERY_KEYS.detail(variables.id) })
          : Promise.resolve(),
      ]);
      onSuccess?.(data, variables, context);
    },
    ...restOptions,
  });
}

export function useAssignSupportTicketMutation(options = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...restOptions } = options;

  return useMutation({
    mutationFn: assignSupportTicket,
    onSuccess: async (data, variables, context) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: SUPPORT_QUERY_KEYS.lists() }),
        variables?.id
          ? queryClient.invalidateQueries({ queryKey: SUPPORT_QUERY_KEYS.detail(variables.id) })
          : Promise.resolve(),
      ]);
      onSuccess?.(data, variables, context);
    },
    ...restOptions,
  });
}

export function useDeleteSupportTicketMutation(options = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...restOptions } = options;

  return useMutation({
    mutationFn: (id) => deleteSupportTicket(id),
    onSuccess: async (data, variables, context) => {
      await queryClient.invalidateQueries({ queryKey: SUPPORT_QUERY_KEYS.all });
      onSuccess?.(data, variables, context);
    },
    ...restOptions,
  });
}
