import * as React from 'react';
import { Link, useParams } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  FolderKanban,
  Loader2,
  MessageSquarePlus,
  OctagonAlert,
} from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { useToast } from '@/components/feedback/ToastProvider';
import { FormField } from '@/components/forms/FormField';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Skeleton';
import { Textarea } from '@/components/ui/Textarea';
import { openAuthenticatedDownload } from '@/services/api/download';
import {
  useAddEmployeeTaskCommentMutation,
  useEmployeeTaskDetail,
  useStartEmployeeTaskMutation,
  useSubmitEmployeeTaskMutation,
  useUpdateEmployeeTaskStatusMutation,
  useUploadEmployeeTaskAttachmentMutation,
} from '@/features/employee/hooks/useEmployeeQueries';
import {
  API_CONTRACT_PENDING_CODE,
  employeeTaskCommentSchema,
  employeeTaskStatusSchema,
} from '@/features/employee/services/employeeService';
import {
  formatTaskDate,
  formatTaskDateTime,
  getTaskPriorityMeta,
  getTaskStatusMeta,
  isTaskBlocked,
  isTaskOverdue,
  TASK_STATUSES,
} from '@/features/tasks/constants/taskVocabulary';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

const EMPLOYEE_TRANSITIONS_BY_STATUS = Object.freeze({
  TODO: ['TODO', 'IN_PROGRESS', 'BLOCKED'],
  IN_PROGRESS: ['IN_PROGRESS', 'BLOCKED', 'REVIEW'],
  BLOCKED: ['BLOCKED', 'IN_PROGRESS', 'REVIEW'],
  REVIEW: ['REVIEW', 'IN_PROGRESS', 'BLOCKED'],
});

const selectClassName =
  'flex h-10 w-full rounded-md border border-surface-border bg-surface-white px-3 py-2 text-sm text-ink-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-surface-canvas disabled:opacity-60 aria-[invalid=true]:border-red-500';

/**
 * Employee Task Detail page (`/employee/tasks/:id`).
 * Supports permitted status updates, progress %, file attachments, review submission, and comments.
 */
export function EmployeeTaskDetailPage() {
  const { id } = useParams();
  const { toast } = useToast();
  const detailQuery = useEmployeeTaskDetail(id);
  const [progressPct, setProgressPct] = React.useState(0);
  const [submissionSummary, setSubmissionSummary] = React.useState('');
  const [deliverableLink, setDeliverableLink] = React.useState('');
  const [attachmentFile, setAttachmentFile] = React.useState(null);

  const data = detailQuery.data;
  const task = data?.item || null;
  const capabilities = data?.capabilities || { canChangeStatus: false, canComment: false };

  useDocumentTitle(task?.title ? `${task.title} — My Tasks` : 'Task Detail');

  const statusForm = useForm({
    resolver: zodResolver(employeeTaskStatusSchema),
    defaultValues: {
      status: task?.status || 'TODO',
      blockedReason: task?.blockedReason || '',
      note: '',
    },
  });

  const commentForm = useForm({
    resolver: zodResolver(employeeTaskCommentSchema),
    defaultValues: { body: '' },
  });

  React.useEffect(() => {
    if (task) {
      statusForm.reset({
        status: TASK_STATUSES.includes(task.status) ? task.status : 'TODO',
        blockedReason: task.blockedReason || '',
        note: '',
      });
      setProgressPct(Number(task.progressPercent) || 0);
    }
  }, [task, statusForm]);

  const startMutation = useStartEmployeeTaskMutation();
  const submitMutation = useSubmitEmployeeTaskMutation();
  const uploadAttachmentMutation = useUploadEmployeeTaskAttachmentMutation();

  const watchedStatus = statusForm.watch('status');

  const statusMutation = useUpdateEmployeeTaskStatusMutation({
    onSuccess: (result) => {
      const meta = getTaskStatusMeta(result.item?.status);
      toast({
        title: 'Task status updated',
        description: `Moved to ${meta.label}.`,
        variant: 'success',
      });
    },
    onError: (err) => {
      if (err?.fieldErrors && typeof err.fieldErrors === 'object') {
        for (const [field, msg] of Object.entries(err.fieldErrors)) {
          if (field === 'status' || field === 'blockedReason' || field === 'note') {
            statusForm.setError(field, { type: 'server', message: String(msg) });
          }
        }
      }
    },
  });

  const commentMutation = useAddEmployeeTaskCommentMutation({
    onSuccess: () => {
      toast({
        title: 'Comment posted',
        description: 'Your task update has been recorded.',
        variant: 'success',
      });
      commentForm.reset({ body: '' });
    },
    onError: (err) => {
      if (err?.fieldErrors?.body) {
        commentForm.setError('body', { type: 'server', message: String(err.fieldErrors.body) });
      }
    },
  });

  const isContractPending = detailQuery.error?.code === API_CONTRACT_PENDING_CODE;

  if (detailQuery.isLoading) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading task details">
        <Skeleton className="h-8 w-44" />
        <Skeleton className="h-44 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (detailQuery.isError) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" asChild>
          <Link to="/employee/tasks">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to My Tasks</span>
          </Link>
        </Button>
        <ErrorState
          title={
            isContractPending ? 'Employee Task API Contract Pending' : 'Unable to load task details'
          }
          description={detailQuery.error.message}
          onRetry={() => detailQuery.refetch()}
        />
      </div>
    );
  }

  if (!task) {
    return (
      <EmptyState
        title="Task not found"
        description="This task could not be found in your authorized workspace."
      />
    );
  }

  const statusMeta = getTaskStatusMeta(task.status);
  const priorityMeta = getTaskPriorityMeta(task.priority);
  const overdue = isTaskOverdue(task);
  const blocked = isTaskBlocked(task);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="ghost" size="sm" asChild>
          <Link to="/employee/tasks">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to My Tasks</span>
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
            <Badge variant={priorityMeta.variant}>{priorityMeta.label} Priority</Badge>
            {overdue ? (
              <Badge variant="danger" icon={AlertTriangle}>
                Overdue
              </Badge>
            ) : null}
            {blocked ? (
              <Badge variant="danger" icon={OctagonAlert}>
                Blocked
              </Badge>
            ) : null}
          </div>
          <div>
            <CardTitle className="text-xl">{task.title}</CardTitle>
            <CardDescription className="mt-1 flex flex-wrap items-center gap-3">
              {task.projectId ? (
                <Link
                  to={`/employee/projects/${task.projectId}`}
                  className="inline-flex items-center gap-1 font-medium text-brand-blue hover:underline"
                >
                  <FolderKanban className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{task.projectName || 'Assigned Project'}</span>
                </Link>
              ) : (
                <span>{task.projectName || 'Assigned Task'}</span>
              )}
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Due {formatTaskDate(task.dueDate)}</span>
              </span>
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {task.description ? (
            <p className="text-sm leading-relaxed text-ink-primary">{task.description}</p>
          ) : null}
          {blocked && task.blockedReason ? (
            <Alert variant="error" title="Current Blocker">
              {task.blockedReason}
            </Alert>
          ) : null}
          {task.reviewFeedback ? (
            <Alert
              variant={task.status === 'REJECTED' ? 'error' : 'info'}
              title={task.status === 'REJECTED' ? 'Revision Requested by Manager' : 'Reviewer Feedback'}
            >
              {task.reviewFeedback}
            </Alert>
          ) : null}

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-ink-secondary">Completion Progress</span>
              <span className="font-semibold text-navy-950">{task.progressPercent ?? 0}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-surface-border">
              <div
                className="h-full rounded-full bg-brand-teal"
                style={{ width: `${Math.min(100, Math.max(0, Number(task.progressPercent) || 0))}%` }}
              />
            </div>
          </div>

          {capabilities.canChangeStatus && ['TODO', 'BLOCKED', 'ON_HOLD', 'REJECTED'].includes(task.status) ? (
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                disabled={startMutation.isPending}
                onClick={async () => {
                  try {
                    await startMutation.mutateAsync(task.id);
                    toast({ title: 'Task started', description: 'Status moved to In Progress.', variant: 'success' });
                  } catch (err) {
                    toast({ title: 'Unable to start task', description: err?.message, variant: 'error' });
                  }
                }}
              >
                {task.status === 'REJECTED' ? 'Resume Corrections (In Progress)' : 'Start Task'}
              </Button>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Update Progress &amp; Submit Work</CardTitle>
            <CardDescription>
              Update status/progress, report blockers, attach work deliverables, or submit for Project Manager review.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {statusMutation.isError ? (
              <Alert variant="error" title="Unable to update status" className="mb-4">
                {statusMutation.error?.message || 'Status update failed.'}
              </Alert>
            ) : null}

            <form
              onSubmit={statusForm.handleSubmit((values) =>
                statusMutation.mutate({ id: task.id, ...values, progressPercent: progressPct })
              )}
              className="space-y-4"
              noValidate
            >
              <FormField
                id="employee-task-status"
                label="Task Status"
                required
                error={statusForm.formState.errors.status?.message}
              >
                <select
                  {...statusForm.register('status')}
                  disabled={!capabilities.canChangeStatus || statusMutation.isPending}
                  className={selectClassName}
                >
                  {(EMPLOYEE_TRANSITIONS_BY_STATUS[task?.status] || TASK_STATUSES.filter((s) => !['COMPLETED', 'DONE', 'REJECTED'].includes(s))).map((item) => (
                    <option key={item} value={item}>
                      {getTaskStatusMeta(item).label}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField id="employee-task-progress" label={`Progress (${progressPct}%)`}>
                <Input
                  id="employee-task-progress"
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={progressPct}
                  onChange={(e) => setProgressPct(Number(e.target.value))}
                  disabled={!capabilities.canChangeStatus || statusMutation.isPending}
                />
              </FormField>

              {watchedStatus === 'BLOCKED' ? (
                <FormField
                  id="employee-task-blocked-reason"
                  label="Blocked Reason"
                  required
                  error={statusForm.formState.errors.blockedReason?.message}
                >
                  <Input
                    {...statusForm.register('blockedReason')}
                    placeholder="Describe the dependency blocking progress..."
                    disabled={!capabilities.canChangeStatus || statusMutation.isPending}
                  />
                </FormField>
              ) : null}

              <FormField
                id="employee-task-status-note"
                label="Progress Note (Optional)"
                error={statusForm.formState.errors.note?.message}
              >
                <Textarea
                  {...statusForm.register('note')}
                  rows={2}
                  placeholder="Optional context for your project lead..."
                  disabled={!capabilities.canChangeStatus || statusMutation.isPending}
                />
              </FormField>

              <Button
                type="submit"
                disabled={!capabilities.canChangeStatus || statusMutation.isPending}
              >
                {statusMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Saving status...</span>
                  </>
                ) : (
                  <span>Update Status</span>
                )}
              </Button>
            </form>

            {capabilities.canChangeStatus && ['IN_PROGRESS', 'REJECTED'].includes(task.status) ? (
              <div className="space-y-3 border-t border-surface-border pt-4">
                <h4 className="text-xs font-semibold font-mono uppercase text-ink-muted">
                  Submit Work for Review
                </h4>
                <Textarea
                  rows={2}
                  value={submissionSummary}
                  onChange={(e) => setSubmissionSummary(e.target.value)}
                  placeholder="Describe completed changes or test results..."
                />
                <Input
                  value={deliverableLink}
                  onChange={(e) => setDeliverableLink(e.target.value)}
                  placeholder="Optional PR / preview URL..."
                />
                <Input
                  type="file"
                  aria-label="Attach work file"
                  onChange={(e) => setAttachmentFile(e.target.files?.[0] || null)}
                />
                <Button
                  type="button"
                  variant="primary"
                  disabled={submitMutation.isPending || uploadAttachmentMutation.isPending}
                  onClick={async () => {
                    try {
                      if (attachmentFile) {
                        await uploadAttachmentMutation.mutateAsync({ id: task.id, file: attachmentFile });
                        setAttachmentFile(null);
                      }
                      await submitMutation.mutateAsync({
                        id: task.id,
                        progressPercent: 100,
                        summary: submissionSummary,
                        deliverableLink,
                      });
                      setSubmissionSummary('');
                      setDeliverableLink('');
                      toast({
                        title: task.status === 'REJECTED' ? 'Corrected work resubmitted' : 'Task submitted for review',
                        description: 'Your Project Manager has been notified.',
                        variant: 'success',
                      });
                    } catch (err) {
                      toast({
                        title: 'Submission failed',
                        description: err?.message || 'Unable to submit task.',
                        variant: 'error',
                      });
                    }
                  }}
                >
                  {submitMutation.isPending || uploadAttachmentMutation.isPending ? (
                    <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                  ) : null}
                  <span>{task.status === 'REJECTED' ? 'Resubmit Corrected Work' : 'Submit for Review'}</span>
                </Button>
              </div>
            ) : null}

            {(task.attachments || []).length > 0 ? (
              <div className="space-y-1.5 border-t border-surface-border pt-3 text-xs">
                <h4 className="font-semibold font-mono uppercase text-ink-muted">Uploaded Attachments</h4>
                {task.attachments.map((att) => (
                  <div key={att.id} className="flex items-center justify-between rounded border border-surface-border px-2.5 py-1.5">
                    <span>{att.fileName}</span>
                    {att.downloadUrl && (
                      <button
                        type="button"
                        onClick={() => openAuthenticatedDownload(att.downloadUrl, att.fileName)}
                        className="font-medium text-brand-blue hover:underline"
                      >
                        Download
                      </button>
                    )}
                  </div>
                ))}
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Comments &amp; Activity</CardTitle>
            <CardDescription>Collaborate with your delivery team on this task.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {commentMutation.isError ? (
              <Alert variant="error" title="Unable to post comment">
                {commentMutation.error?.message || 'Comment submission failed.'}
              </Alert>
            ) : null}

            <form
              onSubmit={commentForm.handleSubmit((values) =>
                commentMutation.mutate({ id: task.id, body: values.body })
              )}
              className="space-y-3"
              noValidate
            >
              <FormField
                id="employee-task-comment"
                label="Add Comment"
                required
                error={commentForm.formState.errors.body?.message}
              >
                <Textarea
                  {...commentForm.register('body')}
                  rows={3}
                  placeholder="Share a progress note, test result, or question..."
                  disabled={!capabilities.canComment || commentMutation.isPending}
                />
              </FormField>

              <Button
                type="submit"
                variant="outline"
                disabled={!capabilities.canComment || commentMutation.isPending}
              >
                {commentMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Posting...</span>
                  </>
                ) : (
                  <>
                    <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
                    <span>Post Comment</span>
                  </>
                )}
              </Button>
            </form>

            <div className="space-y-2.5 border-t border-surface-border pt-4">
              <h2 className="text-xs font-semibold font-mono text-ink-muted">
                Comments ({task.comments?.length ?? 0})
              </h2>
              {task.comments?.length ? (
                <ul className="space-y-2.5">
                  {task.comments.map((comment) => (
                    <li
                      key={comment.id}
                      className="rounded-none border border-surface-border bg-surface-canvas/50 p-3 text-sm"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-navy-950">
                          {comment.authorName}
                          {comment.authorRole ? (
                            <span className="ml-1.5 text-xs font-normal text-ink-muted">
                              ({comment.authorRole})
                            </span>
                          ) : null}
                        </span>
                        <span className="text-xs text-ink-muted">
                          {formatTaskDateTime(comment.createdAt)}
                        </span>
                      </div>
                      <p className="mt-1 whitespace-pre-line text-ink-primary">{comment.body}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-ink-muted">No comments posted yet.</p>
              )}
            </div>

            {task.activityHistory?.length ? (
              <div className="space-y-2.5 border-t border-surface-border pt-4">
                <h2 className="text-xs font-semibold font-mono text-ink-muted">
                  Recent Activity ({task.activityHistory.length})
                </h2>
                <ul className="space-y-2">
                  {task.activityHistory.map((entry) => (
                    <li
                      key={entry.id}
                      className="flex flex-wrap items-start justify-between gap-2 rounded-md border border-surface-border bg-surface-white px-3 py-2 text-xs"
                    >
                      <div>
                        <p className="font-medium text-navy-950">{entry.summary}</p>
                        <p className="text-ink-muted">By {entry.actorName}</p>
                      </div>
                      <span className="text-ink-muted">{formatTaskDateTime(entry.createdAt)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
