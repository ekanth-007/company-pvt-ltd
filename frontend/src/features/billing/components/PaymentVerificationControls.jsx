import * as React from 'react';
import { CheckCircle2, Loader2, XCircle } from 'lucide-react';
import { useToast } from '@/components/feedback/ToastProvider';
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
import { Textarea } from '@/components/ui/Textarea';
import { useVerifyPaymentMutation } from '@/features/billing/hooks/useBillingQueries';
import { formatCurrencyDisplay } from '@/lib/utils/formatters';

/**
 * Shared Verify / Reject controls rendered for PENDING_VERIFICATION client payments
 * across Billing Overview and Invoice Detail pages.
 */
export function PaymentVerificationControls({ payment }) {
  const { toast } = useToast();
  const [rejectOpen, setRejectOpen] = React.useState(false);
  const [rejectNote, setRejectNote] = React.useState('');

  const verifyMutation = useVerifyPaymentMutation({
    onSuccess: (result) => {
      toast({
        title: result.item?.status === 'REJECTED' ? 'Payment rejected' : 'Payment verified',
        description: result.message,
        variant: result.item?.status === 'REJECTED' ? 'info' : 'success',
      });
      setRejectOpen(false);
      setRejectNote('');
    },
    onError: (err) => {
      toast({
        title: 'Verification failed',
        description: err?.message || 'Unable to process payment verification.',
        variant: 'error',
      });
    },
  });

  if (!payment?.capabilities?.canVerify && payment?.status !== 'PENDING_VERIFICATION') {
    return null;
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-1.5">
        <Button
          type="button"
          variant="primary"
          size="sm"
          disabled={verifyMutation.isPending}
          onClick={() =>
            verifyMutation.mutate({ paymentId: payment.id, action: 'APPROVE', notes: '' })
          }
          aria-label={`Verify payment ${payment.referenceNumber || payment.receiptNumber}`}
        >
          {verifyMutation.isPending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>Verify</span>
        </Button>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={verifyMutation.isPending}
          onClick={() => setRejectOpen(true)}
          aria-label={`Reject payment ${payment.referenceNumber || payment.receiptNumber}`}
        >
          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Reject</span>
        </Button>
      </div>

      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Reject Payment Reference</DialogTitle>
            <DialogDescription>
              Refused reference{' '}
              <strong className="text-navy-950">{payment.referenceNumber || payment.receiptNumber}</strong>{' '}
              for {formatCurrencyDisplay(payment.amount, payment.currency)}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <FormField id={`reject-note-${payment.id}`} label="Reason for Rejection (Optional)">
              <Textarea
                rows={3}
                value={rejectNote}
                onChange={(e) => setRejectNote(e.target.value)}
                placeholder="e.g. UTR not found in bank statement"
              />
            </FormField>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setRejectOpen(false)}
              disabled={verifyMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="primary"
              disabled={verifyMutation.isPending}
              onClick={() =>
                verifyMutation.mutate({
                  paymentId: payment.id,
                  action: 'REJECT',
                  notes: rejectNote,
                })
              }
            >
              Confirm Reject
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
