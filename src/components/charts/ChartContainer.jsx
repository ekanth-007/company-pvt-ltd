import { ResponsiveContainer } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';

/**
 * Shared accessible Recharts wrapper with loading, empty, and error states.
 */
export function ChartContainer({
  title,
  description,
  isLoading = false,
  isEmpty = false,
  error = null,
  onRetry,
  height = 280,
  ariaLabel,
  children,
}) {
  return (
    <Card>
      <CardHeader>
        {title ? <CardTitle>{title}</CardTitle> : null}
        {description ? <CardDescription>{description}</CardDescription> : null}
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Skeleton className="w-full" style={{ height }} />
        ) : error ? (
          <ErrorState
            title="Chart unavailable"
            description={error?.message || 'Unable to load chart data.'}
            onRetry={onRetry}
          />
        ) : isEmpty ? (
          <EmptyState
            title="No chart data"
            description="No metrics available for the selected range."
          />
        ) : (
          <div
            role="img"
            aria-label={ariaLabel || title || 'Data visualization'}
            style={{ width: '100%', height }}
          >
            <ResponsiveContainer width="100%" height="100%">
              {children}
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
