import { formatCurrencyDisplay, formatDate } from '@/lib/utils/formatters';

/**
 * Phase 5 Sales & Quotations UI status vocabulary, Badge variant mappings,
 * input reference codes, and display-only formatters.
 *
 * Financial & API integrity:
 * All monetary totals, taxes, discounts, balances, and payment statuses are
 * calculated and returned by the backend. Frontend formatters display only.
 */

export const SALES_ENUM_CONFIRMATION_NOTE =
  'Phase 5 UI quotation vocabulary. Confirm exact enum, taxCode, and discountCode values against the approved backend OpenAPI contract.';

export const QUOTATION_STATUSES = Object.freeze([
  'DRAFT',
  'PENDING_APPROVAL',
  'APPROVED',
  'SENT',
  'ACCEPTED',
  'REJECTED',
  'EXPIRED',
]);

export const QUOTATION_STATUS_META = Object.freeze({
  DRAFT: {
    value: 'DRAFT',
    label: 'Draft',
    variant: 'neutral',
    description: 'Editable draft quotation awaiting review or approval submission.',
  },
  PENDING_APPROVAL: {
    value: 'PENDING_APPROVAL',
    label: 'Pending Approval',
    variant: 'warning',
    description: 'Submitted for internal commercial approval prior to client release.',
  },
  APPROVED: {
    value: 'APPROVED',
    label: 'Approved',
    variant: 'info',
    description: 'Internally approved and ready to send or share with the client.',
  },
  SENT: {
    value: 'SENT',
    label: 'Sent',
    variant: 'accent',
    description: 'Shared with the client organization for review and acceptance.',
  },
  ACCEPTED: {
    value: 'ACCEPTED',
    label: 'Accepted',
    variant: 'success',
    description: 'Accepted by the client and eligible for contract or delivery handover.',
  },
  REJECTED: {
    value: 'REJECTED',
    label: 'Rejected',
    variant: 'danger',
    description: 'Declined internally or by the client.',
  },
  EXPIRED: {
    value: 'EXPIRED',
    label: 'Expired',
    variant: 'neutral',
    description: 'Validity window elapsed without client acceptance.',
  },
});

export const PAYMENT_STATUS_META = Object.freeze({
  NOT_INVOICED: { value: 'NOT_INVOICED', label: 'Not Invoiced', variant: 'neutral' },
  UNPAID: { value: 'UNPAID', label: 'Unpaid', variant: 'warning' },
  PARTIAL: { value: 'PARTIAL', label: 'Partially Paid', variant: 'info' },
  PARTIALLY_PAID: { value: 'PARTIALLY_PAID', label: 'Partially Paid', variant: 'info' },
  PAID: { value: 'PAID', label: 'Paid', variant: 'success' },
  OVERDUE: { value: 'OVERDUE', label: 'Overdue', variant: 'danger' },
  VOID: { value: 'VOID', label: 'Void', variant: 'neutral' },
});

export const QUOTATION_CURRENCIES = Object.freeze(['INR', 'USD', 'EUR', 'GBP']);

/**
 * Input codes forwarded to the backend pricing/tax engine.
 * Frontend does NOT evaluate tax or discount math from these codes.
 */
export const QUOTATION_TAX_CODE_OPTIONS = Object.freeze([
  { value: 'GST_18', label: 'GST_18 (Standard 18%)' },
  { value: 'GST_12', label: 'GST_12 (Reduced 12%)' },
  { value: 'GST_5', label: 'GST_5 (Lower 5%)' },
  { value: 'ZERO_TAX', label: 'ZERO_TAX (0% / Export)' },
  { value: 'EXEMPT', label: 'EXEMPT (Tax Exempt)' },
  { value: 'NONE', label: 'NONE (0% Tax)' },
]);

export const QUOTATION_DISCOUNT_CODE_OPTIONS = Object.freeze([
  { value: 'NONE', label: 'NONE (No Discount)' },
  { value: 'LOYALTY_5', label: 'LOYALTY_5 (Loyalty Tier)' },
  { value: 'VOLUME_10', label: 'VOLUME_10 (Volume Tier)' },
  { value: 'PARTNER_15', label: 'PARTNER_15 (Partner Tier)' },
]);

export function getQuotationStatusMeta(status) {
  const key = String(status || '')
    .trim()
    .toUpperCase();
  return (
    QUOTATION_STATUS_META[key] || {
      value: key || 'UNKNOWN',
      label: key || 'Unknown',
      variant: 'neutral',
      description: 'Status returned by backend.',
    }
  );
}

export function getPaymentStatusMeta(paymentStatus) {
  const key = String(paymentStatus || '')
    .trim()
    .toUpperCase();
  return (
    PAYMENT_STATUS_META[key] || {
      value: key || 'NOT_INVOICED',
      label: key || 'Not Invoiced',
      variant: 'neutral',
    }
  );
}

/**
 * Format a backend-returned monetary value for display only.
 */
export function formatQuotationMoney(
  amount,
  currency = 'INR',
  fallback = 'Awaiting server calculation'
) {
  if (amount === null || amount === undefined || amount === '') {
    return fallback;
  }
  return formatCurrencyDisplay(amount, currency || 'INR');
}

/**
 * Format an ISO date string for quotation headers and tables.
 */
export function formatQuotationDate(value) {
  return formatDate(value, { dateStyle: 'medium' });
}

/**
 * Format an ISO timestamp for version history and approval audit logs.
 */
export function formatQuotationDateTime(value) {
  return formatDate(value, { dateStyle: 'medium', timeStyle: 'short' });
}
