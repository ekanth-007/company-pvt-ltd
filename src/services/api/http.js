import axios from 'axios';

/**
 * @typedef {Object} NormalizedApiError
 * @property {number|null} status
 * @property {string} code
 * @property {string} message
 * @property {Record<string, string>|null} fieldErrors
 * @property {boolean} isNetworkError
 * @property {boolean} isUnauthorized
 * @property {boolean} isForbidden
 * @property {boolean} isSessionExpired
 */

const DEFAULT_TIMEOUT_MS = 15000;

let authHandlers = {
  onUnauthorized: null,
  onForbidden: null,
  onSessionExpired: null,
};

/**
 * Register global HTTP auth/permission callbacks (e.g., router redirects or query reset).
 * @param {{
 *   onUnauthorized?: (error: NormalizedApiError) => void,
 *   onForbidden?: (error: NormalizedApiError) => void,
 *   onSessionExpired?: (error: NormalizedApiError) => void,
 * }} handlers
 */
export function configureHttpHandlers(handlers = {}) {
  authHandlers = {
    onUnauthorized: handlers.onUnauthorized ?? null,
    onForbidden: handlers.onForbidden ?? null,
    onSessionExpired: handlers.onSessionExpired ?? null,
  };
}

/**
 * Read public API base URL strictly from VITE_API_BASE_URL.
 * @returns {string}
 */
export function getApiBaseUrl() {
  const configured = import.meta.env.VITE_API_BASE_URL;
  return typeof configured === 'string' ? configured.trim().replace(/\/+$/, '') : '';
}

function isSessionExpiredResponse(error) {
  const status = error?.response?.status;
  if (status !== 401) return false;

  const data = error?.response?.data;
  const code = String(data?.code || data?.error || '').toUpperCase();
  const message = String(data?.message || '').toLowerCase();
  const sessionHeader = String(error?.response?.headers?.['x-session-expired'] || '').toLowerCase();

  return (
    code === 'SESSION_EXPIRED' ||
    code === 'TOKEN_EXPIRED' ||
    sessionHeader === 'true' ||
    message.includes('session expired') ||
    message.includes('token expired')
  );
}

/**
 * Normalize Axios / network errors into a consistent UI-safe shape.
 * Never attaches request headers, tokens, or secrets to the returned object.
 * @param {unknown} error
 * @returns {NormalizedApiError}
 */
export function normalizeApiError(error) {
  if (!axios.isAxiosError(error)) {
    return {
      status: null,
      code: 'UNKNOWN_ERROR',
      message: error instanceof Error ? error.message : 'An unexpected error occurred.',
      fieldErrors: null,
      isNetworkError: false,
      isUnauthorized: false,
      isForbidden: false,
      isSessionExpired: false,
    };
  }

  if (!error.response) {
    return {
      status: null,
      code: 'NETWORK_ERROR',
      message: 'Unable to reach the server. Check your connection and try again.',
      fieldErrors: null,
      isNetworkError: true,
      isUnauthorized: false,
      isForbidden: false,
      isSessionExpired: false,
    };
  }

  const { status, data } = error.response;
  const sessionExpired = isSessionExpiredResponse(error);
  const isUnauthorized = status === 401 && !sessionExpired;
  const isForbidden = status === 403;

  let code = data?.code || data?.error || `HTTP_${status}`;
  if (sessionExpired) code = 'SESSION_EXPIRED';
  else if (isUnauthorized) code = 'UNAUTHORIZED';
  else if (isForbidden) code = 'FORBIDDEN';

  let fallbackMessage = 'Request failed. Please try again.';
  if (sessionExpired) {
    fallbackMessage = 'Your session has expired. Please sign in again.';
  } else if (isUnauthorized) {
    fallbackMessage = 'Authentication is required to access this resource.';
  } else if (isForbidden) {
    fallbackMessage = 'You do not have permission to perform this action.';
  }

  const fieldErrors =
    data?.fieldErrors && typeof data.fieldErrors === 'object' ? { ...data.fieldErrors } : null;

  return {
    status,
    code: String(code),
    message: typeof data?.message === 'string' && data.message ? data.message : fallbackMessage,
    fieldErrors,
    isNetworkError: false,
    isUnauthorized,
    isForbidden,
    isSessionExpired: sessionExpired,
  };
}

/**
 * Centralized Axios client.
 * Endpoints are NOT invented here; feature services supply paths once the backend OpenAPI contract is approved.
 */
export const http = axios.create({
  baseURL: getApiBaseUrl() || undefined,
  timeout: DEFAULT_TIMEOUT_MS,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

http.interceptors.response.use(
  (response) => response,
  (error) => {
    const normalized = normalizeApiError(error);

    if (normalized.isSessionExpired) {
      authHandlers.onSessionExpired?.(normalized);
    } else if (normalized.isUnauthorized) {
      authHandlers.onUnauthorized?.(normalized);
    } else if (normalized.isForbidden) {
      authHandlers.onForbidden?.(normalized);
    }

    return Promise.reject(normalized);
  }
);
