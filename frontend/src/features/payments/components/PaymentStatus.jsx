import { Badge } from '@/components/ui/Badge';

const PAYMENT_STATUS_META = Object.freeze({
  PENDING: { label: 'Pending', variant: 'warning' },
  PENDING_VERIFICATION: { label: 'Pending Verification', variant: 'warning' },
  SETTLED: { label: 'Settled', variant: 'success' },
  RECONCILED: { label: 'Reconciled', variant: 'success' },
  FAILED: { label: 'Failed', variant: 'danger' },
  REJECTED: { label: 'Rejected', variant: 'danger' },
  PARTIALLY_REFUNDED: { label: 'Partially Refunded', variant: 'info' },
  REFUNDED: { label: 'Refunded', variant: 'neutral' },
});

/**
 * Shared payment status pill across Client Portal and Admin Billing/Dashboard.
 */
export function PaymentStatus({ status, className }) {
  const key = String(status || 'PENDING')
    .trim()
    .toUpperCase();
  const meta = PAYMENT_STATUS_META[key] || { label: key || 'Unknown', variant: 'neutral' };
  return (
    <Badge variant={meta.variant} className={className}>
      {meta.label}
    </Badge>
  );
}
