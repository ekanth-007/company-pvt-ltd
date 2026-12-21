import { z } from 'zod';
import {
  COMMENT_VISIBILITIES,
  TASK_PRIORITIES,
  TASK_STATUSES,
} from '@/features/tasks/constants/taskVocabulary';

const optionalDateSchema = z
  .string()
  .trim()
  .refine((val) => !val || /^\d{4}-\d{2}-\d{2}$/.test(val), {
    message: 'Due date must be in YYYY-MM-DD format',
  })
  .optional()
  .or(z.literal(''));

export const taskFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, 'Task title must be at least 2 characters')
    .max(160, 'Task title must be 160 characters or fewer'),
  description: z
    .string()
    .trim()
    .max(2000, 'Description must be 2000 characters or fewer')
    .optional()
    .or(z.literal('')),
  status: z.enum(TASK_STATUSES, {
    errorMap: () => ({ message: 'Select a valid task status' }),
  }),
  priority: z.enum(TASK_PRIORITIES, {
    errorMap: () => ({ message: 'Select a valid task priority' }),
  }),
  assigneeId: z.string().trim().optional().or(z.literal('')),
  assigneeName: z
    .string()
    .trim()
    .max(120, 'Assignee name must be 120 characters or fewer')
    .optional()
    .or(z.literal('')),
  projectId: z.string().trim().max(80).optional().or(z.literal('')),
  milestoneId: z.string().trim().max(80).optional().or(z.literal('')),
  projectName: z
    .string()
    .trim()
    .max(160, 'Project name must be 160 characters or fewer')
    .optional()
    .or(z.literal('')),
  dueDate: optionalDateSchema,
  blockedReason: z
    .string()
    .trim()
    .max(500, 'Blocked reason must be 500 characters or fewer')
    .optional()
    .or(z.literal('')),
});

export const taskCreateDefaultValues = {
  title: '',
  description: '',
  status: 'TODO',
  priority: 'MEDIUM',
  assigneeId: '',
  assigneeName: '',
  projectId: '',
  milestoneId: '',
  projectName: '',
  dueDate: '',
  blockedReason: '',
};

export const taskAssignSchema = z.object({
  assigneeId: z.string().trim().optional().or(z.literal('')),
  assigneeName: z
    .string()
    .trim()
    .min(2, 'Assignee name must be at least 2 characters')
    .max(120, 'Assignee name must be 120 characters or fewer'),
  note: z
    .string()
    .trim()
    .max(500, 'Assignment note must be 500 characters or fewer')
    .optional()
    .or(z.literal('')),
});

export const taskStatusUpdateSchema = z.object({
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
    .max(500, 'Status note must be 500 characters or fewer')
    .optional()
    .or(z.literal('')),
});

export const taskCommentSchema = z.object({
  body: z
    .string()
    .trim()
    .min(2, 'Comment must be at least 2 characters')
    .max(2000, 'Comment must be 2000 characters or fewer'),
  visibility: z.enum(COMMENT_VISIBILITIES, {
    errorMap: () => ({ message: 'Select comment visibility' }),
  }),
});

export const taskCommentDefaultValues = {
  body: '',
  visibility: 'INTERNAL_ONLY',
};
