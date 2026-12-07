import * as React from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  OctagonAlert,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import {
  formatTaskDate,
  getTaskPriorityMeta,
  getTaskStatusMeta,
  isTaskBlocked,
  isTaskOverdue,
  toTaskDateKey,
} from '@/features/tasks/constants/taskVocabulary';
import { cn } from '@/lib/utils/cn';

const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function formatMonthTitle(year, monthIndex) {
  return new Intl.DateTimeFormat('en-IN', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(year, monthIndex, 1));
}

/**
 * Monthly calendar schedule grid grouping tasks by dueDate.
 */
export function TaskCalendarView({ tasks = [], initialMonth }) {
  const baseDate = React.useMemo(
    () =>
      initialMonth instanceof Date && !Number.isNaN(initialMonth.getTime())
        ? initialMonth
        : new Date(),
    [initialMonth]
  );

  const [cursor, setCursor] = React.useState(() => ({
    year: baseDate.getFullYear(),
    month: baseDate.getMonth(),
  }));

  const todayKey = toTaskDateKey(new Date());

  const { tasksByDate, unscheduledTasks } = React.useMemo(() => {
    const grouped = new Map();
    const unscheduled = [];

    for (const task of tasks) {
      const key = toTaskDateKey(task.dueDate);
      if (!key) {
        unscheduled.push(task);
        continue;
      }
      const list = grouped.get(key) || [];
      list.push(task);
      grouped.set(key, list);
    }

    return { tasksByDate: grouped, unscheduledTasks: unscheduled };
  }, [tasks]);

  const calendarCells = React.useMemo(() => {
    const firstOfMonth = new Date(cursor.year, cursor.month, 1);
    const startWeekday = firstOfMonth.getDay();
    const daysInMonth = new Date(cursor.year, cursor.month + 1, 0).getDate();
    const totalCells = Math.ceil((startWeekday + daysInMonth) / 7) * 7;

    const cells = [];
    for (let index = 0; index < totalCells; index += 1) {
      const dayNumber = index - startWeekday + 1;
      if (dayNumber < 1 || dayNumber > daysInMonth) {
        cells.push({
          key: `empty-${index}`,
          inMonth: false,
          dateKey: '',
          dayNumber: null,
          tasks: [],
        });
      } else {
        const monthStr = String(cursor.month + 1).padStart(2, '0');
        const dayStr = String(dayNumber).padStart(2, '0');
        const dateKey = `${cursor.year}-${monthStr}-${dayStr}`;
        cells.push({
          key: dateKey,
          inMonth: true,
          dateKey,
          dayNumber,
          tasks: tasksByDate.get(dateKey) || [],
        });
      }
    }
    return cells;
  }, [cursor.month, cursor.year, tasksByDate]);

  const scheduledInMonthCount = React.useMemo(
    () => calendarCells.reduce((sum, cell) => sum + cell.tasks.length, 0),
    [calendarCells]
  );

  const monthTitle = formatMonthTitle(cursor.year, cursor.month);

  const goToPreviousMonth = () => {
    setCursor((prev) => {
      if (prev.month === 0) return { year: prev.year - 1, month: 11 };
      return { year: prev.year, month: prev.month - 1 };
    });
  };

  const goToNextMonth = () => {
    setCursor((prev) => {
      if (prev.month === 11) return { year: prev.year + 1, month: 0 };
      return { year: prev.year, month: prev.month + 1 };
    });
  };

  const goToTodayMonth = () => {
    const now = new Date();
    setCursor({ year: now.getFullYear(), month: now.getMonth() });
  };

  return (
    <section aria-label="Tasks calendar schedule" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-none border border-surface-border bg-surface-white px-4 py-3">
        <div className="flex items-center gap-2">
          <CalendarIcon className="h-4 w-4 text-brand-blue" aria-hidden="true" />
          <h2 className="text-base font-semibold text-navy-950">{monthTitle}</h2>
          <Badge variant="neutral">{scheduledInMonthCount} scheduled</Badge>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={goToPreviousMonth}
            aria-label="Previous month"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span>Prev</span>
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={goToTodayMonth}>
            Today
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={goToNextMonth}
            aria-label="Next month"
          >
            <span>Next</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-none border border-surface-border bg-surface-white">
        <div className="min-w-[720px]">
          <div className="grid grid-cols-7 border-b border-surface-border bg-surface-canvas text-center text-xs font-semibold font-mono text-ink-muted">
            {WEEKDAY_LABELS.map((day) => (
              <div key={day} className="px-2 py-2.5">
                {day}
              </div>
            ))}
          </div>

          <div
            role="grid"
            aria-label={`Task schedule for ${monthTitle}`}
            className="grid grid-cols-7"
          >
            {calendarCells.map((cell) => {
              const isToday = cell.inMonth && cell.dateKey === todayKey;
              return (
                <div
                  key={cell.key}
                  role="gridcell"
                  aria-label={cell.inMonth ? formatTaskDate(cell.dateKey) : undefined}
                  className={cn(
                    'min-h-[120px] border-b border-r border-surface-border p-2 align-top last:border-r-0',
                    !cell.inMonth && 'bg-surface-canvas/50',
                    isToday && 'bg-brand-blue/5'
                  )}
                >
                  {cell.inMonth ? (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span
                          className={cn(
                            'inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold',
                            isToday ? 'bg-brand-blue text-white' : 'text-ink-primary'
                          )}
                        >
                          {cell.dayNumber}
                        </span>
                        {cell.tasks.length > 0 ? (
                          <span className="text-[11px] font-medium text-ink-muted">
                            {cell.tasks.length}
                          </span>
                        ) : null}
                      </div>

                      <div className="space-y-1.5">
                        {cell.tasks.map((task) => {
                          const statusMeta = getTaskStatusMeta(task.status);
                          const priorityMeta = getTaskPriorityMeta(task.priority);
                          const blocked = isTaskBlocked(task);
                          const overdue = isTaskOverdue(task);

                          return (
                            <Link
                              key={task.id}
                              to={`/admin/tasks/${task.id}`}
                              className={cn(
                                'block rounded border p-1.5 text-xs transition-colors hover:border-brand-blue',
                                blocked
                                  ? 'border-red-300 bg-red-50/70'
                                  : overdue
                                    ? 'border-amber-300 bg-amber-50/70'
                                    : 'border-surface-border bg-surface-white'
                              )}
                            >
                              <p className="line-clamp-2 font-medium text-navy-950">{task.title}</p>
                              <div className="mt-1 flex flex-wrap items-center gap-1">
                                <span className="text-[10px] font-medium text-ink-muted">
                                  {statusMeta.label} · {priorityMeta.label}
                                </span>
                                {blocked ? (
                                  <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-red-800">
                                    <OctagonAlert className="h-3 w-3" aria-hidden="true" />
                                    Blocked
                                  </span>
                                ) : null}
                                {overdue ? (
                                  <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-amber-900">
                                    <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                                    Overdue
                                  </span>
                                ) : null}
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {unscheduledTasks.length > 0 ? (
        <div className="rounded-none border border-surface-border bg-surface-white p-4">
          <h3 className="text-sm font-semibold text-navy-950">
            Unscheduled Tasks ({unscheduledTasks.length})
          </h3>
          <ul className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {unscheduledTasks.map((task) => {
              const statusMeta = getTaskStatusMeta(task.status);
              return (
                <li
                  key={task.id}
                  className="flex items-center justify-between gap-2 rounded-md border border-surface-border px-3 py-2 text-sm"
                >
                  <Link
                    to={`/admin/tasks/${task.id}`}
                    className="truncate font-medium text-navy-950 hover:text-brand-blue hover:underline"
                  >
                    {task.title}
                  </Link>
                  <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
