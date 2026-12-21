import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  getTeamMember,
  listAssignableTeamUsers,
  listTeamMembers,
  upsertTeamMember,
} from '@/features/team/services/teamService';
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

/**
 * Fetch active internal staff users eligible for Team Directory profile management.
 */
export function useAssignableTeamUsers(options = {}) {
  return useQuery({
    queryKey: [...TEAM_QUERY_KEYS.all, 'assignees'],
    queryFn: () => listAssignableTeamUsers(),
    retry: shouldRetryTeamQuery,
    ...options,
  });
}

/**
 * Create or update an employee team directory profile.
 */
export function useUpsertTeamMemberMutation(options = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...restOptions } = options;
  return useMutation({
    mutationFn: (payload) => upsertTeamMember(payload),
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: TEAM_QUERY_KEYS.all });
      onSuccess?.(data, variables, context);
    },
    ...restOptions,
  });
}
