import * as React from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import {
  Banknote,
  Download,
  Eye,
  FileCheck2,
  FileSignature,
  Loader2,
  Printer,
  Receipt,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { ErrorState } from '@/components/feedback/ErrorState';
import { useToast } from '@/components/feedback/ToastProvider';
import { FormField } from '@/components/forms/FormField';
import { DataTable } from '@/components/tables/DataTable';
import { Pagination } from '@/components/tables/Pagination';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs';
import { openAuthenticatedDownload } from '@/services/api/download';
import { Textarea } from '@/components/ui/Textarea';
import {
  useClientContracts,
  useClientInvoices,
  useClientQuotations,
  useSubmitClientInvoicePaymentMutation,
} from '@/features/clientPortal/hooks/useClientCommercialQueries';
import { PaymentButton } from '@/features/payments/components/PaymentButton';
import { PaymentStatus } from '@/features/payments/components/PaymentStatus';
import {
  cancelPendingPayment,
  fetchPaymentStatus,
} from '@/features/payments/services/paymentGatewayService';
import {
  clientPaymentSubmissionSchema,
  getClientContractStatusMeta,
  getClientPaymentStatusMeta,
  getClientQuotationStatusMeta,
  PAYMENT_METHOD_OPTIONS,
} from '@/features/clientPortal/schemas/clientCommercialSchemas';
import {
  API_CONTRACT_PENDING_CODE,
  DEFAULT_CLIENT_COMMERCIAL_PAGE_SIZE,
  requestCommercialDocumentAction,
} from '@/features/clientPortal/services/clientCommercialService';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatCurrencyDisplay, formatDate } from '@/lib/utils/formatters';
import { http } from '@/services/api/http';

const selectClassName =
  'flex h-10 w-full rounded-md border border-surface-border bg-surface-white px-3 py-2 text-sm text-ink-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 sm:w-48';

function CommercialQueryError({ error, pendingTitle, onRetry }) {
  return (
    <ErrorState
      title={error?.code === API_CONTRACT_PENDING_CODE ? pendingTitle : 'Unable to load records'}
      description={error?.message}
      onRetry={onRetry}
    />
  );
}

function MoneyMetricTile({ label, amount, currency, emphasis = false }) {
  return (
    <div className="rounded-none border border-surface-border bg-surface-canvas/60 px-3.5 py-2.5">
      <p className="text-xs font-medium text-ink-muted">{label}</p>
      <p
        className={`mt-0.5 text-sm ${
          emphasis ? 'font-bold text-navy-950' : 'font-semibold text-ink-primary'
        }`}
      >
        {formatCurrencyDisplay(amount, currency)}
      </p>
    </div>
  );
}

function ClientPaymentRecordRow({ pay }) {
  return (
    <div className="flex flex-col justify-between gap-2 px-3.5 py-2.5 text-sm sm:flex-row sm:items-center">
      <div className="space-y-0.5">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-medium text-navy-950">
            {pay.receiptNumber} · {pay.methodLabel}
          </p>
          <PaymentStatus status={pay.status} />
          {pay.projectName ? (
            <Badge variant="info">{pay.projectName}</Badge>
          ) : pay.invoiceNumber ? (
            <Badge variant="neutral">{pay.invoiceNumber}</Badge>
          ) : null}
        </div>
        <p className="text-xs text-ink-muted">
          {pay.stripePaymentIntentId
            ? `Stripe Payment: ${pay.stripePaymentIntentId} · `
            : pay.stripeCheckoutSessionId
              ? `Stripe Session: ${pay.stripeCheckoutSessionId} · `
              : pay.razorpayPaymentId
                ? `Razorpay ID: ${pay.razorpayPaymentId} · `
                : pay.referenceNumber
                  ? `Ref: ${pay.referenceNumber} · `
                  : ''}
          {pay.status === 'PENDING' || pay.status === 'PENDING_VERIFICATION' ? 'Initiated ' : 'Recorded '}
          {formatDate(pay.paidAt)}
          {Number(pay.refundedAmount || 0) > 0
            ? ` · Refunded: ${formatCurrencyDisplay(pay.refundedAmount, pay.currency)}`
            : ''}
        </p>
        {pay.notes ? <p className="text-xs text-ink-muted">{pay.notes}</p> : null}
      </div>
      <p className="font-semibold text-navy-950">
        {formatCurrencyDisplay(pay.amount, pay.currency)}
      </p>
    </div>
  );
}

/**
 * Phase 8 Client Billing, Quotations & Contracts Page (`/client/billing`).
 * All monetary totals, taxes, discounts, balances, and payment statuses are backend-returned.
 * Never collects or stores payment card data.
 */
export function ClientBillingPage() {
  useDocumentTitle('Quotations, Contracts & Invoices');
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const requestedProjectId = searchParams.get('projectId') || '';
  const initialTab = ['quotations', 'contracts', 'invoices'].includes(searchParams.get('tab'))
    ? searchParams.get('tab')
    : requestedProjectId
      ? 'invoices'
      : 'quotations';
  const [activeTab, setActiveTab] = React.useState(initialTab);
  const [stripeReturnState, setStripeReturnState] = React.useState(null);
  const [checkingStripeStatus, setCheckingStripeStatus] = React.useState(false);

  const mountedRef = React.useRef(true);
  React.useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const checkReturnedStripePayment = React.useCallback(
    async (paymentId, redirectOutcome) => {
      setCheckingStripeStatus(true);
      try {
        if (redirectOutcome === 'cancelled') {
          await cancelPendingPayment(paymentId).catch(() => {});
        }
        const maxAttempts = redirectOutcome === 'success' ? 5 : 1;
        for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
          if (!mountedRef.current) return;
          const statusData = await fetchPaymentStatus(paymentId);
          const upper = String(statusData?.status || 'PENDING').toUpperCase();
          setStripeReturnState({
            paymentId,
            redirectOutcome,
            status: upper,
            receiptNumber: statusData?.receiptNumber || '',
            failureReason: statusData?.failureReason || '',
            error: '',
          });
          if (upper === 'SETTLED' || upper === 'RECONCILED') {
            await queryClient.invalidateQueries({ queryKey: ['client-invoices'] });
            toast({
              title: 'Payment confirmed',
              description: `Receipt ${statusData.receiptNumber || paymentId} verified by server.`,
              variant: 'success',
            });
            break;
          }
          if (upper !== 'PENDING' || attempt === maxAttempts - 1) {
            break;
          }
          await new Promise((resolve) => setTimeout(resolve, 1200));
        }
      } catch (err) {
        if (!mountedRef.current) return;
        setStripeReturnState({
          paymentId,
          redirectOutcome,
          status: 'ERROR',
          receiptNumber: '',
          failureReason: '',
          error: err?.message || 'Unable to verify payment status with backend.',
        });
      } finally {
        if (mountedRef.current) {
          setCheckingStripeStatus(false);
        }
      }
    },
    [queryClient, toast]
  );

  React.useEffect(() => {
    const stripeOutcome = searchParams.get('stripe_status');
    const returnedPaymentId = searchParams.get('paymentId');
    if (!stripeOutcome) {
      return;
    }
    setActiveTab('invoices');
    if (returnedPaymentId) {
      checkReturnedStripePayment(returnedPaymentId, stripeOutcome);
    } else if (stripeOutcome === 'cancelled') {
      setStripeReturnState({
        paymentId: null,
        redirectOutcome: 'cancelled',
        status: 'CANCELLED',
        receiptNumber: '',
        failureReason: '',
        error: '',
      });
    }
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('stripe_status');
    nextParams.delete('paymentId');
    setSearchParams(nextParams, { replace: true });
  }, [searchParams, setSearchParams, checkReturnedStripePayment]);

  const [qtSearch, setQtSearch] = React.useState('');
  const [qtStatus, setQtStatus] = React.useState('ALL');
  const [qtPage, setQtPage] = React.useState(1);

  const [conSearch, setConSearch] = React.useState('');
  const [conStatus, setConStatus] = React.useState('ALL');
  const [conPage, setConPage] = React.useState(1);

  const [invSearch, setInvSearch] = React.useState('');
  const [invStatus, setInvStatus] = React.useState('ALL');
  const [invPage, setInvPage] = React.useState(1);

  const [selectedRecord, setSelectedRecord] = React.useState(null);
  const [payingInvoice, setPayingInvoice] = React.useState(null);
  const [payModalOpen, setPayModalOpen] = React.useState(false);
  const [proofModalOpen, setProofModalOpen] = React.useState(false);
  const [proofInvoice, setProofInvoice] = React.useState(null);
  const [proofProjectId, setProofProjectId] = React.useState('');
  const [proofAmount, setProofAmount] = React.useState('');
  const [proofMethod, setProofMethod] = React.useState(PAYMENT_METHOD_OPTIONS[0]);
  const [proofReference, setProofReference] = React.useState('');
  const [proofNotes, setProofNotes] = React.useState('');
  const [proofError, setProofError] = React.useState('');
  const [actionBusyId, setActionBusyId] = React.useState('');

  const submitPaymentMutation = useSubmitClientInvoicePaymentMutation({
    onSuccess: (result) => {
      toast({
        title: 'Payment proof submitted',
        description: result.message || 'Payment reference submitted for finance verification.',
        variant: 'success',
      });
      setProofModalOpen(false);
      setProofInvoice(null);
      setProofProjectId('');
      setProofReference('');
      setProofNotes('');
      setProofError('');
      setSelectedRecord(null);
      queryClient.invalidateQueries({ queryKey: ['client-projects'] });
    },
    onError: (err) => {
      setProofError(err?.message || 'Unable to submit payment reference.');
    },
  });

  const quotationsQuery = useClientQuotations({
    search: qtSearch,
    status: qtStatus,
    page: qtPage,
    pageSize: DEFAULT_CLIENT_COMMERCIAL_PAGE_SIZE,
  });

  const contractsQuery = useClientContracts({
    search: conSearch,
    status: conStatus,
    page: conPage,
    pageSize: DEFAULT_CLIENT_COMMERCIAL_PAGE_SIZE,
  });

  const invoicesQuery = useClientInvoices({
    search: invSearch,
    paymentStatus: invStatus,
    page: invPage,
    pageSize: DEFAULT_CLIENT_COMMERCIAL_PAGE_SIZE,
  });

  const handleDocumentAction = async (entityType, record, actionType) => {
    setActionBusyId(`${record.id}-${actionType}`);
    try {
      const result = await requestCommercialDocumentAction({ entityType, record, actionType });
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
        title: actionType === 'print' ? 'Printable view ready' : 'Document download ready',
        description:
          result.simulatedMessage || `Prepared ${result.fileName} (${actionType}) from backend.`,
        variant: 'success',
      });
    } catch (err) {
      toast({
        title: 'Action unavailable',
        description: err?.message || 'Unable to process commercial document action.',
        variant: 'error',
      });
    } finally {
      setActionBusyId('');
    }
  };

  const handleQuotationDecision = async (row, decision) => {
    setActionBusyId(`${row.id}-${decision}`);
    try {
      await http.post(`/client/quotations/${row.id}/decision`, { decision });
      await queryClient.invalidateQueries({ queryKey: ['client-quotations'] });
      toast({
        title: decision === 'ACCEPTED' ? 'Quotation accepted' : 'Quotation declined',
        description: `Quotation ${row.quotationNumber} updated.`,
        variant: decision === 'ACCEPTED' ? 'success' : 'info',
      });
    } catch (err) {
      toast({
        title: 'Action failed',
        description: err?.message || 'Unable to update quotation status.',
        variant: 'error',
      });
    } finally {
      setActionBusyId('');
    }
  };

  const quotationColumns = [
    {
      key: 'quotationNumber',
      header: 'Quotation',
      render: (row) => (
        <div className="space-y-0.5">
          <p className="font-semibold text-navy-950">
            {row.quotationNumber} · v{row.version}
          </p>
          <p className="text-xs text-ink-muted">{row.title}</p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => {
        const meta = getClientQuotationStatusMeta(row.status);
        return <Badge variant={meta.variant}>{meta.label}</Badge>;
      },
    },
    {
      key: 'validUntil',
      header: 'Valid Until',
      render: (row) => <span className="text-xs text-ink-muted">{formatDate(row.validUntil)}</span>,
    },
    {
      key: 'grandTotal',
      header: 'Total (Server)',
      render: (row) => (
        <div className="space-y-0.5">
          <p className="font-semibold text-navy-950">
            {formatCurrencyDisplay(row.grandTotal, row.currency)}
          </p>
          <p className="text-xs text-ink-muted">
            Tax: {formatCurrencyDisplay(row.taxTotal, row.currency)}
          </p>
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setSelectedRecord({ entityType: 'quotation', record: row })}
            aria-label={`Inspect quotation ${row.quotationNumber}`}
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            <span>View</span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={!row.capabilities?.canPrint || actionBusyId === `${row.id}-print`}
            onClick={() => handleDocumentAction('quotation', row, 'print')}
            aria-label={`Print quotation ${row.quotationNumber}`}
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Print</span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={!row.capabilities?.canDownload || actionBusyId === `${row.id}-download`}
            onClick={() => handleDocumentAction('quotation', row, 'download')}
            aria-label={`Download quotation ${row.quotationNumber}`}
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Download</span>
          </Button>
          {String(row.status || '').toUpperCase() === 'SENT' && (
            <>
              <Button
                type="button"
                size="sm"
                disabled={actionBusyId === `${row.id}-ACCEPTED`}
                onClick={() => handleQuotationDecision(row, 'ACCEPTED')}
              >
                Accept
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={actionBusyId === `${row.id}-REJECTED`}
                onClick={() => handleQuotationDecision(row, 'REJECTED')}
              >
                Reject
              </Button>
            </>
          )}
        </div>
      ),
    },
  ];

  const contractColumns = [
    {
      key: 'contractNumber',
      header: 'Contract',
      render: (row) => (
        <div className="space-y-0.5">
          <p className="font-semibold text-navy-950">{row.contractNumber}</p>
          <p className="text-xs text-ink-muted">{row.title}</p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => {
        const meta = getClientContractStatusMeta(row.status);
        const payMeta = getClientPaymentStatusMeta(row.paymentStatus);
        return (
          <div className="flex flex-wrap gap-1.5">
            <Badge variant={meta.variant}>{meta.label}</Badge>
            <Badge variant={payMeta.variant}>{payMeta.label}</Badge>
          </div>
        );
      },
    },
    {
      key: 'term',
      header: 'Effective Term',
      render: (row) => (
        <span className="text-xs text-ink-muted">
          {formatDate(row.startDate)} – {formatDate(row.endDate)}
        </span>
      ),
    },
    {
      key: 'contractValue',
      header: 'Value & Balance (Server)',
      render: (row) => (
        <div className="space-y-0.5">
          <p className="font-semibold text-navy-950">
            {formatCurrencyDisplay(row.contractValue, row.currency)}
          </p>
          <p className="text-xs text-ink-muted">
            Remaining: {formatCurrencyDisplay(row.remainingAmount, row.currency)}
          </p>
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!row.capabilities?.canPreview}
            onClick={() => setSelectedRecord({ entityType: 'contract', record: row })}
            aria-label={`Preview contract ${row.contractNumber}`}
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Preview</span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={!row.capabilities?.canDownload || actionBusyId === `${row.id}-download`}
            onClick={() => handleDocumentAction('contract', row, 'download')}
            aria-label={`Download contract ${row.contractNumber}`}
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Download</span>
          </Button>
        </div>
      ),
    },
  ];

  const invoiceColumns = [
    {
      key: 'invoiceNumber',
      header: 'Invoice',
      render: (row) => (
        <div className="space-y-0.5">
          <p className="font-semibold text-navy-950">{row.invoiceNumber}</p>
          <p className="text-xs text-ink-muted">{row.title}</p>
        </div>
      ),
    },
    {
      key: 'paymentStatus',
      header: 'Payment Status',
      render: (row) => {
        const payMeta = getClientPaymentStatusMeta(row.paymentStatus);
        return <Badge variant={payMeta.variant}>{payMeta.label}</Badge>;
      },
    },
    {
      key: 'dueDate',
      header: 'Due Date',
      render: (row) => <span className="text-xs text-ink-muted">{formatDate(row.dueDate)}</span>,
    },
    {
      key: 'grandTotal',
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
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setSelectedRecord({ entityType: 'invoice', record: row })}
            aria-label={`Inspect invoice ${row.invoiceNumber}`}
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Details</span>
          </Button>
          {row.capabilities?.canSubmitPayment ? (
            <>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => {
                  setPayingInvoice(row);
                  setPayModalOpen(true);
                }}
                aria-label={`Pay invoice ${row.invoiceNumber}`}
              >
                <Banknote className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Pay Now</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => openProofDialog(row)}
                aria-label={`Submit payment proof for ${row.invoiceNumber}`}
              >
                <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Submit Proof</span>
              </Button>
            </>
          ) : null}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={!row.capabilities?.canPrint || actionBusyId === `${row.id}-print`}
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
            disabled={!row.capabilities?.canDownload || actionBusyId === `${row.id}-download`}
            onClick={() => handleDocumentAction('invoice', row, 'download')}
            aria-label={`Download invoice ${row.invoiceNumber}`}
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Download</span>
          </Button>
        </div>
      ),
    },
  ];

  const invoiceSummary = invoicesQuery.data?.summary || null;
  const projectBalances = invoicesQuery.data?.projectBalances || [];
  const openPayableInvoices = React.useMemo(
    () => (invoicesQuery.data?.items || []).filter((inv) => inv.capabilities?.canSubmitPayment),
    [invoicesQuery.data?.items]
  );

  const openProofDialog = (invoice = null, targetProject = null) => {
    const matchedProject =
      targetProject ||
      (requestedProjectId
        ? projectBalances.find((p) => String(p.projectId) === String(requestedProjectId))
        : null) ||
      null;
    const target = invoice || (targetProject ? null : openPayableInvoices[0] || null);
    setActiveTab('invoices');
    setProofInvoice(target);
    const nextProjectId = target ? '' : matchedProject ? String(matchedProject.projectId) : '';
    setProofProjectId(nextProjectId);
    if (target && target.balanceDue !== null && target.balanceDue !== undefined) {
      setProofAmount(String(target.balanceDue));
    } else if (
      matchedProject &&
      matchedProject.remainingAmount !== null &&
      matchedProject.remainingAmount !== undefined &&
      Number(matchedProject.remainingAmount) > 0
    ) {
      setProofAmount(String(matchedProject.remainingAmount));
    } else {
      setProofAmount('');
    }
    setProofMethod(PAYMENT_METHOD_OPTIONS[0]);
    setProofReference('');
    setProofNotes('');
    setProofError('');
    setProofModalOpen(true);
  };

  const handleSubmitProof = async (e) => {
    e.preventDefault();
    setProofError('');
    const parsed = clientPaymentSubmissionSchema.safeParse({
      projectId: !proofInvoice && proofProjectId ? proofProjectId : undefined,
      amount: proofAmount,
      paymentMethodLabel: proofMethod,
      referenceNumber: proofReference,
      notes: proofNotes,
    });
    if (!parsed.success) {
      setProofError(parsed.error.issues[0]?.message || 'Check the payment proof fields.');
      return;
    }
    if (
      proofInvoice &&
      proofInvoice.balanceDue !== null &&
      proofInvoice.balanceDue !== undefined &&
      parsed.data.amount > Number(proofInvoice.balanceDue)
    ) {
      setProofError(
        `Amount cannot exceed remaining balance due (${formatCurrencyDisplay(
          proofInvoice.balanceDue,
          proofInvoice.currency
        )}).`
      );
      return;
    }
    await submitPaymentMutation.mutateAsync({
      invoiceId: proofInvoice?.id || null,
      payload: parsed.data,
    });
  };

  const handleHeaderAddPayment = () => {
    setActiveTab('invoices');
    setPayingInvoice(openPayableInvoices[0] || null);
    setPayModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-none border border-surface-border border-t-2 border-t-navy-950 bg-surface-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="success" icon={ShieldCheck}>
            Client-Visible Workspace
          </Badge>
          <Badge variant="info" icon={Receipt}>
            Commercial & Billing
          </Badge>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight text-navy-950">
              Quotations, Contracts & Invoices
            </h1>
            <p className="text-sm text-ink-muted">
              Review client-approved quotations, executed contracts, tax invoices, and server-returned
              payment statuses.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => openProofDialog(null)}
              disabled={invoicesQuery.isLoading}
            >
              <FileCheck2 className="h-4 w-4" aria-hidden="true" />
              <span>Submit Proof</span>
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={handleHeaderAddPayment}
              disabled={invoicesQuery.isLoading}
            >
              <Banknote className="h-4 w-4" aria-hidden="true" />
              <span>Pay Now</span>
            </Button>
          </div>
        </div>
        <Alert variant="info" title="Financial & Privacy Boundary">
          All subtotals, discounts, taxes, totals, balances, and payment statuses are calculated and
          returned by the backend. Payment card details are never collected or stored in this
          portal, and internal notes are excluded.
        </Alert>
        {stripeReturnState ? (
          <Alert
            variant={
              stripeReturnState.status === 'SETTLED' || stripeReturnState.status === 'RECONCILED'
                ? 'success'
                : stripeReturnState.status === 'FAILED' || stripeReturnState.status === 'ERROR'
                  ? 'error'
                  : 'warning'
            }
            title={
              stripeReturnState.status === 'SETTLED' || stripeReturnState.status === 'RECONCILED'
                ? `Stripe Payment Confirmed (${stripeReturnState.receiptNumber})`
                : stripeReturnState.status === 'FAILED'
                  ? 'Stripe Payment Failed'
                  : stripeReturnState.status === 'ERROR'
                    ? 'Unable to Confirm Payment Status'
                    : stripeReturnState.redirectOutcome === 'cancelled'
                      ? 'Stripe Checkout Cancelled'
                      : 'Awaiting Stripe Webhook Confirmation'
            }
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <span>
                {stripeReturnState.status === 'SETTLED' || stripeReturnState.status === 'RECONCILED'
                  ? 'Your payment has been confirmed by the backend via verified Stripe webhook.'
                  : stripeReturnState.status === 'FAILED'
                    ? stripeReturnState.failureReason ||
                      'Stripe reported a payment failure. No invoice balance was settled.'
                    : stripeReturnState.status === 'ERROR'
                      ? stripeReturnState.error
                      : stripeReturnState.redirectOutcome === 'cancelled'
                        ? 'Stripe Checkout was cancelled before completion. No payment was captured.'
                        : 'Returned from Stripe Checkout. Payment fulfillment waits for verified Stripe webhook confirmation.'}
              </span>
              {stripeReturnState.paymentId &&
              stripeReturnState.status !== 'SETTLED' &&
              stripeReturnState.status !== 'RECONCILED' ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={checkingStripeStatus}
                  onClick={() =>
                    checkReturnedStripePayment(
                      stripeReturnState.paymentId,
                      stripeReturnState.redirectOutcome
                    )
                  }
                >
                  {checkingStripeStatus ? 'Checking...' : 'Refresh Status'}
                </Button>
              ) : null}
            </div>
          </Alert>
        ) : null}
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList aria-label="Commercial and billing sections">
          <TabsTrigger value="quotations" className="gap-1.5">
            <FileCheck2 className="h-4 w-4" aria-hidden="true" />
            <span>Quotations</span>
          </TabsTrigger>
          <TabsTrigger value="contracts" className="gap-1.5">
            <FileSignature className="h-4 w-4" aria-hidden="true" />
            <span>Contracts</span>
          </TabsTrigger>
          <TabsTrigger value="invoices" className="gap-1.5">
            <Receipt className="h-4 w-4" aria-hidden="true" />
            <span>Invoices & Payment Status</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="quotations" className="space-y-4">
          <Card>
            <CardHeader className="gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <CardTitle className="text-base">Client-Visible Quotations</CardTitle>
                <CardDescription>
                  Server-calculated commercial proposals shared with your organization.
                </CardDescription>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="relative">
                  <Label htmlFor="qt-search" className="sr-only">
                    Search quotations
                  </Label>
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                    aria-hidden="true"
                  />
                  <Input
                    id="qt-search"
                    value={qtSearch}
                    onChange={(e) => {
                      setQtSearch(e.target.value);
                      setQtPage(1);
                    }}
                    placeholder="Search quotations..."
                    className="pl-9 sm:w-56"
                  />
                </div>
                <div>
                  <Label htmlFor="qt-status" className="sr-only">
                    Filter quotation status
                  </Label>
                  <select
                    id="qt-status"
                    value={qtStatus}
                    onChange={(e) => {
                      setQtStatus(e.target.value);
                      setQtPage(1);
                    }}
                    className={selectClassName}
                  >
                    <option value="ALL">All Statuses</option>
                    <option value="SENT">Sent for Review</option>
                    <option value="APPROVED">Approved</option>
                    <option value="ACCEPTED">Accepted</option>
                    <option value="REJECTED">Declined</option>
                    <option value="EXPIRED">Expired</option>
                  </select>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {quotationsQuery.error ? (
                <CommercialQueryError
                  error={quotationsQuery.error}
                  pendingTitle="Client Quotations API Contract Pending"
                  onRetry={() => quotationsQuery.refetch()}
                />
              ) : (
                <>
                  <DataTable
                    columns={quotationColumns}
                    data={quotationsQuery.data?.items || []}
                    caption="Client-visible quotations"
                    isLoading={quotationsQuery.isLoading}
                    emptyTitle="No quotations available"
                    emptyDescription="No client-visible quotations match your current filter."
                  />
                  {quotationsQuery.data?.pagination ? (
                    <Pagination
                      page={quotationsQuery.data.pagination.page}
                      totalPages={quotationsQuery.data.pagination.totalPages}
                      onPageChange={setQtPage}
                    />
                  ) : null}
                </>
              )}
            </CardContent>
          </Card>

          {invoicesQuery.data?.payments?.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Submitted Payments &amp; Receipts</CardTitle>
                <CardDescription>
                  Track invoice and direct advance payments submitted for finance verification.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="divide-y divide-surface-border rounded-none border border-surface-border">
                  {invoicesQuery.data.payments.map((pay) => (
                    <ClientPaymentRecordRow key={pay.id} pay={pay} />
                  ))}
                </div>
              </CardContent>
            </Card>
          ) : null}
        </TabsContent>

        <TabsContent value="contracts" className="space-y-4">
          <Card>
            <CardHeader className="gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <CardTitle className="text-base">Executed Contracts & Agreements</CardTitle>
                <CardDescription>
                  Client-visible contract metadata, effective dates, and authorized downloads.
                </CardDescription>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="relative">
                  <Label htmlFor="con-search" className="sr-only">
                    Search contracts
                  </Label>
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                    aria-hidden="true"
                  />
                  <Input
                    id="con-search"
                    value={conSearch}
                    onChange={(e) => {
                      setConSearch(e.target.value);
                      setConPage(1);
                    }}
                    placeholder="Search contracts..."
                    className="pl-9 sm:w-56"
                  />
                </div>
                <div>
                  <Label htmlFor="con-status" className="sr-only">
                    Filter contract status
                  </Label>
                  <select
                    id="con-status"
                    value={conStatus}
                    onChange={(e) => {
                      setConStatus(e.target.value);
                      setConPage(1);
                    }}
                    className={selectClassName}
                  >
                    <option value="ALL">All Statuses</option>
                    <option value="ACTIVE">Active</option>
                    <option value="EXPIRING_SOON">Expiring Soon</option>
                    <option value="COMPLETED">Completed</option>
                    <option value="EXPIRED">Expired</option>
                  </select>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {contractsQuery.error ? (
                <CommercialQueryError
                  error={contractsQuery.error}
                  pendingTitle="Client Contracts API Contract Pending"
                  onRetry={() => contractsQuery.refetch()}
                />
              ) : (
                <>
                  <DataTable
                    columns={contractColumns}
                    data={contractsQuery.data?.items || []}
                    caption="Client-visible contracts"
                    isLoading={contractsQuery.isLoading}
                    emptyTitle="No contracts available"
                    emptyDescription="No client-visible contracts match your current filter."
                  />
                  {contractsQuery.data?.pagination ? (
                    <Pagination
                      page={contractsQuery.data.pagination.page}
                      totalPages={contractsQuery.data.pagination.totalPages}
                      onPageChange={setConPage}
                    />
                  ) : null}
                </>
              )}
            </CardContent>
          </Card>

          {invoicesQuery.data?.payments?.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Submitted Payments &amp; Receipts</CardTitle>
                <CardDescription>
                  Track invoice and direct advance payments submitted for finance verification.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="divide-y divide-surface-border rounded-none border border-surface-border">
                  {invoicesQuery.data.payments.map((pay) => (
                    <ClientPaymentRecordRow key={pay.id} pay={pay} />
                  ))}
                </div>
              </CardContent>
            </Card>
          ) : null}
        </TabsContent>

        <TabsContent value="invoices" className="space-y-4">
          {invoiceSummary ? (
            <section
              aria-label="Server-returned billing summary"
              className="grid gap-4 sm:grid-cols-3"
            >
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Total Invoiced (Server)</CardDescription>
                  <CardTitle className="text-xl">
                    {formatCurrencyDisplay(invoiceSummary.totalInvoiced, invoiceSummary.currency)}
                  </CardTitle>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Total Paid (Server)</CardDescription>
                  <CardTitle className="text-xl">
                    {formatCurrencyDisplay(invoiceSummary.totalPaid, invoiceSummary.currency)}
                  </CardTitle>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Outstanding Balance (Server)</CardDescription>
                  <CardTitle className="text-xl">
                    {formatCurrencyDisplay(
                      invoiceSummary.outstandingBalance,
                      invoiceSummary.currency
                    )}
                  </CardTitle>
                </CardHeader>
              </Card>
            </section>
          ) : null}

          {projectBalances.length > 0 ? (
            <Card className="border-amber-500/30 bg-surface-white">
              <CardHeader>
                <CardTitle className="text-base">
                  Project Advance Paid &amp; Remaining Payments Due
                </CardTitle>
                <CardDescription>
                  Review your approved project budgets, advance payments recorded, and pay any
                  remaining project balance due.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {projectBalances.map((proj) => {
                  const hasRemaining = Number(proj.remainingAmount) > 0;
                  const isHighlighted =
                    requestedProjectId && String(proj.projectId) === String(requestedProjectId);
                  return (
                    <div
                      key={proj.projectId}
                      className={`flex flex-col justify-between gap-4 rounded-none border p-4 lg:flex-row lg:items-center ${
                        isHighlighted
                          ? 'border-brand-blue bg-brand-blue/5'
                          : 'border-surface-border bg-surface-canvas/40'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold text-navy-950">{proj.projectName}</p>
                          {proj.projectCode ? (
                            <Badge variant="neutral">{proj.projectCode}</Badge>
                          ) : null}
                          <Badge variant={hasRemaining ? 'warning' : 'success'}>
                            {hasRemaining ? 'Remaining Balance Due' : 'Paid in Full'}
                          </Badge>
                          {Number(proj.pendingVerificationAmount) > 0 ? (
                            <Badge variant="info">
                              Pending Verification:{' '}
                              {formatCurrencyDisplay(
                                proj.pendingVerificationAmount,
                                proj.currency
                              )}
                            </Badge>
                          ) : null}
                        </div>

                        <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                          <div>
                            <p className="text-ink-muted">Total Budget</p>
                            <p className="font-semibold text-navy-950">
                              {proj.budgetAmount != null
                                ? formatCurrencyDisplay(proj.budgetAmount, proj.currency)
                                : '—'}
                            </p>
                          </div>
                          <div>
                            <p className="text-ink-muted">Advance Paid</p>
                            <p className="font-semibold text-emerald-700">
                              {formatCurrencyDisplay(proj.advancePaidAmount ?? 0, proj.currency)}
                            </p>
                          </div>
                          <div>
                            <p className="text-ink-muted">Total Paid</p>
                            <p className="font-semibold text-emerald-700">
                              {formatCurrencyDisplay(proj.paidAmount ?? 0, proj.currency)}
                            </p>
                          </div>
                          <div>
                            <p className="text-ink-muted">Remaining Payment Due</p>
                            <p
                              className={`font-bold ${
                                hasRemaining ? 'text-amber-700' : 'text-navy-950'
                              }`}
                            >
                              {proj.remainingAmount != null
                                ? formatCurrencyDisplay(proj.remainingAmount, proj.currency)
                                : '—'}
                            </p>
                          </div>
                        </div>
                      </div>

                      {hasRemaining ? (
                        <div className="flex shrink-0 flex-wrap items-center gap-2">
                          <Button
                            type="button"
                            variant="primary"
                            size="sm"
                            onClick={() => openProofDialog(null, proj)}
                          >
                            <Banknote className="h-4 w-4" aria-hidden="true" />
                            <span>
                              Pay Remaining (
                              {formatCurrencyDisplay(proj.remainingAmount, proj.currency)})
                            </span>
                          </Button>
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          ) : null}

          {invoicesQuery.data?.paymentDetails &&
          (invoicesQuery.data.paymentDetails.bankName ||
            invoicesQuery.data.paymentDetails.accountNumber ||
            invoicesQuery.data.paymentDetails.upiId ||
            invoicesQuery.data.paymentDetails.instructions) ? (
            <Card className="border-brand-blue/25 bg-surface-white">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Banknote className="h-4 w-4 text-brand-blue" aria-hidden="true" />
                  <span>How to Pay Invoices — Company Bank &amp; UPI Details</span>
                </CardTitle>
                <CardDescription>
                  Transfer your invoice balance using the coordinates below, then click{' '}
                  <strong>Pay / Submit Proof</strong> on an open invoice to record your UTR or
                  transaction reference.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
                {invoicesQuery.data.paymentDetails.beneficiaryName ? (
                  <div>
                    <span className="text-xs text-ink-muted">Beneficiary: </span>
                    <span className="font-semibold text-navy-950">
                      {invoicesQuery.data.paymentDetails.beneficiaryName}
                    </span>
                  </div>
                ) : null}
                {invoicesQuery.data.paymentDetails.bankName ? (
                  <div>
                    <span className="text-xs text-ink-muted">Bank: </span>
                    <span className="font-semibold text-navy-950">
                      {invoicesQuery.data.paymentDetails.bankName}
                    </span>
                  </div>
                ) : null}
                {invoicesQuery.data.paymentDetails.accountNumber ? (
                  <div>
                    <span className="text-xs text-ink-muted">Account No.: </span>
                    <span className="font-semibold text-navy-950">
                      {invoicesQuery.data.paymentDetails.accountNumber}
                    </span>
                  </div>
                ) : null}
                {invoicesQuery.data.paymentDetails.ifscCode ? (
                  <div>
                    <span className="text-xs text-ink-muted">IFSC / SWIFT: </span>
                    <span className="font-semibold text-navy-950">
                      {invoicesQuery.data.paymentDetails.ifscCode}
                    </span>
                  </div>
                ) : null}
                {invoicesQuery.data.paymentDetails.upiId ? (
                  <div>
                    <span className="text-xs text-ink-muted">UPI ID: </span>
                    <span className="font-semibold text-navy-950">
                      {invoicesQuery.data.paymentDetails.upiId}
                    </span>
                  </div>
                ) : null}
                {invoicesQuery.data.paymentDetails.instructions ? (
                  <p className="text-xs text-ink-muted sm:col-span-2 lg:col-span-3">
                    {invoicesQuery.data.paymentDetails.instructions}
                  </p>
                ) : null}
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardHeader className="gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <CardTitle className="text-base">Invoices & Payment Status</CardTitle>
                <CardDescription>
                  View tax invoices, payment receipts, and server-returned balances.
                </CardDescription>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="relative">
                  <Label htmlFor="inv-search" className="sr-only">
                    Search invoices
                  </Label>
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                    aria-hidden="true"
                  />
                  <Input
                    id="inv-search"
                    value={invSearch}
                    onChange={(e) => {
                      setInvSearch(e.target.value);
                      setInvPage(1);
                    }}
                    placeholder="Search invoices..."
                    className="pl-9 sm:w-56"
                  />
                </div>
                <div>
                  <Label htmlFor="inv-status" className="sr-only">
                    Filter invoice payment status
                  </Label>
                  <select
                    id="inv-status"
                    value={invStatus}
                    onChange={(e) => {
                      setInvStatus(e.target.value);
                      setInvPage(1);
                    }}
                    className={selectClassName}
                  >
                    <option value="ALL">All Payment Statuses</option>
                    <option value="PAID">Paid</option>
                    <option value="PARTIALLY_PAID">Partially Paid</option>
                    <option value="UNPAID">Unpaid</option>
                    <option value="OVERDUE">Overdue</option>
                  </select>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {invoicesQuery.error ? (
                <CommercialQueryError
                  error={invoicesQuery.error}
                  pendingTitle="Client Invoices API Contract Pending"
                  onRetry={() => invoicesQuery.refetch()}
                />
              ) : (
                <>
                  <DataTable
                    columns={invoiceColumns}
                    data={invoicesQuery.data?.items || []}
                    caption="Client-visible invoices"
                    isLoading={invoicesQuery.isLoading}
                    emptyTitle="No invoices available"
                    emptyDescription="No invoices match your current filter."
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

          {invoicesQuery.data?.payments?.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Submitted Payments &amp; Receipts</CardTitle>
                <CardDescription>
                  Track invoice and direct advance payments submitted for finance verification.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="divide-y divide-surface-border rounded-none border border-surface-border">
                  {invoicesQuery.data.payments.map((pay) => (
                    <ClientPaymentRecordRow key={pay.id} pay={pay} />
                  ))}
                </div>
              </CardContent>
            </Card>
          ) : null}
        </TabsContent>
      </Tabs>

      <Dialog
        open={Boolean(selectedRecord)}
        onOpenChange={(open) => {
          if (!open) setSelectedRecord(null);
        }}
      >
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
          {selectedRecord ? (
            <>
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="neutral">
                    {selectedRecord.record.quotationNumber ||
                      selectedRecord.record.contractNumber ||
                      selectedRecord.record.invoiceNumber}
                  </Badge>
                  <Badge variant="success">Client-Visible</Badge>
                </div>
                <DialogTitle>{selectedRecord.record.title}</DialogTitle>
                <DialogDescription>
                  {selectedRecord.record.projectName ||
                    selectedRecord.record.organizationName ||
                    'Commercial record'}
                  {' · '}Source: {selectedRecord.record.totalsSource}
                </DialogDescription>
              </DialogHeader>

              {selectedRecord.entityType === 'quotation' ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <MoneyMetricTile
                      label="Subtotal"
                      amount={selectedRecord.record.subtotal}
                      currency={selectedRecord.record.currency}
                    />
                    <MoneyMetricTile
                      label="Discounts"
                      amount={selectedRecord.record.discountTotal}
                      currency={selectedRecord.record.currency}
                    />
                    <MoneyMetricTile
                      label="Taxes"
                      amount={selectedRecord.record.taxTotal}
                      currency={selectedRecord.record.currency}
                    />
                    <MoneyMetricTile
                      label="Grand Total"
                      amount={selectedRecord.record.grandTotal}
                      currency={selectedRecord.record.currency}
                      emphasis
                    />
                  </div>
                  {selectedRecord.record.items?.length > 0 ? (
                    <div className="space-y-2">
                      <h3 className="text-sm font-semibold text-navy-950">Line Items</h3>
                      <div className="divide-y divide-surface-border rounded-none border border-surface-border">
                        {selectedRecord.record.items.map((item) => (
                          <div
                            key={item.id}
                            className="flex flex-col justify-between gap-1 px-3.5 py-2.5 text-sm sm:flex-row sm:items-center"
                          >
                            <div>
                              <p className="font-medium text-navy-950">{item.itemName}</p>
                              {item.description ? (
                                <p className="text-xs text-ink-muted">{item.description}</p>
                              ) : null}
                            </div>
                            <p className="font-semibold text-navy-950">
                              {formatCurrencyDisplay(
                                item.lineTotal,
                                selectedRecord.record.currency
                              )}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null}
                  {selectedRecord.record.terms ? (
                    <div className="rounded-none border border-surface-border bg-surface-canvas/50 p-3 text-xs text-ink-muted">
                      <p className="font-semibold text-navy-950">Commercial Terms</p>
                      <p className="mt-1">{selectedRecord.record.terms}</p>
                    </div>
                  ) : null}
                </div>
              ) : null}

              {selectedRecord.entityType === 'contract' ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <MoneyMetricTile
                      label="Contract Value"
                      amount={selectedRecord.record.contractValue}
                      currency={selectedRecord.record.currency}
                    />
                    <MoneyMetricTile
                      label="Billed Amount"
                      amount={selectedRecord.record.billedAmount}
                      currency={selectedRecord.record.currency}
                    />
                    <MoneyMetricTile
                      label="Remaining"
                      amount={selectedRecord.record.remainingAmount}
                      currency={selectedRecord.record.currency}
                      emphasis
                    />
                  </div>
                  <div className="space-y-2 rounded-none border border-surface-border bg-surface-canvas/50 p-3.5 text-sm">
                    <p>
                      <span className="font-medium text-navy-950">Effective Term:</span>{' '}
                      {formatDate(selectedRecord.record.startDate)} –{' '}
                      {formatDate(selectedRecord.record.endDate)}
                    </p>
                    <p>
                      <span className="font-medium text-navy-950">Renewal Policy:</span>{' '}
                      {selectedRecord.record.renewalPolicy}
                    </p>
                    {selectedRecord.record.clientVisibleSummary ? (
                      <p className="text-ink-muted">{selectedRecord.record.clientVisibleSummary}</p>
                    ) : null}
                    {selectedRecord.record.document?.fileName ? (
                      <p className="text-xs text-ink-muted">
                        Document: {selectedRecord.record.document.fileName} (
                        {selectedRecord.record.document.fileSizeLabel || 'PDF'})
                      </p>
                    ) : null}
                  </div>
                </div>
              ) : null}

              {selectedRecord.entityType === 'invoice' ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    <MoneyMetricTile
                      label="Subtotal"
                      amount={selectedRecord.record.subtotal}
                      currency={selectedRecord.record.currency}
                    />
                    <MoneyMetricTile
                      label="Discounts"
                      amount={selectedRecord.record.discountTotal}
                      currency={selectedRecord.record.currency}
                    />
                    <MoneyMetricTile
                      label="Taxes"
                      amount={selectedRecord.record.taxTotal}
                      currency={selectedRecord.record.currency}
                    />
                    <MoneyMetricTile
                      label="Invoice Total"
                      amount={selectedRecord.record.grandTotal}
                      currency={selectedRecord.record.currency}
                    />
                    <MoneyMetricTile
                      label="Paid Amount"
                      amount={selectedRecord.record.paidAmount}
                      currency={selectedRecord.record.currency}
                    />
                    <MoneyMetricTile
                      label="Balance Due"
                      amount={selectedRecord.record.balanceDue}
                      currency={selectedRecord.record.currency}
                      emphasis
                    />
                  </div>

                  {selectedRecord.record.paymentRecords?.length > 0 ? (
                    <div className="space-y-2">
                      <h3 className="text-sm font-semibold text-navy-950">
                        Payment & Receipt Records
                      </h3>
                      <div className="divide-y divide-surface-border rounded-none border border-surface-border">
                        {selectedRecord.record.paymentRecords.map((pay) => (
                          <ClientPaymentRecordRow key={pay.id} pay={pay} />
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : null}

              <DialogFooter>
                {selectedRecord.entityType === 'invoice' &&
                selectedRecord.record.capabilities?.canSubmitPayment ? (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => openProofDialog(selectedRecord.record)}
                    >
                      <FileCheck2 className="h-4 w-4" aria-hidden="true" />
                      <span>Submit Proof</span>
                    </Button>
                    <Button
                      type="button"
                      variant="primary"
                      onClick={() => {
                        setPayingInvoice(selectedRecord.record);
                        setPayModalOpen(true);
                      }}
                    >
                      <Banknote className="h-4 w-4" aria-hidden="true" />
                      <span>Pay Now</span>
                    </Button>
                  </>
                ) : null}
                <Button
                  type="button"
                  variant="outline"
                  disabled={!selectedRecord.record.capabilities?.canPrint}
                  onClick={() =>
                    handleDocumentAction(selectedRecord.entityType, selectedRecord.record, 'print')
                  }
                >
                  <Printer className="h-4 w-4" aria-hidden="true" />
                  <span>Print</span>
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  disabled={!selectedRecord.record.capabilities?.canDownload}
                  onClick={() =>
                    handleDocumentAction(
                      selectedRecord.entityType,
                      selectedRecord.record,
                      'download'
                    )
                  }
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>Download</span>
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      <PaymentButton
        open={payModalOpen}
        invoice={payingInvoice}
        invoices={openPayableInvoices}
        onSelectInvoice={setPayingInvoice}
        onOpenChange={(open) => {
          setPayModalOpen(open);
          if (!open) setPayingInvoice(null);
        }}
        onPaymentConfirmed={() => setSelectedRecord(null)}
      />

      <Dialog
        open={proofModalOpen}
        onOpenChange={(open) => {
          if (!submitPaymentMutation.isPending) {
            setProofModalOpen(open);
            if (!open) {
              setProofInvoice(null);
              setProofError('');
            }
          }
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileCheck2 className="h-4 w-4 text-brand-blue" aria-hidden="true" />
              <span>
                {proofInvoice
                  ? `Submit Payment Proof — ${proofInvoice.invoiceNumber}`
                  : 'Submit Bank / UPI Payment Reference'}
              </span>
            </DialogTitle>
            <DialogDescription>
              Record your UTR, IMPS/NEFT, or UPI transaction reference for Admin finance verification.
              Balances update once verified by the Admin team.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmitProof} className="space-y-4" noValidate>
            {proofError ? (
              <Alert variant="error" title="Unable to submit payment proof">
                {proofError}
              </Alert>
            ) : null}

            <FormField id="proof-invoice-select" label="Target Invoice">
              <select
                id="proof-invoice-select"
                value={proofInvoice?.id || ''}
                onChange={(e) => {
                  const found = openPayableInvoices.find((inv) => inv.id === e.target.value) || null;
                  setProofInvoice(found);
                  if (found && found.balanceDue !== null && found.balanceDue !== undefined) {
                    setProofProjectId('');
                    setProofAmount(String(found.balanceDue));
                  }
                }}
                disabled={submitPaymentMutation.isPending}
                className="flex h-10 w-full rounded-md border border-surface-border bg-surface-white px-3 py-2 text-sm text-ink-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="">Direct / Advance / Project Payment (No specific invoice)</option>
                {openPayableInvoices.map((inv) => (
                  <option key={inv.id} value={inv.id}>
                    {inv.invoiceNumber} — Balance{' '}
                    {formatCurrencyDisplay(inv.balanceDue, inv.currency)}
                  </option>
                ))}
              </select>
            </FormField>

            {!proofInvoice && projectBalances.length > 0 ? (
              <FormField id="proof-project-select" label="Project (Advance / Remaining Payment)">
                <select
                  id="proof-project-select"
                  value={proofProjectId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setProofProjectId(nextId);
                    const matched = projectBalances.find(
                      (p) => String(p.projectId) === String(nextId)
                    );
                    if (matched && Number(matched.remainingAmount) > 0) {
                      setProofAmount(String(matched.remainingAmount));
                    }
                  }}
                  disabled={submitPaymentMutation.isPending}
                  className="flex h-10 w-full rounded-md border border-surface-border bg-surface-white px-3 py-2 text-sm text-ink-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <option value="">General Organization Advance (Not linked to project)</option>
                  {projectBalances.map((proj) => (
                    <option key={proj.projectId} value={proj.projectId}>
                      {proj.projectName}
                      {proj.remainingAmount != null && Number(proj.remainingAmount) > 0
                        ? ` — Remaining ${formatCurrencyDisplay(proj.remainingAmount, proj.currency)}`
                        : ' (Paid in Full)'}
                    </option>
                  ))}
                </select>
              </FormField>
            ) : null}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField id="proof-amount" label="Paid Amount" required>
                <Input
                  id="proof-amount"
                  type="number"
                  min="1"
                  step="0.01"
                  value={proofAmount}
                  onChange={(e) => setProofAmount(e.target.value)}
                  disabled={submitPaymentMutation.isPending}
                  placeholder="e.g. 5000"
                />
              </FormField>

              <FormField id="proof-method" label="Payment Method" required>
                <select
                  id="proof-method"
                  value={proofMethod}
                  onChange={(e) => setProofMethod(e.target.value)}
                  disabled={submitPaymentMutation.isPending}
                  className="flex h-10 w-full rounded-md border border-surface-border bg-surface-white px-3 py-2 text-sm text-ink-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {PAYMENT_METHOD_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </FormField>
            </div>

            <FormField id="proof-reference" label="Transaction Reference / UTR" required>
              <Input
                id="proof-reference"
                value={proofReference}
                onChange={(e) => setProofReference(e.target.value)}
                disabled={submitPaymentMutation.isPending}
                placeholder="e.g. UTR-412988001122"
              />
            </FormField>

            <FormField id="proof-notes" label="Notes (Optional)">
              <Textarea
                id="proof-notes"
                rows={2}
                value={proofNotes}
                onChange={(e) => setProofNotes(e.target.value)}
                disabled={submitPaymentMutation.isPending}
                placeholder="Optional bank/remitter note"
              />
            </FormField>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setProofModalOpen(false)}
                disabled={submitPaymentMutation.isPending}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary" disabled={submitPaymentMutation.isPending}>
                {submitPaymentMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <FileCheck2 className="h-4 w-4" aria-hidden="true" />
                )}
                <span>Submit for Verification</span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
