import * as React from 'react';
import { CreditCard, Loader2 } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/feedback/Alert';
import { useOptionalToast } from '@/components/feedback/ToastProvider';
import { FormField } from '@/components/forms/FormField';
import { Button } from '@/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Textarea } from '@/components/ui/Textarea';
import {
  cancelPendingPayment,
  createRazorpayOrder,
  createStripeCheckoutSession,
  fetchPaymentStatus,
  redirectToStripeCheckout,
  verifyRazorpayPayment,
} from '@/features/payments/services/paymentGatewayService';
import { openRazorpayCheckout } from '@/features/payments/services/razorpayCheckout';
import { formatCurrencyDisplay } from '@/lib/utils/formatters';

const selectClassName =
  'flex h-10 w-full rounded-md border border-surface-border bg-surface-white px-3 py-2 text-sm text-ink-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50';

/**
 * Reusable Razorpay payment trigger + modal dialog supporting full/partial invoice payments
 * and client project/advance payments. Never marks payment complete until backend verify succeeds.
 */
export function PaymentButton({
  open: controlledOpen,
  onOpenChange,
  invoice = null,
  invoices = [],
  onSelectInvoice,
  showTriggerButton = false,
  buttonLabel = 'Pay Now',
  buttonVariant = 'primary',
  buttonSize = 'sm',
  disabled = false,
  defaultGateway = 'RAZORPAY',
  onPaymentConfirmed,
}) {
  const queryClient = useQueryClient();
  const toastContext = useOptionalToast();
  const [internalOpen, setInternalOpen] = React.useState(false);
  const isOpen = controlledOpen !== undefined ? controlledOpen : internalOpen;

  const [gateway, setGateway] = React.useState(defaultGateway);
  const [amountInput, setAmountInput] = React.useState('');
  const [notesInput, setNotesInput] = React.useState('');
  const [phase, setPhase] = React.useState('idle'); // idle | creating | checkout | verifying | success | cancelled | error
  const [feedbackError, setFeedbackError] = React.useState('');
  const [statusMessage, setStatusMessage] = React.useState('');
  const busyLockRef = React.useRef(false);

  const setDialogOpen = React.useCallback(
    (next) => {
      if (controlledOpen === undefined) {
        setInternalOpen(next);
      }
      onOpenChange?.(next);
    },
    [controlledOpen, onOpenChange]
  );

  React.useEffect(() => {
    if (isOpen) {
      setGateway(defaultGateway);
      setAmountInput(
        invoice?.balanceDue !== null && invoice?.balanceDue !== undefined
          ? String(invoice.balanceDue)
          : ''
      );
      setNotesInput('');
      setPhase('idle');
      setFeedbackError('');
      setStatusMessage('');
      busyLockRef.current = false;
    }
    // Reset form when opening, switching invoice, or when invoice balance changes after settlement
  }, [isOpen, invoice?.id, invoice?.balanceDue, defaultGateway]);

  const busy = phase === 'creating' || phase === 'checkout' || phase === 'verifying';

  async function invalidateBillingCaches() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['client-invoices'] }),
      queryClient.invalidateQueries({ queryKey: ['admin-billing-invoices'] }),
      queryClient.invalidateQueries({ queryKey: ['admin-billing-payments'] }),
      queryClient.invalidateQueries({ queryKey: ['admin-payments-summary'] }),
      queryClient.invalidateQueries({ queryKey: ['admin-finance'] }),
    ]);
  }

  async function handleStartRazorpayPayment(event) {
    event?.preventDefault?.();
    if (busyLockRef.current || busy) {
      return;
    }

    const numericAmount = Number(amountInput);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setFeedbackError('Enter a valid payment amount greater than zero.');
      return;
    }
    if (invoice && invoice.balanceDue !== null && invoice.balanceDue !== undefined) {
      const remaining = Number(invoice.balanceDue);
      if (numericAmount > remaining) {
        setFeedbackError(
          `Amount cannot exceed remaining balance due (${formatCurrencyDisplay(remaining, invoice.currency)}).`
        );
        return;
      }
    }

    busyLockRef.current = true;
    setFeedbackError('');
    setStatusMessage('');
    let createdPaymentId = null;

    try {
      setPhase('creating');

      if (gateway === 'STRIPE') {
        const sessionData = await createStripeCheckoutSession({
          invoiceId: invoice?.id || null,
          amount: numericAmount,
          currency: invoice?.currency || undefined,
          notes: notesInput,
        });
        createdPaymentId = sessionData?.paymentId || null;
        if (!sessionData?.checkoutUrl) {
          throw new Error('Stripe Checkout URL was not returned by the server.');
        }
        setPhase('checkout');
        redirectToStripeCheckout(sessionData.checkoutUrl);
        return;
      }

      const orderData = await createRazorpayOrder({
        invoiceId: invoice?.id || null,
        amount: numericAmount,
        currency: invoice?.currency || undefined,
        notes: notesInput,
      });
      createdPaymentId = orderData?.paymentId || null;

      setPhase('checkout');
      const checkoutResult = await openRazorpayCheckout(orderData);

      setPhase('verifying');
      await verifyRazorpayPayment({
        razorpay_order_id: checkoutResult.razorpay_order_id,
        razorpay_payment_id: checkoutResult.razorpay_payment_id,
        razorpay_signature: checkoutResult.razorpay_signature,
      });

      const verifiedStatus = await fetchPaymentStatus(orderData.paymentId);
      await invalidateBillingCaches();

      setPhase('success');
      setStatusMessage(
        `Payment ${verifiedStatus.receiptNumber} (${verifiedStatus.status}) confirmed via Razorpay.`
      );
      toastContext?.toast?.({
        title: 'Payment confirmed',
        description: `Receipt ${verifiedStatus.receiptNumber} verified by server.`,
        variant: 'success',
      });
      onPaymentConfirmed?.(verifiedStatus);
      setDialogOpen(false);
    } catch (err) {
      if (err?.code === 'CHECKOUT_CANCELLED') {
        if (createdPaymentId) {
          await cancelPendingPayment(createdPaymentId).catch(() => {});
        }
        setPhase('cancelled');
        setFeedbackError('Payment checkout was cancelled. No amount was captured.');
      } else {
        setPhase('error');
        setFeedbackError(
          err?.message || 'Unable to complete Razorpay payment verification. Check status before retrying.'
        );
      }
    } finally {
      busyLockRef.current = false;
    }
  }

  return (
    <>
      {showTriggerButton ? (
        <Button
          type="button"
          variant={buttonVariant}
          size={buttonSize}
          disabled={disabled || busy}
          onClick={() => setDialogOpen(true)}
        >
          <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{buttonLabel}</span>
        </Button>
      ) : null}

      <Dialog
        open={isOpen}
        onOpenChange={(next) => {
          if (!busy) setDialogOpen(next);
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-brand-blue" aria-hidden="true" />
              <span>
                {invoice
                  ? `Pay Invoice — ${invoice.invoiceNumber}`
                  : 'Make Online Payment (Razorpay)'}
              </span>
            </DialogTitle>
            <DialogDescription>
              {invoice ? (
                <>
                  Authoritative balance due:{' '}
                  <strong className="text-navy-950">
                    {formatCurrencyDisplay(invoice.balanceDue, invoice.currency)}
                  </strong>
                  .{' '}
                </>
              ) : null}
              Payments are processed securely via Razorpay Checkout or Stripe-hosted Checkout and
              verified by the backend before settling your invoice.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleStartRazorpayPayment} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="payment-gateway-select">Payment Method</Label>
              <div
                id="payment-gateway-select"
                role="radiogroup"
                aria-label="Payment Method"
                className="grid grid-cols-2 gap-2"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={gateway === 'RAZORPAY'}
                  disabled={busy}
                  onClick={() => setGateway('RAZORPAY')}
                  className={`rounded-md border px-3 py-2 text-xs font-semibold transition-colors ${
                    gateway === 'RAZORPAY'
                      ? 'border-brand-blue bg-brand-blue/10 text-navy-950'
                      : 'border-surface-border bg-surface-white text-ink-muted hover:text-navy-950'
                  }`}
                >
                  Razorpay (UPI / Cards / Netbanking)
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={gateway === 'STRIPE'}
                  disabled={busy}
                  onClick={() => setGateway('STRIPE')}
                  className={`rounded-md border px-3 py-2 text-xs font-semibold transition-colors ${
                    gateway === 'STRIPE'
                      ? 'border-brand-blue bg-brand-blue/10 text-navy-950'
                      : 'border-surface-border bg-surface-white text-ink-muted hover:text-navy-950'
                  }`}
                >
                  Stripe Checkout (Global Cards)
                </button>
              </div>
            </div>
            {onSelectInvoice && invoices.length > 0 ? (
              <div className="space-y-1.5">
                <Label htmlFor="rzp-invoice-select">Payment Target</Label>
                <select
                  id="rzp-invoice-select"
                  className={selectClassName}
                  value={invoice?.id || ''}
                  disabled={busy}
                  onChange={(e) => {
                    const selected = invoices.find((item) => item.id === e.target.value) || null;
                    onSelectInvoice(selected);
                  }}
                >
                  <option value="">Direct / Project Advance Payment (No Invoice)</option>
                  {invoices.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.invoiceNumber} — Balance:{' '}
                      {formatCurrencyDisplay(item.balanceDue, item.currency)}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            <FormField
              id="rzp-pay-amount"
              label={`Amount (${invoice?.currency || 'INR'})`}
              required
              hint={
                invoice
                  ? `Pay full remaining balance or an approved partial installment up to ${formatCurrencyDisplay(
                      invoice.balanceDue,
                      invoice.currency
                    )}.`
                  : 'Enter your project or advance payment amount.'
              }
            >
              <Input
                type="number"
                step="0.01"
                min="0.01"
                value={amountInput}
                disabled={busy}
                onChange={(e) => setAmountInput(e.target.value)}
                placeholder="e.g. 5000.00"
              />
            </FormField>

            <FormField id="rzp-pay-notes" label="Notes (Optional)">
              <Textarea
                rows={2}
                value={notesInput}
                disabled={busy}
                onChange={(e) => setNotesInput(e.target.value)}
                placeholder="Optional milestone or payment note"
              />
            </FormField>

            {feedbackError ? (
              <Alert
                variant={phase === 'cancelled' ? 'warning' : 'error'}
                title={phase === 'cancelled' ? 'Checkout Cancelled' : 'Payment Notice'}
              >
                {feedbackError}
              </Alert>
            ) : null}

            {statusMessage ? (
              <Alert variant="success" title="Payment Verified">
                {statusMessage}
              </Alert>
            ) : null}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => setDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary" disabled={busy}>
                {busy ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>
                      {phase === 'creating'
                        ? gateway === 'STRIPE'
                          ? 'Creating Stripe Session...'
                          : 'Preparing Order...'
                        : phase === 'checkout'
                          ? gateway === 'STRIPE'
                            ? 'Redirecting to Stripe...'
                            : 'Awaiting Razorpay...'
                          : 'Verifying Signature...'}
                    </span>
                  </>
                ) : (
                  <>
                    <CreditCard className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {gateway === 'STRIPE'
                        ? 'Proceed to Stripe Checkout'
                        : 'Proceed to Razorpay Checkout'}
                    </span>
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
