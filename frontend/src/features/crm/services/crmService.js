import { http } from '@/services/api/http';

export const DEFAULT_CRM_PAGE_SIZE = 5;

const CRM_ENV_KEYS = Object.freeze({
  enquiries: 'VITE_CRM_ENQUIRIES_ENDPOINT',
  leads: 'VITE_CRM_LEADS_ENDPOINT',
  contacts: 'VITE_CRM_CONTACTS_ENDPOINT',
  organizations: 'VITE_CRM_ORGANIZATIONS_ENDPOINT',
  activities: 'VITE_CRM_ACTIVITIES_ENDPOINT',
});

function readEnvPath(key) {
  const value = import.meta.env?.[key];
  return typeof value === 'string' ? value.trim().replace(/\/+$/, '') : '';
}

export function getCrmConfig() {
  const enquiriesEndpoint = readEnvPath(CRM_ENV_KEYS.enquiries);
  const leadsEndpoint = readEnvPath(CRM_ENV_KEYS.leads);
  const contactsEndpoint = readEnvPath(CRM_ENV_KEYS.contacts);
  const organizationsEndpoint = readEnvPath(CRM_ENV_KEYS.organizations);
  const activitiesEndpoint = readEnvPath(CRM_ENV_KEYS.activities);

  return {
    enquiriesEndpoint,
    leadsEndpoint,
    contactsEndpoint,
    organizationsEndpoint,
    activitiesEndpoint,
    hasEnquiriesContract: Boolean(enquiriesEndpoint),
    hasLeadsContract: Boolean(leadsEndpoint),
    hasContactsContract: Boolean(contactsEndpoint),
    hasOrganizationsContract: Boolean(organizationsEndpoint),
    hasActivitiesContract: Boolean(activitiesEndpoint),
  };
}

function createApiContractPendingError(moduleLabel, envVarName) {
  const error = new Error(
    `API_CONTRACT_PENDING: ${moduleLabel} endpoint is not configured (${envVarName}). Configure ${envVarName} when the endpoint is ready.`
  );
  error.status = null;
  error.code = 'API_CONTRACT_PENDING';
  error.envVar = envVarName;
  error.fieldErrors = null;
  error.isNetworkError = false;
  error.isUnauthorized = false;
  error.isForbidden = false;
  error.isSessionExpired = false;
  error.isConfigurationError = true;
  return error;
}

function createUnsupportedCapabilityError(actionLabel) {
  const error = new Error(
    `${actionLabel} is disabled because the backend API capability is not enabled.`
  );
  error.status = null;
  error.code = 'CAPABILITY_UNSUPPORTED';
  error.fieldErrors = null;
  error.isConfigurationError = false;
  return error;
}

function normalizeCapabilities(rawCaps, defaults) {
  const caps = rawCaps && typeof rawCaps === 'object' ? rawCaps : {};
  return {
    canCreate: caps.canCreate !== undefined ? Boolean(caps.canCreate) : Boolean(defaults.canCreate),
    canUpdate: caps.canUpdate !== undefined ? Boolean(caps.canUpdate) : Boolean(defaults.canUpdate),
    canConvertToLead: Boolean(caps.canConvertToLead),
    canConvert: Boolean(caps.canConvert),
    canExport: Boolean(caps.canExport),
    canLogActivity:
      caps.canLogActivity !== undefined
        ? Boolean(caps.canLogActivity)
        : Boolean(defaults.canLogActivity),
  };
}

function normalizeListResponse(rawPayload, params = {}, defaultCapabilities = {}) {
  const data = rawPayload && typeof rawPayload === 'object' ? rawPayload : {};
  const rawItems = Array.isArray(rawPayload)
    ? rawPayload
    : Array.isArray(data.items)
      ? data.items
      : Array.isArray(data.content)
        ? data.content
        : Array.isArray(data.data)
          ? data.data
          : [];

  const pageSize = Number(
    data.pagination?.pageSize ?? data.pageSize ?? data.size ?? params.pageSize ?? DEFAULT_CRM_PAGE_SIZE
  );
  const totalItems = Number(
    data.pagination?.totalItems ??
      data.totalItems ??
      data.totalElements ??
      data.total ??
      rawItems.length
  );
  const totalPages = Math.max(
    1,
    Number(
      data.pagination?.totalPages ??
        data.totalPages ??
        Math.ceil(totalItems / Math.max(1, pageSize))
    )
  );
  const page = Math.min(
    Math.max(
      1,
      Number(
        data.pagination?.page ??
          data.page ??
          (data.number !== undefined ? data.number + 1 : (params.page ?? 1))
      )
    ),
    totalPages
  );

  return {
    items: rawItems,
    pagination: {
      page,
      pageSize,
      totalItems,
      totalPages,
    },
    capabilities: normalizeCapabilities(data.capabilities, defaultCapabilities),
  };
}

function normalizeDetailResponse(rawPayload, defaultCapabilities = {}) {
  const data = rawPayload && typeof rawPayload === 'object' ? rawPayload : {};
  const item = data.item || data.data || data;
  return {
    item,
    capabilities: normalizeCapabilities(data.capabilities, defaultCapabilities),
  };
}

/**
 * Fetch CRM module overview summaries strictly from configured endpoints.
 * Never returns fabricated production KPIs.
 */
export async function getCrmOverview() {
  const config = getCrmConfig();

  const fetchCount = async (endpoint, envKey) => {
    if (!endpoint) {
      return { status: 'API_CONTRACT_PENDING', envVar: envKey, count: null };
    }
    try {
      const response = await http.get(endpoint, { params: { page: 1, pageSize: 1 } });
      const normalized = normalizeListResponse(response?.data, { page: 1, pageSize: 1 });
      return { status: 'ready', count: normalized.pagination.totalItems };
    } catch (error) {
      return {
        status: 'error',
        error: error?.message || 'Unable to load module summary.',
        count: null,
      };
    }
  };

  const [enquiries, leads, contacts, organizations, activities] = await Promise.all([
    fetchCount(config.enquiriesEndpoint, CRM_ENV_KEYS.enquiries),
    fetchCount(config.leadsEndpoint, CRM_ENV_KEYS.leads),
    fetchCount(config.contactsEndpoint, CRM_ENV_KEYS.contacts),
    fetchCount(config.organizationsEndpoint, CRM_ENV_KEYS.organizations),
    fetchCount(config.activitiesEndpoint, CRM_ENV_KEYS.activities),
  ]);

  let recentActivities = [];
  if (config.activitiesEndpoint) {
    try {
      const res = await listActivities({ page: 1, pageSize: 4 });
      recentActivities = res.items;
    } catch {
      recentActivities = [];
    }
  }

  return {
    modules: { enquiries, leads, contacts, organizations, activities },
    recentActivities,
  };
}

// ---------------------------------------------------------------------------
// Enquiries
// ---------------------------------------------------------------------------

export async function listEnquiries(params = {}) {
  const { enquiriesEndpoint } = getCrmConfig();

  if (!enquiriesEndpoint) {
    throw createApiContractPendingError('CRM Enquiries', CRM_ENV_KEYS.enquiries);
  }

  const response = await http.get(enquiriesEndpoint, { params });
  return normalizeListResponse(response?.data, params, {
    canCreate: false,
    canUpdate: true,
    canLogActivity: true,
  });
}

export async function getEnquiry(id) {
  const { enquiriesEndpoint } = getCrmConfig();

  if (!enquiriesEndpoint) {
    throw createApiContractPendingError('CRM Enquiries', CRM_ENV_KEYS.enquiries);
  }

  const response = await http.get(`${enquiriesEndpoint}/${encodeURIComponent(id)}`);
  return normalizeDetailResponse(response?.data, {
    canUpdate: true,
    canLogActivity: true,
  });
}

export async function updateEnquiry(id, payload) {
  const { enquiriesEndpoint } = getCrmConfig();

  if (!enquiriesEndpoint) {
    throw createApiContractPendingError('CRM Enquiries', CRM_ENV_KEYS.enquiries);
  }

  const response = await http.patch(`${enquiriesEndpoint}/${encodeURIComponent(id)}`, payload);
  return normalizeDetailResponse(response?.data, {
    canUpdate: true,
    canLogActivity: true,
  });
}

export async function convertEnquiryToLead(id, options = {}) {
  const { enquiriesEndpoint } = getCrmConfig();

  if (!enquiriesEndpoint) {
    throw createApiContractPendingError('CRM Enquiries', CRM_ENV_KEYS.enquiries);
  }

  if (options.canConvertToLead === false) {
    throw createUnsupportedCapabilityError('Enquiry-to-Lead conversion');
  }

  const response = await http.post(
    `${enquiriesEndpoint}/${encodeURIComponent(id)}/convert`,
    options.payload || {}
  );
  return {
    ...(response?.data || {}),
  };
}

// ---------------------------------------------------------------------------
// Leads
// ---------------------------------------------------------------------------

export async function listLeads(params = {}) {
  const { leadsEndpoint } = getCrmConfig();

  if (!leadsEndpoint) {
    throw createApiContractPendingError('CRM Leads', CRM_ENV_KEYS.leads);
  }

  const response = await http.get(leadsEndpoint, { params });
  return normalizeListResponse(response?.data, params, {
    canCreate: true,
    canUpdate: true,
    canLogActivity: true,
  });
}

export async function getLead(id) {
  const { leadsEndpoint } = getCrmConfig();

  if (!leadsEndpoint) {
    throw createApiContractPendingError('CRM Leads', CRM_ENV_KEYS.leads);
  }

  const response = await http.get(`${leadsEndpoint}/${encodeURIComponent(id)}`);
  return normalizeDetailResponse(response?.data, {
    canUpdate: true,
    canLogActivity: true,
  });
}

export async function createLead(payload) {
  const { leadsEndpoint } = getCrmConfig();

  if (!leadsEndpoint) {
    throw createApiContractPendingError('CRM Leads', CRM_ENV_KEYS.leads);
  }

  const response = await http.post(leadsEndpoint, payload);
  return normalizeDetailResponse(response?.data, {
    canUpdate: true,
    canLogActivity: true,
  });
}

export async function updateLead(id, payload) {
  const { leadsEndpoint } = getCrmConfig();

  if (!leadsEndpoint) {
    throw createApiContractPendingError('CRM Leads', CRM_ENV_KEYS.leads);
  }

  const response = await http.patch(`${leadsEndpoint}/${encodeURIComponent(id)}`, payload);
  return normalizeDetailResponse(response?.data, {
    canUpdate: true,
    canLogActivity: true,
  });
}

export async function convertLead(id, options = {}) {
  const { leadsEndpoint } = getCrmConfig();

  if (!leadsEndpoint) {
    throw createApiContractPendingError('CRM Leads', CRM_ENV_KEYS.leads);
  }

  if (options.canConvert === false) {
    throw createUnsupportedCapabilityError('Lead conversion');
  }

  const response = await http.post(
    `${leadsEndpoint}/${encodeURIComponent(id)}/convert`,
    options.payload || {}
  );
  return {
    ...(response?.data || {}),
  };
}

// ---------------------------------------------------------------------------
// Contacts
// ---------------------------------------------------------------------------

export async function listContacts(params = {}) {
  const { contactsEndpoint } = getCrmConfig();

  if (!contactsEndpoint) {
    throw createApiContractPendingError('CRM Contacts', CRM_ENV_KEYS.contacts);
  }

  const response = await http.get(contactsEndpoint, { params });
  return normalizeListResponse(response?.data, params, {
    canCreate: true,
    canUpdate: true,
    canLogActivity: true,
  });
}

export async function getContact(id) {
  const { contactsEndpoint } = getCrmConfig();

  if (!contactsEndpoint) {
    throw createApiContractPendingError('CRM Contacts', CRM_ENV_KEYS.contacts);
  }

  const response = await http.get(`${contactsEndpoint}/${encodeURIComponent(id)}`);
  return normalizeDetailResponse(response?.data, {
    canUpdate: true,
    canLogActivity: true,
  });
}

export async function createContact(payload) {
  const { contactsEndpoint } = getCrmConfig();

  if (!contactsEndpoint) {
    throw createApiContractPendingError('CRM Contacts', CRM_ENV_KEYS.contacts);
  }

  const response = await http.post(contactsEndpoint, payload);
  return normalizeDetailResponse(response?.data, {
    canUpdate: true,
    canLogActivity: true,
  });
}

export async function updateContact(id, payload) {
  const { contactsEndpoint } = getCrmConfig();

  if (!contactsEndpoint) {
    throw createApiContractPendingError('CRM Contacts', CRM_ENV_KEYS.contacts);
  }

  const response = await http.patch(`${contactsEndpoint}/${encodeURIComponent(id)}`, payload);
  return normalizeDetailResponse(response?.data, {
    canUpdate: true,
    canLogActivity: true,
  });
}

// ---------------------------------------------------------------------------
// Organizations
// ---------------------------------------------------------------------------

export async function listOrganizations(params = {}) {
  const { organizationsEndpoint } = getCrmConfig();

  if (!organizationsEndpoint) {
    throw createApiContractPendingError('CRM Organizations', CRM_ENV_KEYS.organizations);
  }

  const response = await http.get(organizationsEndpoint, { params });
  return normalizeListResponse(response?.data, params, {
    canCreate: true,
    canUpdate: true,
    canLogActivity: true,
  });
}

export async function getOrganization(id) {
  const { organizationsEndpoint } = getCrmConfig();

  if (!organizationsEndpoint) {
    throw createApiContractPendingError('CRM Organizations', CRM_ENV_KEYS.organizations);
  }

  const response = await http.get(`${organizationsEndpoint}/${encodeURIComponent(id)}`);
  return normalizeDetailResponse(response?.data, {
    canUpdate: true,
    canLogActivity: true,
  });
}

export async function createOrganization(payload) {
  const { organizationsEndpoint } = getCrmConfig();

  if (!organizationsEndpoint) {
    throw createApiContractPendingError('CRM Organizations', CRM_ENV_KEYS.organizations);
  }

  const response = await http.post(organizationsEndpoint, payload);
  return normalizeDetailResponse(response?.data, {
    canUpdate: true,
    canLogActivity: true,
  });
}

export async function updateOrganization(id, payload) {
  const { organizationsEndpoint } = getCrmConfig();

  if (!organizationsEndpoint) {
    throw createApiContractPendingError('CRM Organizations', CRM_ENV_KEYS.organizations);
  }

  const response = await http.patch(
    `${organizationsEndpoint}/${encodeURIComponent(id)}`,
    payload
  );
  return normalizeDetailResponse(response?.data, {
    canUpdate: true,
    canLogActivity: true,
  });
}

// ---------------------------------------------------------------------------
// Activities
// ---------------------------------------------------------------------------

export async function listActivities(params = {}) {
  const { activitiesEndpoint } = getCrmConfig();

  if (!activitiesEndpoint) {
    throw createApiContractPendingError('CRM Activities', CRM_ENV_KEYS.activities);
  }

  const response = await http.get(activitiesEndpoint, { params });
  return normalizeListResponse(response?.data, params, {
    canCreate: true,
    canLogActivity: true,
  });
}

export async function createActivity(payload) {
  const { activitiesEndpoint } = getCrmConfig();

  if (!activitiesEndpoint) {
    throw createApiContractPendingError('CRM Activities', CRM_ENV_KEYS.activities);
  }

  const response = await http.post(activitiesEndpoint, payload);
  return normalizeDetailResponse(response?.data, {
    canLogActivity: true,
  });
}

async function deleteCrmRecord({ endpoint, envKey, moduleLabel, entityLabel, id }) {
  const safeId = String(id || '').trim();

  if (!endpoint) {
    throw createApiContractPendingError(moduleLabel, envKey);
  }

  const response = await http.delete(`${endpoint}/${encodeURIComponent(safeId)}`);
  return { message: response?.data?.message || `${entityLabel} deleted.` };
}

export function deleteEnquiry(id) {
  return deleteCrmRecord({
    endpoint: getCrmConfig().enquiriesEndpoint,
    envKey: CRM_ENV_KEYS.enquiries,
    moduleLabel: 'CRM Enquiries',
    entityLabel: 'Enquiry',
    id,
  });
}

export function deleteLead(id) {
  return deleteCrmRecord({
    endpoint: getCrmConfig().leadsEndpoint,
    envKey: CRM_ENV_KEYS.leads,
    moduleLabel: 'CRM Leads',
    entityLabel: 'Lead',
    id,
  });
}

export function deleteContact(id) {
  return deleteCrmRecord({
    endpoint: getCrmConfig().contactsEndpoint,
    envKey: CRM_ENV_KEYS.contacts,
    moduleLabel: 'CRM Contacts',
    entityLabel: 'Contact',
    id,
  });
}

export function deleteOrganization(id) {
  return deleteCrmRecord({
    endpoint: getCrmConfig().organizationsEndpoint,
    envKey: CRM_ENV_KEYS.organizations,
    moduleLabel: 'CRM Organizations',
    entityLabel: 'Organization',
    id,
  });
}
