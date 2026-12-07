import { useQuery } from '@tanstack/react-query';
import { RefreshCw, ShieldCheck } from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { Button } from '@/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/Dialog';
import { PaymentStatus } from '@/features/payments/components/PaymentStatus';
import {
  fetchOrderPaymentHistory,
  fetchPaymentStatus,
} from '@/features/payments/services/paymentGatewayService';
import { formatCurrencyDisplay, formatDate } from '@/lib/utils/formatters';

/**
 * Admin detail modal displaying authoritative payment status, gateway references,
 * refund records, and order/invoice payment history.
 */
export function PaymentDetailsDialog({ payment, open, onOpenChange }) {
  const statusQuery = useQuery({
    queryKey: ['payment-gateway-status', payment?.id],
    queryFn: () => fetchPaymentStatus(payment.id),
    enabled: Boolean(open && payment?.id),
    retry: false,
  });

  const historyQuery = useQuery({
    queryKey: ['payment-gateway-history', payment?.invoiceId],
    queryFn: () => fetchOrderPaymentHistory(payment.invoiceId),
    enabled: Boolean(open && payment?.invoiceId),
    retry: false,
  });

  if (!payment) return null;
  const detail = statusQuery.data || payment;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2">
            <PaymentStatus status={detail.status} />
            {detail.signatureVerified ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-teal/10 px-2.5 py-0.5 text-xs font-medium text-teal-900">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Signature Verified
              </span>
            ) : null}
          </div>
          <DialogTitle>Payment Details — {detail.receiptNumber}</DialogTitle>
          <DialogDescription>
            {detail.clientName || 'Client Organization'} ·{' '}
            {detail.invoiceNumber || 'Direct / Advance Payment'}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {statusQuery.isError ? (
            <Alert variant="warning" title="Live Gateway Status Lookup Unavailable">
              {statusQuery.error?.message || 'Showing locally loaded payment metadata.'}
            </Alert>
          ) : null}

          <div className="grid grid-cols-1 gap-3 rounded-none border border-surface-border bg-surface-canvas/50 p-4 text-xs sm:grid-cols-2">
            <p>
              <span className="text-ink-muted">Amount: </span>
              <strong className="text-navy-950">
                {formatCurrencyDisplay(detail.amount, detail.currency)}
              </strong>
            </p>
            <p>
              <span className="text-ink-muted">Refunded: </span>
              <strong className="text-navy-950">
                {formatCurrencyDisplay(detail.refundedAmount || 0, detail.currency)}
              </strong>
            </p>
            <p>
              <span className="text-ink-muted">Method / Gateway: </span>
              <strong className="text-navy-950">
                {detail.paymentMethodLabel || detail.methodLabel}{' '}
                {detail.gatewayProvider ? `(${detail.gatewayProvider})` : ''}
              </strong>
            </p>
            <p>
              <span className="text-ink-muted">Transaction Date: </span>
              <strong className="text-navy-950">
                {formatDate(detail.transactionDate || detail.paidAt)}
              </strong>
            </p>
            <p className="break-all">
              <span className="text-ink-muted">Razorpay Order ID: </span>
              <strong className="text-navy-950">{detail.razorpayOrderId || '—'}</strong>
            </p>
            <p className="break-all">
              <span className="text-ink-muted">Razorpay Payment ID: </span>
              <strong className="text-navy-950">{detail.razorpayPaymentId || '—'}</strong>
            </p>
            <p className="break-all">
              <span className="text-ink-muted">Stripe Checkout Session ID: </span>
              <strong className="text-navy-950">{detail.stripeCheckoutSessionId || '—'}</strong>
            </p>
            <p className="break-all">
              <span className="text-ink-muted">Stripe PaymentIntent ID: </span>
              <strong className="text-navy-950">{detail.stripePaymentIntentId || '—'}</strong>
            </p>
          </div>

          {detail.refunds?.length > 0 ? (
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-navy-950">Refund History</h3>
              <div className="divide-y divide-surface-border rounded-none border border-surface-border text-xs">
                {detail.refunds.map((ref) => (
                  <div key={ref.id} className="flex items-center justify-between gap-3 p-3">
                    <div>
                      <p className="font-semibold text-navy-950">
                        {ref.stripeRefundId || ref.razorpayRefundId || `Refund #${ref.id}`}
                      </p>
                      <p className="text-ink-muted">
                        {formatDate(ref.createdAt)} {ref.reason ? `· ${ref.reason}` : ''}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-navy-950">
                        {formatCurrencyDisplay(ref.amount, ref.currency)}
                      </p>
                      <p className="text-ink-muted">{ref.status}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {historyQuery.data?.length > 0 ? (
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-navy-950">
                Invoice Payment History ({detail.invoiceNumber})
              </h3>
              <div className="divide-y divide-surface-border rounded-none border border-surface-border text-xs">
                {historyQuery.data.map((hist) => (
                  <div key={hist.paymentId} className="flex items-center justify-between gap-3 p-3">
                    <div>
                      <p className="font-semibold text-navy-950">{hist.receiptNumber}</p>
                      <p className="text-ink-muted">
                        {hist.methodLabel} · {formatDate(hist.transactionDate)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-navy-950">
                        {formatCurrencyDisplay(hist.amount, hist.currency)}
                      </span>
                      <PaymentStatus status={hist.status} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={statusQuery.isFetching}
            onClick={() => {
              statusQuery.refetch();
              if (payment?.invoiceId) historyQuery.refetch();
            }}
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${statusQuery.isFetching ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>Refresh Status</span>
          </Button>
          <Button type="button" variant="primary" size="sm" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
