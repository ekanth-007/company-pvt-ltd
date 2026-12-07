import { z } from 'zod';
import { nonEmptyString } from '@/lib/validation/commonSchemas';

/**
 * Phase 9 Admin Support validation schemas and status/priority metadata.
 * Client-facing replies (CLIENT_REPLY / CLIENT_VISIBLE) and internal staff notes
 * (INTERNAL_NOTE / INTERNAL_ONLY) are strictly separated in both schema and UI.
 */

export const SUPPORT_TICKET_STATUSES = Object.freeze([
  'OPEN',
  'IN_PROGRESS',
  'WAITING_ON_CLIENT',
  'RESOLVED',
  'CLOSED',
]);

export const SUPPORT_TICKET_STATUS_META = Object.freeze({
  OPEN: { value: 'OPEN', label: 'Open', variant: 'info' },
  IN_PROGRESS: { value: 'IN_PROGRESS', label: 'In Progress', variant: 'accent' },
  WAITING_ON_CLIENT: {
    value: 'WAITING_ON_CLIENT',
    label: 'Waiting on Client',
    variant: 'warning',
  },
  RESOLVED: { value: 'RESOLVED', label: 'Resolved', variant: 'success' },
  CLOSED: { value: 'CLOSED', label: 'Closed', variant: 'neutral' },
});

export const SUPPORT_TICKET_PRIORITIES = Object.freeze(['LOW', 'MEDIUM', 'HIGH', 'URGENT']);

export const SUPPORT_TICKET_PRIORITY_META = Object.freeze({
  LOW: { value: 'LOW', label: 'Low', variant: 'neutral' },
  MEDIUM: { value: 'MEDIUM', label: 'Medium', variant: 'info' },
  HIGH: { value: 'HIGH', label: 'High', variant: 'warning' },
  URGENT: { value: 'URGENT', label: 'Urgent', variant: 'danger' },
});

export const SUPPORT_MESSAGE_TYPES = Object.freeze(['CLIENT_REPLY', 'INTERNAL_NOTE']);

export const SUPPORT_MESSAGE_VISIBILITY = Object.freeze({
  CLIENT_REPLY: 'CLIENT_VISIBLE',
  INTERNAL_NOTE: 'INTERNAL_ONLY',
});

function lookupMeta(table, rawValue, fallbackLabel = 'Unknown') {
  const key = String(rawValue || '')
    .trim()
    .toUpperCase();
  return (
    table[key] || {
      value: key || 'UNKNOWN',
      label: key || fallbackLabel,
      variant: 'neutral',
    }
  );
}

export function getSupportStatusMeta(status) {
  return lookupMeta(SUPPORT_TICKET_STATUS_META, status);
}

export function getSupportPriorityMeta(priority) {
  return lookupMeta(SUPPORT_TICKET_PRIORITY_META, priority);
}

/**
 * Zod schema for posting either a client-visible reply (CLIENT_REPLY)
 * or a staff-only internal note (INTERNAL_NOTE).
 */
export const supportReplySchema = z.object({
  messageType: z.enum(SUPPORT_MESSAGE_TYPES, {
    errorMap: () => ({ message: 'Select Client Reply or Internal Note' }),
  }),
  message: nonEmptyString('Message', 2, 3000),
});

/**
 * Zod schema for updating ticket status and priority.
 */
export const supportStatusPrioritySchema = z.object({
  status: z.enum(SUPPORT_TICKET_STATUSES, {
    errorMap: () => ({ message: 'Select a valid ticket status' }),
  }),
  priority: z.enum(SUPPORT_TICKET_PRIORITIES, {
    errorMap: () => ({ message: 'Select a valid ticket priority' }),
  }),
});

/**
 * Zod schema for assigning a support ticket to an internal staff member.
 */
export const supportAssignSchema = z.object({
  assigneeId: nonEmptyString('Staff assignee', 1, 100),
  assignmentNote: z
    .string()
    .trim()
    .max(500, 'Assignment note must be 500 characters or fewer')
    .optional()
    .or(z.literal('')),
});
