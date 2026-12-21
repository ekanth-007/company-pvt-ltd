import { z } from 'zod';
import { http } from '@/services/api/http';

export const API_CONTRACT_PENDING_CODE = 'API_CONTRACT_PENDING';
export const DEFAULT_CLIENT_PAGE_SIZE = 5;

const CLIENT_ENV_KEYS = Object.freeze({
  dashboard: 'VITE_CLIENT_DASHBOARD_ENDPOINT',
  projects: 'VITE_CLIENT_PROJECTS_ENDPOINT',
  documents: 'VITE_CLIENT_DOCUMENTS_ENDPOINT',
  notifications: 'VITE_CLIENT_NOTIFICATIONS_ENDPOINT',
  profile: 'VITE_CLIENT_PROFILE_ENDPOINT',
});

const FORBIDDEN_INTERNAL_KEYS = new Set([
  'internalnotes',
  'internalnote',
  'internalcomments',
  'internalcomment',
  'staffnotes',
  'staffnote',
  'internaldocuments',
  'internaldocument',
  'privateemployeeinfo',
  'privateemployeeprofile',
  'privateemployeeprofiles',
  'employeeprivateinfo',
  'internalactivity',
  'staffactivity',
  'staffonlyactivity',
  'internaltags',
  'costprice',
  'margin',
  'internalhourlyrate',
  'personalemail',
  'personalphone',
  'salary',
  'isinternal',
  'internalonly',
  'staffonly',
]);

const INTERNAL_VISIBILITY_VALUES = new Set([
  'INTERNAL_ONLY',
  'INTERNAL',
  'STAFF_ONLY',
  'PRIVATE',
  'EMPLOYEE_ONLY',
]);

export const CLIENT_DOCUMENT_CATEGORIES = Object.freeze([
  'DELIVERABLE',
  'ARCHITECTURE',
  'SOW_CONTRACT',
  'TEST_REPORT',
  'MEETING_NOTES',
]);

function readEnvValue(key) {
  const value = import.meta.env?.[key];
  return typeof value === 'string' ? value.trim().replace(/\/+$/, '') : '';
}

/**
 * Inspect configured Client Portal endpoints.
 * Never invents hardcoded production API paths.
 */
export function getClientPortalConfig() {
  const dashboardEndpoint = readEnvValue(CLIENT_ENV_KEYS.dashboard);
  const projectsEndpoint = readEnvValue(CLIENT_ENV_KEYS.projects);
  const documentsEndpoint = readEnvValue(CLIENT_ENV_KEYS.documents);
  const notificationsEndpoint = readEnvValue(CLIENT_ENV_KEYS.notifications);
  const profileEndpoint = readEnvValue(CLIENT_ENV_KEYS.profile);

  return {
    dashboardEndpoint,
    projectsEndpoint,
    documentsEndpoint,
    notificationsEndpoint,
    profileEndpoint,
    hasDashboardContract: Boolean(dashboardEndpoint),
    hasProjectsContract: Boolean(projectsEndpoint),
    hasDocumentsContract: Boolean(documentsEndpoint),
    hasNotificationsContract: Boolean(notificationsEndpoint),
    hasProfileContract: Boolean(profileEndpoint),
  };
}

// ---------------------------------------------------------------------------
// Zod validation schemas for Client Portal forms
// ---------------------------------------------------------------------------

export const clientProfileSchema = z.object({
  contactName: z
    .string()
    .trim()
    .min(2, 'Contact name must be at least 2 characters')
    .max(100, 'Contact name must be 100 characters or fewer'),
  phone: z
    .string()
    .trim()
    .max(30, 'Phone number must be 30 characters or fewer')
    .optional()
    .or(z.literal('')),
  jobTitle: z
    .string()
    .trim()
    .max(100, 'Job title must be 100 characters or fewer')
    .optional()
    .or(z.literal('')),
  timezone: z
    .string()
    .trim()
    .max(80, 'Timezone must be 80 characters or fewer')
    .optional()
    .or(z.literal('')),
  notifyMilestoneUpdates: z.boolean(),
  notifyDeliverableShared: z.boolean(),
  notifyApprovalRequests: z.boolean(),
  notifyBillingUpdates: z.boolean(),
  notifySupportReplies: z.boolean(),
});

// ---------------------------------------------------------------------------
// Privacy & Client-Visible Sanitizer (Defense-in-Depth)
// ---------------------------------------------------------------------------

function normalizeVisibilityToken(record) {
  const raw =
    record?.visibility ?? record?.visibilityScope ?? record?.audience ?? record?.accessScope ?? '';
  return String(raw).trim().toUpperCase();
}

/**
 * Determines whether a raw record is safe to expose in client-facing views.
 * Excludes any record marked INTERNAL_ONLY, STAFF_ONLY, PRIVATE, or flagged internal.
 */
export function isClientVisibleRecord(record, { requireExplicitVisibility = false } = {}) {
  if (!record || typeof record !== 'object') return false;
  if (record.isInternal === true || record.internalOnly === true || record.staffOnly === true) {
    return false;
  }

  const token = normalizeVisibilityToken(record);
  if (INTERNAL_VISIBILITY_VALUES.has(token)) {
    return false;
  }

  if (requireExplicitVisibility) {
    return token === 'CLIENT_VISIBLE' || token === 'CLIENT' || token === 'SHARED';
  }

  if (token && token !== 'CLIENT_VISIBLE' && token !== 'CLIENT' && token !== 'SHARED') {
    return false;
  }

  return true;
}

/**
 * Recursively strips forbidden internal/staff keys from any object or array.
 */
export function stripForbiddenInternalFields(value) {
  if (Array.isArray(value)) {
    return value
      .filter((item) => {
        if (item && typeof item === 'object' && !Array.isArray(item)) {
          return isClientVisibleRecord(item);
        }
        return true;
      })
      .map((item) => stripForbiddenInternalFields(item));
  }

  if (value && typeof value === 'object') {
    const clean = {};
    for (const [key, entry] of Object.entries(value)) {
      if (FORBIDDEN_INTERNAL_KEYS.has(key.toLowerCase())) {
        continue;
      }
      clean[key] = stripForbiddenInternalFields(entry);
    }
    return clean;
  }

  return value;
}

function sanitizeClientContact(contact) {
  if (!contact || typeof contact !== 'object') return null;
  if (!isClientVisibleRecord(contact)) return null;
  const clean = stripForbiddenInternalFields(contact);
  if (!clean.name && !clean.displayName) return null;
  return {
    id: clean.id ? String(clean.id) : undefined,
    name: String(clean.name || clean.displayName),
    roleTitle: clean.roleTitle || clean.role || undefined,
  };
}

export function sanitizeClientOrganization(org) {
  if (!org || typeof org !== 'object' || !isClientVisibleRecord(org)) return null;
  const clean = stripForbiddenInternalFields(org);
  return {
    id: String(clean.id || clean.organizationId || ''),
    name: String(clean.name || clean.organizationName || 'Client Organization'),
    code: clean.code ? String(clean.code) : undefined,
  };
}

export function sanitizeClientMilestone(milestone) {
  if (!milestone || typeof milestone !== 'object' || !isClientVisibleRecord(milestone)) {
    return null;
  }
  const clean = stripForbiddenInternalFields(milestone);
  return {
    id: String(clean.id || ''),
    projectId: clean.projectId ? String(clean.projectId) : undefined,
    title: String(clean.title || 'Milestone'),
    status: String(clean.status || 'PLANNED').toUpperCase(),
    dueDate: clean.dueDate || null,
    progressPercent:
      typeof clean.progressPercent === 'number'
        ? Math.min(100, Math.max(0, clean.progressPercent))
        : null,
    visibilityScope: 'CLIENT_VISIBLE',
    deliverableSummary: clean.deliverableSummary ? String(clean.deliverableSummary) : '',
  };
}

export function sanitizeClientDocument(doc) {
  if (!doc || typeof doc !== 'object' || !isClientVisibleRecord(doc)) {
    return null;
  }
  const clean = stripForbiddenInternalFields(doc);
  const rawCaps =
    clean.capabilities && typeof clean.capabilities === 'object' ? clean.capabilities : {};
  const canPreview = rawCaps.canPreview !== undefined ? Boolean(rawCaps.canPreview) : true;
  const canDownload = Boolean(rawCaps.canDownload);

  return {
    id: String(clean.id || ''),
    projectId: clean.projectId ? String(clean.projectId) : '',
    projectName: clean.projectName ? String(clean.projectName) : 'General',
    organizationId: clean.organizationId ? String(clean.organizationId) : undefined,
    milestoneId: clean.milestoneId ? String(clean.milestoneId) : undefined,
    title: String(clean.title || clean.fileName || 'Shared Deliverable'),
    fileName: String(clean.fileName || 'document'),
    category: String(clean.category || 'DELIVERABLE').toUpperCase(),
    version: clean.version ? String(clean.version) : 'v1.0',
    mimeType: clean.mimeType ? String(clean.mimeType) : '',
    fileSizeLabel: clean.fileSizeLabel ? String(clean.fileSizeLabel) : '',
    description: clean.description ? String(clean.description) : '',
    sharedAt: clean.sharedAt || clean.uploadedAt || null,
    sharedBy: clean.sharedBy ? String(clean.sharedBy) : 'Delivery Team',
    downloadUrl: canDownload && typeof clean.downloadUrl === 'string' ? clean.downloadUrl : null,
    visibilityScope: 'CLIENT_VISIBLE',
    capabilities: {
      canPreview,
      canDownload,
    },
  };
}

export function sanitizeClientProject(project) {
  if (!project || typeof project !== 'object' || !isClientVisibleRecord(project)) {
    return null;
  }
  const clean = stripForbiddenInternalFields(project);
  const deliveryLead = sanitizeClientContact(clean.deliveryLead || clean.clientContactLead);

  return {
    id: String(clean.id || ''),
    code: clean.code ? String(clean.code) : '',
    name: String(clean.name || 'Client Project'),
    organizationId: String(clean.organizationId || ''),
    organizationName: String(clean.organizationName || clean.clientName || 'Client Organization'),
    status: String(clean.status || 'ACTIVE').toUpperCase(),
    startDate: clean.startDate || null,
    targetEndDate: clean.targetEndDate || null,
    progressPercent:
      typeof clean.progressPercent === 'number'
        ? Math.min(100, Math.max(0, clean.progressPercent))
        : null,
    summary: clean.summary ? String(clean.summary) : '',
    currentMilestoneTitle: clean.currentMilestoneTitle ? String(clean.currentMilestoneTitle) : '',
    deliveryLead,
    milestonesCount: typeof clean.milestonesCount === 'number' ? clean.milestonesCount : undefined,
    completedMilestonesCount:
      typeof clean.completedMilestonesCount === 'number'
        ? clean.completedMilestonesCount
        : undefined,
    deliverablesCount:
      typeof clean.deliverablesCount === 'number' ? clean.deliverablesCount : undefined,
    budgetAmount:
      clean.budgetAmount !== null && clean.budgetAmount !== undefined
        ? Number(clean.budgetAmount)
        : null,
    currency: clean.currency ? String(clean.currency) : 'INR',
    advancePaidAmount:
      clean.advancePaidAmount !== null && clean.advancePaidAmount !== undefined
        ? Number(clean.advancePaidAmount)
        : null,
    paidAmount:
      clean.paidAmount !== null && clean.paidAmount !== undefined ? Number(clean.paidAmount) : null,
    remainingAmount:
      clean.remainingAmount !== null && clean.remainingAmount !== undefined
        ? Number(clean.remainingAmount)
        : null,
    pendingVerificationAmount:
      clean.pendingVerificationAmount !== null && clean.pendingVerificationAmount !== undefined
        ? Number(clean.pendingVerificationAmount)
        : null,
    completedAt: clean.completedAt || null,
    verifiedByName: clean.verifiedByName ? String(clean.verifiedByName) : null,
    clientConfirmedAt: clean.clientConfirmedAt || null,
    clientConfirmedByName: clean.clientConfirmedByName ? String(clean.clientConfirmedByName) : null,
  };
}

function sanitizeClientRoutePath(pathValue) {
  if (typeof pathValue !== 'string') return null;
  const trimmed = pathValue.trim();
  if (!trimmed.startsWith('/client')) return null;
  return trimmed;
}

export function sanitizeClientNotification(item) {
  if (!item || typeof item !== 'object' || !isClientVisibleRecord(item)) {
    return null;
  }
  const clean = stripForbiddenInternalFields(item);
  return {
    id: String(clean.id || ''),
    title: String(clean.title || 'Update'),
    message: String(clean.message || ''),
    category: clean.category ? String(clean.category) : 'Project Update',
    isRead: Boolean(clean.isRead),
    createdAt: clean.createdAt || null,
    relatedPath: sanitizeClientRoutePath(clean.relatedPath),
    relatedLabel: clean.relatedLabel ? String(clean.relatedLabel) : 'View details',
  };
}

export function sanitizeClientProfile(profile) {
  if (!profile || typeof profile !== 'object' || !isClientVisibleRecord(profile)) {
    return null;
  }
  const clean = stripForbiddenInternalFields(profile);
  const prefs = clean.preferences && typeof clean.preferences === 'object' ? clean.preferences : {};

  return {
    id: String(clean.id || ''),
    contactName: String(clean.contactName || clean.name || ''),
    email: String(clean.email || ''),
    organizationName: String(clean.organizationName || ''),
    role: String(clean.role || 'CLIENT'),
    accountStatus: clean.accountStatus ? String(clean.accountStatus) : 'ACTIVE',
    phone: clean.phone ? String(clean.phone) : '',
    jobTitle: clean.jobTitle ? String(clean.jobTitle) : '',
    timezone: clean.timezone ? String(clean.timezone) : 'Asia/Kolkata',
    organizations: Array.isArray(clean.organizations)
      ? clean.organizations.map(sanitizeClientOrganization).filter(Boolean)
      : [],
    preferences: {
      notifyMilestoneUpdates: Boolean(prefs.notifyMilestoneUpdates ?? true),
      notifyDeliverableShared: Boolean(prefs.notifyDeliverableShared ?? true),
      notifyApprovalRequests: Boolean(prefs.notifyApprovalRequests ?? true),
      notifyBillingUpdates: Boolean(prefs.notifyBillingUpdates ?? true),
      notifySupportReplies: Boolean(prefs.notifySupportReplies ?? true),
    },
  };
}

// ---------------------------------------------------------------------------
// Error helpers
// ---------------------------------------------------------------------------

function createApiContractPendingError(moduleLabel, envVarName) {
  const error = new Error(
    `API_CONTRACT_PENDING: ${moduleLabel} endpoint is not configured (${envVarName}). Configure ${envVarName} to connect this module.`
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

function createForbiddenError(message) {
  const error = new Error(message || 'You do not have permission to perform this action.');
  error.status = 403;
  error.code = 'FORBIDDEN';
  error.fieldErrors = null;
  error.isNetworkError = false;
  error.isUnauthorized = false;
  error.isForbidden = true;
  error.isSessionExpired = false;
  error.isConfigurationError = false;
  return error;
}

// ---------------------------------------------------------------------------
// Payload normalization helpers
// ---------------------------------------------------------------------------

function normalizeListPayload(raw, params = {}, defaultPageSize = DEFAULT_CLIENT_PAGE_SIZE) {
  const data = raw && typeof raw === 'object' ? raw : {};
  const items = Array.isArray(data.items)
    ? data.items
    : Array.isArray(data.content)
      ? data.content
      : Array.isArray(data.data)
        ? data.data
        : Array.isArray(raw)
          ? raw
          : [];

  const page = Number(data.pagination?.page ?? data.page ?? params.page ?? 1) || 1;
  const pageSize =
    Number(data.pagination?.pageSize ?? data.pageSize ?? params.pageSize ?? defaultPageSize) ||
    defaultPageSize;
  const totalItems = Number(
    data.pagination?.totalItems ?? data.totalItems ?? data.totalElements ?? items.length
  );
  const totalPages =
    Number(data.pagination?.totalPages ?? data.totalPages) ||
    Math.max(1, Math.ceil(totalItems / pageSize));

  return {
    data,
    items,
    pagination: {
      page,
      pageSize,
      totalItems,
      totalPages,
    },
  };
}

// ---------------------------------------------------------------------------
// 1. Client Dashboard (with Org / Project Switcher)
// ---------------------------------------------------------------------------

export async function getClientDashboard({ organizationId = '', projectId = '' } = {}) {
  const { dashboardEndpoint } = getClientPortalConfig();

  if (dashboardEndpoint) {
    const response = await http.get(dashboardEndpoint, {
      params: {
        organizationId: organizationId || undefined,
        projectId: projectId || undefined,
      },
    });
    const raw = response?.data && typeof response.data === 'object' ? response.data : {};

    const organizations = (Array.isArray(raw.organizations) ? raw.organizations : [])
      .map(sanitizeClientOrganization)
      .filter(Boolean);
    const projects = (Array.isArray(raw.projects) ? raw.projects : [])
      .map(sanitizeClientProject)
      .filter(Boolean);

    const selectedOrganizationId =
      raw.selectedOrganizationId ||
      organizationId ||
      organizations[0]?.id ||
      projects[0]?.organizationId ||
      '';

    const scopedProjects = selectedOrganizationId
      ? projects.filter((p) => !p.organizationId || p.organizationId === selectedOrganizationId)
      : projects;

    const selectedProject =
      scopedProjects.find((p) => p.id === (raw.selectedProjectId || projectId)) ||
      scopedProjects[0] ||
      projects[0] ||
      null;

    const milestones = (Array.isArray(raw.milestones) ? raw.milestones : [])
      .map(sanitizeClientMilestone)
      .filter(Boolean);

    const recentDeliverables = (Array.isArray(raw.recentDeliverables) ? raw.recentDeliverables : [])
      .map(sanitizeClientDocument)
      .filter(Boolean);

    const cleanSummary = stripForbiddenInternalFields(raw.summary || {});

    return {
      organizations,
      projects,
      scopedProjects,
      selectedOrganizationId,
      selectedProjectId: selectedProject?.id || '',
      selectedProject,
      milestones,
      recentDeliverables,
      summary: {
        activeProjectsCount: Number(
          cleanSummary.activeProjectsCount ??
            projects.filter((p) => p.status === 'ACTIVE' || p.status === 'PLANNING').length
        ),
        completedMilestonesCount: Number(
          cleanSummary.completedMilestonesCount ??
            milestones.filter((m) => m.status === 'COMPLETED').length
        ),
        totalMilestonesCount: Number(cleanSummary.totalMilestonesCount ?? milestones.length),
        sharedDeliverablesCount: Number(
          cleanSummary.sharedDeliverablesCount ?? recentDeliverables.length
        ),
        unreadNotificationsCount: Number(cleanSummary.unreadNotificationsCount ?? 0),
      },
      mode: 'api',
    };
  }

  throw createApiContractPendingError('Client Dashboard', CLIENT_ENV_KEYS.dashboard);
}

// ---------------------------------------------------------------------------
// 2. Client Projects & Milestones
// ---------------------------------------------------------------------------

export async function listClientProjects(params = {}) {
  const { projectsEndpoint } = getClientPortalConfig();
  const organizationId = String(params.organizationId || 'ALL').trim();
  const search = String(params.search || '')
    .trim()
    .toLowerCase();
  const status = String(params.status || 'ALL')
    .trim()
    .toUpperCase();

  if (projectsEndpoint) {
    const response = await http.get(projectsEndpoint, {
      params: {
        organizationId: organizationId !== 'ALL' ? organizationId : undefined,
        search: search || undefined,
        status: status !== 'ALL' ? status : undefined,
        page: params.page || 1,
        pageSize: params.pageSize || DEFAULT_CLIENT_PAGE_SIZE,
      },
    });
    const normalized = normalizeListPayload(response?.data, params, DEFAULT_CLIENT_PAGE_SIZE);
    const sanitizedItems = normalized.items.map(sanitizeClientProject).filter(Boolean);
    const organizations = (
      Array.isArray(normalized.data.organizations) ? normalized.data.organizations : []
    )
      .map(sanitizeClientOrganization)
      .filter(Boolean);

    return {
      items: sanitizedItems,
      organizations,
      pagination: normalized.pagination,
      mode: 'api',
    };
  }

  throw createApiContractPendingError('Client Projects', CLIENT_ENV_KEYS.projects);
}

export async function getClientProject(id) {
  const { projectsEndpoint } = getClientPortalConfig();
  const safeId = String(id || '').trim();
  if (!safeId) throw createNotFoundError('Project', safeId);

  if (projectsEndpoint) {
    const response = await http.get(`${projectsEndpoint}/${encodeURIComponent(safeId)}`);
    const data = response?.data && typeof response.data === 'object' ? response.data : {};
    const rawItem = data.item || data.project || data.data || data;
    const item = sanitizeClientProject(rawItem);
    if (!item) {
      throw createForbiddenError('This project is not available for client access.');
    }

    const milestones = (
      Array.isArray(data.milestones) ? data.milestones : rawItem?.milestones || []
    )
      .map(sanitizeClientMilestone)
      .filter(Boolean);

    const deliverables = (
      Array.isArray(data.deliverables)
        ? data.deliverables
        : Array.isArray(data.documents)
          ? data.documents
          : []
    )
      .map(sanitizeClientDocument)
      .filter(Boolean);

    return {
      item,
      milestones,
      deliverables,
      mode: 'api',
    };
  }

  throw createApiContractPendingError('Client Project Detail', CLIENT_ENV_KEYS.projects);
}

// ---------------------------------------------------------------------------
// 3. Client Shared Deliverables & Documents
// ---------------------------------------------------------------------------

export async function listClientDocuments(params = {}) {
  const { documentsEndpoint } = getClientPortalConfig();
  const organizationId = String(params.organizationId || 'ALL').trim();
  const projectId = String(params.projectId || 'ALL').trim();
  const category = String(params.category || 'ALL')
    .trim()
    .toUpperCase();
  const search = String(params.search || '')
    .trim()
    .toLowerCase();

  if (documentsEndpoint) {
    const response = await http.get(documentsEndpoint, {
      params: {
        organizationId: organizationId !== 'ALL' ? organizationId : undefined,
        projectId: projectId !== 'ALL' ? projectId : undefined,
        category: category !== 'ALL' ? category : undefined,
        search: search || undefined,
        page: params.page || 1,
        pageSize: params.pageSize || DEFAULT_CLIENT_PAGE_SIZE,
      },
    });
    const normalized = normalizeListPayload(response?.data, params, DEFAULT_CLIENT_PAGE_SIZE);
    const sanitizedItems = normalized.items.map(sanitizeClientDocument).filter(Boolean);
    const organizations = (
      Array.isArray(normalized.data.filters?.organizations)
        ? normalized.data.filters.organizations
        : []
    )
      .map(sanitizeClientOrganization)
      .filter(Boolean);
    const projects = (
      Array.isArray(normalized.data.filters?.projects) ? normalized.data.filters.projects : []
    )
      .map(sanitizeClientProject)
      .filter(Boolean);

    return {
      items: sanitizedItems,
      filters: { organizations, projects },
      pagination: normalized.pagination,
      mode: 'api',
    };
  }

  throw createApiContractPendingError('Client Shared Deliverables', CLIENT_ENV_KEYS.documents);
}

export async function requestClientDocumentDownload(doc) {
  if (!doc?.capabilities?.canDownload) {
    throw createForbiddenError('Download is restricted by backend document policy.');
  }

  const { documentsEndpoint } = getClientPortalConfig();

  if (doc.downloadUrl) {
    return { downloadUrl: doc.downloadUrl, mode: 'url' };
  }

  if (documentsEndpoint && doc.id) {
    const response = await http.get(`${documentsEndpoint}/${encodeURIComponent(doc.id)}/download`);
    const data = stripForbiddenInternalFields(response?.data || {});
    return {
      downloadUrl: typeof data.downloadUrl === 'string' ? data.downloadUrl : null,
      fileName: doc.fileName,
      mode: 'api',
    };
  }

  throw createApiContractPendingError('Document Download', CLIENT_ENV_KEYS.documents);
}

// ---------------------------------------------------------------------------
// 4. Client Notifications
// ---------------------------------------------------------------------------

export async function listClientNotifications(params = {}) {
  const { notificationsEndpoint } = getClientPortalConfig();
  const filter = String(params.filter || 'ALL')
    .trim()
    .toUpperCase();

  if (notificationsEndpoint) {
    const response = await http.get(notificationsEndpoint, {
      params: {
        unreadOnly: filter === 'UNREAD' ? true : undefined,
        page: params.page || 1,
        pageSize: params.pageSize || 10,
      },
    });
    const normalized = normalizeListPayload(response?.data, params, 10);
    const items = normalized.items.map(sanitizeClientNotification).filter(Boolean);
    const unreadCount = Number(
      normalized.data.unreadCount ?? items.filter((item) => !item.isRead).length
    );

    return {
      items,
      unreadCount,
      pagination: normalized.pagination,
      mode: 'api',
    };
  }

  throw createApiContractPendingError('Client Notifications', CLIENT_ENV_KEYS.notifications);
}

export async function getClientUnreadNotificationsCount() {
  const { notificationsEndpoint } = getClientPortalConfig();
  if (!notificationsEndpoint) {
    throw createApiContractPendingError(
      'Client Unread Notifications Count',
      CLIENT_ENV_KEYS.notifications
    );
  }

  const response = await http.get(`${notificationsEndpoint}/unread-count`);
  const data = response?.data && typeof response.data === 'object' ? response.data : {};
  return {
    unreadCount: Number(data.unreadCount ?? data.count ?? 0),
  };
}

export async function markClientNotificationRead(id) {
  const { notificationsEndpoint } = getClientPortalConfig();
  const safeId = String(id || '').trim();
  if (!safeId) throw createNotFoundError('Notification', safeId);

  if (notificationsEndpoint) {
    const response = await http.patch(
      `${notificationsEndpoint}/${encodeURIComponent(safeId)}/read`
    );
    return {
      item: sanitizeClientNotification(response?.data?.item || response?.data || {}),
      mode: 'api',
    };
  }

  throw createApiContractPendingError('Mark Notification Read', CLIENT_ENV_KEYS.notifications);
}

export async function markAllClientNotificationsRead() {
  const { notificationsEndpoint } = getClientPortalConfig();

  if (notificationsEndpoint) {
    const response = await http.post(`${notificationsEndpoint}/mark-all-read`);
    return {
      data: stripForbiddenInternalFields(response?.data || {}),
      mode: 'api',
    };
  }

  throw createApiContractPendingError('Mark All Notifications Read', CLIENT_ENV_KEYS.notifications);
}

// ---------------------------------------------------------------------------
// 5. Client Profile & Notification Preferences
// ---------------------------------------------------------------------------

export async function getClientProfile() {
  const { profileEndpoint } = getClientPortalConfig();

  if (profileEndpoint) {
    const response = await http.get(profileEndpoint);
    const data = response?.data && typeof response.data === 'object' ? response.data : {};
    const rawItem = data.item || data.profile || data.data || data;
    const item = sanitizeClientProfile(rawItem);
    return {
      item,
      capabilities: {
        canEditProfile:
          data.capabilities?.canEditProfile !== undefined
            ? Boolean(data.capabilities.canEditProfile)
            : true,
        canEditPreferences:
          data.capabilities?.canEditPreferences !== undefined
            ? Boolean(data.capabilities.canEditPreferences)
            : true,
      },
      mode: 'api',
    };
  }

  throw createApiContractPendingError('Client Profile', CLIENT_ENV_KEYS.profile);
}

export async function updateClientProfile(payload) {
  const { profileEndpoint } = getClientPortalConfig();

  if (profileEndpoint) {
    const response = await http.patch(profileEndpoint, payload);
    const data = response?.data && typeof response.data === 'object' ? response.data : {};
    const rawItem = data.item || data.profile || data.data || data;
    return {
      item: sanitizeClientProfile(rawItem),
      mode: 'api',
    };
  }

  throw createApiContractPendingError('Update Client Profile', CLIENT_ENV_KEYS.profile);
}
