import * as React from 'react';
import { Link } from 'react-router-dom';
import {
  Banknote,
  CreditCard,
  Download,
  Eye,
  FilePlus2,
  FileText,
  Printer,
  Receipt,
  RotateCcw,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { ErrorState } from '@/components/feedback/ErrorState';
import { SuperAdminDeleteButton } from '@/components/feedback/SuperAdminDeleteButton';
import { useToast } from '@/components/feedback/ToastProvider';
import { Breadcrumbs } from '@/components/navigation/Breadcrumbs';
import { DataTable } from '@/components/tables/DataTable';
import { Pagination } from '@/components/tables/Pagination';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs';
import { openAuthenticatedDownload } from '@/services/api/download';
import { CreateInvoiceDialog } from '@/features/billing/components/CreateInvoiceDialog';
import { ExpensesTabPanel } from '@/features/billing/components/ExpensesTabPanel';
import { PaymentEntryDialog } from '@/features/billing/components/PaymentEntryDialog';
import { PaymentVerificationControls } from '@/features/billing/components/PaymentVerificationControls';
import { PaymentDetailsDialog } from '@/features/payments/components/PaymentDetailsDialog';
import { RefundPaymentDialog } from '@/features/payments/components/RefundPaymentDialog';
import {
  exportAdminPaymentsCsv,
  getPaymentsGatewayConfig,
} from '@/features/payments/services/paymentGatewayService';
import {
  useBillingInvoices,
  useBillingPayments,
  useCreateInvoiceMutation,
  useDeleteInvoiceMutation,
  useRecordInvoicePaymentMutation,
} from '@/features/billing/hooks/useBillingQueries';
import {
  API_CONTRACT_PENDING_CODE,
  DEFAULT_BILLING_PAGE_SIZE,
  INVOICE_PAYMENT_STATUSES,
  PAYMENT_RECORD_STATUSES,
  getInvoicePaymentStatusMeta,
  getPaymentRecordStatusMeta,
  requestBillingDocumentAction,
} from '@/features/billing/services/billingService';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatCurrencyDisplay, formatDate } from '@/lib/utils/formatters';

const selectClassName =
  'flex h-10 w-full rounded-md border border-surface-border bg-surface-white px-3 py-2 text-sm text-ink-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 sm:w-48';

/**
 * Phase 9 Admin Billing Overview (`/admin/billing`).
 * Displays Invoices and Payment Records with server-returned financial amounts/status,
 * capability-gated print/download actions, and zero payment card inputs.
 */
export function BillingOverviewPage() {
  useDocumentTitle('Billing & Invoices');
  const { toast } = useToast();

  const [activeTab, setActiveTab] = React.useState('invoices');

  const [invSearch, setInvSearch] = React.useState('');
  const [invStatus, setInvStatus] = React.useState('ALL');
  const [invPage, setInvPage] = React.useState(1);

  const [paySearch, setPaySearch] = React.useState('');
  const [payStatus, setPayStatus] = React.useState('ALL');
  const [payDateFrom, setPayDateFrom] = React.useState('');
  const [payDateTo, setPayDateTo] = React.useState('');
  const [payPage, setPayPage] = React.useState(1);

  const [actionBusyId, setActionBusyId] = React.useState('');
  const [exportBusy, setExportBusy] = React.useState(false);
  const [payingInvoice, setPayingInvoice] = React.useState(null);
  const [detailPayment, setDetailPayment] = React.useState(null);
  const [refundPayment, setRefundPayment] = React.useState(null);
  const [createInvoiceOpen, setCreateInvoiceOpen] = React.useState(false);
  const deleteInvoiceMutation = useDeleteInvoiceMutation();
  const createInvoiceMutation = useCreateInvoiceMutation({
    onSuccess: (result) => {
      toast({
        title: 'Invoice created',
        description: result.message || 'New invoice issued to client.',
        variant: 'success',
      });
      setCreateInvoiceOpen(false);
    },
  });
  const recordPaymentMutation = useRecordInvoicePaymentMutation({
    onSuccess: (result) => {
      toast({
        title: 'Payment recorded',
        description: result.message || 'Invoice settlement balance updated.',
        variant: 'success',
      });
      setPayingInvoice(null);
    },
  });

  const invoicesQuery = useBillingInvoices({
    search: invSearch,
    paymentStatus: invStatus,
    page: invPage,
    pageSize: DEFAULT_BILLING_PAGE_SIZE,
  });

  const paymentsQuery = useBillingPayments({
    search: paySearch,
    status: payStatus,
    dateFrom: payDateFrom,
    dateTo: payDateTo,
    page: payPage,
    pageSize: DEFAULT_BILLING_PAGE_SIZE,
  });

  const handleExportPaymentsCsv = async () => {
    setExportBusy(true);
    try {
      const blob = await exportAdminPaymentsCsv({
        search: paySearch,
        status: payStatus,
        dateFrom: payDateFrom,
        dateTo: payDateTo,
      });
      if (typeof window !== 'undefined' && typeof URL.createObjectURL === 'function') {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'friendship-payments-export.csv';
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
      }
      toast({
        title: 'Payments CSV exported',
        description: 'Filtered payment records were downloaded.',
        variant: 'success',
      });
    } catch (err) {
      toast({
        title: 'Export failed',
        description: err?.message || 'Unable to export payment records.',
        variant: 'error',
      });
    } finally {
      setExportBusy(false);
    }
  };

  const summary = invoicesQuery.data?.summary || null;

  const handleDocumentAction = async (entityType, record, actionType) => {
    setActionBusyId(`${entityType}-${record.id}-${actionType}`);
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
        description: err?.message || 'Unable to process billing document action.',
        variant: 'error',
      });
    } finally {
      setActionBusyId('');
    }
  };

  const invoiceColumns = [
    {
      key: 'invoiceNumber',
      header: 'Invoice',
      render: (row) => (
        <div className="space-y-0.5">
          <Link
            to={`/admin/finance/invoices/${row.id}`}
            className="font-semibold text-brand-blue hover:text-navy-800 hover:underline"
          >
            {row.invoiceNumber}
          </Link>
          <p className="text-xs text-ink-muted">
            {row.title} · {row.clientName}
          </p>
        </div>
      ),
    },
    {
      key: 'paymentStatus',
      header: 'Payment Status',
      render: (row) => {
        const meta = getInvoicePaymentStatusMeta(row.paymentStatus);
        return <Badge variant={meta.variant}>{meta.label}</Badge>;
      },
    },
    {
      key: 'dates',
      header: 'Issue / Due Date',
      render: (row) => (
        <div className="space-y-0.5 text-xs text-ink-muted">
          <p>Issued: {formatDate(row.issueDate)}</p>
          <p>Due: {formatDate(row.dueDate)}</p>
        </div>
      ),
    },
    {
      key: 'amounts',
      header: 'Total & Balance (Server)',
      render: (row) => (
        <div className="space-y-0.5">
          <p className="font-semibold text-navy-950">
            Total: {formatCurrencyDisplay(row.grandTotal, row.currency)}
          </p>
          <p className="text-xs text-ink-muted">
            Balance Due: {formatCurrencyDisplay(row.balanceDue, row.currency)}
          </p>
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <Button asChild variant="outline" size="sm">
            <Link
              to={`/admin/finance/invoices/${row.id}`}
              aria-label={`Inspect invoice ${row.invoiceNumber}`}
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Details</span>
            </Link>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={!row.capabilities?.canPrint || actionBusyId === `invoice-${row.id}-print`}
            onClick={() => handleDocumentAction('invoice', row, 'print')}
            aria-label={`Print invoice ${row.invoiceNumber}`}
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Print</span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={
              !row.capabilities?.canDownload || actionBusyId === `invoice-${row.id}-download`
            }
            onClick={() => handleDocumentAction('invoice', row, 'download')}
            aria-label={`Download invoice ${row.invoiceNumber}`}
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Download</span>
          </Button>
          {row.capabilities?.canRecordPayment ? (
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => setPayingInvoice(row)}
              aria-label={`Record payment for ${row.invoiceNumber}`}
            >
              <Banknote className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Record Payment</span>
            </Button>
          ) : null}
          <SuperAdminDeleteButton
            entityLabel="invoice"
            itemName={row.invoiceNumber || row.title}
            disabled={Number(row.paidAmount || 0) > 0}
            disabledTitle="Invoices with recorded payments cannot be deleted"
            onConfirm={() => deleteInvoiceMutation.mutateAsync(row.id)}
          />
        </div>
      ),
    },
  ];

  const paymentColumns = [
    {
      key: 'receiptNumber',
      header: 'Receipt & Reference',
      render: (row) => (
        <div className="space-y-0.5">
          <p className="font-semibold text-navy-950">{row.receiptNumber}</p>
          <p className="text-xs text-ink-muted">
            {row.razorpayPaymentId
              ? `Razorpay: ${row.razorpayPaymentId} · `
              : row.referenceNumber
                ? `Ref: ${row.referenceNumber} · `
                : ''}
            Issued by: {row.receiptIssuedBy || 'Online Gateway'}
          </p>
          {Number(row.refundedAmount || 0) > 0 ? (
            <p className="text-xs text-ink-muted">
              Refunded: {formatCurrencyDisplay(row.refundedAmount, row.currency)}
            </p>
          ) : null}
        </div>
      ),
    },
    {
      key: 'invoice',
      header: 'Invoice & Client',
      render: (row) => (
        <div className="space-y-0.5">
          {row.invoiceId ? (
            <Link
              to={`/admin/finance/invoices/${row.invoiceId}`}
              className="text-sm font-semibold text-brand-blue hover:text-navy-800 hover:underline"
            >
              {row.invoiceNumber || row.invoiceId}
            </Link>
          ) : (
            <span className="text-sm font-medium text-navy-950">{row.invoiceNumber || '—'}</span>
          )}
          <p className="text-xs text-ink-muted">{row.clientName || 'Client Organization'}</p>
        </div>
      ),
    },
    {
      key: 'method',
      header: 'Method & Date',
      render: (row) => (
        <div className="space-y-0.5 text-xs">
          <p className="font-medium text-ink-primary">{row.paymentMethodLabel}</p>
          <p className="text-ink-muted">{formatDate(row.paidAt)}</p>
        </div>
      ),
    },
    {
      key: 'amount',
      header: 'Amount (Server)',
      render: (row) => (
        <span className="font-semibold text-navy-950">
          {formatCurrencyDisplay(row.amount, row.currency)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => {
        const meta = getPaymentRecordStatusMeta(row.status);
        return <Badge variant={meta.variant}>{meta.label}</Badge>;
      },
    },
    {
      key: 'actions',
      header: 'Receipt Actions',
      render: (row) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <PaymentVerificationControls payment={row} />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setDetailPayment(row)}
            aria-label={`Inspect payment ${row.receiptNumber}`}
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Details</span>
          </Button>
          {row.capabilities?.canRefund ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setRefundPayment(row)}
              aria-label={`Refund payment ${row.receiptNumber}`}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Refund</span>
            </Button>
          ) : null}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={!row.capabilities?.canPrint || actionBusyId === `payment-${row.id}-print`}
            onClick={() => handleDocumentAction('payment', row, 'print')}
            aria-label={`Print receipt ${row.receiptNumber}`}
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Print</span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={
              !row.capabilities?.canDownload || actionBusyId === `payment-${row.id}-download`
            }
            onClick={() => handleDocumentAction('payment', row, 'download')}
            aria-label={`Download receipt ${row.receiptNumber}`}
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Download</span>
          </Button>
        </div>
      ),
    },
  ];

  const invPending = invoicesQuery.error?.code === API_CONTRACT_PENDING_CODE;
  const payPending = paymentsQuery.error?.code === API_CONTRACT_PENDING_CODE;

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: 'Admin', to: '/admin' }, { label: 'Billing' }]} />

      <div className="flex flex-col gap-3 rounded-none border border-surface-border border-t-2 border-t-navy-950 bg-surface-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="internal" icon={ShieldCheck}>
            Admin Operations
          </Badge>
          <Badge variant="info" icon={Receipt}>
            Billing & Finance
          </Badge>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight text-navy-950">
              Billing, Invoices & Payment Records
            </h1>
            <p className="text-sm text-ink-muted">
              Monitor client invoices, server-calculated taxes and balances, payment settlements, and
              receipt metadata.
            </p>
          </div>
          <Button
            type="button"
            variant="primary"
            onClick={() => setCreateInvoiceOpen(true)}
            className="shrink-0"
          >
            <FilePlus2 className="h-4 w-4" aria-hidden="true" />
            <span>Create Invoice</span>
          </Button>
        </div>

        <Alert variant="info" title="Financial & Payment Data Boundary">
          All invoice subtotals, discounts, taxes, totals, balances, and payment statuses are
          calculated and returned by the backend. Payment card data is never collected or stored in
          this frontend.
        </Alert>
      </div>

      {summary ? (
        <section
          aria-label="Server-returned billing summary"
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Total Invoiced (Server)</CardDescription>
              <CardTitle className="text-xl">
                {formatCurrencyDisplay(summary.totalInvoiced, summary.currency)}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Total Paid (Server)</CardDescription>
              <CardTitle className="text-xl">
                {formatCurrencyDisplay(summary.totalPaid, summary.currency)}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Outstanding Balance (Server)</CardDescription>
              <CardTitle className="text-xl">
                {formatCurrencyDisplay(summary.outstandingBalance, summary.currency)}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Overdue Invoices (Server)</CardDescription>
              <CardTitle className="text-xl">{summary.overdueCount ?? 0}</CardTitle>
            </CardHeader>
          </Card>
          {summary.totalRefunded !== undefined || summary.successfulCount !== undefined ? (
            <>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Successful / Pending / Failed</CardDescription>
                  <CardTitle className="text-xl">
                    {summary.successfulCount ?? 0} / {summary.pendingCount ?? 0} /{' '}
                    {summary.failedCount ?? 0}
                  </CardTitle>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Refunded Total (Server)</CardDescription>
                  <CardTitle className="text-xl">
                    {formatCurrencyDisplay(summary.totalRefunded ?? 0, summary.currency)}
                  </CardTitle>
                </CardHeader>
              </Card>
            </>
          ) : null}
        </section>
      ) : null}

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList aria-label="Billing management tabs">
          <TabsTrigger value="invoices" className="gap-1.5">
            <FileText className="h-4 w-4" aria-hidden="true" />
            <span>Invoices</span>
          </TabsTrigger>
          <TabsTrigger value="payments" className="gap-1.5">
            <CreditCard className="h-4 w-4" aria-hidden="true" />
            <span>Payment Records</span>
          </TabsTrigger>
          <TabsTrigger value="expenses" className="gap-1.5">
            <Banknote className="h-4 w-4" aria-hidden="true" />
            <span>Expenses</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="invoices" className="space-y-4">
          <Card>
            <CardHeader className="gap-3 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <CardTitle className="text-base">Invoices Ledger</CardTitle>
                <CardDescription>
                  Server-calculated totals, due dates, payment status, and capability-gated
                  downloads.
                </CardDescription>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                <div className="relative">
                  <Label htmlFor="billing-inv-search" className="sr-only">
                    Search invoices
                  </Label>
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                    aria-hidden="true"
                  />
                  <Input
                    id="billing-inv-search"
                    value={invSearch}
                    onChange={(e) => {
                      setInvSearch(e.target.value);
                      setInvPage(1);
                    }}
                    placeholder="Search invoices, clients..."
                    className="pl-9 sm:w-56"
                  />
                </div>
                <div>
                  <Label htmlFor="billing-inv-status" className="sr-only">
                    Filter invoices by payment status
                  </Label>
                  <select
                    id="billing-inv-status"
                    aria-label="Filter invoices by payment status"
                    value={invStatus}
                    onChange={(e) => {
                      setInvStatus(e.target.value);
                      setInvPage(1);
                    }}
                    className={selectClassName}
                  >
                    <option value="ALL">All Payment Statuses</option>
                    {INVOICE_PAYMENT_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {getInvoicePaymentStatusMeta(st).label}
                      </option>
                    ))}
                  </select>
                </div>
                {invSearch.trim() || invStatus !== 'ALL' ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setInvSearch('');
                      setInvStatus('ALL');
                      setInvPage(1);
                    }}
                  >
                    Clear filters
                  </Button>
                ) : null}
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              {invoicesQuery.error ? (
                <ErrorState
                  title={
                    invPending ? 'Billing Invoices API Contract Pending' : 'Unable to load invoices'
                  }
                  description={invoicesQuery.error?.message}
                  onRetry={() => invoicesQuery.refetch()}
                />
              ) : (
                <>
                  <DataTable
                    columns={invoiceColumns}
                    data={invoicesQuery.data?.items || []}
                    caption="Admin billing invoices"
                    isLoading={invoicesQuery.isLoading}
                    emptyTitle="No invoices found"
                    emptyDescription="No invoices match your current filter criteria."
                  />
                  {invoicesQuery.data?.pagination ? (
                    <Pagination
                      page={invoicesQuery.data.pagination.page}
                      totalPages={invoicesQuery.data.pagination.totalPages}
                      onPageChange={setInvPage}
                    />
                  ) : null}
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="payments" className="space-y-4">
          <Card>
            <CardHeader className="gap-3 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <CardTitle className="text-base">Payment Records & Receipts</CardTitle>
                <CardDescription>
                  Server-recorded settlements, bank transfer references, and capability-gated
                  receipts.
                </CardDescription>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                <div className="relative">
                  <Label htmlFor="billing-pay-search" className="sr-only">
                    Search payment records
                  </Label>
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                    aria-hidden="true"
                  />
                  <Input
                    id="billing-pay-search"
                    value={paySearch}
                    onChange={(e) => {
                      setPaySearch(e.target.value);
                      setPayPage(1);
                    }}
                    placeholder="Search receipts, references..."
                    className="pl-9 sm:w-56"
                  />
                </div>
                <div>
                  <Label htmlFor="billing-pay-status" className="sr-only">
                    Filter payments by status
                  </Label>
                  <select
                    id="billing-pay-status"
                    aria-label="Filter payments by status"
                    value={payStatus}
                    onChange={(e) => {
                      setPayStatus(e.target.value);
                      setPayPage(1);
                    }}
                    className={selectClassName}
                  >
                    <option value="ALL">All Payment Record Statuses</option>
                    {PAYMENT_RECORD_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {getPaymentRecordStatusMeta(st).label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label htmlFor="billing-pay-from" className="sr-only">
                    From date
                  </Label>
                  <Input
                    id="billing-pay-from"
                    type="date"
                    aria-label="Filter payments from date"
                    value={payDateFrom}
                    onChange={(e) => {
                      setPayDateFrom(e.target.value);
                      setPayPage(1);
                    }}
                    className="sm:w-40"
                  />
                </div>
                <div>
                  <Label htmlFor="billing-pay-to" className="sr-only">
                    To date
                  </Label>
                  <Input
                    id="billing-pay-to"
                    type="date"
                    aria-label="Filter payments to date"
                    value={payDateTo}
                    onChange={(e) => {
                      setPayDateTo(e.target.value);
                      setPayPage(1);
                    }}
                    className="sm:w-40"
                  />
                </div>
                {getPaymentsGatewayConfig().isConfigured ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={exportBusy}
                    onClick={handleExportPaymentsCsv}
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Export CSV</span>
                  </Button>
                ) : null}
                {paySearch.trim() || payStatus !== 'ALL' || payDateFrom || payDateTo ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setPaySearch('');
                      setPayStatus('ALL');
                      setPayDateFrom('');
                      setPayDateTo('');
                      setPayPage(1);
                    }}
                  >
                    Clear filters
                  </Button>
                ) : null}
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              {paymentsQuery.error ? (
                <ErrorState
                  title={
                    payPending
                      ? 'Billing Payments API Contract Pending'
                      : 'Unable to load payment records'
                  }
                  description={paymentsQuery.error?.message}
                  onRetry={() => paymentsQuery.refetch()}
                />
              ) : (
                <>
                  <DataTable
                    columns={paymentColumns}
                    data={paymentsQuery.data?.items || []}
                    caption="Admin billing payment records and receipts"
                    isLoading={paymentsQuery.isLoading}
                    emptyTitle="No payment records found"
                    emptyDescription="No payment records match your current filter criteria."
                  />
                  {paymentsQuery.data?.pagination ? (
                    <Pagination
                      page={paymentsQuery.data.pagination.page}
                      totalPages={paymentsQuery.data.pagination.totalPages}
                      onPageChange={setPayPage}
                    />
                  ) : null}
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="expenses" className="space-y-4">
          <ExpensesTabPanel />
        </TabsContent>
      </Tabs>

      <PaymentEntryDialog
        invoice={payingInvoice}
        mode="admin"
        isPending={recordPaymentMutation.isPending}
        error={recordPaymentMutation.error}
        onOpenChange={(open) => {
          if (!open) setPayingInvoice(null);
        }}
        onSubmitPayment={(args) => recordPaymentMutation.mutateAsync(args)}
      />

      <CreateInvoiceDialog
        open={createInvoiceOpen}
        onOpenChange={setCreateInvoiceOpen}
        isPending={createInvoiceMutation.isPending}
        error={createInvoiceMutation.error}
        onCreate={(payload) => createInvoiceMutation.mutateAsync(payload)}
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
