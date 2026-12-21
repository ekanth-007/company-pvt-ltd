import * as React from 'react';
import { Link, useParams } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Eye,
  FolderKanban,
  Loader2,
  Lock,
  MessageSquarePlus,
  OctagonAlert,
  Pencil,
  User,
  UserPlus,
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
import { TaskFormDialog } from '@/features/tasks/components/TaskFormDialog';
import {
  COMMENT_VISIBILITIES,
  formatTaskDate,
  formatTaskDateTime,
  getCommentVisibilityMeta,
  getTaskPriorityMeta,
  getTaskStatusMeta,
  isTaskBlocked,
  isTaskOverdue,
  TASK_STATUSES,
} from '@/features/tasks/constants/taskVocabulary';
import {
  useAddTaskCommentMutation,
  useReviewTaskMutation,
  useTaskDetail,
  useUpdateTaskStatusMutation,
  useUploadTaskAttachmentMutation,
} from '@/features/tasks/hooks/useTaskQueries';
import {
  taskCommentDefaultValues,
  taskCommentSchema,
  taskStatusUpdateSchema,
} from '@/features/tasks/schemas/taskSchemas';
import { API_CONTRACT_PENDING_CODE } from '@/features/tasks/services/tasksService';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

const selectClassName =
  'flex h-10 w-full rounded-md border border-surface-border bg-surface-white px-3 py-2 text-sm text-ink-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-surface-canvas disabled:opacity-60 aria-[invalid=true]:border-red-500';

function VisibilitySectionList({
  title,
  ariaLabel,
  badgeVariant,
  badgeLabel,
  badgeIcon: BadgeIcon,
  bannerText,
  comments,
  activities,
  emptyCommentsText,
  emptyActivitiesText,
  containerClassName,
}) {
  return (
    <Card className={containerClassName}>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="text-base">{title}</CardTitle>
          <Badge variant={badgeVariant} icon={BadgeIcon}>
            {badgeLabel}
          </Badge>
        </div>
        <CardDescription>{bannerText}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5" aria-label={ariaLabel}>
        <div className="space-y-2.5">
          <h4 className="text-xs font-semibold font-mono text-ink-muted">
            Comments ({comments.length})
          </h4>
          {comments.length === 0 ? (
            <EmptyState
              title="No comments in this scope"
              description={emptyCommentsText}
              className="py-6"
            />
          ) : (
            <ul className="space-y-3">
              {comments.map((comment) => (
                <li
                  key={comment.id}
                  className="rounded-none border border-surface-border bg-surface-white p-3 text-sm"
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
                  <p className="mt-1.5 whitespace-pre-line text-ink-primary">{comment.body}</p>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="space-y-2.5 border-t border-surface-border pt-4">
          <h4 className="text-xs font-semibold font-mono text-ink-muted">
            Activity History ({activities.length})
          </h4>
          {activities.length === 0 ? (
            <p className="text-xs text-ink-muted">{emptyActivitiesText}</p>
          ) : (
            <ul className="space-y-2">
              {activities.map((entry) => (
                <li
                  key={entry.id}
                  className="flex flex-wrap items-start justify-between gap-2 rounded-md border border-surface-border bg-surface-canvas/50 px-3 py-2 text-xs"
                >
                  <div className="space-y-0.5">
                    <p className="font-medium text-navy-950">{entry.summary}</p>
                    <p className="text-ink-muted">By {entry.actorName}</p>
                  </div>
                  <span className="text-ink-muted">{formatTaskDateTime(entry.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export function TaskDetailPage() {
  const { id } = useParams();
  const { toast } = useToast();
  const { data, isLoading, error, refetch } = useTaskDetail(id);

  const [dialogState, setDialogState] = React.useState({
    open: false,
    mode: 'edit',
  });

  const task = data?.item || null;
  const capabilities = data?.capabilities || {
    canCreate: false,
    canEdit: false,
    canAssign: false,
    canChangeStatus: false,
    canComment: false,
  };

  useDocumentTitle(task?.title ? `${task.title} — Task` : 'Task Detail');

  const statusForm = useForm({
    resolver: zodResolver(taskStatusUpdateSchema),
    defaultValues: {
      status: task?.status || 'TODO',
      blockedReason: task?.blockedReason || '',
      note: '',
    },
  });

  const commentForm = useForm({
    resolver: zodResolver(taskCommentSchema),
    defaultValues: taskCommentDefaultValues,
  });

  React.useEffect(() => {
    if (task) {
      statusForm.reset({
        status: TASK_STATUSES.includes(task.status) ? task.status : 'TODO',
        blockedReason: task.blockedReason || '',
        note: '',
      });
    }
  }, [task, statusForm]);

  const watchedStatus = statusForm.watch('status');
  const watchedCommentVisibility = commentForm.watch('visibility');
  const [reviewFeedbackText, setReviewFeedbackText] = React.useState('');
  const reviewMutation = useReviewTaskMutation();
  const attachmentMutation = useUploadTaskAttachmentMutation();

  const statusMutation = useUpdateTaskStatusMutation({
    onSuccess: (result) => {
      const meta = getTaskStatusMeta(result.item?.status);
      toast({
        title: 'Status updated',
        description: `Task moved to ${meta.label}.`,
        variant: 'success',
      });
      statusForm.reset({
        status: result.item?.status || task?.status || 'TODO',
        blockedReason: result.item?.blockedReason || '',
        note: '',
      });
    },
    onError: (err) => {
      if (err?.fieldErrors && typeof err.fieldErrors === 'object') {
        if (err.fieldErrors.status) {
          statusForm.setError('status', {
            type: 'server',
            message: String(err.fieldErrors.status),
          });
        }
        if (err.fieldErrors.blockedReason) {
          statusForm.setError('blockedReason', {
            type: 'server',
            message: String(err.fieldErrors.blockedReason),
          });
        }
      }
    },
  });

  const commentMutation = useAddTaskCommentMutation({
    onSuccess: (_result, variables) => {
      const visMeta = getCommentVisibilityMeta(variables.visibility);
      toast({
        title: 'Comment posted',
        description: `Added as ${visMeta.label}.`,
        variant: 'success',
      });
      commentForm.reset({
        body: '',
        visibility: variables.visibility || 'INTERNAL_ONLY',
      });
    },
    onError: (err) => {
      if (err?.fieldErrors && typeof err.fieldErrors === 'object') {
        if (err.fieldErrors.body) {
          commentForm.setError('body', { type: 'server', message: String(err.fieldErrors.body) });
        }
        if (err.fieldErrors.visibility) {
          commentForm.setError('visibility', {
            type: 'server',
            message: String(err.fieldErrors.visibility),
          });
        }
      }
    },
  });

  const onSubmitStatus = (values) => {
    if (!capabilities.canChangeStatus || !task?.id) return;
    statusMutation.mutate({
      id: task.id,
      status: values.status,
      blockedReason: values.blockedReason,
      note: values.note,
    });
  };

  const onSubmitComment = (values) => {
    if (!capabilities.canComment || !task?.id) return;
    commentMutation.mutate({
      id: task.id,
      body: values.body,
      visibility: values.visibility,
    });
  };

  if (isLoading) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading task details">
        <Skeleton className="h-8 w-56" />
        <div className="grid gap-4 md:grid-cols-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (error) {
    const isPending = error.code === API_CONTRACT_PENDING_CODE;
    return (
      <div className="space-y-4">
        <Link
          to="/admin/tasks"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-blue hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Tasks Workspace</span>
        </Link>
        <ErrorState
          title={isPending ? 'Task detail API contract pending' : 'Unable to load task'}
          description={error.message}
          onRetry={refetch}
        />
      </div>
    );
  }

  if (!task) {
    return (
      <div className="space-y-4">
        <Link
          to="/admin/tasks"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-blue hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Tasks Workspace</span>
        </Link>
        <EmptyState title="Task not found" description="No task record was found for this ID." />
      </div>
    );
  }

  const statusMeta = getTaskStatusMeta(task.status);
  const priorityMeta = getTaskPriorityMeta(task.priority);
  const blocked = isTaskBlocked(task);
  const overdue = isTaskOverdue(task);

  const internalComments = (task.comments || []).filter(
    (entry) => entry.visibility === 'INTERNAL_ONLY'
  );
  const clientVisibleComments = (task.comments || []).filter(
    (entry) => entry.visibility === 'CLIENT_VISIBLE'
  );

  const internalActivities = (task.activityHistory || []).filter(
    (entry) => entry.visibility === 'INTERNAL_ONLY'
  );
  const clientVisibleActivities = (task.activityHistory || []).filter(
    (entry) => entry.visibility === 'CLIENT_VISIBLE'
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <Link
            to="/admin/tasks"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-blue hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Tasks Workspace</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            <h1 className="type-page-title">{task.title}</h1>
            <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
            <Badge variant={priorityMeta.variant}>{priorityMeta.label}</Badge>
            {blocked ? (
              <Badge variant="danger" icon={OctagonAlert}>
                Blocked
              </Badge>
            ) : null}
            {overdue ? (
              <Badge variant="warning" icon={AlertTriangle}>
                Overdue
              </Badge>
            ) : null}
          </div>

          <p className="text-xs text-ink-muted">
            Task ID: <span className="font-mono text-ink-primary">{task.id}</span> · Updated{' '}
            {formatTaskDateTime(task.updatedAt)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={!capabilities.canAssign}
            onClick={() => setDialogState({ open: true, mode: 'assign' })}
            title={
              capabilities.canAssign
                ? 'Assign or reassign task'
                : 'Assignment is disabled by backend permissions'
            }
          >
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            <span>Assign Task</span>
          </Button>

          <Button
            type="button"
            disabled={!capabilities.canEdit}
            onClick={() => setDialogState({ open: true, mode: 'edit' })}
            title={
              capabilities.canEdit ? 'Edit task' : 'Editing is disabled by backend permissions'
            }
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
            <span>Edit Task</span>
          </Button>
        </div>
      </div>

      {blocked ? (
        <Alert variant="error" title="Task is currently blocked">
          {task.blockedReason || 'Blocked without a specified dependency note.'}
        </Alert>
      ) : null}

      {overdue ? (
        <Alert variant="warning" title="Task is overdue">
          Due date ({formatTaskDate(task.dueDate)}) has passed and status is {statusMeta.label}.
        </Alert>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="space-y-1 p-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold font-mono text-ink-muted">
              <User className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Assignee</span>
            </p>
            <p className="text-sm font-semibold text-navy-950">
              {task.assigneeName || 'Unassigned'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-1 p-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold font-mono text-ink-muted">
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Due Date</span>
            </p>
            <p className="text-sm font-semibold text-navy-950">{formatTaskDate(task.dueDate)}</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-1 p-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold font-mono text-ink-muted">
              <FolderKanban className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Project Relation</span>
            </p>
            {task.projectId ? (
              <Link
                to={`/admin/projects/${task.projectId}`}
                className="block text-sm font-semibold text-brand-blue hover:underline"
              >
                {task.projectName || task.projectId}
              </Link>
            ) : (
              <p className="text-sm font-semibold text-navy-950">
                {task.projectName || 'No project linked'}
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-1 p-4">
            <p className="text-xs font-semibold font-mono text-ink-muted">Created</p>
            <p className="text-sm font-semibold text-navy-950">
              {formatTaskDateTime(task.createdAt)}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Description &amp; Progress ({task.progressPercent ?? 0}%)</CardTitle>
            <CardDescription>Task scope, attachments, and review decisions.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="h-2 w-full overflow-hidden rounded-full bg-surface-border">
              <div
                className="h-full rounded-full bg-brand-teal"
                style={{ width: `${Math.min(100, Math.max(0, Number(task.progressPercent) || 0))}%` }}
              />
            </div>
            <p className="whitespace-pre-line text-sm leading-relaxed text-ink-primary">
              {task.description || 'No description provided for this task.'}
            </p>
            {task.reviewFeedback && (
              <Alert variant={task.status === 'REJECTED' ? 'error' : 'info'} title="Latest Review Feedback">
                {task.reviewFeedback}
              </Alert>
            )}
            <div className="space-y-2 border-t border-surface-border pt-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-xs font-semibold font-mono uppercase text-ink-muted">
                  Attachments ({(task.attachments || []).length})
                </h4>
                {capabilities.canEdit && (
                  <Input
                    type="file"
                    aria-label="Upload task attachment"
                    className="max-w-xs text-xs"
                    disabled={attachmentMutation.isPending}
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      try {
                        await attachmentMutation.mutateAsync({ id: task.id, file });
                        toast({ title: 'Attachment uploaded', variant: 'success' });
                      } catch (err) {
                        toast({ title: 'Upload failed', description: err?.message, variant: 'error' });
                      }
                      e.target.value = '';
                    }}
                  />
                )}
              </div>
              {(task.attachments || []).length > 0 && (
                <ul className="space-y-1.5 text-xs">
                  {task.attachments.map((att) => (
                    <li key={att.id} className="flex items-center justify-between rounded border border-surface-border px-2.5 py-1.5">
                      <span>{att.fileName} ({att.attachmentType})</span>
                      {att.downloadUrl && (
                        <button
                          type="button"
                          onClick={() => openAuthenticatedDownload(att.downloadUrl, att.fileName)}
                          className="font-medium text-brand-blue hover:underline"
                        >
                          Download
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {(task.reviews || []).length > 0 && (
              <div className="space-y-2 border-t border-surface-border pt-3">
                <h4 className="text-xs font-semibold font-mono uppercase text-ink-muted">
                  Review Log ({task.reviews.length})
                </h4>
                <ul className="space-y-1.5 text-xs">
                  {task.reviews.map((rev) => (
                    <li key={rev.id} className="rounded border border-surface-border bg-surface-subtle p-2">
                      <span className="font-semibold">{rev.decision}</span> by {rev.reviewerName || 'Manager'} &bull;{' '}
                      {formatTaskDateTime(rev.createdAt)}
                      {rev.feedback && <p className="mt-1 text-ink-secondary">{rev.feedback}</p>}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Update Status</CardTitle>
            <CardDescription>
              {capabilities.canChangeStatus
                ? 'Transition workflow status and record optional blocker or handover context.'
                : 'Status updates are restricted by backend permissions.'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {statusMutation.error ? (
              <Alert variant="error" title="Status update failed" className="mb-3">
                {statusMutation.error.message}
              </Alert>
            ) : null}

            <form
              onSubmit={statusForm.handleSubmit(onSubmitStatus)}
              className="space-y-3"
              noValidate
            >
              <FormField
                id="detail-task-status"
                label="Workflow status"
                error={statusForm.formState.errors.status?.message}
              >
                <select
                  disabled={!capabilities.canChangeStatus || statusMutation.isPending}
                  className={selectClassName}
                  {...statusForm.register('status')}
                >
                  {TASK_STATUSES.map((statusOption) => (
                    <option key={statusOption} value={statusOption}>
                      {getTaskStatusMeta(statusOption).label}
                    </option>
                  ))}
                </select>
              </FormField>

              {watchedStatus === 'BLOCKED' ? (
                <FormField
                  id="detail-task-blocked-reason"
                  label="Blocked reason"
                  error={statusForm.formState.errors.blockedReason?.message}
                >
                  <Input
                    disabled={!capabilities.canChangeStatus || statusMutation.isPending}
                    placeholder="Reason for blocker..."
                    {...statusForm.register('blockedReason')}
                  />
                </FormField>
              ) : null}

              <FormField
                id="detail-task-status-note"
                label="Status note"
                error={statusForm.formState.errors.note?.message}
              >
                <Textarea
                  rows={2}
                  disabled={!capabilities.canChangeStatus || statusMutation.isPending}
                  placeholder="Optional transition note..."
                  {...statusForm.register('note')}
                />
              </FormField>

              <Button
                type="submit"
                className="w-full"
                disabled={!capabilities.canChangeStatus || statusMutation.isPending}
              >
                {statusMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Updating...</span>
                  </>
                ) : (
                  <span>Update Status</span>
                )}
              </Button>
            </form>

            {capabilities.canEdit && (
              <div className="mt-4 space-y-2 border-t border-surface-border pt-4">
                <h4 className="text-xs font-semibold font-mono uppercase text-ink-muted">
                  Manager Review Decision
                </h4>
                <Textarea
                  rows={2}
                  value={reviewFeedbackText}
                  onChange={(e) => setReviewFeedbackText(e.target.value)}
                  placeholder="Approval notes or rejection feedback..."
                />
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    size="sm"
                    disabled={reviewMutation.isPending}
                    onClick={async () => {
                      try {
                        await reviewMutation.mutateAsync({
                          id: task.id,
                          decision: 'APPROVED',
                          feedback: reviewFeedbackText,
                        });
                        setReviewFeedbackText('');
                        toast({ title: 'Task approved & completed', variant: 'success' });
                      } catch (err) {
                        toast({ title: 'Review failed', description: err?.message, variant: 'error' });
                      }
                    }}
                  >
                    Approve Work
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={reviewMutation.isPending}
                    onClick={async () => {
                      try {
                        await reviewMutation.mutateAsync({
                          id: task.id,
                          decision: 'REJECTED',
                          feedback: reviewFeedbackText,
                        });
                        setReviewFeedbackText('');
                        toast({ title: 'Task rejected with feedback', variant: 'info' });
                      } catch (err) {
                        toast({ title: 'Rejection failed', description: err?.message, variant: 'error' });
                      }
                    }}
                  >
                    Reject / Revise
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <MessageSquarePlus className="h-4 w-4 text-brand-blue" aria-hidden="true" />
            <span>Post Task Comment</span>
          </CardTitle>
          <CardDescription>
            {capabilities.canComment
              ? 'Choose visibility explicitly before posting. Internal notes never render in client portals.'
              : 'Commenting is disabled by backend permissions.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {commentMutation.error ? (
            <Alert variant="error" title="Could not post comment" className="mb-3">
              {commentMutation.error.message}
            </Alert>
          ) : null}

          <form
            onSubmit={commentForm.handleSubmit(onSubmitComment)}
            className="space-y-4"
            noValidate
          >
            <div className="grid gap-4 sm:grid-cols-3">
              <FormField
                id="comment-visibility"
                label="Visibility boundary"
                required
                error={commentForm.formState.errors.visibility?.message}
              >
                <select
                  disabled={!capabilities.canComment || commentMutation.isPending}
                  className={selectClassName}
                  {...commentForm.register('visibility')}
                >
                  {COMMENT_VISIBILITIES.map((visibility) => (
                    <option key={visibility} value={visibility}>
                      {getCommentVisibilityMeta(visibility).label}
                    </option>
                  ))}
                </select>
              </FormField>

              <div className="sm:col-span-2">
                <Alert
                  variant={watchedCommentVisibility === 'CLIENT_VISIBLE' ? 'info' : 'warning'}
                  title={
                    watchedCommentVisibility === 'CLIENT_VISIBLE'
                      ? 'Client-Visible Update'
                      : 'Internal Staff Note'
                  }
                >
                  {getCommentVisibilityMeta(watchedCommentVisibility).description}
                </Alert>
              </div>
            </div>

            <FormField
              id="comment-body"
              label="Comment"
              required
              error={commentForm.formState.errors.body?.message}
            >
              <Textarea
                rows={3}
                disabled={!capabilities.canComment || commentMutation.isPending}
                placeholder="Write a staff note or client-visible status update..."
                {...commentForm.register('body')}
              />
            </FormField>

            <div className="flex justify-end">
              <Button
                type="submit"
                disabled={!capabilities.canComment || commentMutation.isPending}
              >
                {commentMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Posting...</span>
                  </>
                ) : (
                  <span>Post Comment</span>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <section aria-label="Separated internal and client-visible task communications">
        <div className="grid gap-6 lg:grid-cols-2">
          <VisibilitySectionList
            title="Internal Staff Notes & Activity"
            ariaLabel="Internal only notes and activity"
            badgeVariant="internal"
            badgeLabel="Internal Only"
            badgeIcon={Lock}
            bannerText="Restricted to internal staff. Never shared with or rendered inside client portal views."
            comments={internalComments}
            activities={internalActivities}
            emptyCommentsText="No internal staff notes recorded yet."
            emptyActivitiesText="No internal-only activity entries recorded yet."
            containerClassName="border-navy-800/30 bg-surface-canvas/40"
          />

          <VisibilitySectionList
            title="Client-Visible Updates & Activity"
            ariaLabel="Client-visible updates and activity"
            badgeVariant="success"
            badgeLabel="Client-Visible"
            badgeIcon={Eye}
            bannerText="Approved updates and milestone progress eligible for client-facing visibility."
            comments={clientVisibleComments}
            activities={clientVisibleActivities}
            emptyCommentsText="No client-visible updates posted yet."
            emptyActivitiesText="No client-visible activity entries recorded yet."
            containerClassName="border-brand-teal/40 bg-brand-teal/5"
          />
        </div>
      </section>

      <TaskFormDialog
        open={dialogState.open}
        onOpenChange={(open) => setDialogState((prev) => ({ ...prev, open }))}
        mode={dialogState.mode}
        task={task}
        capabilities={capabilities}
      />
    </div>
  );
}
