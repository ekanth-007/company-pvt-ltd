import { QUOTATION_STATUSES } from '@/features/sales/constants/salesVocabulary';
import { http } from '@/services/api/http';

export const API_CONTRACT_PENDING_CODE = 'API_CONTRACT_PENDING';
export const DEFAULT_SALES_PAGE_SIZE = 5;

function readEnvValue(key) {
  const value = import.meta.env?.[key];
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * Read Sales & Quotations API endpoint from Vite env.
 * Never invents or falls back to unapproved production API paths.
 */
export function getSalesServiceConfig() {
  const endpoint = readEnvValue('VITE_SALES_QUOTATIONS_ENDPOINT').replace(/\/+$/, '');

  return {
    endpoint,
    isConfigured: Boolean(endpoint),
  };
}

function createPendingContractError(actionLabel) {
  const error = new Error(
    `${actionLabel} is unavailable because the backend Sales & Quotations API contract is pending (VITE_SALES_QUOTATIONS_ENDPOINT is not configured).`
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

function createNotFoundError(message = 'Quotation not found.') {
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

function toNullableNumber(val) {
  if (val === null || val === undefined || val === '') return null;
  const num = Number(val);
  return Number.isNaN(num) ? null : num;
}

function normalizeLineItem(raw, index = 0) {
  if (!raw || typeof raw !== 'object') return null;
  return {
    id: String(raw.id ?? `item-${index + 1}`),
    itemName: String(raw.itemName || raw.name || 'Line Item'),
    description: String(raw.description || ''),
    quantity: toNullableNumber(raw.quantity) ?? 0,
    unitPriceInput: toNullableNumber(raw.unitPriceInput ?? raw.unitPrice),
    unitPrice: toNullableNumber(raw.unitPrice ?? raw.unitPriceInput),
    rateRef: String(raw.rateRef || ''),
    taxCode: String(raw.taxCode || ''),
    discountCode: String(raw.discountCode || ''),
    lineSubtotal: toNullableNumber(raw.lineSubtotal ?? raw.subtotal),
    lineDiscount: toNullableNumber(raw.lineDiscount ?? raw.discountAmount ?? raw.discounts),
    lineTax: toNullableNumber(raw.lineTax ?? raw.taxAmount ?? raw.taxes),
    lineTotal: toNullableNumber(raw.lineTotal ?? raw.total),
  };
}

function normalizeVersionEntry(raw, index = 0) {
  if (!raw || typeof raw !== 'object') return null;
  return {
    version: Number(raw.version ?? index + 1) || index + 1,
    status: String(raw.status || 'DRAFT')
      .trim()
      .toUpperCase(),
    action: String(raw.action || raw.event || 'UPDATED')
      .trim()
      .toUpperCase(),
    actor: String(raw.actor || raw.changedBy || 'System'),
    timestamp: raw.timestamp || raw.changedAt || raw.createdAt || null,
    note: String(raw.note || raw.comment || ''),
    grandTotal: toNullableNumber(raw.grandTotal ?? raw.total),
    currency: String(raw.currency || 'INR')
      .trim()
      .toUpperCase(),
  };
}

function normalizeQuotation(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const rawStatus = String(raw.status || 'DRAFT')
    .trim()
    .toUpperCase();
  const status = QUOTATION_STATUSES.includes(rawStatus) ? rawStatus : rawStatus || 'DRAFT';

  return {
    id: String(raw.id ?? ''),
    quotationNumber: String(raw.quotationNumber || raw.number || raw.id || '—'),
    version: Number(raw.version ?? 1) || 1,
    title: String(raw.title || raw.subject || 'Untitled Quotation'),
    clientId: raw.clientId
      ? String(raw.clientId)
      : raw.organizationId
        ? String(raw.organizationId)
        : '',
    clientName: String(raw.clientName || raw.organizationName || raw.client?.name || '—'),
    contactName: String(raw.contactName || raw.contact?.name || ''),
    contactEmail: String(raw.contactEmail || raw.contact?.email || ''),
    opportunityId: raw.opportunityId ? String(raw.opportunityId) : '',
    status,
    currency: String(raw.currency || 'INR')
      .trim()
      .toUpperCase(),
    subtotal: toNullableNumber(raw.subtotal),
    discountTotal: toNullableNumber(raw.discountTotal ?? raw.discounts),
    taxTotal: toNullableNumber(raw.taxTotal ?? raw.taxes),
    grandTotal: toNullableNumber(raw.grandTotal ?? raw.total),
    balance: toNullableNumber(raw.balance),
    paymentStatus: String(raw.paymentStatus || 'NOT_INVOICED')
      .trim()
      .toUpperCase(),
    issueDate: raw.issueDate || null,
    validUntil: raw.validUntil || null,
    terms: String(raw.terms || ''),
    internalNotes: String(raw.internalNotes || ''),
    ownerName: String(raw.ownerName || raw.owner?.name || 'Unassigned'),
    items: Array.isArray(raw.items) ? raw.items.map(normalizeLineItem).filter(Boolean) : [],
    versionHistory: Array.isArray(raw.versionHistory)
      ? raw.versionHistory.map(normalizeVersionEntry).filter(Boolean)
      : [],
    totalsSource: typeof raw.totalsSource === 'string' ? raw.totalsSource : 'Backend authoritative',
    createdAt: raw.createdAt || null,
    updatedAt: raw.updatedAt || null,
  };
}

function normalizeCapabilities(rawCapabilities, fallback = false) {
  const cap = rawCapabilities && typeof rawCapabilities === 'object' ? rawCapabilities : {};
  return {
    canCreate: Boolean(cap.canCreate ?? fallback),
    canEdit: Boolean(cap.canEdit ?? fallback),
    canSubmitForApproval: Boolean(cap.canSubmitForApproval ?? fallback),
    canApprove: Boolean(cap.canApprove ?? fallback),
    canReject: Boolean(cap.canReject ?? cap.canApprove ?? fallback),
    canSend: Boolean(cap.canSend ?? fallback),
    hasVersionHistory: Boolean(cap.hasVersionHistory ?? fallback),
  };
}

/**
 * Fetch paginated/filtered quotations list.
 */
export async function listQuotations({
  search = '',
  status = 'ALL',
  page = 1,
  pageSize = DEFAULT_SALES_PAGE_SIZE,
  sortBy = 'updatedAt',
  sortDir = 'desc',
} = {}) {
  const { endpoint } = getSalesServiceConfig();
  if (!endpoint) {
    throw createPendingContractError('Loading quotations');
  }

  const normalizedStatus = String(status || 'ALL')
    .trim()
    .toUpperCase();
  const safePage = Math.max(1, Number(page) || 1);
  const safePageSize = Math.max(1, Number(pageSize) || DEFAULT_SALES_PAGE_SIZE);
  const trimmedSearch = String(search || '').trim();

  const response = await http.get(endpoint, {
    params: {
      search: trimmedSearch || undefined,
      status: normalizedStatus !== 'ALL' ? normalizedStatus : undefined,
      page: safePage,
      pageSize: safePageSize,
      sortBy: sortBy || undefined,
      sortDir: sortDir || undefined,
    },
  });
  const data = response?.data || {};
  const rawList = Array.isArray(data)
    ? data
    : Array.isArray(data.items)
      ? data.items
      : Array.isArray(data.quotations)
        ? data.quotations
        : Array.isArray(data.data)
          ? data.data
          : [];

  const items = rawList.map(normalizeQuotation).filter(Boolean);
  const total = Number(data.totalItems ?? data.total ?? data.totalElements ?? items.length) || items.length;
  const resolvedPageSize = Number(data.pageSize ?? data.size ?? safePageSize) || safePageSize;
  const totalPages =
    Number(data.totalPages) || Math.max(1, Math.ceil(total / Math.max(1, resolvedPageSize)));

  return {
    items,
    pagination: {
      page: Number(data.page ?? safePage) || safePage,
      pageSize: resolvedPageSize,
      totalItems: total,
      totalPages,
    },
    capabilities: normalizeCapabilities(data.capabilities, false),
    mode: 'api',
  };
}

/**
 * Fetch a single quotation detail record by ID.
 */
export async function getQuotationById(id) {
  const { endpoint } = getSalesServiceConfig();
  const safeId = String(id || '').trim();

  if (!safeId) {
    throw createNotFoundError('Quotation ID is required.');
  }
  if (!endpoint) {
    throw createPendingContractError('Loading quotation detail');
  }

  const response = await http.get(`${endpoint}/${encodeURIComponent(safeId)}`);
  const data = response?.data || {};
  const candidate =
    data.item && typeof data.item === 'object'
      ? data.item
      : data.quotation && typeof data.quotation === 'object'
        ? data.quotation
        : data.data && typeof data.data === 'object' && !Array.isArray(data.data)
          ? data.data
          : data;

  const item = normalizeQuotation(candidate);
  if (!item || !item.id) {
    throw createNotFoundError();
  }

  return {
    item,
    capabilities: normalizeCapabilities(data.capabilities ?? candidate.capabilities, false),
    mode: 'api',
  };
}

/**
 * Fetch quotation version and status history when capabilities.hasVersionHistory is supported.
 */
export async function getQuotationVersionHistory(id) {
  const { endpoint } = getSalesServiceConfig();
  const safeId = String(id || '').trim();

  if (!safeId) {
    throw createNotFoundError('Quotation ID is required.');
  }
  if (!endpoint) {
    throw createPendingContractError('Loading quotation version history');
  }

  const response = await http.get(`${endpoint}/${encodeURIComponent(safeId)}/versions`);
  const data = response?.data || {};
  const rawList = Array.isArray(data)
    ? data
    : Array.isArray(data.items)
      ? data.items
      : Array.isArray(data.versions)
        ? data.versions
        : Array.isArray(data.history)
          ? data.history
          : [];

  return {
    items: rawList.map(normalizeVersionEntry).filter(Boolean),
    mode: 'api',
  };
}

/**
 * Create a new quotation by submitting input metadata and line-item inputs to backend.
 */
export async function createQuotation(payload) {
  const { endpoint } = getSalesServiceConfig();
  if (!endpoint) {
    throw createPendingContractError('Creating a quotation');
  }

  const response = await http.post(endpoint, payload);
  const data = response?.data || {};
  const candidate = data.item || data.quotation || data.data || data;
  return {
    item: normalizeQuotation(candidate),
    capabilities: normalizeCapabilities(data.capabilities ?? candidate?.capabilities, false),
    mode: 'api',
  };
}

/**
 * Update an existing quotation and receive recalculated totals from backend.
 */
export async function updateQuotation({ id, payload, ...rest }) {
  const { endpoint } = getSalesServiceConfig();
  const safeId = String(id || '').trim();
  const body = payload || rest;

  if (!safeId) {
    throw createNotFoundError('Quotation ID is required.');
  }
  if (!endpoint) {
    throw createPendingContractError('Updating quotation');
  }

  const response = await http.put(`${endpoint}/${encodeURIComponent(safeId)}`, body);
  const data = response?.data || {};
  const candidate = data.item || data.quotation || data.data || data;
  return {
    item: normalizeQuotation(candidate),
    capabilities: normalizeCapabilities(data.capabilities ?? candidate?.capabilities, false),
    mode: 'api',
  };
}

/**
 * Submit a DRAFT quotation for internal approval.
 */
export async function submitQuotationForApproval({ id, comment = '' }) {
  const { endpoint } = getSalesServiceConfig();
  const safeId = String(id || '').trim();

  if (!endpoint) {
    throw createPendingContractError('Submitting quotation for approval');
  }

  const response = await http.post(`${endpoint}/${encodeURIComponent(safeId)}/submit-approval`, {
    comment: String(comment || '').trim() || undefined,
  });
  const data = response?.data || {};
  const candidate = data.item || data.quotation || data.data || data;
  return {
    item: normalizeQuotation(candidate),
    capabilities: normalizeCapabilities(data.capabilities ?? candidate?.capabilities, false),
    mode: 'api',
  };
}

/**
 * Approve a quotation when capabilities.canApprove is permitted by backend.
 */
export async function approveQuotation({ id, comment = '' }) {
  const { endpoint } = getSalesServiceConfig();
  const safeId = String(id || '').trim();

  if (!endpoint) {
    throw createPendingContractError('Approving quotation');
  }

  const response = await http.post(`${endpoint}/${encodeURIComponent(safeId)}/approve`, {
    comment: String(comment || '').trim() || undefined,
  });
  const data = response?.data || {};
  const candidate = data.item || data.quotation || data.data || data;
  return {
    item: normalizeQuotation(candidate),
    capabilities: normalizeCapabilities(data.capabilities ?? candidate?.capabilities, false),
    mode: 'api',
  };
}

/**
 * Reject a pending or sent quotation when permitted by backend.
 */
export async function rejectQuotation({ id, comment = '' }) {
  const { endpoint } = getSalesServiceConfig();
  const safeId = String(id || '').trim();

  if (!endpoint) {
    throw createPendingContractError('Rejecting quotation');
  }

  const response = await http.post(`${endpoint}/${encodeURIComponent(safeId)}/reject`, {
    comment: String(comment || '').trim() || undefined,
  });
  const data = response?.data || {};
  const candidate = data.item || data.quotation || data.data || data;
  return {
    item: normalizeQuotation(candidate),
    capabilities: normalizeCapabilities(data.capabilities ?? candidate?.capabilities, false),
    mode: 'api',
  };
}

/**
 * Send or share an approved quotation when capabilities.canSend is permitted by backend.
 */
export async function sendQuotation({ id, recipientEmail = '', message = '' }) {
  const { endpoint } = getSalesServiceConfig();
  const safeId = String(id || '').trim();

  if (!endpoint) {
    throw createPendingContractError('Sending quotation');
  }

  const response = await http.post(`${endpoint}/${encodeURIComponent(safeId)}/send`, {
    recipientEmail: String(recipientEmail || '').trim() || undefined,
    message: String(message || '').trim() || undefined,
  });
  const data = response?.data || {};
  const candidate = data.item || data.quotation || data.data || data;
  return {
    item: normalizeQuotation(candidate),
    capabilities: normalizeCapabilities(data.capabilities ?? candidate?.capabilities, false),
    mode: 'api',
  };
}

export async function deleteQuotation(id) {
  const { endpoint } = getSalesServiceConfig();
  const safeId = String(id || '').trim();

  if (!endpoint) {
    throw createPendingContractError('Deleting quotation');
  }

  const response = await http.delete(`${endpoint}/${encodeURIComponent(safeId)}`);
  return { message: response?.data?.message || 'Quotation deleted.' };
}
