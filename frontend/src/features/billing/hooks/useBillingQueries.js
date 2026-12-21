import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  DEFAULT_BILLING_PAGE_SIZE,
  createBillingInvoice,
  deleteBillingInvoice,
  getBillingInvoiceDetail,
  listBillingInvoices,
  listBillingPayments,
  recordInvoicePayment,
  verifyBillingPayment,
} from '@/features/billing/services/billingService';
import { queryKeys } from '@/lib/constants/queryKeys';

export const BILLING_QUERY_KEYS = Object.freeze({
  invoices: queryKeys.feature('admin-billing-invoices'),
  payments: queryKeys.feature('admin-billing-payments'),
});

function shouldRetryBillingQuery(failureCount, error) {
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

export function useBillingInvoices(params = {}, options = {}) {
  const normalized = {
    search: params.search || '',
    paymentStatus: params.paymentStatus || 'ALL',
    page: params.page || 1,
    pageSize: params.pageSize || DEFAULT_BILLING_PAGE_SIZE,
  };

  return useQuery({
    queryKey: BILLING_QUERY_KEYS.invoices.list(normalized),
    queryFn: () => listBillingInvoices(normalized),
    retry: shouldRetryBillingQuery,
    ...options,
  });
}

export function useBillingInvoiceDetail(id, options = {}) {
  return useQuery({
    queryKey: BILLING_QUERY_KEYS.invoices.detail(id),
    queryFn: () => getBillingInvoiceDetail(id),
    enabled: Boolean(id) && (options.enabled ?? true),
    retry: shouldRetryBillingQuery,
    ...options,
  });
}

export function useBillingPayments(params = {}, options = {}) {
  const normalized = {
    search: params.search || '',
    status: params.status || 'ALL',
    dateFrom: params.dateFrom || '',
    dateTo: params.dateTo || '',
    page: params.page || 1,
    pageSize: params.pageSize || DEFAULT_BILLING_PAGE_SIZE,
  };

  return useQuery({
    queryKey: BILLING_QUERY_KEYS.payments.list(normalized),
    queryFn: () => listBillingPayments(normalized),
    retry: shouldRetryBillingQuery,
    ...options,
  });
}

export function useCreateInvoiceMutation(options = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...restOptions } = options;

  return useMutation({
    mutationFn: createBillingInvoice,
    onSuccess: async (data, variables, context) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: BILLING_QUERY_KEYS.invoices.all }),
        queryClient.invalidateQueries({ queryKey: ['admin-finance'] }),
      ]);
      onSuccess?.(data, variables, context);
    },
    ...restOptions,
  });
}

export function useRecordInvoicePaymentMutation(options = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...restOptions } = options;

  return useMutation({
    mutationFn: recordInvoicePayment,
    onSuccess: async (data, variables, context) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: BILLING_QUERY_KEYS.invoices.all }),
        queryClient.invalidateQueries({ queryKey: BILLING_QUERY_KEYS.payments.all }),
        queryClient.invalidateQueries({ queryKey: ['admin-finance'] }),
      ]);
      onSuccess?.(data, variables, context);
    },
    ...restOptions,
  });
}

export function useVerifyPaymentMutation(options = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...restOptions } = options;

  return useMutation({
    mutationFn: verifyBillingPayment,
    onSuccess: async (data, variables, context) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: BILLING_QUERY_KEYS.invoices.all }),
        queryClient.invalidateQueries({ queryKey: BILLING_QUERY_KEYS.payments.all }),
        queryClient.invalidateQueries({ queryKey: ['admin-finance'] }),
      ]);
      onSuccess?.(data, variables, context);
    },
    ...restOptions,
  });
}

export function useDeleteInvoiceMutation(options = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...restOptions } = options;

  return useMutation({
    mutationFn: (id) => deleteBillingInvoice(id),
    onSuccess: async (data, variables, context) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: BILLING_QUERY_KEYS.invoices.all }),
        queryClient.invalidateQueries({ queryKey: ['admin-finance'] }),
      ]);
      onSuccess?.(data, variables, context);
    },
    ...restOptions,
  });
}
