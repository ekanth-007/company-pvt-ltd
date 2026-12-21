import {
  COMMENT_VISIBILITIES,
  TASK_PRIORITIES,
  TASK_STATUSES,
} from '@/features/tasks/constants/taskVocabulary';
import { http } from '@/services/api/http';

export const API_CONTRACT_PENDING_CODE = 'API_CONTRACT_PENDING';
export const DEFAULT_TASKS_PAGE_SIZE = 5;

function readEnvValue(key) {
  const value = import.meta.env?.[key];
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * Read optional Tasks API endpoint from Vite env.
 * Never invents or falls back to unapproved production API paths.
 */
export function getTasksServiceConfig() {
  const endpoint = readEnvValue('VITE_TASKS_ENDPOINT').replace(/\/+$/, '');

  return {
    endpoint,
    isConfigured: Boolean(endpoint),
  };
}

function createPendingContractError(actionLabel) {
  const error = new Error(
    `${actionLabel} is unavailable because the backend Tasks API contract is pending (VITE_TASKS_ENDPOINT is not configured).`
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

function createNotFoundError(message = 'Task not found.') {
  const error = new Error(message);
  error.status = 404;
  error.code = 'NOT_FOUND';
  error.fieldErrors = null;
  error.isNetworkError = false;
  error.isUnauthorized = false;
  error.isForbidden = false;
  error.isSessionExpired = false;
  return error;
}

function normalizeVisibility(rawVisibility) {
  const key = String(rawVisibility || 'INTERNAL_ONLY')
    .trim()
    .toUpperCase();
  return COMMENT_VISIBILITIES.includes(key) ? key : 'INTERNAL_ONLY';
}

function normalizeComment(raw, index = 0) {
  if (!raw || typeof raw !== 'object') return null;
  return {
    id: String(raw.id ?? `cmt-${index + 1}`),
    authorName: String(raw.authorName || raw.author?.name || 'Staff Member'),
    authorRole: String(raw.authorRole || raw.author?.role || ''),
    body: String(raw.body || raw.content || raw.message || ''),
    visibility: normalizeVisibility(raw.visibility),
    createdAt: raw.createdAt || null,
  };
}

function normalizeActivity(raw, index = 0) {
  if (!raw || typeof raw !== 'object') return null;
  return {
    id: String(raw.id ?? `act-${index + 1}`),
    action: String(raw.action || 'UPDATED').toUpperCase(),
    summary: String(raw.summary || raw.note || raw.description || ''),
    actorName: String(raw.actorName || raw.actor?.name || 'System'),
    visibility: normalizeVisibility(raw.visibility),
    createdAt: raw.createdAt || null,
  };
}

function normalizeCapabilities(rawCapabilities, fallback = false) {
  const cap = rawCapabilities && typeof rawCapabilities === 'object' ? rawCapabilities : {};
  return {
    canCreate: cap.canCreate !== undefined ? Boolean(cap.canCreate) : Boolean(fallback),
    canEdit: cap.canEdit !== undefined ? Boolean(cap.canEdit) : Boolean(fallback),
    canAssign: cap.canAssign !== undefined ? Boolean(cap.canAssign) : Boolean(fallback),
    canChangeStatus:
      cap.canChangeStatus !== undefined ? Boolean(cap.canChangeStatus) : Boolean(fallback),
    canComment: cap.canComment !== undefined ? Boolean(cap.canComment) : Boolean(fallback),
  };
}

function normalizeTask(raw) {
  if (!raw || typeof raw !== 'object') return null;

  const rawStatus = String(raw.status || 'TODO')
    .trim()
    .toUpperCase();
  const status = TASK_STATUSES.includes(rawStatus) ? rawStatus : rawStatus || 'TODO';

  const rawPriority = String(raw.priority || 'MEDIUM')
    .trim()
    .toUpperCase();
  const priority = TASK_PRIORITIES.includes(rawPriority) ? rawPriority : rawPriority || 'MEDIUM';

  const comments = Array.isArray(raw.comments)
    ? raw.comments.map(normalizeComment).filter(Boolean)
    : [];
  const activityHistory = Array.isArray(raw.activityHistory)
    ? raw.activityHistory.map(normalizeActivity).filter(Boolean)
    : [];

  return {
    id: String(raw.id ?? ''),
    title: String(raw.title || raw.name || 'Untitled Task'),
    description: String(raw.description || ''),
    status,
    priority,
    assigneeId: raw.assigneeId ? String(raw.assigneeId) : null,
    assigneeName: String(raw.assigneeName || raw.assignee?.name || ''),
    projectId: raw.projectId ? String(raw.projectId) : null,
    projectName: String(raw.projectName || raw.project?.name || ''),
    dueDate: raw.dueDate || null,
    blockedReason: String(raw.blockedReason || ''),
    isBlocked: typeof raw.isBlocked === 'boolean' ? raw.isBlocked : status === 'BLOCKED',
    isOverdue: typeof raw.isOverdue === 'boolean' ? raw.isOverdue : undefined,
    progressPercent: Number.isFinite(Number(raw.progressPercent)) ? Number(raw.progressPercent) : 0,
    reviewFeedback: raw.reviewFeedback || '',
    submittedAt: raw.submittedAt || null,
    reviewedAt: raw.reviewedAt || null,
    reviewerName: raw.reviewerName || '',
    reviews: Array.isArray(raw.reviews) ? raw.reviews : [],
    attachments: Array.isArray(raw.attachments) ? raw.attachments : [],
    comments,
    activityHistory,
    createdAt: raw.createdAt || null,
    updatedAt: raw.updatedAt || null,
    capabilities: raw.capabilities ? normalizeCapabilities(raw.capabilities, false) : undefined,
  };
}

/**
 * Fetch paginated/filtered tasks list.
 */
export async function listTasks({
  search = '',
  status = 'ALL',
  priority = 'ALL',
  assignee = 'ALL',
  blockedOnly = false,
  overdueOnly = false,
  page = 1,
  pageSize = DEFAULT_TASKS_PAGE_SIZE,
} = {}) {
  const { endpoint } = getTasksServiceConfig();
  if (!endpoint) {
    throw createPendingContractError('Loading tasks');
  }

  const normalizedStatus = String(status || 'ALL')
    .trim()
    .toUpperCase();
  const normalizedPriority = String(priority || 'ALL')
    .trim()
    .toUpperCase();
  const normalizedAssignee = String(assignee || 'ALL').trim();
  const trimmedSearch = String(search || '').trim();
  const safePage = Math.max(1, Number(page) || 1);
  const safePageSize = Math.max(1, Number(pageSize) || DEFAULT_TASKS_PAGE_SIZE);

  const response = await http.get(endpoint, {
    params: {
      search: trimmedSearch || undefined,
      status: normalizedStatus !== 'ALL' ? normalizedStatus : undefined,
      priority: normalizedPriority !== 'ALL' ? normalizedPriority : undefined,
      assignee: normalizedAssignee !== 'ALL' ? normalizedAssignee : undefined,
      blockedOnly: blockedOnly ? true : undefined,
      overdueOnly: overdueOnly ? true : undefined,
      page: safePage,
      pageSize: safePageSize,
    },
  });
  const data = response?.data || {};
  const rawList = Array.isArray(data)
    ? data
    : Array.isArray(data.items)
      ? data.items
      : Array.isArray(data.tasks)
        ? data.tasks
        : Array.isArray(data.data)
          ? data.data
          : [];

  const items = rawList.map(normalizeTask).filter(Boolean);
  const total = Number(data.total ?? data.totalElements ?? items.length) || items.length;
  const resolvedPageSize = Number(data.pageSize ?? data.size ?? safePageSize) || safePageSize;
  const totalPages =
    Number(data.totalPages) || Math.max(1, Math.ceil(total / Math.max(1, resolvedPageSize)));

  const assignees = Array.isArray(data.assignees)
    ? data.assignees.map(String).filter(Boolean)
    : Array.from(new Set(items.map((item) => item.assigneeName).filter(Boolean))).sort();

  return {
    items,
    total,
    page: Number(data.page ?? safePage) || safePage,
    pageSize: resolvedPageSize,
    totalPages,
    assignees,
    capabilities: normalizeCapabilities(data.capabilities, false),
    summary: data.summary && typeof data.summary === 'object' ? data.summary : null,
    mode: 'api',
  };
}

/**
 * Fetch a single task detail record by ID.
 */
export async function getTaskById(id) {
  const { endpoint } = getTasksServiceConfig();
  const safeId = String(id || '').trim();

  if (!safeId) {
    throw createNotFoundError('Task ID is required.');
  }
  if (!endpoint) {
    throw createPendingContractError('Loading task detail');
  }

  const response = await http.get(`${endpoint}/${encodeURIComponent(safeId)}`);
  const data = response?.data || {};
  const candidate =
    data.item && typeof data.item === 'object'
      ? data.item
      : data.task && typeof data.task === 'object'
        ? data.task
        : data.data && typeof data.data === 'object' && !Array.isArray(data.data)
          ? data.data
          : data;

  const item = normalizeTask(candidate);
  if (!item || !item.id) {
    throw createNotFoundError();
  }

  return {
    item,
    capabilities: normalizeCapabilities(data.capabilities ?? candidate.capabilities, false),
    mode: 'api',
  };
}

/**
 * Create a new task via configured backend endpoint.
 */
export async function createTask(payload) {
  const { endpoint } = getTasksServiceConfig();
  if (!endpoint) {
    throw createPendingContractError('Creating a task');
  }

  const response = await http.post(endpoint, payload);
  const data = response?.data || {};
  const candidate = data.item || data.task || data.data || data;
  return {
    item: normalizeTask(candidate),
    capabilities: normalizeCapabilities(data.capabilities ?? candidate.capabilities, false),
    mode: 'api',
  };
}

/**
 * Update task fields via configured backend endpoint.
 */
export async function updateTask({ id, ...payload }) {
  const { endpoint } = getTasksServiceConfig();
  const safeId = String(id || '').trim();

  if (!safeId) {
    throw createNotFoundError('Task ID is required.');
  }
  if (!endpoint) {
    throw createPendingContractError('Updating a task');
  }

  const response = await http.patch(`${endpoint}/${encodeURIComponent(safeId)}`, payload);
  const data = response?.data || {};
  const candidate = data.item || data.task || data.data || data;
  return {
    item: normalizeTask(candidate),
    capabilities: normalizeCapabilities(data.capabilities ?? candidate.capabilities, false),
    mode: 'api',
  };
}

/**
 * Assign or reassign a task.
 */
export async function assignTask({ id, assigneeId = null, assigneeName, note = '' }) {
  const { endpoint } = getTasksServiceConfig();
  const safeId = String(id || '').trim();
  const trimmedAssignee = String(assigneeName || '').trim();

  if (!safeId) {
    throw createNotFoundError('Task ID is required.');
  }
  if (!endpoint) {
    throw createPendingContractError('Assigning a task');
  }

  const response = await http.patch(`${endpoint}/${encodeURIComponent(safeId)}`, {
    assigneeId: assigneeId || undefined,
    assigneeName: trimmedAssignee,
    note: String(note || '').trim() || undefined,
  });
  const data = response?.data || {};
  const candidate = data.item || data.task || data.data || data;
  return {
    item: normalizeTask(candidate),
    capabilities: normalizeCapabilities(data.capabilities ?? candidate.capabilities, false),
    mode: 'api',
  };
}

/**
 * Update a task's status (and optional blockedReason / note).
 */
export async function updateTaskStatus({ id, status, blockedReason = '', note = '' }) {
  const { endpoint } = getTasksServiceConfig();
  const safeId = String(id || '').trim();
  const targetStatus = String(status || '')
    .trim()
    .toUpperCase();

  if (!TASK_STATUSES.includes(targetStatus)) {
    throw new Error(`Invalid task status "${status}".`);
  }
  if (!endpoint) {
    throw createPendingContractError('Updating task status');
  }

  const response = await http.patch(`${endpoint}/${encodeURIComponent(safeId)}`, {
    status: targetStatus,
    blockedReason:
      targetStatus === 'BLOCKED' ? String(blockedReason || '').trim() || undefined : undefined,
    note: String(note || '').trim() || undefined,
  });
  const data = response?.data || {};
  const candidate = data.item || data.task || data.data || data;
  return {
    item: normalizeTask(candidate),
    capabilities: normalizeCapabilities(data.capabilities ?? candidate.capabilities, false),
    mode: 'api',
  };
}

/**
 * Add an INTERNAL_ONLY or CLIENT_VISIBLE comment to a task.
 */
export async function addTaskComment({ id, body, visibility = 'INTERNAL_ONLY' }) {
  const { endpoint } = getTasksServiceConfig();
  const safeId = String(id || '').trim();
  const safeVisibility = normalizeVisibility(visibility);
  const trimmedBody = String(body || '').trim();

  if (!safeId) {
    throw createNotFoundError('Task ID is required.');
  }
  if (!endpoint) {
    throw createPendingContractError('Adding a task comment');
  }

  const response = await http.post(`${endpoint}/${encodeURIComponent(safeId)}/comments`, {
    body: trimmedBody,
    visibility: safeVisibility,
  });
  const data = response?.data || {};
  const candidate = data.item || data.task || data.data || data;
  return {
    item: normalizeTask(candidate),
    comment: data.comment ? normalizeComment(data.comment) : null,
    mode: 'api',
  };
}

export async function listReviewQueue(params = {}) {
  const { endpoint } = getTasksServiceConfig();
  if (!endpoint) {
    throw createPendingContractError('Loading task review queue');
  }
  const response = await http.get(`${endpoint}/review-queue`, { params });
  const data = response?.data || {};
  const rawList = Array.isArray(data.items) ? data.items : [];
  return {
    items: rawList.map(normalizeTask).filter(Boolean),
    pagination: data.pagination || { page: 1, pageSize: 20, totalItems: rawList.length, totalPages: 1 },
    summary: data.summary || { reviewCount: rawList.length },
  };
}

export async function reviewTask({ id, decision, feedback = '' }) {
  const { endpoint } = getTasksServiceConfig();
  if (!endpoint) {
    throw createPendingContractError('Reviewing task');
  }
  const response = await http.post(`${endpoint}/${encodeURIComponent(String(id))}/review`, {
    decision,
    feedback: String(feedback || '').trim() || undefined,
  });
  const data = response?.data || {};
  const candidate = data.item || data.data || data;
  return {
    item: normalizeTask(candidate),
    capabilities: normalizeCapabilities(data.capabilities ?? candidate.capabilities, false),
  };
}

export async function uploadTaskAttachment({ id, file, attachmentType = 'WORK_SUBMISSION' }) {
  const { endpoint } = getTasksServiceConfig();
  if (!endpoint) {
    throw createPendingContractError('Uploading task attachment');
  }
  const formData = new FormData();
  formData.append('file', file);
  if (attachmentType) formData.append('attachmentType', attachmentType);
  const response = await http.post(`${endpoint}/${encodeURIComponent(String(id))}/attachments`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response?.data;
}

export async function deleteTask(id) {
  const { endpoint } = getTasksServiceConfig();
  const safeId = String(id || '').trim();

  if (!safeId) {
    throw createNotFoundError('Task ID is required.');
  }
  if (!endpoint) {
    throw createPendingContractError('Deleting a task');
  }

  const response = await http.delete(`${endpoint}/${encodeURIComponent(safeId)}`);
  return { message: response?.data?.message || 'Task deleted.' };
}
