import { z } from 'zod';
import {
  ACTIVITY_TYPES,
  CRM_ENTITY_TYPES,
  CRM_PRIORITY_LEVELS,
  ENQUIRY_LEAD_STATUSES,
} from '@/features/crm/constants/crmVocabulary';
import { emailSchema, nonEmptyString } from '@/lib/validation/commonSchemas';

const optionalTrimmedString = (label, max = 255) =>
  z
    .string()
    .trim()
    .max(max, `${label} must be at most ${max} characters`)
    .optional()
    .or(z.literal(''));

export const enquiryUpdateSchema = z.object({
  status: z.enum(ENQUIRY_LEAD_STATUSES, {
    required_error: 'Status is required',
  }),
  priority: z.enum(CRM_PRIORITY_LEVELS, {
    required_error: 'Priority is required',
  }),
  ownerName: optionalTrimmedString('Owner', 120),
  notes: optionalTrimmedString('Notes', 1500),
});

export const leadCreateSchema = z.object({
  name: nonEmptyString('Lead name', 2, 120),
  email: emailSchema,
  phone: optionalTrimmedString('Phone number', 30),
  company: optionalTrimmedString('Company', 150),
  serviceInterest: nonEmptyString('Service interest', 2, 120),
  source: optionalTrimmedString('Source', 100),
  status: z.enum(ENQUIRY_LEAD_STATUSES).default('NEW'),
  priority: z.enum(CRM_PRIORITY_LEVELS).default('MEDIUM'),
  ownerName: optionalTrimmedString('Owner', 120),
  qualificationNotes: optionalTrimmedString('Qualification notes', 1500),
});

export const leadQualifySchema = z.object({
  status: z.enum(ENQUIRY_LEAD_STATUSES, {
    required_error: 'Status is required',
  }),
  priority: z.enum(CRM_PRIORITY_LEVELS, {
    required_error: 'Priority is required',
  }),
  ownerName: optionalTrimmedString('Owner', 120),
  qualificationScore: z
    .union([
      z.literal(''),
      z.coerce.number().min(0, 'Minimum score is 0').max(100, 'Max score is 100'),
    ])
    .optional(),
  timeline: optionalTrimmedString('Target timeline', 120),
  qualificationNotes: optionalTrimmedString('Qualification notes', 1500),
});

export const contactSchema = z.object({
  fullName: nonEmptyString('Full name', 2, 120),
  email: emailSchema,
  phone: optionalTrimmedString('Phone number', 30),
  jobTitle: optionalTrimmedString('Job title', 120),
  organizationId: optionalTrimmedString('Organization ID', 100),
  organizationName: optionalTrimmedString('Organization name', 150),
  notes: optionalTrimmedString('Notes', 1500),
});

export const organizationSchema = z.object({
  name: nonEmptyString('Organization name', 2, 150),
  industry: nonEmptyString('Industry', 2, 120),
  website: z
    .string()
    .trim()
    .max(255, 'Website URL must be at most 255 characters')
    .refine((value) => !value || /^https?:\/\/.+/.test(value), {
      message: 'Enter a valid URL starting with http:// or https://',
    })
    .optional()
    .or(z.literal('')),
  location: optionalTrimmedString('Location', 150),
  size: optionalTrimmedString('Company size', 80),
  accountOwner: optionalTrimmedString('Account owner', 120),
  notes: optionalTrimmedString('Notes', 1500),
});

export const activitySchema = z.object({
  type: z.enum(ACTIVITY_TYPES, {
    required_error: 'Activity type is required',
  }),
  subject: nonEmptyString('Subject', 2, 160),
  summary: nonEmptyString('Summary', 5, 2000),
  entityType: z.enum(CRM_ENTITY_TYPES).optional().or(z.literal('')),
  entityId: optionalTrimmedString('Related record ID', 100),
  entityLabel: optionalTrimmedString('Related record label', 160),
  ownerName: optionalTrimmedString('Owner', 120),
});
