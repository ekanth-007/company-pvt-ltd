import { formatDate } from '@/lib/utils/formatters';

/**
 * Phase 6 Tasks UI status vocabulary, priority levels, visibility boundaries,
 * date formatting helpers, and overdue/blocked predicates.
 *
 * Note: Suggested UI statuses from docs/PHASES.md. Confirm exact enum values
 * against the Spring Boot backend OpenAPI contract when available.
 */

export const TASK_ENUM_CONFIRMATION_NOTE =
  'Suggested Phase 6 task status vocabulary (docs/PHASES.md). Confirm exact backend enum values once the OpenAPI contract is finalized.';

export const TASK_STATUSES = Object.freeze([
  'TODO',
  'IN_PROGRESS',
  'REVIEW',
  'IN_REVIEW',
  'TESTING',
  'BLOCKED',
  'ON_HOLD',
  'REJECTED',
  'COMPLETED',
  'DONE',
]);

export const TASK_STATUS_META = Object.freeze({
  TODO: {
    value: 'TODO',
    label: 'To Do',
    variant: 'neutral',
    description: 'Queued and ready to be picked up.',
  },
  IN_PROGRESS: {
    value: 'IN_PROGRESS',
    label: 'In Progress',
    variant: 'info',
    description: 'Actively being worked on by the assignee.',
  },
  REVIEW: {
    value: 'REVIEW',
    label: 'Under Review',
    variant: 'accent',
    description: 'Submitted by assignee and awaiting Project Manager review.',
  },
  IN_REVIEW: {
    value: 'IN_REVIEW',
    label: 'In Review',
    variant: 'accent',
    description: 'Submitted for peer or technical lead review.',
  },
  TESTING: {
    value: 'TESTING',
    label: 'Testing',
    variant: 'info',
    description: 'Undergoing QA verification and acceptance checks.',
  },
  BLOCKED: {
    value: 'BLOCKED',
    label: 'Blocked',
    variant: 'danger',
    description: 'Blocked by an unresolved dependency or decision.',
  },
  ON_HOLD: {
    value: 'ON_HOLD',
    label: 'On Hold',
    variant: 'warning',
    description: 'Paused temporarily pending direction.',
  },
  REJECTED: {
    value: 'REJECTED',
    label: 'Changes Requested',
    variant: 'danger',
    description: 'Returned by reviewer for corrections.',
  },
  COMPLETED: {
    value: 'COMPLETED',
    label: 'Completed',
    variant: 'success',
    description: 'Approved and completed.',
  },
  DONE: {
    value: 'DONE',
    label: 'Done',
    variant: 'success',
    description: 'Completed and verified.',
  },
});

export const TASK_PRIORITIES = Object.freeze(['LOW', 'MEDIUM', 'HIGH', 'URGENT']);

export const TASK_PRIORITY_META = Object.freeze({
  LOW: { value: 'LOW', label: 'Low', variant: 'neutral' },
  MEDIUM: { value: 'MEDIUM', label: 'Medium', variant: 'info' },
  HIGH: { value: 'HIGH', label: 'High', variant: 'warning' },
  URGENT: { value: 'URGENT', label: 'Urgent', variant: 'danger' },
});

export const COMMENT_VISIBILITIES = Object.freeze(['INTERNAL_ONLY', 'CLIENT_VISIBLE']);

export const COMMENT_VISIBILITY_META = Object.freeze({
  INTERNAL_ONLY: {
    value: 'INTERNAL_ONLY',
    label: 'Internal Only',
    shortLabel: 'Internal',
    variant: 'internal',
    description: 'Staff-only note; never exposed in the client portal.',
  },
  CLIENT_VISIBLE: {
    value: 'CLIENT_VISIBLE',
    label: 'Client-Visible',
    shortLabel: 'Client-Visible',
    variant: 'success',
    description: 'Approved update eligible for client-facing visibility.',
  },
});

export function getTaskStatusMeta(status) {
  const key = String(status || '')
    .trim()
    .toUpperCase();
  return (
    TASK_STATUS_META[key] || {
      value: key || 'UNKNOWN',
      label: key || 'Unknown',
      variant: 'neutral',
      description: 'Status returned by backend.',
    }
  );
}

export function getTaskPriorityMeta(priority) {
  const key = String(priority || '')
    .trim()
    .toUpperCase();
  return (
    TASK_PRIORITY_META[key] || {
      value: key || 'MEDIUM',
      label: key || 'Medium',
      variant: 'neutral',
    }
  );
}

export function getCommentVisibilityMeta(visibility) {
  const key = String(visibility || '')
    .trim()
    .toUpperCase();
  return (
    COMMENT_VISIBILITY_META[key] || {
      value: 'INTERNAL_ONLY',
      label: 'Internal Only',
      shortLabel: 'Internal',
      variant: 'internal',
      description: 'Staff-only note; never exposed in the client portal.',
    }
  );
}

/**
 * Format an ISO date or YYYY-MM-DD value consistently for task displays.
 * @param {string|Date|null|undefined} value
 * @returns {string}
 */
export function formatTaskDate(value) {
  return formatDate(value, { dateStyle: 'medium' });
}

/**
 * Format an ISO timestamp for task comments and activity history.
 * @param {string|Date|null|undefined} value
 * @returns {string}
 */
export function formatTaskDateTime(value) {
  return formatDate(value, { dateStyle: 'medium', timeStyle: 'short' });
}

/**
 * Convert a Date or ISO date string to a local YYYY-MM-DD key for calendar matching.
 * Preserves bare YYYY-MM-DD strings without timezone shifting.
 * @param {string|Date|null|undefined} value
 * @returns {string}
 */
export function toTaskDateKey(value) {
  if (!value) return '';
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      return trimmed;
    }
  }
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Determine whether a task is currently blocked.
 * @param {object|null|undefined} task
 * @returns {boolean}
 */
export function isTaskBlocked(task) {
  if (!task || typeof task !== 'object') return false;
  const status = String(task.status || '')
    .trim()
    .toUpperCase();
  return status === 'BLOCKED' || task.isBlocked === true;
}

/**
 * Determine whether a non-DONE task is past its due date.
 * Respects explicit boolean `task.isOverdue` if provided by the backend (unless DONE).
 * @param {object|null|undefined} task
 * @param {Date|string} [referenceDate]
 * @returns {boolean}
 */
export function isTaskOverdue(task, referenceDate = new Date()) {
  if (!task || typeof task !== 'object') return false;
  const status = String(task.status || '')
    .trim()
    .toUpperCase();
  if (status === 'DONE' || status === 'COMPLETED') return false;

  if (typeof task.isOverdue === 'boolean') {
    return task.isOverdue;
  }

  if (!task.dueDate) return false;
  const rawDue = String(task.dueDate).trim();
  const ref = referenceDate instanceof Date ? referenceDate : new Date(referenceDate);
  if (Number.isNaN(ref.getTime())) return false;

  if (/^\d{4}-\d{2}-\d{2}$/.test(rawDue)) {
    const todayKey = toTaskDateKey(ref);
    return Boolean(todayKey) && rawDue < todayKey;
  }

  const due = new Date(rawDue);
  if (Number.isNaN(due.getTime())) return false;
  return due.getTime() < ref.getTime();
}
