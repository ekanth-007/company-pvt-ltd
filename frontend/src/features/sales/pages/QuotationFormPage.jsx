import * as React from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { useFieldArray, useForm } from 'react-hook-form';
import { ArrowLeft, Eye, Loader2, Plus, Save, Trash2 } from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { ErrorState } from '@/components/feedback/ErrorState';
import { useToast } from '@/components/feedback/ToastProvider';
import { FormField } from '@/components/forms/FormField';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Skeleton';
import { Textarea } from '@/components/ui/Textarea';
import {
  formatQuotationMoney,
  getPaymentStatusMeta,
  getQuotationStatusMeta,
  QUOTATION_CURRENCIES,
  QUOTATION_DISCOUNT_CODE_OPTIONS,
  QUOTATION_TAX_CODE_OPTIONS,
} from '@/features/sales/constants/salesVocabulary';
import {
  useCreateQuotationMutation,
  useQuotationDetail,
  useUpdateQuotationMutation,
} from '@/features/sales/hooks/useSalesQueries';
import {
  createEmptyLineItem,
  quotationFormDefaultValues,
  quotationFormSchema,
} from '@/features/sales/schemas/quotationSchemas';
import {
  API_CONTRACT_PENDING_CODE,
  getSalesServiceConfig,
} from '@/features/sales/services/salesService';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

const selectClassName =
  'flex h-10 w-full rounded-md border border-surface-border bg-surface-white px-3 py-2 text-sm text-ink-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-surface-canvas disabled:opacity-60 aria-[invalid=true]:border-red-500';

function mapQuotationToFormValues(quotation) {
  if (!quotation) return quotationFormDefaultValues;
  return {
    title: quotation.title || '',
    clientName: quotation.clientName === '—' ? '' : quotation.clientName || '',
    clientId: quotation.clientId || '',
    contactName: quotation.contactName || '',
    contactEmail: quotation.contactEmail || '',
    opportunityId: quotation.opportunityId || '',
    currency: quotation.currency || 'INR',
    issueDate: quotation.issueDate ? String(quotation.issueDate).slice(0, 10) : '',
    validUntil: quotation.validUntil ? String(quotation.validUntil).slice(0, 10) : '',
    terms: quotation.terms || '',
    internalNotes: quotation.internalNotes || '',
    items:
      Array.isArray(quotation.items) && quotation.items.length > 0
        ? quotation.items.map((item) => ({
            id: item.id || undefined,
            itemName: item.itemName || '',
            description: item.description || '',
            quantity: item.quantity ?? 1,
            unitPriceInput:
              item.unitPriceInput !== null && item.unitPriceInput !== undefined
                ? item.unitPriceInput
                : (item.unitPrice ?? ''),
            rateRef: item.rateRef || '',
            taxCode: item.taxCode || 'GST_18',
            discountCode: item.discountCode || 'NONE',
          }))
        : [createEmptyLineItem()],
  };
}

export function QuotationFormPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const isEditMode = Boolean(id);
  const { toast } = useToast();
  const serviceConfig = getSalesServiceConfig();

  const detailQuery = useQuotationDetail(id, {
    enabled: isEditMode,
  });

  const [savedResponse, setSavedResponse] = React.useState(null);

  const activeQuotation = savedResponse?.item || detailQuery.data?.item || null;
  const canEdit = isEditMode
    ? Boolean(detailQuery.data?.capabilities?.canEdit)
    : serviceConfig.isConfigured;

  useDocumentTitle(
    isEditMode
      ? activeQuotation?.quotationNumber
        ? `Edit ${activeQuotation.quotationNumber}`
        : 'Edit Quotation'
      : 'New Quotation'
  );

  const initialFormValues = React.useMemo(() => {
    if (isEditMode) return quotationFormDefaultValues;
    const opportunityId = searchParams.get('opportunityId') || '';
    const clientId = searchParams.get('organizationId') || '';
    const clientName = searchParams.get('clientName') || '';
    const title = searchParams.get('title') || '';
    const contactName = searchParams.get('contactName') || '';
    const contactEmail = searchParams.get('contactEmail') || '';
    return {
      ...quotationFormDefaultValues,
      opportunityId,
      clientId,
      clientName,
      title: title ? `${title} — Proposal` : '',
      contactName,
      contactEmail,
    };
  }, [isEditMode, searchParams]);

  const {
    control,
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(quotationFormSchema),
    defaultValues: initialFormValues,
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'items',
  });

  React.useEffect(() => {
    if (isEditMode && detailQuery.data?.item) {
      reset(mapQuotationToFormValues(detailQuery.data.item));
    }
  }, [isEditMode, detailQuery.data?.item, reset]);

  const applyServerFieldErrors = (err) => {
    if (err?.fieldErrors && typeof err.fieldErrors === 'object') {
      Object.entries(err.fieldErrors).forEach(([field, message]) => {
        if (field && message) {
          setError(field, { type: 'server', message: String(message) });
        }
      });
    }
  };

  const createMutation = useCreateQuotationMutation({
    onSuccess: (result) => {
      setSavedResponse(result);
      if (result?.item) {
        reset(mapQuotationToFormValues(result.item));
      }
      toast({
        title: 'Quotation created',
        description: `Server returned totals for ${result?.item?.quotationNumber || 'new quotation'}.`,
        variant: 'success',
      });
    },
    onError: applyServerFieldErrors,
  });

  const updateMutation = useUpdateQuotationMutation({
    onSuccess: (result) => {
      setSavedResponse(result);
      if (result?.item) {
        reset(mapQuotationToFormValues(result.item));
      }
      toast({
        title: 'Quotation updated',
        description: 'Server recalculated and returned updated totals.',
        variant: 'success',
      });
    },
    onError: applyServerFieldErrors,
  });

  const activeMutation = isEditMode ? updateMutation : createMutation;

  const onSubmit = (values) => {
    if (!serviceConfig.isConfigured) return;
    if (isEditMode && !canEdit) return;

    const effectiveEditId = isEditMode ? id : savedResponse?.item?.id;
    const baselineClientName = activeQuotation?.clientName || searchParams.get('clientName') || '';
    const keepLinkedClientId =
      values.clientId &&
      (!baselineClientName ||
        String(values.clientName || '')
          .trim()
          .toLowerCase() === String(baselineClientName).trim().toLowerCase());

    const payload = {
      title: values.title,
      clientName: values.clientName,
      clientId: keepLinkedClientId ? values.clientId : undefined,
      contactName: values.contactName || undefined,
      contactEmail: values.contactEmail || undefined,
      opportunityId: values.opportunityId ? Number(values.opportunityId) : undefined,
      currency: values.currency,
      issueDate: values.issueDate || undefined,
      validUntil: values.validUntil || undefined,
      terms: values.terms || undefined,
      internalNotes: values.internalNotes || undefined,
      items: values.items.map((item) => ({
        id: item.id || undefined,
        itemName: item.itemName,
        description: item.description || undefined,
        quantity: item.quantity,
        unitPriceInput: item.unitPriceInput,
        rateRef: item.rateRef || undefined,
        taxCode: item.taxCode || undefined,
        discountCode: item.discountCode || undefined,
      })),
    };

    if (effectiveEditId) {
      updateMutation.mutate({ id: effectiveEditId, payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  if (isEditMode && detailQuery.isLoading) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading quotation editor">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (isEditMode && detailQuery.error) {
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
              ? 'Quotation editor API contract pending'
              : 'Unable to load quotation for editing'
          }
          description={detailQuery.error.message}
          onRetry={() => detailQuery.refetch()}
        />
      </div>
    );
  }

  const displayCurrency = activeQuotation?.currency || 'INR';
  const statusMeta = activeQuotation ? getQuotationStatusMeta(activeQuotation.status) : null;
  const paymentMeta = activeQuotation ? getPaymentStatusMeta(activeQuotation.paymentStatus) : null;
  const isFormDisabled =
    !serviceConfig.isConfigured || (isEditMode && !canEdit) || activeMutation.isPending;

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1.5">
          <Link
            to={
              activeQuotation?.id ? `/admin/sales/quotations/${activeQuotation.id}` : '/admin/sales'
            }
            className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-blue hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {activeQuotation?.id ? 'Back to Quotation Detail' : 'Back to Sales & Quotations'}
            </span>
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="type-page-title">
              {isEditMode
                ? `Edit Quotation ${activeQuotation?.quotationNumber || ''}`
                : 'Create Quotation'}
            </h1>
            {statusMeta ? <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge> : null}
          </div>
          <p className="text-sm text-ink-muted">
            Submit line-item inputs to the backend pricing engine. Authoritative subtotal,
            discounts, taxes, and grand total are returned by the server.
          </p>
        </div>

        {activeQuotation?.id ? (
          <Button asChild variant="outline" size="sm">
            <Link to={`/admin/sales/quotations/${activeQuotation.id}`}>
              <Eye className="h-4 w-4" aria-hidden="true" />
              <span>View Quotation Detail</span>
            </Link>
          </Button>
        ) : null}
      </header>

      {!serviceConfig.isConfigured ? (
        <Alert variant="error" title="Quotations API contract pending">
          Creating or editing quotations is unavailable because{' '}
          <code>VITE_SALES_QUOTATIONS_ENDPOINT</code> is not configured (
          <code>{API_CONTRACT_PENDING_CODE}</code>).
        </Alert>
      ) : null}

      {isEditMode && detailQuery.data && !canEdit ? (
        <Alert variant="info" title="Quotation is read-only">
          Backend capability <code>capabilities.canEdit</code> is disabled for this quotation
          status.
        </Alert>
      ) : null}

      {activeMutation.error ? (
        <Alert variant="error" title="Could not save quotation">
          {activeMutation.error.message}
        </Alert>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 lg:col-span-2" noValidate>
          <Card>
            <CardHeader>
              <CardTitle>Quotation Metadata</CardTitle>
              <CardDescription>
                Client, stakeholder, currency, and validity dates sent to the backend.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <FormField
                id="qt-title"
                label="Quotation title"
                required
                error={errors.title?.message}
                className="sm:col-span-2"
              >
                <Input
                  placeholder="e.g., Enterprise Portal Modernization Proposal"
                  disabled={isFormDisabled}
                  {...register('title')}
                />
              </FormField>

              <FormField
                id="qt-client-name"
                label="Client / organization"
                required
                error={errors.clientName?.message}
              >
                <Input
                  placeholder="e.g., Sahyadri Precision Systems"
                  disabled={isFormDisabled}
                  {...register('clientName')}
                />
              </FormField>

              <FormField
                id="qt-currency"
                label="Currency"
                required
                error={errors.currency?.message}
              >
                <select
                  className={selectClassName}
                  disabled={isFormDisabled}
                  {...register('currency')}
                >
                  {QUOTATION_CURRENCIES.map((code) => (
                    <option key={code} value={code}>
                      {code}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField
                id="qt-contact-name"
                label="Primary contact name"
                error={errors.contactName?.message}
              >
                <Input
                  placeholder="e.g., Rohan Deshmukh"
                  disabled={isFormDisabled}
                  {...register('contactName')}
                />
              </FormField>

              <FormField
                id="qt-contact-email"
                label="Primary contact email"
                error={errors.contactEmail?.message}
              >
                <Input
                  type="email"
                  placeholder="contact@client.example"
                  disabled={isFormDisabled}
                  {...register('contactEmail')}
                />
              </FormField>

              <FormField id="qt-issue-date" label="Issue date" error={errors.issueDate?.message}>
                <Input type="date" disabled={isFormDisabled} {...register('issueDate')} />
              </FormField>

              <FormField id="qt-valid-until" label="Valid until" error={errors.validUntil?.message}>
                <Input type="date" disabled={isFormDisabled} {...register('validUntil')} />
              </FormField>

              <FormField
                id="qt-opportunity-id"
                label="Linked opportunity ID"
                hint="Optional CRM opportunity reference."
                error={errors.opportunityId?.message}
                className="sm:col-span-2"
              >
                <Input
                  placeholder="Optional numeric CRM Opportunity ID (e.g., 101)"
                  disabled={isFormDisabled}
                  {...register('opportunityId')}
                />
              </FormField>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle>Line-Item Inputs</CardTitle>
                <CardDescription>
                  Inputs submitted to backend for authoritative pricing, tax, and discount
                  calculation.
                </CardDescription>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isFormDisabled}
                onClick={() => append(createEmptyLineItem())}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Add Line Item</span>
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              {errors.items?.message ? (
                <Alert variant="error" title="Line items required">
                  {errors.items.message}
                </Alert>
              ) : null}

              {fields.map((field, index) => {
                const itemErrors = errors.items?.[index] || {};
                return (
                  <div
                    key={field.id}
                    className="space-y-4 rounded-none border border-surface-border bg-surface-canvas/40 p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-navy-950">
                        Line Item #{index + 1}
                      </h3>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={isFormDisabled || fields.length <= 1}
                        aria-label={`Remove line item ${index + 1}`}
                        onClick={() => remove(index)}
                      >
                        <Trash2 className="h-4 w-4 text-red-600" aria-hidden="true" />
                        <span>Remove</span>
                      </Button>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <FormField
                        id={`item-${index}-name`}
                        label="Item name"
                        required
                        error={itemErrors.itemName?.message}
                      >
                        <Input
                          placeholder="e.g., Cloud Architecture Sprint"
                          disabled={isFormDisabled}
                          {...register(`items.${index}.itemName`)}
                        />
                      </FormField>

                      <FormField
                        id={`item-${index}-quantity`}
                        label="Quantity"
                        required
                        error={itemErrors.quantity?.message}
                      >
                        <Input
                          type="number"
                          min="1"
                          step="1"
                          disabled={isFormDisabled}
                          {...register(`items.${index}.quantity`)}
                        />
                      </FormField>

                      <FormField
                        id={`item-${index}-unit-price`}
                        label="Unit price input"
                        hint="Input sent to backend for calculation."
                        error={itemErrors.unitPriceInput?.message}
                      >
                        <Input
                          type="number"
                          min="0"
                          step="any"
                          placeholder="0.00"
                          disabled={isFormDisabled}
                          {...register(`items.${index}.unitPriceInput`)}
                        />
                      </FormField>

                      <FormField
                        id={`item-${index}-rate-ref`}
                        label="Rate reference code"
                        hint="Optional backend catalog rate code (e.g., RATE_DEV_SPRINT)."
                        error={itemErrors.rateRef?.message}
                      >
                        <Input
                          placeholder="e.g., RATE_DEV_SPRINT"
                          disabled={isFormDisabled}
                          {...register(`items.${index}.rateRef`)}
                        />
                      </FormField>

                      <FormField
                        id={`item-${index}-tax-code`}
                        label="Tax code"
                        error={itemErrors.taxCode?.message}
                      >
                        <select
                          className={selectClassName}
                          disabled={isFormDisabled}
                          {...register(`items.${index}.taxCode`)}
                        >
                          {QUOTATION_TAX_CODE_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </FormField>

                      <FormField
                        id={`item-${index}-discount-code`}
                        label="Discount code"
                        error={itemErrors.discountCode?.message}
                      >
                        <select
                          className={selectClassName}
                          disabled={isFormDisabled}
                          {...register(`items.${index}.discountCode`)}
                        >
                          {QUOTATION_DISCOUNT_CODE_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </FormField>

                      <FormField
                        id={`item-${index}-description`}
                        label="Item description"
                        error={itemErrors.description?.message}
                        className="sm:col-span-2"
                      >
                        <Textarea
                          rows={2}
                          placeholder="Scope deliverables or milestone inclusions..."
                          disabled={isFormDisabled}
                          {...register(`items.${index}.description`)}
                        />
                      </FormField>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Terms &amp; Internal Notes</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                id="qt-terms"
                label="Client-visible terms & conditions"
                error={errors.terms?.message}
              >
                <Textarea rows={3} disabled={isFormDisabled} {...register('terms')} />
              </FormField>

              <FormField
                id="qt-internal-notes"
                label="Internal commercial notes"
                hint="Internal only — never shown in the client printable preview."
                error={errors.internalNotes?.message}
              >
                <Textarea rows={2} disabled={isFormDisabled} {...register('internalNotes')} />
              </FormField>
            </CardContent>
          </Card>

          <div className="flex flex-wrap items-center justify-end gap-3">
            <Button asChild variant="outline">
              <Link to="/admin/sales">Cancel</Link>
            </Button>
            <Button type="submit" disabled={isFormDisabled}>
              {activeMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Saving &amp; Calculating...</span>
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {isEditMode
                      ? 'Save & Recalculate via Server'
                      : 'Create Quotation & Calculate via Server'}
                  </span>
                </>
              )}
            </Button>
          </div>
        </form>

        <aside className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Server-Returned Totals</CardTitle>
              <CardDescription>
                Authoritative financial figures returned by the backend after save or recalculation.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {activeQuotation ? (
                <>
                  <dl className="space-y-2 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-ink-muted">Subtotal</dt>
                      <dd className="font-medium text-ink-primary tabular-nums">
                        {formatQuotationMoney(activeQuotation.subtotal, displayCurrency)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-ink-muted">Discounts</dt>
                      <dd className="font-medium text-ink-primary tabular-nums">
                        {formatQuotationMoney(activeQuotation.discountTotal, displayCurrency)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-ink-muted">Taxes</dt>
                      <dd className="font-medium text-ink-primary tabular-nums">
                        {formatQuotationMoney(activeQuotation.taxTotal, displayCurrency)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2 border-t border-surface-border pt-2">
                      <dt className="font-semibold text-navy-950">
                        Grand Total ({displayCurrency})
                      </dt>
                      <dd className="text-lg font-bold text-navy-950 tabular-nums">
                        {formatQuotationMoney(activeQuotation.grandTotal, displayCurrency)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <dt className="text-ink-muted">Balance</dt>
                      <dd className="font-semibold text-ink-primary tabular-nums">
                        {formatQuotationMoney(activeQuotation.balance, displayCurrency, '—')}
                      </dd>
                    </div>
                  </dl>

                  {paymentMeta ? (
                    <div className="flex items-center justify-between border-t border-surface-border pt-3 text-xs">
                      <span className="text-ink-muted">Payment Status</span>
                      <Badge variant={paymentMeta.variant}>{paymentMeta.label}</Badge>
                    </div>
                  ) : null}

                  <p className="text-[11px] text-ink-muted">
                    Source: {activeQuotation.totalsSource || 'Backend authoritative'}
                  </p>
                </>
              ) : (
                <Alert variant="info" title="Awaiting server calculation">
                  Submit the quotation inputs to receive server-calculated subtotal, discounts,
                  taxes, and grand total.
                </Alert>
              )}
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
