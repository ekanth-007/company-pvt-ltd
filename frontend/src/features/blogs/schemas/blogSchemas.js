import { z } from 'zod';
import { nonEmptyString } from '@/lib/validation/commonSchemas';

export const BLOG_POST_STATUSES = Object.freeze(['PUBLISHED', 'DRAFT', 'ARCHIVED']);

export const DEFAULT_BLOG_CATEGORIES = Object.freeze([
  'Architecture',
  'Product Delivery',
  'Engineering Quality',
  'Cloud & Security',
]);

export const BLOG_STATUS_META = Object.freeze({
  PUBLISHED: { value: 'PUBLISHED', label: 'Published', variant: 'success' },
  DRAFT: { value: 'DRAFT', label: 'Draft', variant: 'warning' },
  ARCHIVED: { value: 'ARCHIVED', label: 'Archived', variant: 'neutral' },
});

export function getBlogStatusMeta(status) {
  const key = String(status || 'DRAFT').trim().toUpperCase();
  return (
    BLOG_STATUS_META[key] || {
      value: key,
      label: key || 'Unknown',
      variant: 'neutral',
    }
  );
}

export const blogSectionSchema = z.object({
  heading: nonEmptyString('Section heading', 2, 200),
  paragraphs: z
    .array(nonEmptyString('Section paragraph', 2, 5000))
    .min(1, 'Each section requires at least one paragraph'),
});

export const blogPostFormSchema = z.object({
  title: nonEmptyString('Blog title', 4, 220),
  slug: z
    .string()
    .trim()
    .max(180, 'Slug must be 180 characters or fewer')
    .optional()
    .or(z.literal('')),
  category: nonEmptyString('Category', 2, 80),
  publishedLabel: z
    .string()
    .trim()
    .max(80, 'Published label must be 80 characters or fewer')
    .optional()
    .or(z.literal('')),
  readTime: z
    .string()
    .trim()
    .max(40, 'Read time must be 40 characters or fewer')
    .optional()
    .or(z.literal('')),
  authorRole: z
    .string()
    .trim()
    .max(120, 'Author or practice name must be 120 characters or fewer')
    .optional()
    .or(z.literal('')),
  summary: nonEmptyString('Summary', 15, 1000),
  takeaways: z.array(z.string().trim().min(2).max(500)).default([]),
  sections: z
    .array(blogSectionSchema)
    .min(1, 'Add at least one article section with content'),
  status: z.enum(BLOG_POST_STATUSES).default('PUBLISHED'),
});
