import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  DEFAULT_REPORT_DATE_RANGE,
  DEFAULT_REPORT_DOMAIN,
  exportAdminReport,
  fetchAdminReport,
  normalizeReportDateRange,
  normalizeReportDomain,
} from '@/features/reports/services/reportsService';
import { queryKeys } from '@/lib/constants/queryKeys';

export const ADMIN_REPORTS_QUERY_KEYS = Object.freeze({
  reports: queryKeys.feature('admin-reports'),
});

function createReportRetryHandler(queryClient) {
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
 * Fetch server-sourced report dataset for a domain and date range.
 */
export function useAdminReport(params = {}, options = {}) {
  const queryClient = useQueryClient();
  const normalized = {
    domain: normalizeReportDomain(params.domain || DEFAULT_REPORT_DOMAIN),
    dateRange: normalizeReportDateRange(params.dateRange || DEFAULT_REPORT_DATE_RANGE),
    startDate: params.startDate || '',
    endDate: params.endDate || '',
  };

  return useQuery({
    queryKey: ADMIN_REPORTS_QUERY_KEYS.reports.list(normalized),
    queryFn: () => fetchAdminReport(normalized),
    retry: createReportRetryHandler(queryClient),
    ...options,
  });
}

/**
 * Execute backend-authorized report export.
 */
export function useExportAdminReportMutation(options = {}) {
  return useMutation({
    mutationFn: exportAdminReport,
    ...options,
  });
}
