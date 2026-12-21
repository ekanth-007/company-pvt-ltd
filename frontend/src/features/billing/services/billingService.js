import { http } from '@/services/api/http';

export const API_CONTRACT_PENDING_CODE = 'API_CONTRACT_PENDING';
export const DEFAULT_BILLING_PAGE_SIZE = 5;

const BILLING_ENV_KEYS = Object.freeze({
  invoices: 'VITE_BILLING_INVOICES_ENDPOINT',
  payments: 'VITE_BILLING_PAYMENTS_ENDPOINT',
});

export const INVOICE_PAYMENT_STATUSES = Object.freeze([
  'PAID',
  'PARTIALLY_PAID',
  'UNPAID',
  'OVERDUE',
  'DRAFT',
  'VOID',
]);

export const PAYMENT_RECORD_STATUSES = Object.freeze([
  'PENDING_VERIFICATION',
  'SETTLED',
  'RECONCILED',
  'PENDING',
  'REJECTED',
  'FAILED',
  'REFUNDED',
]);

const INVOICE_PAYMENT_STATUS_META = Object.freeze({
  PAID: { value: 'PAID', label: 'Paid', variant: 'success' },
  PARTIALLY_PAID: { value: 'PARTIALLY_PAID', label: 'Partially Paid', variant: 'info' },
  PARTIAL: { value: 'PARTIAL', label: 'Partially Paid', variant: 'info' },
  UNPAID: { value: 'UNPAID', label: 'Unpaid', variant: 'warning' },
  PENDING: { value: 'PENDING', label: 'Pending', variant: 'warning' },
  OVERDUE: { value: 'OVERDUE', label: 'Overdue', variant: 'danger' },
  DRAFT: { value: 'DRAFT', label: 'Draft', variant: 'neutral' },
  VOID: { value: 'VOID', label: 'Void', variant: 'neutral' },
});

const PAYMENT_RECORD_STATUS_META = Object.freeze({
  PENDING_VERIFICATION: {
    value: 'PENDING_VERIFICATION',
    label: 'Pending Verification',
    variant: 'warning',
  },
  SETTLED: { value: 'SETTLED', label: 'Settled', variant: 'success' },
  RECONCILED: { value: 'RECONCILED', label: 'Reconciled', variant: 'success' },
  RECORDED: { value: 'RECORDED', label: 'Recorded', variant: 'info' },
  PENDING: { value: 'PENDING', label: 'Pending', variant: 'warning' },
  REJECTED: { value: 'REJECTED', label: 'Rejected', variant: 'danger' },
  FAILED: { value: 'FAILED', label: 'Failed', variant: 'danger' },
  PARTIALLY_REFUNDED: { value: 'PARTIALLY_REFUNDED', label: 'Partially Refunded', variant: 'info' },
  REFUNDED: { value: 'REFUNDED', label: 'Refunded', variant: 'neutral' },
});

export function getInvoicePaymentStatusMeta(status) {
  const key = String(status || '')
    .trim()
    .toUpperCase();
  return (
    INVOICE_PAYMENT_STATUS_META[key] || {
      value: key || 'UNKNOWN',
      label: key || 'Unspecified',
      variant: 'neutral',
    }
  );
}

export function getPaymentRecordStatusMeta(status) {
  const key = String(status || '')
    .trim()
    .toUpperCase();
  return (
    PAYMENT_RECORD_STATUS_META[key] || {
      value: key || 'UNKNOWN',
      label: key || 'Unspecified',
      variant: 'neutral',
    }
  );
}

function readEnvValue(key) {
  const value = import.meta.env?.[key];
  return typeof value === 'string' ? value.trim().replace(/\/+$/, '') : '';
}

/**
 * Inspect configured Billing endpoints.
 * Never invents hardcoded production API paths.
 */
export function getBillingConfig() {
  const invoicesEndpoint = readEnvValue(BILLING_ENV_KEYS.invoices);
  const paymentsEndpoint = readEnvValue(BILLING_ENV_KEYS.payments);

  return {
    invoicesEndpoint,
    paymentsEndpoint,
    hasInvoicesContract: Boolean(invoicesEndpoint),
    hasPaymentsContract: Boolean(paymentsEndpoint),
  };
}

function createApiContractPendingError(moduleLabel, envVarName) {
  const error = new Error(
    `${API_CONTRACT_PENDING_CODE}: ${moduleLabel} endpoint is not configured (${envVarName}). Configure ${envVarName}.`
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
  const error = new Error(`${entityLabel} "${id}" was not found.`);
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

function normalizeInvoiceLineItem(rawItem, index = 0) {
  if (!rawItem || typeof rawItem !== 'object') return null;
  return {
    id: String(rawItem.id ?? `ili-${index + 1}`),
    itemName: String(rawItem.itemName || rawItem.name || 'Line Item'),
    description: String(rawItem.description || ''),
    quantity: toNullableNumber(rawItem.quantity),
    unitPrice: toNullableNumber(rawItem.unitPrice),
    taxCode: String(rawItem.taxCode || ''),
    discountCode: String(rawItem.discountCode || ''),
    lineSubtotal: toNullableNumber(rawItem.lineSubtotal ?? rawItem.subtotal),
    lineDiscount: toNullableNumber(rawItem.lineDiscount ?? rawItem.discountAmount),
    lineTax: toNullableNumber(rawItem.lineTax ?? rawItem.taxAmount),
    lineTotal: toNullableNumber(rawItem.lineTotal ?? rawItem.total),
  };
}

function normalizeDocumentMeta(rawDoc) {
  if (!rawDoc || typeof rawDoc !== 'object') return null;
  return {
    fileName: String(rawDoc.fileName || rawDoc.name || ''),
    mimeType: String(rawDoc.mimeType || 'application/pdf'),
    fileSizeLabel: String(rawDoc.fileSizeLabel || rawDoc.sizeLabel || ''),
    downloadUrl: typeof rawDoc.downloadUrl === 'string' ? rawDoc.downloadUrl : null,
  };
}

/**
 * Normalize a backend payment record and receipt metadata.
 * Never collects or maps payment card numbers, CVV, or expiry values.
 */
export function normalizePaymentRecord(rawPayment, index = 0) {
  if (!rawPayment || typeof rawPayment !== 'object') return null;
  const rawCaps =
    rawPayment.capabilities && typeof rawPayment.capabilities === 'object'
      ? rawPayment.capabilities
      : {};

  return {
    id: String(rawPayment.id ?? `pay-${index + 1}`),
    receiptNumber: String(
      rawPayment.receiptNumber || rawPayment.referenceNumber || rawPayment.id || '—'
    ),
    referenceNumber: String(rawPayment.referenceNumber || rawPayment.transactionRef || ''),
    invoiceId: String(rawPayment.invoiceId || ''),
    invoiceNumber: String(rawPayment.invoiceNumber || ''),
    clientName: String(rawPayment.clientName || rawPayment.organizationName || ''),
    projectName: String(rawPayment.projectName || ''),
    paidAt: rawPayment.paidAt || rawPayment.paymentDate || null,
    amount: toNullableNumber(rawPayment.amount),
    currency: String(rawPayment.currency || 'INR')
      .trim()
      .toUpperCase(),
    paymentMethodLabel: String(
      rawPayment.paymentMethodLabel ||
        rawPayment.methodLabel ||
        rawPayment.method ||
        'Bank Transfer'
    ),
    status: String(rawPayment.status || 'SETTLED')
      .trim()
      .toUpperCase(),
    receiptIssuedAt: rawPayment.receiptIssuedAt || rawPayment.paidAt || null,
    receiptIssuedBy: String(rawPayment.receiptIssuedBy || 'Friendship Finance Desk'),
    receiptFileName: String(
      rawPayment.receiptFileName ||
        rawPayment.document?.fileName ||
        (rawPayment.receiptNumber ? `${rawPayment.receiptNumber}.pdf` : '')
    ),
    receiptUrl:
      typeof rawPayment.receiptUrl === 'string'
        ? rawPayment.receiptUrl
        : typeof rawPayment.document?.downloadUrl === 'string'
          ? rawPayment.document.downloadUrl
          : null,
    notes: String(rawPayment.notes || ''),
    gatewayProvider: rawPayment.gatewayProvider || null,
    razorpayOrderId: rawPayment.razorpayOrderId || null,
    razorpayPaymentId: rawPayment.razorpayPaymentId || null,
    stripeCheckoutSessionId: rawPayment.stripeCheckoutSessionId || null,
    stripePaymentIntentId: rawPayment.stripePaymentIntentId || null,
    refundedAmount: toNullableNumber(rawPayment.refundedAmount) ?? 0,
    signatureVerified: Boolean(rawPayment.signatureVerified),
    failureReason: rawPayment.failureReason || null,
    totalsSource:
      typeof rawPayment.totalsSource === 'string' && rawPayment.totalsSource.trim()
        ? rawPayment.totalsSource
        : 'Backend authoritative',
    capabilities: {
      canDownload: Boolean(rawCaps.canDownloadReceipt ?? rawCaps.canDownload),
      canPrint: Boolean(rawCaps.canPrintReceipt ?? rawCaps.canPrint),
      canVerify: Boolean(
        rawCaps.canVerify ??
          String(rawPayment.status || '').trim().toUpperCase() === 'PENDING_VERIFICATION'
      ),
      canRefund: Boolean(rawCaps.canRefund),
    },
  };
}

/**
 * Normalize a backend invoice.
 * All subtotal, discountTotal, taxTotal, grandTotal, paidAmount, balanceDue, currency,
 * and paymentStatus values are taken directly from backend data without frontend recalculation.
 */
export function normalizeBillingInvoice(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const rawCaps = raw.capabilities && typeof raw.capabilities === 'object' ? raw.capabilities : {};

  return {
    id: String(raw.id ?? ''),
    invoiceNumber: String(raw.invoiceNumber || raw.number || raw.id || '—'),
    title: String(raw.title || 'Tax Invoice'),
    clientName: String(raw.clientName || raw.organizationName || 'Client Organization'),
    projectName: String(raw.projectName || ''),
    contractNumber: String(raw.contractNumber || ''),
    quotationNumber: String(raw.quotationNumber || ''),
    issueDate: raw.issueDate || null,
    dueDate: raw.dueDate || null,
    currency: String(raw.currency || 'INR')
      .trim()
      .toUpperCase(),
    subtotal: toNullableNumber(raw.subtotal),
    discountTotal: toNullableNumber(raw.discountTotal ?? raw.discounts),
    taxTotal: toNullableNumber(raw.taxTotal ?? raw.taxes),
    grandTotal: toNullableNumber(raw.grandTotal ?? raw.total),
    paidAmount: toNullableNumber(raw.paidAmount),
    balanceDue: toNullableNumber(raw.balanceDue ?? raw.balance),
    paymentStatus: String(raw.paymentStatus || raw.status || 'UNPAID')
      .trim()
      .toUpperCase(),
    totalsSource:
      typeof raw.totalsSource === 'string' && raw.totalsSource.trim()
        ? raw.totalsSource
        : 'Backend authoritative',
    billingAddress: String(raw.billingAddress || ''),
    notes: String(raw.notes || ''),
    items: Array.isArray(raw.items) ? raw.items.map(normalizeInvoiceLineItem).filter(Boolean) : [],
    paymentRecords: Array.isArray(raw.paymentRecords)
      ? raw.paymentRecords.map(normalizePaymentRecord).filter(Boolean)
      : [],
    document: normalizeDocumentMeta(raw.document),
    capabilities: {
      canPreview: Boolean(rawCaps.canPreview ?? true),
      canDownload: Boolean(rawCaps.canDownload),
      canPrint: Boolean(rawCaps.canPrint),
      canRecordPayment: Boolean(
        rawCaps.canRecordPayment ??
          (!['PAID', 'DRAFT', 'VOID', 'CANCELLED'].includes(
            String(raw.paymentStatus || raw.status || '').trim().toUpperCase()
          ) &&
            Number(raw.balanceDue ?? raw.balance ?? 0) > 0)
      ),
    },
  };
}

function extractListPayload(data, params = {}, defaultPageSize = DEFAULT_BILLING_PAGE_SIZE) {
  const safeData = data && typeof data === 'object' ? data : {};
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

/**
 * List admin billing invoices (`/admin/billing`).
 */
export async function listBillingInvoices(params = {}) {
  const { invoicesEndpoint } = getBillingConfig();
  if (!invoicesEndpoint) {
    throw createApiContractPendingError('Billing Invoices', BILLING_ENV_KEYS.invoices);
  }

  const safeParams = {
    search: String(params.search || '').trim(),
    paymentStatus: String(params.paymentStatus || 'ALL')
      .trim()
      .toUpperCase(),
    page: Math.max(1, Number(params.page) || 1),
    pageSize: Math.max(1, Number(params.pageSize) || DEFAULT_BILLING_PAGE_SIZE),
  };

  const query = new URLSearchParams();
  if (safeParams.search) query.set('search', safeParams.search);
  if (safeParams.paymentStatus && safeParams.paymentStatus !== 'ALL') {
    query.set('paymentStatus', safeParams.paymentStatus);
  }
  query.set('page', String(safeParams.page));
  query.set('pageSize', String(safeParams.pageSize));

  const url = `${invoicesEndpoint}${query.toString() ? `?${query.toString()}` : ''}`;
  const response = await http.get(url);
  const { rawList, rawData, pagination } = extractListPayload(response?.data, safeParams);

  return {
    items: rawList.map(normalizeBillingInvoice).filter(Boolean),
    summary: rawData.summary && typeof rawData.summary === 'object' ? rawData.summary : null,
    pagination,
  };
}

/**
 * Retrieve a single invoice with server-returned line items, financials, and payment/receipt records.
 */
export async function getBillingInvoiceDetail(id) {
  const { invoicesEndpoint } = getBillingConfig();
  const safeId = String(id || '').trim();
  if (!safeId) {
    throw createNotFoundError('Invoice', '');
  }
  if (!invoicesEndpoint) {
    throw createApiContractPendingError('Invoice Detail', BILLING_ENV_KEYS.invoices);
  }

  const response = await http.get(`${invoicesEndpoint}/${encodeURIComponent(safeId)}`);
  const payload = response?.data || {};
  const rawItem = payload.item || payload.invoice || payload.data || payload;
  const item = normalizeBillingInvoice({
    ...rawItem,
    capabilities: rawItem?.capabilities || payload.capabilities,
  });
  if (!item || !item.id) {
    throw createNotFoundError('Invoice', safeId);
  }
  return { item };
}

/**
 * List payment records and receipt metadata (`/admin/billing` Payments tab).
 */
export async function listBillingPayments(params = {}) {
  const { paymentsEndpoint } = getBillingConfig();
  if (!paymentsEndpoint) {
    throw createApiContractPendingError('Payment Records', BILLING_ENV_KEYS.payments);
  }

  const safeParams = {
    search: String(params.search || '').trim(),
    status: String(params.status || 'ALL')
      .trim()
      .toUpperCase(),
    dateFrom: String(params.dateFrom || '').trim(),
    dateTo: String(params.dateTo || '').trim(),
    page: Math.max(1, Number(params.page) || 1),
    pageSize: Math.max(1, Number(params.pageSize) || DEFAULT_BILLING_PAGE_SIZE),
  };

  const query = new URLSearchParams();
  if (safeParams.search) query.set('search', safeParams.search);
  if (safeParams.status && safeParams.status !== 'ALL') {
    query.set('status', safeParams.status);
  }
  if (safeParams.dateFrom) query.set('dateFrom', safeParams.dateFrom);
  if (safeParams.dateTo) query.set('dateTo', safeParams.dateTo);
  query.set('page', String(safeParams.page));
  query.set('pageSize', String(safeParams.pageSize));

  const url = `${paymentsEndpoint}${query.toString() ? `?${query.toString()}` : ''}`;
  const response = await http.get(url);
  const { rawList, rawData, pagination } = extractListPayload(response?.data, safeParams);

  return {
    items: rawList.map(normalizePaymentRecord).filter(Boolean),
    summary: rawData.summary && typeof rawData.summary === 'object' ? rawData.summary : null,
    pagination,
  };
}

/**
 * Capability-gated print or download action for invoices and payment receipts.
 */
export async function requestBillingDocumentAction({
  entityType = 'invoice',
  record,
  actionType = 'download',
}) {
  const safeAction = actionType === 'print' ? 'print' : 'download';
  const capabilities = record?.capabilities || {};
  const allowed =
    safeAction === 'print' ? Boolean(capabilities.canPrint) : Boolean(capabilities.canDownload);

  if (!allowed) {
    throw createUnsupportedCapabilityError(
      `${entityType === 'payment' ? 'Payment receipt' : 'Invoice'} ${safeAction}`
    );
  }

  const config = getBillingConfig();
  const endpoint = entityType === 'payment' ? config.paymentsEndpoint : config.invoicesEndpoint;
  const envKey = entityType === 'payment' ? BILLING_ENV_KEYS.payments : BILLING_ENV_KEYS.invoices;

  if (!endpoint) {
    throw createApiContractPendingError(
      entityType === 'payment' ? 'Payment Receipt' : 'Billing Invoice',
      envKey
    );
  }

  const fallbackName =
    record?.document?.fileName ||
    record?.receiptFileName ||
    `${record?.invoiceNumber || record?.receiptNumber || record?.id || 'billing-document'}.pdf`;

  const directUrl = record?.document?.downloadUrl || record?.receiptUrl;
  if (safeAction === 'download' && directUrl) {
    return {
      url: directUrl,
      fileName: fallbackName,
      actionType: safeAction,
      mode: 'api',
    };
  }

  const response = await http.get(`${endpoint}/${encodeURIComponent(record.id)}/${safeAction}`);
  const payload = response?.data || {};
  return {
    url: payload.downloadUrl || payload.receiptUrl || payload.url || null,
    fileName: payload.fileName || fallbackName,
    actionType: safeAction,
    mode: 'api',
  };
}

export async function createBillingInvoice(payload) {
  const config = getBillingConfig();
  if (!config.invoicesEndpoint) {
    throw createApiContractPendingError('Billing Invoices', BILLING_ENV_KEYS.invoices);
  }

  const response = await http.post(config.invoicesEndpoint, payload);
  const data = response?.data || {};
  return {
    item: normalizeBillingInvoice(data.item || data.data || data),
    message: data.message || 'Invoice created.',
  };
}

export async function recordInvoicePayment({ invoiceId, payload }) {
  const config = getBillingConfig();
  if (!config.invoicesEndpoint) {
    throw createApiContractPendingError('Billing Invoices', BILLING_ENV_KEYS.invoices);
  }

  const safeId = encodeURIComponent(String(invoiceId || '').trim());
  const response = await http.post(`${config.invoicesEndpoint}/${safeId}/payments`, {
    amount: Number(payload.amount),
    paymentMethodLabel: String(payload.paymentMethodLabel || '').trim(),
    referenceNumber: String(payload.referenceNumber || '').trim(),
    notes: String(payload.notes || '').trim() || undefined,
  });
  const data = response?.data || {};
  return {
    item: normalizePaymentRecord(data.item || data.data || data),
    message: data.message || 'Payment recorded.',
  };
}

export async function verifyBillingPayment({ paymentId, action, notes = '' }) {
  const config = getBillingConfig();
  if (!config.paymentsEndpoint) {
    throw createApiContractPendingError('Payment Records', BILLING_ENV_KEYS.payments);
  }

  const safeId = encodeURIComponent(String(paymentId || '').trim());
  const response = await http.patch(`${config.paymentsEndpoint}/${safeId}/verify`, {
    action: String(action || 'APPROVE').trim().toUpperCase(),
    notes: String(notes || '').trim() || undefined,
  });
  const data = response?.data || {};
  return {
    item: normalizePaymentRecord(data.item || data.data || data),
    message:
      data.message ||
      (String(action).toUpperCase() === 'REJECT' ? 'Payment rejected.' : 'Payment verified.'),
  };
}

export async function deleteBillingInvoice(id) {
  const config = getBillingConfig();
  if (!config.invoicesEndpoint) {
    throw createApiContractPendingError('Billing Invoice', BILLING_ENV_KEYS.invoices);
  }

  const safeId = String(id || '').trim();
  const response = await http.delete(`${config.invoicesEndpoint}/${encodeURIComponent(safeId)}`);
  return { message: response?.data?.message || 'Invoice deleted.' };
}
