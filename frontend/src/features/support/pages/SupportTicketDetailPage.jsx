import * as React from 'react';
import { Link, useParams } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import {
  ArrowLeft,
  Eye,
  LifeBuoy,
  Loader2,
  Lock,
  MessageSquare,
  Send,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { useToast } from '@/components/feedback/ToastProvider';
import { FormField } from '@/components/forms/FormField';
import { Breadcrumbs } from '@/components/navigation/Breadcrumbs';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs';
import { Textarea } from '@/components/ui/Textarea';
import {
  useAssignSupportTicketMutation,
  usePostSupportMessageMutation,
  useSupportTicketDetail,
  useUpdateSupportTicketMetaMutation,
} from '@/features/support/hooks/useSupportQueries';
import {
  SUPPORT_TICKET_PRIORITIES,
  SUPPORT_TICKET_STATUSES,
  getSupportPriorityMeta,
  getSupportStatusMeta,
  supportAssignSchema,
  supportReplySchema,
  supportStatusPrioritySchema,
} from '@/features/support/schemas/supportSchemas';
import { API_CONTRACT_PENDING_CODE } from '@/features/support/services/supportService';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatDate } from '@/lib/utils/formatters';

const selectFieldClassName =
  'flex h-10 w-full rounded-md border border-surface-border bg-surface-white px-3 py-2 text-sm text-ink-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-surface-canvas disabled:opacity-60';

/**
 * Phase 9 Admin Support Ticket Detail Page (`/admin/support/:id`).
 * Strictly separates CLIENT_VISIBLE replies from INTERNAL_ONLY staff notes,
 * and gates staff assignment controls on backend capabilities.canAssign.
 */
export function SupportTicketDetailPage() {
  const { id } = useParams();
  const { toast } = useToast();

  const detailQuery = useSupportTicketDetail(id);
  const ticket = detailQuery.data?.item || null;
  const staffDirectory = detailQuery.data?.staffDirectory || ticket?.availableAssignees || [];
  const isContractPending = detailQuery.error?.code === API_CONTRACT_PENDING_CODE;

  useDocumentTitle(ticket?.subject ? `${ticket.ticketNumber} — Support` : 'Support Ticket Detail');

  const [activeChannelTab, setActiveChannelTab] = React.useState('client');
  const [clientReplyError, setClientReplyError] = React.useState('');
  const [internalNoteError, setInternalNoteError] = React.useState('');
  const [metaError, setMetaError] = React.useState('');
  const [assignError, setAssignError] = React.useState('');

  const clientReplyForm = useForm({
    resolver: zodResolver(supportReplySchema),
    defaultValues: {
      messageType: 'CLIENT_REPLY',
      message: '',
    },
  });

  const internalNoteForm = useForm({
    resolver: zodResolver(supportReplySchema),
    defaultValues: {
      messageType: 'INTERNAL_NOTE',
      message: '',
    },
  });

  const metaForm = useForm({
    resolver: zodResolver(supportStatusPrioritySchema),
    defaultValues: {
      status: ticket?.status || 'OPEN',
      priority: ticket?.priority || 'MEDIUM',
    },
  });

  const assignForm = useForm({
    resolver: zodResolver(supportAssignSchema),
    defaultValues: {
      assigneeId: ticket?.assigneeId || '',
      assignmentNote: '',
    },
  });

  React.useEffect(() => {
    if (!ticket) return;
    metaForm.reset({
      status: ticket.status,
      priority: ticket.priority,
    });
    assignForm.reset({
      assigneeId: ticket.assigneeId || '',
      assignmentNote: '',
    });
  }, [ticket, metaForm, assignForm]);

  const messageMutation = usePostSupportMessageMutation({
    onSuccess: (result, variables) => {
      if (variables.messageType === 'CLIENT_REPLY') {
        setClientReplyError('');
        clientReplyForm.reset({ messageType: 'CLIENT_REPLY', message: '' });
      } else {
        setInternalNoteError('');
        internalNoteForm.reset({ messageType: 'INTERNAL_NOTE', message: '' });
      }
      toast({
        title:
          variables.messageType === 'CLIENT_REPLY'
            ? 'Client-visible reply sent'
            : 'Internal staff note saved',
        description: result?.message,
        variant: 'success',
      });
    },
    onError: (err, variables) => {
      const msg = err?.message || 'Unable to save message.';
      if (variables?.messageType === 'CLIENT_REPLY') {
        setClientReplyError(msg);
        if (err?.fieldErrors?.message) {
          clientReplyForm.setError('message', {
            type: 'server',
            message: String(err.fieldErrors.message),
          });
        }
      } else {
        setInternalNoteError(msg);
        if (err?.fieldErrors?.message) {
          internalNoteForm.setError('message', {
            type: 'server',
            message: String(err.fieldErrors.message),
          });
        }
      }
    },
  });

  const metaMutation = useUpdateSupportTicketMetaMutation({
    onSuccess: (result) => {
      setMetaError('');
      toast({
        title: 'Ticket updated',
        description: result?.message || 'Status and priority saved.',
        variant: 'success',
      });
    },
    onError: (err) => {
      setMetaError(err?.message || 'Unable to update ticket status or priority.');
    },
  });

  const assignMutation = useAssignSupportTicketMutation({
    onSuccess: (result) => {
      setAssignError('');
      assignForm.setValue('assignmentNote', '');
      toast({
        title: 'Assignee updated',
        description: result?.message || 'Ticket assigned to staff member.',
        variant: 'success',
      });
    },
    onError: (err) => {
      setAssignError(err?.message || 'Unable to assign ticket.');
      if (err?.fieldErrors?.assigneeId) {
        assignForm.setError('assigneeId', {
          type: 'server',
          message: String(err.fieldErrors.assigneeId),
        });
      }
    },
  });

  const handleClientReplySubmit = clientReplyForm.handleSubmit((values) => {
    if (!ticket) return;
    setClientReplyError('');
    messageMutation.mutate({
      id: ticket.id,
      messageType: 'CLIENT_REPLY',
      message: values.message,
    });
  });

  const handleInternalNoteSubmit = internalNoteForm.handleSubmit((values) => {
    if (!ticket) return;
    setInternalNoteError('');
    messageMutation.mutate({
      id: ticket.id,
      messageType: 'INTERNAL_NOTE',
      message: values.message,
    });
  });

  const handleMetaSubmit = metaForm.handleSubmit((values) => {
    if (!ticket) return;
    setMetaError('');
    metaMutation.mutate({
      id: ticket.id,
      status: values.status,
      priority: values.priority,
    });
  });

  const handleAssignSubmit = assignForm.handleSubmit((values) => {
    if (!ticket) return;
    setAssignError('');
    assignMutation.mutate({
      id: ticket.id,
      assigneeId: values.assigneeId,
      assignmentNote: values.assignmentNote || '',
    });
  });

  if (detailQuery.isLoading) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Loading support ticket">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-36 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (detailQuery.error) {
    return (
      <div className="space-y-4">
        <Link
          to="/admin/support"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-blue hover:text-navy-800 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Support Tickets</span>
        </Link>
        <ErrorState
          title={
            isContractPending
              ? 'Admin Support Ticket API Contract Pending'
              : 'Unable to load support ticket'
          }
          description={detailQuery.error?.message}
          onRetry={() => detailQuery.refetch()}
        />
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="space-y-4">
        <Link
          to="/admin/support"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-blue hover:text-navy-800 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Support Tickets</span>
        </Link>
        <EmptyState
          icon={LifeBuoy}
          title="Support ticket not found"
          description="This support ticket does not exist or is no longer accessible."
        />
      </div>
    );
  }

  const statusMeta = getSupportStatusMeta(ticket.status);
  const priorityMeta = getSupportPriorityMeta(ticket.priority);
  const canReplyClient = Boolean(ticket.capabilities?.canReplyClient);
  const canAddInternalNote = Boolean(ticket.capabilities?.canAddInternalNote);
  const canAssign = Boolean(ticket.capabilities?.canAssign);
  const canUpdateStatus = Boolean(ticket.capabilities?.canUpdateStatus);
  const canUpdatePriority = Boolean(ticket.capabilities?.canUpdatePriority);
  const canUpdateMeta = canUpdateStatus || canUpdatePriority;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Breadcrumbs
          items={[
            { label: 'Admin', to: '/admin' },
            { label: 'Support Tickets', to: '/admin/support' },
            { label: ticket.ticketNumber },
          ]}
        />
        <Link
          to="/admin/support"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-blue hover:text-navy-800 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Support Tickets</span>
        </Link>
      </div>

      <Card>
        <CardHeader className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="neutral">{ticket.ticketNumber}</Badge>
            <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
            <Badge variant={priorityMeta.variant}>Priority: {priorityMeta.label}</Badge>
            <Badge variant="info" icon={UserCheck}>
              Assignee: {ticket.assigneeName || 'Unassigned'}
            </Badge>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-950">{ticket.subject}</h1>
          <CardDescription>
            {ticket.clientName}
            {ticket.contactName ? ` · Contact: ${ticket.contactName}` : ''}
            {ticket.projectName ? ` · Project: ${ticket.projectName}` : ''} · Opened{' '}
            {formatDate(ticket.createdAt)} · Updated {formatDate(ticket.updatedAt)}
          </CardDescription>
        </CardHeader>
        {ticket.description ? (
          <CardContent>
            <div className="rounded-none border border-surface-border bg-surface-canvas/60 p-4 text-sm text-ink-primary">
              {ticket.description}
            </div>
          </CardContent>
        ) : null}
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Tabs value={activeChannelTab} onValueChange={setActiveChannelTab} className="space-y-4">
            <TabsList aria-label="Separated ticket communication channels">
              <TabsTrigger value="client" className="gap-1.5">
                <Eye className="h-4 w-4" aria-hidden="true" />
                <span>Client Conversation ({ticket.clientMessages.length})</span>
              </TabsTrigger>
              <TabsTrigger value="internal" className="gap-1.5">
                <Lock className="h-4 w-4" aria-hidden="true" />
                <span>Internal Staff Notes ({ticket.internalNotes.length})</span>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="client" className="space-y-4">
              <Card className="border-brand-blue/30">
                <CardHeader className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardTitle className="text-base">Client-Visible Conversation</CardTitle>
                    <Badge variant="success" icon={Eye}>
                      Client-Visible
                    </Badge>
                  </div>
                  <CardDescription>
                    Messages exchanged with the client contact. Strictly separated from internal
                    staff notes.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Alert variant="warning" title="Client Visibility Warning">
                    Replies posted here are visible to the client in their portal (CLIENT_VISIBLE).
                    Do not include internal escalations, staff-only remarks, or pricing margins.
                  </Alert>

                  {ticket.clientMessages.length === 0 ? (
                    <EmptyState
                      icon={MessageSquare}
                      title="No client-visible replies yet"
                      description="No public replies have been exchanged with the client on this ticket."
                    />
                  ) : (
                    <ol className="space-y-3" aria-label="Client-visible conversation messages">
                      {ticket.clientMessages.map((msg) => {
                        const isClient = msg.authorRole === 'CLIENT';
                        return (
                          <li
                            key={msg.id}
                            className={`rounded-none border p-4 ${
                              isClient
                                ? 'border-brand-blue/25 bg-brand-blue/5'
                                : 'border-brand-teal/30 bg-brand-teal/5'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-semibold text-navy-950">
                                  {msg.authorName}
                                </span>
                                <Badge variant={isClient ? 'info' : 'accent'}>
                                  {isClient ? 'Client' : 'Friendship Staff'}
                                </Badge>
                                <Badge variant="success">Client-Visible</Badge>
                              </div>
                              <span className="text-ink-muted">
                                {formatDate(msg.createdAt, {
                                  dateStyle: 'medium',
                                  timeStyle: 'short',
                                })}
                              </span>
                            </div>
                            <p className="mt-2 whitespace-pre-wrap text-sm text-ink-primary">
                              {msg.message}
                            </p>
                          </li>
                        );
                      })}
                    </ol>
                  )}

                  <form
                    onSubmit={handleClientReplySubmit}
                    className="space-y-4 border-t border-surface-border pt-4"
                    noValidate
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-sm font-semibold text-navy-950">Client Reply Composer</h2>
                      <Badge variant="warning">Visible to Client</Badge>
                    </div>

                    {clientReplyError ? (
                      <Alert variant="error" title="Client Reply Failed">
                        {clientReplyError}
                      </Alert>
                    ) : null}

                    <FormField
                      id="client-reply-message"
                      label="Client-Visible Reply"
                      required
                      hint="Warning: This reply will be visible to the client in the Client Portal."
                      error={clientReplyForm.formState.errors.message?.message}
                    >
                      <Textarea
                        {...clientReplyForm.register('message')}
                        rows={4}
                        disabled={!canReplyClient || messageMutation.isPending}
                        placeholder={
                          canReplyClient
                            ? 'Write a client-facing update...'
                            : 'Client replies are disabled for this ticket.'
                        }
                      />
                    </FormField>

                    <div className="flex justify-end">
                      <Button
                        type="submit"
                        variant="primary"
                        disabled={!canReplyClient || messageMutation.isPending}
                      >
                        {messageMutation.isPending ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                            <span>Sending...</span>
                          </>
                        ) : (
                          <>
                            <Send className="h-4 w-4" aria-hidden="true" />
                            <span>Send Client Reply</span>
                          </>
                        )}
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="internal" className="space-y-4">
              <Card className="border-navy-800/35 bg-surface-canvas/40">
                <CardHeader className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardTitle className="text-base">Internal Staff Notes</CardTitle>
                    <Badge variant="internal" icon={Lock}>
                      Internal Only — Staff
                    </Badge>
                  </div>
                  <CardDescription>
                    Private operational notes, escalations, and engineering triage. Never shared
                    with clients.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Alert variant="info" title="Staff-Only Privacy Boundary">
                    Internal notes are marked INTERNAL_ONLY and are never displayed in the client
                    portal or client-visible thread.
                  </Alert>

                  {ticket.internalNotes.length === 0 ? (
                    <EmptyState
                      icon={Lock}
                      title="No internal staff notes yet"
                      description="Add an internal note to coordinate triage or escalations with staff."
                    />
                  ) : (
                    <ol className="space-y-3" aria-label="Internal staff notes">
                      {ticket.internalNotes.map((entry) => (
                        <li
                          key={entry.id}
                          className="rounded-none border border-navy-800/25 bg-surface-white p-4"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-navy-950">
                                {entry.authorName}
                              </span>
                              <Badge variant="neutral">{entry.authorRole}</Badge>
                              <Badge variant="internal" icon={Lock}>
                                Internal Only
                              </Badge>
                            </div>
                            <span className="text-ink-muted">
                              {formatDate(entry.createdAt, {
                                dateStyle: 'medium',
                                timeStyle: 'short',
                              })}
                            </span>
                          </div>
                          <p className="mt-2 whitespace-pre-wrap text-sm text-ink-primary">
                            {entry.note}
                          </p>
                        </li>
                      ))}
                    </ol>
                  )}

                  <form
                    onSubmit={handleInternalNoteSubmit}
                    className="space-y-4 border-t border-surface-border pt-4"
                    noValidate
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-sm font-semibold text-navy-950">
                        Internal Note Composer
                      </h2>
                      <Badge variant="internal" icon={Lock}>
                        Staff-Only
                      </Badge>
                    </div>

                    {internalNoteError ? (
                      <Alert variant="error" title="Internal Note Failed">
                        {internalNoteError}
                      </Alert>
                    ) : null}

                    <FormField
                      id="internal-note-message"
                      label="Internal Staff Note"
                      required
                      hint="Staff-only: this note is never visible to the client."
                      error={internalNoteForm.formState.errors.message?.message}
                    >
                      <Textarea
                        {...internalNoteForm.register('message')}
                        rows={4}
                        disabled={!canAddInternalNote || messageMutation.isPending}
                        placeholder={
                          canAddInternalNote
                            ? 'Record internal triage, escalation context, or engineering notes...'
                            : 'Internal notes are disabled for this ticket.'
                        }
                      />
                    </FormField>

                    <div className="flex justify-end">
                      <Button
                        type="submit"
                        variant="secondary"
                        disabled={!canAddInternalNote || messageMutation.isPending}
                      >
                        {messageMutation.isPending ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                            <span>Saving...</span>
                          </>
                        ) : (
                          <>
                            <Lock className="h-4 w-4" aria-hidden="true" />
                            <span>Save Internal Note</span>
                          </>
                        )}
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        <aside className="space-y-6" aria-label="Ticket triage and assignment controls">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Status & Priority</CardTitle>
              <CardDescription>
                Update workflow state and SLA priority as permitted by backend capabilities.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleMetaSubmit} className="space-y-4" noValidate>
                {metaError ? (
                  <Alert variant="error" title="Update Failed">
                    {metaError}
                  </Alert>
                ) : null}

                <FormField
                  id="ticket-status-select"
                  label="Ticket Status"
                  error={metaForm.formState.errors.status?.message}
                >
                  <select
                    {...metaForm.register('status')}
                    disabled={!canUpdateStatus || metaMutation.isPending}
                    className={selectFieldClassName}
                  >
                    {SUPPORT_TICKET_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {getSupportStatusMeta(st).label}
                      </option>
                    ))}
                  </select>
                </FormField>

                <FormField
                  id="ticket-priority-select"
                  label="Ticket Priority"
                  error={metaForm.formState.errors.priority?.message}
                >
                  <select
                    {...metaForm.register('priority')}
                    disabled={!canUpdatePriority || metaMutation.isPending}
                    className={selectFieldClassName}
                  >
                    {SUPPORT_TICKET_PRIORITIES.map((pr) => (
                      <option key={pr} value={pr}>
                        {getSupportPriorityMeta(pr).label}
                      </option>
                    ))}
                  </select>
                </FormField>

                <Button
                  type="submit"
                  variant="primary"
                  className="w-full"
                  disabled={!canUpdateMeta || metaMutation.isPending}
                >
                  {metaMutation.isPending ? 'Saving...' : 'Update Status & Priority'}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Staff Assignment</CardTitle>
              <CardDescription>
                Current owner: {ticket.assigneeName || 'Unassigned'}
                {ticket.assigneeRole ? ` (${ticket.assigneeRole})` : ''}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {canAssign ? (
                <form onSubmit={handleAssignSubmit} className="space-y-4" noValidate>
                  {assignError ? (
                    <Alert variant="error" title="Assignment Failed">
                      {assignError}
                    </Alert>
                  ) : null}

                  <FormField
                    id="ticket-assignee-select"
                    label="Assign Staff Member"
                    required
                    error={assignForm.formState.errors.assigneeId?.message}
                  >
                    <select
                      {...assignForm.register('assigneeId')}
                      disabled={assignMutation.isPending}
                      className={selectFieldClassName}
                    >
                      <option value="">Select staff member...</option>
                      {staffDirectory.map((member) => (
                        <option key={member.id} value={member.id}>
                          {member.name} ({member.role})
                        </option>
                      ))}
                    </select>
                  </FormField>

                  <FormField
                    id="ticket-assignment-note"
                    label="Internal Assignment Note (Optional)"
                    hint="Recorded as an internal staff note only."
                    error={assignForm.formState.errors.assignmentNote?.message}
                  >
                    <Input
                      {...assignForm.register('assignmentNote')}
                      disabled={assignMutation.isPending}
                      placeholder="Handoff context for assignee..."
                    />
                  </FormField>

                  <Button
                    type="submit"
                    variant="outline"
                    className="w-full"
                    disabled={assignMutation.isPending}
                  >
                    <UserCheck className="h-4 w-4" aria-hidden="true" />
                    <span>{assignMutation.isPending ? 'Assigning...' : 'Assign Staff Member'}</span>
                  </Button>
                </form>
              ) : (
                <Alert variant="warning" title="Assignment Restricted">
                  <div className="flex items-start gap-2">
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      Staff assignment controls are disabled for your current role or ticket
                      permissions (<code>capabilities.canAssign</code> required).
                    </span>
                  </div>
                </Alert>
              )}
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
