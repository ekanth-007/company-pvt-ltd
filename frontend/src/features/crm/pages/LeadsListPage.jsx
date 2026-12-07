import * as React from 'react';
import { Link } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { Eye, Loader2, Plus, Search } from 'lucide-react';
import { SuperAdminDeleteButton } from '@/components/feedback/SuperAdminDeleteButton';
import { useToast } from '@/components/feedback/ToastProvider';
import { FormField } from '@/components/forms/FormField';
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
import { DataTable } from '@/components/tables/DataTable';
import { Pagination } from '@/components/tables/Pagination';
import { CrmStatusBadge } from '@/features/crm/components/CrmStatusBadge';
import { CrmSubNav } from '@/features/crm/components/CrmSubNav';
import {
  CRM_PRIORITY_LEVELS,
  CRM_PRIORITY_META,
  ENQUIRY_LEAD_STATUS_META,
  ENQUIRY_LEAD_STATUSES,
} from '@/features/crm/constants/crmVocabulary';
import { useCreateLeadMutation, useDeleteLeadMutation, useLeadsList } from '@/features/crm/hooks/useCrmQueries';
import { leadCreateSchema } from '@/features/crm/schemas/crmSchemas';
import { DEFAULT_CRM_PAGE_SIZE } from '@/features/crm/services/crmService';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatDate } from '@/lib/utils/formatters';

export function LeadsListPage() {
  useDocumentTitle('CRM Leads');
  const { toast } = useToast();
  const [search, setSearch] = React.useState('');
  const [status, setStatus] = React.useState('ALL');
  const [page, setPage] = React.useState(1);
  const [createOpen, setCreateOpen] = React.useState(false);

  const leadsQuery = useLeadsList({
    search: search.trim(),
    status,
    page,
    pageSize: DEFAULT_CRM_PAGE_SIZE,
  });
  const deleteLeadMutation = useDeleteLeadMutation();

  const createMutation = useCreateLeadMutation();
  const data = leadsQuery.data;
  const items = data?.items || [];
  const pagination = data?.pagination || { page: 1, totalPages: 1, totalItems: 0 };
  const capabilities = data?.capabilities || {};

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(leadCreateSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      company: '',
      serviceInterest: '',
      source: '',
      status: 'NEW',
      priority: 'MEDIUM',
      ownerName: '',
      qualificationNotes: '',
    },
  });

  const onCreateLead = async (values) => {
    try {
      await createMutation.mutateAsync(values);
      toast({
        title: 'Lead created',
        description: `${values.name} added to CRM leads.`,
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
        title: 'Unable to create lead',
        description: err?.message || 'Check your inputs and try again.',
        variant: 'error',
      });
    }
  };

  const columns = [
    {
      key: 'name',
      header: 'Lead & Company',
      render: (row) => (
        <div className="space-y-0.5">
          <Link
            to={`/admin/crm/leads/${row.id}`}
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
      header: 'Service Interest',
      render: (row) => <span className="text-sm">{row.serviceInterest || '—'}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <CrmStatusBadge kind="lead" value={row.status} />,
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (row) => <CrmStatusBadge kind="priority" value={row.priority} />,
    },
    {
      key: 'ownerName',
      header: 'Owner',
      render: (row) => <span className="text-sm">{row.ownerName || 'Unassigned'}</span>,
    },
    {
      key: 'createdAt',
      header: 'Created',
      render: (row) => <span className="text-xs text-ink-muted">{formatDate(row.createdAt)}</span>,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link to={`/admin/crm/leads/${row.id}`}>
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Open</span>
            </Link>
          </Button>
          <SuperAdminDeleteButton
            entityLabel="lead"
            itemName={row.name || row.email}
            onConfirm={() => deleteLeadMutation.mutateAsync(row.id)}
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
            <Badge variant="internal">Lead Qualification</Badge>
          </div>
          <h1 className="type-page-title">Leads</h1>
          <p className="text-sm text-ink-muted">
            Track prospect qualification, ownership, and conversion readiness.
          </p>
        </div>

        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button variant="primary" size="sm" disabled={!capabilities.canCreate}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>New Lead</span>
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create Lead</DialogTitle>
              <DialogDescription>
                Add a new prospect to the CRM lead qualification queue.
              </DialogDescription>
            </DialogHeader>
            <form noValidate onSubmit={handleSubmit(onCreateLead)} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <FormField id="lead-name" label="Full Name" required error={errors.name?.message}>
                  <Input placeholder="Ananya Verma" {...register('name')} />
                </FormField>
                <FormField
                  id="lead-email"
                  label="Work Email"
                  required
                  error={errors.email?.message}
                >
                  <Input type="email" placeholder="name@company.com" {...register('email')} />
                </FormField>
                <FormField id="lead-phone" label="Phone" error={errors.phone?.message}>
                  <Input placeholder="+91 98XXXXXXXX" {...register('phone')} />
                </FormField>
                <FormField id="lead-company" label="Company" error={errors.company?.message}>
                  <Input placeholder="Company Pvt. Ltd." {...register('company')} />
                </FormField>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <FormField
                  id="lead-service"
                  label="Service Interest"
                  required
                  error={errors.serviceInterest?.message}
                >
                  <Input
                    placeholder="Custom Software Development"
                    {...register('serviceInterest')}
                  />
                </FormField>
                <FormField id="lead-source" label="Source" error={errors.source?.message}>
                  <Input placeholder="Referral, Outbound, Event..." {...register('source')} />
                </FormField>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <FormField id="lead-status" label="Initial Status" error={errors.status?.message}>
                  <Controller
                    name="status"
                    control={control}
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger id="lead-status">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {ENQUIRY_LEAD_STATUSES.map((st) => (
                            <SelectItem key={st} value={st}>
                              {ENQUIRY_LEAD_STATUS_META[st].label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                </FormField>

                <FormField id="lead-priority" label="Priority" error={errors.priority?.message}>
                  <Controller
                    name="priority"
                    control={control}
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger id="lead-priority">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {CRM_PRIORITY_LEVELS.map((lvl) => (
                            <SelectItem key={lvl} value={lvl}>
                              {CRM_PRIORITY_META[lvl].label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                </FormField>

                <FormField id="lead-owner" label="Owner" error={errors.ownerName?.message}>
                  <Input placeholder="Owner name" {...register('ownerName')} />
                </FormField>
              </div>

              <FormField
                id="lead-notes"
                label="Qualification Notes"
                error={errors.qualificationNotes?.message}
              >
                <Textarea
                  rows={3}
                  placeholder="Initial context or discovery notes..."
                  {...register('qualificationNotes')}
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
                    <span>Create Lead</span>
                  )}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </header>

      <CrmSubNav />

      <div className="grid gap-3 rounded-none border border-surface-border bg-surface-white p-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="leads-search">Search Leads</Label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-ink-muted"
              aria-hidden="true"
            />
            <Input
              id="leads-search"
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, company, service, owner..."
              className="pl-9"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="leads-status-filter">Status</Label>
          <Select
            value={status}
            onValueChange={(value) => {
              setStatus(value);
              setPage(1);
            }}
          >
            <SelectTrigger id="leads-status-filter" aria-label="Filter leads by status">
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All statuses</SelectItem>
              {ENQUIRY_LEAD_STATUSES.map((st) => (
                <SelectItem key={st} value={st}>
                  {ENQUIRY_LEAD_STATUS_META[st].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={items}
        caption="CRM Leads List"
        isLoading={leadsQuery.isLoading}
        error={leadsQuery.error}
        onRetry={() => leadsQuery.refetch()}
        emptyTitle="No leads found"
        emptyDescription="Create a lead or adjust your filters."
      />

      {!leadsQuery.isLoading && !leadsQuery.isError && pagination.totalItems > 0 ? (
        <Pagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          onPageChange={setPage}
        />
      ) : null}
    </div>
  );
}
