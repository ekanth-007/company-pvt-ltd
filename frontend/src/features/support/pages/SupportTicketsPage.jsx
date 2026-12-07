import * as React from 'react';
import { Link } from 'react-router-dom';
import { LifeBuoy, Lock, MessageSquare, Search, ShieldCheck } from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { ErrorState } from '@/components/feedback/ErrorState';
import { SuperAdminDeleteButton } from '@/components/feedback/SuperAdminDeleteButton';
import { Breadcrumbs } from '@/components/navigation/Breadcrumbs';
import { DataTable } from '@/components/tables/DataTable';
import { Pagination } from '@/components/tables/Pagination';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { useIsSuperAdmin } from '@/features/auth/hooks/useAuth';
import {
  useDeleteSupportTicketMutation,
  useSupportTickets,
} from '@/features/support/hooks/useSupportQueries';
import {
  SUPPORT_TICKET_PRIORITIES,
  SUPPORT_TICKET_STATUSES,
  getSupportPriorityMeta,
  getSupportStatusMeta,
} from '@/features/support/schemas/supportSchemas';
import {
  API_CONTRACT_PENDING_CODE,
  DEFAULT_SUPPORT_PAGE_SIZE,
} from '@/features/support/services/supportService';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatDate } from '@/lib/utils/formatters';

const selectClassName =
  'flex h-10 w-full rounded-md border border-surface-border bg-surface-white px-3 py-2 text-sm text-ink-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 sm:w-44';

/**
 * Phase 9 Admin Support Tickets Queue (`/admin/support`).
 * Lists tickets with status, priority, search filters, and server pagination.
 */
export function SupportTicketsPage() {
  useDocumentTitle('Support Tickets');
  const isSuperAdmin = useIsSuperAdmin();
  const deleteTicketMutation = useDeleteSupportTicketMutation();

  const [search, setSearch] = React.useState('');
  const [status, setStatus] = React.useState('ALL');
  const [priority, setPriority] = React.useState('ALL');
  const [page, setPage] = React.useState(1);

  const ticketsQuery = useSupportTickets({
    search,
    status,
    priority,
    page,
    pageSize: DEFAULT_SUPPORT_PAGE_SIZE,
  });

  const data = ticketsQuery.data;
  const tickets = data?.items || [];
  const pagination = data?.pagination || {
    page: 1,
    pageSize: DEFAULT_SUPPORT_PAGE_SIZE,
    totalItems: 0,
    totalPages: 1,
  };
  const summary = data?.summary || null;
  const isContractPending = ticketsQuery.error?.code === API_CONTRACT_PENDING_CODE;
  const hasActiveFilters = Boolean(search.trim() || status !== 'ALL' || priority !== 'ALL');

  const handleClearFilters = () => {
    setSearch('');
    setStatus('ALL');
    setPriority('ALL');
    setPage(1);
  };

  const columns = [
    {
      key: 'subject',
      header: 'Ticket',
      render: (row) => (
        <div className="space-y-0.5">
          <Link
            to={`/admin/support/${row.id}`}
            className="font-semibold text-brand-blue hover:text-navy-800 hover:underline"
          >
            {row.subject}
          </Link>
          <p className="text-xs text-ink-muted">
            {row.ticketNumber} · {row.clientName}
            {row.projectName ? ` · ${row.projectName}` : ''}
          </p>
        </div>
      ),
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (row) => {
        const meta = getSupportPriorityMeta(row.priority);
        return <Badge variant={meta.variant}>{meta.label}</Badge>;
      },
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => {
        const meta = getSupportStatusMeta(row.status);
        return <Badge variant={meta.variant}>{meta.label}</Badge>;
      },
    },
    {
      key: 'assignee',
      header: 'Assignee',
      render: (row) => (
        <div className="space-y-0.5">
          <p className="text-sm font-medium text-navy-950">{row.assigneeName || 'Unassigned'}</p>
          {row.assigneeRole ? <p className="text-xs text-ink-muted">{row.assigneeRole}</p> : null}
        </div>
      ),
    },
    {
      key: 'threads',
      header: 'Channels',
      render: (row) => (
        <div className="flex flex-wrap gap-1.5">
          <Badge variant="success" icon={MessageSquare}>
            Client: {row.clientMessageCount}
          </Badge>
          <Badge variant="internal" icon={Lock}>
            Notes: {row.internalNoteCount}
          </Badge>
        </div>
      ),
    },
    {
      key: 'updatedAt',
      header: 'Updated',
      render: (row) => <span className="text-xs text-ink-muted">{formatDate(row.updatedAt)}</span>,
    },
    ...(isSuperAdmin
      ? [
          {
            key: 'actions',
            header: 'Actions',
            render: (row) => (
              <SuperAdminDeleteButton
                entityLabel="support ticket"
                itemName={row.ticketNumber || row.subject}
                onConfirm={() => deleteTicketMutation.mutateAsync(row.id)}
              />
            ),
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: 'Admin', to: '/admin' }, { label: 'Support Tickets' }]} />

      <div className="flex flex-col gap-3 rounded-none border border-surface-border border-t-2 border-t-navy-950 bg-surface-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="internal" icon={ShieldCheck}>
            Admin Operations
          </Badge>
          <Badge variant="info" icon={LifeBuoy}>
            Support Desk Queue
          </Badge>
        </div>
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-navy-950">Support Tickets</h1>
          <p className="text-sm text-ink-muted">
            Triage client support requests, manage priority and status, and keep internal staff
            notes separated from client-visible conversations.
          </p>
        </div>

        <Alert variant="info" title="Support Privacy Separation">
          Client-visible replies (CLIENT_VISIBLE) and internal staff notes (INTERNAL_ONLY) are
          stored and displayed in separate channels on each ticket.
        </Alert>
      </div>

      {summary ? (
        <section
          aria-label="Support queue summary"
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Total Tickets</CardDescription>
              <CardTitle className="text-2xl">{summary.totalTickets ?? 0}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Open Queue</CardDescription>
              <CardTitle className="text-2xl">{summary.openCount ?? 0}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Urgent Priority</CardDescription>
              <CardTitle className="text-2xl">{summary.urgentCount ?? 0}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Unassigned</CardDescription>
              <CardTitle className="text-2xl">{summary.unassignedCount ?? 0}</CardTitle>
            </CardHeader>
          </Card>
        </section>
      ) : null}

      <Card>
        <CardHeader className="gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <CardTitle className="text-base">Ticket Queue</CardTitle>
            <CardDescription>
              Filter by status, priority, or keyword and open a ticket to respond.
            </CardDescription>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            <div className="relative">
              <Label htmlFor="admin-support-search" className="sr-only">
                Search support tickets
              </Label>
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                aria-hidden="true"
              />
              <Input
                id="admin-support-search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search tickets, clients..."
                className="pl-9 sm:w-56"
              />
            </div>
            <div>
              <Label htmlFor="admin-support-status" className="sr-only">
                Filter by status
              </Label>
              <select
                id="admin-support-status"
                aria-label="Filter by status"
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  setPage(1);
                }}
                className={selectClassName}
              >
                <option value="ALL">All Statuses</option>
                {SUPPORT_TICKET_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {getSupportStatusMeta(st).label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="admin-support-priority" className="sr-only">
                Filter by priority
              </Label>
              <select
                id="admin-support-priority"
                aria-label="Filter by priority"
                value={priority}
                onChange={(e) => {
                  setPriority(e.target.value);
                  setPage(1);
                }}
                className={selectClassName}
              >
                <option value="ALL">All Priorities</option>
                {SUPPORT_TICKET_PRIORITIES.map((pr) => (
                  <option key={pr} value={pr}>
                    {getSupportPriorityMeta(pr).label}
                  </option>
                ))}
              </select>
            </div>
            {hasActiveFilters ? (
              <Button type="button" variant="outline" size="sm" onClick={handleClearFilters}>
                Clear filters
              </Button>
            ) : null}
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {ticketsQuery.error ? (
            <ErrorState
              title={
                isContractPending
                  ? 'Admin Support API Contract Pending'
                  : 'Unable to load support tickets'
              }
              description={ticketsQuery.error?.message}
              onRetry={() => ticketsQuery.refetch()}
            />
          ) : (
            <>
              <DataTable
                columns={columns}
                data={tickets}
                caption="Admin support tickets queue"
                isLoading={ticketsQuery.isLoading}
                emptyTitle="No support tickets found"
                emptyDescription="No tickets match your current search or filter criteria."
              />
              <Pagination
                page={pagination.page}
                totalPages={pagination.totalPages}
                onPageChange={setPage}
              />
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
