import {
  clientApprovalFeedbackSchema,
  clientPaymentSubmissionSchema,
  clientSupportReplySchema,
  clientSupportTicketCreateSchema,
} from '@/features/clientPortal/schemas/clientCommercialSchemas';
import { http } from '@/services/api/http';

export const API_CONTRACT_PENDING_CODE = 'API_CONTRACT_PENDING';
export const DEFAULT_CLIENT_COMMERCIAL_PAGE_SIZE = 5;

const CLIENT_COMMERCIAL_ENV_KEYS = Object.freeze({
  quotations: 'VITE_CLIENT_QUOTATIONS_ENDPOINT',
  contracts: 'VITE_CLIENT_CONTRACTS_ENDPOINT',
  invoices: 'VITE_CLIENT_INVOICES_ENDPOINT',
  approvals: 'VITE_CLIENT_APPROVALS_ENDPOINT',
  support: 'VITE_CLIENT_SUPPORT_ENDPOINT',
});

const FORBIDDEN_INTERNAL_KEYS = new Set([
  'internalnotes',
  'staffnotes',
  'internalcomments',
  'internaldocuments',
  'privateemployeeinfo',
  'internalactivity',
  'staffonlynotes',
  'privatenotes',
  'internalsummary',
  'internalcost',
  'marginpercent',
  'costbreakdown',
  'employeephone',
  'employeepersonalemail',
  'assigneeprivatenotes',
]);

function readEnvValue(key) {
  const value = import.meta.env?.[key];
  return typeof value === 'string' ? value.trim().replace(/\/+$/, '') : '';
}

/**
 * Inspect configured Client Commercial / Approval / Support endpoints.
 * Never invents hardcoded production API paths.
 */
export function getClientCommercialConfig() {
  const quotationsEndpoint = readEnvValue(CLIENT_COMMERCIAL_ENV_KEYS.quotations);
  const contractsEndpoint = readEnvValue(CLIENT_COMMERCIAL_ENV_KEYS.contracts);
  const invoicesEndpoint = readEnvValue(CLIENT_COMMERCIAL_ENV_KEYS.invoices);
  const approvalsEndpoint = readEnvValue(CLIENT_COMMERCIAL_ENV_KEYS.approvals);
  const supportEndpoint = readEnvValue(CLIENT_COMMERCIAL_ENV_KEYS.support);

  return {
    quotationsEndpoint,
    contractsEndpoint,
    invoicesEndpoint,
    approvalsEndpoint,
    supportEndpoint,
    hasQuotationsContract: Boolean(quotationsEndpoint),
    hasContractsContract: Boolean(contractsEndpoint),
    hasInvoicesContract: Boolean(invoicesEndpoint),
    hasApprovalsContract: Boolean(approvalsEndpoint),
    hasSupportContract: Boolean(supportEndpoint),
  };
}

function createApiContractPendingError(moduleLabel, envVarName) {
  const error = new Error(
    `${API_CONTRACT_PENDING_CODE}: ${moduleLabel} endpoint is not configured (${envVarName}). Configure ${envVarName} to connect this module.`
  );
  error.status = null;
  error.code = API_CONTRACT_PENDING_CODE;
  error.envVar = envVarName;
  error.fieldErrors = null;
  error.isNetworkError = false;
  error.isUnauthorized = false;
  error.isForbidden = false;
  error.isSessionExpired = false;
  error.isConfigurationError = true;
  return error;
}

function createNotFoundError(entityLabel, id) {
  const error = new Error(`${entityLabel} record "${id}" was not found.`);
  error.status = 404;
  error.code = 'NOT_FOUND';
  error.fieldErrors = null;
  error.isNetworkError = false;
  error.isUnauthorized = false;
  error.isForbidden = false;
  error.isSessionExpired = false;
  error.isConfigurationError = false;
  return error;
}

function createUnsupportedCapabilityError(actionLabel) {
  const error = new Error(
    `${actionLabel} is unavailable because backend capability permission was not granted.`
  );
  error.status = 403;
  error.code = 'CAPABILITY_UNSUPPORTED';
  error.fieldErrors = null;
  error.isNetworkError = false;
  error.isUnauthorized = false;
  error.isForbidden = true;
  error.isSessionExpired = false;
  error.isConfigurationError = false;
  return error;
}

function toNullableNumber(value) {
  if (value === null || value === undefined || value === '') return null;
  const numeric = Number(value);
  return Number.isNaN(numeric) ? null : numeric;
}

/**
 * Determine whether an object is explicitly marked internal/staff-only.
 */
export function isClientVisibleRecord(record) {
  if (!record || typeof record !== 'object') return false;
  const visibility = String(record.visibility || '')
    .trim()
    .toUpperCase();
  if (visibility === 'INTERNAL_ONLY' || visibility === 'STAFF_ONLY' || visibility === 'PRIVATE') {
    return false;
  }
  const audience = String(record.audience || '')
    .trim()
    .toUpperCase();
  if (audience === 'INTERNAL' || audience === 'STAFF_ONLY') {
    return false;
  }
  const noteType = String(record.noteType || record.type || '')
    .trim()
    .toUpperCase();
  if (noteType === 'INTERNAL_NOTE' || noteType === 'STAFF_NOTE') {
    return false;
  }
  if (record.isInternal === true || record.internalOnly === true) {
    return false;
  }
  return true;
}

/**
 * Defense-in-depth recursive sanitizer stripping internal/staff-only keys and INTERNAL_ONLY entries.
 */
export function stripInternalClientCommercialFields(value) {
  if (Array.isArray(value)) {
    return value
      .filter((item) => (item && typeof item === 'object' ? isClientVisibleRecord(item) : true))
      .map(stripInternalClientCommercialFields);
  }
  if (!value || typeof value !== 'object') {
    return value;
  }
  if (!isClientVisibleRecord(value)) {
    return null;
  }

  const sanitized = {};
  for (const [key, entryValue] of Object.entries(value)) {
    if (FORBIDDEN_INTERNAL_KEYS.has(key.toLowerCase())) {
      continue;
    }
    sanitized[key] = stripInternalClientCommercialFields(entryValue);
  }
  return sanitized;
}

// ---------------------------------------------------------------------------
// Explicit Client-Visible Projections (Defense-in-Depth)
// ---------------------------------------------------------------------------

function normalizeDocumentMeta(rawDoc) {
  const safeDoc = stripInternalClientCommercialFields(rawDoc);
  if (!safeDoc || typeof safeDoc !== 'object') return null;
  return {
    fileName: String(safeDoc.fileName || safeDoc.name || ''),
    mimeType: String(safeDoc.mimeType || 'application/pdf'),
    fileSizeLabel: String(safeDoc.fileSizeLabel || safeDoc.sizeLabel || ''),
    downloadUrl: typeof safeDoc.downloadUrl === 'string' ? safeDoc.downloadUrl : null,
    previewSummary: String(safeDoc.previewSummary || ''),
  };
}

function normalizeCommercialLineItem(rawItem, index = 0) {
  const safeItem = stripInternalClientCommercialFields(rawItem);
  if (!safeItem || typeof safeItem !== 'object') return null;
  return {
    id: String(safeItem.id ?? `item-${index + 1}`),
    itemName: String(safeItem.itemName || safeItem.name || 'Line Item'),
    description: String(safeItem.description || ''),
    quantity: toNullableNumber(safeItem.quantity),
    unitPrice: toNullableNumber(safeItem.unitPrice),
    taxCode: String(safeItem.taxCode || ''),
    discountCode: String(safeItem.discountCode || ''),
    lineSubtotal: toNullableNumber(safeItem.lineSubtotal ?? safeItem.subtotal),
    lineDiscount: toNullableNumber(safeItem.lineDiscount ?? safeItem.discountAmount),
    lineTax: toNullableNumber(safeItem.lineTax ?? safeItem.taxAmount),
    lineTotal: toNullableNumber(safeItem.lineTotal ?? safeItem.total),
  };
}

function normalizeClientQuotation(raw) {
  const safe = stripInternalClientCommercialFields(raw);
  if (!safe || typeof safe !== 'object') return null;
  const rawCaps =
    safe.capabilities && typeof safe.capabilities === 'object' ? safe.capabilities : {};

  return {
    id: String(safe.id ?? ''),
    quotationNumber: String(safe.quotationNumber || safe.number || safe.id || '—'),
    version: Number(safe.version ?? 1) || 1,
    title: String(safe.title || safe.subject || 'Untitled Quotation'),
    projectName: String(safe.projectName || ''),
    organizationName: String(safe.organizationName || safe.clientName || ''),
    status: String(safe.status || 'SENT')
      .trim()
      .toUpperCase(),
    currency: String(safe.currency || 'INR')
      .trim()
      .toUpperCase(),
    subtotal: toNullableNumber(safe.subtotal),
    discountTotal: toNullableNumber(safe.discountTotal ?? safe.discounts),
    taxTotal: toNullableNumber(safe.taxTotal ?? safe.taxes),
    grandTotal: toNullableNumber(safe.grandTotal ?? safe.total),
    paymentStatus: String(safe.paymentStatus || 'NOT_INVOICED')
      .trim()
      .toUpperCase(),
    issueDate: safe.issueDate || null,
    validUntil: safe.validUntil || null,
    terms: String(safe.terms || ''),
    totalsSource:
      typeof safe.totalsSource === 'string' && safe.totalsSource.trim()
        ? safe.totalsSource
        : 'Backend authoritative',
    items: Array.isArray(safe.items)
      ? safe.items.map(normalizeCommercialLineItem).filter(Boolean)
      : [],
    document: normalizeDocumentMeta(safe.document),
    capabilities: {
      canPreview: Boolean(rawCaps.canPreview),
      canDownload: Boolean(rawCaps.canDownload),
      canPrint: Boolean(rawCaps.canPrint),
      canSubmitPayment: Boolean(
        rawCaps.canSubmitPayment ??
          (!['PAID', 'DRAFT', 'VOID', 'CANCELLED'].includes(
            String(safe.paymentStatus || safe.status || '').trim().toUpperCase()
          ) &&
            Number(safe.balanceDue ?? safe.balance ?? 0) > 0)
      ),
    },
  };
}

function normalizeClientContract(raw) {
  const safe = stripInternalClientCommercialFields(raw);
  if (!safe || typeof safe !== 'object') return null;
  const rawCaps =
    safe.capabilities && typeof safe.capabilities === 'object' ? safe.capabilities : {};

  return {
    id: String(safe.id ?? ''),
    contractNumber: String(safe.contractNumber || safe.number || safe.id || '—'),
    title: String(safe.title || 'Service Agreement'),
    contractType: String(safe.contractType || 'Master Services Agreement'),
    projectName: String(safe.projectName || ''),
    organizationName: String(safe.organizationName || safe.clientName || ''),
    status: String(safe.status || 'ACTIVE')
      .trim()
      .toUpperCase(),
    paymentStatus: String(safe.paymentStatus || 'CURRENT')
      .trim()
      .toUpperCase(),
    currency: String(safe.currency || 'INR')
      .trim()
      .toUpperCase(),
    contractValue: toNullableNumber(safe.contractValue ?? safe.totalValue),
    billedAmount: toNullableNumber(safe.billedAmount),
    remainingAmount: toNullableNumber(safe.remainingAmount ?? safe.balance),
    startDate: safe.startDate || null,
    endDate: safe.endDate || null,
    renewalPolicy: String(safe.renewalPolicy || 'Not specified'),
    clientVisibleSummary: String(safe.clientVisibleSummary || safe.summary || ''),
    totalsSource:
      typeof safe.totalsSource === 'string' && safe.totalsSource.trim()
        ? safe.totalsSource
        : 'Backend authoritative',
    document: normalizeDocumentMeta(safe.document),
    capabilities: {
      canPreview: Boolean(rawCaps.canPreview),
      canDownload: Boolean(rawCaps.canDownload),
      canPrint: Boolean(rawCaps.canPrint),
      canSubmitPayment: Boolean(
        rawCaps.canSubmitPayment ??
          (!['PAID', 'DRAFT', 'VOID', 'CANCELLED'].includes(
            String(safe.paymentStatus || safe.status || '').trim().toUpperCase()
          ) &&
            Number(safe.balanceDue ?? safe.balance ?? 0) > 0)
      ),
    },
  };
}

function normalizePaymentRecord(rawPayment, index = 0) {
  const safe = stripInternalClientCommercialFields(rawPayment);
  if (!safe || typeof safe !== 'object') return null;
  return {
    id: String(safe.id ?? `pay-${index + 1}`),
    receiptNumber: String(safe.receiptNumber || safe.reference || safe.id || '—'),
    referenceNumber: String(safe.referenceNumber || ''),
    paidAt: safe.paidAt || safe.date || null,
    amount: toNullableNumber(safe.amount),
    refundedAmount: toNullableNumber(safe.refundedAmount) ?? 0,
    currency: String(safe.currency || 'INR')
      .trim()
      .toUpperCase(),
    methodLabel: String(safe.methodLabel || safe.method || 'Recorded Payment'),
    gatewayProvider: safe.gatewayProvider || null,
    razorpayOrderId: safe.razorpayOrderId || null,
    razorpayPaymentId: safe.razorpayPaymentId || null,
    signatureVerified: Boolean(safe.signatureVerified),
    projectId: safe.projectId ?? null,
    projectCode: String(safe.projectCode || ''),
    projectName: String(safe.projectName || ''),
    invoiceNumber: String(safe.invoiceNumber || ''),
    status: String(safe.status || 'RECORDED')
      .trim()
      .toUpperCase(),
    notes: String(safe.notes || ''),
  };
}

function normalizeProjectPaymentBalance(raw) {
  const safe = stripInternalClientCommercialFields(raw);
  if (!safe || typeof safe !== 'object') return null;
  return {
    projectId: String(safe.projectId ?? ''),
    projectCode: String(safe.projectCode || ''),
    projectName: String(safe.projectName || 'Project'),
    organizationName: String(safe.organizationName || ''),
    status: String(safe.status || 'ACTIVE')
      .trim()
      .toUpperCase(),
    currency: String(safe.currency || 'INR')
      .trim()
      .toUpperCase(),
    budgetAmount: toNullableNumber(safe.budgetAmount),
    advancePaidAmount: toNullableNumber(safe.advancePaidAmount) ?? 0,
    invoicePaidAmount: toNullableNumber(safe.invoicePaidAmount) ?? 0,
    paidAmount: toNullableNumber(safe.paidAmount) ?? 0,
    remainingAmount: toNullableNumber(safe.remainingAmount),
    pendingVerificationAmount: toNullableNumber(safe.pendingVerificationAmount) ?? 0,
    actionUrl: typeof safe.actionUrl === 'string' ? safe.actionUrl : '',
  };
}

function normalizeCompanyPaymentDetails(raw) {
  if (!raw || typeof raw !== 'object') return null;
  return {
    companyName: String(raw.companyName || ''),
    beneficiaryName: String(raw.beneficiaryName || ''),
    bankName: String(raw.bankName || ''),
    accountNumber: String(raw.accountNumber || ''),
    ifscCode: String(raw.ifscCode || ''),
    upiId: String(raw.upiId || ''),
    instructions: String(raw.instructions || ''),
    supportEmail: String(raw.supportEmail || ''),
    supportPhone: String(raw.supportPhone || ''),
  };
}

function normalizeClientInvoice(raw) {
  const safe = stripInternalClientCommercialFields(raw);
  if (!safe || typeof safe !== 'object') return null;
  const rawCaps =
    safe.capabilities && typeof safe.capabilities === 'object' ? safe.capabilities : {};

  return {
    id: String(safe.id ?? ''),
    invoiceNumber: String(safe.invoiceNumber || safe.number || safe.id || '—'),
    title: String(safe.title || 'Project Invoice'),
    projectName: String(safe.projectName || ''),
    contractNumber: String(safe.contractNumber || ''),
    issueDate: safe.issueDate || null,
    dueDate: safe.dueDate || null,
    currency: String(safe.currency || 'INR')
      .trim()
      .toUpperCase(),
    subtotal: toNullableNumber(safe.subtotal),
    discountTotal: toNullableNumber(safe.discountTotal ?? safe.discounts),
    taxTotal: toNullableNumber(safe.taxTotal ?? safe.taxes),
    grandTotal: toNullableNumber(safe.grandTotal ?? safe.total),
    paidAmount: toNullableNumber(safe.paidAmount),
    balanceDue: toNullableNumber(safe.balanceDue ?? safe.balance),
    paymentStatus: String(safe.paymentStatus || safe.status || 'UNPAID')
      .trim()
      .toUpperCase(),
    totalsSource:
      typeof safe.totalsSource === 'string' && safe.totalsSource.trim()
        ? safe.totalsSource
        : 'Backend authoritative',
    items: Array.isArray(safe.items)
      ? safe.items.map(normalizeCommercialLineItem).filter(Boolean)
      : [],
    paymentRecords: Array.isArray(safe.paymentRecords)
      ? safe.paymentRecords.map(normalizePaymentRecord).filter(Boolean)
      : [],
    document: normalizeDocumentMeta(safe.document),
    capabilities: {
      canPreview: Boolean(rawCaps.canPreview),
      canDownload: Boolean(rawCaps.canDownload),
      canPrint: Boolean(rawCaps.canPrint),
      canSubmitPayment: Boolean(
        rawCaps.canSubmitPayment ??
          (!['PAID', 'DRAFT', 'VOID', 'CANCELLED'].includes(
            String(safe.paymentStatus || safe.status || '').trim().toUpperCase()
          ) &&
            Number(safe.balanceDue ?? safe.balance ?? 0) > 0)
      ),
    },
  };
}

function normalizeClientApproval(raw) {
  const safe = stripInternalClientCommercialFields(raw);
  if (!safe || typeof safe !== 'object') return null;
  const rawCaps =
    safe.capabilities && typeof safe.capabilities === 'object' ? safe.capabilities : {};
  const status = String(safe.status || 'PENDING')
    .trim()
    .toUpperCase();

  return {
    id: String(safe.id ?? ''),
    referenceCode: String(safe.referenceCode || safe.id || '—'),
    title: String(safe.title || 'Deliverable Approval Request'),
    category: String(safe.category || 'DELIVERABLE')
      .trim()
      .toUpperCase(),
    projectName: String(safe.projectName || ''),
    milestoneTitle: String(safe.milestoneTitle || ''),
    summary: String(safe.summary || ''),
    deliverables: Array.isArray(safe.deliverables)
      ? safe.deliverables.map((d) => String(d)).filter(Boolean)
      : [],
    status,
    requestedAt: safe.requestedAt || safe.createdAt || null,
    dueDate: safe.dueDate || null,
    decidedAt: safe.decidedAt || null,
    decidedBy: String(safe.decidedBy || ''),
    clientComment: String(safe.clientComment || safe.comment || ''),
    serverConfirmed: Boolean(safe.serverConfirmed ?? status !== 'PENDING'),
    capabilities: {
      canApprove: Boolean(rawCaps.canApprove),
      canRequestChanges: Boolean(rawCaps.canRequestChanges),
    },
  };
}

function normalizeSupportMessage(rawMsg, index = 0) {
  const safe = stripInternalClientCommercialFields(rawMsg);
  if (!safe || typeof safe !== 'object') return null;
  return {
    id: String(safe.id ?? `msg-${index + 1}`),
    senderName: String(safe.senderName || safe.authorName || 'Support Team'),
    senderRole: String(safe.senderRole || safe.authorRole || 'CLIENT')
      .trim()
      .toUpperCase(),
    message: String(safe.message || safe.body || ''),
    createdAt: safe.createdAt || safe.timestamp || null,
    visibility: 'CLIENT_VISIBLE',
  };
}

function normalizeClientSupportTicket(raw) {
  const safe = stripInternalClientCommercialFields(raw);
  if (!safe || typeof safe !== 'object') return null;
  const rawCaps =
    safe.capabilities && typeof safe.capabilities === 'object' ? safe.capabilities : {};
  const rawMessages = Array.isArray(safe.messages)
    ? safe.messages
    : Array.isArray(safe.thread)
      ? safe.thread
      : [];

  return {
    id: String(safe.id ?? ''),
    ticketNumber: String(safe.ticketNumber || safe.number || safe.id || '—'),
    subject: String(safe.subject || 'Support Request'),
    category: String(safe.category || 'General'),
    projectId: safe.projectId ? String(safe.projectId) : '',
    projectName: String(safe.projectName || ''),
    status: String(safe.status || 'OPEN')
      .trim()
      .toUpperCase(),
    priority: String(safe.priority || 'MEDIUM')
      .trim()
      .toUpperCase(),
    description: String(safe.description || ''),
    createdAt: safe.createdAt || null,
    updatedAt: safe.updatedAt || null,
    messages: rawMessages.map(normalizeSupportMessage).filter(Boolean),
    capabilities: {
      canReply: Boolean(rawCaps.canReply),
    },
  };
}

function extractListPayload(
  data,
  params = {},
  defaultPageSize = DEFAULT_CLIENT_COMMERCIAL_PAGE_SIZE
) {
  const safeData = stripInternalClientCommercialFields(data) || {};
  const rawList = Array.isArray(safeData)
    ? safeData
    : Array.isArray(safeData.items)
      ? safeData.items
      : Array.isArray(safeData.data)
        ? safeData.data
        : [];
  const safePage = Math.max(1, Number(params.page) || 1);
  const safePageSize = Math.max(1, Number(params.pageSize) || defaultPageSize);
  const totalItems =
    Number(safeData.totalItems ?? safeData.total ?? safeData.totalElements ?? rawList.length) ||
    rawList.length;
  const resolvedPageSize =
    Number(safeData.pageSize ?? safeData.size ?? safePageSize) || safePageSize;
  const totalPages =
    Number(safeData.totalPages) ||
    Math.max(1, Math.ceil(totalItems / Math.max(1, resolvedPageSize)));

  return {
    rawList,
    rawData: safeData,
    pagination: {
      page: Number(safeData.page ?? safePage) || safePage,
      pageSize: resolvedPageSize,
      totalItems,
      totalPages,
    },
  };
}

// ---------------------------------------------------------------------------
// 1. Quotations (Client-visible)
// ---------------------------------------------------------------------------

export async function listClientQuotations(params = {}) {
  const { quotationsEndpoint } = getClientCommercialConfig();
  const search = String(params.search || '')
    .trim()
    .toLowerCase();
  const status = String(params.status || 'ALL')
    .trim()
    .toUpperCase();

  if (quotationsEndpoint) {
    const response = await http.get(quotationsEndpoint, {
      params: {
        search: search || undefined,
        status: status !== 'ALL' ? status : undefined,
        page: params.page || 1,
        pageSize: params.pageSize || DEFAULT_CLIENT_COMMERCIAL_PAGE_SIZE,
      },
    });
    const { rawList, pagination } = extractListPayload(response?.data, params);
    return {
      items: rawList.map(normalizeClientQuotation).filter(Boolean),
      pagination,
      mode: 'api',
    };
  }

  throw createApiContractPendingError('Client Quotations', CLIENT_COMMERCIAL_ENV_KEYS.quotations);
}

// ---------------------------------------------------------------------------
// 2. Contracts (Client-visible)
// ---------------------------------------------------------------------------

export async function listClientContracts(params = {}) {
  const { contractsEndpoint } = getClientCommercialConfig();
  const search = String(params.search || '')
    .trim()
    .toLowerCase();
  const status = String(params.status || 'ALL')
    .trim()
    .toUpperCase();

  if (contractsEndpoint) {
    const response = await http.get(contractsEndpoint, {
      params: {
        search: search || undefined,
        status: status !== 'ALL' ? status : undefined,
        page: params.page || 1,
        pageSize: params.pageSize || DEFAULT_CLIENT_COMMERCIAL_PAGE_SIZE,
      },
    });
    const { rawList, pagination } = extractListPayload(response?.data, params);
    return {
      items: rawList.map(normalizeClientContract).filter(Boolean),
      pagination,
      mode: 'api',
    };
  }

  throw createApiContractPendingError('Client Contracts', CLIENT_COMMERCIAL_ENV_KEYS.contracts);
}

// ---------------------------------------------------------------------------
// 3. Invoices & Payment Status (Client-visible, backend-calculated totals)
// ---------------------------------------------------------------------------

export async function listClientInvoices(params = {}) {
  const { invoicesEndpoint } = getClientCommercialConfig();
  const search = String(params.search || '')
    .trim()
    .toLowerCase();
  const paymentStatus = String(params.paymentStatus || 'ALL')
    .trim()
    .toUpperCase();

  if (invoicesEndpoint) {
    const response = await http.get(invoicesEndpoint, {
      params: {
        search: search || undefined,
        paymentStatus: paymentStatus !== 'ALL' ? paymentStatus : undefined,
        page: params.page || 1,
        pageSize: params.pageSize || DEFAULT_CLIENT_COMMERCIAL_PAGE_SIZE,
      },
    });
    const { rawList, rawData, pagination } = extractListPayload(response?.data, params);
    return {
      items: rawList.map(normalizeClientInvoice).filter(Boolean),
      summary: rawData.summary && typeof rawData.summary === 'object' ? rawData.summary : null,
      paymentDetails: normalizeCompanyPaymentDetails(rawData.paymentDetails),
      payments: Array.isArray(rawData.payments)
        ? rawData.payments.map(normalizePaymentRecord).filter(Boolean)
        : [],
      projectBalances: Array.isArray(rawData.projectBalances)
        ? rawData.projectBalances.map(normalizeProjectPaymentBalance).filter(Boolean)
        : [],
      pagination,
      mode: 'api',
    };
  }

  throw createApiContractPendingError('Client Invoices', CLIENT_COMMERCIAL_ENV_KEYS.invoices);
}

/**
 * Submit a client payment reference (UTR/UPI/bank transfer) for an open invoice.
 */
export async function submitClientInvoicePayment({ invoiceId, payload }) {
  const { invoicesEndpoint } = getClientCommercialConfig();
  if (!invoicesEndpoint) {
    throw createApiContractPendingError('Client Invoices', CLIENT_COMMERCIAL_ENV_KEYS.invoices);
  }

  const parsed = clientPaymentSubmissionSchema.parse(payload);
  const requestBody = {
    amount: parsed.amount,
    paymentMethodLabel: parsed.paymentMethodLabel,
    referenceNumber: parsed.referenceNumber,
    notes: parsed.notes,
  };
  if (parsed.projectId !== undefined) {
    requestBody.projectId = parsed.projectId;
  }
  const targetUrl = invoiceId
    ? `${invoicesEndpoint}/${encodeURIComponent(String(invoiceId).trim())}/payments`
    : invoicesEndpoint.replace(/\/invoices\/?$/, '/payments');
  const response = await http.post(targetUrl, requestBody);
  const rawData = stripInternalClientCommercialFields(response?.data) || {};
  const rawItem = rawData.item || rawData.data || rawData;
  return {
    item: normalizePaymentRecord(rawItem),
    message: rawData.message || 'Payment reference submitted for finance verification.',
  };
}

/**
 * Capability-gated print/download action for commercial documents (quotations, contracts, invoices).
 */
export async function requestCommercialDocumentAction({
  entityType,
  record,
  actionType = 'download',
}) {
  const safeAction = actionType === 'print' ? 'print' : 'download';
  const capabilities = record?.capabilities || {};
  const allowed =
    safeAction === 'print' ? Boolean(capabilities.canPrint) : Boolean(capabilities.canDownload);

  if (!allowed) {
    throw createUnsupportedCapabilityError(`${entityType || 'Document'} ${safeAction}`);
  }

  const config = getClientCommercialConfig();
  const endpointByType = {
    quotation: config.quotationsEndpoint,
    contract: config.contractsEndpoint,
    invoice: config.invoicesEndpoint,
  };
  const envKeyByType = {
    quotation: CLIENT_COMMERCIAL_ENV_KEYS.quotations,
    contract: CLIENT_COMMERCIAL_ENV_KEYS.contracts,
    invoice: CLIENT_COMMERCIAL_ENV_KEYS.invoices,
  };

  const endpoint = endpointByType[entityType] || '';
  const envKey = envKeyByType[entityType] || CLIENT_COMMERCIAL_ENV_KEYS.invoices;
  const fallbackName =
    record?.document?.fileName ||
    `${record?.quotationNumber || record?.contractNumber || record?.invoiceNumber || record?.id || 'document'}.pdf`;

  if (endpoint) {
    if (safeAction === 'download' && record?.document?.downloadUrl) {
      return {
        url: record.document.downloadUrl,
        fileName: fallbackName,
        actionType: safeAction,
        mode: 'api',
      };
    }
    const response = await http.get(`${endpoint}/${encodeURIComponent(record.id)}/${safeAction}`);
    const data = stripInternalClientCommercialFields(response?.data) || {};
    return {
      url: data.downloadUrl || data.url || null,
      fileName: data.fileName || fallbackName,
      actionType: safeAction,
      mode: 'api',
    };
  }

  throw createApiContractPendingError(`Client ${entityType || 'Commercial'}`, envKey);
}

// ---------------------------------------------------------------------------
// 4. Approvals & Feedback (Server-confirmed mutations)
// ---------------------------------------------------------------------------

export async function listClientApprovals(params = {}) {
  const { approvalsEndpoint } = getClientCommercialConfig();
  const search = String(params.search || '')
    .trim()
    .toLowerCase();
  const status = String(params.status || 'ALL')
    .trim()
    .toUpperCase();

  if (approvalsEndpoint) {
    const response = await http.get(approvalsEndpoint, {
      params: {
        search: search || undefined,
        status: status !== 'ALL' ? status : undefined,
        page: params.page || 1,
        pageSize: params.pageSize || DEFAULT_CLIENT_COMMERCIAL_PAGE_SIZE,
      },
    });
    const { rawList, pagination } = extractListPayload(response?.data, params);
    return {
      items: rawList.map(normalizeClientApproval).filter(Boolean),
      pagination,
      mode: 'api',
    };
  }

  throw createApiContractPendingError('Client Approvals', CLIENT_COMMERCIAL_ENV_KEYS.approvals);
}

export async function submitClientApprovalDecision({ id, decision, comment = '' }) {
  const safeId = String(id || '').trim();
  if (!safeId) throw createNotFoundError('Approval', safeId);

  const parsed = clientApprovalFeedbackSchema.parse({ decision, comment });
  const { approvalsEndpoint } = getClientCommercialConfig();

  if (approvalsEndpoint) {
    const response = await http.post(
      `${approvalsEndpoint}/${encodeURIComponent(safeId)}/decision`,
      parsed
    );
    const data = stripInternalClientCommercialFields(response?.data) || {};
    const rawItem = data.item || data.data || data;
    return {
      item: normalizeClientApproval(rawItem),
      serverConfirmed: true,
      message:
        typeof data.message === 'string' && data.message
          ? data.message
          : `Server confirmed ${parsed.decision === 'APPROVED' ? 'approval' : 'change request'}.`,
      mode: 'api',
    };
  }

  throw createApiContractPendingError('Client Approvals', CLIENT_COMMERCIAL_ENV_KEYS.approvals);
}

// ---------------------------------------------------------------------------
// 5. Support Tickets (Client-visible create / list / detail / reply)
// ---------------------------------------------------------------------------

export async function listClientSupportTickets(params = {}) {
  const { supportEndpoint } = getClientCommercialConfig();
  const search = String(params.search || '')
    .trim()
    .toLowerCase();
  const status = String(params.status || 'ALL')
    .trim()
    .toUpperCase();
  const priority = String(params.priority || 'ALL')
    .trim()
    .toUpperCase();

  if (supportEndpoint) {
    const response = await http.get(supportEndpoint, {
      params: {
        search: search || undefined,
        status: status !== 'ALL' ? status : undefined,
        priority: priority !== 'ALL' ? priority : undefined,
        page: params.page || 1,
        pageSize: params.pageSize || DEFAULT_CLIENT_COMMERCIAL_PAGE_SIZE,
      },
    });
    const { rawList, rawData, pagination } = extractListPayload(response?.data, params);
    return {
      items: rawList.map(normalizeClientSupportTicket).filter(Boolean),
      capabilities: {
        canCreate: Boolean(rawData.capabilities?.canCreate ?? true),
      },
      pagination,
      mode: 'api',
    };
  }

  throw createApiContractPendingError('Client Support Tickets', CLIENT_COMMERCIAL_ENV_KEYS.support);
}

export async function getClientSupportTicket(id) {
  const safeId = String(id || '').trim();
  if (!safeId) throw createNotFoundError('Support Ticket', safeId);

  const { supportEndpoint } = getClientCommercialConfig();

  if (supportEndpoint) {
    const response = await http.get(`${supportEndpoint}/${encodeURIComponent(safeId)}`);
    const data = stripInternalClientCommercialFields(response?.data) || {};
    const rawItem = data.item || data.data || data;
    if (!rawItem || !rawItem.id) throw createNotFoundError('Support Ticket', safeId);
    const normalized = normalizeClientSupportTicket({
      ...rawItem,
      messages: Array.isArray(data.messages) ? data.messages : rawItem.messages,
      capabilities: data.capabilities || rawItem.capabilities,
    });
    return {
      item: normalized,
      mode: 'api',
    };
  }

  throw createApiContractPendingError(
    'Client Support Ticket Detail',
    CLIENT_COMMERCIAL_ENV_KEYS.support
  );
}

export async function createClientSupportTicket(payload) {
  const parsed = clientSupportTicketCreateSchema.parse(payload);
  const { supportEndpoint } = getClientCommercialConfig();

  if (supportEndpoint) {
    const requestBody = {
      subject: parsed.subject,
      priority: parsed.priority,
      description: parsed.description,
      ...(parsed.category ? { category: parsed.category } : {}),
      ...(parsed.projectId ? { projectId: parsed.projectId } : {}),
    };
    const response = await http.post(supportEndpoint, requestBody);
    const data = stripInternalClientCommercialFields(response?.data) || {};
    const rawItem = data.item || data.data || data;
    return {
      item: normalizeClientSupportTicket(rawItem),
      mode: 'api',
    };
  }

  throw createApiContractPendingError('Client Support Tickets', CLIENT_COMMERCIAL_ENV_KEYS.support);
}

export async function replyToClientSupportTicket({ id, message }) {
  const safeId = String(id || '').trim();
  if (!safeId) throw createNotFoundError('Support Ticket', safeId);

  const parsed = clientSupportReplySchema.parse({ message });
  const { supportEndpoint } = getClientCommercialConfig();

  if (supportEndpoint) {
    const response = await http.post(
      `${supportEndpoint}/${encodeURIComponent(safeId)}/replies`,
      parsed
    );
    const data = stripInternalClientCommercialFields(response?.data) || {};
    const rawItem = data.item || data.data || data;
    return {
      item: rawItem?.id ? normalizeClientSupportTicket(rawItem) : null,
      reply: data.reply ? normalizeSupportMessage(data.reply) : null,
      mode: 'api',
    };
  }

  throw createApiContractPendingError(
    'Client Support Ticket Reply',
    CLIENT_COMMERCIAL_ENV_KEYS.support
  );
}
