import * as React from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Calendar,
  FolderKanban,
  OctagonAlert,
  Pencil,
  User,
  UserPlus,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import {
  formatTaskDate,
  getTaskPriorityMeta,
  getTaskStatusMeta,
  isTaskBlocked,
  isTaskOverdue,
  TASK_STATUSES,
} from '@/features/tasks/constants/taskVocabulary';

/**
 * Kanban board grouped by Phase 6 task statuses.
 * Drag-and-drop and inline status selectors are strictly gated by capabilities.canChangeStatus.
 */
export function TaskKanbanBoard({
  tasks = [],
  statusFilter = 'ALL',
  capabilities = {},
  onStatusChange,
  onEditTask,
  onAssignTask,
  isUpdatingStatus = false,
}) {
  const [draggedTaskId, setDraggedTaskId] = React.useState(null);
  const canChangeStatus = Boolean(capabilities.canChangeStatus);
  const canEdit = Boolean(capabilities.canEdit);
  const canAssign = Boolean(capabilities.canAssign);

  const visibleStatuses = React.useMemo(() => {
    const normalized = String(statusFilter || 'ALL')
      .trim()
      .toUpperCase();
    if (normalized !== 'ALL' && TASK_STATUSES.includes(normalized)) {
      return [normalized];
    }
    return TASK_STATUSES;
  }, [statusFilter]);

  const tasksByStatus = React.useMemo(() => {
    const map = Object.fromEntries(TASK_STATUSES.map((status) => [status, []]));
    for (const task of tasks) {
      const bucket = map[task.status] ? task.status : 'TODO';
      map[bucket].push(task);
    }
    return map;
  }, [tasks]);

  const handleDropOnColumn = (targetStatus) => {
    if (!canChangeStatus || !draggedTaskId) return;
    const draggedTask = tasks.find((entry) => entry.id === draggedTaskId);
    setDraggedTaskId(null);
    if (!draggedTask || draggedTask.status === targetStatus) return;
    onStatusChange?.(draggedTask, targetStatus);
  };

  return (
    <div
      role="region"
      aria-label="Tasks Kanban board"
      className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6"
    >
      {visibleStatuses.map((status) => {
        const meta = getTaskStatusMeta(status);
        const columnTasks = tasksByStatus[status] || [];

        return (
          <section
            key={status}
            aria-label={`${meta.label} status column`}
            onDragOver={(event) => {
              if (canChangeStatus) {
                event.preventDefault();
              }
            }}
            onDrop={() => handleDropOnColumn(status)}
            className="flex min-h-[260px] flex-col rounded-none border border-surface-border bg-surface-canvas/70 p-3"
          >
            <header className="mb-3 flex items-center justify-between gap-2 border-b border-surface-border pb-2">
              <div className="flex items-center gap-2">
                <Badge variant={meta.variant}>{meta.label}</Badge>
              </div>
              <span className="rounded-full bg-surface-white px-2 py-0.5 text-xs font-semibold text-ink-muted">
                {columnTasks.length}
              </span>
            </header>

            <div className="flex flex-1 flex-col gap-3">
              {columnTasks.length === 0 ? (
                <p className="rounded-md border border-dashed border-surface-border bg-surface-white/60 px-3 py-6 text-center text-xs text-ink-muted">
                  No tasks in {meta.label}
                </p>
              ) : (
                columnTasks.map((task) => {
                  const priorityMeta = getTaskPriorityMeta(task.priority);
                  const blocked = isTaskBlocked(task);
                  const overdue = isTaskOverdue(task);

                  return (
                    <article
                      key={task.id}
                      draggable={canChangeStatus}
                      onDragStart={() => setDraggedTaskId(task.id)}
                      onDragEnd={() => setDraggedTaskId(null)}
                      className="space-y-2.5 rounded-none border border-surface-border bg-surface-white p-3 transition-shadow hover:shadow-md"
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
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

                      <div className="space-y-1">
                        <Link
                          to={`/admin/tasks/${task.id}`}
                          className="block text-sm font-semibold text-navy-950 hover:text-brand-blue hover:underline"
                        >
                          {task.title}
                        </Link>
                        {task.projectName ? (
                          <p className="flex items-center gap-1 text-xs text-ink-muted">
                            <FolderKanban className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span className="truncate">{task.projectName}</span>
                          </p>
                        ) : null}
                      </div>

                      {blocked && task.blockedReason ? (
                        <p className="rounded border border-red-200 bg-red-50 px-2 py-1 text-xs text-red-900">
                          {task.blockedReason}
                        </p>
                      ) : null}

                      <div className="space-y-1 border-t border-surface-border pt-2 text-xs text-ink-muted">
                        <p className="flex items-center gap-1.5">
                          <User className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span className="truncate">{task.assigneeName || 'Unassigned'}</span>
                        </p>
                        <p className="flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>Due: {formatTaskDate(task.dueDate)}</span>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <select
                          aria-label={`Change status for ${task.title}`}
                          value={task.status}
                          disabled={!canChangeStatus || isUpdatingStatus}
                          onChange={(event) => onStatusChange?.(task, event.target.value)}
                          className="h-8 min-w-0 flex-1 rounded-md border border-surface-border bg-surface-white px-2 text-xs text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue disabled:cursor-not-allowed disabled:bg-surface-canvas disabled:opacity-60"
                        >
                          {TASK_STATUSES.map((optionStatus) => (
                            <option key={optionStatus} value={optionStatus}>
                              {getTaskStatusMeta(optionStatus).label}
                            </option>
                          ))}
                        </select>

                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={!canAssign}
                          onClick={() => onAssignTask?.(task)}
                          aria-label={`Assign ${task.title}`}
                          title={canAssign ? 'Assign task' : 'Assignment requires permission'}
                        >
                          <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>

                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={!canEdit}
                          onClick={() => onEditTask?.(task)}
                          aria-label={`Edit ${task.title}`}
                          title={canEdit ? 'Edit task' : 'Editing requires permission'}
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
