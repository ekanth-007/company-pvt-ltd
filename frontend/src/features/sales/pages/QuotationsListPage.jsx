import * as React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpDown, Eye, Pencil, Plus, Search } from 'lucide-react';
import { ErrorState } from '@/components/feedback/ErrorState';
import { SuperAdminDeleteButton } from '@/components/feedback/SuperAdminDeleteButton';
import { DataTable } from '@/components/tables/DataTable';
import { Pagination } from '@/components/tables/Pagination';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import {
  formatQuotationDate,
  formatQuotationMoney,
  getPaymentStatusMeta,
  getQuotationStatusMeta,
  QUOTATION_STATUS_META,
  QUOTATION_STATUSES,
  SALES_ENUM_CONFIRMATION_NOTE,
} from '@/features/sales/constants/salesVocabulary';
import { useDeleteQuotationMutation, useQuotationsList } from '@/features/sales/hooks/useSalesQueries';
import {
  API_CONTRACT_PENDING_CODE,
  DEFAULT_SALES_PAGE_SIZE,
} from '@/features/sales/services/salesService';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

const selectClassName =
  'flex h-10 w-full rounded-md border border-surface-border bg-surface-white px-3 py-2 text-sm text-ink-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-surface-canvas disabled:opacity-60';

export function QuotationsListPage() {
  useDocumentTitle('Sales & Quotations');

  const [search, setSearch] = React.useState('');
  const [status, setStatus] = React.useState('ALL');
  const [sortBy, setSortBy] = React.useState('updatedAt');
  const [sortDir, setSortDir] = React.useState('desc');
  const [page, setPage] = React.useState(1);

  const queryParams = React.useMemo(
    () => ({
      search: search.trim(),
      status,
      sortBy,
      sortDir,
      page,
      pageSize: DEFAULT_SALES_PAGE_SIZE,
    }),
    [search, status, sortBy, sortDir, page]
  );

  const quotationsQuery = useQuotationsList(queryParams);
  const deleteQuotationMutation = useDeleteQuotationMutation();
  const data = quotationsQuery.data;
  const items = data?.items || [];
  const pagination = data?.pagination || { page: 1, totalPages: 1, totalItems: 0 };
  const capabilities = data?.capabilities || { canCreate: false, canEdit: false };
  const hasFilters = Boolean(search.trim()) || status !== 'ALL';

  const clearFilters = () => {
    setSearch('');
    setStatus('ALL');
    setPage(1);
  };

  const columns = [
    {
      key: 'quotationNumber',
      header: 'Quotation',
      render: (row) => (
        <div className="space-y-0.5">
          <Link
            to={`/admin/sales/quotations/${row.id}`}
            className="font-semibold text-navy-950 hover:text-brand-blue hover:underline"
          >
            {row.quotationNumber}
          </Link>
          <p className="text-xs text-ink-primary">{row.title}</p>
        </div>
      ),
    },
    {
      key: 'clientName',
      header: 'Client',
      render: (row) => (
        <div className="space-y-0.5">
          <span className="font-medium text-ink-primary">{row.clientName}</span>
          {row.contactName ? <p className="text-xs text-ink-muted">{row.contactName}</p> : null}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => {
        const meta = getQuotationStatusMeta(row.status);
        return <Badge variant={meta.variant}>{meta.label}</Badge>;
      },
    },
    {
      key: 'grandTotal',
      header: 'Server Total',
      render: (row) => {
        const paymentMeta = getPaymentStatusMeta(row.paymentStatus);
        return (
          <div className="space-y-1">
            <p className="font-semibold text-navy-950 tabular-nums">
              {formatQuotationMoney(row.grandTotal, row.currency)}
            </p>
            <Badge variant={paymentMeta.variant}>{paymentMeta.label}</Badge>
          </div>
        );
      },
    },
    {
      key: 'validUntil',
      header: 'Valid Until',
      render: (row) => (
        <span className="text-xs text-ink-muted">{formatQuotationDate(row.validUntil)}</span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link to={`/admin/sales/quotations/${row.id}`}>
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>View</span>
            </Link>
          </Button>
          {capabilities.canEdit && (row.status === 'DRAFT' || row.status === 'PENDING_APPROVAL') ? (
            <Button variant="ghost" size="sm" asChild>
              <Link to={`/admin/sales/quotations/${row.id}/edit`}>
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Edit</span>
              </Link>
            </Button>
          ) : null}
          <SuperAdminDeleteButton
            entityLabel="quotation"
            itemName={row.quotationNumber || row.title}
            onConfirm={() => deleteQuotationMutation.mutateAsync(row.id)}
          />
        </div>
      ),
    },
  ];

  const canCreateQuotation = Boolean(data && capabilities.canCreate);

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="internal">Phase 5 Sales</Badge>
          </div>
          <h1 className="type-page-title">Sales &amp; Quotations</h1>
          <p className="text-sm text-ink-muted">
            Create commercial quotations, review server-calculated totals, track version history,
            and manage approval or client release workflows.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canCreateQuotation ? (
            <Button asChild size="sm">
              <Link to="/admin/sales/quotations/new">
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>New Quotation</span>
              </Link>
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              disabled
              title="Quotation creation requires an active backend contract or capability"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>New Quotation</span>
            </Button>
          )}
        </div>
      </header>

      <div className="grid gap-3 rounded-none border border-surface-border bg-surface-white p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="sales-search">Search quotations</Label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-ink-muted"
              aria-hidden="true"
            />
            <Input
              id="sales-search"
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Quotation #, title, client, contact..."
              className="pl-9"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="sales-status-filter">Status</Label>
          <select
            id="sales-status-filter"
            aria-label="Filter by status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className={selectClassName}
          >
            <option value="ALL">All statuses</option>
            {QUOTATION_STATUSES.map((item) => (
              <option key={item} value={item}>
                {QUOTATION_STATUS_META[item].label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="sales-sort-select">Sort by</Label>
          <div className="flex gap-2">
            <select
              id="sales-sort-select"
              aria-label="Sort quotations by"
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setPage(1);
              }}
              className={selectClassName}
            >
              <option value="updatedAt">Last Updated</option>
              <option value="grandTotal">Server Grand Total</option>
              <option value="title">Title</option>
            </select>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label={`Toggle sort direction (${sortDir === 'asc' ? 'ascending' : 'descending'})`}
              onClick={() => {
                setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
                setPage(1);
              }}
            >
              <ArrowUpDown className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </div>

      {quotationsQuery.error ? (
        <ErrorState
          title={
            quotationsQuery.error.code === API_CONTRACT_PENDING_CODE
              ? 'Quotations API contract pending'
              : 'Unable to load quotations'
          }
          description={quotationsQuery.error.message}
          onRetry={() => quotationsQuery.refetch()}
        />
      ) : (
        <>
          <DataTable
            columns={columns}
            data={items}
            caption="Sales Quotations List"
            isLoading={quotationsQuery.isLoading}
            emptyTitle={hasFilters ? 'No quotations match your filters' : 'No quotations yet'}
            emptyDescription={
              hasFilters
                ? 'Adjust your search or status filter to view available quotations.'
                : 'Create a quotation once the backend contract is active.'
            }
          />

          {!quotationsQuery.isLoading && items.length === 0 && hasFilters ? (
            <div className="flex justify-center">
              <Button type="button" variant="outline" size="sm" onClick={clearFilters}>
                Clear filters
              </Button>
            </div>
          ) : null}

          {!quotationsQuery.isLoading && pagination.totalItems > 0 ? (
            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              onPageChange={setPage}
            />
          ) : null}
        </>
      )}

      <p className="text-xs text-ink-muted">{SALES_ENUM_CONFIRMATION_NOTE}</p>
    </div>
  );
}
