import { z } from 'zod';
import { emailSchema, nonEmptyString } from '@/lib/validation/commonSchemas';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EMPLOYEE_ID_REGEX = /^[A-Za-z0-9][A-Za-z0-9._-]{1,39}$/;

/**
 * Zod schemas for Phase 3 authentication workflows.
 * Passwords are intentionally NOT trimmed so whitespace characters remain exact.
 */
export const signInSchema = z.object({
  email: z
    .string({ required_error: 'Email or Employee ID is required' })
    .trim()
    .refine(
      (val) => {
        if (!val) return false;
        if (val.includes('@')) return EMAIL_REGEX.test(val) && val.length <= 255;
        return EMPLOYEE_ID_REGEX.test(val);
      },
      { message: 'Enter a valid email address' }
    ),
  password: z
    .string({ required_error: 'Password is required' })
    .min(1, 'Password is required')
    .max(255, 'Password must be at most 255 characters'),
});

export const signInDefaultValues = {
  email: '',
  password: '',
};

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

export const forgotPasswordDefaultValues = {
  email: '',
};

export const resetPasswordSchema = z
  .object({
    token: nonEmptyString('Reset token', 1, 512),
    password: z
      .string({ required_error: 'New password is required' })
      .min(8, 'New password must be at least 8 characters')
      .max(255, 'New password must be at most 255 characters'),
    confirmPassword: z
      .string({ required_error: 'Confirm password is required' })
      .min(1, 'Please confirm your new password')
      .max(255, 'Confirm password must be at most 255 characters'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const resetPasswordDefaultValues = {
  token: '',
  password: '',
  confirmPassword: '',
};

export const clientRegisterSchema = z
  .object({
    name: nonEmptyString('Full name', 2, 150),
    email: emailSchema,
    password: z
      .string({ required_error: 'Password is required' })
      .min(8, 'Password must be at least 8 characters')
      .max(128, 'Password must be at most 128 characters'),
    confirmPassword: z
      .string({ required_error: 'Confirm password is required' })
      .min(1, 'Please confirm your password')
      .max(128, 'Confirm password must be at most 128 characters'),
    phone: z.string().trim().max(40, 'Phone must be at most 40 characters').optional().default(''),
    jobTitle: z
      .string()
      .trim()
      .max(120, 'Job title must be at most 120 characters')
      .optional()
      .default(''),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const clientRegisterDefaultValues = {
  name: '',
  email: '',
  password: '',
  confirmPassword: '',
  phone: '',
  jobTitle: '',
};
