import { Printer } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import {
  formatQuotationDate,
  formatQuotationMoney,
  getPaymentStatusMeta,
  getQuotationStatusMeta,
} from '@/features/sales/constants/salesVocabulary';
import { cn } from '@/lib/utils/cn';

/**
 * Responsive, print-friendly quotation preview.
 * Renders strictly backend-returned line items, subtotal, discounts, taxes,
 * grand total, currency, and client-visible terms. Never renders internalNotes
 * and never performs financial calculations in React.
 */
export function QuotationPrintablePreview({ quotation, className }) {
  if (!quotation) return null;

  const statusMeta = getQuotationStatusMeta(quotation.status);
  const paymentMeta = getPaymentStatusMeta(quotation.paymentStatus);
  const currency = quotation.currency || 'INR';

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className={cn('space-y-4', className)}>
      <style>{`
        @media print {
          body {
            background: #ffffff !important;
          }
          .quotation-print-sheet {
            box-shadow: none !important;
            border: 0 !important;
            padding: 0 !important;
            margin: 0 !important;
          }
        }
      `}</style>

      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="space-y-0.5">
          <h2 className="text-base font-semibold text-navy-950">Client-Ready Quotation Preview</h2>
          <p className="text-xs text-ink-muted">
            Displays server-returned figures and client-visible terms only (internal notes omitted).
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={handlePrint}>
          <Printer className="h-4 w-4" aria-hidden="true" />
          <span>Print Quotation</span>
        </Button>
      </div>

      <article
        aria-label="Printable quotation preview"
        className="quotation-print-sheet rounded-none border border-surface-border bg-surface-white p-5 sm:p-8 print:border-0 print:bg-white print:p-0 print:shadow-none"
      >
        <header className="flex flex-col gap-4 border-b border-surface-border pb-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <p className="text-xs font-semibold font-mono text-brand-blue">
              Friendship — IT Services &amp; IT Consulting
            </p>
            <h3 className="text-xl font-bold text-navy-950 sm:text-2xl">{quotation.title}</h3>
            <p className="text-sm text-ink-muted">
              Quotation{' '}
              <span className="font-semibold text-ink-primary">{quotation.quotationNumber}</span>
              {' · '}Version {quotation.version || 1}
            </p>
          </div>

          <div className="flex flex-col items-start gap-2 sm:items-end">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
            </div>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs sm:text-right">
              <dt className="text-ink-muted">Issue Date</dt>
              <dd className="font-medium text-ink-primary">
                {formatQuotationDate(quotation.issueDate)}
              </dd>
              <dt className="text-ink-muted">Valid Until</dt>
              <dd className="font-medium text-ink-primary">
                {formatQuotationDate(quotation.validUntil)}
              </dd>
              <dt className="text-ink-muted">Currency</dt>
              <dd className="font-medium text-ink-primary">{currency}</dd>
            </dl>
          </div>
        </header>

        <section className="grid gap-4 border-b border-surface-border py-5 sm:grid-cols-2">
          <div>
            <p className="text-xs font-semibold font-mono text-ink-muted">
              Prepared For
            </p>
            <p className="mt-1 text-sm font-semibold text-navy-950">{quotation.clientName}</p>
            {quotation.contactName ? (
              <p className="text-sm text-ink-primary">{quotation.contactName}</p>
            ) : null}
            {quotation.contactEmail ? (
              <p className="text-xs text-ink-muted">{quotation.contactEmail}</p>
            ) : null}
          </div>

          <div className="sm:text-right">
            <p className="text-xs font-semibold font-mono text-ink-muted">
              Account &amp; Payment Status
            </p>
            <p className="mt-1 text-sm font-medium text-ink-primary">
              Owner: {quotation.ownerName || 'Sales Team'}
            </p>
            <div className="mt-1.5 flex items-center gap-2 sm:justify-end">
              <Badge variant={paymentMeta.variant}>{paymentMeta.label}</Badge>
            </div>
          </div>
        </section>

        <section className="py-5">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-surface-border bg-surface-canvas text-xs font-semibold font-mono text-ink-muted print:bg-slate-100">
                  <th scope="col" className="px-3 py-2.5">
                    Item &amp; Description
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right">
                    Qty
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right">
                    Unit Price
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right">
                    Discount
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right">
                    Tax
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right">
                    Line Total
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {quotation.items?.length ? (
                  quotation.items.map((item, idx) => (
                    <tr key={item.id || idx}>
                      <td className="px-3 py-3 align-top">
                        <p className="font-medium text-navy-950">{item.itemName}</p>
                        {item.description ? (
                          <p className="mt-0.5 text-xs text-ink-muted">{item.description}</p>
                        ) : null}
                        {item.rateRef ? (
                          <p className="mt-0.5 text-[11px] text-ink-muted">
                            Rate ref: {item.rateRef}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-3 py-3 text-right align-top tabular-nums">
                        {item.quantity}
                      </td>
                      <td className="px-3 py-3 text-right align-top tabular-nums">
                        {formatQuotationMoney(item.unitPrice ?? item.unitPriceInput, currency, '—')}
                      </td>
                      <td className="px-3 py-3 text-right align-top tabular-nums">
                        <div>{formatQuotationMoney(item.lineDiscount, currency, '—')}</div>
                        {item.discountCode && item.discountCode !== 'NONE' ? (
                          <div className="text-[11px] text-ink-muted">{item.discountCode}</div>
                        ) : null}
                      </td>
                      <td className="px-3 py-3 text-right align-top tabular-nums">
                        <div>{formatQuotationMoney(item.lineTax, currency, '—')}</div>
                        {item.taxCode ? (
                          <div className="text-[11px] text-ink-muted">{item.taxCode}</div>
                        ) : null}
                      </td>
                      <td className="px-3 py-3 text-right align-top font-semibold text-navy-950 tabular-nums">
                        {formatQuotationMoney(item.lineTotal, currency, '—')}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="px-3 py-6 text-center text-sm text-ink-muted">
                      No line items returned for this quotation.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="flex flex-col gap-6 border-t border-surface-border pt-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-lg space-y-1.5">
            <h4 className="text-xs font-semibold font-mono text-ink-muted">
              Terms &amp; Conditions
            </h4>
            <p className="whitespace-pre-line text-xs leading-relaxed text-ink-primary">
              {quotation.terms || 'Standard commercial terms apply as agreed.'}
            </p>
          </div>

          <dl className="w-full space-y-2 rounded-md border border-surface-border bg-surface-canvas/60 p-4 text-sm sm:max-w-xs print:bg-white">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-ink-muted">Subtotal</dt>
              <dd className="font-medium text-ink-primary tabular-nums">
                {formatQuotationMoney(quotation.subtotal, currency)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-ink-muted">Discounts</dt>
              <dd className="font-medium text-ink-primary tabular-nums">
                {formatQuotationMoney(quotation.discountTotal, currency)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-ink-muted">Taxes</dt>
              <dd className="font-medium text-ink-primary tabular-nums">
                {formatQuotationMoney(quotation.taxTotal, currency)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 border-t border-surface-border pt-2">
              <dt className="font-semibold text-navy-950">Grand Total ({currency})</dt>
              <dd className="text-base font-bold text-navy-950 tabular-nums">
                {formatQuotationMoney(quotation.grandTotal, currency)}
              </dd>
            </div>
            {quotation.balance !== null && quotation.balance !== undefined ? (
              <div className="flex items-center justify-between gap-4 text-xs">
                <dt className="text-ink-muted">Balance Due</dt>
                <dd className="font-semibold text-ink-primary tabular-nums">
                  {formatQuotationMoney(quotation.balance, currency)}
                </dd>
              </div>
            ) : null}
          </dl>
        </section>
      </article>
    </div>
  );
}
