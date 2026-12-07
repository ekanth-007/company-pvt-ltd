import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Loader2 } from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { useToast } from '@/components/feedback/ToastProvider';
import { FormField } from '@/components/forms/FormField';
import { Button } from '@/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import {
  getTaskPriorityMeta,
  getTaskStatusMeta,
  TASK_PRIORITIES,
  TASK_STATUSES,
} from '@/features/tasks/constants/taskVocabulary';
import {
  useAssignTaskMutation,
  useCreateTaskMutation,
  useUpdateTaskMutation,
} from '@/features/tasks/hooks/useTaskQueries';
import {
  taskAssignSchema,
  taskCreateDefaultValues,
  taskFormSchema,
} from '@/features/tasks/schemas/taskSchemas';

const selectClassName =
  'flex h-10 w-full rounded-md border border-surface-border bg-surface-white px-3 py-2 text-sm text-ink-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-surface-canvas disabled:opacity-60 aria-[invalid=true]:border-red-500';

const TASK_FORM_FIELDS = new Set([
  'title',
  'description',
  'status',
  'priority',
  'assigneeName',
  'projectId',
  'projectName',
  'dueDate',
  'blockedReason',
]);

function mapTaskToFormValues(task) {
  if (!task) return taskCreateDefaultValues;
  return {
    title: task.title || '',
    description: task.description || '',
    status: TASK_STATUSES.includes(task.status) ? task.status : 'TODO',
    priority: TASK_PRIORITIES.includes(task.priority) ? task.priority : 'MEDIUM',
    assigneeName: task.assigneeName || '',
    projectId: task.projectId || '',
    projectName: task.projectName || '',
    dueDate: task.dueDate ? String(task.dueDate).slice(0, 10) : '',
    blockedReason: task.blockedReason || '',
  };
}

function AssignTaskDialogContent({ open, onOpenChange, task, canAssign }) {
  const { toast } = useToast();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(taskAssignSchema),
    defaultValues: {
      assigneeName: task?.assigneeName || '',
      note: '',
    },
  });

  React.useEffect(() => {
    if (open) {
      reset({
        assigneeName: task?.assigneeName || '',
        note: '',
      });
    }
  }, [open, task, reset]);

  const assignMutation = useAssignTaskMutation({
    onSuccess: (result) => {
      toast({
        title: 'Task assigned',
        description: `Assigned to ${result.item?.assigneeName || 'selected team member'}.`,
        variant: 'success',
      });
      onOpenChange(false);
    },
    onError: (error) => {
      if (error?.fieldErrors && typeof error.fieldErrors === 'object') {
        if (error.fieldErrors.assigneeName) {
          setError('assigneeName', {
            type: 'server',
            message: String(error.fieldErrors.assigneeName),
          });
        }
        if (error.fieldErrors.note) {
          setError('note', { type: 'server', message: String(error.fieldErrors.note) });
        }
      }
    },
  });

  const onSubmit = (values) => {
    if (!canAssign || !task?.id) return;
    assignMutation.mutate({
      id: task.id,
      assigneeName: values.assigneeName,
      note: values.note,
    });
  };

  return (
    <DialogContent className="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>Assign Task</DialogTitle>
        <DialogDescription>
          Assign or reassign <span className="font-medium text-navy-950">{task?.title}</span>.
          Permissions are enforced by the backend contract.
        </DialogDescription>
      </DialogHeader>

      {assignMutation.error ? (
        <Alert variant="error" title="Could not assign task">
          {assignMutation.error.message}
        </Alert>
      ) : null}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <FormField
          id="assign-task-assignee"
          label="Assignee name"
          required
          error={errors.assigneeName?.message}
        >
          <Input placeholder="e.g., Ananya Kulkarni" {...register('assigneeName')} />
        </FormField>

        <FormField id="assign-task-note" label="Handover note" error={errors.note?.message}>
          <Textarea
            rows={3}
            placeholder="Optional context for the new assignee..."
            {...register('note')}
          />
        </FormField>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" disabled={!canAssign || assignMutation.isPending}>
            {assignMutation.isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Assigning...</span>
              </>
            ) : (
              <span>Save Assignment</span>
            )}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}

/**
 * Reusable dialog for creating, editing, or assigning a task.
 */
export function TaskFormDialog({
  open,
  onOpenChange,
  mode = 'create',
  task = null,
  capabilities = {},
}) {
  const { toast } = useToast();
  const isEditMode = mode === 'edit';
  const isAssignMode = mode === 'assign';
  const canSubmit = isAssignMode
    ? Boolean(capabilities.canAssign)
    : isEditMode
      ? Boolean(capabilities.canEdit)
      : Boolean(capabilities.canCreate);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(taskFormSchema),
    defaultValues: isEditMode ? mapTaskToFormValues(task) : taskCreateDefaultValues,
  });

  const watchedStatus = watch('status');

  const createMutation = useCreateTaskMutation({
    onSuccess: (result) => {
      toast({
        title: 'Task created',
        description: `${result.item?.title || 'Task'} was added to the workspace.`,
        variant: 'success',
      });
      reset(taskCreateDefaultValues);
      onOpenChange(false);
    },
    onError: (error) => {
      if (error?.fieldErrors && typeof error.fieldErrors === 'object') {
        for (const [field, message] of Object.entries(error.fieldErrors)) {
          if (TASK_FORM_FIELDS.has(field) && message) {
            setError(field, { type: 'server', message: String(message) });
          }
        }
      }
    },
  });

  const updateMutation = useUpdateTaskMutation({
    onSuccess: (result) => {
      toast({
        title: 'Task updated',
        description: `${result.item?.title || 'Task'} was saved.`,
        variant: 'success',
      });
      onOpenChange(false);
    },
    onError: (error) => {
      if (error?.fieldErrors && typeof error.fieldErrors === 'object') {
        for (const [field, message] of Object.entries(error.fieldErrors)) {
          if (TASK_FORM_FIELDS.has(field) && message) {
            setError(field, { type: 'server', message: String(message) });
          }
        }
      }
    },
  });

  React.useEffect(() => {
    if (open && !isAssignMode) {
      reset(isEditMode ? mapTaskToFormValues(task) : taskCreateDefaultValues);
    }
  }, [open, isAssignMode, isEditMode, task, reset]);

  const activeMutation = isEditMode ? updateMutation : createMutation;

  const handleClose = (nextOpen) => {
    if (!nextOpen) {
      createMutation.reset();
      updateMutation.reset();
    }
    onOpenChange(nextOpen);
  };

  const onSubmit = (values) => {
    if (!canSubmit) return;
    if (isEditMode && task?.id) {
      updateMutation.mutate({ id: task.id, ...values });
    } else {
      createMutation.mutate(values);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      {isAssignMode ? (
        <AssignTaskDialogContent
          open={open}
          onOpenChange={handleClose}
          task={task}
          canAssign={Boolean(capabilities.canAssign)}
        />
      ) : (
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{isEditMode ? 'Edit Task' : 'New Task'}</DialogTitle>
            <DialogDescription>
              {isEditMode
                ? 'Update task details, schedule, or priority. Actions follow backend capabilities.'
                : 'Create a delivery task and optionally relate it to a project and assignee.'}
            </DialogDescription>
          </DialogHeader>

          {activeMutation.error ? (
            <Alert
              variant="error"
              title={isEditMode ? 'Could not update task' : 'Could not create task'}
            >
              {activeMutation.error.message}
            </Alert>
          ) : null}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <FormField
              id="task-form-title"
              label="Task title"
              required
              error={errors.title?.message}
            >
              <Input
                placeholder="e.g., Finalize Spring Boot webhook verification"
                {...register('title')}
              />
            </FormField>

            <FormField
              id="task-form-description"
              label="Description"
              error={errors.description?.message}
            >
              <Textarea
                rows={3}
                placeholder="Scope, acceptance criteria, or technical notes..."
                {...register('description')}
              />
            </FormField>

            <div className="grid gap-4 sm:grid-cols-3">
              <FormField
                id="task-form-status"
                label="Status"
                required
                error={errors.status?.message}
              >
                <select className={selectClassName} {...register('status')}>
                  {TASK_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {getTaskStatusMeta(status).label}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField
                id="task-form-priority"
                label="Priority"
                required
                error={errors.priority?.message}
              >
                <select className={selectClassName} {...register('priority')}>
                  {TASK_PRIORITIES.map((priority) => (
                    <option key={priority} value={priority}>
                      {getTaskPriorityMeta(priority).label}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField id="task-form-due-date" label="Due date" error={errors.dueDate?.message}>
                <Input type="date" {...register('dueDate')} />
              </FormField>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                id="task-form-assignee"
                label="Assignee"
                error={errors.assigneeName?.message}
              >
                <Input placeholder="e.g., Ananya Kulkarni" {...register('assigneeName')} />
              </FormField>

              <FormField
                id="task-form-project"
                label="Project name"
                error={errors.projectName?.message}
              >
                <Input
                  placeholder="e.g., Sahyadri Client Portal Modernization"
                  {...register('projectName')}
                />
              </FormField>
            </div>

            <FormField
              id="task-form-project-id"
              label="Project ID"
              hint="Optional backend project reference ID"
              error={errors.projectId?.message}
            >
              <Input placeholder="e.g., prj-401" {...register('projectId')} />
            </FormField>

            {watchedStatus === 'BLOCKED' ? (
              <FormField
                id="task-form-blocked-reason"
                label="Blocked reason"
                hint="Explain the dependency or blocker visible to the team."
                error={errors.blockedReason?.message}
              >
                <Textarea
                  rows={2}
                  placeholder="Waiting on external vendor signing secret..."
                  {...register('blockedReason')}
                />
              </FormField>
            ) : null}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => handleClose(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={!canSubmit || activeMutation.isPending}>
                {activeMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <span>{isEditMode ? 'Save Changes' : 'Create Task'}</span>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      )}
    </Dialog>
  );
}
