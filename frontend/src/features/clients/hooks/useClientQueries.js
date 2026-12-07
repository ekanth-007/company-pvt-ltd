import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  addClientContact,
  createClient,
  deleteClient,
  deleteContract,
  getClient,
  getClientRelationshipSummary,
  getContractMetadata,
  listClientContacts,
  listClientContracts,
  listClients,
  updateClient,
} from '@/features/clients/services/clientsService';
import { queryKeys } from '@/lib/constants/queryKeys';

export const CLIENTS_QUERY_KEYS = Object.freeze({
  clients: queryKeys.feature('clients'),
  contacts: queryKeys.feature('client-contacts'),
  contracts: queryKeys.feature('client-contracts'),
  summary: queryKeys.feature('client-relationship-summary'),
});

/**
 * Fetch paginated, filtered client organizations.
 */
export function useClientsList(params = {}, options = {}) {
  return useQuery({
    queryKey: CLIENTS_QUERY_KEYS.clients.list(params),
    queryFn: () => listClients(params),
    ...options,
  });
}

/**
 * Fetch a single client organization detail with relationship summary.
 */
export function useClientDetail(id, options = {}) {
  return useQuery({
    queryKey: CLIENTS_QUERY_KEYS.clients.detail(id),
    queryFn: () => getClient(id),
    enabled: Boolean(id) && (options.enabled ?? true),
    ...options,
  });
}

/**
 * Fetch contacts for a specific client organization.
 */
export function useClientContacts(clientId, params = {}, options = {}) {
  return useQuery({
    queryKey: CLIENTS_QUERY_KEYS.contacts.list({ clientId, ...params }),
    queryFn: () => listClientContacts(clientId, params),
    enabled: Boolean(clientId) && (options.enabled ?? true),
    ...options,
  });
}

/**
 * Fetch contracts for a specific client organization.
 */
export function useClientContracts(clientId, params = {}, options = {}) {
  return useQuery({
    queryKey: CLIENTS_QUERY_KEYS.contracts.list({ clientId, ...params }),
    queryFn: () => listClientContracts(clientId, params),
    enabled: Boolean(clientId) && (options.enabled ?? true),
    ...options,
  });
}

/**
 * Fetch metadata and document viewer authorization details for a contract.
 */
export function useContractMetadata(contractId, options = {}) {
  return useQuery({
    queryKey: CLIENTS_QUERY_KEYS.contracts.detail(contractId),
    queryFn: () => getContractMetadata(contractId),
    enabled: Boolean(contractId) && (options.enabled ?? true),
    ...options,
  });
}

/**
 * Fetch server-returned relationship summary metrics for a client.
 */
export function useClientRelationshipSummary(clientId, options = {}) {
  return useQuery({
    queryKey: CLIENTS_QUERY_KEYS.summary.detail(clientId),
    queryFn: () => getClientRelationshipSummary(clientId),
    enabled: Boolean(clientId) && (options.enabled ?? true),
    ...options,
  });
}

/**
 * Create a new client organization and invalidate client list queries.
 */
export function useCreateClientMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => createClient(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: CLIENTS_QUERY_KEYS.clients.all });
    },
  });
}

/**
 * Update an existing client organization and invalidate client detail/list/summary queries.
 */
export function useUpdateClientMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }) => updateClient(id, payload),
    onSuccess: async (_data, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: CLIENTS_QUERY_KEYS.clients.all }),
        queryClient.invalidateQueries({
          queryKey: CLIENTS_QUERY_KEYS.summary.detail(variables.id),
        }),
      ]);
    },
  });
}

/**
 * Add a client contact and invalidate client detail, contacts, and summary caches.
 */
export function useAddClientContactMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ clientId, payload }) => addClientContact(clientId, payload),
    onSuccess: async (_data, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: CLIENTS_QUERY_KEYS.contacts.all }),
        queryClient.invalidateQueries({
          queryKey: CLIENTS_QUERY_KEYS.clients.detail(variables.clientId),
        }),
        queryClient.invalidateQueries({
          queryKey: CLIENTS_QUERY_KEYS.summary.detail(variables.clientId),
        }),
      ]);
    },
  });
}

export function useDeleteClientMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => deleteClient(id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: CLIENTS_QUERY_KEYS.clients.all }),
        queryClient.invalidateQueries({ queryKey: CLIENTS_QUERY_KEYS.summary.all }),
      ]);
    },
  });
}

export function useDeleteContractMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => deleteContract(id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: CLIENTS_QUERY_KEYS.contracts.all }),
        queryClient.invalidateQueries({ queryKey: CLIENTS_QUERY_KEYS.clients.all }),
        queryClient.invalidateQueries({ queryKey: CLIENTS_QUERY_KEYS.summary.all }),
      ]);
    },
  });
}
