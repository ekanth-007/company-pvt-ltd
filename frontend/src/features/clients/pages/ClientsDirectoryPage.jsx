import * as React from 'react';
import { Link } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { Building2, Eye, Loader2, Plus, Search } from 'lucide-react';
import { ErrorState } from '@/components/feedback/ErrorState';
import { SuperAdminDeleteButton } from '@/components/feedback/SuperAdminDeleteButton';
import { useToast } from '@/components/feedback/ToastProvider';
import { FormField } from '@/components/forms/FormField';
import { DataTable } from '@/components/tables/DataTable';
import { Pagination } from '@/components/tables/Pagination';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import {
  useClientsList,
  useCreateClientMutation,
  useDeleteClientMutation,
} from '@/features/clients/hooks/useClientQueries';
import {
  CLIENT_STATUSES,
  CLIENT_STATUS_LABELS,
  CLIENT_STATUS_VARIANTS,
  PAYMENT_STATUS_LABELS,
  PAYMENT_STATUS_VARIANTS,
  clientSchema,
} from '@/features/clients/schemas/clientSchemas';
import { DEFAULT_CLIENTS_PAGE_SIZE } from '@/features/clients/services/clientsService';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatCurrencyDisplay } from '@/lib/utils/formatters';

/**
 * Admin client directory page with search, status/industry filters, pagination,
 * server-returned contract & balance summaries, and client creation dialog.
 */
export function ClientsDirectoryPage() {
  useDocumentTitle('Clients Directory');
  const { toast } = useToast();

  const [search, setSearch] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState('ALL');
  const [industryFilter, setIndustryFilter] = React.useState('ALL');
  const [page, setPage] = React.useState(1);
  const [createOpen, setCreateOpen] = React.useState(false);

  const clientsQuery = useClientsList({
    search: search.trim(),
    status: statusFilter === 'ALL' ? '' : statusFilter,
    industry: industryFilter === 'ALL' ? '' : industryFilter,
    page,
    pageSize: DEFAULT_CLIENTS_PAGE_SIZE,
  });
  const deleteClientMutation = useDeleteClientMutation();

  const createMutation = useCreateClientMutation();
  const data = clientsQuery.data;
  const items = data?.items || [];
  const pagination = data?.pagination || { page: 1, totalPages: 1, totalItems: 0 };
  const industries = data?.filters?.industries || [];
  const capabilities = data?.capabilities || {};

  const {
    control,
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(clientSchema),
    defaultValues: {
      name: '',
      industry: '',
      status: 'ACTIVE',
      website: '',
      location: '',
      accountOwner: '',
      billingEmail: '',
      taxId: '',
      notes: '',
    },
  });

  const onCreateClient = async (values) => {
    try {
      await createMutation.mutateAsync(values);
      toast({
        title: 'Client created',
        description: `${values.name} added to the client directory.`,
        variant: 'success',
      });
      reset();
      setCreateOpen(false);
    } catch (err) {
      if (err?.fieldErrors && typeof err.fieldErrors === 'object') {
        for (const [field, message] of Object.entries(err.fieldErrors)) {
          if (message) setError(field, { type: 'server', message: String(message) });
        }
      }
      toast({
        title: 'Unable to create client',
        description: err?.message || 'Check your inputs and try again.',
        variant: 'error',
      });
    }
  };

  const columns = [
    {
      key: 'name',
      header: 'Client Organization',
      render: (row) => (
        <div className="space-y-0.5">
          <Link
            to={`/admin/clients/${row.id}`}
            className="font-semibold text-navy-950 hover:text-brand-blue hover:underline"
          >
            {row.name}
          </Link>
          <p className="text-xs text-ink-muted">
            {[row.clientCode, row.location].filter(Boolean).join(' · ') || 'Location unspecified'}
          </p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Badge variant={CLIENT_STATUS_VARIANTS[row.status] || 'neutral'}>
          {CLIENT_STATUS_LABELS[row.status] || row.status || 'Unknown'}
        </Badge>
      ),
    },
    {
      key: 'industry',
      header: 'Industry',
      render: (row) => <span className="text-sm">{row.industry || '—'}</span>,
    },
    {
      key: 'activeContractsCount',
      header: 'Active Contracts',
      render: (row) => (
        <div className="space-y-0.5">
          <p className="text-sm font-semibold text-navy-950">{row.activeContractsCount ?? 0}</p>
          {row.totalContractValue !== undefined && row.totalContractValue !== null ? (
            <p className="text-xs text-ink-muted">
              Value: {formatCurrencyDisplay(row.totalContractValue, row.currency || 'INR')}
            </p>
          ) : null}
        </div>
      ),
    },
    {
      key: 'outstandingBalance',
      header: 'Account Balance (Server)',
      render: (row) => (
        <div className="space-y-1">
          <p className="text-sm font-semibold text-navy-950">
            {formatCurrencyDisplay(row.outstandingBalance, row.currency || 'INR')}
          </p>
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant={PAYMENT_STATUS_VARIANTS[row.paymentStatus] || 'neutral'}>
              {PAYMENT_STATUS_LABELS[row.paymentStatus] || row.paymentStatus || 'Unspecified'}
            </Badge>
          </div>
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link to={`/admin/clients/${row.id}`}>
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>View</span>
            </Link>
          </Button>
          <SuperAdminDeleteButton
            entityLabel="client"
            itemName={row.name}
            onConfirm={() => deleteClientMutation.mutateAsync(row.id)}
          />
        </div>
      ),
    },
  ];

  const isContractPending = clientsQuery.error?.code === 'API_CONTRACT_PENDING';

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="internal">
              <Building2 className="h-3 w-3" aria-hidden="true" />
              <span>Client Management</span>
            </Badge>
          </div>
          <h1 className="type-page-title">Clients</h1>
          <p className="text-sm text-ink-muted">
            Client organizations, contract commitments, contacts, and server-returned account
            balances.
          </p>
        </div>

        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button variant="primary" size="sm" disabled={!capabilities.canCreate}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>New Client</span>
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-xl">
            <DialogHeader>
              <DialogTitle>Create Client Organization</DialogTitle>
              <DialogDescription>
                Register a client account. Financial balances and contract totals remain managed by
                the backend.
              </DialogDescription>
            </DialogHeader>
            <form noValidate onSubmit={handleSubmit(onCreateClient)} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <FormField
                  id="client-name"
                  label="Client Name"
                  required
                  error={errors.name?.message}
                >
                  <Input placeholder="Sahyadri FinTech Solutions Pvt. Ltd." {...register('name')} />
                </FormField>
                <FormField
                  id="client-industry"
                  label="Industry"
                  required
                  error={errors.industry?.message}
                >
                  <Input placeholder="Financial Services" {...register('industry')} />
                </FormField>
                <FormField id="client-status" label="Account Status" error={errors.status?.message}>
                  <Controller
                    control={control}
                    name="status"
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger aria-label="Client status">
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                        <SelectContent>
                          {CLIENT_STATUSES.map((status) => (
                            <SelectItem key={status} value={status}>
                              {CLIENT_STATUS_LABELS[status]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                </FormField>
                <FormField
                  id="client-owner"
                  label="Account Manager"
                  error={errors.accountOwner?.message}
                >
                  <Input placeholder="Rohan Deshmukh" {...register('accountOwner')} />
                </FormField>
                <FormField id="client-location" label="Location" error={errors.location?.message}>
                  <Input placeholder="Pune, Maharashtra" {...register('location')} />
                </FormField>
                <FormField id="client-website" label="Website" error={errors.website?.message}>
                  <Input placeholder="https://example.in" {...register('website')} />
                </FormField>
                <FormField
                  id="client-billing-email"
                  label="Billing Email"
                  error={errors.billingEmail?.message}
                >
                  <Input
                    type="email"
                    placeholder="accounts@example.in"
                    {...register('billingEmail')}
                  />
                </FormField>
                <FormField id="client-tax-id" label="GST / Tax ID" error={errors.taxId?.message}>
                  <Input placeholder="27AABCS1429B1Z5" {...register('taxId')} />
                </FormField>
              </div>
              <FormField id="client-notes" label="Account Notes" error={errors.notes?.message}>
                <Textarea
                  rows={3}
                  placeholder="Engagement context or billing preferences..."
                  {...register('notes')}
                />
              </FormField>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setCreateOpen(false)}
                  disabled={createMutation.isPending}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" disabled={createMutation.isPending}>
                  {createMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Creating...</span>
                    </>
                  ) : (
                    <span>Create Client</span>
                  )}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </header>

      <div className="rounded-none border border-surface-border bg-surface-white p-4">
        <div className="grid gap-3 md:grid-cols-4">
          <div className="space-y-1.5 md:col-span-2">
            <Label htmlFor="clients-search">Search Clients</Label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-ink-muted"
                aria-hidden="true"
              />
              <Input
                id="clients-search"
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search client name, code, location, owner..."
                className="pl-9"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="clients-status-filter">Status</Label>
            <Select
              value={statusFilter}
              onValueChange={(value) => {
                setStatusFilter(value);
                setPage(1);
              }}
            >
              <SelectTrigger id="clients-status-filter" aria-label="Filter by status">
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All statuses</SelectItem>
                {CLIENT_STATUSES.map((status) => (
                  <SelectItem key={status} value={status}>
                    {CLIENT_STATUS_LABELS[status]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="clients-industry-filter">Industry</Label>
            <Select
              value={industryFilter}
              onValueChange={(value) => {
                setIndustryFilter(value);
                setPage(1);
              }}
            >
              <SelectTrigger id="clients-industry-filter" aria-label="Filter by industry">
                <SelectValue placeholder="All industries" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All industries</SelectItem>
                {industries.map((industry) => (
                  <SelectItem key={industry} value={industry}>
                    {industry}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {isContractPending ? (
        <ErrorState
          title="Clients API Contract Pending"
          description={clientsQuery.error?.message}
          onRetry={() => clientsQuery.refetch()}
        />
      ) : (
        <DataTable
          columns={columns}
          data={items}
          caption="Clients Directory"
          isLoading={clientsQuery.isLoading}
          error={clientsQuery.error}
          onRetry={() => clientsQuery.refetch()}
          emptyTitle="No clients found"
          emptyDescription="Adjust your search or filters, or create a new client organization."
        />
      )}

      {!clientsQuery.isLoading && !clientsQuery.isError && pagination.totalItems > 0 ? (
        <Pagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          onPageChange={setPage}
        />
      ) : null}
    </div>
  );
}
