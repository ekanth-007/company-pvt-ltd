import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/constants/queryKeys';
import { CRM_QUERY_KEYS } from '@/features/crm/hooks/useCrmQueries';
import {
  createOpportunity,
  deleteOpportunity,
  getOpportunityById,
  listOpportunities,
  updateOpportunityStage,
} from '@/features/crm/services/opportunityService';

export const opportunityQueryKeys = queryKeys.feature('crm-opportunities');

/**
 * Fetch paginated/filtered opportunities list for Kanban or List view.
 */
export function useOpportunitiesList(filters = {}, options = {}) {
  const normalizedFilters = {
    search: filters.search || '',
    stage: filters.stage || 'ALL',
    page: filters.page || 1,
    pageSize: filters.pageSize || 10,
  };

  return useQuery({
    queryKey: opportunityQueryKeys.list(normalizedFilters),
    queryFn: () => listOpportunities(normalizedFilters),
    ...options,
  });
}

/**
 * Fetch a single opportunity detail record by ID.
 */
export function useOpportunityDetail(id, options = {}) {
  return useQuery({
    queryKey: opportunityQueryKeys.detail(id),
    queryFn: () => getOpportunityById(id),
    enabled: Boolean(id) && (options.enabled ?? true),
    ...options,
  });
}

/**
 * Create a new opportunity and invalidate opportunity list/detail caches.
 */
export function useCreateOpportunityMutation(options = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...restOptions } = options;

  return useMutation({
    mutationFn: createOpportunity,
    onSuccess: async (data, variables, context) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: opportunityQueryKeys.all }),
        queryClient.invalidateQueries({ queryKey: CRM_QUERY_KEYS.overview.all }),
        queryClient.invalidateQueries({ queryKey: CRM_QUERY_KEYS.organizations.all }),
      ]);
      if (onSuccess) {
        await onSuccess(data, variables, context);
      }
    },
    ...restOptions,
  });
}

/**
 * Transition an opportunity to a new stage and invalidate list + detail caches.
 */
export function useUpdateOpportunityStageMutation(options = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...restOptions } = options;

  return useMutation({
    mutationFn: updateOpportunityStage,
    onSuccess: async (data, variables, context) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: opportunityQueryKeys.lists() }),
        queryClient.invalidateQueries({ queryKey: CRM_QUERY_KEYS.overview.all }),
        queryClient.invalidateQueries({ queryKey: CRM_QUERY_KEYS.organizations.all }),
        variables?.id
          ? queryClient.invalidateQueries({ queryKey: opportunityQueryKeys.detail(variables.id) })
          : Promise.resolve(),
      ]);
      if (onSuccess) {
        await onSuccess(data, variables, context);
      }
    },
    ...restOptions,
  });
}

export function useDeleteOpportunityMutation(options = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...restOptions } = options;

  return useMutation({
    mutationFn: (id) => deleteOpportunity(id),
    onSuccess: async (data, variables, context) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: opportunityQueryKeys.all }),
        queryClient.invalidateQueries({ queryKey: CRM_QUERY_KEYS.overview.all }),
        queryClient.invalidateQueries({ queryKey: CRM_QUERY_KEYS.organizations.all }),
      ]);
      if (onSuccess) {
        await onSuccess(data, variables, context);
      }
    },
    ...restOptions,
  });
}
