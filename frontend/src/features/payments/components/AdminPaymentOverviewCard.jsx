import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, CreditCard, RefreshCw } from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { useOptionalAuth } from '@/features/auth/hooks/useAuth';
import { PaymentStatus } from '@/features/payments/components/PaymentStatus';
import {
  fetchAdminPaymentsSummary,
  getPaymentsGatewayConfig,
} from '@/features/payments/services/paymentGatewayService';
import {
  getBillingConfig,
  listBillingPayments,
} from '@/features/billing/services/billingService';
import { formatCurrencyDisplay, formatDate } from '@/lib/utils/formatters';

/**
 * Compact Razorpay & Billing transaction overview card for the Admin Dashboard.
 * Activates only when gateway/payments endpoints are configured.
 */
export function AdminPaymentOverviewCard({ user: userProp = null }) {
  const auth = useOptionalAuth();
  const resolvedUser = userProp || auth?.user || null;
  const permissions = Array.isArray(resolvedUser?.permissions) ? resolvedUser.permissions : [];
  const role = String(resolvedUser?.role || '').toUpperCase();
  const canViewPayments =
    !resolvedUser ||
    permissions.includes('*') ||
    permissions.includes('billing:read') ||
    ['SUPER_ADMIN', 'ADMIN'].includes(role);

  const gatewayEnabled = getPaymentsGatewayConfig().isConfigured;
  const billingEnabled = getBillingConfig().hasPaymentsContract;

  const summaryQuery = useQuery({
    queryKey: ['admin-payments-summary'],
    queryFn: fetchAdminPaymentsSummary,
    enabled: gatewayEnabled && canViewPayments,
    retry: false,
  });

  const recentQuery = useQuery({
    queryKey: ['admin-billing-payments', 'dashboard-recent'],
    queryFn: () => listBillingPayments({ page: 1, pageSize: 5 }),
    enabled: gatewayEnabled && billingEnabled && canViewPayments,
    retry: false,
  });

  if (!gatewayEnabled || !canViewPayments) {
    return null;
  }

  if (summaryQuery.isPending) {
    return (
      <Card className="border-surface-border bg-surface-white">
        <CardHeader>
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-4 w-72" />
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {Array.from({ length: 5 }).map((_, idx) => (
              <Skeleton key={idx} className="h-20 w-full rounded-xl" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (summaryQuery.isError) {
    return (
      <ErrorState
        title="Payment overview unavailable"
        description={summaryQuery.error?.message || 'Unable to load payment gateway summary.'}
        onRetry={() => summaryQuery.refetch()}
        retryLabel="Retry"
      />
    );
  }

  if (!summaryQuery.data) {
    return null;
  }

  const summary = summaryQuery.data;
  const recent = recentQuery.data?.items || [];
  const hasStripeRows = recent.some((row) => row.stripePaymentIntentId || row.stripeCheckoutSessionId);
  const hasRazorpayRows = recent.some((row) => row.razorpayPaymentId);
  const gatewayLabel =
    hasStripeRows && hasRazorpayRows
      ? 'Razorpay & Stripe'
      : hasStripeRows
        ? 'Stripe'
        : hasRazorpayRows
          ? 'Razorpay'
          : 'Live Gateway';

  return (
    <Card className="border-surface-border bg-surface-white">
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle className="flex items-center gap-2 text-lg text-navy-950">
              <CreditCard className="h-4 w-4 text-brand-blue" aria-hidden="true" />
              <span>Payment Gateway Overview</span>
            </CardTitle>
            <Badge variant="info">{gatewayLabel}</Badge>
          </div>
          <CardDescription>
            Authoritative collected totals, gateway outcomes, refunds, and recent transactions.
          </CardDescription>
        </div>

        <Button asChild variant="outline" size="md" className="shrink-0">
          <Link to="/admin/finance/invoices">
            <span>Manage Payments</span>
            <ArrowRight className="ml-1.5 h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </Button>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded-xl border border-surface-border bg-surface-canvas/50 p-3">
            <p className="text-xs font-medium text-ink-muted">Collected</p>
            <p className="mt-1 text-lg font-bold tabular-nums text-navy-950">
              {formatCurrencyDisplay(summary.totalCollected, summary.currency)}
            </p>
          </div>
          <div className="rounded-xl border border-surface-border bg-surface-canvas/50 p-3">
            <p className="text-xs font-medium text-ink-muted">Successful</p>
            <p className="mt-1 text-lg font-bold tabular-nums text-teal-900">
              {summary.successfulCount ?? 0}
            </p>
          </div>
          <div className="rounded-xl border border-surface-border bg-surface-canvas/50 p-3">
            <p className="text-xs font-medium text-ink-muted">Pending</p>
            <p className="mt-1 text-lg font-bold tabular-nums text-amber-900">
              {summary.pendingCount ?? 0}
            </p>
          </div>
          <div className="rounded-xl border border-surface-border bg-surface-canvas/50 p-3">
            <p className="text-xs font-medium text-ink-muted">Failed</p>
            <p className="mt-1 text-lg font-bold tabular-nums text-red-900">
              {summary.failedCount ?? 0}
            </p>
          </div>
          <div className="rounded-xl border border-surface-border bg-surface-canvas/50 p-3">
            <p className="text-xs font-medium text-ink-muted">Refunded</p>
            <p className="mt-1 text-lg font-bold tabular-nums text-navy-950">
              {formatCurrencyDisplay(summary.totalRefunded, summary.currency)}
            </p>
          </div>
        </div>

        {billingEnabled && recentQuery.isPending ? (
          <div className="space-y-2">
            <Skeleton className="h-12 w-full rounded-xl" />
            <Skeleton className="h-12 w-full rounded-xl" />
          </div>
        ) : billingEnabled && recentQuery.isError ? (
          <Alert
            variant="error"
            title="Recent transactions unavailable"
            action={
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => recentQuery.refetch()}
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Retry</span>
              </Button>
            }
          >
            {recentQuery.error?.message || 'Unable to load recent billing transactions.'}
          </Alert>
        ) : recent.length > 0 ? (
          <div className="divide-y divide-surface-border rounded-xl border border-surface-border">
            {recent.map((row) => (
              <div
                key={row.id}
                className="flex flex-col justify-between gap-2 px-3.5 py-2.5 text-xs sm:flex-row sm:items-center"
              >
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-navy-950">{row.receiptNumber}</span>
                    <PaymentStatus status={row.status} />
                  </div>
                  <p className="text-ink-muted">
                    {row.clientName} · {row.invoiceNumber || 'Direct / Advance'} ·{' '}
                    {row.stripePaymentIntentId ||
                      row.stripeCheckoutSessionId ||
                      row.razorpayPaymentId ||
                      row.referenceNumber ||
                      '—'}{' '}
                    · {formatDate(row.paidAt)}
                  </p>
                </div>
                <span className="font-semibold tabular-nums text-navy-950">
                  {formatCurrencyDisplay(row.amount, row.currency)}
                </span>
              </div>
            ))}
          </div>
        ) : billingEnabled ? (
          <EmptyState
            title="No recent transactions"
            description="No gateway payments have been recorded yet."
          />
        ) : null}
      </CardContent>
    </Card>
  );
}
