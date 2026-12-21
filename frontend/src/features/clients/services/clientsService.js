import { http } from '@/services/api/http';

export const DEFAULT_CLIENTS_PAGE_SIZE = 5;

const CLIENTS_ENV_KEYS = Object.freeze({
  clients: 'VITE_CLIENTS_ENDPOINT',
  contracts: 'VITE_CONTRACTS_ENDPOINT',
});

function readEnvPath(key) {
  const value = import.meta.env?.[key];
  return typeof value === 'string' ? value.trim().replace(/\/+$/, '') : '';
}

/**
 * Inspect configured client & contract API endpoints.
 */
export function getClientsConfig() {
  const clientsEndpoint = readEnvPath(CLIENTS_ENV_KEYS.clients);
  const contractsEndpoint = readEnvPath(CLIENTS_ENV_KEYS.contracts);

  return {
    clientsEndpoint,
    contractsEndpoint,
    hasClientsContract: Boolean(clientsEndpoint),
    hasContractsContract: Boolean(contractsEndpoint),
  };
}

function createApiContractPendingError(moduleLabel, envVarName) {
  const error = new Error(
    `API_CONTRACT_PENDING: ${moduleLabel} endpoint is not configured (${envVarName}).`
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
    `${actionLabel} is disabled because backend authorization capability is not granted.`
  );
  error.status = 403;
  error.code = 'CAPABILITY_UNSUPPORTED';
  error.fieldErrors = null;
  error.isForbidden = true;
  error.isConfigurationError = false;
  return error;
}

function normalizeClientCapabilities(rawCaps, defaults = {}) {
  const caps = rawCaps && typeof rawCaps === 'object' ? rawCaps : {};
  return {
    canCreate: caps.canCreate !== undefined ? Boolean(caps.canCreate) : Boolean(defaults.canCreate),
    canUpdate: caps.canUpdate !== undefined ? Boolean(caps.canUpdate) : Boolean(defaults.canUpdate),
    canAddContact:
      caps.canAddContact !== undefined
        ? Boolean(caps.canAddContact)
        : Boolean(defaults.canAddContact ?? defaults.canUpdate),
  };
}

function normalizeContractCapabilities(rawCaps, defaults = {}) {
  const caps = rawCaps && typeof rawCaps === 'object' ? rawCaps : {};
  return {
    canPreview:
      caps.canPreview !== undefined ? Boolean(caps.canPreview) : Boolean(defaults.canPreview),
    canDownload:
      caps.canDownload !== undefined ? Boolean(caps.canDownload) : Boolean(defaults.canDownload),
  };
}

function buildRelationshipSummary(client, contacts = [], contracts = []) {
  if (client.relationshipSummary && typeof client.relationshipSummary === 'object') {
    return client.relationshipSummary;
  }
  const primaryContact = contacts.find((c) => c.isPrimary) || contacts[0] || null;
  return {
    activeContractsCount:
      client.activeContractsCount ?? contracts.filter((c) => c.status === 'ACTIVE').length,
    totalContractsCount: contracts.length,
    totalContractValue: client.totalContractValue ?? null,
    billedTotal: client.billedTotal ?? null,
    outstandingBalance: client.outstandingBalance ?? null,
    paymentStatus: client.paymentStatus || 'NO_BALANCE',
    currency: client.currency || 'INR',
    contactsCount: contacts.length,
    primaryContactName: primaryContact?.fullName || null,
    primaryContactEmail: primaryContact?.email || null,
    openQuotationsCount: (client.linkedQuotations || []).length,
    activeProjectsCount: (client.linkedProjects || []).length,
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
    data.pagination?.pageSize ??
      data.pageSize ??
      data.size ??
      params.pageSize ??
      DEFAULT_CLIENTS_PAGE_SIZE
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

  const industries = Array.isArray(data.filters?.industries)
    ? data.filters.industries
    : Array.from(new Set(rawItems.map((item) => item.industry).filter(Boolean))).sort();

  return {
    items: rawItems,
    pagination: {
      page,
      pageSize,
      totalItems,
      totalPages,
    },
    filters: {
      industries,
    },
    capabilities: normalizeClientCapabilities(data.capabilities, defaultCapabilities),
    mode: 'api',
  };
}

// ---------------------------------------------------------------------------
// Clients Directory & Detail
// ---------------------------------------------------------------------------

/**
 * List client organizations with optional search, status, industry, and pagination params.
 */
export async function listClients(params = {}) {
  const { clientsEndpoint } = getClientsConfig();
  if (!clientsEndpoint) {
    throw createApiContractPendingError('Clients', CLIENTS_ENV_KEYS.clients);
  }

  const response = await http.get(clientsEndpoint, { params });
  return normalizeListResponse(response?.data, params, {
    canCreate: true,
    canUpdate: true,
    canAddContact: true,
  });
}

/**
 * Fetch a single client organization along with relationship summary and linked records.
 */
export async function getClient(id) {
  const { clientsEndpoint } = getClientsConfig();
  if (!clientsEndpoint) {
    throw createApiContractPendingError('Clients', CLIENTS_ENV_KEYS.clients);
  }

  const response = await http.get(`${clientsEndpoint}/${id}`);
  const data = response?.data && typeof response.data === 'object' ? response.data : {};
  const item = data.item || data.data || data;
  const contacts = Array.isArray(data.contacts)
    ? data.contacts
    : Array.isArray(item.contacts)
      ? item.contacts
      : [];
  const contracts = Array.isArray(data.contracts)
    ? data.contracts
    : Array.isArray(item.contracts)
      ? item.contracts
      : [];
  const relationshipSummary = buildRelationshipSummary(item, contacts, contracts);

  return {
    item: {
      ...item,
      contacts,
      contracts,
      linkedQuotations: item.linkedQuotations || data.linkedQuotations || [],
      linkedProjects: item.linkedProjects || data.linkedProjects || [],
      relationshipSummary,
    },
    relationshipSummary,
    capabilities: normalizeClientCapabilities(data.capabilities, {
      canUpdate: true,
      canAddContact: true,
    }),
    mode: 'api',
  };
}

/**
 * Fetch relationship summary metrics for a client organization.
 */
export async function getClientRelationshipSummary(clientId) {
  const { clientsEndpoint } = getClientsConfig();
  if (!clientsEndpoint) {
    throw createApiContractPendingError('Clients', CLIENTS_ENV_KEYS.clients);
  }

  const response = await http.get(`${clientsEndpoint}/${clientId}/relationship-summary`);
  const data = response?.data && typeof response.data === 'object' ? response.data : {};
  return {
    summary: data.item || data.summary || data.data || data,
    mode: 'api',
  };
}

/**
 * Create a new client organization. Server initializes authoritative financial fields.
 */
export async function createClient(payload) {
  const { clientsEndpoint } = getClientsConfig();
  if (!clientsEndpoint) {
    throw createApiContractPendingError('Clients', CLIENTS_ENV_KEYS.clients);
  }

  const response = await http.post(clientsEndpoint, payload);
  const data = response?.data && typeof response.data === 'object' ? response.data : {};
  return {
    item: data.item || data.data || data,
    capabilities: normalizeClientCapabilities(data.capabilities, {
      canUpdate: true,
      canAddContact: true,
    }),
    mode: 'api',
  };
}

/**
 * Update an existing client organization profile.
 */
export async function updateClient(id, payload) {
  const { clientsEndpoint } = getClientsConfig();
  if (!clientsEndpoint) {
    throw createApiContractPendingError('Clients', CLIENTS_ENV_KEYS.clients);
  }

  const response = await http.patch(`${clientsEndpoint}/${id}`, payload);
  const data = response?.data && typeof response.data === 'object' ? response.data : {};
  return {
    item: data.item || data.data || data,
    capabilities: normalizeClientCapabilities(data.capabilities, {
      canUpdate: true,
      canAddContact: true,
    }),
    mode: 'api',
  };
}

// ---------------------------------------------------------------------------
// Client Contacts
// ---------------------------------------------------------------------------

/**
 * List contacts belonging to a specific client organization.
 */
export async function listClientContacts(clientId, params = {}) {
  const { clientsEndpoint } = getClientsConfig();
  if (!clientsEndpoint) {
    throw createApiContractPendingError('Client Contacts', CLIENTS_ENV_KEYS.clients);
  }

  const response = await http.get(`${clientsEndpoint}/${clientId}/contacts`, { params });
  return normalizeListResponse(response?.data, params, { canAddContact: true });
}

/**
 * Add a contact person to a client organization.
 */
export async function addClientContact(clientId, payload) {
  const { clientsEndpoint } = getClientsConfig();
  if (!clientsEndpoint) {
    throw createApiContractPendingError('Client Contacts', CLIENTS_ENV_KEYS.clients);
  }

  const response = await http.post(`${clientsEndpoint}/${clientId}/contacts`, payload);
  const data = response?.data && typeof response.data === 'object' ? response.data : {};
  return {
    item: data.item || data.data || data,
    mode: 'api',
  };
}

// ---------------------------------------------------------------------------
// Contracts & Document Metadata
// ---------------------------------------------------------------------------

/**
 * List contracts associated with a client organization.
 */
export async function listClientContracts(clientId, params = {}) {
  const { contractsEndpoint } = getClientsConfig();
  if (!contractsEndpoint) {
    throw createApiContractPendingError('Contracts', CLIENTS_ENV_KEYS.contracts);
  }

  const response = await http.get(contractsEndpoint, {
    params: { clientId, ...params },
  });
  const normalized = normalizeListResponse(response?.data, params);
  const items = normalized.items.map((contract) => ({
    ...contract,
    capabilities: normalizeContractCapabilities(contract.capabilities),
  }));
  return {
    ...normalized,
    items,
  };
}

/**
 * Fetch detailed contract metadata and document viewer authorization metadata.
 */
export async function getContractMetadata(contractId) {
  const { contractsEndpoint } = getClientsConfig();
  if (!contractsEndpoint) {
    throw createApiContractPendingError('Contracts', CLIENTS_ENV_KEYS.contracts);
  }

  const response = await http.get(`${contractsEndpoint}/${contractId}`);
  const data = response?.data && typeof response.data === 'object' ? response.data : {};
  const item = data.item || data.data || data;
  const capabilities = normalizeContractCapabilities(data.capabilities || item.capabilities);
  return {
    item: {
      ...item,
      capabilities,
    },
    capabilities,
    mode: 'api',
  };
}

/**
 * Resolve a backend-authorized contract document download action.
 * Never bypasses missing capabilities.
 */
export async function requestContractDownload(contract) {
  const capabilities = normalizeContractCapabilities(contract?.capabilities);
  if (!capabilities.canDownload) {
    throw createUnsupportedCapabilityError('Contract document download');
  }

  const { contractsEndpoint } = getClientsConfig();
  if (!contractsEndpoint) {
    throw createApiContractPendingError('Contracts', CLIENTS_ENV_KEYS.contracts);
  }

  if (contract?.document?.downloadUrl) {
    return {
      url: contract.document.downloadUrl,
      fileName: contract.document.fileName || `${contract.contractNumber || contract.id}.pdf`,
      mode: 'api',
    };
  }
  const response = await http.get(`${contractsEndpoint}/${contract.id}/download`);
  const data = response?.data && typeof response.data === 'object' ? response.data : {};
  return {
    url: data.downloadUrl || data.url || null,
    fileName:
      data.fileName ||
      contract?.document?.fileName ||
      `${contract.contractNumber || contract.id}.pdf`,
    mode: 'api',
  };
}

export async function deleteClient(id) {
  const { clientsEndpoint } = getClientsConfig();
  const safeId = String(id || '').trim();
  if (!clientsEndpoint) {
    throw createApiContractPendingError('Clients', CLIENTS_ENV_KEYS.clients);
  }

  const response = await http.delete(`${clientsEndpoint}/${encodeURIComponent(safeId)}`);
  return { message: response?.data?.message || 'Client deleted.' };
}

export async function deleteContract(id) {
  const { contractsEndpoint } = getClientsConfig();
  const safeId = String(id || '').trim();
  if (!contractsEndpoint) {
    throw createApiContractPendingError('Contracts', CLIENTS_ENV_KEYS.contracts);
  }

  const response = await http.delete(`${contractsEndpoint}/${encodeURIComponent(safeId)}`);
  return { message: response?.data?.message || 'Contract deleted.' };
}
