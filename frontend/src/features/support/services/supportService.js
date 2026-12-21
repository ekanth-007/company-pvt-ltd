import {
  SUPPORT_MESSAGE_VISIBILITY,
  supportAssignSchema,
  supportReplySchema,
  supportStatusPrioritySchema,
} from '@/features/support/schemas/supportSchemas';
import { http } from '@/services/api/http';

export const API_CONTRACT_PENDING_CODE = 'API_CONTRACT_PENDING';
export const DEFAULT_SUPPORT_PAGE_SIZE = 5;

const SUPPORT_ENV_KEY = 'VITE_SUPPORT_TICKETS_ENDPOINT';

function readEnvValue(key) {
  const value = import.meta.env?.[key];
  return typeof value === 'string' ? value.trim().replace(/\/+$/, '') : '';
}

/**
 * Inspect configured Support Tickets endpoint.
 * Never invents hardcoded production API paths.
 */
export function getSupportConfig() {
  const endpoint = readEnvValue(SUPPORT_ENV_KEY);

  return {
    endpoint,
    hasContract: Boolean(endpoint),
  };
}

function createApiContractPendingError() {
  const error = new Error(
    `${API_CONTRACT_PENDING_CODE}: Admin Support endpoint is not configured (${SUPPORT_ENV_KEY}). Configure ${SUPPORT_ENV_KEY}.`
  );
  error.status = null;
  error.code = API_CONTRACT_PENDING_CODE;
  error.envVar = SUPPORT_ENV_KEY;
  error.fieldErrors = null;
  error.isNetworkError = false;
  error.isUnauthorized = false;
  error.isForbidden = false;
  error.isSessionExpired = false;
  error.isConfigurationError = true;
  return error;
}

function createNotFoundError(id) {
  const error = new Error(`Support ticket "${id}" was not found.`);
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

function isInternalMessageRecord(rawEntry) {
  if (!rawEntry || typeof rawEntry !== 'object') return false;
  const visibility = String(rawEntry.visibility || '')
    .trim()
    .toUpperCase();
  if (visibility === 'INTERNAL_ONLY' || visibility === 'STAFF_ONLY' || visibility === 'PRIVATE') {
    return true;
  }
  const messageType = String(rawEntry.messageType || rawEntry.type || rawEntry.noteType || '')
    .trim()
    .toUpperCase();
  if (messageType === 'INTERNAL_NOTE' || messageType === 'STAFF_NOTE') {
    return true;
  }
  const audience = String(rawEntry.audience || '')
    .trim()
    .toUpperCase();
  if (audience === 'INTERNAL' || audience === 'STAFF_ONLY') {
    return true;
  }
  return Boolean(rawEntry.isInternal || rawEntry.internalOnly);
}

function normalizeClientMessage(rawMsg, index = 0) {
  if (!rawMsg || typeof rawMsg !== 'object' || isInternalMessageRecord(rawMsg)) {
    return null;
  }
  return {
    id: String(rawMsg.id ?? `cmsg-${index + 1}`),
    authorName: String(rawMsg.authorName || rawMsg.senderName || 'Support Desk'),
    authorRole: String(rawMsg.authorRole || rawMsg.senderRole || 'STAFF')
      .trim()
      .toUpperCase(),
    message: String(rawMsg.message || rawMsg.body || ''),
    createdAt: rawMsg.createdAt || rawMsg.timestamp || null,
    messageType: 'CLIENT_REPLY',
    visibility: 'CLIENT_VISIBLE',
  };
}

function normalizeInternalNote(rawNote, index = 0) {
  if (!rawNote || typeof rawNote !== 'object') {
    return null;
  }
  const visibility = String(rawNote.visibility || '')
    .trim()
    .toUpperCase();
  const messageType = String(rawNote.messageType || rawNote.type || '')
    .trim()
    .toUpperCase();
  if (
    visibility === 'CLIENT_VISIBLE' ||
    messageType === 'CLIENT_REPLY' ||
    messageType === 'PUBLIC_REPLY'
  ) {
    return null;
  }
  return {
    id: String(rawNote.id ?? `inote-${index + 1}`),
    authorName: String(rawNote.authorName || rawNote.senderName || 'Staff Member'),
    authorRole: String(rawNote.authorRole || rawNote.senderRole || 'STAFF')
      .trim()
      .toUpperCase(),
    note: String(rawNote.note || rawNote.message || rawNote.body || ''),
    createdAt: rawNote.createdAt || rawNote.timestamp || null,
    messageType: 'INTERNAL_NOTE',
    visibility: 'INTERNAL_ONLY',
  };
}

function normalizeStaffMember(rawMember, index = 0) {
  if (!rawMember || typeof rawMember !== 'object') return null;
  return {
    id: String(rawMember.id ?? `staff-${index + 1}`),
    name: String(rawMember.name || rawMember.fullName || 'Staff Member'),
    role: String(rawMember.role || 'ADMIN')
      .trim()
      .toUpperCase(),
    department: String(rawMember.department || 'Delivery & Support'),
  };
}

/**
 * Normalize backend support ticket into strictly separated
 * `clientMessages` (CLIENT_VISIBLE) and `internalNotes` (INTERNAL_ONLY) collections.
 */
export function normalizeSupportTicket(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const rawCaps = raw.capabilities && typeof raw.capabilities === 'object' ? raw.capabilities : {};

  const mixedMessages = Array.isArray(raw.messages) ? raw.messages : [];
  const rawClientList = Array.isArray(raw.clientMessages)
    ? raw.clientMessages
    : Array.isArray(raw.publicReplies)
      ? raw.publicReplies
      : mixedMessages.filter((item) => !isInternalMessageRecord(item));

  const rawInternalList = Array.isArray(raw.internalNotes)
    ? raw.internalNotes
    : Array.isArray(raw.staffNotes)
      ? raw.staffNotes
      : mixedMessages.filter((item) => isInternalMessageRecord(item));

  const clientMessages = rawClientList.map(normalizeClientMessage).filter(Boolean);
  const internalNotes = rawInternalList.map(normalizeInternalNote).filter(Boolean);

  const assigneeObj = raw.assignee && typeof raw.assignee === 'object' ? raw.assignee : null;
  const assigneeId = String(raw.assigneeId ?? assigneeObj?.id ?? '');
  const assigneeName = String(raw.assigneeName || assigneeObj?.name || 'Unassigned');
  const assigneeRole = String(raw.assigneeRole || assigneeObj?.role || '');

  return {
    id: String(raw.id ?? ''),
    ticketNumber: String(raw.ticketNumber || raw.number || raw.id || '—'),
    subject: String(raw.subject || 'Untitled Support Ticket'),
    description: String(raw.description || ''),
    category: String(raw.category || 'General'),
    clientName: String(raw.clientName || raw.organizationName || 'Client Organization'),
    contactName: String(raw.contactName || raw.requesterName || ''),
    contactEmail: String(raw.contactEmail || raw.requesterEmail || ''),
    projectName: String(raw.projectName || ''),
    status: String(raw.status || 'OPEN')
      .trim()
      .toUpperCase(),
    priority: String(raw.priority || 'MEDIUM')
      .trim()
      .toUpperCase(),
    assigneeId,
    assigneeName,
    assigneeRole,
    createdAt: raw.createdAt || null,
    updatedAt: raw.updatedAt || null,
    clientMessages,
    internalNotes,
    clientMessageCount: Number(raw.clientMessageCount ?? clientMessages.length) || 0,
    internalNoteCount: Number(raw.internalNoteCount ?? internalNotes.length) || 0,
    availableAssignees: Array.isArray(raw.availableAssignees)
      ? raw.availableAssignees.map(normalizeStaffMember).filter(Boolean)
      : [],
    capabilities: {
      canReplyClient: Boolean(rawCaps.canReplyClient ?? rawCaps.canReply ?? false),
      canAddInternalNote: Boolean(rawCaps.canAddInternalNote ?? rawCaps.canNote ?? false),
      canAssign: Boolean(rawCaps.canAssign),
      canUpdateStatus: Boolean(rawCaps.canUpdateStatus ?? rawCaps.canEdit ?? false),
      canUpdatePriority: Boolean(rawCaps.canUpdatePriority ?? rawCaps.canEdit ?? false),
    },
  };
}

function extractListPayload(data, params = {}, defaultPageSize = DEFAULT_SUPPORT_PAGE_SIZE) {
  const safeData = data && typeof data === 'object' ? data : {};
  const rawList = Array.isArray(safeData)
    ? safeData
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
    rawData: safeData,
    pagination: {
      page: Number(safeData.page ?? safePage) || safePage,
      pageSize: resolvedPageSize,
      totalItems,
      totalPages,
    },
  };
}

/**
 * List support tickets for the Admin Support Queue (`/admin/support`).
 */
export async function listSupportTickets(params = {}) {
  const config = getSupportConfig();
  if (!config.hasContract) {
    throw createApiContractPendingError();
  }

  const safeParams = {
    search: String(params.search || '').trim(),
    status: String(params.status || 'ALL')
      .trim()
      .toUpperCase(),
    priority: String(params.priority || 'ALL')
      .trim()
      .toUpperCase(),
    page: Math.max(1, Number(params.page) || 1),
    pageSize: Math.max(1, Number(params.pageSize) || DEFAULT_SUPPORT_PAGE_SIZE),
  };

  const query = new URLSearchParams();
  if (safeParams.search) query.set('search', safeParams.search);
  if (safeParams.status && safeParams.status !== 'ALL') query.set('status', safeParams.status);
  if (safeParams.priority && safeParams.priority !== 'ALL') {
    query.set('priority', safeParams.priority);
  }
  query.set('page', String(safeParams.page));
  query.set('pageSize', String(safeParams.pageSize));

  const url = `${config.endpoint}${query.toString() ? `?${query.toString()}` : ''}`;
  const response = await http.get(url);
  const { rawList, rawData, pagination } = extractListPayload(response?.data, safeParams);

  return {
    items: rawList.map(normalizeSupportTicket).filter(Boolean),
    pagination,
    summary: rawData.summary || null,
    staffDirectory: Array.isArray(rawData.staffDirectory)
      ? rawData.staffDirectory.map(normalizeStaffMember).filter(Boolean)
      : [],
  };
}

/**
 * Retrieve a single support ticket with strictly separated client conversation and internal notes.
 */
export async function getSupportTicketDetail(id) {
  const config = getSupportConfig();
  const safeId = String(id || '').trim();
  if (!safeId) {
    throw createNotFoundError('');
  }
  if (!config.hasContract) {
    throw createApiContractPendingError();
  }

  const response = await http.get(`${config.endpoint}/${encodeURIComponent(safeId)}`);
  const payload = response?.data || {};
  const rawItem = payload.item || payload.ticket || payload.data || payload;
  const item = normalizeSupportTicket({
    ...rawItem,
    capabilities: rawItem?.capabilities || payload.capabilities,
    availableAssignees: rawItem?.availableAssignees || payload.staffDirectory,
  });
  if (!item) {
    throw createNotFoundError(safeId);
  }
  return {
    item,
    staffDirectory: Array.isArray(payload.staffDirectory)
      ? payload.staffDirectory.map(normalizeStaffMember).filter(Boolean)
      : item.availableAssignees,
  };
}

/**
 * Post either a CLIENT_REPLY (CLIENT_VISIBLE) or an INTERNAL_NOTE (INTERNAL_ONLY).
 */
export async function postSupportTicketMessage({ id, messageType, message }) {
  const parsed = supportReplySchema.parse({ messageType, message });
  const visibility = SUPPORT_MESSAGE_VISIBILITY[parsed.messageType];
  const config = getSupportConfig();
  if (!config.hasContract) {
    throw createApiContractPendingError();
  }

  const safeId = String(id || '').trim();
  const response = await http.post(`${config.endpoint}/${encodeURIComponent(safeId)}/messages`, {
    messageType: parsed.messageType,
    visibility,
    message: parsed.message,
  });
  const payload = response?.data || {};
  return {
    item: payload.item ? normalizeSupportTicket(payload.item) : null,
    entry: payload.entry || null,
    message: payload.message || 'Ticket update saved.',
  };
}

/**
 * Update ticket status and priority.
 */
export async function updateSupportTicketMeta({ id, status, priority }) {
  const parsed = supportStatusPrioritySchema.parse({ status, priority });
  const config = getSupportConfig();
  if (!config.hasContract) {
    throw createApiContractPendingError();
  }

  const safeId = String(id || '').trim();
  const response = await http.patch(`${config.endpoint}/${encodeURIComponent(safeId)}`, parsed);
  const payload = response?.data || {};
  return {
    item: payload.item ? normalizeSupportTicket(payload.item) : null,
    message: payload.message || 'Ticket status and priority updated.',
  };
}

/**
 * Assign a support ticket to a staff member (only when capabilities.canAssign is true).
 */
export async function assignSupportTicket({ id, assigneeId, assignmentNote = '' }) {
  const parsed = supportAssignSchema.parse({ assigneeId, assignmentNote });
  const config = getSupportConfig();
  if (!config.hasContract) {
    throw createApiContractPendingError();
  }

  const safeId = String(id || '').trim();
  const response = await http.post(
    `${config.endpoint}/${encodeURIComponent(safeId)}/assign`,
    parsed
  );
  const payload = response?.data || {};
  return {
    item: payload.item ? normalizeSupportTicket(payload.item) : null,
    message: payload.message || 'Ticket assignee updated.',
  };
}

export async function deleteSupportTicket(id) {
  const config = getSupportConfig();
  if (!config.hasContract) {
    throw createApiContractPendingError();
  }

  const safeId = String(id || '').trim();
  const response = await http.delete(`${config.endpoint}/${encodeURIComponent(safeId)}`);
  return { message: response?.data?.message || 'Support ticket deleted.' };
}
