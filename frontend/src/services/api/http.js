import axios from 'axios';
import {
  AUTH_MODE_HEADER,
  AUTH_MODE_TAB,
  clearTabSessionTokens,
  getTabAccessToken,
  getTabRefreshToken,
  setTabSessionTokens,
} from '@/services/api/tabSession';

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

const AUTH_REFRESH_BYPASS_SEGMENTS = [
  '/auth/sign-in',
  '/auth/register',
  '/auth/refresh',
  '/auth/sign-out',
  '/auth/forgot-password',
  '/auth/reset-password',
];

let refreshInFlight = null;

function readRefreshEndpoint() {
  const configured = import.meta.env?.VITE_AUTH_REFRESH_ENDPOINT;
  if (typeof configured === 'string' && configured.trim()) {
    return configured.trim();
  }
  return getApiBaseUrl() ? '/auth/refresh' : '';
}

function shouldAttemptTokenRefresh(error) {
  const config = error?.config;
  if (!config || config._retry) {
    return false;
  }
  if (error?.response?.status !== 401) {
    return false;
  }
  const url = String(config.url || '').toLowerCase();
  if (AUTH_REFRESH_BYPASS_SEGMENTS.some((segment) => url.includes(segment))) {
    return false;
  }
  if (url.includes('/auth/me') && !getTabRefreshToken()) {
    return false;
  }
  return Boolean(readRefreshEndpoint());
}

async function performTokenRefresh() {
  if (!refreshInFlight) {
    const refreshEndpoint = readRefreshEndpoint();
    const refreshToken = getTabRefreshToken();
    const payload = refreshToken ? { refreshToken } : null;
    refreshInFlight = http
      .post(refreshEndpoint, payload, { _retry: true })
      .then((response) => {
        const nextAccess = response?.data?.accessToken;
        const nextRefresh = response?.data?.refreshToken;
        if (nextAccess || nextRefresh) {
          setTabSessionTokens({
            accessToken: nextAccess || getTabAccessToken(),
            refreshToken: nextRefresh || refreshToken,
          });
        }
        return response;
      })
      .catch((refreshError) => {
        const normalized = normalizeApiError(refreshError);
        if (normalized.isSessionExpired || normalized.isUnauthorized) {
          clearTabSessionTokens();
        }
        throw refreshError;
      })
      .finally(() => {
        refreshInFlight = null;
      });
  }
  return refreshInFlight;
}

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
  withXSRFToken: true,
  xsrfCookieName: 'XSRF-TOKEN',
  xsrfHeaderName: 'X-XSRF-TOKEN',
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

const IDEMPOTENT_POST_PATTERNS = [
  /\/payments\/create-order$/i,
  /\/payments\/create-checkout-session$/i,
  /\/payments\/verify$/i,
  /\/payments\/[^/]+\/refund$/i,
  /\/billing\/(?:invoices\/[^/]+\/)?payments$/i,
  /\/client\/(?:invoices\/[^/]+\/)?payments$/i,
  /\/admin\/finance\/income$/i,
  /\/admin\/finance\/expenses\/[^/]+\/pay$/i,
  /\/admin\/finance\/payroll\/[^/]+\/pay$/i,
  /\/admin\/finance\/accounts\/transfer$/i,
];

function createIdempotencyKey() {
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }
  return `idem-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

function getHeader(headers, name) {
  if (!headers) return undefined;
  if (typeof headers.get === 'function') {
    return headers.get(name);
  }
  return headers[name] ?? headers[name.toLowerCase()];
}

function setHeader(headers, name, value) {
  if (!headers) return;
  if (typeof headers.set === 'function') {
    headers.set(name, value);
  } else {
    headers[name] = value;
  }
}

function deleteHeader(headers, name) {
  if (!headers) return;
  if (typeof headers.delete === 'function') {
    headers.delete(name);
  } else {
    delete headers[name];
    delete headers[name.toLowerCase()];
  }
}

http.interceptors.request.use((config) => {
  config.headers = config.headers || {};
  setHeader(config.headers, AUTH_MODE_HEADER, AUTH_MODE_TAB);

  const tabAccessToken = getTabAccessToken();
  const existingAuth = getHeader(config.headers, 'Authorization');
  if (tabAccessToken && (!existingAuth || config._retry)) {
    setHeader(config.headers, 'Authorization', `Bearer ${tabAccessToken}`);
  }

  const method = String(config.method || 'get').toUpperCase();
  const cleanPath = String(config.url || '').split('?')[0];
  if (method === 'POST' && IDEMPOTENT_POST_PATTERNS.some((rx) => rx.test(cleanPath))) {
    const existing = getHeader(config.headers, 'X-Idempotency-Key');
    if (!existing) {
      setHeader(config.headers, 'X-Idempotency-Key', createIdempotencyKey());
    }
  }
  return config;
});

http.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (shouldAttemptTokenRefresh(error)) {
      const retryConfig = error.config;
      retryConfig._retry = true;
      try {
        await performTokenRefresh();
        deleteHeader(retryConfig.headers, 'Authorization');
        return http.request(retryConfig);
      } catch (refreshError) {
        const refreshNormalized = normalizeApiError(refreshError);
        if (refreshNormalized.isSessionExpired) {
          clearTabSessionTokens();
          authHandlers.onSessionExpired?.(refreshNormalized);
          return Promise.reject(refreshNormalized);
        }
      }
    }

    const normalized = normalizeApiError(error);
    const requestUrl = String(error?.config?.url || '').toLowerCase();
    const requestMethod = String(error?.config?.method || 'get').toUpperCase();
    const isAuthBypassRoute = AUTH_REFRESH_BYPASS_SEGMENTS.some((segment) =>
      requestUrl.includes(segment)
    );

    if (!isAuthBypassRoute) {
      if (normalized.isSessionExpired) {
        clearTabSessionTokens();
        authHandlers.onSessionExpired?.(normalized);
      } else if (normalized.isUnauthorized) {
        clearTabSessionTokens();
        authHandlers.onUnauthorized?.(normalized);
      } else if (normalized.isForbidden && requestMethod === 'GET') {
        authHandlers.onForbidden?.(normalized);
      }
    }

    return Promise.reject(normalized);
  }
);
