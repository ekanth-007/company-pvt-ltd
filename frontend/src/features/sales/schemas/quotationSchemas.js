import { z } from 'zod';
import { QUOTATION_CURRENCIES } from '@/features/sales/constants/salesVocabulary';
import { nonEmptyString } from '@/lib/validation/commonSchemas';

/**
 * Zod schemas for Phase 5 Quotation metadata, line-item editor inputs,
 * and workflow actions (approval & send).
 *
 * Financial integrity:
 * Line-item fields (unitPriceInput, rateRef, quantity, taxCode, discountCode)
 * are strictly input values submitted to the backend for authoritative calculation.
 */

const optionalShortText = (label, max = 160) =>
  z
    .string()
    .trim()
    .max(max, `${label} must be at most ${max} characters`)
    .optional()
    .or(z.literal(''));

const optionalIsoDate = z
  .string()
  .trim()
  .refine((val) => !val || /^\d{4}-\d{2}-\d{2}$/.test(val), 'Use YYYY-MM-DD date format')
  .optional()
  .or(z.literal(''));

export const quotationLineItemSchema = z
  .object({
    id: z.string().optional(),
    itemName: nonEmptyString('Item name', 2, 160),
    description: optionalShortText('Description', 500),
    quantity: z
      .union([z.number(), z.string()])
      .transform((val) => {
        if (typeof val === 'number') return val;
        const trimmed = String(val ?? '').trim();
        if (!trimmed) return NaN;
        return Number(trimmed);
      })
      .refine((val) => !Number.isNaN(val) && Number.isFinite(val) && val > 0, {
        message: 'Quantity must be greater than 0',
      }),
    unitPriceInput: z
      .union([z.number(), z.string()])
      .optional()
      .transform((val) => {
        if (val === undefined || val === null) return null;
        if (typeof val === 'number') return Number.isNaN(val) ? NaN : val;
        const trimmed = String(val).trim();
        if (!trimmed) return null;
        return Number(trimmed);
      })
      .refine((val) => val === null || (!Number.isNaN(val) && Number.isFinite(val) && val >= 0), {
        message: 'Unit price input must be a non-negative number',
      }),
    rateRef: optionalShortText('Rate reference', 80),
    taxCode: optionalShortText('Tax code', 40),
    discountCode: optionalShortText('Discount code', 40),
  })
  .refine((item) => item.unitPriceInput !== null || Boolean(item.rateRef), {
    message: 'Provide either a unit price input or a backend rate reference',
    path: ['unitPriceInput'],
  });

export const quotationFormSchema = z
  .object({
    title: nonEmptyString('Quotation title', 2, 160),
    clientName: nonEmptyString('Client / organization', 2, 160),
    clientId: optionalShortText('Client ID', 80),
    contactName: optionalShortText('Contact name', 120),
    contactEmail: z
      .string()
      .trim()
      .email('Enter a valid contact email address')
      .optional()
      .or(z.literal('')),
    opportunityId: z
      .union([z.string(), z.number()])
      .optional()
      .transform((val) => {
        if (val === undefined || val === null) return '';
        return String(val).trim();
      })
      .refine((val) => !val || /^\d+$/.test(val), {
        message: 'Opportunity ID must be a positive numeric ID',
      }),
    currency: z
      .string()
      .trim()
      .toUpperCase()
      .refine((val) => QUOTATION_CURRENCIES.includes(val), 'Select a supported currency')
      .default('INR'),
    issueDate: optionalIsoDate,
    validUntil: optionalIsoDate,
    terms: optionalShortText('Terms & conditions', 4000),
    internalNotes: optionalShortText('Internal notes', 2000),
    items: z
      .array(quotationLineItemSchema)
      .min(1, 'Add at least one line item before saving the quotation'),
  })
  .refine((data) => !data.issueDate || !data.validUntil || data.validUntil >= data.issueDate, {
    message: 'Valid until date cannot be earlier than issue date',
    path: ['validUntil'],
  });

export const quotationApprovalSchema = z.object({
  comment: optionalShortText('Approval note', 500),
});

export const quotationSendSchema = z.object({
  recipientEmail: z
    .string({ required_error: 'Recipient email is required' })
    .trim()
    .min(1, 'Recipient email is required')
    .email('Enter a valid recipient email address'),
  message: optionalShortText('Cover message', 1000),
});

export function createEmptyLineItem() {
  return {
    itemName: '',
    description: '',
    quantity: 1,
    unitPriceInput: '',
    rateRef: '',
    taxCode: 'GST_18',
    discountCode: 'NONE',
  };
}

export const quotationFormDefaultValues = {
  title: '',
  clientName: '',
  clientId: '',
  contactName: '',
  contactEmail: '',
  opportunityId: '',
  currency: 'INR',
  issueDate: '',
  validUntil: '',
  terms:
    'Payment due within 30 days of invoice date. Validity subject to agreed statement of work.',
  internalNotes: '',
  items: [createEmptyLineItem()],
};
