import { Skeleton } from '@/components/ui/Skeleton';

/**
 * Accessible skeleton fallback rendered while React.lazy route chunks load.
 */
export function RouteLoadingFallback() {
  return (
    <div
      role="status"
      aria-label="Loading page"
      className="mx-auto w-full max-w-7xl space-y-6 px-4 py-12 sm:px-6 lg:px-8"
    >
      <div className="space-y-3 border border-surface-border bg-surface-white p-6">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-8 w-2/3 max-w-md" />
        <Skeleton className="h-4 w-full max-w-xl" />
      </div>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="hidden h-40 w-full lg:block" />
      </div>
    </div>
  );
}
