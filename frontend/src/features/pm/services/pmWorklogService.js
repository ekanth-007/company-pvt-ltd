import { http } from '@/services/api/http';

export const API_CONTRACT_PENDING_CODE = 'API_CONTRACT_PENDING';
export const DEFAULT_WORKLOGS_PAGE_SIZE = 10;

function readEnvValue(key) {
  const value = import.meta.env?.[key];
  return typeof value === 'string' ? value.trim() : '';
}

export function getPmWorklogServiceConfig() {
  const endpoint = readEnvValue('VITE_PM_WORKLOGS_ENDPOINT').replace(/\/+$/, '');
  return { endpoint, isConfigured: Boolean(endpoint) };
}

function createPendingContractError(actionLabel) {
  const error = new Error(
    `${actionLabel} is unavailable because the backend PM Worklogs API contract is pending (VITE_PM_WORKLOGS_ENDPOINT is not configured).`
  );
  error.status = null;
  error.code = API_CONTRACT_PENDING_CODE;
  error.fieldErrors = null;
  error.isNetworkError = false;
  error.isUnauthorized = false;
  error.isForbidden = false;
  error.isSessionExpired = false;
  error.isConfigurationError = true;
  return error;
}

function normalizeWorklog(raw) {
  if (!raw || typeof raw !== 'object') return null;
  return {
    id: String(raw.id ?? ''),
    projectId: raw.projectId ? String(raw.projectId) : null,
    projectName: String(raw.projectName || ''),
    taskId: raw.taskId ? String(raw.taskId) : null,
    taskTitle: String(raw.taskTitle || ''),
    userId: raw.userId ? String(raw.userId) : null,
    userName: String(raw.userName || ''),
    workDate: raw.workDate || null,
    hours: Number.isFinite(Number(raw.hours)) ? Number(raw.hours) : 0,
    description: String(raw.description || ''),
    status: String(raw.status || 'LOGGED'),
    createdAt: raw.createdAt || null,
    updatedAt: raw.updatedAt || null,
  };
}

function normalizeSummary(raw) {
  if (!raw || typeof raw !== 'object') return null;
  return {
    projectId: raw.projectId ? String(raw.projectId) : null,
    projectName: String(raw.projectName || ''),
    dateFrom: raw.dateFrom || null,
    dateTo: raw.dateTo || null,
    totalHours: Number.isFinite(Number(raw.totalHours)) ? Number(raw.totalHours) : 0,
    entryCount: Number.isFinite(Number(raw.entryCount)) ? Number(raw.entryCount) : 0,
    byUser: Array.isArray(raw.byUser)
      ? raw.byUser.map((u) => ({
          userId: u.userId ? String(u.userId) : null,
          userName: String(u.userName || ''),
          totalHours: Number.isFinite(Number(u.totalHours)) ? Number(u.totalHours) : 0,
          entryCount: Number.isFinite(Number(u.entryCount)) ? Number(u.entryCount) : 0,
        }))
      : [],
  };
}

export function parsePositiveNumericId(value, fieldName, { required = false } = {}) {
  const raw = value === null || value === undefined ? '' : String(value).trim();
  if (!raw) {
    if (required) {
      const error = new Error(`${fieldName} is required.`);
      error.status = 400;
      error.code = 'MISSING_PARAMETER';
      error.fieldErrors = { [fieldName]: `${fieldName} is required.` };
      throw error;
    }
    return undefined;
  }

  if (!/^\d+$/.test(raw)) {
    const error = new Error(
      `Invalid value '${raw}' for ${fieldName}. Expected a positive numeric ID.`
    );
    error.status = 400;
    error.code = 'INVALID_PARAMETER';
    error.fieldErrors = {
      [fieldName]: `Invalid value '${raw}' for ${fieldName}. Expected a positive numeric ID.`,
    };
    throw error;
  }

  const parsed = Number(raw);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) {
    const error = new Error(`${fieldName} must be a positive number.`);
    error.status = 400;
    error.code = 'INVALID_PARAMETER';
    error.fieldErrors = { [fieldName]: `${fieldName} must be a positive number.` };
    throw error;
  }

  return parsed;
}

export async function listWorklogs({
  projectId = null,
  userId = null,
  dateFrom = null,
  dateTo = null,
  page = 1,
  pageSize = DEFAULT_WORKLOGS_PAGE_SIZE,
} = {}) {
  const validProjectId = parsePositiveNumericId(projectId, 'projectId');
  const validUserId = parsePositiveNumericId(userId, 'userId');
  const { endpoint } = getPmWorklogServiceConfig();
  if (!endpoint) {
    throw createPendingContractError('Loading worklogs');
  }
  const safePage = Math.max(1, Number(page) || 1);
  const safePageSize = Math.max(1, Number(pageSize) || DEFAULT_WORKLOGS_PAGE_SIZE);

  const response = await http.get(endpoint, {
    params: {
      projectId: validProjectId,
      userId: validUserId,
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
      page: safePage,
      pageSize: safePageSize,
    },
  });
  const data = response?.data || {};
  const rawList = Array.isArray(data.items) ? data.items : [];
  const items = rawList.map(normalizeWorklog).filter(Boolean);
  return {
    items,
    total: Number(data.total ?? data.totalElements ?? items.length) || items.length,
    page: Number(data.page ?? safePage) || safePage,
    pageSize: Number(data.pageSize ?? data.size ?? safePageSize) || safePageSize,
    totalPages: Number(data.totalPages) || Math.max(1, Math.ceil(items.length / safePageSize)),
    capabilities: data.capabilities && typeof data.capabilities === 'object' ? data.capabilities : { canApprove: false, canCreate: true },
    mode: 'api',
  };
}

export async function getWorklogById(id) {
  const safeId = String(id ?? '').trim();
  if (!safeId) {
    const error = new Error('Worklog ID is required.');
    error.status = 404;
    error.code = 'NOT_FOUND';
    return Promise.reject(error);
  }
  const validId = parsePositiveNumericId(safeId, 'id', { required: true });
  const { endpoint } = getPmWorklogServiceConfig();
  if (!endpoint) {
    throw createPendingContractError('Loading worklog detail');
  }
  const response = await http.get(`${endpoint}/${encodeURIComponent(String(validId))}`);
  const data = response?.data || {};
  const item = normalizeWorklog(data);
  if (!item || !item.id) {
    const error = new Error('Worklog not found.');
    error.status = 404;
    error.code = 'NOT_FOUND';
    return Promise.reject(error);
  }
  return { item, mode: 'api' };
}

export async function createWorklog(payload) {
  const validProjectId = parsePositiveNumericId(payload?.projectId, 'projectId', {
    required: true,
  });
  const validTaskId = parsePositiveNumericId(payload?.taskId, 'taskId');
  const { endpoint } = getPmWorklogServiceConfig();
  if (!endpoint) {
    throw createPendingContractError('Creating a worklog');
  }
  const response = await http.post(endpoint, {
    ...payload,
    projectId: validProjectId,
    taskId: validTaskId ?? null,
  });
  const data = response?.data || {};
  const item = normalizeWorklog(data);
  return { item, mode: 'api' };
}

export async function approveWorklog(id) {
  const safeId = String(id ?? '').trim();
  if (!safeId) {
    const error = new Error('Worklog ID is required.');
    error.status = 404;
    error.code = 'NOT_FOUND';
    return Promise.reject(error);
  }
  const validId = parsePositiveNumericId(safeId, 'id', { required: true });
  const { endpoint } = getPmWorklogServiceConfig();
  if (!endpoint) {
    throw createPendingContractError('Approving a worklog');
  }
  const response = await http.patch(`${endpoint}/${encodeURIComponent(String(validId))}/approve`);
  const data = response?.data || {};
  const item = normalizeWorklog(data);
  return { item, mode: 'api' };
}

export async function deleteWorklog(id) {
  const safeId = String(id ?? '').trim();
  if (!safeId) {
    const error = new Error('Worklog ID is required.');
    error.status = 404;
    error.code = 'NOT_FOUND';
    return Promise.reject(error);
  }
  const validId = parsePositiveNumericId(safeId, 'id', { required: true });
  const { endpoint } = getPmWorklogServiceConfig();
  if (!endpoint) {
    throw createPendingContractError('Deleting a worklog');
  }
  const response = await http.delete(`${endpoint}/${encodeURIComponent(String(validId))}`);
  return { message: response?.data?.message || 'Worklog deleted.', mode: 'api' };
}

export async function getWorklogSummary({ projectId = null, dateFrom = null, dateTo = null } = {}) {
  const validProjectId = parsePositiveNumericId(projectId, 'projectId', { required: true });
  const { endpoint } = getPmWorklogServiceConfig();
  if (!endpoint) {
    throw createPendingContractError('Loading worklog summary');
  }
  const response = await http.get(`${endpoint}/summary`, {
    params: {
      projectId: validProjectId,
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
    },
  });
  const data = response?.data || {};
  return { summary: normalizeSummary(data), mode: 'api' };
}
