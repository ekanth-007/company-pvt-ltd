import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Loader2 } from 'lucide-react';
import { http } from '@/services/api/http';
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
  'assigneeId',
  'assigneeName',
  'projectId',
  'milestoneId',
  'projectName',
  'dueDate',
  'blockedReason',
]);

function useTaskDialogOptions(enabled, selectedProjectId) {
  const staffQuery = useQuery({
    queryKey: ['tasks', 'dialog-staff-options'],
    queryFn: async () => {
      try {
        const { data } = await http.get('/team/assignees');
        return Array.isArray(data) ? data : [];
      } catch {
        return [];
      }
    },
    enabled: Boolean(enabled),
  });

  const projectsQuery = useQuery({
    queryKey: ['tasks', 'dialog-project-options'],
    queryFn: async () => {
      try {
        const { data } = await http.get('/projects', { params: { page: 1, pageSize: 100 } });
        return Array.isArray(data?.items) ? data.items : [];
      } catch {
        return [];
      }
    },
    enabled: Boolean(enabled),
  });

  const milestonesQuery = useQuery({
    queryKey: ['tasks', 'dialog-milestone-options', selectedProjectId],
    queryFn: async () => {
      try {
        const { data } = await http.get(`/projects/${encodeURIComponent(selectedProjectId)}/milestones`, {
          params: { page: 1, pageSize: 50 },
        });
        return Array.isArray(data?.items) ? data.items : [];
      } catch {
        return [];
      }
    },
    enabled: Boolean(enabled && selectedProjectId),
  });

  return {
    staffOptions: staffQuery.data || [],
    projectOptions: projectsQuery.data || [],
    milestoneOptions: milestonesQuery.data || [],
  };
}

function mapTaskToFormValues(task) {
  if (!task) return taskCreateDefaultValues;
  return {
    title: task.title || '',
    description: task.description || '',
    status: TASK_STATUSES.includes(task.status) ? task.status : 'TODO',
    priority: TASK_PRIORITIES.includes(task.priority) ? task.priority : 'MEDIUM',
    assigneeId: task.assigneeId ? String(task.assigneeId) : '',
    assigneeName: task.assigneeName || '',
    projectId: task.projectId ? String(task.projectId) : '',
    milestoneId: task.milestoneId ? String(task.milestoneId) : '',
    projectName: task.projectName || '',
    dueDate: task.dueDate ? String(task.dueDate).slice(0, 10) : '',
    blockedReason: task.blockedReason || '',
  };
}

function AssignTaskDialogContent({ open, onOpenChange, task, canAssign }) {
  const { toast } = useToast();
  const { staffOptions } = useTaskDialogOptions(open);
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(taskAssignSchema),
    defaultValues: {
      assigneeId: task?.assigneeId ? String(task.assigneeId) : '',
      assigneeName: task?.assigneeName || '',
      note: '',
    },
  });

  React.useEffect(() => {
    if (open) {
      reset({
        assigneeId: task?.assigneeId ? String(task.assigneeId) : '',
        assigneeName: task?.assigneeName || '',
        note: '',
      });
    }
  }, [open, task, reset]);

  const watchedAssigneeId = watch('assigneeId');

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
      assigneeId: values.assigneeId ? Number(values.assigneeId) : undefined,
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
        {staffOptions.length > 0 ? (
          <div className="space-y-1.5">
            <label htmlFor="assign-task-member-select" className="text-sm font-medium text-navy-950">
              Select team member
            </label>
            <select
              id="assign-task-member-select"
              aria-label="Select team member"
              className={selectClassName}
              value={watchedAssigneeId || ''}
              onChange={(e) => {
                const pickedId = e.target.value;
                setValue('assigneeId', pickedId);
                const member = staffOptions.find((u) => String(u.id) === pickedId);
                if (member) {
                  setValue('assigneeName', member.name || member.fullName || '');
                }
              }}
            >
              <option value="">Choose team member...</option>
              {staffOptions.map((u) => (
                <option key={u.id} value={String(u.id)}>
                  {u.name || u.fullName} ({u.role})
                </option>
              ))}
            </select>
          </div>
        ) : null}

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

  const [dialogProjectId, setDialogProjectId] = React.useState(task?.projectId ? String(task.projectId) : '');
  const { staffOptions, projectOptions, milestoneOptions } = useTaskDialogOptions(
    open && !isAssignMode,
    dialogProjectId
  );
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(taskFormSchema),
    defaultValues: isEditMode ? mapTaskToFormValues(task) : taskCreateDefaultValues,
  });

  const watchedStatus = watch('status');
  const watchedAssigneeId = watch('assigneeId');
  const watchedProjectId = watch('projectId');
  const watchedMilestoneId = watch('milestoneId');

  React.useEffect(() => {
    setDialogProjectId(watchedProjectId || '');
  }, [watchedProjectId]);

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
    const payload = {
      ...values,
      assigneeId: values.assigneeId ? Number(values.assigneeId) : undefined,
      milestoneId: values.milestoneId ? Number(values.milestoneId) : undefined,
    };
    if (isEditMode && task?.id) {
      updateMutation.mutate({ id: task.id, ...payload });
    } else {
      createMutation.mutate(payload);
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
              <div className="space-y-2">
                {staffOptions.length > 0 ? (
                  <div>
                    <label htmlFor="task-form-member-select" className="mb-1 block text-xs font-medium text-ink-muted">
                      Select team member
                    </label>
                    <select
                      id="task-form-member-select"
                      aria-label="Select team member"
                      className={selectClassName}
                      value={watchedAssigneeId || ''}
                      onChange={(e) => {
                        const pickedId = e.target.value;
                        setValue('assigneeId', pickedId);
                        const member = staffOptions.find((u) => String(u.id) === pickedId);
                        if (member) {
                          setValue('assigneeName', member.name || member.fullName || '');
                        }
                      }}
                    >
                      <option value="">Choose team member...</option>
                      {staffOptions.map((u) => (
                        <option key={u.id} value={String(u.id)}>
                          {u.name || u.fullName} ({u.role})
                        </option>
                      ))}
                    </select>
                  </div>
                ) : null}
                <FormField
                  id="task-form-assignee"
                  label="Assignee"
                  error={errors.assigneeName?.message}
                >
                  <Input placeholder="e.g., Ananya Kulkarni" {...register('assigneeName')} />
                </FormField>
              </div>

              <div className="space-y-2">
                {projectOptions.length > 0 ? (
                  <div>
                    <label htmlFor="task-form-project-select" className="mb-1 block text-xs font-medium text-ink-muted">
                      Select active project
                    </label>
                    <select
                      id="task-form-project-select"
                      aria-label="Select active project"
                      className={selectClassName}
                      value={watchedProjectId || ''}
                      onChange={(e) => {
                        const pickedId = e.target.value;
                        setValue('projectId', pickedId);
                        const proj = projectOptions.find((p) => String(p.id) === pickedId);
                        if (proj) {
                          setValue('projectName', proj.name || '');
                        }
                      }}
                    >
                      <option value="">Choose project...</option>
                      {projectOptions.map((p) => (
                        <option key={p.id} value={String(p.id)}>
                          {p.code ? `${p.code} — ${p.name}` : p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : null}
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
            </div>

            <FormField
              id="task-form-project-id"
              label="Project ID"
              hint="Optional backend project reference ID"
              error={errors.projectId?.message}
            >
              <Input placeholder="e.g., prj-401" {...register('projectId')} />
            </FormField>

            {milestoneOptions.length > 0 ? (
              <div>
                <label htmlFor="task-form-milestone-select" className="mb-1 block text-xs font-medium text-ink-muted">
                  Select milestone (optional)
                </label>
                <select
                  id="task-form-milestone-select"
                  aria-label="Select milestone"
                  className={selectClassName}
                  value={watchedMilestoneId || ''}
                  onChange={(e) => setValue('milestoneId', e.target.value)}
                >
                  <option value="">None (project-level task)</option>
                  {milestoneOptions.map((m) => (
                    <option key={m.id} value={String(m.id)}>
                      {m.title} ({m.status})
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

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
