import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { cn } from '@/lib/utils/cn';

/**
 * Shared accessible data table supporting loading, empty, and error states.
 */
export function DataTable({
  columns = [],
  data = [],
  rowKey = 'id',
  caption,
  isLoading = false,
  error = null,
  onRetry,
  emptyTitle = 'No records found',
  emptyDescription = 'There are no items to display right now.',
  className,
}) {
  if (isLoading) {
    return (
      <div
        className={cn(
          'overflow-hidden rounded-lg border border-surface-border bg-surface-white p-4',
          className
        )}
        aria-busy="true"
        aria-label="Loading table data"
      >
        <div className="space-y-3">
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <ErrorState
        title="Unable to load table"
        description={error?.message || 'An error occurred while loading records.'}
        onRetry={onRetry}
        className={className}
      />
    );
  }

  if (!data || data.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} className={className} />;
  }

  return (
    <div
      className={cn(
        'w-full overflow-x-auto rounded-lg border border-surface-border bg-surface-white shadow-soft',
        className
      )}
    >
      <table className="w-full min-w-[600px] border-collapse text-left text-sm">
        {caption ? <caption className="sr-only">{caption}</caption> : null}
        <thead className="border-b border-surface-border bg-surface-canvas text-xs font-semibold uppercase tracking-wide text-ink-muted">
          <tr>
            {columns.map((col) => (
              <th key={col.key} scope="col" className={cn('px-4 py-3', col.headerClassName)}>
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-surface-border">
          {data.map((row, index) => {
            const key = typeof rowKey === 'function' ? rowKey(row, index) : (row[rowKey] ?? index);
            return (
              <tr key={key} className="transition-colors hover:bg-surface-canvas/60">
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={cn('px-4 py-3 align-middle text-ink-primary', col.cellClassName)}
                  >
                    {col.render ? col.render(row) : (row[col.key] ?? '—')}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
