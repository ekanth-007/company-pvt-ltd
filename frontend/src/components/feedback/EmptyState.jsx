import { Inbox } from 'lucide-react';
import { cn } from '@/lib/utils/cn';

/**
 * Standard empty state for lists, tables, and panels.
 */
export function EmptyState({
  icon: Icon = Inbox,
  title = 'Nothing here yet',
  description = 'No records match your current view.',
  action,
  className,
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-none border border-dashed border-surface-border bg-surface-white px-6 py-10 text-center',
        className
      )}
    >
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-none border border-surface-border bg-surface-canvas text-ink-muted">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="text-base font-semibold text-navy-950">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-ink-muted">{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
