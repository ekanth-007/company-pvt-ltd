import * as React from 'react';
import { FilePlus2, Loader2 } from 'lucide-react';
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

const selectClassName =
  'flex h-10 w-full rounded-md border border-surface-border bg-surface-white px-3 py-2 text-sm text-ink-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50';

/**
 * Compact Admin dialog to issue a client invoice via `POST /api/billing/invoices`.
 */
export function CreateInvoiceDialog({ open, onOpenChange, isPending = false, error = null, onCreate }) {
  const [clientName, setClientName] = React.useState('');
  const [title, setTitle] = React.useState('');
  const [itemName, setItemName] = React.useState('Custom Website Development');
  const [quantity, setQuantity] = React.useState('1');
  const [unitPrice, setUnitPrice] = React.useState('4999');
  const [taxCode, setTaxCode] = React.useState('GST_18');
  const [dueDate, setDueDate] = React.useState('');
  const [localError, setLocalError] = React.useState('');

  React.useEffect(() => {
    if (open) {
      setLocalError('');
    }
  }, [open]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (clientName.trim().length < 2 || title.trim().length < 2 || itemName.trim().length < 2) {
      setLocalError('Client organization name, invoice title, and line item are required.');
      return;
    }
    const qty = Number(quantity);
    const price = Number(unitPrice);
    if (!Number.isFinite(qty) || qty <= 0 || !Number.isFinite(price) || price < 0) {
      setLocalError('Enter a valid quantity and unit price.');
      return;
    }
    setLocalError('');
    await onCreate({
      title: title.trim(),
      clientName: clientName.trim(),
      currency: 'INR',
      dueDate: dueDate || undefined,
      items: [
        {
          itemName: itemName.trim(),
          quantity: qty,
          unitPriceInput: price,
          taxCode,
          discountCode: 'NONE',
        },
      ],
    });
    setClientName('');
    setTitle('');
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FilePlus2 className="h-4 w-4 text-brand-blue" aria-hidden="true" />
            <span>Create Client Invoice</span>
          </DialogTitle>
          <DialogDescription>
            Issue an unpaid invoice to a client organization. Totals and taxes are computed on the
            backend.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {localError || error ? (
            <Alert variant="error" title="Unable to create invoice">
              {localError || error?.message || 'Invoice creation failed.'}
            </Alert>
          ) : null}

          <FormField id="create-inv-client" label="Client Organization Name" required>
            <Input
              placeholder="e.g. Acme Corp"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              disabled={isPending}
            />
          </FormField>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField id="create-inv-title" label="Invoice Title" required>
              <Input
                placeholder="e.g. Standard Website Plan"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                disabled={isPending}
              />
            </FormField>

            <FormField id="create-inv-due" label="Due Date (Optional)">
              <Input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                disabled={isPending}
              />
            </FormField>
          </div>

          <FormField id="create-inv-item" label="Line Item Description" required>
            <Input
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              disabled={isPending}
            />
          </FormField>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <FormField id="create-inv-qty" label="Qty" required>
              <Input
                type="number"
                min="1"
                step="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                disabled={isPending}
              />
            </FormField>
            <FormField id="create-inv-price" label="Unit Price (INR)" required>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={unitPrice}
                onChange={(e) => setUnitPrice(e.target.value)}
                disabled={isPending}
              />
            </FormField>
            <FormField id="create-inv-tax" label="Tax">
              <select
                value={taxCode}
                onChange={(e) => setTaxCode(e.target.value)}
                className={selectClassName}
                disabled={isPending}
              >
                <option value="GST_18">GST 18%</option>
                <option value="GST_12">GST 12%</option>
                <option value="GST_5">GST 5%</option>
                <option value="NONE">No Tax (0%)</option>
              </select>
            </FormField>
          </div>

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
                  <span>Creating...</span>
                </>
              ) : (
                'Issue Invoice'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
