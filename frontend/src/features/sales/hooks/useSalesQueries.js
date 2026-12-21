import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/constants/queryKeys';
import {
  approveQuotation,
  createQuotation,
  DEFAULT_SALES_PAGE_SIZE,
  deleteQuotation,
  getQuotationById,
  getQuotationVersionHistory,
  listQuotations,
  rejectQuotation,
  sendQuotation,
  submitQuotationForApproval,
  updateQuotation,
} from '@/features/sales/services/salesService';

const baseSalesKeys = queryKeys.feature('sales-quotations');

export const salesQueryKeys = {
  ...baseSalesKeys,
  versions: (id) => [...baseSalesKeys.detail(id), 'versions'],
};

/**
 * Fetch paginated/filtered quotations list.
 */
export function useQuotationsList(filters = {}, options = {}) {
  const normalizedFilters = {
    search: filters.search || '',
    status: filters.status || 'ALL',
    page: filters.page || 1,
    pageSize: filters.pageSize || DEFAULT_SALES_PAGE_SIZE,
    sortBy: filters.sortBy || 'updatedAt',
    sortDir: filters.sortDir || 'desc',
  };

  return useQuery({
    queryKey: salesQueryKeys.list(normalizedFilters),
    queryFn: () => listQuotations(normalizedFilters),
    ...options,
  });
}

/**
 * Fetch a single quotation detail record by ID.
 */
export function useQuotationDetail(id, options = {}) {
  return useQuery({
    queryKey: salesQueryKeys.detail(id),
    queryFn: () => getQuotationById(id),
    enabled: Boolean(id) && (options.enabled ?? true),
    ...options,
  });
}

/**
 * Fetch version and status history for a quotation when supported by capabilities.hasVersionHistory.
 */
export function useQuotationVersionHistory(id, options = {}) {
  return useQuery({
    queryKey: salesQueryKeys.versions(id),
    queryFn: () => getQuotationVersionHistory(id),
    enabled: Boolean(id) && (options.enabled ?? true),
    ...options,
  });
}

function invalidateQuotationCaches(queryClient, id) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: salesQueryKeys.lists() }),
    id ? queryClient.invalidateQueries({ queryKey: salesQueryKeys.detail(id) }) : Promise.resolve(),
    id
      ? queryClient.invalidateQueries({ queryKey: salesQueryKeys.versions(id) })
      : Promise.resolve(),
  ]);
}

/**
 * Create a new quotation and invalidate quotation list caches.
 */
export function useCreateQuotationMutation(options = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...restOptions } = options;

  return useMutation({
    mutationFn: createQuotation,
    onSuccess: async (data, variables, context) => {
      await queryClient.invalidateQueries({ queryKey: salesQueryKeys.all });
      if (onSuccess) {
        await onSuccess(data, variables, context);
      }
    },
    ...restOptions,
  });
}

/**
 * Update an existing quotation and invalidate list, detail, and version history caches.
 */
export function useUpdateQuotationMutation(options = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...restOptions } = options;

  return useMutation({
    mutationFn: updateQuotation,
    onSuccess: async (data, variables, context) => {
      await invalidateQuotationCaches(queryClient, variables?.id || data?.item?.id);
      if (onSuccess) {
        await onSuccess(data, variables, context);
      }
    },
    ...restOptions,
  });
}

/**
 * Submit a quotation for approval and invalidate list, detail, and version history caches.
 */
export function useSubmitQuotationForApprovalMutation(options = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...restOptions } = options;

  return useMutation({
    mutationFn: submitQuotationForApproval,
    onSuccess: async (data, variables, context) => {
      await invalidateQuotationCaches(queryClient, variables?.id || data?.item?.id);
      if (onSuccess) {
        await onSuccess(data, variables, context);
      }
    },
    ...restOptions,
  });
}

/**
 * Approve a quotation and invalidate list, detail, and version history caches.
 */
export function useApproveQuotationMutation(options = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...restOptions } = options;

  return useMutation({
    mutationFn: approveQuotation,
    onSuccess: async (data, variables, context) => {
      await invalidateQuotationCaches(queryClient, variables?.id || data?.item?.id);
      if (onSuccess) {
        await onSuccess(data, variables, context);
      }
    },
    ...restOptions,
  });
}

/**
 * Reject a pending or sent quotation and invalidate list, detail, and version history caches.
 */
export function useRejectQuotationMutation(options = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...restOptions } = options;

  return useMutation({
    mutationFn: rejectQuotation,
    onSuccess: async (data, variables, context) => {
      await invalidateQuotationCaches(queryClient, variables?.id || data?.item?.id);
      if (onSuccess) {
        await onSuccess(data, variables, context);
      }
    },
    ...restOptions,
  });
}

/**
 * Send/share an approved quotation and invalidate list, detail, and version history caches.
 */
export function useSendQuotationMutation(options = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...restOptions } = options;

  return useMutation({
    mutationFn: sendQuotation,
    onSuccess: async (data, variables, context) => {
      await invalidateQuotationCaches(queryClient, variables?.id || data?.item?.id);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['client-quotations'] }),
        queryClient.invalidateQueries({ queryKey: ['client-notifications'] }),
      ]);
      if (onSuccess) {
        await onSuccess(data, variables, context);
      }
    },
    ...restOptions,
  });
}

export function useDeleteQuotationMutation(options = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...restOptions } = options;

  return useMutation({
    mutationFn: (id) => deleteQuotation(id),
    onSuccess: async (data, variables, context) => {
      await queryClient.invalidateQueries({ queryKey: salesQueryKeys.all });
      if (onSuccess) {
        await onSuccess(data, variables, context);
      }
    },
    ...restOptions,
  });
}
