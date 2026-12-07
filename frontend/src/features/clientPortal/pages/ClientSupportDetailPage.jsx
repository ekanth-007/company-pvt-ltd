import * as React from 'react';
import { Link, useParams } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { ArrowLeft, LifeBuoy, Loader2, Send, ShieldCheck } from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { useToast } from '@/components/feedback/ToastProvider';
import { FormField } from '@/components/forms/FormField';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { Textarea } from '@/components/ui/Textarea';
import {
  useClientSupportTicketDetail,
  useReplyClientSupportTicketMutation,
} from '@/features/clientPortal/hooks/useClientCommercialQueries';
import {
  clientSupportReplySchema,
  getSupportTicketPriorityMeta,
  getSupportTicketStatusMeta,
} from '@/features/clientPortal/schemas/clientCommercialSchemas';
import { API_CONTRACT_PENDING_CODE } from '@/features/clientPortal/services/clientCommercialService';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatDate } from '@/lib/utils/formatters';

/**
 * Phase 8 Client Support Ticket Detail & Conversation Page (`/client/support/:id`).
 * Strictly renders client-visible conversation entries only; zero internal staff notes.
 */
export function ClientSupportDetailPage() {
  const { id } = useParams();
  const { toast } = useToast();

  const detailQuery = useClientSupportTicketDetail(id);
  const ticket = detailQuery.data?.item || null;
  const isContractPending = detailQuery.error?.code === API_CONTRACT_PENDING_CODE;

  useDocumentTitle(ticket?.subject ? `${ticket.subject} — Support` : 'Support Ticket Detail');

  const [replyError, setReplyError] = React.useState('');

  const form = useForm({
    resolver: zodResolver(clientSupportReplySchema),
    defaultValues: { message: '' },
  });

  const replyMutation = useReplyClientSupportTicketMutation({
    onSuccess: () => {
      setReplyError('');
      form.reset({ message: '' });
      toast({
        title: 'Reply sent',
        description: 'Your reply has been added to the client-visible ticket thread.',
        variant: 'success',
      });
    },
    onError: (err) => {
      setReplyError(err?.message || 'Unable to send reply. Please try again.');
      if (err?.fieldErrors?.message) {
        form.setError('message', { type: 'server', message: String(err.fieldErrors.message) });
      }
    },
  });

  const handleReplySubmit = form.handleSubmit((values) => {
    if (!ticket) return;
    setReplyError('');
    replyMutation.mutate({ id: ticket.id, message: values.message });
  });

  if (detailQuery.isLoading) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Loading support ticket">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-36 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (detailQuery.error) {
    return (
      <div className="space-y-4">
        <Link
          to="/client/support"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-blue hover:text-navy-800 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Support Tickets</span>
        </Link>
        <ErrorState
          title={
            isContractPending
              ? 'Client Support Ticket API Contract Pending'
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
          to="/client/support"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-blue hover:text-navy-800 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Support Tickets</span>
        </Link>
        <EmptyState
          icon={LifeBuoy}
          title="Support ticket not found"
          description="This support ticket may have been archived or is unavailable to your organization."
        />
      </div>
    );
  }

  const statusMeta = getSupportTicketStatusMeta(ticket.status);
  const priorityMeta = getSupportTicketPriorityMeta(ticket.priority);
  const canReply = Boolean(ticket.capabilities?.canReply);
  const messages = ticket.messages || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          to="/client/support"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-blue hover:text-navy-800 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Support Tickets</span>
        </Link>
        <Badge variant="success" icon={ShieldCheck}>
          Client-Visible Thread Only
        </Badge>
      </div>

      <Card>
        <CardHeader className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="neutral">{ticket.ticketNumber}</Badge>
            <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
            <Badge variant={priorityMeta.variant}>Priority: {priorityMeta.label}</Badge>
          </div>
          <CardTitle className="text-xl">{ticket.subject}</CardTitle>
          <CardDescription>
            {ticket.category || 'General Support'}
            {ticket.projectName ? ` · ${ticket.projectName}` : ''} · Opened{' '}
            {formatDate(ticket.createdAt)} · Updated {formatDate(ticket.updatedAt)}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {ticket.description ? (
            <div className="rounded-none border border-surface-border bg-surface-canvas/50 p-4 text-sm text-ink-primary">
              {ticket.description}
            </div>
          ) : null}
          <Alert variant="info" title="Client-Visible Conversation Boundary">
            Showing client-visible messages only. Internal staff notes are never accessible in the
            client portal.
          </Alert>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Conversation Thread</CardTitle>
          <CardDescription>
            Chronological client-visible updates between your team and Friendship support.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {messages.length === 0 ? (
            <EmptyState
              icon={LifeBuoy}
              title="No replies yet"
              description="No client-visible conversation updates have been posted yet."
            />
          ) : (
            <ol className="space-y-3" aria-label="Ticket conversation messages">
              {messages.map((msg) => {
                const isClient = msg.senderRole === 'CLIENT';
                return (
                  <li
                    key={msg.id}
                    className={`rounded-none border p-4 ${
                      isClient
                        ? 'border-brand-blue/25 bg-brand-blue/5'
                        : 'border-surface-border bg-surface-canvas/60'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-navy-950">{msg.senderName}</span>
                        <Badge variant={isClient ? 'info' : 'success'}>
                          {isClient ? 'Client' : 'Support Team'}
                        </Badge>
                      </div>
                      <span className="text-ink-muted">
                        {formatDate(msg.createdAt, { dateStyle: 'medium', timeStyle: 'short' })}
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
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Post a Reply</CardTitle>
          <CardDescription>
            {canReply
              ? 'Send a client-visible update to the support team.'
              : 'Replies are disabled for this ticket status or permission level.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleReplySubmit} className="space-y-4" noValidate>
            {replyError ? (
              <Alert variant="error" title="Reply Failed">
                {replyError}
              </Alert>
            ) : null}

            <FormField
              label="Reply Message"
              required
              error={form.formState.errors.message?.message}
            >
              <Textarea
                {...form.register('message')}
                rows={4}
                disabled={!canReply || replyMutation.isPending}
                placeholder={
                  canReply
                    ? 'Write your reply for the support team...'
                    : 'Replies are closed for this ticket.'
                }
              />
            </FormField>

            <div className="flex justify-end">
              <Button
                type="submit"
                variant="primary"
                disabled={!canReply || replyMutation.isPending}
              >
                {replyMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Sending...</span>
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" aria-hidden="true" />
                    <span>Send Reply</span>
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
