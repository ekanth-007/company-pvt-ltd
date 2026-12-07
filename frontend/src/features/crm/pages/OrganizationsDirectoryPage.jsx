import * as React from 'react';
import { Link } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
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
import { Textarea } from '@/components/ui/Textarea';
import { DataTable } from '@/components/tables/DataTable';
import { Pagination } from '@/components/tables/Pagination';
import { CrmSubNav } from '@/features/crm/components/CrmSubNav';
import {
  useCreateOrganizationMutation,
  useDeleteOrganizationMutation,
  useOrganizationsList,
} from '@/features/crm/hooks/useCrmQueries';
import { organizationSchema } from '@/features/crm/schemas/crmSchemas';
import { DEFAULT_CRM_PAGE_SIZE } from '@/features/crm/services/crmService';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function OrganizationsDirectoryPage() {
  useDocumentTitle('CRM Organizations');
  const { toast } = useToast();
  const [search, setSearch] = React.useState('');
  const [page, setPage] = React.useState(1);
  const [createOpen, setCreateOpen] = React.useState(false);

  const organizationsQuery = useOrganizationsList({
    search: search.trim(),
    page,
    pageSize: DEFAULT_CRM_PAGE_SIZE,
  });

  const createMutation = useCreateOrganizationMutation();
  const deleteOrganizationMutation = useDeleteOrganizationMutation();
  const data = organizationsQuery.data;
  const items = data?.items || [];
  const pagination = data?.pagination || { page: 1, totalPages: 1, totalItems: 0 };
  const capabilities = data?.capabilities || {};

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(organizationSchema),
    defaultValues: {
      name: '',
      industry: '',
      website: '',
      location: '',
      size: '',
      accountOwner: '',
      notes: '',
    },
  });

  const onCreateOrganization = async (values) => {
    try {
      await createMutation.mutateAsync(values);
      toast({
        title: 'Organization created',
        description: `${values.name} added to CRM Organizations.`,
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
        title: 'Unable to create organization',
        description: err?.message || 'Check your inputs and try again.',
        variant: 'error',
      });
    }
  };

  const columns = [
    {
      key: 'name',
      header: 'Organization',
      render: (row) => (
        <div className="space-y-0.5">
          <Link
            to={`/admin/crm/organizations/${row.id}`}
            className="font-semibold text-navy-950 hover:text-brand-blue hover:underline"
          >
            {row.name}
          </Link>
          <p className="text-xs text-ink-muted">{row.location || 'Location unspecified'}</p>
        </div>
      ),
    },
    {
      key: 'industry',
      header: 'Industry',
      render: (row) => <span className="text-sm">{row.industry || '—'}</span>,
    },
    {
      key: 'size',
      header: 'Size',
      render: (row) => <span className="text-sm text-ink-muted">{row.size || '—'}</span>,
    },
    {
      key: 'accountOwner',
      header: 'Account Owner',
      render: (row) => <span className="text-sm">{row.accountOwner || 'Unassigned'}</span>,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link to={`/admin/crm/organizations/${row.id}`}>
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>View</span>
            </Link>
          </Button>
          <SuperAdminDeleteButton
            entityLabel="organization"
            itemName={row.name}
            onConfirm={() => deleteOrganizationMutation.mutateAsync(row.id)}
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
            <Badge variant="internal">Account Directory</Badge>
          </div>
          <h1 className="type-page-title">Organizations</h1>
          <p className="text-sm text-ink-muted">
            Company profiles linked to contacts, opportunities, and delivery projects.
          </p>
        </div>

        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button variant="primary" size="sm" disabled={!capabilities.canCreate}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>New Organization</span>
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Organization</DialogTitle>
              <DialogDescription>Add a company account to the CRM directory.</DialogDescription>
            </DialogHeader>
            <form noValidate onSubmit={handleSubmit(onCreateOrganization)} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <FormField
                  id="org-name"
                  label="Organization Name"
                  required
                  error={errors.name?.message}
                >
                  <Input placeholder="Acme Systems Pvt. Ltd." {...register('name')} />
                </FormField>
                <FormField
                  id="org-industry"
                  label="Industry"
                  required
                  error={errors.industry?.message}
                >
                  <Input placeholder="Financial Services" {...register('industry')} />
                </FormField>
                <FormField id="org-website" label="Website" error={errors.website?.message}>
                  <Input placeholder="https://example.in" {...register('website')} />
                </FormField>
                <FormField id="org-location" label="Location" error={errors.location?.message}>
                  <Input placeholder="Pune, Maharashtra" {...register('location')} />
                </FormField>
                <FormField id="org-size" label="Company Size" error={errors.size?.message}>
                  <Input placeholder="51-200 employees" {...register('size')} />
                </FormField>
                <FormField
                  id="org-owner"
                  label="Account Owner"
                  error={errors.accountOwner?.message}
                >
                  <Input placeholder="Rohan Deshmukh" {...register('accountOwner')} />
                </FormField>
              </div>
              <FormField id="org-notes" label="Notes" error={errors.notes?.message}>
                <Textarea
                  rows={3}
                  placeholder="Account strategy or background..."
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
                    <span>Create Organization</span>
                  )}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </header>

      <CrmSubNav />

      <div className="rounded-none border border-surface-border bg-surface-white p-4">
        <div className="max-w-md space-y-1.5">
          <Label htmlFor="orgs-search">Search Organizations</Label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-ink-muted"
              aria-hidden="true"
            />
            <Input
              id="orgs-search"
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search company, industry, location, owner..."
              className="pl-9"
            />
          </div>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={items}
        caption="CRM Organizations Directory"
        isLoading={organizationsQuery.isLoading}
        error={organizationsQuery.error}
        onRetry={() => organizationsQuery.refetch()}
        emptyTitle="No organizations found"
        emptyDescription="Create an organization or adjust your search query."
      />

      {!organizationsQuery.isLoading && !organizationsQuery.isError && pagination.totalItems > 0 ? (
        <Pagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          onPageChange={setPage}
        />
      ) : null}
    </div>
  );
}
