import * as React from 'react';
import { QueryClient, QueryClientContext, keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  DEFAULT_ADMIN_DASHBOARD_DATE_RANGE,
  fetchAdminDashboardMetrics,
  normalizeDateRange,
} from '@/features/dashboard/services/adminDashboardService';
import { queryKeys } from '@/lib/constants/queryKeys';

export const adminDashboardQueryKeys = queryKeys.feature('admin-dashboard');

/**
 * TanStack Query hook for Admin Dashboard metrics scoped by date range.
 * Falls back to an isolated QueryClient when rendered outside QueryClientProvider
 * (e.g., standalone structural shell tests).
 *
 * @param {{ dateRange?: '7d'|'30d'|'90d'|'ytd', enabled?: boolean }} [options]
 */
export function useAdminDashboard({
  dateRange = DEFAULT_ADMIN_DASHBOARD_DATE_RANGE,
  enabled = true,
} = {}) {
  const normalizedRange = normalizeDateRange(dateRange);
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
      queryKey: adminDashboardQueryKeys.list({ dateRange: normalizedRange }),
      queryFn: () => fetchAdminDashboardMetrics({ dateRange: normalizedRange }),
      enabled,
      placeholderData: keepPreviousData,
      retry: (failureCount, error) => {
        if (error?.isConfigurationError || error?.isUnauthorized || error?.isForbidden) {
          return false;
        }
        const configuredRetry = activeQueryClient.getDefaultOptions()?.queries?.retry;
        if (configuredRetry === false) {
          return false;
        }
        const maxRetries = typeof configuredRetry === 'number' ? configuredRetry : 1;
        return failureCount < maxRetries;
      },
    },
    activeQueryClient
  );
}
