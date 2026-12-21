/**
 * Display-only formatting helpers.
 * Note: Financial totals, taxes, discounts, and balances must always come from the backend.
 */

/**
 * Format an ISO date string into a readable date.
 * @param {string|Date|null|undefined} value
 * @param {Intl.DateTimeFormatOptions} [options]
 * @returns {string}
 */
export function formatDate(value, options = { dateStyle: 'medium' }) {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', options).format(date);
}

/**
 * Format an ISO timestamp into a readable date and time.
 * @param {string|Date|null|undefined} value
 * @param {Intl.DateTimeFormatOptions} [options]
 * @returns {string}
 */
export function formatDateTime(value, options = { dateStyle: 'medium', timeStyle: 'short' }) {
  return formatDate(value, options);
}

/**
 * Format a backend-provided monetary amount for display only.
 * @param {number|string|null|undefined} amount
 * @param {string} [currency='INR']
 * @returns {string}
 */
export function formatCurrencyDisplay(amount, currency = 'INR') {
  if (amount === null || amount === undefined || amount === '') return '—';
  const numeric = typeof amount === 'number' ? amount : Number(amount);
  if (Number.isNaN(numeric)) return '—';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(numeric);
}
