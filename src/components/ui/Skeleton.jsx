import { cn } from '@/lib/utils/cn';

/**
 * Loading placeholder skeleton.
 */
export function Skeleton({ className, ...props }) {
  return (
    <div
      aria-hidden="true"
      className={cn('animate-pulse rounded-md bg-surface-border/70', className)}
      {...props}
    />
  );
}
