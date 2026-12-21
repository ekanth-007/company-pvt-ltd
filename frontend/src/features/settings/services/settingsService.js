import {
  PRD_ROLE_DEFINITIONS,
  adminProfileSchema,
  cmsSettingsSchema,
  notificationSettingsSchema,
  organizationSettingsSchema,
  userFormSchema,
} from '@/features/settings/schemas/settingsSchemas';
import { ROLES } from '@/lib/constants/roles';
import { http } from '@/services/api/http';

export const API_CONTRACT_PENDING_CODE = 'API_CONTRACT_PENDING';
export const DEFAULT_USERS_PAGE_SIZE = 5;

export const BACKEND_AUTHORITY_NOTICE =
  'Spring Boot backend is authoritative for all authentication, role assignment, organization scope, and permission enforcement. Frontend role views are informational UX controls only.';

function readEnvValue(key) {
  const value = import.meta.env?.[key];
  return typeof value === 'string' ? value.trim().replace(/\/+$/, '') : '';
}

/**
 * Inspect configured Phase 10 Settings/Users/Roles/CMS/Profile endpoints.
 * Never invents hardcoded production API paths.
 */
export function getSettingsConfig() {
  const usersEndpoint = readEnvValue('VITE_USERS_ENDPOINT');
  const rolesEndpoint = readEnvValue('VITE_ROLES_ENDPOINT');
  const orgSettingsEndpoint = readEnvValue('VITE_ORG_SETTINGS_ENDPOINT');
  const notificationSettingsEndpoint = readEnvValue('VITE_NOTIFICATION_SETTINGS_ENDPOINT');
  const cmsSettingsEndpoint = readEnvValue('VITE_CMS_SETTINGS_ENDPOINT');
  const adminProfileEndpoint = readEnvValue('VITE_ADMIN_PROFILE_ENDPOINT');

  return {
    usersEndpoint,
    rolesEndpoint,
    orgSettingsEndpoint,
    notificationSettingsEndpoint,
    cmsSettingsEndpoint,
    adminProfileEndpoint,
    hasUsersContract: Boolean(usersEndpoint),
    hasRolesContract: Boolean(rolesEndpoint),
    hasOrgSettingsContract: Boolean(orgSettingsEndpoint),
    hasNotificationSettingsContract: Boolean(notificationSettingsEndpoint),
    hasCmsContract: Boolean(cmsSettingsEndpoint),
    hasAdminProfileContract: Boolean(adminProfileEndpoint),
  };
}

export function createApiContractPendingError(operation, envVarName) {
  const error = new Error(
    `${API_CONTRACT_PENDING_CODE}: ${operation} endpoint is not configured (${envVarName}). Configure ${envVarName} when the endpoint is ready.`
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
  error.isContractPending = true;
  return error;
}

function normalizeUserRecord(raw, index = 0) {
  if (!raw || typeof raw !== 'object') return null;
  return {
    id: String(raw.id ?? `usr-${index + 1}`),
    employeeCode: String(raw.employeeCode || ''),
    name: String(raw.name || raw.fullName || 'Unnamed User'),
    email: String(raw.email || ''),
    role: String(raw.role || ROLES.EMPLOYEE)
      .trim()
      .toUpperCase(),
    department: String(raw.department || ''),
    jobTitle: String(raw.jobTitle || raw.designation || ''),
    status: String(raw.status || 'ACTIVE')
      .trim()
      .toUpperCase(),
    lastActiveAt: raw.lastActiveAt || raw.lastLoginAt || null,
    createdAt: raw.createdAt || null,
  };
}

function extractListPayload(data, params = {}, defaultPageSize = DEFAULT_USERS_PAGE_SIZE) {
  const safeData = data && typeof data === 'object' ? data : {};
  const rawList = Array.isArray(data)
    ? data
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
    pagination: {
      page: Number(safeData.page) || safePage,
      pageSize: resolvedPageSize,
      totalItems,
      totalPages,
    },
  };
}

/**
 * List platform users with search, role, status filters, and pagination.
 */
export async function listUsers(params = {}) {
  const config = getSettingsConfig();
  if (!config.hasUsersContract) {
    throw createApiContractPendingError('User Management', 'VITE_USERS_ENDPOINT');
  }

  const response = await http.get(config.usersEndpoint, {
    params: {
      search: params.search?.trim() || undefined,
      role: params.role && params.role !== 'ALL' ? params.role : undefined,
      status: params.status && params.status !== 'ALL' ? params.status : undefined,
      page: params.page || 1,
      pageSize: params.pageSize || DEFAULT_USERS_PAGE_SIZE,
    },
  });

  const data = response?.data ?? {};
  const { rawList, pagination } = extractListPayload(data, params, DEFAULT_USERS_PAGE_SIZE);
  const items = rawList.map(normalizeUserRecord).filter(Boolean);
  const rawCaps =
    data.capabilities && typeof data.capabilities === 'object' ? data.capabilities : {};

  return {
    items,
    pagination,
    summary: data.summary || null,
    capabilities: {
      canCreate: Boolean(rawCaps.canCreate ?? true),
      canEdit: Boolean(rawCaps.canEdit ?? true),
      canToggleStatus: Boolean(rawCaps.canToggleStatus ?? true),
    },
  };
}

/**
 * Invite or create a platform user.
 */
export async function createUser(payload) {
  const config = getSettingsConfig();
  if (!config.hasUsersContract) {
    throw createApiContractPendingError('User Management', 'VITE_USERS_ENDPOINT');
  }

  const parsed = userFormSchema.parse(payload);
  const requestBody = { ...parsed };
  if (!requestBody.password) {
    delete requestBody.password;
  }
  const response = await http.post(config.usersEndpoint, requestBody);
  const data = response?.data ?? {};
  return {
    item: normalizeUserRecord(data.item || data),
  };
}

/**
 * Update a user account's metadata or role assignment.
 */
export async function updateUser(userId, payload) {
  const config = getSettingsConfig();
  if (!config.hasUsersContract) {
    throw createApiContractPendingError('User Management', 'VITE_USERS_ENDPOINT');
  }

  const parsed = userFormSchema.parse(payload);
  const requestBody = { ...parsed };
  if (!requestBody.password) {
    delete requestBody.password;
  }
  const response = await http.patch(
    `${config.usersEndpoint}/${encodeURIComponent(userId)}`,
    requestBody
  );
  const data = response?.data ?? {};
  return {
    item: normalizeUserRecord(data.item || data),
  };
}

/**
 * Toggle user account status (e.g., ACTIVE <-> SUSPENDED).
 */
export async function toggleUserStatus(userId, nextStatus) {
  const config = getSettingsConfig();
  if (!config.hasUsersContract) {
    throw createApiContractPendingError('User Management', 'VITE_USERS_ENDPOINT');
  }

  const normalizedStatus = String(nextStatus || 'ACTIVE')
    .trim()
    .toUpperCase();

  const response = await http.patch(`${config.usersEndpoint}/${encodeURIComponent(userId)}/status`, {
    status: normalizedStatus,
  });
  const data = response?.data ?? {};
  return {
    item: normalizeUserRecord(data.item || data),
  };
}

/**
 * Fetch PRD Roles & Permissions Matrix.
 * Backend remains authoritative for all role and permission enforcement.
 */
export async function fetchRolesMatrix() {
  const config = getSettingsConfig();
  if (!config.hasRolesContract) {
    throw createApiContractPendingError('Roles & Permissions Matrix', 'VITE_ROLES_ENDPOINT');
  }

  const response = await http.get(config.rolesEndpoint);
  const data = response?.data ?? {};
  const roles =
    Array.isArray(data.roles) && data.roles.length
      ? data.roles.map((role) => ({
          id: role.id || role.code,
          label: role.label || role.name || role.code,
          portal: role.portal || role.portalScope || '',
          description: role.description || '',
          userCount: typeof role.userCount === 'number' ? role.userCount : undefined,
        }))
      : PRD_ROLE_DEFINITIONS;
  const rawMatrix = Array.isArray(data.matrix) ? data.matrix : [];
  const matrix = rawMatrix.map((row) => {
    if (row.roles && typeof row.roles === 'object') {
      return row;
    }
    const mappedRoles = {};
    if (row.grantedByRole && typeof row.grantedByRole === 'object') {
      for (const [roleCode, allowed] of Object.entries(row.grantedByRole)) {
        mappedRoles[roleCode] = allowed ? 'Granted' : 'Restricted';
      }
    }
    return {
      id: row.id || row.permission,
      module: row.module || row.permission,
      description: row.description || '',
      roles: mappedRoles,
    };
  });
  const rawCaps =
    data.capabilities && typeof data.capabilities === 'object' ? data.capabilities : {};

  return {
    roles,
    matrix,
    authorityNotice: String(data.authorityNotice || BACKEND_AUTHORITY_NOTICE),
    capabilities: {
      canEditPermissions: Boolean(rawCaps.canEditPermissions),
    },
  };
}

function normalizeOrganizationSettings(raw = {}) {
  return {
    companyName: String(raw.companyName || ''),
    legalName: String(raw.legalName || ''),
    supportEmail: String(raw.supportEmail || ''),
    supportPhone: String(raw.supportPhone || ''),
    websiteUrl: String(raw.websiteUrl || ''),
    defaultTimezone: String(raw.defaultTimezone || 'Asia/Kolkata'),
    defaultCurrency: String(raw.defaultCurrency || 'INR'),
    gstOrTaxId: String(raw.gstOrTaxId || ''),
    businessAddress: String(raw.businessAddress || ''),
    paymentBeneficiaryName: String(raw.paymentBeneficiaryName || ''),
    paymentBankName: String(raw.paymentBankName || ''),
    paymentAccountNumber: String(raw.paymentAccountNumber || ''),
    paymentIfscCode: String(raw.paymentIfscCode || ''),
    paymentUpiId: String(raw.paymentUpiId || ''),
    paymentInstructions: String(raw.paymentInstructions || ''),
    updatedAt: raw.updatedAt || null,
  };
}

/**
 * Fetch Organization Settings.
 */
export async function fetchOrganizationSettings() {
  const config = getSettingsConfig();
  if (!config.hasOrgSettingsContract) {
    throw createApiContractPendingError('Organization Settings', 'VITE_ORG_SETTINGS_ENDPOINT');
  }

  const response = await http.get(config.orgSettingsEndpoint);
  const data = response?.data ?? {};
  const rawCaps =
    data.capabilities && typeof data.capabilities === 'object' ? data.capabilities : {};
  return {
    item: normalizeOrganizationSettings(data.item || data),
    capabilities: {
      canEdit: Boolean(rawCaps.canEdit ?? true),
    },
  };
}

/**
 * Save Organization Settings.
 */
export async function updateOrganizationSettings(payload) {
  const config = getSettingsConfig();
  if (!config.hasOrgSettingsContract) {
    throw createApiContractPendingError('Organization Settings', 'VITE_ORG_SETTINGS_ENDPOINT');
  }

  const parsed = organizationSettingsSchema.parse(payload);
  const response = await http.put(config.orgSettingsEndpoint, parsed);
  const data = response?.data ?? {};
  return {
    item: normalizeOrganizationSettings(data.item || data),
  };
}

function normalizeNotificationSettings(raw = {}) {
  return {
    digestFrequency: String(raw.digestFrequency || 'DAILY')
      .trim()
      .toUpperCase(),
    escalationEmail: String(raw.escalationEmail || ''),
    enableEmailNotifications: Boolean(raw.enableEmailNotifications ?? true),
    enableInAppNotifications: Boolean(raw.enableInAppNotifications ?? true),
    notifyOnNewEnquiry: Boolean(raw.notifyOnNewEnquiry ?? true),
    notifyOnQuotationApproval: Boolean(raw.notifyOnQuotationApproval ?? true),
    notifyOnSupportEscalation: Boolean(raw.notifyOnSupportEscalation ?? true),
    notifyOnInvoiceOverdue: Boolean(raw.notifyOnInvoiceOverdue ?? true),
    updatedAt: raw.updatedAt || null,
  };
}

/**
 * Fetch Organization Notification Settings.
 */
export async function fetchNotificationSettings() {
  const config = getSettingsConfig();
  if (!config.hasNotificationSettingsContract) {
    throw createApiContractPendingError(
      'Notification Settings',
      'VITE_NOTIFICATION_SETTINGS_ENDPOINT'
    );
  }

  const response = await http.get(config.notificationSettingsEndpoint);
  const data = response?.data ?? {};
  const rawCaps =
    data.capabilities && typeof data.capabilities === 'object' ? data.capabilities : {};
  return {
    item: normalizeNotificationSettings(data.item || data),
    capabilities: {
      canEdit: Boolean(rawCaps.canEdit ?? true),
    },
  };
}

/**
 * Save Organization Notification Settings.
 */
export async function updateNotificationSettings(payload) {
  const config = getSettingsConfig();
  if (!config.hasNotificationSettingsContract) {
    throw createApiContractPendingError(
      'Notification Settings',
      'VITE_NOTIFICATION_SETTINGS_ENDPOINT'
    );
  }

  const parsed = notificationSettingsSchema.parse(payload);
  const response = await http.put(config.notificationSettingsEndpoint, parsed);
  const data = response?.data ?? {};
  return {
    item: normalizeNotificationSettings(data.item || data),
  };
}

export const DEFAULT_WEBSITE_PLAN_PRICES = Object.freeze({
  basicPlanPrice: '₹2,999',
  standardPlanPrice: '₹4,999',
  premiumPlanPrice: '₹12,999',
  enterprisePlanPrice: '₹24,999+',
});

function normalizeCmsSettings(raw = {}) {
  return {
    siteTitle: String(raw.siteTitle || 'Friendship — IT Services & IT Consulting'),
    metaDescription: String(raw.metaDescription || ''),
    announcementBannerEnabled: Boolean(raw.announcementBannerEnabled ?? false),
    announcementBannerText: String(raw.announcementBannerText || ''),
    maintenanceMode: Boolean(raw.maintenanceMode ?? false),
    basicPlanPrice: String(raw.basicPlanPrice || DEFAULT_WEBSITE_PLAN_PRICES.basicPlanPrice),
    standardPlanPrice: String(
      raw.standardPlanPrice || DEFAULT_WEBSITE_PLAN_PRICES.standardPlanPrice
    ),
    premiumPlanPrice: String(raw.premiumPlanPrice || DEFAULT_WEBSITE_PLAN_PRICES.premiumPlanPrice),
    enterprisePlanPrice: String(
      raw.enterprisePlanPrice || DEFAULT_WEBSITE_PLAN_PRICES.enterprisePlanPrice
    ),
    updatedAt: raw.updatedAt || null,
  };
}

/**
 * Fetch Public Website Content Settings ONLY if CMS API exists.
 * Strictly gated behind VITE_CMS_SETTINGS_ENDPOINT and capabilities.hasCmsApi.
 * Never returns fake editable CMS settings when VITE_CMS_SETTINGS_ENDPOINT is absent.
 */
export async function fetchCmsSettings() {
  const config = getSettingsConfig();
  if (!config.hasCmsContract) {
    return {
      configured: false,
      hasCmsApi: false,
      item: null,
      capabilities: {
        hasCmsApi: false,
        canEditCms: false,
        canEditWebsitePrices: false,
      },
      reason: 'VITE_CMS_SETTINGS_ENDPOINT is not configured.',
    };
  }

  const response = await http.get(config.cmsSettingsEndpoint);
  const data = response?.data ?? {};
  const rawCaps =
    data.capabilities && typeof data.capabilities === 'object' ? data.capabilities : {};
  const hasCmsApi = Boolean(rawCaps.hasCmsApi ?? data.hasCmsApi ?? true);

  if (!hasCmsApi) {
    return {
      configured: true,
      hasCmsApi: false,
      item: null,
      capabilities: {
        hasCmsApi: false,
        canEditCms: false,
        canEditWebsitePrices: false,
      },
      reason: 'Backend capabilities.hasCmsApi is disabled.',
    };
  }

  return {
    configured: true,
    hasCmsApi: true,
    item: normalizeCmsSettings(data.item || data),
    capabilities: {
      hasCmsApi: true,
      canEditCms: Boolean(rawCaps.canEditCms ?? true),
      canEditWebsitePrices: Boolean(rawCaps.canEditWebsitePrices ?? false),
    },
    reason: '',
  };
}

/**
 * Save Public Website Content Settings when CMS API is configured and enabled.
 */
export async function updateCmsSettings(payload) {
  const config = getSettingsConfig();
  if (!config.hasCmsContract) {
    throw createApiContractPendingError(
      'Public Website Content Settings',
      'VITE_CMS_SETTINGS_ENDPOINT'
    );
  }

  const parsed = cmsSettingsSchema.parse(payload);
  const response = await http.put(config.cmsSettingsEndpoint, parsed);
  const data = response?.data ?? {};
  return {
    item: normalizeCmsSettings(data.item || data),
  };
}

function normalizeAdminProfile(raw = {}) {
  const prefs = raw.preferences && typeof raw.preferences === 'object' ? raw.preferences : {};
  return {
    id: String(raw.id || ''),
    name: String(raw.name || ''),
    email: String(raw.email || ''),
    role: String(raw.role || ROLES.ADMIN)
      .trim()
      .toUpperCase(),
    permissionsSummary: Array.isArray(raw.permissionsSummary)
      ? raw.permissionsSummary.map((item) => String(item))
      : Array.isArray(raw.permissions)
        ? raw.permissions.map((item) => String(item))
        : [],
    phone: String(raw.phone || ''),
    jobTitle: String(raw.jobTitle || ''),
    department: String(raw.department || ''),
    timezone: String(raw.timezone || 'Asia/Kolkata'),
    lastSignInAt: raw.lastSignInAt || null,
    updatedAt: raw.updatedAt || null,
    preferences: {
      notifyNewEnquiries: Boolean(prefs.notifyNewEnquiries ?? true),
      notifySupportEscalations: Boolean(prefs.notifySupportEscalations ?? true),
      notifyBillingAlerts: Boolean(prefs.notifyBillingAlerts ?? true),
      notifySecurityAuditEvents: Boolean(prefs.notifySecurityAuditEvents ?? true),
      notifyDailyDigest: Boolean(prefs.notifyDailyDigest ?? false),
    },
  };
}

/**
 * Fetch Admin Profile & personal notification preferences.
 */
export async function fetchAdminProfile() {
  const config = getSettingsConfig();
  if (!config.hasAdminProfileContract) {
    throw createApiContractPendingError('Admin Profile', 'VITE_ADMIN_PROFILE_ENDPOINT');
  }

  const response = await http.get(config.adminProfileEndpoint);
  const data = response?.data ?? {};
  const rawCaps =
    data.capabilities && typeof data.capabilities === 'object' ? data.capabilities : {};
  return {
    item: normalizeAdminProfile(data.item || data),
    capabilities: {
      canEditProfile: Boolean(rawCaps.canEditProfile ?? true),
      canEditPreferences: Boolean(rawCaps.canEditPreferences ?? true),
    },
  };
}

/**
 * Update Admin Profile & personal notification preferences.
 */
export async function updateAdminProfile(payload) {
  const config = getSettingsConfig();
  if (!config.hasAdminProfileContract) {
    throw createApiContractPendingError('Admin Profile', 'VITE_ADMIN_PROFILE_ENDPOINT');
  }

  const parsed = adminProfileSchema.parse(payload);
  const requestBody = {
    name: parsed.name,
    phone: parsed.phone,
    jobTitle: parsed.jobTitle,
    department: parsed.department,
    timezone: parsed.timezone,
    preferences: {
      notifyNewEnquiries: parsed.notifyNewEnquiries,
      notifySupportEscalations: parsed.notifySupportEscalations,
      notifyBillingAlerts: parsed.notifyBillingAlerts,
      notifySecurityAuditEvents: parsed.notifySecurityAuditEvents,
      notifyDailyDigest: parsed.notifyDailyDigest,
    },
  };

  const response = await http.put(config.adminProfileEndpoint, requestBody);
  const data = response?.data ?? {};
  return {
    item: normalizeAdminProfile(data.item || data),
  };
}

export async function deleteUser(userId) {
  const config = getSettingsConfig();
  const safeId = String(userId || '').trim();

  if (!config.hasUsersContract) {
    throw createApiContractPendingError('Users & Roles', 'VITE_USERS_ENDPOINT');
  }

  const response = await http.delete(`${config.usersEndpoint}/${encodeURIComponent(safeId)}`);
  return { message: response?.data?.message || 'User account deleted.' };
}
