import * as React from 'react';
import { Link, useParams } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Eye,
  History,
  Loader2,
  Mail,
  Pencil,
  Send,
  SendHorizontal,
  ShieldAlert,
} from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { useToast } from '@/components/feedback/ToastProvider';
import { FormField } from '@/components/forms/FormField';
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
import { Skeleton } from '@/components/ui/Skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs';
import { Textarea } from '@/components/ui/Textarea';
import { QuotationPrintablePreview } from '@/features/sales/components/QuotationPrintablePreview';
import {
  formatQuotationDate,
  formatQuotationDateTime,
  formatQuotationMoney,
  getPaymentStatusMeta,
  getQuotationStatusMeta,
} from '@/features/sales/constants/salesVocabulary';
import {
  useApproveQuotationMutation,
  useQuotationDetail,
  useQuotationVersionHistory,
  useRejectQuotationMutation,
  useSendQuotationMutation,
  useSubmitQuotationForApprovalMutation,
} from '@/features/sales/hooks/useSalesQueries';
import {
  quotationApprovalSchema,
  quotationSendSchema,
} from '@/features/sales/schemas/quotationSchemas';
import { API_CONTRACT_PENDING_CODE } from '@/features/sales/services/salesService';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function QuotationDetailPage() {
  const { id } = useParams();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = React.useState('overview');
  const [previewModalOpen, setPreviewModalOpen] = React.useState(false);
  const [approveDialogOpen, setApproveDialogOpen] = React.useState(false);
  const [rejectDialogOpen, setRejectDialogOpen] = React.useState(false);
  const [sendDialogOpen, setSendDialogOpen] = React.useState(false);

  const detailQuery = useQuotationDetail(id);
  const quotation = detailQuery.data?.item || null;
  const capabilities = detailQuery.data?.capabilities || {
    canCreate: false,
    canEdit: false,
    canSubmitForApproval: false,
    canApprove: false,
    canSend: false,
    hasVersionHistory: false,
  };

  const versionHistoryQuery = useQuotationVersionHistory(id, {
    enabled: Boolean(id) && Boolean(capabilities.hasVersionHistory),
  });

  useDocumentTitle(
    quotation?.quotationNumber ? `${quotation.quotationNumber} — Quotation` : 'Quotation Detail'
  );

  const approvalForm = useForm({
    resolver: zodResolver(quotationApprovalSchema),
    defaultValues: { comment: '' },
  });

  const rejectForm = useForm({
    resolver: zodResolver(quotationApprovalSchema),
    defaultValues: { comment: '' },
  });

  const sendForm = useForm({
    resolver: zodResolver(quotationSendSchema),
    defaultValues: {
      recipientEmail: '',
      message: '',
    },
  });

  React.useEffect(() => {
    if (quotation?.contactEmail) {
      sendForm.reset({
        recipientEmail: quotation.contactEmail,
        message: '',
      });
    }
  }, [quotation?.contactEmail, sendForm]);

  const submitApprovalMutation = useSubmitQuotationForApprovalMutation({
    onSuccess: () => {
      toast({
        title: 'Submitted for approval',
        description: 'Quotation status updated by server.',
        variant: 'success',
      });
    },
  });

  const approveMutation = useApproveQuotationMutation({
    onSuccess: () => {
      toast({
        title: 'Quotation approved',
        description: 'The quotation is now approved for client delivery.',
        variant: 'success',
      });
      approvalForm.reset({ comment: '' });
      setApproveDialogOpen(false);
    },
    onError: (err) => {
      if (err?.fieldErrors?.comment) {
        approvalForm.setError('comment', {
          type: 'server',
          message: String(err.fieldErrors.comment),
        });
      }
    },
  });

  const rejectMutation = useRejectQuotationMutation({
    onSuccess: () => {
      toast({
        title: 'Quotation rejected',
        description: 'Quotation status updated to Rejected by server.',
        variant: 'warning',
      });
      rejectForm.reset({ comment: '' });
      setRejectDialogOpen(false);
    },
    onError: (err) => {
      if (err?.fieldErrors?.comment) {
        rejectForm.setError('comment', {
          type: 'server',
          message: String(err.fieldErrors.comment),
        });
      }
    },
  });

  const sendMutation = useSendQuotationMutation({
    onSuccess: () => {
      toast({
        title: 'Quotation sent',
        description: 'Quotation release recorded by server.',
        variant: 'success',
      });
      sendForm.reset({
        recipientEmail: quotation?.contactEmail || '',
        message: '',
      });
      setSendDialogOpen(false);
    },
    onError: (err) => {
      if (err?.fieldErrors?.recipientEmail) {
        sendForm.setError('recipientEmail', {
          type: 'server',
          message: String(err.fieldErrors.recipientEmail),
        });
      }
      if (err?.fieldErrors?.message) {
        sendForm.setError('message', {
          type: 'server',
          message: String(err.fieldErrors.message),
        });
      }
    },
  });

  const handleSubmitForApproval = () => {
    if (!capabilities.canSubmitForApproval || !quotation?.id) return;
    submitApprovalMutation.mutate({ id: quotation.id });
  };

  const handleApproveSubmit = (values) => {
    if (!capabilities.canApprove || !quotation?.id) return;
    approveMutation.mutate({
      id: quotation.id,
      comment: values.comment,
    });
  };

  const handleRejectSubmit = (values) => {
    if (!quotation?.id) return;
    rejectMutation.mutate({
      id: quotation.id,
      comment: values.comment,
    });
  };

  const handleSendSubmit = (values) => {
    if (!capabilities.canSend || !quotation?.id) return;
    sendMutation.mutate({
      id: quotation.id,
      recipientEmail: values.recipientEmail,
      message: values.message,
    });
  };

  if (detailQuery.isLoading) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading quotation details">
        <Skeleton className="h-8 w-72" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  if (detailQuery.error) {
    const isPending = detailQuery.error.code === API_CONTRACT_PENDING_CODE;
    return (
      <div className="space-y-4">
        <Link
          to="/admin/sales"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-blue hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Sales &amp; Quotations</span>
        </Link>
        <ErrorState
          title={
            isPending
              ? 'Quotation detail API contract pending'
              : detailQuery.error.status === 404
                ? 'Quotation not found'
                : 'Unable to load quotation'
          }
          description={detailQuery.error.message}
          onRetry={() => detailQuery.refetch()}
        />
      </div>
    );
  }

  if (!quotation) {
    return (
      <div className="space-y-4">
        <Link
          to="/admin/sales"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-blue hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Sales &amp; Quotations</span>
        </Link>
        <EmptyState
          title="Quotation not found"
          description="This quotation record is unavailable or may have been removed."
          action={
            <Button asChild variant="outline" size="sm">
              <Link to="/admin/sales">Return to Quotations</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const statusMeta = getQuotationStatusMeta(quotation.status);
  const paymentMeta = getPaymentStatusMeta(quotation.paymentStatus);
  const currency = quotation.currency || 'INR';
  const versions = versionHistoryQuery.data?.items || quotation.versionHistory || [];

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between print:hidden">
        <div className="space-y-2">
          <Link
            to="/admin/sales"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-blue hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Sales &amp; Quotations</span>
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="type-page-title">{quotation.title}</h1>
            <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
            <Badge variant={paymentMeta.variant}>{paymentMeta.label}</Badge>
          </div>
          <p className="text-sm text-ink-muted">
            <span className="font-semibold text-ink-primary">{quotation.quotationNumber}</span>
            {' · '}Version {quotation.version || 1}
            {' · '}Client: <span className="text-ink-primary">{quotation.clientName}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setPreviewModalOpen(true)}
          >
            <Eye className="h-4 w-4" aria-hidden="true" />
            <span>Print Preview Modal</span>
          </Button>

          {capabilities.canEdit ? (
            <Button asChild variant="outline" size="sm">
              <Link to={`/admin/sales/quotations/${quotation.id}/edit`}>
                <Pencil className="h-4 w-4" aria-hidden="true" />
                <span>Edit Quotation</span>
              </Link>
            </Button>
          ) : (
            <Button type="button" variant="outline" size="sm" disabled>
              <Pencil className="h-4 w-4" aria-hidden="true" />
              <span>Edit Quotation</span>
            </Button>
          )}
        </div>
      </header>

      <section
        aria-label="Server-returned financial summary"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 print:hidden"
      >
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-semibold font-mono text-ink-muted">
              Subtotal
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-bold text-navy-950 tabular-nums">
              {formatQuotationMoney(quotation.subtotal, currency)}
            </p>
            <p className="mt-1 text-xs text-ink-muted">Server-returned ({currency})</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-semibold font-mono text-ink-muted">
              Discounts
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-bold text-navy-950 tabular-nums">
              {formatQuotationMoney(quotation.discountTotal, currency)}
            </p>
            <p className="mt-1 text-xs text-ink-muted">Server-returned ({currency})</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-semibold font-mono text-ink-muted">
              Taxes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-bold text-navy-950 tabular-nums">
              {formatQuotationMoney(quotation.taxTotal, currency)}
            </p>
            <p className="mt-1 text-xs text-ink-muted">Server-returned ({currency})</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-semibold font-mono text-ink-muted">
              Grand Total
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-bold text-navy-950 tabular-nums">
              {formatQuotationMoney(quotation.grandTotal, currency)}
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              Balance: {formatQuotationMoney(quotation.balance, currency, '—')}
            </p>
          </CardContent>
        </Card>
      </section>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="print:hidden">
          <TabsTrigger value="overview">Overview &amp; Line Items</TabsTrigger>
          <TabsTrigger value="history">Version &amp; Status History</TabsTrigger>
          <TabsTrigger value="preview">Printable Preview</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
              <Card>
                <CardHeader>
                  <CardTitle>Quotation Metadata &amp; Client</CardTitle>
                  <CardDescription>
                    Commercial reference dates and client stakeholder details.
                  </CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold font-mono text-ink-muted">
                      Client / Organization
                    </p>
                    <p className="text-sm font-semibold text-navy-950">{quotation.clientName}</p>
                    {quotation.contactName ? (
                      <p className="text-sm text-ink-primary">{quotation.contactName}</p>
                    ) : null}
                    {quotation.contactEmail ? (
                      <p className="flex items-center gap-1.5 text-xs text-ink-muted">
                        <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{quotation.contactEmail}</span>
                      </p>
                    ) : null}
                  </div>

                  <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                    <dt className="text-ink-muted">Issue Date</dt>
                    <dd className="font-medium text-ink-primary">
                      {formatQuotationDate(quotation.issueDate)}
                    </dd>
                    <dt className="text-ink-muted">Valid Until</dt>
                    <dd className="font-medium text-ink-primary">
                      {formatQuotationDate(quotation.validUntil)}
                    </dd>
                    <dt className="text-ink-muted">Owner</dt>
                    <dd className="font-medium text-ink-primary">{quotation.ownerName}</dd>
                    <dt className="text-ink-muted">Payment Status</dt>
                    <dd>
                      <Badge variant={paymentMeta.variant}>{paymentMeta.label}</Badge>
                    </dd>
                  </dl>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Line Items (Server-Calculated)</CardTitle>
                  <CardDescription>
                    Submitted input quantities and rates alongside backend-returned discounts,
                    taxes, and line totals.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[600px] border-collapse text-left text-sm">
                      <thead className="border-b border-surface-border bg-surface-canvas text-xs font-semibold font-mono text-ink-muted">
                        <tr>
                          <th scope="col" className="px-3 py-2.5">
                            Item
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
                                  <p className="mt-0.5 text-xs text-ink-muted">
                                    {item.description}
                                  </p>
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
                                {formatQuotationMoney(
                                  item.unitPrice ?? item.unitPriceInput,
                                  currency,
                                  '—'
                                )}
                              </td>
                              <td className="px-3 py-3 text-right align-top tabular-nums">
                                <div>{formatQuotationMoney(item.lineDiscount, currency, '—')}</div>
                                {item.discountCode ? (
                                  <div className="text-[11px] text-ink-muted">
                                    {item.discountCode}
                                  </div>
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
                            <td colSpan={6} className="px-3 py-6 text-center text-ink-muted">
                              No line items returned for this quotation.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>

              <div className="grid gap-4 md:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Client-Visible Terms</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="whitespace-pre-line text-sm leading-relaxed text-ink-primary">
                      {quotation.terms || 'No terms specified.'}
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <CardTitle className="text-base">Internal Notes</CardTitle>
                      <Badge variant="internal">Internal Only</Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="whitespace-pre-line text-sm leading-relaxed text-ink-primary">
                      {quotation.internalNotes || 'No internal commercial notes recorded.'}
                    </p>
                  </CardContent>
                </Card>
              </div>
            </div>

            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Workflow Actions</CardTitle>
                  <CardDescription>
                    Actions are strictly gated by backend-returned capabilities.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {submitApprovalMutation.error ? (
                    <Alert variant="error" title="Could not submit for approval">
                      {submitApprovalMutation.error.message}
                    </Alert>
                  ) : null}

                  <Button
                    type="button"
                    variant="outline"
                    className="w-full justify-start"
                    disabled={
                      !capabilities.canSubmitForApproval || submitApprovalMutation.isPending
                    }
                    onClick={handleSubmitForApproval}
                  >
                    {submitApprovalMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <SendHorizontal className="h-4 w-4" aria-hidden="true" />
                    )}
                    <span>Submit for Approval</span>
                  </Button>

                  <Button
                    type="button"
                    className="w-full justify-start"
                    disabled={!capabilities.canApprove}
                    onClick={() => setApproveDialogOpen(true)}
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    <span>Approve Quotation</span>
                  </Button>

                  <Button
                    type="button"
                    variant="secondary"
                    className="w-full justify-start"
                    disabled={!capabilities.canSend}
                    onClick={() => setSendDialogOpen(true)}
                  >
                    <Send className="h-4 w-4" aria-hidden="true" />
                    <span>Send / Share Quotation</span>
                  </Button>

                  {['PENDING_APPROVAL', 'SENT'].includes(String(quotation.status || '').toUpperCase()) &&
                  (capabilities.canApprove || capabilities.canSend || capabilities.canReject) ? (
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full justify-start text-red-700 hover:text-red-800"
                      onClick={() => setRejectDialogOpen(true)}
                    >
                      <span>Reject Quotation</span>
                    </Button>
                  ) : null}

                  {!capabilities.canSubmitForApproval &&
                  !capabilities.canApprove &&
                  !capabilities.canSend ? (
                    <Alert variant="info" title="Actions locked by server capabilities">
                      No workflow transitions are currently permitted for status{' '}
                      <strong>{statusMeta.label}</strong>.
                    </Alert>
                  ) : null}
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="history">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <History className="h-5 w-5 text-brand-blue" aria-hidden="true" />
                <CardTitle>Version &amp; Status History</CardTitle>
              </div>
              <CardDescription>
                Audit trail of revisions, approvals, and client releases.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {!capabilities.hasVersionHistory ? (
                <Alert variant="info" title="Version history unavailable">
                  <div className="flex items-start gap-2">
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      Backend capability <code>capabilities.hasVersionHistory</code> is disabled for
                      this quotation.
                    </span>
                  </div>
                </Alert>
              ) : versionHistoryQuery.isLoading ? (
                <div className="space-y-3" aria-busy="true">
                  <Skeleton className="h-14 w-full" />
                  <Skeleton className="h-14 w-full" />
                </div>
              ) : versionHistoryQuery.error ? (
                <ErrorState
                  title="Unable to load version history"
                  description={versionHistoryQuery.error.message}
                  onRetry={() => versionHistoryQuery.refetch()}
                />
              ) : versions.length === 0 ? (
                <EmptyState
                  title="No version history yet"
                  description="Revisions and status transitions will appear here once recorded."
                />
              ) : (
                <ol className="space-y-3">
                  {versions.map((entry, idx) => {
                    const entryStatus = getQuotationStatusMeta(entry.status);
                    return (
                      <li
                        key={`${entry.version}-${entry.timestamp || idx}`}
                        className="flex flex-col gap-2 rounded-md border border-surface-border bg-surface-canvas/40 p-4 sm:flex-row sm:items-start sm:justify-between"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-semibold text-navy-950">
                              v{entry.version}
                            </span>
                            <Badge variant={entryStatus.variant}>{entryStatus.label}</Badge>
                            <span className="text-xs font-medium text-ink-muted">
                              {entry.action} · by {entry.actor}
                            </span>
                          </div>
                          {entry.note ? (
                            <p className="text-sm text-ink-primary">{entry.note}</p>
                          ) : null}
                        </div>

                        <div className="flex shrink-0 flex-col items-start gap-1 text-xs text-ink-muted sm:items-end">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3 w-3" aria-hidden="true" />
                            <span>{formatQuotationDateTime(entry.timestamp)}</span>
                          </span>
                          {entry.grandTotal !== null && entry.grandTotal !== undefined ? (
                            <span className="font-semibold text-navy-950 tabular-nums">
                              {formatQuotationMoney(entry.grandTotal, entry.currency || currency)}
                            </span>
                          ) : null}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="preview">
          <QuotationPrintablePreview quotation={quotation} />
        </TabsContent>
      </Tabs>

      <Dialog open={previewModalOpen} onOpenChange={setPreviewModalOpen}>
        <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto print:static print:max-h-none print:max-w-none print:translate-x-0 print:translate-y-0 print:border-0 print:p-0 print:shadow-none">
          <DialogHeader className="print:hidden">
            <DialogTitle>Printable Quotation Preview</DialogTitle>
            <DialogDescription>
              Review server-returned figures and print or save as PDF.
            </DialogDescription>
          </DialogHeader>
          <QuotationPrintablePreview quotation={quotation} />
        </DialogContent>
      </Dialog>

      <Dialog open={approveDialogOpen} onOpenChange={setApproveDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Approve Quotation</DialogTitle>
            <DialogDescription>
              Confirm commercial approval for {quotation.quotationNumber}. Backend permissions
              govern this action.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={approvalForm.handleSubmit(handleApproveSubmit)}
            className="space-y-4"
            noValidate
          >
            {approveMutation.error ? (
              <Alert variant="error" title="Approval failed">
                {approveMutation.error.message}
              </Alert>
            ) : null}

            <FormField
              id="approve-comment"
              label="Approval note"
              hint="Optional note recorded in version history."
              error={approvalForm.formState.errors.comment?.message}
            >
              <Textarea
                rows={3}
                placeholder="e.g., Commercial terms and margin verified"
                {...approvalForm.register('comment')}
              />
            </FormField>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setApproveDialogOpen(false)}
                disabled={approveMutation.isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={approveMutation.isPending}>
                {approveMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Approving...</span>
                  </>
                ) : (
                  <span>Confirm Approval</span>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Quotation</DialogTitle>
            <DialogDescription>
              Mark {quotation.quotationNumber} as Rejected and record the reason in version history.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={rejectForm.handleSubmit(handleRejectSubmit)}
            className="space-y-4"
            noValidate
          >
            {rejectMutation.error ? (
              <Alert variant="error" title="Rejection failed">
                {rejectMutation.error.message}
              </Alert>
            ) : null}

            <FormField
              id="reject-comment"
              label="Rejection reason"
              hint="Recorded in quotation version history."
              error={rejectForm.formState.errors.comment?.message}
            >
              <Textarea
                rows={3}
                placeholder="e.g., Margin below threshold or client requested scope revision"
                {...rejectForm.register('comment')}
              />
            </FormField>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setRejectDialogOpen(false)}
                disabled={rejectMutation.isPending}
              >
                Cancel
              </Button>
              <Button type="submit" variant="danger" disabled={rejectMutation.isPending}>
                {rejectMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Rejecting...</span>
                  </>
                ) : (
                  <span>Confirm Rejection</span>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={sendDialogOpen} onOpenChange={setSendDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Send / Share Quotation</DialogTitle>
            <DialogDescription>
              Deliver {quotation.quotationNumber} to the designated client contact via backend
              dispatch.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={sendForm.handleSubmit(handleSendSubmit)} className="space-y-4" noValidate>
            {sendMutation.error ? (
              <Alert variant="error" title="Send failed">
                {sendMutation.error.message}
              </Alert>
            ) : null}

            <FormField
              id="send-recipient-email"
              label="Recipient email"
              required
              error={sendForm.formState.errors.recipientEmail?.message}
            >
              <Input
                type="email"
                placeholder="client@example.com"
                {...sendForm.register('recipientEmail')}
              />
            </FormField>

            <FormField
              id="send-cover-message"
              label="Cover message"
              hint="Optional note included with quotation delivery."
              error={sendForm.formState.errors.message?.message}
            >
              <Textarea
                rows={3}
                placeholder="Please find attached our commercial quotation for review."
                {...sendForm.register('message')}
              />
            </FormField>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setSendDialogOpen(false)}
                disabled={sendMutation.isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={sendMutation.isPending}>
                {sendMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Sending...</span>
                  </>
                ) : (
                  <span>Send Quotation</span>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
