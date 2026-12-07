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
  useContactsList,
  useCreateContactMutation,
  useDeleteContactMutation,
} from '@/features/crm/hooks/useCrmQueries';
import { contactSchema } from '@/features/crm/schemas/crmSchemas';
import { DEFAULT_CRM_PAGE_SIZE } from '@/features/crm/services/crmService';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function ContactsDirectoryPage() {
  useDocumentTitle('CRM Contacts');
  const { toast } = useToast();
  const [search, setSearch] = React.useState('');
  const [page, setPage] = React.useState(1);
  const [createOpen, setCreateOpen] = React.useState(false);

  const contactsQuery = useContactsList({
    search: search.trim(),
    page,
    pageSize: DEFAULT_CRM_PAGE_SIZE,
  });

  const createMutation = useCreateContactMutation();
  const deleteContactMutation = useDeleteContactMutation();
  const data = contactsQuery.data;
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
    resolver: zodResolver(contactSchema),
    defaultValues: {
      fullName: '',
      email: '',
      phone: '',
      jobTitle: '',
      organizationId: '',
      organizationName: '',
      notes: '',
    },
  });

  const onCreateContact = async (values) => {
    try {
      await createMutation.mutateAsync(values);
      toast({
        title: 'Contact created',
        description: `${values.fullName} added to Contacts.`,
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
        title: 'Unable to create contact',
        description: err?.message || 'Check your inputs and try again.',
        variant: 'error',
      });
    }
  };

  const columns = [
    {
      key: 'fullName',
      header: 'Contact',
      render: (row) => (
        <div className="space-y-0.5">
          <Link
            to={`/admin/crm/contacts/${row.id}`}
            className="font-semibold text-navy-950 hover:text-brand-blue hover:underline"
          >
            {row.fullName}
          </Link>
          <p className="text-xs text-ink-muted">{row.jobTitle || 'Stakeholder'}</p>
        </div>
      ),
    },
    {
      key: 'organizationName',
      header: 'Organization',
      render: (row) =>
        row.organizationId ? (
          <Link
            to={`/admin/crm/organizations/${row.organizationId}`}
            className="text-sm font-medium text-brand-blue hover:underline"
          >
            {row.organizationName || row.organizationId}
          </Link>
        ) : (
          <span className="text-sm text-ink-muted">{row.organizationName || '—'}</span>
        ),
    },
    {
      key: 'email',
      header: 'Email',
      render: (row) => <span className="text-sm">{row.email || '—'}</span>,
    },
    {
      key: 'phone',
      header: 'Phone',
      render: (row) => <span className="text-sm text-ink-muted">{row.phone || '—'}</span>,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link to={`/admin/crm/contacts/${row.id}`}>
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Profile</span>
            </Link>
          </Button>
          <SuperAdminDeleteButton
            entityLabel="contact"
            itemName={row.fullName || row.email}
            onConfirm={() => deleteContactMutation.mutateAsync(row.id)}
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
            <Badge variant="internal">Stakeholder Directory</Badge>
          </div>
          <h1 className="type-page-title">Contacts</h1>
          <p className="text-sm text-ink-muted">
            Searchable directory of client stakeholders linked to organizations and activities.
          </p>
        </div>

        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button variant="primary" size="sm" disabled={!capabilities.canCreate}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>New Contact</span>
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Contact</DialogTitle>
              <DialogDescription>Add a stakeholder contact to the CRM directory.</DialogDescription>
            </DialogHeader>
            <form noValidate onSubmit={handleSubmit(onCreateContact)} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <FormField
                  id="contact-fullName"
                  label="Full Name"
                  required
                  error={errors.fullName?.message}
                >
                  <Input placeholder="Vikram Patwardhan" {...register('fullName')} />
                </FormField>
                <FormField id="contact-email" label="Email" required error={errors.email?.message}>
                  <Input type="email" placeholder="name@company.com" {...register('email')} />
                </FormField>
                <FormField id="contact-phone" label="Phone" error={errors.phone?.message}>
                  <Input placeholder="+91 98XXXXXXXX" {...register('phone')} />
                </FormField>
                <FormField id="contact-title" label="Job Title" error={errors.jobTitle?.message}>
                  <Input placeholder="VP Engineering" {...register('jobTitle')} />
                </FormField>
              </div>
              <FormField
                id="contact-org"
                label="Organization Name"
                error={errors.organizationName?.message}
              >
                <Input placeholder="Sahyadri FinTech Solutions" {...register('organizationName')} />
              </FormField>
              <FormField id="contact-notes" label="Notes" error={errors.notes?.message}>
                <Textarea rows={3} placeholder="Stakeholder context..." {...register('notes')} />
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
                    <span>Create Contact</span>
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
          <Label htmlFor="contacts-search">Search Contacts</Label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-ink-muted"
              aria-hidden="true"
            />
            <Input
              id="contacts-search"
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, email, role, organization..."
              className="pl-9"
            />
          </div>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={items}
        caption="CRM Contacts Directory"
        isLoading={contactsQuery.isLoading}
        error={contactsQuery.error}
        onRetry={() => contactsQuery.refetch()}
        emptyTitle="No contacts found"
        emptyDescription="Add a contact or adjust your search query."
      />

      {!contactsQuery.isLoading && !contactsQuery.isError && pagination.totalItems > 0 ? (
        <Pagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          onPageChange={setPage}
        />
      ) : null}
    </div>
  );
}
