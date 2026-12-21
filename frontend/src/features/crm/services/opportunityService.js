import { OPPORTUNITY_STAGES } from '@/features/crm/schemas/opportunitySchemas';
import { http } from '@/services/api/http';

export const API_CONTRACT_PENDING_CODE = 'API_CONTRACT_PENDING';

function readEnvValue(key) {
  const value = import.meta.env?.[key];
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * Read optional Opportunities API endpoint from Vite env.
 * Never invents or falls back to unapproved production API paths.
 */
export function getOpportunityServiceConfig() {
  const endpoint = readEnvValue('VITE_CRM_OPPORTUNITIES_ENDPOINT').replace(/\/+$/, '');

  return {
    endpoint,
    isConfigured: Boolean(endpoint),
  };
}

function createPendingContractError(actionLabel) {
  const error = new Error(
    `${actionLabel} is unavailable because the backend Opportunities API contract is pending (VITE_CRM_OPPORTUNITIES_ENDPOINT is not configured). Configure VITE_CRM_OPPORTUNITIES_ENDPOINT when the endpoint is ready.`
  );
  error.status = null;
  error.code = API_CONTRACT_PENDING_CODE;
  error.fieldErrors = null;
  error.isNetworkError = false;
  error.isUnauthorized = false;
  error.isForbidden = false;
  error.isSessionExpired = false;
  error.isConfigurationError = true;
  return error;
}

function createNotFoundError(message = 'Opportunity not found.') {
  const error = new Error(message);
  error.status = 404;
  error.code = 'NOT_FOUND';
  error.fieldErrors = null;
  error.isNetworkError = false;
  error.isUnauthorized = false;
  error.isForbidden = false;
  error.isSessionExpired = false;
  return error;
}

function normalizeOpportunity(raw) {
  if (!raw || typeof raw !== 'object') return null;

  const rawStage = String(raw.stage || 'NEW')
    .trim()
    .toUpperCase();
  const stage = OPPORTUNITY_STAGES.includes(rawStage) ? rawStage : rawStage || 'NEW';

  const rawValue = raw.value ?? raw.amount ?? null;
  const numericValue =
    rawValue === null || rawValue === undefined || rawValue === '' ? null : Number(rawValue);

  return {
    id: String(raw.id ?? ''),
    title: String(raw.title || raw.name || 'Untitled Opportunity'),
    organizationId: raw.organizationId ? String(raw.organizationId) : null,
    organizationName: String(
      raw.organizationName || raw.organization?.name || raw.companyName || '—'
    ),
    contactId: raw.contactId ? String(raw.contactId) : null,
    contactName: String(raw.contactName || raw.contact?.name || ''),
    contactEmail: String(raw.contactEmail || raw.contact?.email || ''),
    stage,
    value: numericValue !== null && !Number.isNaN(numericValue) ? numericValue : null,
    currency: String(raw.currency || 'INR')
      .trim()
      .toUpperCase(),
    ownerName: String(raw.ownerName || raw.owner?.name || 'Unassigned'),
    expectedCloseDate: raw.expectedCloseDate || null,
    serviceInterest: String(raw.serviceInterest || ''),
    notes: String(raw.notes || ''),
    stageHistory: Array.isArray(raw.stageHistory) ? raw.stageHistory : [],
    createdAt: raw.createdAt || null,
    updatedAt: raw.updatedAt || null,
  };
}

function normalizeCapabilities(rawCapabilities, fallback = false) {
  const cap = rawCapabilities && typeof rawCapabilities === 'object' ? rawCapabilities : {};
  return {
    canCreate: Boolean(cap.canCreate ?? fallback),
    canMoveStage: Boolean(cap.canMoveStage ?? fallback),
    canEdit: Boolean(cap.canEdit ?? fallback),
  };
}

function normalizeSummary(rawSummary) {
  if (!rawSummary || typeof rawSummary !== 'object') return null;
  const serverTotals = Array.isArray(rawSummary.serverTotals)
    ? rawSummary.serverTotals
        .filter((entry) => entry && typeof entry === 'object')
        .map((entry) => ({
          label: String(entry.label || 'Pipeline Total'),
          currency: String(entry.currency || 'INR')
            .trim()
            .toUpperCase(),
          amount:
            entry.amount === null || entry.amount === undefined || entry.amount === ''
              ? null
              : Number(entry.amount),
        }))
    : [];

  return {
    serverTotals,
    note: typeof rawSummary.note === 'string' ? rawSummary.note : '',
  };
}

/**
 * Fetch opportunities list with optional search, stage filter, and pagination.
 * Monetary values and pipeline summaries are strictly backend-returned.
 */
export async function listOpportunities({
  search = '',
  stage = 'ALL',
  page = 1,
  pageSize = 10,
} = {}) {
  const { endpoint } = getOpportunityServiceConfig();
  if (!endpoint) {
    throw createPendingContractError('Loading opportunities');
  }

  const normalizedStage = String(stage || 'ALL')
    .trim()
    .toUpperCase();
  const safePage = Math.max(1, Number(page) || 1);
  const safePageSize = Math.max(1, Number(pageSize) || 10);
  const trimmedSearch = String(search || '').trim();

  const response = await http.get(endpoint, {
    params: {
      search: trimmedSearch || undefined,
      stage: normalizedStage !== 'ALL' ? normalizedStage : undefined,
      page: safePage,
      pageSize: safePageSize,
    },
  });
  const data = response?.data || {};
  const rawList = Array.isArray(data)
    ? data
    : Array.isArray(data.items)
      ? data.items
      : Array.isArray(data.opportunities)
        ? data.opportunities
        : Array.isArray(data.data)
          ? data.data
          : [];

  const items = rawList.map(normalizeOpportunity).filter(Boolean);
  const total = Number(data.totalItems ?? data.total ?? data.totalElements ?? items.length) || items.length;
  const resolvedPageSize = Number(data.pageSize ?? data.size ?? safePageSize) || safePageSize;
  const totalPages =
    Number(data.totalPages) || Math.max(1, Math.ceil(total / Math.max(1, resolvedPageSize)));

  return {
    items,
    total,
    page: Number(data.page ?? safePage) || safePage,
    pageSize: resolvedPageSize,
    totalPages,
    capabilities: normalizeCapabilities(data.capabilities, false),
    summary: normalizeSummary(data.summary),
  };
}

/**
 * Fetch a single opportunity detail record by ID.
 */
export async function getOpportunityById(id) {
  const { endpoint } = getOpportunityServiceConfig();
  const safeId = String(id || '').trim();

  if (!safeId) {
    throw createNotFoundError('Opportunity ID is required.');
  }

  if (!endpoint) {
    throw createPendingContractError('Loading opportunity detail');
  }

  const response = await http.get(`${endpoint}/${encodeURIComponent(safeId)}`);
  const data = response?.data || {};
  const candidate =
    data.item && typeof data.item === 'object'
      ? data.item
      : data.opportunity && typeof data.opportunity === 'object'
        ? data.opportunity
        : data.data && typeof data.data === 'object' && !Array.isArray(data.data)
          ? data.data
          : data;

  const item = normalizeOpportunity(candidate);
  if (!item || !item.id) {
    throw createNotFoundError();
  }

  return {
    item,
    capabilities: normalizeCapabilities(data.capabilities ?? candidate.capabilities, false),
  };
}

/**
 * Create a new opportunity via configured backend endpoint.
 */
export async function createOpportunity(payload) {
  const { endpoint } = getOpportunityServiceConfig();

  if (!endpoint) {
    throw createPendingContractError('Creating an opportunity');
  }

  const response = await http.post(endpoint, payload);
  const data = response?.data || {};
  const candidate = data.item || data.opportunity || data.data || data;
  return {
    item: normalizeOpportunity(candidate),
  };
}

/**
 * Update an opportunity's pipeline stage.
 * Callers must also gate UI controls on backend-returned capabilities.canMoveStage.
 */
export async function updateOpportunityStage({ id, stage, note = '' }) {
  const { endpoint } = getOpportunityServiceConfig();
  const safeId = String(id || '').trim();
  const targetStage = String(stage || '')
    .trim()
    .toUpperCase();

  if (!OPPORTUNITY_STAGES.includes(targetStage)) {
    throw new Error(`Invalid opportunity stage "${stage}".`);
  }

  if (!endpoint) {
    throw createPendingContractError('Updating opportunity stage');
  }

  const response = await http.patch(`${endpoint}/${encodeURIComponent(safeId)}`, {
    stage: targetStage,
    note: String(note || '').trim() || undefined,
  });
  const data = response?.data || {};
  const candidate = data.item || data.opportunity || data.data || data;
  return {
    item: normalizeOpportunity(candidate),
  };
}

export async function deleteOpportunity(id) {
  const { endpoint } = getOpportunityServiceConfig();
  const safeId = String(id || '').trim();

  if (!endpoint) {
    throw createPendingContractError('Deleting opportunity');
  }

  const response = await http.delete(`${endpoint}/${encodeURIComponent(safeId)}`);
  return { message: response?.data?.message || 'Opportunity deleted.' };
}
