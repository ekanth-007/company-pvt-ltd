import { useQuery } from '@tanstack/react-query';
import { getTeamMember, listTeamMembers } from '@/features/team/services/teamService';
import { queryKeys } from '@/lib/constants/queryKeys';

export const TEAM_QUERY_KEYS = queryKeys.feature('team');

function shouldRetryTeamQuery(failureCount, error) {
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
 * Fetch searchable/filterable Team Directory records.
 */
export function useTeamDirectory(params = {}, options = {}) {
  const normalizedParams = {
    search: params.search || '',
    department: params.department || 'ALL',
    status: params.status || 'ALL',
    page: params.page || 1,
    pageSize: params.pageSize || 6,
  };

  return useQuery({
    queryKey: TEAM_QUERY_KEYS.list(normalizedParams),
    queryFn: () => listTeamMembers(normalizedParams),
    retry: shouldRetryTeamQuery,
    ...options,
  });
}

/**
 * Fetch an individual team member detail record for the directory drawer.
 */
export function useTeamMemberDetail(id, options = {}) {
  return useQuery({
    queryKey: TEAM_QUERY_KEYS.detail(id),
    queryFn: () => getTeamMember(id),
    enabled: Boolean(id) && (options.enabled ?? true),
    retry: shouldRetryTeamQuery,
    ...options,
  });
}
