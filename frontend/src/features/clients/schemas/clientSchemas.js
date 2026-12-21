import { z } from 'zod';
import { emailSchema, nonEmptyString } from '@/lib/validation/commonSchemas';

export const CLIENT_STATUSES = ['ACTIVE', 'ONBOARDING', 'ON_HOLD', 'INACTIVE'];

export const CLIENT_STATUS_LABELS = Object.freeze({
  ACTIVE: 'Active',
  ONBOARDING: 'Onboarding',
  ON_HOLD: 'On Hold',
  INACTIVE: 'Inactive',
});

export const CLIENT_STATUS_VARIANTS = Object.freeze({
  ACTIVE: 'success',
  ONBOARDING: 'info',
  ON_HOLD: 'warning',
  INACTIVE: 'neutral',
});

export const CONTRACT_STATUS_LABELS = Object.freeze({
  DRAFT: 'Draft',
  ACTIVE: 'Active',
  EXPIRING_SOON: 'Expiring Soon',
  EXPIRED: 'Expired',
  TERMINATED: 'Terminated',
});

export const CONTRACT_STATUS_VARIANTS = Object.freeze({
  DRAFT: 'neutral',
  ACTIVE: 'success',
  EXPIRING_SOON: 'warning',
  EXPIRED: 'danger',
  TERMINATED: 'danger',
});

export const PAYMENT_STATUS_LABELS = Object.freeze({
  PAID: 'Paid',
  CURRENT: 'Current',
  PARTIALLY_PAID: 'Partially Paid',
  UNPAID: 'Unpaid',
  OVERDUE: 'Overdue',
  PENDING: 'Pending',
  NO_BALANCE: 'No Balance',
});

export const PAYMENT_STATUS_VARIANTS = Object.freeze({
  PAID: 'success',
  CURRENT: 'success',
  PARTIALLY_PAID: 'info',
  UNPAID: 'warning',
  OVERDUE: 'danger',
  PENDING: 'warning',
  NO_BALANCE: 'neutral',
});

const optionalTrimmedString = (label, max = 255) =>
  z
    .string()
    .trim()
    .max(max, `${label} must be at most ${max} characters`)
    .optional()
    .or(z.literal(''));

const optionalUrlSchema = z
  .string()
  .trim()
  .max(255, 'Website URL must be at most 255 characters')
  .refine((value) => !value || /^https?:\/\/.+/.test(value), {
    message: 'Enter a valid URL starting with http:// or https://',
  })
  .optional()
  .or(z.literal(''));

const optionalEmailSchema = z
  .string()
  .trim()
  .refine((value) => !value || z.string().email().safeParse(value).success, {
    message: 'Enter a valid email address',
  })
  .optional()
  .or(z.literal(''));

/**
 * Zod schema for creating or editing a client organization record.
 */
export const clientSchema = z.object({
  name: nonEmptyString('Client name', 2, 150),
  industry: nonEmptyString('Industry', 2, 120),
  status: z.enum(CLIENT_STATUSES).default('ACTIVE'),
  website: optionalUrlSchema,
  location: optionalTrimmedString('Location', 150),
  accountOwner: optionalTrimmedString('Account manager', 120),
  billingEmail: optionalEmailSchema,
  taxId: optionalTrimmedString('GST / Tax ID', 60),
  notes: optionalTrimmedString('Notes', 1500),
});

/**
 * Zod schema for creating or editing a client contact record.
 */
export const clientContactSchema = z.object({
  fullName: nonEmptyString('Full name', 2, 120),
  email: emailSchema,
  phone: optionalTrimmedString('Phone number', 30),
  jobTitle: optionalTrimmedString('Role / Job title', 120),
  department: optionalTrimmedString('Department', 100),
  userId: z.string().trim().optional().or(z.literal('')),
  isPrimary: z.boolean().default(false),
  notes: optionalTrimmedString('Notes', 1000),
});
