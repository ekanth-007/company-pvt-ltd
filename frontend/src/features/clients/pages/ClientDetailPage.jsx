import * as React from 'react';
import { Link, useParams } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { Controller, useForm } from 'react-hook-form';
import {
  ArrowLeft,
  Briefcase,
  Building2,
  FileSignature,
  FolderKanban,
  Globe,
  Loader2,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  ReceiptText,
  UserCheck,
  Users,
} from 'lucide-react';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { SuperAdminDeleteButton } from '@/components/feedback/SuperAdminDeleteButton';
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
import { Skeleton } from '@/components/ui/Skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs';
import { Textarea } from '@/components/ui/Textarea';
import { ContractMetadataViewer } from '@/features/clients/components/ContractMetadataViewer';
import {
  useAddClientContactMutation,
  useClientContacts,
  useClientContracts,
  useClientDetail,
  useContractMetadata,
  useDeleteContractMutation,
  useUpdateClientMutation,
} from '@/features/clients/hooks/useClientQueries';
import {
  CLIENT_STATUSES,
  CLIENT_STATUS_LABELS,
  CLIENT_STATUS_VARIANTS,
  CONTRACT_STATUS_LABELS,
  CONTRACT_STATUS_VARIANTS,
  PAYMENT_STATUS_LABELS,
  PAYMENT_STATUS_VARIANTS,
  clientContactSchema,
  clientSchema,
} from '@/features/clients/schemas/clientSchemas';
import { useOptionalAuth } from '@/features/auth/hooks/useAuth';
import { http } from '@/services/api/http';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatCurrencyDisplay, formatDate } from '@/lib/utils/formatters';

function RelationshipSummaryCards({ summary, contactsCount, quotationsCount, projectsCount }) {
  const currency = summary.currency || 'INR';
  const paymentLabel =
    PAYMENT_STATUS_LABELS[summary.paymentStatus] || summary.paymentStatus || 'Unspecified';
  const paymentVariant = PAYMENT_STATUS_VARIANTS[summary.paymentStatus] || 'neutral';

  return (
    <section
      aria-label="Client relationship summary"
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      <Card>
        <CardHeader className="pb-2">
          <CardDescription className="flex items-center justify-between text-xs font-semibold font-mono">
            <span>Active Contracts</span>
            <FileSignature className="h-4 w-4 text-brand-blue" aria-hidden="true" />
          </CardDescription>
          <CardTitle className="text-2xl">{summary.activeContractsCount ?? 0}</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-xs text-ink-muted">
            Contract Value:{' '}
            <span className="font-semibold text-navy-950">
              {formatCurrencyDisplay(summary.totalContractValue, currency)}
            </span>
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardDescription className="flex items-center justify-between text-xs font-semibold font-mono">
            <span>Account Balance (Server)</span>
            <ReceiptText className="h-4 w-4 text-brand-cyan" aria-hidden="true" />
          </CardDescription>
          <CardTitle className="text-2xl">
            {formatCurrencyDisplay(summary.outstandingBalance, currency)}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Badge variant={paymentVariant}>{paymentLabel}</Badge>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardDescription className="flex items-center justify-between text-xs font-semibold font-mono">
            <span>Billed Total (Server)</span>
            <Briefcase className="h-4 w-4 text-brand-teal" aria-hidden="true" />
          </CardDescription>
          <CardTitle className="text-2xl">
            {formatCurrencyDisplay(summary.billedTotal, currency)}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-xs text-ink-muted">Settlement currency: {currency}</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardDescription className="flex items-center justify-between text-xs font-semibold font-mono">
            <span>Relationship Scope</span>
            <UserCheck className="h-4 w-4 text-navy-800" aria-hidden="true" />
          </CardDescription>
          <CardTitle className="text-2xl">{contactsCount} Contacts</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-xs text-ink-muted">
            {quotationsCount} Quotations · {projectsCount} Projects
          </p>
          {summary.primaryContactName ? (
            <p className="mt-1 truncate text-xs font-medium text-navy-950">
              Primary: {summary.primaryContactName}
            </p>
          ) : null}
        </CardContent>
      </Card>
    </section>
  );
}

/**
 * Admin client detail page with organization summary, relationship cards,
 * Contacts tab + add-contact dialog, Contracts & Documents viewer, and linked Quotations/Projects.
 */
export function ClientDetailPage() {
  const { id } = useParams();
  const { toast } = useToast();
  useDocumentTitle('Client Detail');

  const [editOpen, setEditOpen] = React.useState(false);
  const [addContactOpen, setAddContactOpen] = React.useState(false);
  const [selectedContractId, setSelectedContractId] = React.useState(null);

  const detailQuery = useClientDetail(id);
  const client = detailQuery.data?.item;
  const capabilities = detailQuery.data?.capabilities || {};

  const contactsQuery = useClientContacts(id, {}, { enabled: Boolean(client) });
  const contractsQuery = useClientContracts(id, {}, { enabled: Boolean(client) });
  const deleteContractMutation = useDeleteContractMutation();

  const contractsList = React.useMemo(
    () => contractsQuery.data?.items || client?.contracts || [],
    [contractsQuery.data?.items, client?.contracts]
  );

  React.useEffect(() => {
    if (contractsList.length === 0) {
      setSelectedContractId(null);
      return;
    }
    const stillExists = contractsList.some((entry) => entry.id === selectedContractId);
    if (!stillExists) {
      setSelectedContractId(contractsList[0].id);
    }
  }, [contractsList, selectedContractId]);

  const contractMetadataQuery = useContractMetadata(selectedContractId, {
    enabled: Boolean(selectedContractId),
  });

  const updateClientMutation = useUpdateClientMutation();
  const addContactMutation = useAddClientContactMutation();

  const editForm = useForm({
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

  React.useEffect(() => {
    if (client) {
      editForm.reset({
        name: client.name || '',
        industry: client.industry || '',
        status: client.status || 'ACTIVE',
        website: client.website || '',
        location: client.location || '',
        accountOwner: client.accountOwner || '',
        billingEmail: client.billingEmail || '',
        taxId: client.taxId || '',
        notes: client.notes || '',
      });
    }
  }, [client, editForm]);

  const contactForm = useForm({
    resolver: zodResolver(clientContactSchema),
    defaultValues: {
      fullName: '',
      email: '',
      phone: '',
      jobTitle: '',
      department: '',
      userId: '',
      isPrimary: false,
      notes: '',
    },
  });

  const auth = useOptionalAuth();
  const canReadUsers = React.useMemo(() => {
    const user = auth?.user;
    if (!user) return false;
    const perms = Array.isArray(user.permissions) ? user.permissions : [];
    const role = String(user.role || '').toUpperCase();
    return perms.includes('*') || perms.includes('users:read') || ['SUPER_ADMIN', 'ADMIN'].includes(role);
  }, [auth?.user]);

  const clientUsersQuery = useQuery({
    queryKey: ['clients', 'portal-users-selection'],
    queryFn: async () => {
      try {
        const { data } = await http.get('/admin/users', { params: { role: 'CLIENT', page: 1, pageSize: 100 } });
        return Array.isArray(data?.items) ? data.items : [];
      } catch {
        return [];
      }
    },
    enabled: Boolean(addContactOpen && canReadUsers),
  });
  const clientUserOptions = clientUsersQuery.data || [];

  const onUpdateClient = async (values) => {
    try {
      await updateClientMutation.mutateAsync({ id, payload: values });
      toast({
        title: 'Client updated',
        description: 'Client organization profile saved.',
        variant: 'success',
      });
      setEditOpen(false);
    } catch (err) {
      if (err?.fieldErrors && typeof err.fieldErrors === 'object') {
        for (const [field, message] of Object.entries(err.fieldErrors)) {
          if (message) editForm.setError(field, { type: 'server', message: String(message) });
        }
      }
      toast({
        title: 'Update failed',
        description: err?.message || 'Unable to update client organization.',
        variant: 'error',
      });
    }
  };

  const onAddContact = async (values) => {
    try {
      const payload = {
        ...values,
        userId: values.userId ? Number(values.userId) : undefined,
      };
      await addContactMutation.mutateAsync({ clientId: id, payload });
      toast({
        title: 'Contact added',
        description: `${values.fullName} added to ${client?.name || 'client'}.`,
        variant: 'success',
      });
      contactForm.reset();
      setAddContactOpen(false);
    } catch (err) {
      if (err?.fieldErrors && typeof err.fieldErrors === 'object') {
        for (const [field, message] of Object.entries(err.fieldErrors)) {
          if (message) contactForm.setError(field, { type: 'server', message: String(message) });
        }
      }
      toast({
        title: 'Unable to add contact',
        description: err?.message || 'Check your contact details and try again.',
        variant: 'error',
      });
    }
  };

  if (detailQuery.isLoading) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading client profile">
        <Skeleton className="h-9 w-40" />
        <Skeleton className="h-36 w-full" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
      </div>
    );
  }

  if (detailQuery.isError) {
    return (
      <div className="space-y-6">
        <Button variant="outline" size="sm" asChild>
          <Link to="/admin/clients">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Clients</span>
          </Link>
        </Button>
        <ErrorState
          title={
            detailQuery.error?.code === 'API_CONTRACT_PENDING'
              ? 'Clients API Contract Pending'
              : 'Unable to load client'
          }
          description={detailQuery.error?.message}
          onRetry={() => detailQuery.refetch()}
        />
      </div>
    );
  }

  const contacts = contactsQuery.data?.items || client.contacts || [];
  const linkedQuotations = client.linkedQuotations || [];
  const linkedProjects = client.linkedProjects || [];
  const relationshipSummary =
    client.relationshipSummary || detailQuery.data?.relationshipSummary || {};
  const activeContract =
    contractMetadataQuery.data?.item ||
    contractsList.find((c) => c.id === selectedContractId) ||
    null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="outline" size="sm" asChild>
          <Link to="/admin/clients">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Clients</span>
          </Link>
        </Button>

        <Dialog open={editOpen} onOpenChange={setEditOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" size="sm" disabled={!capabilities.canUpdate}>
              <Pencil className="h-4 w-4" aria-hidden="true" />
              <span>Edit Organization</span>
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-xl">
            <DialogHeader>
              <DialogTitle>Edit Client Organization</DialogTitle>
              <DialogDescription>
                Update organization details and billing contact metadata.
              </DialogDescription>
            </DialogHeader>
            <form noValidate onSubmit={editForm.handleSubmit(onUpdateClient)} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <FormField
                  id="edit-client-name"
                  label="Client Name"
                  required
                  error={editForm.formState.errors.name?.message}
                >
                  <Input {...editForm.register('name')} />
                </FormField>
                <FormField
                  id="edit-client-industry"
                  label="Industry"
                  required
                  error={editForm.formState.errors.industry?.message}
                >
                  <Input {...editForm.register('industry')} />
                </FormField>
                <FormField
                  id="edit-client-status"
                  label="Account Status"
                  error={editForm.formState.errors.status?.message}
                >
                  <Controller
                    control={editForm.control}
                    name="status"
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger aria-label="Edit client status">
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
                  id="edit-client-owner"
                  label="Account Manager"
                  error={editForm.formState.errors.accountOwner?.message}
                >
                  <Input {...editForm.register('accountOwner')} />
                </FormField>
                <FormField
                  id="edit-client-location"
                  label="Location"
                  error={editForm.formState.errors.location?.message}
                >
                  <Input {...editForm.register('location')} />
                </FormField>
                <FormField
                  id="edit-client-website"
                  label="Website"
                  error={editForm.formState.errors.website?.message}
                >
                  <Input {...editForm.register('website')} />
                </FormField>
                <FormField
                  id="edit-client-billing-email"
                  label="Billing Email"
                  error={editForm.formState.errors.billingEmail?.message}
                >
                  <Input type="email" {...editForm.register('billingEmail')} />
                </FormField>
                <FormField
                  id="edit-client-tax-id"
                  label="GST / Tax ID"
                  error={editForm.formState.errors.taxId?.message}
                >
                  <Input {...editForm.register('taxId')} />
                </FormField>
              </div>
              <FormField
                id="edit-client-notes"
                label="Account Notes"
                error={editForm.formState.errors.notes?.message}
              >
                <Textarea rows={3} {...editForm.register('notes')} />
              </FormField>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditOpen(false)}
                  disabled={updateClientMutation.isPending}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" disabled={updateClientMutation.isPending}>
                  {updateClientMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>Save Changes</span>
                  )}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <header className="space-y-3 rounded-none border border-surface-border border-t-2 border-t-navy-950 bg-surface-white p-5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="neutral">
            <Building2 className="h-3 w-3" aria-hidden="true" />
            <span>{client.clientCode || client.id}</span>
          </Badge>
          <Badge variant={CLIENT_STATUS_VARIANTS[client.status] || 'neutral'}>
            {CLIENT_STATUS_LABELS[client.status] || client.status || 'Active'}
          </Badge>
          {client.industry ? <Badge variant="accent">{client.industry}</Badge> : null}
        </div>

        <h1 className="type-page-title">{client.name}</h1>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-4 w-4" aria-hidden="true" />
            <span>{client.location || 'Location unspecified'}</span>
          </span>
          {client.website ? (
            <span className="inline-flex items-center gap-1.5">
              <Globe className="h-4 w-4" aria-hidden="true" />
              <span>{client.website}</span>
            </span>
          ) : null}
          {client.billingEmail ? (
            <span className="inline-flex items-center gap-1.5">
              <Mail className="h-4 w-4" aria-hidden="true" />
              <span>Billing: {client.billingEmail}</span>
            </span>
          ) : null}
          <span>Account Manager: {client.accountOwner || 'Unassigned'}</span>
          {client.taxId ? <span>GST/Tax ID: {client.taxId}</span> : null}
        </div>

        {client.notes ? <p className="text-sm text-ink-muted">{client.notes}</p> : null}
      </header>

      <RelationshipSummaryCards
        summary={relationshipSummary}
        contactsCount={contacts.length}
        quotationsCount={linkedQuotations.length}
        projectsCount={linkedProjects.length}
      />

      <Tabs defaultValue="contacts">
        <TabsList>
          <TabsTrigger value="contacts">
            <Users className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            <span>Contacts ({contacts.length})</span>
          </TabsTrigger>
          <TabsTrigger value="contracts">
            <FileSignature className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            <span>Contracts &amp; Documents ({contractsList.length})</span>
          </TabsTrigger>
          <TabsTrigger value="linked">
            <FolderKanban className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            <span>
              Linked Quotations &amp; Projects ({linkedQuotations.length + linkedProjects.length})
            </span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="contacts" className="space-y-4">
          <Card>
            <CardHeader className="gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="text-base">Client Contacts</CardTitle>
                <CardDescription>
                  Authorized executive, technical, and billing stakeholders for this account.
                </CardDescription>
              </div>

              <Dialog open={addContactOpen} onOpenChange={setAddContactOpen}>
                <DialogTrigger asChild>
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={!capabilities.canAddContact && !capabilities.canUpdate}
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>Add Contact</span>
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add Client Contact</DialogTitle>
                    <DialogDescription>
                      Register a stakeholder contact for {client.name}.
                    </DialogDescription>
                  </DialogHeader>
                  <form
                    noValidate
                    onSubmit={contactForm.handleSubmit(onAddContact)}
                    className="space-y-4"
                  >
                    <div className="grid gap-3 sm:grid-cols-2">
                      {clientUserOptions.length > 0 ? (
                        <div className="sm:col-span-2">
                          <FormField
                            id="contact-user-id"
                            label="Link Client Portal User (Optional)"
                            error={contactForm.formState.errors.userId?.message}
                          >
                            <select
                              id="contact-user-id"
                              className="flex h-10 w-full rounded-md border border-surface-border bg-surface-white px-3 py-2 text-sm text-ink-primary"
                              value={contactForm.watch('userId') || ''}
                              onChange={(e) => {
                                const selectedId = e.target.value;
                                contactForm.setValue('userId', selectedId);
                                const picked = clientUserOptions.find((u) => String(u.id) === selectedId);
                                if (picked) {
                                  if (!contactForm.getValues('fullName')) {
                                    contactForm.setValue('fullName', picked.name || picked.fullName || '');
                                  }
                                  if (!contactForm.getValues('email')) {
                                    contactForm.setValue('email', picked.email || '');
                                  }
                                }
                              }}
                            >
                              <option value="">None (match automatically by email)</option>
                              {clientUserOptions.map((u) => (
                                <option key={u.id} value={String(u.id)}>
                                  {u.name || u.fullName} ({u.email})
                                </option>
                              ))}
                            </select>
                          </FormField>
                        </div>
                      ) : null}
                      <FormField
                        id="contact-full-name"
                        label="Full Name"
                        required
                        error={contactForm.formState.errors.fullName?.message}
                      >
                        <Input
                          placeholder="Anjali Deshpande"
                          {...contactForm.register('fullName')}
                        />
                      </FormField>
                      <FormField
                        id="contact-email"
                        label="Work Email"
                        required
                        error={contactForm.formState.errors.email?.message}
                      >
                        <Input
                          type="email"
                          placeholder="anjali@example.in"
                          {...contactForm.register('email')}
                        />
                      </FormField>
                      <FormField
                        id="contact-phone"
                        label="Phone"
                        error={contactForm.formState.errors.phone?.message}
                      >
                        <Input placeholder="+91 98220 55443" {...contactForm.register('phone')} />
                      </FormField>
                      <FormField
                        id="contact-role"
                        label="Role / Job Title"
                        error={contactForm.formState.errors.jobTitle?.message}
                      >
                        <Input
                          placeholder="Director of Engineering"
                          {...contactForm.register('jobTitle')}
                        />
                      </FormField>
                      <FormField
                        id="contact-department"
                        label="Department"
                        error={contactForm.formState.errors.department?.message}
                      >
                        <Input placeholder="Engineering" {...contactForm.register('department')} />
                      </FormField>
                      <div className="flex items-center gap-2 pt-6">
                        <input
                          id="contact-is-primary"
                          type="checkbox"
                          className="h-4 w-4 rounded border-surface-border text-brand-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
                          {...contactForm.register('isPrimary')}
                        />
                        <Label htmlFor="contact-is-primary">Primary Contact</Label>
                      </div>
                    </div>
                    <FormField
                      id="contact-notes"
                      label="Notes"
                      error={contactForm.formState.errors.notes?.message}
                    >
                      <Textarea
                        rows={2}
                        placeholder="Communication preferences or escalation role..."
                        {...contactForm.register('notes')}
                      />
                    </FormField>
                    <DialogFooter>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setAddContactOpen(false)}
                        disabled={addContactMutation.isPending}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        variant="primary"
                        disabled={addContactMutation.isPending}
                      >
                        {addContactMutation.isPending ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                            <span>Adding...</span>
                          </>
                        ) : (
                          <span>Save Contact</span>
                        )}
                      </Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>
            </CardHeader>

            <CardContent>
              {contactsQuery.isLoading ? (
                <div className="space-y-2.5" aria-busy="true">
                  <Skeleton className="h-16 w-full" />
                  <Skeleton className="h-16 w-full" />
                </div>
              ) : contactsQuery.isError ? (
                <ErrorState
                  title="Unable to load contacts"
                  description={contactsQuery.error?.message}
                  onRetry={() => contactsQuery.refetch()}
                />
              ) : contacts.length === 0 ? (
                <EmptyState
                  icon={Users}
                  title="No client contacts yet"
                  description="Add the primary technical or billing contact for this client organization."
                />
              ) : (
                <ul className="space-y-3">
                  {contacts.map((contact) => (
                    <li
                      key={contact.id}
                      className="flex flex-col gap-2 rounded-none border border-surface-border p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold text-navy-950">{contact.fullName}</p>
                          {contact.isPrimary ? (
                            <Badge variant="success">Primary Contact</Badge>
                          ) : null}
                          {contact.department ? (
                            <Badge variant="neutral">{contact.department}</Badge>
                          ) : null}
                        </div>
                        <p className="text-xs text-ink-muted">
                          {contact.jobTitle || 'Stakeholder'}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-muted">
                          <span className="inline-flex items-center gap-1">
                            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{contact.email}</span>
                          </span>
                          {contact.phone ? (
                            <span className="inline-flex items-center gap-1">
                              <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>{contact.phone}</span>
                            </span>
                          ) : null}
                        </div>
                        {contact.notes ? (
                          <p className="text-xs text-ink-muted">{contact.notes}</p>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="contracts" className="space-y-4">
          {contractsQuery.isLoading ? (
            <div className="space-y-3" aria-busy="true" aria-label="Loading contracts">
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-48 w-full" />
            </div>
          ) : contractsQuery.isError ? (
            <ErrorState
              title={
                contractsQuery.error?.code === 'API_CONTRACT_PENDING'
                  ? 'Contracts API Contract Pending'
                  : 'Unable to load contracts'
              }
              description={contractsQuery.error?.message}
              onRetry={() => contractsQuery.refetch()}
            />
          ) : contractsList.length === 0 ? (
            <EmptyState
              icon={FileSignature}
              title="No contracts on file"
              description="Executed MSAs, SOWs, and addenda linked to this client will appear here."
            />
          ) : (
            <div className="grid gap-6 lg:grid-cols-3">
              <Card className="lg:col-span-1">
                <CardHeader>
                  <CardTitle className="text-base">Agreements</CardTitle>
                  <CardDescription>
                    Select a contract to inspect metadata and authorized documents.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2.5">
                    {contractsList.map((contract) => {
                      const isSelected = contract.id === selectedContractId;
                      return (
                        <li key={contract.id}>
                          <button
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => setSelectedContractId(contract.id)}
                            className={`w-full rounded-none border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue ${
                              isSelected
                                ? 'border-brand-blue bg-brand-blue/5'
                                : 'border-surface-border bg-surface-white hover:bg-surface-canvas'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-ink-muted">
                                {contract.contractNumber || contract.id}
                              </span>
                              <Badge
                                variant={CONTRACT_STATUS_VARIANTS[contract.status] || 'neutral'}
                              >
                                {CONTRACT_STATUS_LABELS[contract.status] || contract.status}
                              </Badge>
                            </div>
                            <p className="mt-1 text-sm font-semibold text-navy-950">
                              {contract.title}
                            </p>
                            <p className="mt-1 text-xs text-ink-muted">
                              {formatDate(contract.effectiveDate)} —{' '}
                              {formatDate(contract.expiryDate)}
                            </p>
                            <p className="mt-1 text-xs font-medium text-navy-950">
                              {formatCurrencyDisplay(
                                contract.contractValue,
                                contract.currency || 'INR'
                              )}
                            </p>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </CardContent>
              </Card>

              <div className="lg:col-span-2 space-y-3">
                <ContractMetadataViewer
                  contract={activeContract}
                  isLoading={contractMetadataQuery.isLoading && !activeContract}
                  error={
                    contractMetadataQuery.error && !activeContract
                      ? contractMetadataQuery.error
                      : null
                  }
                  onRetry={() => contractMetadataQuery.refetch()}
                />
                {activeContract ? (
                  <div className="flex justify-end">
                    <SuperAdminDeleteButton
                      entityLabel="contract"
                      itemName={activeContract.contractNumber || activeContract.title}
                      onConfirm={() => deleteContractMutation.mutateAsync(activeContract.id)}
                    />
                  </div>
                ) : null}
              </div>
            </div>
          )}
        </TabsContent>

        <TabsContent value="linked" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Linked Quotations</CardTitle>
                <CardDescription>
                  Sales quotations associated with this client (server-returned totals).
                </CardDescription>
              </CardHeader>
              <CardContent>
                {linkedQuotations.length === 0 ? (
                  <EmptyState
                    icon={ReceiptText}
                    title="No linked quotations"
                    description="Quotations issued to this client will appear here."
                  />
                ) : (
                  <ul className="space-y-2.5">
                    {linkedQuotations.map((quote) => (
                      <li
                        key={quote.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-none border border-surface-border p-3"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-semibold text-ink-muted">
                              {quote.quotationNumber || quote.id}
                            </span>
                            <Badge variant="info">{quote.status}</Badge>
                          </div>
                          <p className="text-sm font-semibold text-navy-950">{quote.title}</p>
                          <p className="text-xs text-ink-muted">
                            Total:{' '}
                            <span className="font-semibold text-navy-950">
                              {formatCurrencyDisplay(quote.grandTotal, quote.currency || 'INR')}
                            </span>{' '}
                            · Valid until {formatDate(quote.validUntil)}
                          </p>
                        </div>
                        <Button variant="outline" size="sm" asChild>
                          <Link to={`/admin/sales/quotations/${quote.id}`}>View Quote</Link>
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Linked Projects</CardTitle>
                <CardDescription>
                  Active and planned delivery engagements for this client organization.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {linkedProjects.length === 0 ? (
                  <EmptyState
                    icon={FolderKanban}
                    title="No linked projects"
                    description="Delivery projects scoped for this client will appear here."
                  />
                ) : (
                  <ul className="space-y-2.5">
                    {linkedProjects.map((project) => (
                      <li
                        key={project.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-none border border-surface-border p-3"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-semibold text-ink-muted">
                              {project.code || project.id}
                            </span>
                            <Badge variant="info">{project.status}</Badge>
                          </div>
                          <p className="text-sm font-semibold text-navy-950">{project.name}</p>
                          <p className="text-xs text-ink-muted">
                            PM: {project.projectManager || 'Unassigned'} · Target:{' '}
                            {formatDate(project.targetEndDate)}
                          </p>
                        </div>
                        <Button variant="outline" size="sm" asChild>
                          <Link to={`/admin/projects/${project.id}`}>Open Project</Link>
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
