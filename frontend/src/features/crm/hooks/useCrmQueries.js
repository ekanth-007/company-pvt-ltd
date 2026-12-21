import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  convertEnquiryToLead,
  convertLead,
  createActivity,
  createContact,
  createLead,
  createOrganization,
  deleteContact,
  deleteEnquiry,
  deleteLead,
  deleteOrganization,
  getContact,
  getCrmOverview,
  getEnquiry,
  getLead,
  getOrganization,
  listActivities,
  listContacts,
  listEnquiries,
  listLeads,
  listOrganizations,
  updateContact,
  updateEnquiry,
  updateLead,
  updateOrganization,
} from '@/features/crm/services/crmService';
import { queryKeys } from '@/lib/constants/queryKeys';

export const CRM_QUERY_KEYS = Object.freeze({
  overview: queryKeys.feature('crm-overview'),
  enquiries: queryKeys.feature('crm-enquiries'),
  leads: queryKeys.feature('crm-leads'),
  contacts: queryKeys.feature('crm-contacts'),
  organizations: queryKeys.feature('crm-organizations'),
  activities: queryKeys.feature('crm-activities'),
});

export function useCrmOverview() {
  return useQuery({
    queryKey: CRM_QUERY_KEYS.overview.all,
    queryFn: getCrmOverview,
  });
}

// ---------------------------------------------------------------------------
// Enquiries
// ---------------------------------------------------------------------------

export function useEnquiriesList(params = {}) {
  return useQuery({
    queryKey: CRM_QUERY_KEYS.enquiries.list(params),
    queryFn: () => listEnquiries(params),
  });
}

export function useEnquiryDetail(id) {
  return useQuery({
    queryKey: CRM_QUERY_KEYS.enquiries.detail(id),
    queryFn: () => getEnquiry(id),
    enabled: Boolean(id),
  });
}

export function useUpdateEnquiryMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }) => updateEnquiry(id, payload),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: CRM_QUERY_KEYS.enquiries.all }),
        queryClient.invalidateQueries({ queryKey: CRM_QUERY_KEYS.overview.all }),
      ]);
    },
  });
}

export function useConvertEnquiryToLeadMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, options }) => convertEnquiryToLead(id, options),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: CRM_QUERY_KEYS.enquiries.all }),
        queryClient.invalidateQueries({ queryKey: CRM_QUERY_KEYS.leads.all }),
        queryClient.invalidateQueries({ queryKey: CRM_QUERY_KEYS.activities.all }),
        queryClient.invalidateQueries({ queryKey: CRM_QUERY_KEYS.overview.all }),
      ]);
    },
  });
}

// ---------------------------------------------------------------------------
// Leads
// ---------------------------------------------------------------------------

export function useLeadsList(params = {}) {
  return useQuery({
    queryKey: CRM_QUERY_KEYS.leads.list(params),
    queryFn: () => listLeads(params),
  });
}

export function useLeadDetail(id) {
  return useQuery({
    queryKey: CRM_QUERY_KEYS.leads.detail(id),
    queryFn: () => getLead(id),
    enabled: Boolean(id),
  });
}

export function useCreateLeadMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => createLead(payload),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: CRM_QUERY_KEYS.leads.all }),
        queryClient.invalidateQueries({ queryKey: CRM_QUERY_KEYS.overview.all }),
      ]);
    },
  });
}

export function useUpdateLeadMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }) => updateLead(id, payload),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: CRM_QUERY_KEYS.leads.all }),
        queryClient.invalidateQueries({ queryKey: CRM_QUERY_KEYS.overview.all }),
      ]);
    },
  });
}

export function useConvertLeadMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, options }) => convertLead(id, options),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: CRM_QUERY_KEYS.leads.all }),
        queryClient.invalidateQueries({ queryKey: CRM_QUERY_KEYS.contacts.all }),
        queryClient.invalidateQueries({ queryKey: CRM_QUERY_KEYS.organizations.all }),
        queryClient.invalidateQueries({ queryKey: CRM_QUERY_KEYS.activities.all }),
        queryClient.invalidateQueries({ queryKey: CRM_QUERY_KEYS.overview.all }),
        queryClient.invalidateQueries({ queryKey: ['crm-opportunities'] }),
      ]);
    },
  });
}

// ---------------------------------------------------------------------------
// Contacts
// ---------------------------------------------------------------------------

export function useContactsList(params = {}) {
  return useQuery({
    queryKey: CRM_QUERY_KEYS.contacts.list(params),
    queryFn: () => listContacts(params),
  });
}

export function useContactDetail(id) {
  return useQuery({
    queryKey: CRM_QUERY_KEYS.contacts.detail(id),
    queryFn: () => getContact(id),
    enabled: Boolean(id),
  });
}

export function useCreateContactMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => createContact(payload),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: CRM_QUERY_KEYS.contacts.all }),
        queryClient.invalidateQueries({ queryKey: CRM_QUERY_KEYS.organizations.all }),
        queryClient.invalidateQueries({ queryKey: CRM_QUERY_KEYS.overview.all }),
      ]);
    },
  });
}

export function useUpdateContactMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }) => updateContact(id, payload),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: CRM_QUERY_KEYS.contacts.all }),
        queryClient.invalidateQueries({ queryKey: CRM_QUERY_KEYS.organizations.all }),
        queryClient.invalidateQueries({ queryKey: CRM_QUERY_KEYS.overview.all }),
      ]);
    },
  });
}

// ---------------------------------------------------------------------------
// Organizations
// ---------------------------------------------------------------------------

export function useOrganizationsList(params = {}) {
  return useQuery({
    queryKey: CRM_QUERY_KEYS.organizations.list(params),
    queryFn: () => listOrganizations(params),
  });
}

export function useOrganizationDetail(id) {
  return useQuery({
    queryKey: CRM_QUERY_KEYS.organizations.detail(id),
    queryFn: () => getOrganization(id),
    enabled: Boolean(id),
  });
}

export function useCreateOrganizationMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => createOrganization(payload),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: CRM_QUERY_KEYS.organizations.all }),
        queryClient.invalidateQueries({ queryKey: CRM_QUERY_KEYS.overview.all }),
      ]);
    },
  });
}

export function useUpdateOrganizationMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }) => updateOrganization(id, payload),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: CRM_QUERY_KEYS.organizations.all }),
        queryClient.invalidateQueries({ queryKey: CRM_QUERY_KEYS.overview.all }),
      ]);
    },
  });
}

// ---------------------------------------------------------------------------
// Activities
// ---------------------------------------------------------------------------

export function useActivitiesList(params = {}, options = {}) {
  return useQuery({
    queryKey: CRM_QUERY_KEYS.activities.list(params),
    queryFn: () => listActivities(params),
    ...options,
  });
}

export function useCreateActivityMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => createActivity(payload),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: CRM_QUERY_KEYS.activities.all }),
        queryClient.invalidateQueries({ queryKey: CRM_QUERY_KEYS.enquiries.all }),
        queryClient.invalidateQueries({ queryKey: CRM_QUERY_KEYS.leads.all }),
        queryClient.invalidateQueries({ queryKey: CRM_QUERY_KEYS.contacts.all }),
        queryClient.invalidateQueries({ queryKey: CRM_QUERY_KEYS.organizations.all }),
        queryClient.invalidateQueries({ queryKey: CRM_QUERY_KEYS.overview.all }),
      ]);
    },
  });
}

export function useDeleteEnquiryMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => deleteEnquiry(id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: CRM_QUERY_KEYS.enquiries.all }),
        queryClient.invalidateQueries({ queryKey: CRM_QUERY_KEYS.overview.all }),
      ]);
    },
  });
}

export function useDeleteLeadMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => deleteLead(id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: CRM_QUERY_KEYS.leads.all }),
        queryClient.invalidateQueries({ queryKey: CRM_QUERY_KEYS.overview.all }),
      ]);
    },
  });
}

export function useDeleteContactMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => deleteContact(id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: CRM_QUERY_KEYS.contacts.all }),
        queryClient.invalidateQueries({ queryKey: CRM_QUERY_KEYS.organizations.all }),
        queryClient.invalidateQueries({ queryKey: CRM_QUERY_KEYS.overview.all }),
      ]);
    },
  });
}

export function useDeleteOrganizationMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => deleteOrganization(id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: CRM_QUERY_KEYS.organizations.all }),
        queryClient.invalidateQueries({ queryKey: CRM_QUERY_KEYS.overview.all }),
      ]);
    },
  });
}
