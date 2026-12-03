import { http } from '@/services/api/http';

/**
 * @typedef {Object} ContactEnquiryPayload
 * @property {string} name
 * @property {string} email
 * @property {string} [phone]
 * @property {string} [company]
 * @property {string} serviceInterest
 * @property {string} budgetRange
 * @property {string} timeline
 * @property {string} message
 * @property {boolean} consent
 */

/**
 * @typedef {Object} EnquirySubmissionResult
 * @property {'api'|'dev-mock'} mode
 * @property {boolean} isDevMock
 * @property {string|null} referenceId
 * @property {string} message
 */

/**
 * Read enquiry integration flags from public Vite environment variables.
 * Never invents or falls back to an unapproved production API path.
 */
export function getEnquirySubmissionConfig() {
  const endpoint = String(import.meta.env.VITE_PUBLIC_ENQUIRY_ENDPOINT || '').trim();
  const enableDevMocks =
    String(import.meta.env.VITE_ENABLE_DEV_MOCKS || '')
      .trim()
      .toLowerCase() === 'true';

  return {
    endpoint,
    enableDevMocks,
    isConfigured: Boolean(endpoint) || enableDevMocks,
  };
}

/**
 * Submit a public contact enquiry strictly through an explicitly configured
 * backend endpoint (VITE_PUBLIC_ENQUIRY_ENDPOINT) or an explicit dev-mock opt-in
 * (VITE_ENABLE_DEV_MOCKS === 'true').
 *
 * @param {ContactEnquiryPayload} payload
 * @returns {Promise<EnquirySubmissionResult>}
 */
export async function submitPublicEnquiry(payload) {
  const { endpoint, enableDevMocks } = getEnquirySubmissionConfig();

  if (endpoint) {
    const response = await http.post(endpoint, payload);
    const data = response?.data || {};
    return {
      mode: 'api',
      isDevMock: false,
      referenceId: data.referenceId || data.id || null,
      message:
        typeof data.message === 'string' && data.message
          ? data.message
          : 'Your enquiry has been received. Our consulting team will review it shortly.',
    };
  }

  if (enableDevMocks) {
    await new Promise((resolve) => setTimeout(resolve, 120));
    return {
      mode: 'dev-mock',
      isDevMock: true,
      referenceId: 'DEV-MOCK-ENQ',
      message:
        'Development mock mode accepted this enquiry locally. Configure VITE_PUBLIC_ENQUIRY_ENDPOINT to connect to the live backend.',
    };
  }

  const error = new Error(
    'Enquiry submission is not connected to a backend endpoint yet. Configure VITE_PUBLIC_ENQUIRY_ENDPOINT once the API contract is approved, or enable VITE_ENABLE_DEV_MOCKS=true for local development.'
  );
  error.status = null;
  error.code = 'ENQUIRY_ENDPOINT_UNCONFIGURED';
  error.fieldErrors = null;
  error.isNetworkError = false;
  error.isConfigurationError = true;
  throw error;
}
