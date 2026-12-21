import { http } from '@/services/api/http';

export const API_CONTRACT_PENDING_CODE = 'API_CONTRACT_PENDING';
const PAYMENTS_ENV_KEY = 'VITE_PAYMENTS_ENDPOINT';

export function generateIdempotencyKey() {
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }
  return `idem-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

function readEnvValue(key) {
  const value = import.meta.env?.[key];
  return typeof value === 'string' ? value.trim().replace(/\/+$/, '') : '';
}

export function getPaymentsGatewayConfig() {
  const endpoint = readEnvValue(PAYMENTS_ENV_KEY);
  return {
    endpoint,
    isConfigured: Boolean(endpoint),
  };
}

function requirePaymentsEndpoint() {
  const { endpoint } = getPaymentsGatewayConfig();
  if (!endpoint) {
    const error = new Error(
      `${API_CONTRACT_PENDING_CODE}: Razorpay Payments endpoint is not configured (${PAYMENTS_ENV_KEY}).`
    );
    error.status = null;
    error.code = API_CONTRACT_PENDING_CODE;
    error.envVar = PAYMENTS_ENV_KEY;
    error.isConfigurationError = true;
    throw error;
  }
  return endpoint;
}

export async function createRazorpayOrder({ invoiceId = null, amount = null, currency, notes }) {
  const endpoint = requirePaymentsEndpoint();
  const payload = {
    invoiceId: invoiceId ? Number(invoiceId) : null,
    amount: amount !== null && amount !== undefined && amount !== '' ? Number(amount) : null,
    currency: currency || undefined,
    notes: notes ? String(notes).trim() : undefined,
  };
  const response = await http.post(`${endpoint}/create-order`, payload);
  return response?.data;
}

export async function createStripeCheckoutSession({
  invoiceId = null,
  amount = null,
  currency,
  notes,
}) {
  const endpoint = requirePaymentsEndpoint();
  const payload = {
    invoiceId: invoiceId ? Number(invoiceId) : null,
    amount: amount !== null && amount !== undefined && amount !== '' ? Number(amount) : null,
    currency: currency || undefined,
    notes: notes ? String(notes).trim() : undefined,
  };
  const response = await http.post(`${endpoint}/create-checkout-session`, payload);
  return response?.data;
}

export function redirectToStripeCheckout(checkoutUrl) {
  if (typeof window !== 'undefined' && checkoutUrl) {
    window.location.assign(checkoutUrl);
  }
}

export async function verifyRazorpayPayment({
  razorpay_order_id,
  razorpay_payment_id,
  razorpay_signature,
}) {
  const endpoint = requirePaymentsEndpoint();
  const response = await http.post(`${endpoint}/verify`, {
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
  });
  return response?.data;
}

export async function cancelPendingPayment(paymentId) {
  const endpoint = requirePaymentsEndpoint();
  const response = await http.post(`${endpoint}/${encodeURIComponent(String(paymentId))}/cancel`);
  return response?.data;
}

export async function fetchPaymentStatus(paymentId) {
  const endpoint = requirePaymentsEndpoint();
  const response = await http.get(`${endpoint}/${encodeURIComponent(String(paymentId))}/status`);
  return response?.data;
}

export async function fetchOrderPaymentHistory(orderId) {
  const endpoint = requirePaymentsEndpoint();
  const response = await http.get(`${endpoint}/history/${encodeURIComponent(String(orderId))}`);
  return Array.isArray(response?.data) ? response.data : [];
}

export async function refundRazorpayPayment({ paymentId, amount = null, reason = '' }) {
  const endpoint = requirePaymentsEndpoint();
  const response = await http.post(`${endpoint}/${encodeURIComponent(String(paymentId))}/refund`, {
    amount: amount !== null && amount !== undefined && amount !== '' ? Number(amount) : null,
    reason: reason ? String(reason).trim() : undefined,
  });
  return response?.data;
}

export async function fetchAdminPaymentsSummary() {
  const endpoint = requirePaymentsEndpoint();
  const response = await http.get(`${endpoint}/admin/summary`);
  return response?.data;
}

export async function exportAdminPaymentsCsv(params = {}) {
  const endpoint = requirePaymentsEndpoint();
  const query = new URLSearchParams();
  if (params.search) query.set('search', String(params.search).trim());
  if (params.status && params.status !== 'ALL') query.set('status', String(params.status).trim());
  if (params.dateFrom) query.set('dateFrom', String(params.dateFrom));
  if (params.dateTo) query.set('dateTo', String(params.dateTo));

  const url = `${endpoint}/admin/export${query.toString() ? `?${query.toString()}` : ''}`;
  const response = await http.get(url, { responseType: 'blob' });
  return response?.data;
}
