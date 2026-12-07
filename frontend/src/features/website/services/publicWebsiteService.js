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
 * @property {'api'} mode
 * @property {string|null} referenceId
 * @property {string} message
 */

/**
 * Read enquiry integration flags from public Vite environment variables.
 * Never invents or falls back to an unapproved production API path.
 */
export function getWebsitePlansEndpoint() {
  const configured = String(import.meta.env.VITE_PUBLIC_WEBSITE_PLANS_ENDPOINT || '').trim();
  if (configured) {
    return configured;
  }
  const enquiryEndpoint = String(import.meta.env.VITE_PUBLIC_ENQUIRY_ENDPOINT || '').trim();
  if (enquiryEndpoint) {
    return enquiryEndpoint.replace(/\/enquiries\/?$/, '/website-plans');
  }
  return '';
}

export async function fetchPublicWebsitePlans() {
  const endpoint = getWebsitePlansEndpoint();
  if (!endpoint) {
    return null;
  }
  const response = await http.get(endpoint);
  return response?.data ?? null;
}

export function getEnquirySubmissionConfig() {
  const endpoint = String(import.meta.env.VITE_PUBLIC_ENQUIRY_ENDPOINT || '').trim();

  return {
    endpoint,
    isConfigured: Boolean(endpoint),
  };
}

/**
 * Submit a public contact enquiry strictly through an explicitly configured
 * backend endpoint (VITE_PUBLIC_ENQUIRY_ENDPOINT).
 *
 * @param {ContactEnquiryPayload} payload
 * @returns {Promise<EnquirySubmissionResult>}
 */
export async function submitPublicEnquiry(payload) {
  const { endpoint } = getEnquirySubmissionConfig();

  if (endpoint) {
    const response = await http.post(endpoint, payload);
    const data = response?.data || {};
    return {
      mode: 'api',
      referenceId: data.referenceId || data.id || null,
      message:
        typeof data.message === 'string' && data.message
          ? data.message
          : 'Your enquiry has been received. Our consulting team will review it shortly.',
    };
  }

  const error = new Error(
    'Enquiry submission is not connected to a backend endpoint yet. Configure VITE_PUBLIC_ENQUIRY_ENDPOINT once the API contract is approved.'
  );
  error.status = null;
  error.code = 'ENQUIRY_ENDPOINT_UNCONFIGURED';
  error.fieldErrors = null;
  error.isNetworkError = false;
  error.isConfigurationError = true;
  throw error;
}
