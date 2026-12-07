import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import {
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  MessageSquareWarning,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { useToast } from '@/components/feedback/ToastProvider';
import { FormField } from '@/components/forms/FormField';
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
import { Skeleton } from '@/components/ui/Skeleton';
import { Textarea } from '@/components/ui/Textarea';
import {
  useClientApprovals,
  useSubmitClientApprovalMutation,
} from '@/features/clientPortal/hooks/useClientCommercialQueries';
import {
  APPROVAL_DECISIONS,
  APPROVAL_DECISION_LABELS,
  clientApprovalFeedbackSchema,
  getApprovalStatusMeta,
} from '@/features/clientPortal/schemas/clientCommercialSchemas';
import {
  API_CONTRACT_PENDING_CODE,
  DEFAULT_CLIENT_COMMERCIAL_PAGE_SIZE,
} from '@/features/clientPortal/services/clientCommercialService';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatDate } from '@/lib/utils/formatters';

const selectClassName =
  'flex h-10 w-full rounded-md border border-surface-border bg-surface-white px-3 py-2 text-sm text-ink-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 sm:w-48';

/**
 * Phase 8 Client Approvals & Feedback Page (`/client/approvals`).
 * All approval and change-request outcomes are strictly server-confirmed.
 */
export function ClientApprovalsPage() {
  useDocumentTitle('Approvals & Feedback');
  const { toast } = useToast();

  const [search, setSearch] = React.useState('');
  const [status, setStatus] = React.useState('ALL');
  const [page, setPage] = React.useState(1);
  const [activeApproval, setActiveApproval] = React.useState(null);
  const [submitError, setSubmitError] = React.useState('');

  const approvalsQuery = useClientApprovals({
    search,
    status,
    page,
    pageSize: DEFAULT_CLIENT_COMMERCIAL_PAGE_SIZE,
  });

  const form = useForm({
    resolver: zodResolver(clientApprovalFeedbackSchema),
    defaultValues: {
      decision: 'APPROVED',
      comment: '',
    },
  });

  const selectedDecision = form.watch('decision');

  const decisionMutation = useSubmitClientApprovalMutation({
    onSuccess: (result) => {
      setSubmitError('');
      setActiveApproval(null);
      form.reset({ decision: 'APPROVED', comment: '' });
      toast({
        title: 'Server-confirmed decision recorded',
        description: result.message || 'Your approval feedback has been confirmed by the server.',
        variant: 'success',
      });
    },
    onError: (err) => {
      setSubmitError(err?.message || 'Unable to confirm your decision. Please try again.');
      if (err?.fieldErrors && typeof err.fieldErrors === 'object') {
        for (const [field, msg] of Object.entries(err.fieldErrors)) {
          if (field === 'decision' || field === 'comment') {
            form.setError(field, { type: 'server', message: String(msg) });
          }
        }
      }
    },
  });

  const openDecisionDialog = (approval, defaultDecision) => {
    setSubmitError('');
    form.reset({
      decision: defaultDecision,
      comment: '',
    });
    setActiveApproval(approval);
  };

  const handleSubmitDecision = form.handleSubmit((values) => {
    if (!activeApproval) return;
    setSubmitError('');
    decisionMutation.mutate({
      id: activeApproval.id,
      decision: values.decision,
      comment: values.comment || '',
    });
  });

  const data = approvalsQuery.data;
  const approvals = data?.items || [];
  const pagination = data?.pagination || {
    page: 1,
    pageSize: DEFAULT_CLIENT_COMMERCIAL_PAGE_SIZE,
    totalItems: 0,
    totalPages: 1,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-none border border-surface-border border-t-2 border-t-navy-950 bg-surface-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="success" icon={ShieldCheck}>
            Client-Visible Workspace
          </Badge>
          <Badge variant="info" icon={ClipboardCheck}>
            Sign-Offs & Feedback
          </Badge>
        </div>
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-navy-950">Approvals & Feedback</h1>
          <p className="text-sm text-ink-muted">
            Review deliverable and commercial sign-off requests. Decisions take effect only after
            server confirmation.
          </p>
        </div>
        <Alert variant="info" title="Server-Confirmed Sign-Off Policy">
          Your approval or change-request feedback is submitted to the backend and reflected here
          only after server confirmation. Internal review notes are never exposed.
        </Alert>
      </div>

      <Card>
        <CardHeader className="gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <CardTitle className="text-base">Approval Requests</CardTitle>
            <CardDescription>
              Approve deliverables or submit structured change requests with feedback.
            </CardDescription>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative">
              <Label htmlFor="approvals-search" className="sr-only">
                Search approval requests
              </Label>
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                aria-hidden="true"
              />
              <Input
                id="approvals-search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search approvals..."
                className="pl-9 sm:w-56"
              />
            </div>
            <div>
              <Label htmlFor="approvals-status" className="sr-only">
                Filter approval status
              </Label>
              <select
                id="approvals-status"
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  setPage(1);
                }}
                className={selectClassName}
              >
                <option value="ALL">All Statuses</option>
                <option value="PENDING">Awaiting Sign-Off</option>
                <option value="APPROVED">Approved</option>
                <option value="CHANGES_REQUESTED">Changes Requested</option>
              </select>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {approvalsQuery.isLoading ? (
            <div className="space-y-3" aria-busy="true" aria-label="Loading approval requests">
              <Skeleton className="h-28 w-full" />
              <Skeleton className="h-28 w-full" />
            </div>
          ) : approvalsQuery.error ? (
            <ErrorState
              title={
                approvalsQuery.error?.code === API_CONTRACT_PENDING_CODE
                  ? 'Client Approvals API Contract Pending'
                  : 'Unable to load approval requests'
              }
              description={approvalsQuery.error?.message}
              onRetry={() => approvalsQuery.refetch()}
            />
          ) : approvals.length === 0 ? (
            <EmptyState
              icon={ClipboardCheck}
              title="No approval requests found"
              description="No client approval requests match your current search or filter."
            />
          ) : (
            <div className="space-y-4">
              {approvals.map((item) => {
                const statusMeta = getApprovalStatusMeta(item.status);
                const canApprove = Boolean(item.capabilities?.canApprove);
                const canRequestChanges = Boolean(item.capabilities?.canRequestChanges);

                return (
                  <article
                    key={item.id}
                    className="rounded-none border border-surface-border border-t-2 border-t-navy-950 bg-surface-white p-4 sm:p-5"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="neutral">{item.referenceCode}</Badge>
                          <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                          <Badge variant="info">{item.category}</Badge>
                        </div>
                        <h2 className="text-base font-semibold text-navy-950">{item.title}</h2>
                        <p className="text-xs text-ink-muted">
                          {item.projectName ? `${item.projectName} · ` : ''}
                          {item.milestoneTitle || 'Client Engagement'} · Due{' '}
                          {formatDate(item.dueDate)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          type="button"
                          variant="primary"
                          size="sm"
                          disabled={!canApprove}
                          onClick={() => openDecisionDialog(item, 'APPROVED')}
                        >
                          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                          <span>Approve</span>
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={!canRequestChanges}
                          onClick={() => openDecisionDialog(item, 'CHANGES_REQUESTED')}
                        >
                          <MessageSquareWarning className="h-4 w-4" aria-hidden="true" />
                          <span>Request Changes</span>
                        </Button>
                      </div>
                    </div>

                    {item.summary ? (
                      <p className="mt-3 text-sm text-ink-primary">{item.summary}</p>
                    ) : null}

                    {item.deliverables?.length > 0 ? (
                      <ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-ink-muted">
                        {item.deliverables.map((deliverable) => (
                          <li key={deliverable}>{deliverable}</li>
                        ))}
                      </ul>
                    ) : null}

                    {item.decidedAt ||
                    item.clientComment ||
                    (item.serverConfirmed && item.status !== 'PENDING') ? (
                      <div className="mt-3 rounded-none border border-surface-border bg-surface-canvas/60 p-3 text-xs">
                        <p className="font-semibold text-navy-950">
                          Server-Confirmed Outcome ({statusMeta.label})
                          {item.decidedAt ? ` · ${formatDate(item.decidedAt)}` : ''}
                        </p>
                        {item.clientComment ? (
                          <p className="mt-1 text-ink-primary">{item.clientComment}</p>
                        ) : null}
                      </div>
                    ) : null}
                  </article>
                );
              })}

              <Pagination
                page={pagination.page}
                totalPages={pagination.totalPages}
                onPageChange={setPage}
              />
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={Boolean(activeApproval)}
        onOpenChange={(open) => {
          if (!open && !decisionMutation.isPending) {
            setActiveApproval(null);
            setSubmitError('');
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Submit Approval Feedback</DialogTitle>
            <DialogDescription>
              {activeApproval
                ? `${activeApproval.referenceCode} — ${activeApproval.title}`
                : 'Confirm your server-recorded decision.'}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmitDecision} className="space-y-4" noValidate>
            {submitError ? (
              <Alert variant="error" title="Submission Failed">
                {submitError}
              </Alert>
            ) : null}

            <FormField label="Decision" required error={form.formState.errors.decision?.message}>
              <select
                {...form.register('decision')}
                disabled={decisionMutation.isPending}
                className="flex h-10 w-full rounded-md border border-surface-border bg-surface-white px-3 py-2 text-sm text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2"
              >
                {APPROVAL_DECISIONS.map((decisionValue) => (
                  <option key={decisionValue} value={decisionValue}>
                    {APPROVAL_DECISION_LABELS[decisionValue]}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField
              label="Feedback Comment"
              required={selectedDecision === 'CHANGES_REQUESTED'}
              hint={
                selectedDecision === 'CHANGES_REQUESTED'
                  ? 'Required when requesting changes (at least 5 characters).'
                  : 'Optional note recorded with your approval.'
              }
              error={form.formState.errors.comment?.message}
            >
              <Textarea
                {...form.register('comment')}
                rows={4}
                disabled={decisionMutation.isPending}
                placeholder={
                  selectedDecision === 'CHANGES_REQUESTED'
                    ? 'Describe the specific changes needed before sign-off...'
                    : 'Optional confirmation note...'
                }
              />
            </FormField>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={decisionMutation.isPending}
                onClick={() => setActiveApproval(null)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary" disabled={decisionMutation.isPending}>
                {decisionMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Awaiting Server Confirmation...</span>
                  </>
                ) : (
                  <span>Confirm Decision</span>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
