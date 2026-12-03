import { z } from 'zod';

/**
 * Reusable Zod primitives for forms across features.
 */
export const nonEmptyString = (label, min = 1, max = 255) =>
  z
    .string({ required_error: `${label} is required` })
    .trim()
    .min(min, `${label} must be at least ${min} character${min === 1 ? '' : 's'}`)
    .max(max, `${label} must be at most ${max} characters`);

export const emailSchema = z
  .string({ required_error: 'Email is required' })
  .trim()
  .email('Enter a valid email address');
