import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createClientSupportTicket,
  DEFAULT_CLIENT_COMMERCIAL_PAGE_SIZE,
  getClientSupportTicket,
  listClientApprovals,
  listClientContracts,
  listClientInvoices,
  listClientQuotations,
  listClientSupportTickets,
  replyToClientSupportTicket,
  submitClientApprovalDecision,
  submitClientInvoicePayment,
} from '@/features/clientPortal/services/clientCommercialService';
import { queryKeys } from '@/lib/constants/queryKeys';

export const CLIENT_COMMERCIAL_QUERY_KEYS = Object.freeze({
  quotations: queryKeys.feature('client-quotations'),
  contracts: queryKeys.feature('client-contracts'),
  invoices: queryKeys.feature('client-invoices'),
  approvals: queryKeys.feature('client-approvals'),
  support: queryKeys.feature('client-support'),
});

function shouldRetryClientCommercialQuery(failureCount, error) {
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

export function useClientQuotations(params = {}, options = {}) {
  const normalized = {
    search: params.search || '',
    status: params.status || 'ALL',
    page: params.page || 1,
    pageSize: params.pageSize || DEFAULT_CLIENT_COMMERCIAL_PAGE_SIZE,
  };
  return useQuery({
    queryKey: CLIENT_COMMERCIAL_QUERY_KEYS.quotations.list(normalized),
    queryFn: () => listClientQuotations(normalized),
    retry: shouldRetryClientCommercialQuery,
    ...options,
  });
}

export function useClientContracts(params = {}, options = {}) {
  const normalized = {
    search: params.search || '',
    status: params.status || 'ALL',
    page: params.page || 1,
    pageSize: params.pageSize || DEFAULT_CLIENT_COMMERCIAL_PAGE_SIZE,
  };
  return useQuery({
    queryKey: CLIENT_COMMERCIAL_QUERY_KEYS.contracts.list(normalized),
    queryFn: () => listClientContracts(normalized),
    retry: shouldRetryClientCommercialQuery,
    ...options,
  });
}

export function useClientInvoices(params = {}, options = {}) {
  const normalized = {
    search: params.search || '',
    paymentStatus: params.paymentStatus || 'ALL',
    page: params.page || 1,
    pageSize: params.pageSize || DEFAULT_CLIENT_COMMERCIAL_PAGE_SIZE,
  };
  return useQuery({
    queryKey: CLIENT_COMMERCIAL_QUERY_KEYS.invoices.list(normalized),
    queryFn: () => listClientInvoices(normalized),
    retry: shouldRetryClientCommercialQuery,
    ...options,
  });
}

export function useClientApprovals(params = {}, options = {}) {
  const normalized = {
    search: params.search || '',
    status: params.status || 'ALL',
    page: params.page || 1,
    pageSize: params.pageSize || DEFAULT_CLIENT_COMMERCIAL_PAGE_SIZE,
  };
  return useQuery({
    queryKey: CLIENT_COMMERCIAL_QUERY_KEYS.approvals.list(normalized),
    queryFn: () => listClientApprovals(normalized),
    retry: shouldRetryClientCommercialQuery,
    ...options,
  });
}

/**
 * Server-confirmed approval & change-request feedback mutation.
 * Never performs optimistic fake approval; invalidates server state upon confirmation.
 */
export function useSubmitClientApprovalMutation(options = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...restOptions } = options;

  return useMutation({
    mutationFn: submitClientApprovalDecision,
    onSuccess: async (data, variables, context) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: CLIENT_COMMERCIAL_QUERY_KEYS.approvals.lists() }),
        queryClient.invalidateQueries({
          queryKey: CLIENT_COMMERCIAL_QUERY_KEYS.approvals.details(),
        }),
        queryClient.invalidateQueries({
          queryKey: CLIENT_COMMERCIAL_QUERY_KEYS.quotations.lists(),
        }),
      ]);
      onSuccess?.(data, variables, context);
    },
    ...restOptions,
  });
}

export function useSubmitClientInvoicePaymentMutation(options = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...restOptions } = options;

  return useMutation({
    mutationFn: submitClientInvoicePayment,
    onSuccess: async (data, variables, context) => {
      await queryClient.invalidateQueries({ queryKey: CLIENT_COMMERCIAL_QUERY_KEYS.invoices.all });
      onSuccess?.(data, variables, context);
    },
    ...restOptions,
  });
}

export function useClientSupportTickets(params = {}, options = {}) {
  const normalized = {
    search: params.search || '',
    status: params.status || 'ALL',
    priority: params.priority || 'ALL',
    page: params.page || 1,
    pageSize: params.pageSize || DEFAULT_CLIENT_COMMERCIAL_PAGE_SIZE,
  };
  return useQuery({
    queryKey: CLIENT_COMMERCIAL_QUERY_KEYS.support.list(normalized),
    queryFn: () => listClientSupportTickets(normalized),
    retry: shouldRetryClientCommercialQuery,
    ...options,
  });
}

export function useClientSupportTicketDetail(id, options = {}) {
  return useQuery({
    queryKey: CLIENT_COMMERCIAL_QUERY_KEYS.support.detail(id),
    queryFn: () => getClientSupportTicket(id),
    enabled: Boolean(id) && (options.enabled ?? true),
    retry: shouldRetryClientCommercialQuery,
    ...options,
  });
}

export function useCreateClientSupportTicketMutation(options = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...restOptions } = options;

  return useMutation({
    mutationFn: createClientSupportTicket,
    onSuccess: async (data, variables, context) => {
      await queryClient.invalidateQueries({
        queryKey: CLIENT_COMMERCIAL_QUERY_KEYS.support.lists(),
      });
      onSuccess?.(data, variables, context);
    },
    ...restOptions,
  });
}

export function useReplyClientSupportTicketMutation(options = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...restOptions } = options;

  return useMutation({
    mutationFn: replyToClientSupportTicket,
    onSuccess: async (data, variables, context) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: CLIENT_COMMERCIAL_QUERY_KEYS.support.lists() }),
        variables?.id
          ? queryClient.invalidateQueries({
              queryKey: CLIENT_COMMERCIAL_QUERY_KEYS.support.detail(variables.id),
            })
          : Promise.resolve(),
      ]);
      onSuccess?.(data, variables, context);
    },
    ...restOptions,
  });
}
