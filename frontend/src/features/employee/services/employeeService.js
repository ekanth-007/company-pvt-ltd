import { z } from 'zod';
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  isTaskBlocked,
  isTaskOverdue,
} from '@/features/tasks/constants/taskVocabulary';
import { http } from '@/services/api/http';

export const API_CONTRACT_PENDING_CODE = 'API_CONTRACT_PENDING';
export const POLICY_CONTRACT_PENDING_CODE = 'POLICY_CONTRACT_PENDING';
export const DEFAULT_EMPLOYEE_PAGE_SIZE = 5;

const EMPLOYEE_ENV_KEYS = Object.freeze({
  dashboard: 'VITE_EMPLOYEE_DASHBOARD_ENDPOINT',
  projects: 'VITE_EMPLOYEE_PROJECTS_ENDPOINT',
  tasks: 'VITE_EMPLOYEE_TASKS_ENDPOINT',
  documents: 'VITE_EMPLOYEE_DOCUMENTS_ENDPOINT',
  attendance: 'VITE_EMPLOYEE_ATTENDANCE_ENDPOINT',
  leave: 'VITE_EMPLOYEE_LEAVE_ENDPOINT',
  profile: 'VITE_EMPLOYEE_PROFILE_ENDPOINT',
  notifications: 'VITE_EMPLOYEE_NOTIFICATIONS_ENDPOINT',
});

function readEnvValue(key) {
  const value = import.meta.env?.[key];
  return typeof value === 'string' ? value.trim().replace(/\/+$/, '') : '';
}

/**
 * Inspect configured Employee Portal endpoints.
 * Never invents hardcoded production API paths.
 */
export function getEmployeeConfig() {
  const dashboardEndpoint = readEnvValue(EMPLOYEE_ENV_KEYS.dashboard);
  const projectsEndpoint = readEnvValue(EMPLOYEE_ENV_KEYS.projects);
  const tasksEndpoint = readEnvValue(EMPLOYEE_ENV_KEYS.tasks);
  const documentsEndpoint = readEnvValue(EMPLOYEE_ENV_KEYS.documents);
  const attendanceEndpoint = readEnvValue(EMPLOYEE_ENV_KEYS.attendance);
  const leaveEndpoint = readEnvValue(EMPLOYEE_ENV_KEYS.leave);
  const profileEndpoint = readEnvValue(EMPLOYEE_ENV_KEYS.profile);
  const notificationsEndpoint =
    readEnvValue(EMPLOYEE_ENV_KEYS.notifications) || readEnvValue('VITE_NOTIFICATIONS_ENDPOINT');

  return {
    dashboardEndpoint,
    projectsEndpoint,
    tasksEndpoint,
    documentsEndpoint,
    attendanceEndpoint,
    leaveEndpoint,
    profileEndpoint,
    notificationsEndpoint,
    hasDashboardContract: Boolean(dashboardEndpoint),
    hasProjectsContract: Boolean(projectsEndpoint),
    hasTasksContract: Boolean(tasksEndpoint),
    hasDocumentsContract: Boolean(documentsEndpoint),
    hasAttendanceContract: Boolean(attendanceEndpoint),
    hasLeaveContract: Boolean(leaveEndpoint),
    hasProfileContract: Boolean(profileEndpoint),
    hasNotificationsContract: Boolean(notificationsEndpoint),
  };
}

// ---------------------------------------------------------------------------
// Zod validation schemas for Employee Portal forms
// ---------------------------------------------------------------------------

export const employeeTaskStatusSchema = z
  .object({
    status: z.enum(TASK_STATUSES, {
      errorMap: () => ({ message: 'Select a valid task status' }),
    }),
    blockedReason: z
      .string()
      .trim()
      .max(500, 'Blocked reason must be 500 characters or fewer')
      .optional()
      .or(z.literal('')),
    note: z
      .string()
      .trim()
      .max(500, 'Progress note must be 500 characters or fewer')
      .optional()
      .or(z.literal('')),
  })
  .superRefine((values, ctx) => {
    if (values.status === 'BLOCKED' && !String(values.blockedReason || '').trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['blockedReason'],
        message: 'Provide a blocked reason when marking a task as Blocked',
      });
    }
  });

export const employeeTaskCommentSchema = z.object({
  body: z
    .string()
    .trim()
    .min(2, 'Comment must be at least 2 characters')
    .max(2000, 'Comment must be 2000 characters or fewer'),
});

export const employeeLeaveRequestSchema = z
  .object({
    leaveType: z.string().trim().min(1, 'Select a leave type'),
    startDate: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Start date must be in YYYY-MM-DD format'),
    endDate: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'End date must be in YYYY-MM-DD format'),
    reason: z
      .string()
      .trim()
      .min(5, 'Reason must be at least 5 characters')
      .max(500, 'Reason must be 500 characters or fewer'),
  })
  .superRefine((values, ctx) => {
    if (values.startDate && values.endDate && values.endDate < values.startDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['endDate'],
        message: 'End date must be on or after start date',
      });
    }
  });

export const employeeProfileSchema = z.object({
  phone: z
    .string()
    .trim()
    .max(30, 'Phone number must be 30 characters or fewer')
    .optional()
    .or(z.literal('')),
  location: z
    .string()
    .trim()
    .max(120, 'Work location must be 120 characters or fewer')
    .optional()
    .or(z.literal('')),
  bio: z
    .string()
    .trim()
    .max(500, 'Bio must be 500 characters or fewer')
    .optional()
    .or(z.literal('')),
  notifyTaskAssignments: z.boolean(),
  notifyDueDateReminders: z.boolean(),
  notifyProjectUpdates: z.boolean(),
  notifyDailyDigest: z.boolean(),
});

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

function createPolicyPendingError(actionLabel) {
  const error = new Error(
    `${actionLabel} is unavailable because backend policy rules and endpoints are pending confirmation.`
  );
  error.status = 403;
  error.code = POLICY_CONTRACT_PENDING_CODE;
  error.fieldErrors = null;
  error.isNetworkError = false;
  error.isUnauthorized = false;
  error.isForbidden = true;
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

function normalizeListPayload(
  rawPayload,
  params = {},
  defaultPageSize = DEFAULT_EMPLOYEE_PAGE_SIZE
) {
  const data = rawPayload && typeof rawPayload === 'object' ? rawPayload : {};
  const rawItems = Array.isArray(rawPayload)
    ? rawPayload
    : Array.isArray(data.items)
      ? data.items
      : Array.isArray(data.content)
        ? data.content
        : Array.isArray(data.data)
          ? data.data
          : [];

  const pageSize = Math.max(
    1,
    Number(data.pagination?.pageSize ?? data.size ?? params.pageSize ?? defaultPageSize)
  );
  const totalItems = Number(
    data.pagination?.totalItems ?? data.totalElements ?? data.total ?? rawItems.length
  );
  const totalPages = Math.max(
    1,
    Number(data.pagination?.totalPages ?? data.totalPages ?? Math.ceil(totalItems / pageSize))
  );
  const page = Math.min(
    Math.max(
      1,
      Number(
        data.pagination?.page ?? (data.number !== undefined ? data.number + 1 : (params.page ?? 1))
      )
    ),
    totalPages
  );

  return {
    data,
    items: rawItems,
    pagination: {
      page,
      pageSize,
      totalItems,
      totalPages,
    },
  };
}

function normalizeEmployeeTask(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const status = String(raw.status || 'TODO')
    .trim()
    .toUpperCase();
  const priority = String(raw.priority || 'MEDIUM')
    .trim()
    .toUpperCase();
  return {
    id: String(raw.id ?? ''),
    title: String(raw.title || raw.name || 'Untitled Task'),
    description: String(raw.description || ''),
    status: TASK_STATUSES.includes(status) ? status : status || 'TODO',
    priority: TASK_PRIORITIES.includes(priority) ? priority : priority || 'MEDIUM',
    projectId: raw.projectId ? String(raw.projectId) : null,
    projectName: String(raw.projectName || raw.project?.name || ''),
    assigneeName: String(raw.assigneeName || raw.assignee?.name || ''),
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
    comments: Array.isArray(raw.comments) ? raw.comments : [],
    activityHistory: Array.isArray(raw.activityHistory) ? raw.activityHistory : [],
    updatedAt: raw.updatedAt || null,
    capabilities:
      raw.capabilities && typeof raw.capabilities === 'object' ? raw.capabilities : null,
  };
}

// ---------------------------------------------------------------------------
// 1. Employee Dashboard
// ---------------------------------------------------------------------------

export async function getEmployeeDashboard() {
  const { dashboardEndpoint } = getEmployeeConfig();

  if (dashboardEndpoint) {
    const response = await http.get(dashboardEndpoint);
    const data = response?.data && typeof response.data === 'object' ? response.data : {};
    const payload = data.item || data.data || data;
    return {
      summary: {
        activeProjectsCount: Number(payload.summary?.activeProjectsCount ?? 0),
        openTasksCount: Number(payload.summary?.openTasksCount ?? 0),
        overdueTasksCount: Number(payload.summary?.overdueTasksCount ?? 0),
        dueSoonCount: Number(payload.summary?.dueSoonCount ?? 0),
        unreadNotificationsCount: Number(payload.summary?.unreadNotificationsCount ?? 0),
      },
      upcomingDueTasks: Array.isArray(payload.upcomingDueTasks)
        ? payload.upcomingDueTasks.map(normalizeEmployeeTask).filter(Boolean)
        : [],
      activeTasks: Array.isArray(payload.activeTasks)
        ? payload.activeTasks.map(normalizeEmployeeTask).filter(Boolean)
        : [],
      assignedProjects: Array.isArray(payload.assignedProjects) ? payload.assignedProjects : [],
      mode: 'api',
    };
  }

  throw createApiContractPendingError('Employee Dashboard', EMPLOYEE_ENV_KEYS.dashboard);
}

// ---------------------------------------------------------------------------
// 2. My Projects
// ---------------------------------------------------------------------------

export async function listEmployeeProjects(params = {}) {
  const { projectsEndpoint } = getEmployeeConfig();
  const search = String(params.search || '')
    .trim()
    .toLowerCase();
  const status = String(params.status || 'ALL')
    .trim()
    .toUpperCase();

  if (projectsEndpoint) {
    const response = await http.get(projectsEndpoint, {
      params: {
        search: search || undefined,
        status: status !== 'ALL' ? status : undefined,
        page: params.page || 1,
        pageSize: params.pageSize || DEFAULT_EMPLOYEE_PAGE_SIZE,
      },
    });
    const normalized = normalizeListPayload(response?.data, params, DEFAULT_EMPLOYEE_PAGE_SIZE);
    return {
      items: normalized.items,
      pagination: normalized.pagination,
      mode: 'api',
    };
  }

  throw createApiContractPendingError('Employee Projects', EMPLOYEE_ENV_KEYS.projects);
}

export async function getEmployeeProject(id) {
  const { projectsEndpoint } = getEmployeeConfig();
  const safeId = String(id || '').trim();
  if (!safeId) throw createNotFoundError('Project', safeId);

  if (projectsEndpoint) {
    const response = await http.get(`${projectsEndpoint}/${encodeURIComponent(safeId)}`);
    const data = response?.data && typeof response.data === 'object' ? response.data : {};
    const item = data.item || data.data || data;
    if (!item || !item.id) throw createNotFoundError('Project', safeId);
    return {
      item,
      milestones: Array.isArray(data.milestones) ? data.milestones : item.milestones || [],
      tasks: Array.isArray(data.tasks) ? data.tasks.map(normalizeEmployeeTask).filter(Boolean) : [],
      documents: Array.isArray(data.documents) ? data.documents : [],
      mode: 'api',
    };
  }

  throw createApiContractPendingError('Employee Project Detail', EMPLOYEE_ENV_KEYS.projects);
}

// ---------------------------------------------------------------------------
// 3. My Tasks & Permitted Status/Comment Updates
// ---------------------------------------------------------------------------

export async function listEmployeeTasks(params = {}) {
  const { tasksEndpoint } = getEmployeeConfig();
  const search = String(params.search || '')
    .trim()
    .toLowerCase();
  const status = String(params.status || 'ALL')
    .trim()
    .toUpperCase();
  const priority = String(params.priority || 'ALL')
    .trim()
    .toUpperCase();
  const overdueOnly = Boolean(params.overdueOnly);
  const blockedOnly = Boolean(params.blockedOnly);

  if (tasksEndpoint) {
    const response = await http.get(tasksEndpoint, {
      params: {
        search: search || undefined,
        status: status !== 'ALL' ? status : undefined,
        priority: priority !== 'ALL' ? priority : undefined,
        overdueOnly: overdueOnly ? true : undefined,
        blockedOnly: blockedOnly ? true : undefined,
        page: params.page || 1,
        pageSize: params.pageSize || DEFAULT_EMPLOYEE_PAGE_SIZE,
      },
    });
    const normalized = normalizeListPayload(response?.data, params, DEFAULT_EMPLOYEE_PAGE_SIZE);
    const items = normalized.items.map(normalizeEmployeeTask).filter(Boolean);
    return {
      items,
      pagination: normalized.pagination,
      summary: normalized.data.summary || {
        total: normalized.pagination.totalItems,
        overdueCount: items.filter((item) => isTaskOverdue(item)).length,
        blockedCount: items.filter((item) => isTaskBlocked(item)).length,
      },
      mode: 'api',
    };
  }

  throw createApiContractPendingError('Employee Tasks', EMPLOYEE_ENV_KEYS.tasks);
}

export async function getEmployeeTask(id) {
  const { tasksEndpoint } = getEmployeeConfig();
  const safeId = String(id || '').trim();
  if (!safeId) throw createNotFoundError('Task', safeId);

  if (tasksEndpoint) {
    const response = await http.get(`${tasksEndpoint}/${encodeURIComponent(safeId)}`);
    const data = response?.data && typeof response.data === 'object' ? response.data : {};
    const candidate = data.item || data.task || data.data || data;
    const item = normalizeEmployeeTask(candidate);
    if (!item || !item.id) throw createNotFoundError('Task', safeId);
    const caps = data.capabilities || item.capabilities || {};
    return {
      item,
      capabilities: {
        canChangeStatus: caps.canChangeStatus !== undefined ? Boolean(caps.canChangeStatus) : true,
        canComment: caps.canComment !== undefined ? Boolean(caps.canComment) : true,
      },
      mode: 'api',
    };
  }

  throw createApiContractPendingError('Employee Task Detail', EMPLOYEE_ENV_KEYS.tasks);
}

export async function updateEmployeeTaskStatus({
  id,
  status,
  blockedReason = '',
  note = '',
  progressPercent,
}) {
  const { tasksEndpoint } = getEmployeeConfig();
  const safeId = String(id || '').trim();
  if (!safeId) throw createNotFoundError('Task', safeId);

  if (tasksEndpoint) {
    const payload = { status, blockedReason, note };
    if (progressPercent !== undefined && progressPercent !== null && progressPercent !== '') {
      payload.progressPercent = Number(progressPercent);
    }
    const response = await http.patch(`${tasksEndpoint}/${encodeURIComponent(safeId)}/status`, payload);
    const data = response?.data && typeof response.data === 'object' ? response.data : {};
    const candidate = data.item || data.task || data.data || data;
    return {
      item: normalizeEmployeeTask(candidate),
      mode: 'api',
    };
  }

  throw createApiContractPendingError('Update Task Status', EMPLOYEE_ENV_KEYS.tasks);
}

export async function startEmployeeTask(id) {
  const { tasksEndpoint } = getEmployeeConfig();
  const safeId = String(id || '').trim();
  if (!safeId || !tasksEndpoint) {
    throw createApiContractPendingError('Start Task', EMPLOYEE_ENV_KEYS.tasks);
  }
  const response = await http.post(`${tasksEndpoint}/${encodeURIComponent(safeId)}/start`);
  const data = response?.data && typeof response.data === 'object' ? response.data : {};
  return { item: normalizeEmployeeTask(data.item || data.data || data), mode: 'api' };
}

export async function submitEmployeeTask({ id, progressPercent = 100, summary = '', deliverableLink = '' }) {
  const { tasksEndpoint } = getEmployeeConfig();
  const safeId = String(id || '').trim();
  if (!safeId || !tasksEndpoint) {
    throw createApiContractPendingError('Submit Task', EMPLOYEE_ENV_KEYS.tasks);
  }
  const response = await http.post(`${tasksEndpoint}/${encodeURIComponent(safeId)}/submit`, {
    progressPercent: Number(progressPercent),
    summary: String(summary || '').trim() || undefined,
    deliverableLink: String(deliverableLink || '').trim() || undefined,
  });
  const data = response?.data && typeof response.data === 'object' ? response.data : {};
  return { item: normalizeEmployeeTask(data.item || data.data || data), mode: 'api' };
}

export async function uploadEmployeeTaskAttachment({ id, file, attachmentType = 'WORK_SUBMISSION' }) {
  const { tasksEndpoint } = getEmployeeConfig();
  const safeId = String(id || '').trim();
  if (!safeId || !tasksEndpoint) {
    throw createApiContractPendingError('Upload Task Attachment', EMPLOYEE_ENV_KEYS.tasks);
  }
  const formData = new FormData();
  formData.append('file', file);
  if (attachmentType) formData.append('attachmentType', attachmentType);
  const response = await http.post(`${tasksEndpoint}/${encodeURIComponent(safeId)}/attachments`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response?.data;
}

export async function addEmployeeTaskComment({ id, body }) {
  const { tasksEndpoint } = getEmployeeConfig();
  const safeId = String(id || '').trim();
  if (!safeId) throw createNotFoundError('Task', safeId);

  if (tasksEndpoint) {
    const response = await http.post(`${tasksEndpoint}/${encodeURIComponent(safeId)}/comments`, {
      body,
    });
    const data = response?.data && typeof response.data === 'object' ? response.data : {};
    const candidate = data.item || data.task || data.data || data;
    return {
      item: normalizeEmployeeTask(candidate),
      mode: 'api',
    };
  }

  throw createApiContractPendingError('Add Task Comment', EMPLOYEE_ENV_KEYS.tasks);
}

// ---------------------------------------------------------------------------
// 4. Employee Authorized Documents
// ---------------------------------------------------------------------------

export async function listEmployeeDocuments(params = {}) {
  const { documentsEndpoint } = getEmployeeConfig();
  const search = String(params.search || '')
    .trim()
    .toLowerCase();
  const category = String(params.category || 'ALL')
    .trim()
    .toUpperCase();
  const projectId = String(params.projectId || 'ALL').trim();

  if (documentsEndpoint) {
    const response = await http.get(documentsEndpoint, {
      params: {
        search: search || undefined,
        category: category !== 'ALL' ? category : undefined,
        projectId: projectId !== 'ALL' ? projectId : undefined,
        page: params.page || 1,
        pageSize: params.pageSize || DEFAULT_EMPLOYEE_PAGE_SIZE,
      },
    });
    const normalized = normalizeListPayload(response?.data, params, DEFAULT_EMPLOYEE_PAGE_SIZE);
    const projects = Array.isArray(normalized.data.filters?.projects)
      ? normalized.data.filters.projects
      : [];
    return {
      items: normalized.items,
      pagination: normalized.pagination,
      filters: { projects },
      mode: 'api',
    };
  }

  throw createApiContractPendingError('Employee Documents', EMPLOYEE_ENV_KEYS.documents);
}

// ---------------------------------------------------------------------------
// 5. Attendance & Leave Requests (Strictly Policy-Gated)
// ---------------------------------------------------------------------------

export async function getEmployeeAttendance() {
  const { attendanceEndpoint } = getEmployeeConfig();

  if (attendanceEndpoint) {
    const response = await http.get(attendanceEndpoint);
    const data = response?.data && typeof response.data === 'object' ? response.data : {};
    const caps =
      data.capabilities && typeof data.capabilities === 'object' ? data.capabilities : {};
    const policyConfirmed = Boolean(data.policyConfirmed ?? caps.policyConfirmed);

    return {
      policyConfirmed,
      isPolicyPending: !policyConfirmed,
      policyMessage:
        data.policyMessage ||
        (policyConfirmed
          ? 'Backend attendance policy active.'
          : 'Backend Policy & API Pending: Attendance shift rules and policy confirmation are not enabled yet.'),
      items: Array.isArray(data.items) ? data.items : [],
      summary: data.summary || null,
      capabilities: {
        policyConfirmed,
        canCheckIn: policyConfirmed && Boolean(caps.canCheckIn),
        canCheckOut: policyConfirmed && Boolean(caps.canCheckOut),
      },
      mode: 'api',
    };
  }

  throw createApiContractPendingError('Attendance', EMPLOYEE_ENV_KEYS.attendance);
}

export async function recordEmployeeAttendanceAction(action) {
  const { attendanceEndpoint } = getEmployeeConfig();

  if (attendanceEndpoint) {
    const response = await http.post(attendanceEndpoint, { action });
    return {
      data: response?.data || {},
      mode: 'api',
    };
  }

  throw createPolicyPendingError('Attendance check-in/check-out');
}

export async function getEmployeeLeaveRequests() {
  const { leaveEndpoint } = getEmployeeConfig();

  if (leaveEndpoint) {
    const response = await http.get(leaveEndpoint);
    const data = response?.data && typeof response.data === 'object' ? response.data : {};
    const caps =
      data.capabilities && typeof data.capabilities === 'object' ? data.capabilities : {};
    const policyConfirmed = Boolean(data.policyConfirmed ?? caps.policyConfirmed);

    return {
      policyConfirmed,
      isPolicyPending: !policyConfirmed,
      policyMessage:
        data.policyMessage ||
        (policyConfirmed
          ? 'Backend leave policy active.'
          : 'Backend Policy & API Pending: Leave types, accrual balances, and approval workflow rules are not enabled yet.'),
      leaveTypes: Array.isArray(data.leaveTypes) ? data.leaveTypes : [],
      balances: Array.isArray(data.balances) ? data.balances : [],
      items: Array.isArray(data.items) ? data.items : [],
      capabilities: {
        policyConfirmed,
        canSubmitLeave: policyConfirmed && Boolean(caps.canSubmitLeave),
      },
      mode: 'api',
    };
  }

  throw createApiContractPendingError('Leave Requests', EMPLOYEE_ENV_KEYS.leave);
}

export async function submitEmployeeLeaveRequest(payload) {
  const { leaveEndpoint } = getEmployeeConfig();

  if (leaveEndpoint) {
    const response = await http.post(leaveEndpoint, payload);
    return {
      item: response?.data?.item || response?.data || {},
      mode: 'api',
    };
  }

  throw createPolicyPendingError('Leave request submission');
}

// ---------------------------------------------------------------------------
// 6. Notifications
// ---------------------------------------------------------------------------

export async function listEmployeeNotifications(params = {}) {
  const { notificationsEndpoint } = getEmployeeConfig();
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
    const unreadCount = Number(
      normalized.data.unreadCount ?? normalized.items.filter((n) => !n.isRead).length
    );
    return {
      items: normalized.items,
      pagination: normalized.pagination,
      unreadCount,
      mode: 'api',
    };
  }

  throw createApiContractPendingError('Employee Notifications', EMPLOYEE_ENV_KEYS.notifications);
}

export async function getEmployeeUnreadNotificationsCount() {
  const { notificationsEndpoint } = getEmployeeConfig();
  if (!notificationsEndpoint) {
    throw createApiContractPendingError(
      'Employee Unread Notifications Count',
      EMPLOYEE_ENV_KEYS.notifications
    );
  }

  const response = await http.get(`${notificationsEndpoint}/unread-count`);
  const data = response?.data && typeof response.data === 'object' ? response.data : {};
  return {
    unreadCount: Number(data.unreadCount ?? data.count ?? 0),
  };
}

export async function markEmployeeNotificationRead(id) {
  const { notificationsEndpoint } = getEmployeeConfig();
  const safeId = String(id || '').trim();
  if (!safeId) throw createNotFoundError('Notification', safeId);

  if (notificationsEndpoint) {
    const response = await http.patch(
      `${notificationsEndpoint}/${encodeURIComponent(safeId)}/read`
    );
    return { item: response?.data?.item || response?.data || {}, mode: 'api' };
  }

  throw createApiContractPendingError('Mark Notification Read', EMPLOYEE_ENV_KEYS.notifications);
}

export async function markAllEmployeeNotificationsRead() {
  const { notificationsEndpoint } = getEmployeeConfig();

  if (notificationsEndpoint) {
    const response = await http.post(`${notificationsEndpoint}/mark-all-read`);
    return { data: response?.data || {}, mode: 'api' };
  }

  throw createApiContractPendingError(
    'Mark All Notifications Read',
    EMPLOYEE_ENV_KEYS.notifications
  );
}

// ---------------------------------------------------------------------------
// 7. Employee Profile & Preferences
// ---------------------------------------------------------------------------

export async function getEmployeeProfile() {
  const { profileEndpoint } = getEmployeeConfig();

  if (profileEndpoint) {
    const response = await http.get(profileEndpoint);
    const data = response?.data && typeof response.data === 'object' ? response.data : {};
    const item = data.item || data.profile || data.data || data;
    return {
      item,
      capabilities: {
        canEditPreferences:
          data.capabilities?.canEditPreferences !== undefined
            ? Boolean(data.capabilities.canEditPreferences)
            : true,
      },
      mode: 'api',
    };
  }

  throw createApiContractPendingError('Employee Profile', EMPLOYEE_ENV_KEYS.profile);
}

export async function updateEmployeeProfile(payload) {
  const { profileEndpoint } = getEmployeeConfig();

  if (profileEndpoint) {
    const response = await http.patch(profileEndpoint, payload);
    const data = response?.data && typeof response.data === 'object' ? response.data : {};
    const item = data.item || data.profile || data.data || data;
    return {
      item,
      mode: 'api',
    };
  }

  throw createApiContractPendingError('Update Employee Profile', EMPLOYEE_ENV_KEYS.profile);
}
