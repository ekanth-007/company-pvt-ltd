import { z } from 'zod';
import { nonEmptyString } from '@/lib/validation/commonSchemas';

/**
 * Phase 8 Client Portal commercial, approval, and support schemas & client-visible status metadata.
 * Financial totals, taxes, discounts, balances, and payment statuses are strictly backend-returned.
 */

export const APPROVAL_DECISIONS = Object.freeze(['APPROVED', 'CHANGES_REQUESTED']);

export const APPROVAL_DECISION_LABELS = Object.freeze({
  APPROVED: 'Approve',
  CHANGES_REQUESTED: 'Request Changes',
});

export const APPROVAL_STATUS_META = Object.freeze({
  PENDING: {
    value: 'PENDING',
    label: 'Awaiting Sign-Off',
    variant: 'warning',
  },
  APPROVED: {
    value: 'APPROVED',
    label: 'Approved',
    variant: 'success',
  },
  CHANGES_REQUESTED: {
    value: 'CHANGES_REQUESTED',
    label: 'Changes Requested',
    variant: 'info',
  },
  CANCELLED: {
    value: 'CANCELLED',
    label: 'Cancelled',
    variant: 'neutral',
  },
});

export const CLIENT_QUOTATION_STATUS_META = Object.freeze({
  SENT: { value: 'SENT', label: 'Sent for Review', variant: 'accent' },
  APPROVED: { value: 'APPROVED', label: 'Approved', variant: 'info' },
  ACCEPTED: { value: 'ACCEPTED', label: 'Accepted', variant: 'success' },
  REJECTED: { value: 'REJECTED', label: 'Declined', variant: 'danger' },
  EXPIRED: { value: 'EXPIRED', label: 'Expired', variant: 'neutral' },
});

export const CLIENT_CONTRACT_STATUS_META = Object.freeze({
  ACTIVE: { value: 'ACTIVE', label: 'Active', variant: 'success' },
  EXPIRING_SOON: { value: 'EXPIRING_SOON', label: 'Expiring Soon', variant: 'warning' },
  EXPIRED: { value: 'EXPIRED', label: 'Expired', variant: 'danger' },
  TERMINATED: { value: 'TERMINATED', label: 'Terminated', variant: 'danger' },
  COMPLETED: { value: 'COMPLETED', label: 'Completed', variant: 'info' },
});

export const CLIENT_PAYMENT_STATUS_META = Object.freeze({
  NOT_INVOICED: { value: 'NOT_INVOICED', label: 'Not Invoiced', variant: 'neutral' },
  UNPAID: { value: 'UNPAID', label: 'Unpaid', variant: 'warning' },
  PENDING: { value: 'PENDING', label: 'Pending', variant: 'warning' },
  PARTIAL: { value: 'PARTIAL', label: 'Partially Paid', variant: 'info' },
  PARTIALLY_PAID: { value: 'PARTIALLY_PAID', label: 'Partially Paid', variant: 'info' },
  PAID: { value: 'PAID', label: 'Paid', variant: 'success' },
  CURRENT: { value: 'CURRENT', label: 'Current', variant: 'success' },
  NO_BALANCE: { value: 'NO_BALANCE', label: 'No Balance', variant: 'neutral' },
  OVERDUE: { value: 'OVERDUE', label: 'Overdue', variant: 'danger' },
  VOID: { value: 'VOID', label: 'Void', variant: 'neutral' },
});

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

export function getApprovalStatusMeta(status) {
  return lookupMeta(APPROVAL_STATUS_META, status);
}

export function getClientQuotationStatusMeta(status) {
  return lookupMeta(CLIENT_QUOTATION_STATUS_META, status);
}

export function getClientContractStatusMeta(status) {
  return lookupMeta(CLIENT_CONTRACT_STATUS_META, status);
}

export function getClientPaymentStatusMeta(status) {
  return lookupMeta(CLIENT_PAYMENT_STATUS_META, status, 'Unspecified');
}

export function getSupportTicketStatusMeta(status) {
  return lookupMeta(SUPPORT_TICKET_STATUS_META, status);
}

export function getSupportTicketPriorityMeta(priority) {
  return lookupMeta(SUPPORT_TICKET_PRIORITY_META, priority);
}

/**
 * Zod validation schema for server-confirmed client approval & change-request feedback.
 */
export const clientApprovalFeedbackSchema = z
  .object({
    decision: z.enum(APPROVAL_DECISIONS, {
      errorMap: () => ({ message: 'Select Approve or Request Changes' }),
    }),
    comment: z
      .string()
      .trim()
      .max(2000, 'Feedback comment must be 2000 characters or fewer')
      .optional()
      .or(z.literal('')),
  })
  .superRefine((values, ctx) => {
    if (values.decision === 'CHANGES_REQUESTED' && String(values.comment || '').trim().length < 5) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['comment'],
        message: 'Provide at least 5 characters explaining the requested changes',
      });
    }
  });

/**
 * Zod validation schema for creating a client support ticket.
 */
export const clientSupportTicketCreateSchema = z.object({
  subject: nonEmptyString('Subject', 4, 160),
  priority: z.enum(SUPPORT_TICKET_PRIORITIES, {
    errorMap: () => ({ message: 'Select a ticket priority' }),
  }),
  category: z
    .string()
    .trim()
    .max(80, 'Category must be 80 characters or fewer')
    .optional()
    .or(z.literal('')),
  projectId: z
    .string()
    .trim()
    .max(80, 'Project reference must be 80 characters or fewer')
    .optional()
    .or(z.literal('')),
  description: nonEmptyString('Description', 10, 3000),
});

/**
 * Zod validation schema for replying on a client support ticket thread.
 */
export const clientSupportReplySchema = z.object({
  message: nonEmptyString('Reply message', 2, 2000),
});

export const PAYMENT_METHOD_OPTIONS = Object.freeze([
  'UPI',
  'NEFT Bank Transfer',
  'IMPS',
  'RTGS',
  'Wire Transfer',
  'Cheque / Demand Draft',
]);

export const clientPaymentSubmissionSchema = z.object({
  projectId: z
    .union([z.coerce.number().int().positive(), z.literal(''), z.null(), z.undefined()])
    .optional()
    .transform((v) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : undefined)),
  amount: z.coerce
    .number({ invalid_type_error: 'Enter a valid payment amount' })
    .positive('Payment amount must be greater than zero'),
  paymentMethodLabel: nonEmptyString('Payment method', 2, 80),
  referenceNumber: nonEmptyString('Transaction reference / UTR number', 3, 100),
  notes: z
    .string()
    .trim()
    .max(1000, 'Notes must be 1000 characters or fewer')
    .optional()
    .or(z.literal('')),
});
