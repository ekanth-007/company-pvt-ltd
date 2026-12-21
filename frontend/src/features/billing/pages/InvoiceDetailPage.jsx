import * as React from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Banknote,
  CreditCard,
  Download,
  Eye,
  FileText,
  Printer,
  Receipt,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { useToast } from '@/components/feedback/ToastProvider';
import { Breadcrumbs } from '@/components/navigation/Breadcrumbs';
import { DataTable } from '@/components/tables/DataTable';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { openAuthenticatedDownload } from '@/services/api/download';
import { PaymentEntryDialog } from '@/features/billing/components/PaymentEntryDialog';
import { PaymentVerificationControls } from '@/features/billing/components/PaymentVerificationControls';
import { PaymentDetailsDialog } from '@/features/payments/components/PaymentDetailsDialog';
import { RefundPaymentDialog } from '@/features/payments/components/RefundPaymentDialog';
import {
  useBillingInvoiceDetail,
  useRecordInvoicePaymentMutation,
} from '@/features/billing/hooks/useBillingQueries';
import {
  API_CONTRACT_PENDING_CODE,
  getInvoicePaymentStatusMeta,
  getPaymentRecordStatusMeta,
  requestBillingDocumentAction,
} from '@/features/billing/services/billingService';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatCurrencyDisplay, formatDate } from '@/lib/utils/formatters';

function ServerMoneyTile({ label, amount, currency, emphasis = false }) {
  return (
    <div className="rounded-none border border-surface-border bg-surface-canvas/60 px-4 py-3">
      <p className="text-xs font-medium text-ink-muted">{label}</p>
      <p
        className={`mt-1 text-base ${
          emphasis ? 'font-bold text-navy-950' : 'font-semibold text-ink-primary'
        }`}
      >
        {formatCurrencyDisplay(amount, currency)}
      </p>
    </div>
  );
}

/**
 * Phase 9 Admin Invoice Detail Page (`/admin/billing/invoices/:id`).
 * Displays server-returned invoice financials, line items, payment records,
 * receipt metadata, capability-gated print/download, and zero card inputs.
 */
export function InvoiceDetailPage() {
  const { id } = useParams();
  const { toast } = useToast();

  const detailQuery = useBillingInvoiceDetail(id);
  const invoice = detailQuery.data?.item || null;
  const isContractPending = detailQuery.error?.code === API_CONTRACT_PENDING_CODE;

  useDocumentTitle(
    invoice?.invoiceNumber ? `${invoice.invoiceNumber} — Billing` : 'Invoice Detail'
  );

  const [actionBusyKey, setActionBusyKey] = React.useState('');
  const [payDialogOpen, setPayDialogOpen] = React.useState(false);
  const [detailPayment, setDetailPayment] = React.useState(null);
  const [refundPayment, setRefundPayment] = React.useState(null);

  const recordPaymentMutation = useRecordInvoicePaymentMutation({
    onSuccess: (result) => {
      toast({
        title: 'Payment recorded',
        description: result.message || 'Invoice settlement updated.',
        variant: 'success',
      });
      setPayDialogOpen(false);
    },
  });

  const handleDocumentAction = async (entityType, record, actionType) => {
    setActionBusyKey(`${entityType}-${record.id}-${actionType}`);
    try {
      const result = await requestBillingDocumentAction({ entityType, record, actionType });
      if (result.url) {
        await openAuthenticatedDownload(result.url, result.fileName);
      }
      if (
        actionType === 'print' &&
        typeof window !== 'undefined' &&
        typeof window.print === 'function'
      ) {
        window.print();
      }
      toast({
        title: actionType === 'print' ? 'Print view ready' : 'Download ready',
        description: `Prepared ${result.fileName} (${actionType}) from backend.`,
        variant: 'success',
      });
    } catch (err) {
      toast({
        title: 'Action unavailable',
        description: err?.message || 'Unable to process document action.',
        variant: 'error',
      });
    } finally {
      setActionBusyKey('');
    }
  };

  if (detailQuery.isLoading) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Loading invoice details">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-56 w-full" />
      </div>
    );
  }

  if (detailQuery.error) {
    return (
      <div className="space-y-4">
        <Link
          to="/admin/finance/invoices"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-blue hover:text-navy-800 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Invoices & Payments</span>
        </Link>
        <ErrorState
          title={
            isContractPending ? 'Invoice Detail API Contract Pending' : 'Unable to load invoice'
          }
          description={detailQuery.error?.message}
          onRetry={() => detailQuery.refetch()}
        />
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="space-y-4">
        <Link
          to="/admin/finance/invoices"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-blue hover:text-navy-800 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Invoices & Payments</span>
        </Link>
        <EmptyState
          icon={Receipt}
          title="Invoice not found"
          description="This invoice record could not be found."
        />
      </div>
    );
  }

  const paymentMeta = getInvoicePaymentStatusMeta(invoice.paymentStatus);
  const canPrintInvoice = Boolean(invoice.capabilities?.canPrint);
  const canDownloadInvoice = Boolean(invoice.capabilities?.canDownload);

  const lineItemColumns = [
    {
      key: 'itemName',
      header: 'Item',
      render: (row) => (
        <div className="space-y-0.5">
          <p className="font-medium text-navy-950">{row.itemName}</p>
          {row.description ? <p className="text-xs text-ink-muted">{row.description}</p> : null}
        </div>
      ),
    },
    {
      key: 'quantity',
      header: 'Qty',
      render: (row) => <span>{row.quantity ?? '—'}</span>,
    },
    {
      key: 'unitPrice',
      header: 'Unit Price (Server)',
      render: (row) => <span>{formatCurrencyDisplay(row.unitPrice, invoice.currency)}</span>,
    },
    {
      key: 'lineDiscount',
      header: 'Discount (Server)',
      render: (row) => <span>{formatCurrencyDisplay(row.lineDiscount, invoice.currency)}</span>,
    },
    {
      key: 'lineTax',
      header: 'Tax (Server)',
      render: (row) => <span>{formatCurrencyDisplay(row.lineTax, invoice.currency)}</span>,
    },
    {
      key: 'lineTotal',
      header: 'Line Total (Server)',
      render: (row) => (
        <span className="font-semibold text-navy-950">
          {formatCurrencyDisplay(row.lineTotal, invoice.currency)}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Breadcrumbs
          items={[
            { label: 'Admin', to: '/admin' },
            { label: 'Finance & Accounts', to: '/admin/finance' },
            { label: 'Invoices & Payments', to: '/admin/finance/invoices' },
            { label: invoice.invoiceNumber },
          ]}
        />
        <Link
          to="/admin/finance/invoices"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-blue hover:text-navy-800 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Invoices & Payments</span>
        </Link>
      </div>

      <Card>
        <CardHeader className="gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="internal" icon={ShieldCheck}>
                Admin Billing
              </Badge>
              <Badge variant="neutral">{invoice.invoiceNumber}</Badge>
              <Badge variant={paymentMeta.variant}>{paymentMeta.label}</Badge>
              <Badge variant="info">{invoice.currency}</Badge>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-navy-950">{invoice.title}</h1>
            <CardDescription>
              {invoice.clientName}
              {invoice.projectName ? ` · Project: ${invoice.projectName}` : ''}
              {invoice.contractNumber ? ` · Contract: ${invoice.contractNumber}` : ''}
              {invoice.quotationNumber ? ` · Quotation: ${invoice.quotationNumber}` : ''}
            </CardDescription>
            <p className="text-xs text-ink-muted">
              Issued: {formatDate(invoice.issueDate)} · Due: {formatDate(invoice.dueDate)}
              {invoice.billingAddress ? ` · Billing Address: ${invoice.billingAddress}` : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {invoice.capabilities?.canRecordPayment ? (
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => setPayDialogOpen(true)}
              >
                <Banknote className="h-4 w-4" aria-hidden="true" />
                <span>Record Payment</span>
              </Button>
            ) : null}
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!canPrintInvoice || actionBusyKey === `invoice-${invoice.id}-print`}
              onClick={() => handleDocumentAction('invoice', invoice, 'print')}
              aria-label={`Print invoice ${invoice.invoiceNumber}`}
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              <span>Print Invoice</span>
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              disabled={!canDownloadInvoice || actionBusyKey === `invoice-${invoice.id}-download`}
              onClick={() => handleDocumentAction('invoice', invoice, 'download')}
              aria-label={`Download invoice ${invoice.invoiceNumber}`}
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Download Invoice</span>
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-3">
          {!canPrintInvoice || !canDownloadInvoice ? (
            <Alert variant="info" title="Document Action Permissions">
              Print and download buttons are enabled strictly when permitted by backend{' '}
              <code>capabilities</code>.
            </Alert>
          ) : null}
          {invoice.notes ? (
            <div className="rounded-none border border-surface-border bg-surface-canvas/50 px-4 py-3 text-sm text-ink-primary">
              <span className="font-semibold text-navy-950">Invoice Notes: </span>
              {invoice.notes}
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Server-Returned Financial Breakdown</CardTitle>
          <CardDescription>
            Source: {invoice.totalsSource} — Subtotal, discounts, taxes, grand total, paid amount,
            and balance due are formatted directly from backend values.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <ServerMoneyTile
              label="Subtotal"
              amount={invoice.subtotal}
              currency={invoice.currency}
            />
            <ServerMoneyTile
              label="Discounts"
              amount={invoice.discountTotal}
              currency={invoice.currency}
            />
            <ServerMoneyTile label="Taxes" amount={invoice.taxTotal} currency={invoice.currency} />
            <ServerMoneyTile
              label="Grand Total"
              amount={invoice.grandTotal}
              currency={invoice.currency}
              emphasis
            />
            <ServerMoneyTile
              label="Paid Amount"
              amount={invoice.paidAmount}
              currency={invoice.currency}
            />
            <ServerMoneyTile
              label="Balance Due"
              amount={invoice.balanceDue}
              currency={invoice.currency}
              emphasis
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-brand-blue" aria-hidden="true" />
            <CardTitle className="text-base">Invoice Line Items</CardTitle>
          </div>
          <CardDescription>
            Backend-calculated item rates, discounts, taxes, and line totals.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={lineItemColumns}
            data={invoice.items}
            caption="Invoice line items"
            emptyTitle="No line items returned"
            emptyDescription="No line item breakdown was included in this invoice payload."
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-brand-blue" aria-hidden="true" />
            <CardTitle className="text-base">Payment Records & Receipt Metadata</CardTitle>
          </div>
          <CardDescription>
            Read-only server settlement records and receipt metadata. Payment card fields are never
            collected or stored.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {invoice.paymentRecords.length === 0 ? (
            <EmptyState
              icon={Receipt}
              title="No payment records yet"
              description="No settlements or payment receipts have been recorded for this invoice."
            />
          ) : (
            <div className="space-y-3">
              {invoice.paymentRecords.map((record) => {
                const statusMeta = getPaymentRecordStatusMeta(record.status);
                const canPrintReceipt = Boolean(record.capabilities?.canPrint);
                const canDownloadReceipt = Boolean(record.capabilities?.canDownload);

                return (
                  <div
                    key={record.id}
                    className="flex flex-col justify-between gap-4 rounded-none border border-surface-border bg-surface-canvas/40 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-navy-950">{record.receiptNumber}</span>
                        <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                        {record.stripePaymentIntentId ? (
                          <Badge variant="neutral">Stripe: {record.stripePaymentIntentId}</Badge>
                        ) : record.razorpayPaymentId ? (
                          <Badge variant="neutral">Razorpay: {record.razorpayPaymentId}</Badge>
                        ) : record.referenceNumber ? (
                          <Badge variant="neutral">Ref: {record.referenceNumber}</Badge>
                        ) : null}
                      </div>
                      <p className="text-sm font-medium text-ink-primary">
                        Amount: {formatCurrencyDisplay(record.amount, record.currency)} · Method:{' '}
                        {record.paymentMethodLabel}
                        {Number(record.refundedAmount || 0) > 0
                          ? ` · Refunded: ${formatCurrencyDisplay(record.refundedAmount, record.currency)}`
                          : ''}
                      </p>
                      <p className="text-xs text-ink-muted">
                        Paid: {formatDate(record.paidAt)} · Receipt Issued:{' '}
                        {formatDate(record.receiptIssuedAt)} · Issuer: {record.receiptIssuedBy}
                        {record.receiptFileName ? ` · File: ${record.receiptFileName}` : ''}
                      </p>
                      {record.notes ? (
                        <p className="text-xs text-ink-muted">{record.notes}</p>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <PaymentVerificationControls payment={record} />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setDetailPayment(record)}
                        aria-label={`Inspect payment ${record.receiptNumber}`}
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Details</span>
                      </Button>
                      {record.capabilities?.canRefund ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setRefundPayment(record)}
                          aria-label={`Refund payment ${record.receiptNumber}`}
                        >
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Refund</span>
                        </Button>
                      ) : null}
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={
                          !canPrintReceipt || actionBusyKey === `payment-${record.id}-print`
                        }
                        onClick={() => handleDocumentAction('payment', record, 'print')}
                        aria-label={`Print receipt ${record.receiptNumber}`}
                      >
                        <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Print Receipt</span>
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={
                          !canDownloadReceipt || actionBusyKey === `payment-${record.id}-download`
                        }
                        onClick={() => handleDocumentAction('payment', record, 'download')}
                        aria-label={`Download receipt ${record.receiptNumber}`}
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Download Receipt</span>
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <PaymentEntryDialog
        invoice={payDialogOpen ? invoice : null}
        mode="admin"
        isPending={recordPaymentMutation.isPending}
        error={recordPaymentMutation.error}
        onOpenChange={setPayDialogOpen}
        onSubmitPayment={(args) => recordPaymentMutation.mutateAsync(args)}
      />

      <PaymentDetailsDialog
        payment={detailPayment}
        open={Boolean(detailPayment)}
        onOpenChange={(open) => {
          if (!open) setDetailPayment(null);
        }}
      />

      <RefundPaymentDialog
        payment={refundPayment}
        open={Boolean(refundPayment)}
        onOpenChange={(open) => {
          if (!open) setRefundPayment(null);
        }}
      />
    </div>
  );
}
