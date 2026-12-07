import * as React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpDown, Download, Eye, Search } from 'lucide-react';
import { SuperAdminDeleteButton } from '@/components/feedback/SuperAdminDeleteButton';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select';
import { DataTable } from '@/components/tables/DataTable';
import { Pagination } from '@/components/tables/Pagination';
import { CrmStatusBadge } from '@/features/crm/components/CrmStatusBadge';
import { CrmSubNav } from '@/features/crm/components/CrmSubNav';
import {
  CRM_ENUM_CONFIRMATION_NOTE,
  CRM_PRIORITY_LEVELS,
  CRM_PRIORITY_META,
  ENQUIRY_LEAD_STATUS_META,
  ENQUIRY_LEAD_STATUSES,
} from '@/features/crm/constants/crmVocabulary';
import { useDeleteEnquiryMutation, useEnquiriesList } from '@/features/crm/hooks/useCrmQueries';
import { DEFAULT_CRM_PAGE_SIZE } from '@/features/crm/services/crmService';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatDate } from '@/lib/utils/formatters';

export function EnquiriesListPage() {
  useDocumentTitle('CRM Enquiries');
  const [search, setSearch] = React.useState('');
  const [status, setStatus] = React.useState('ALL');
  const [priority, setPriority] = React.useState('ALL');
  const [sortBy, setSortBy] = React.useState('createdAt');
  const [sortDir, setSortDir] = React.useState('desc');
  const [page, setPage] = React.useState(1);

  const queryParams = React.useMemo(
    () => ({
      search: search.trim(),
      status,
      priority,
      sortBy,
      sortDir,
      page,
      pageSize: DEFAULT_CRM_PAGE_SIZE,
    }),
    [search, status, priority, sortBy, sortDir, page]
  );

  const enquiriesQuery = useEnquiriesList(queryParams);
  const deleteEnquiryMutation = useDeleteEnquiryMutation();
  const data = enquiriesQuery.data;
  const items = data?.items || [];
  const pagination = data?.pagination || { page: 1, totalPages: 1, totalItems: 0 };
  const capabilities = data?.capabilities || {};

  const columns = [
    {
      key: 'name',
      header: 'Enquiry & Company',
      render: (row) => (
        <div className="space-y-0.5">
          <Link
            to={`/admin/enquiries/${row.id}`}
            className="font-semibold text-navy-950 hover:text-brand-blue hover:underline"
          >
            {row.name}
          </Link>
          <p className="text-xs text-ink-muted">{row.company || row.email}</p>
        </div>
      ),
    },
    {
      key: 'serviceInterest',
      header: 'Service & Source',
      render: (row) => (
        <div className="space-y-0.5">
          <span className="font-medium text-ink-primary">{row.serviceInterest || '—'}</span>
          <p className="text-xs text-ink-muted">{row.source || 'Direct'}</p>
        </div>
      ),
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (row) => <CrmStatusBadge kind="priority" value={row.priority} />,
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <CrmStatusBadge kind="enquiry" value={row.status} />,
    },
    {
      key: 'ownerName',
      header: 'Owner',
      render: (row) => (
        <span className="text-sm text-ink-primary">{row.ownerName || 'Unassigned'}</span>
      ),
    },
    {
      key: 'createdAt',
      header: 'Received',
      render: (row) => <span className="text-xs text-ink-muted">{formatDate(row.createdAt)}</span>,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link to={`/admin/enquiries/${row.id}`}>
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Review</span>
            </Link>
          </Button>
          <SuperAdminDeleteButton
            entityLabel="enquiry"
            itemName={row.name || row.referenceCode || `#${row.id}`}
            onConfirm={() => deleteEnquiryMutation.mutateAsync(row.id)}
          />
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="internal">CRM Triage</Badge>
          </div>
          <h1 className="type-page-title">Enquiries</h1>
          <p className="text-sm text-ink-muted">
            Review inbound enquiries, assign owners, update triage statuses, and convert qualified
            requests to leads when supported.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {capabilities.canExport ? (
            <Button variant="outline" size="sm">
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Export CSV</span>
            </Button>
          ) : (
            <Button
              variant="outline"
              size="sm"
              disabled
              title="Export is unavailable until supported by the backend API contract"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Export Unavailable</span>
            </Button>
          )}
        </div>
      </header>

      <CrmSubNav />

      <div className="grid gap-3 rounded-none border border-surface-border bg-surface-white p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1.5">
          <Label htmlFor="enquiries-search">Search Enquiries</Label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-ink-muted"
              aria-hidden="true"
            />
            <Input
              id="enquiries-search"
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Name, company, email, owner..."
              className="pl-9"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="enquiries-status-filter">Status</Label>
          <Select
            value={status}
            onValueChange={(value) => {
              setStatus(value);
              setPage(1);
            }}
          >
            <SelectTrigger id="enquiries-status-filter" aria-label="Filter by status">
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All statuses</SelectItem>
              {ENQUIRY_LEAD_STATUSES.map((item) => (
                <SelectItem key={item} value={item}>
                  {ENQUIRY_LEAD_STATUS_META[item].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="enquiries-priority-filter">Priority</Label>
          <Select
            value={priority}
            onValueChange={(value) => {
              setPriority(value);
              setPage(1);
            }}
          >
            <SelectTrigger id="enquiries-priority-filter" aria-label="Filter by priority">
              <SelectValue placeholder="All priorities" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All priorities</SelectItem>
              {CRM_PRIORITY_LEVELS.map((item) => (
                <SelectItem key={item} value={item}>
                  {CRM_PRIORITY_META[item].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="enquiries-sort">Sort Order</Label>
          <div className="flex gap-2">
            <Select
              value={sortBy}
              onValueChange={(value) => {
                setSortBy(value);
                setPage(1);
              }}
            >
              <SelectTrigger id="enquiries-sort" aria-label="Sort enquiries by">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="createdAt">Received Date</SelectItem>
                <SelectItem value="priority">Priority</SelectItem>
                <SelectItem value="status">Status</SelectItem>
                <SelectItem value="name">Name</SelectItem>
              </SelectContent>
            </Select>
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

      <DataTable
        columns={columns}
        data={items}
        caption="CRM Enquiries List"
        isLoading={enquiriesQuery.isLoading}
        error={enquiriesQuery.error}
        onRetry={() => enquiriesQuery.refetch()}
        emptyTitle="No enquiries found"
        emptyDescription="Try clearing filters or wait for new inbound enquiries."
      />

      {!enquiriesQuery.isLoading && !enquiriesQuery.isError && pagination.totalItems > 0 ? (
        <Pagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          onPageChange={setPage}
        />
      ) : null}

      <p className="text-xs text-ink-muted">{CRM_ENUM_CONFIRMATION_NOTE}</p>
    </div>
  );
}
