import { http } from '@/services/api/http';

export const API_CONTRACT_PENDING_CODE = 'API_CONTRACT_PENDING';
export const DEFAULT_ADMIN_NOTIFICATIONS_PAGE_SIZE = 10;

function readEnvValue(key) {
  const value = import.meta.env?.[key];
  return typeof value === 'string' ? value.trim().replace(/\/+$/, '') : '';
}

/**
 * Inspect configured Admin Notifications endpoint.
 * Never invents hardcoded production API paths.
 */
export function getAdminNotificationsConfig() {
  const notificationsEndpoint = readEnvValue('VITE_ADMIN_NOTIFICATIONS_ENDPOINT');

  return {
    notificationsEndpoint,
    isConfigured: Boolean(notificationsEndpoint),
    hasNotificationsContract: Boolean(notificationsEndpoint),
  };
}

export function createApiContractPendingError(
  operation = 'Admin Notifications',
  envVarName = 'VITE_ADMIN_NOTIFICATIONS_ENDPOINT'
) {
  const error = new Error(
    `${operation} is unavailable because the backend API contract is pending (${envVarName} is not configured). Configure ${envVarName} when the endpoint is ready.`
  );
  error.status = null;
  error.code = API_CONTRACT_PENDING_CODE;
  error.fieldErrors = null;
  error.isNetworkError = false;
  error.isUnauthorized = false;
  error.isForbidden = false;
  error.isSessionExpired = false;
  error.isConfigurationError = true;
  error.isContractPending = true;
  return error;
}

function createNotFoundError(entityName, id) {
  const error = new Error(`${entityName} "${id}" was not found.`);
  error.status = 404;
  error.code = 'NOT_FOUND';
  error.fieldErrors = null;
  error.isNetworkError = false;
  error.isUnauthorized = false;
  error.isForbidden = false;
  error.isSessionExpired = false;
  return error;
}

/**
 * Validate that a notification deep link points strictly to an internal `/admin` route.
 * Rejects protocol-relative URLs, external URLs, and javascript: URIs.
 */
export function sanitizeAdminDeepLink(rawPath) {
  if (typeof rawPath !== 'string') return null;
  const trimmed = rawPath.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('//') || trimmed.toLowerCase().startsWith('javascript:')) {
    return null;
  }
  if (trimmed === '/admin' || trimmed.startsWith('/admin/')) {
    return trimmed;
  }
  return null;
}

function normalizeSeverity(rawSeverity) {
  const token = String(rawSeverity || 'INFO')
    .trim()
    .toUpperCase();
  if (token === 'WARNING' || token === 'HIGH') return 'warning';
  if (token === 'ERROR' || token === 'CRITICAL' || token === 'URGENT') return 'danger';
  if (token === 'SUCCESS') return 'success';
  return 'info';
}

export function normalizeAdminNotification(raw) {
  if (!raw || typeof raw !== 'object') return null;

  const relatedSource =
    raw.relatedRecord && typeof raw.relatedRecord === 'object' ? raw.relatedRecord : {};

  const relatedPath = sanitizeAdminDeepLink(
    relatedSource.path || raw.relatedPath || raw.deepLink || raw.to || ''
  );
  const relatedLabel =
    typeof (relatedSource.label || raw.relatedLabel) === 'string' &&
    (relatedSource.label || raw.relatedLabel).trim()
      ? (relatedSource.label || raw.relatedLabel).trim()
      : 'Open record';

  const canNavigate = Boolean(relatedPath) && raw.capabilities?.canNavigate !== false;
  const canMarkRead = raw.capabilities?.canMarkRead !== false;

  return {
    id: String(raw.id || ''),
    title: String(raw.title || 'Notification'),
    message: String(raw.message || raw.body || ''),
    category:
      typeof raw.category === 'string' && raw.category.trim() ? raw.category.trim() : 'SYSTEM',
    severity: normalizeSeverity(raw.severity || raw.priority),
    isRead: Boolean(raw.isRead ?? raw.read),
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : '',
    readAt: typeof raw.readAt === 'string' ? raw.readAt : null,
    relatedPath: canNavigate ? relatedPath : null,
    relatedLabel: canNavigate ? relatedLabel : null,
    relatedRecord: {
      entityType:
        typeof (relatedSource.entityType || raw.entityType) === 'string'
          ? relatedSource.entityType || raw.entityType
          : '',
      entityId:
        typeof (relatedSource.entityId || raw.entityId) === 'string'
          ? relatedSource.entityId || raw.entityId
          : '',
      path: canNavigate ? relatedPath : null,
      label: canNavigate ? relatedLabel : null,
    },
    capabilities: {
      canMarkRead,
      canNavigate,
    },
  };
}

function normalizeListPayload(rawData, params, defaultPageSize) {
  const data = rawData && typeof rawData === 'object' ? rawData : {};
  const rawItems = Array.isArray(rawData)
    ? rawData
    : Array.isArray(data.items)
      ? data.items
      : Array.isArray(data.content)
        ? data.content
        : Array.isArray(data.data)
          ? data.data
          : [];

  const page = Number(data.pagination?.page ?? data.page ?? params.page ?? 1) || 1;
  const pageSize =
    Number(data.pagination?.pageSize ?? data.pageSize ?? params.pageSize ?? defaultPageSize) ||
    defaultPageSize;
  const totalItems = Number(data.pagination?.totalItems ?? data.totalItems ?? rawItems.length);
  const totalPages = Math.max(
    1,
    Number(data.pagination?.totalPages ?? data.totalPages ?? Math.ceil(totalItems / pageSize)) || 1
  );

  return {
    data,
    items: rawItems,
    pagination: { page, pageSize, totalItems, totalPages },
  };
}

/**
 * List Admin Portal notifications with read/unread filter, optional category filter, and pagination.
 */
export async function listAdminNotifications(params = {}) {
  const { notificationsEndpoint } = getAdminNotificationsConfig();
  if (!notificationsEndpoint) {
    throw createApiContractPendingError('Admin Notifications', 'VITE_ADMIN_NOTIFICATIONS_ENDPOINT');
  }

  const filter = String(params.filter || 'ALL')
    .trim()
    .toUpperCase();
  const category = String(params.category || 'ALL')
    .trim()
    .toUpperCase();
  const page = Number(params.page || 1) || 1;
  const pageSize = Number(params.pageSize || DEFAULT_ADMIN_NOTIFICATIONS_PAGE_SIZE) || 10;

  const response = await http.get(notificationsEndpoint, {
    params: {
      unreadOnly: filter === 'UNREAD' ? true : undefined,
      category: category !== 'ALL' ? category : undefined,
      page,
      pageSize,
    },
  });

  const normalized = normalizeListPayload(response?.data, { page, pageSize }, pageSize);
  const items = normalized.items.map(normalizeAdminNotification).filter(Boolean);
  const unreadCount = Number(
    normalized.data.unreadCount ?? items.filter((item) => !item.isRead).length
  );

  const categories = Array.isArray(normalized.data.categories)
    ? normalized.data.categories
    : Array.from(new Set(items.map((item) => item.category))).filter(Boolean);

  return {
    items,
    unreadCount,
    categories,
    pagination: normalized.pagination,
    refreshedAt:
      typeof normalized.data.refreshedAt === 'string'
        ? normalized.data.refreshedAt
        : typeof normalized.data.generatedAt === 'string'
          ? normalized.data.generatedAt
          : null,
    capabilities: {
      canMarkAllRead: normalized.data.capabilities?.canMarkAllRead !== false,
    },
  };
}

/**
 * Retrieve unread notification count for Admin Portal.
 */
export async function getAdminUnreadNotificationsCount() {
  const { notificationsEndpoint } = getAdminNotificationsConfig();
  if (!notificationsEndpoint) {
    throw createApiContractPendingError(
      'Admin Unread Notifications Count',
      'VITE_ADMIN_NOTIFICATIONS_ENDPOINT'
    );
  }

  const response = await http.get(`${notificationsEndpoint}/unread-count`);
  const data = response?.data && typeof response.data === 'object' ? response.data : {};
  return {
    unreadCount: Number(data.unreadCount ?? data.count ?? 0),
  };
}

/**
 * Mark a single Admin notification as read.
 */
export async function markAdminNotificationRead(id) {
  const { notificationsEndpoint } = getAdminNotificationsConfig();
  const safeId = String(id || '').trim();
  if (!safeId) throw createNotFoundError('Notification', safeId);

  if (!notificationsEndpoint) {
    throw createApiContractPendingError(
      'Mark Admin Notification Read',
      'VITE_ADMIN_NOTIFICATIONS_ENDPOINT'
    );
  }

  const response = await http.patch(`${notificationsEndpoint}/${encodeURIComponent(safeId)}/read`);
  const rawItem = response?.data?.item || response?.data || {};
  return {
    item: normalizeAdminNotification(rawItem),
  };
}

/**
 * Mark all Admin notifications as read.
 */
export async function markAllAdminNotificationsRead() {
  const { notificationsEndpoint } = getAdminNotificationsConfig();
  if (!notificationsEndpoint) {
    throw createApiContractPendingError(
      'Mark All Admin Notifications Read',
      'VITE_ADMIN_NOTIFICATIONS_ENDPOINT'
    );
  }

  const response = await http.post(`${notificationsEndpoint}/mark-all-read`);
  return {
    data: response?.data || {},
  };
}
