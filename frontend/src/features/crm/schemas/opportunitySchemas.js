import { z } from 'zod';
import { nonEmptyString } from '@/lib/validation/commonSchemas';

/**
 * Self-contained Opportunity pipeline stages for Phase 4 CRM.
 * Confirm actual backend enum values against the approved OpenAPI contract.
 */
export const OPPORTUNITY_STAGES = Object.freeze([
  'NEW',
  'CONTACTED',
  'DISCOVERY',
  'QUALIFIED',
  'PROPOSAL',
  'NEGOTIATION',
  'WON',
  'LOST',
]);

/**
 * Accessible stage labels, Badge variants, and helper descriptions.
 */
export const OPPORTUNITY_STAGE_META = Object.freeze({
  NEW: {
    value: 'NEW',
    label: 'New',
    badgeVariant: 'info',
    description: 'Newly created or converted opportunity awaiting initial outreach.',
  },
  CONTACTED: {
    value: 'CONTACTED',
    label: 'Contacted',
    badgeVariant: 'accent',
    description: 'Initial outreach completed with stakeholder response pending or underway.',
  },
  DISCOVERY: {
    value: 'DISCOVERY',
    label: 'Discovery',
    badgeVariant: 'info',
    description: 'Requirements, scope, and technical constraints are being clarified.',
  },
  QUALIFIED: {
    value: 'QUALIFIED',
    label: 'Qualified',
    badgeVariant: 'accent',
    description: 'Scope, timeline, and fit confirmed for solution proposal.',
  },
  PROPOSAL: {
    value: 'PROPOSAL',
    label: 'Proposal',
    badgeVariant: 'warning',
    description: 'Solution approach and commercial proposal shared for review.',
  },
  NEGOTIATION: {
    value: 'NEGOTIATION',
    label: 'Negotiation',
    badgeVariant: 'warning',
    description: 'Commercial terms, milestones, and contract details under review.',
  },
  WON: {
    value: 'WON',
    label: 'Won',
    badgeVariant: 'success',
    description: 'Closed won and ready for delivery handover.',
  },
  LOST: {
    value: 'LOST',
    label: 'Lost',
    badgeVariant: 'danger',
    description: 'Opportunity closed without engagement.',
  },
});

export function getOpportunityStageMeta(stage) {
  const normalized = String(stage || '')
    .trim()
    .toUpperCase();
  return (
    OPPORTUNITY_STAGE_META[normalized] || {
      value: normalized || 'UNKNOWN',
      label: normalized || 'Unknown',
      badgeVariant: 'neutral',
      description: 'Stage returned by backend.',
    }
  );
}

export const OPPORTUNITY_CURRENCIES = Object.freeze(['INR', 'USD', 'EUR', 'GBP']);

export const opportunityCreateDefaultValues = {
  title: '',
  organizationName: '',
  contactName: '',
  stage: 'NEW',
  value: '',
  currency: 'INR',
  ownerName: '',
  expectedCloseDate: '',
  serviceInterest: '',
  notes: '',
};

/**
 * Validation schema for creating or editing an opportunity record.
 * Monetary values are submitted to the backend, which remains authoritative.
 */
export const opportunityCreateSchema = z.object({
  title: nonEmptyString('Opportunity title', 2, 160),
  organizationName: nonEmptyString('Organization', 2, 160),
  contactName: z
    .string()
    .trim()
    .max(120, 'Contact name must be at most 120 characters')
    .optional()
    .or(z.literal('')),
  stage: z
    .enum(OPPORTUNITY_STAGES, {
      errorMap: () => ({ message: 'Select a valid opportunity stage' }),
    })
    .default('NEW'),
  value: z
    .union([z.number(), z.string()])
    .optional()
    .transform((val) => {
      if (val === undefined || val === null) return null;
      if (typeof val === 'number') return Number.isNaN(val) ? NaN : val;
      const trimmed = val.trim();
      if (!trimmed) return null;
      return Number(trimmed);
    })
    .refine((val) => val === null || (!Number.isNaN(val) && Number.isFinite(val) && val >= 0), {
      message: 'Value must be a non-negative number',
    }),
  currency: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}$/, 'Select a valid 3-letter currency code')
    .default('INR'),
  ownerName: nonEmptyString('Owner', 2, 120),
  expectedCloseDate: z
    .string()
    .trim()
    .refine((val) => !val || /^\d{4}-\d{2}-\d{2}$/.test(val), 'Use YYYY-MM-DD date format')
    .optional()
    .or(z.literal('')),
  serviceInterest: z
    .string()
    .trim()
    .max(160, 'Service interest must be at most 160 characters')
    .optional()
    .or(z.literal('')),
  notes: z
    .string()
    .trim()
    .max(2000, 'Notes must be at most 2000 characters')
    .optional()
    .or(z.literal('')),
});

/**
 * Validation schema for transitioning an opportunity between pipeline stages.
 */
export const opportunityStageUpdateSchema = z.object({
  stage: z.enum(OPPORTUNITY_STAGES, {
    errorMap: () => ({ message: 'Select a valid opportunity stage' }),
  }),
  note: z
    .string()
    .trim()
    .max(500, 'Transition note must be at most 500 characters')
    .optional()
    .or(z.literal('')),
});
