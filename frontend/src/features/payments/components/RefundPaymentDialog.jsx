import * as React from 'react';
import { Loader2, RotateCcw } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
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
import { Textarea } from '@/components/ui/Textarea';
import { refundRazorpayPayment } from '@/features/payments/services/paymentGatewayService';
import { formatCurrencyDisplay } from '@/lib/utils/formatters';

/**
 * Admin modal to initiate full or partial Razorpay refunds with server confirmation.
 */
export function RefundPaymentDialog({ payment, open, onOpenChange, onRefunded }) {
  const queryClient = useQueryClient();
  const toastContext = useOptionalToast();
  const [amountInput, setAmountInput] = React.useState('');
  const [reason, setReason] = React.useState('');
  const [validationError, setValidationError] = React.useState('');

  const remainingRefundable = React.useMemo(() => {
    if (!payment) return 0;
    const paid = Number(payment.amount || 0);
    const refunded = Number(payment.refundedAmount || 0);
    return Math.max(0, Number((paid - refunded).toFixed(2)));
  }, [payment]);

  React.useEffect(() => {
    if (open && payment) {
      setAmountInput(String(remainingRefundable));
      setReason('');
      setValidationError('');
    }
  }, [open, payment, remainingRefundable]);

  const refundMutation = useMutation({
    mutationFn: refundRazorpayPayment,
    onSuccess: async (updated) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin-billing-payments'] }),
        queryClient.invalidateQueries({ queryKey: ['admin-billing-invoices'] }),
        queryClient.invalidateQueries({ queryKey: ['admin-payments-summary'] }),
        queryClient.invalidateQueries({ queryKey: ['admin-finance'] }),
      ]);
      toastContext?.toast?.({
        title: 'Refund processed',
        description: `Updated payment status: ${updated?.status || 'REFUNDED'}.`,
        variant: 'success',
      });
      onRefunded?.(updated);
      onOpenChange(false);
    },
  });

  if (!payment) {
    return null;
  }

  function handleSubmit(e) {
    e.preventDefault();
    setValidationError('');
    const numeric = Number(amountInput);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setValidationError('Refund amount must be greater than zero.');
      return;
    }
    if (numeric > remainingRefundable) {
      setValidationError(
        `Refund amount cannot exceed remaining refundable balance (${formatCurrencyDisplay(
          remainingRefundable,
          payment.currency
        )}).`
      );
      return;
    }
    refundMutation.mutate({
      paymentId: payment.id,
      amount: numeric,
      reason,
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <RotateCcw className="h-4 w-4 text-brand-blue" aria-hidden="true" />
            <span>
              Initiate {payment.gatewayProvider === 'STRIPE' ? 'Stripe' : 'Razorpay'} Refund —{' '}
              {payment.receiptNumber}
            </span>
          </DialogTitle>
          <DialogDescription>
            Original amount:{' '}
            <strong className="text-navy-950">
              {formatCurrencyDisplay(payment.amount, payment.currency)}
            </strong>{' '}
            · Refundable balance:{' '}
            <strong className="text-navy-950">
              {formatCurrencyDisplay(remainingRefundable, payment.currency)}
            </strong>
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {(validationError || refundMutation.isError) && (
            <Alert variant="error" title="Refund could not be processed">
              {validationError || refundMutation.error?.message || 'Refund failed.'}
            </Alert>
          )}

          <FormField
            id="refund-amount"
            label={`Refund Amount (${payment.currency})`}
            required
            hint="Leave equal to refundable balance for a full refund, or enter a smaller partial amount."
          >
            <Input
              type="number"
              step="0.01"
              min="0.01"
              max={remainingRefundable}
              value={amountInput}
              disabled={refundMutation.isPending}
              onChange={(e) => setAmountInput(e.target.value)}
            />
          </FormField>

          <FormField id="refund-reason" label="Refund Reason">
            <Textarea
              rows={2}
              value={reason}
              disabled={refundMutation.isPending}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Optional internal / customer-visible refund reason"
            />
          </FormField>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={refundMutation.isPending}
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={refundMutation.isPending}>
              {refundMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Processing Refund...</span>
                </>
              ) : (
                'Confirm Refund'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
