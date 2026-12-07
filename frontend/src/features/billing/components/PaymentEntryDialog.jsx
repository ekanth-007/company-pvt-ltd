import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Banknote, Loader2 } from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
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
import {
  PAYMENT_METHOD_OPTIONS,
  clientPaymentSubmissionSchema,
} from '@/features/clientPortal/schemas/clientCommercialSchemas';
import { formatCurrencyDisplay } from '@/lib/utils/formatters';

const selectClassName =
  'flex h-10 w-full rounded-md border border-surface-border bg-surface-white px-3 py-2 text-sm text-ink-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50';

function CompanyPaymentInstructionsBox({ paymentDetails }) {
  if (!paymentDetails) return null;
  const rows = [
    ['Beneficiary', paymentDetails.beneficiaryName],
    ['Bank Name', paymentDetails.bankName],
    ['Account Number', paymentDetails.accountNumber],
    ['IFSC / SWIFT Code', paymentDetails.ifscCode],
    ['UPI ID', paymentDetails.upiId],
  ].filter(([, val]) => Boolean(val));

  if (rows.length === 0 && !paymentDetails.instructions) {
    return (
      <Alert variant="info" title="Bank & UPI Transfer Instructions">
        Transfer funds to {paymentDetails.companyName || 'Friendship'} and enter your UTR /
        transaction reference below. Contact {paymentDetails.supportEmail || 'finance desk'} if you
        need bank coordinates.
      </Alert>
    );
  }

  return (
    <div className="space-y-2 rounded-none border border-surface-border bg-surface-canvas/60 p-3.5 text-xs">
      <p className="font-semibold text-navy-950">Send Payment To ({paymentDetails.companyName})</p>
      <div className="grid grid-cols-1 gap-x-4 gap-y-1 sm:grid-cols-2">
        {rows.map(([label, val]) => (
          <p key={label} className="text-ink-primary">
            <span className="text-ink-muted">{label}: </span>
            <span className="font-semibold text-navy-950">{val}</span>
          </p>
        ))}
      </div>
      {paymentDetails.instructions ? (
        <p className="text-ink-muted">{paymentDetails.instructions}</p>
      ) : null}
    </div>
  );
}

/**
 * Shared modal dialog used by Clients (invoice or direct advance payment reference submission)
 * and Finance Admins (recording settled payments against an invoice).
 */
export function PaymentEntryDialog({
  open,
  invoice = null,
  invoices = [],
  onSelectInvoice,
  mode = 'client',
  paymentDetails = null,
  isPending = false,
  error = null,
  onOpenChange,
  onSubmitPayment,
}) {
  const isClient = mode === 'client';
  const isOpen = open !== undefined ? open : Boolean(invoice);

  const form = useForm({
    resolver: zodResolver(clientPaymentSubmissionSchema),
    defaultValues: {
      amount: invoice?.balanceDue ?? '',
      paymentMethodLabel: PAYMENT_METHOD_OPTIONS[0],
      referenceNumber: '',
      notes: '',
    },
  });

  React.useEffect(() => {
    if (isOpen) {
      form.reset({
        amount: invoice?.balanceDue ?? '',
        paymentMethodLabel: PAYMENT_METHOD_OPTIONS[0],
        referenceNumber: '',
        notes: '',
      });
    }
  }, [isOpen, invoice, form]);

  async function handleFormSubmit(values) {
    if (invoice && invoice.balanceDue !== null && invoice.balanceDue !== undefined) {
      const remaining = Number(invoice.balanceDue);
      if (Number(values.amount) > remaining) {
        form.setError('amount', {
          type: 'manual',
          message: `Amount cannot exceed remaining balance due (${formatCurrencyDisplay(
            remaining,
            invoice.currency
          )}).`,
        });
        return;
      }
    }
    await onSubmitPayment({
      invoiceId: invoice?.id || null,
      payload: values,
    });
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        {isOpen ? (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Banknote className="h-4 w-4 text-brand-blue" aria-hidden="true" />
                <span>
                  {isClient
                    ? invoice
                      ? `Submit Payment Reference — ${invoice.invoiceNumber}`
                      : 'Add Payment / Advance Reference'
                    : `Record Payment — ${invoice?.invoiceNumber || ''}`}
                </span>
              </DialogTitle>
              <DialogDescription>
                {invoice ? (
                  <>
                    Remaining balance:{' '}
                    <strong className="text-navy-950">
                      {formatCurrencyDisplay(invoice.balanceDue, invoice.currency)}
                    </strong>
                    .{' '}
                  </>
                ) : null}
                {isClient
                  ? 'Transfers are verified by finance before issuing an official receipt.'
                  : 'Recording a payment updates invoice totals and issues a settlement receipt.'}
              </DialogDescription>
            </DialogHeader>

            <form
              onSubmit={form.handleSubmit(handleFormSubmit)}
              className="space-y-4"
              noValidate
            >
              {isClient && invoices.length > 0 && onSelectInvoice ? (
                <FormField id="payment-invoice-select" label="Apply Payment To Invoice">
                  <select
                    value={invoice ? String(invoice.id) : ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (!val) {
                        onSelectInvoice(null);
                        return;
                      }
                      const next = invoices.find((item) => String(item.id) === val);
                      if (next) onSelectInvoice(next);
                    }}
                    className={selectClassName}
                    disabled={isPending}
                  >
                    {invoices.map((item) => (
                      <option key={item.id} value={String(item.id)}>
                        {item.invoiceNumber} — {item.title} (Due:{' '}
                        {formatCurrencyDisplay(item.balanceDue, item.currency)})
                      </option>
                    ))}
                    <option value="">Direct / Advance Payment (No Invoice)</option>
                  </select>
                </FormField>
              ) : null}

              {isClient ? <CompanyPaymentInstructionsBox paymentDetails={paymentDetails} /> : null}

              {error ? (
                <Alert variant="error" title="Unable to save payment">
                  {error.message || 'Payment submission failed.'}
                </Alert>
              ) : null}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField
                  id="payment-amount"
                  label={`Amount (${invoice?.currency || 'INR'})`}
                  required
                  error={form.formState.errors.amount?.message}
                >
                  <Input
                    type="number"
                    step="0.01"
                    min="0.01"
                    placeholder={invoice ? undefined : 'e.g. 4999'}
                    {...form.register('amount')}
                    disabled={isPending}
                  />
                </FormField>

                <FormField
                  id="payment-method"
                  label="Payment Method"
                  required
                  error={form.formState.errors.paymentMethodLabel?.message}
                >
                  <select
                    {...form.register('paymentMethodLabel')}
                    className={selectClassName}
                    disabled={isPending}
                  >
                    {PAYMENT_METHOD_OPTIONS.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </FormField>
              </div>

              <FormField
                id="payment-reference"
                label="Transaction Reference / UTR Number"
                required
                error={form.formState.errors.referenceNumber?.message}
              >
                <Input
                  placeholder="e.g. UTR-402918273645 or UPI ref"
                  {...form.register('referenceNumber')}
                  disabled={isPending}
                />
              </FormField>

              <FormField
                id="payment-notes"
                label={isClient ? 'Payment Purpose / Plan / Remarks' : 'Settlement Notes (Optional)'}
                error={form.formState.errors.notes?.message}
              >
                <Textarea
                  rows={2}
                  placeholder={
                    invoice
                      ? 'Bank / transfer details or date'
                      : 'e.g. Custom Website Standard Plan (₹4,999) or project advance'
                  }
                  {...form.register('notes')}
                  disabled={isPending}
                />
              </FormField>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                  disabled={isPending}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isPending}>
                  {isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Submitting...</span>
                    </>
                  ) : isClient ? (
                    'Submit for Verification'
                  ) : (
                    'Record Payment'
                  )}
                </Button>
              </DialogFooter>
            </form>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
