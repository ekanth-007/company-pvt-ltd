import { z } from 'zod';
import {
  DOCUMENT_CATEGORIES,
  MILESTONE_STATUSES,
  PROJECT_STATUSES,
  VISIBILITY_SCOPES,
} from '@/features/projects/constants/projectVocabulary';
import { nonEmptyString } from '@/lib/validation/commonSchemas';

const optionalTrimmedString = (label, max = 255) =>
  z
    .string()
    .trim()
    .max(max, `${label} must be at most ${max} characters`)
    .optional()
    .or(z.literal(''));

const optionalDateString = z
  .string()
  .trim()
  .refine((value) => !value || !Number.isNaN(new Date(value).getTime()), {
    message: 'Enter a valid date',
  })
  .optional()
  .or(z.literal(''));

/**
 * Zod schema for creating or editing a Project delivery record.
 * Client-visible summary and internal-only staff notes are validated as separate fields.
 */
export const projectSchema = z
  .object({
    name: nonEmptyString('Project name', 2, 160),
    code: optionalTrimmedString('Project code', 40),
    organizationId: z.string().trim().optional().or(z.literal('')),
    clientName: nonEmptyString('Client name', 2, 150),
    clientId: optionalTrimmedString('Client ID', 80),
    status: z.enum(PROJECT_STATUSES).default('PLANNING'),
    ownerId: z.string().trim().optional().or(z.literal('')),
    ownerName: nonEmptyString('Project owner', 2, 120),
    startDate: optionalDateString,
    targetEndDate: optionalDateString,
    summary: optionalTrimmedString('Client-visible project summary', 1500),
    internalNotes: optionalTrimmedString('Internal staff notes', 1500),
    teamMembersText: optionalTrimmedString('Team members', 500),
    budgetAmount: z
      .union([z.number(), z.string(), z.null(), z.undefined()])
      .optional(),
    currency: optionalTrimmedString('Currency', 10),
    requirementsText: optionalTrimmedString('Project requirements', 8000),
  })
  .refine(
    (values) => {
      if (!values.startDate || !values.targetEndDate) return true;
      return new Date(values.targetEndDate).getTime() >= new Date(values.startDate).getTime();
    },
    {
      path: ['targetEndDate'],
      message: 'Target end date must be on or after the start date',
    }
  );

/**
 * Zod schema for creating or updating a Milestone.
 * Enforces explicit visibility boundary (`CLIENT_VISIBLE` vs `INTERNAL_ONLY`)
 * and separates deliverable summary from internal staff notes.
 */
export const milestoneSchema = z.object({
  title: nonEmptyString('Milestone title', 2, 160),
  status: z.enum(MILESTONE_STATUSES).default('PLANNED'),
  dueDate: z
    .string({ required_error: 'Due date is required' })
    .trim()
    .min(1, 'Due date is required')
    .refine((value) => !Number.isNaN(new Date(value).getTime()), {
      message: 'Enter a valid due date',
    }),
  progressPercent: z.coerce
    .number({ invalid_type_error: 'Progress must be a number between 0 and 100' })
    .min(0, 'Progress must be at least 0%')
    .max(100, 'Progress cannot exceed 100%'),
  visibilityScope: z.enum(VISIBILITY_SCOPES).default('CLIENT_VISIBLE'),
  deliverableSummary: optionalTrimmedString('Deliverable summary', 1000),
  internalNotes: optionalTrimmedString('Internal notes', 1000),
});

/**
 * Zod schema for registering project or global library Document / Deliverable metadata.
 * Separates client-facing description from internal-only staff notes and requires explicit visibility scope.
 */
export const documentMetadataSchema = z.object({
  title: nonEmptyString('Document title', 2, 160),
  fileName: nonEmptyString('File name', 2, 200),
  category: z.enum(DOCUMENT_CATEGORIES).default('DELIVERABLE'),
  visibilityScope: z.enum(VISIBILITY_SCOPES).default('INTERNAL_ONLY'),
  projectId: optionalTrimmedString('Project ID', 80),
  milestoneId: optionalTrimmedString('Milestone ID', 80),
  version: nonEmptyString('Version', 1, 40).default('v1.0'),
  mimeType: optionalTrimmedString('MIME type', 100),
  fileSizeLabel: optionalTrimmedString('File size', 40),
  description: optionalTrimmedString('Document summary', 1000),
  internalNotes: optionalTrimmedString('Internal staff notes', 1000),
});
