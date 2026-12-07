import * as React from 'react';
import { Link } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { LifeBuoy, Loader2, Plus, Search, ShieldCheck } from 'lucide-react';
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
import { Textarea } from '@/components/ui/Textarea';
import {
  useClientSupportTickets,
  useCreateClientSupportTicketMutation,
} from '@/features/clientPortal/hooks/useClientCommercialQueries';
import {
  SUPPORT_TICKET_PRIORITIES,
  SUPPORT_TICKET_STATUSES,
  clientSupportTicketCreateSchema,
  getSupportTicketPriorityMeta,
  getSupportTicketStatusMeta,
} from '@/features/clientPortal/schemas/clientCommercialSchemas';
import {
  API_CONTRACT_PENDING_CODE,
  DEFAULT_CLIENT_COMMERCIAL_PAGE_SIZE,
} from '@/features/clientPortal/services/clientCommercialService';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatDate } from '@/lib/utils/formatters';

const selectClassName =
  'flex h-10 w-full rounded-md border border-surface-border bg-surface-white px-3 py-2 text-sm text-ink-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 sm:w-44';

/**
 * Phase 8 Client Support Tickets List & Create Page (`/client/support`).
 * Strictly client-visible tickets and conversations; internal staff notes are never rendered.
 */
export function ClientSupportPage() {
  useDocumentTitle('Support Tickets');
  const { toast } = useToast();

  const [search, setSearch] = React.useState('');
  const [status, setStatus] = React.useState('ALL');
  const [priority, setPriority] = React.useState('ALL');
  const [page, setPage] = React.useState(1);
  const [createOpen, setCreateOpen] = React.useState(false);
  const [createError, setCreateError] = React.useState('');

  const ticketsQuery = useClientSupportTickets({
    search,
    status,
    priority,
    page,
    pageSize: DEFAULT_CLIENT_COMMERCIAL_PAGE_SIZE,
  });

  const form = useForm({
    resolver: zodResolver(clientSupportTicketCreateSchema),
    defaultValues: {
      subject: '',
      priority: 'MEDIUM',
      category: '',
      projectId: '',
      description: '',
    },
  });

  const createMutation = useCreateClientSupportTicketMutation({
    onSuccess: (result) => {
      setCreateError('');
      setCreateOpen(false);
      form.reset({
        subject: '',
        priority: 'MEDIUM',
        category: '',
        projectId: '',
        description: '',
      });
      toast({
        title: 'Support ticket created',
        description: `${result.item?.ticketNumber || 'Ticket'} has been logged with our support desk.`,
        variant: 'success',
      });
    },
    onError: (err) => {
      setCreateError(err?.message || 'Unable to create support ticket.');
      if (err?.fieldErrors && typeof err.fieldErrors === 'object') {
        for (const [field, msg] of Object.entries(err.fieldErrors)) {
          if (
            field === 'subject' ||
            field === 'priority' ||
            field === 'category' ||
            field === 'projectId' ||
            field === 'description'
          ) {
            form.setError(field, { type: 'server', message: String(msg) });
          }
        }
      }
    },
  });

  const data = ticketsQuery.data;
  const tickets = data?.items || [];
  const pagination = data?.pagination || {
    page: 1,
    pageSize: DEFAULT_CLIENT_COMMERCIAL_PAGE_SIZE,
    totalItems: 0,
    totalPages: 1,
  };
  const isContractPending = ticketsQuery.error?.code === API_CONTRACT_PENDING_CODE;
  const canCreate = !isContractPending && Boolean(data?.capabilities?.canCreate ?? true);

  const handleCreateSubmit = form.handleSubmit((values) => {
    setCreateError('');
    createMutation.mutate(values);
  });

  const columns = [
    {
      key: 'subject',
      header: 'Ticket',
      render: (row) => (
        <div className="space-y-0.5">
          <Link
            to={`/client/support/${row.id}`}
            className="font-semibold text-brand-blue hover:text-navy-800 hover:underline"
          >
            {row.subject}
          </Link>
          <p className="text-xs text-ink-muted">
            {row.ticketNumber} · {row.category || 'General'}
            {row.projectName ? ` · ${row.projectName}` : ''}
          </p>
        </div>
      ),
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (row) => {
        const meta = getSupportTicketPriorityMeta(row.priority);
        return <Badge variant={meta.variant}>{meta.label}</Badge>;
      },
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => {
        const meta = getSupportTicketStatusMeta(row.status);
        return <Badge variant={meta.variant}>{meta.label}</Badge>;
      },
    },
    {
      key: 'updatedAt',
      header: 'Last Updated',
      render: (row) => <span className="text-xs text-ink-muted">{formatDate(row.updatedAt)}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-none border border-surface-border border-t-2 border-t-navy-950 bg-surface-white p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="success" icon={ShieldCheck}>
                Client-Visible Workspace
              </Badge>
              <Badge variant="info" icon={LifeBuoy}>
                Client Support
              </Badge>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-navy-950">Support Tickets</h1>
            <p className="text-sm text-ink-muted">
              Raise new support requests and track client-visible conversation updates.
            </p>
          </div>
          <Button
            type="button"
            variant="primary"
            disabled={!canCreate}
            onClick={() => {
              setCreateError('');
              setCreateOpen(true);
            }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New Support Ticket</span>
          </Button>
        </div>

        <Alert variant="info" title="Support Privacy Boundary">
          Only client-visible ticket details and messages are displayed here. Internal staff notes
          and escalations are never accessible in the client portal.
        </Alert>
      </div>

      <Card>
        <CardHeader className="gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <CardTitle className="text-base">Your Support Requests</CardTitle>
            <CardDescription>
              Filter tickets by status or priority and open a thread to reply.
            </CardDescription>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            <div className="relative">
              <Label htmlFor="support-search" className="sr-only">
                Search support tickets
              </Label>
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                aria-hidden="true"
              />
              <Input
                id="support-search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search tickets..."
                className="pl-9 sm:w-52"
              />
            </div>
            <div>
              <Label htmlFor="support-status" className="sr-only">
                Filter ticket status
              </Label>
              <select
                id="support-status"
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
                    {getSupportTicketStatusMeta(st).label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="support-priority" className="sr-only">
                Filter ticket priority
              </Label>
              <select
                id="support-priority"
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
                    {getSupportTicketPriorityMeta(pr).label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {ticketsQuery.error ? (
            <ErrorState
              title={
                isContractPending
                  ? 'Client Support API Contract Pending'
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
                caption="Client-visible support tickets"
                isLoading={ticketsQuery.isLoading}
                emptyTitle="No support tickets found"
                emptyDescription="No client support tickets match your current filters."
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

      <Dialog
        open={createOpen}
        onOpenChange={(open) => {
          if (!open && !createMutation.isPending) {
            setCreateOpen(false);
            setCreateError('');
          }
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Create Support Ticket</DialogTitle>
            <DialogDescription>
              Submit a new client-visible support request to the Friendship service desk.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateSubmit} className="space-y-4" noValidate>
            {createError ? (
              <Alert variant="error" title="Could not submit ticket">
                {createError}
              </Alert>
            ) : null}

            <FormField label="Subject" required error={form.formState.errors.subject?.message}>
              <Input
                {...form.register('subject')}
                disabled={createMutation.isPending}
                placeholder="Brief summary of your issue or request"
              />
            </FormField>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Priority" required error={form.formState.errors.priority?.message}>
                <select
                  {...form.register('priority')}
                  disabled={createMutation.isPending}
                  className="flex h-10 w-full rounded-md border border-surface-border bg-surface-white px-3 py-2 text-sm text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2"
                >
                  {SUPPORT_TICKET_PRIORITIES.map((pr) => (
                    <option key={pr} value={pr}>
                      {getSupportTicketPriorityMeta(pr).label}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField label="Category" error={form.formState.errors.category?.message}>
                <Input
                  {...form.register('category')}
                  disabled={createMutation.isPending}
                  placeholder="e.g., Access, Billing, Delivery"
                />
              </FormField>
            </div>

            <FormField label="Project Reference" error={form.formState.errors.projectId?.message}>
              <Input
                {...form.register('projectId')}
                disabled={createMutation.isPending}
                placeholder="Optional project code or name"
              />
            </FormField>

            <FormField
              label="Description"
              required
              error={form.formState.errors.description?.message}
            >
              <Textarea
                {...form.register('description')}
                rows={4}
                disabled={createMutation.isPending}
                placeholder="Describe the request, expected behavior, and any relevant details..."
              />
            </FormField>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={createMutation.isPending}
                onClick={() => setCreateOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary" disabled={createMutation.isPending}>
                {createMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Submitting...</span>
                  </>
                ) : (
                  <span>Submit Ticket</span>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
