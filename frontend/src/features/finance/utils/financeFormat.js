export function formatInr(value) {
  const numeric = Number(value ?? 0);
  if (!Number.isFinite(numeric)) {
    return '₹0.00';
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(numeric);
}

export function statusBadgeVariant(status) {
  const s = String(status || '').toUpperCase();
  if (['PAID', 'POSTED', 'APPROVED', 'RECONCILED', 'SETTLED'].includes(s)) return 'success';
  if (['PARTIALLY_PAID', 'PARTIALLY_REFUNDED', 'IN_PROGRESS', 'INFO'].includes(s)) return 'info';
  if (['PENDING', 'DRAFT', 'UNPAID', 'VARIANCE_DETECTED', 'WARNING'].includes(s)) return 'warning';
  if (['REFUNDED', 'REVERSED', 'OVERSPENT', 'FAILED', 'REJECTED'].includes(s)) return 'danger';
  return 'neutral';
}
