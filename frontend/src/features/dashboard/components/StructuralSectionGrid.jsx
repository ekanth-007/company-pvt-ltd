import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';

/**
 * Responsive structural module grid for portal dashboards.
 * Renders accessible module entry cards matching navigation items without fake metrics.
 */
export function StructuralSectionGrid({
  heading = 'Workspace Modules',
  description = 'Available modules scoped by your portal role and permissions.',
  items = [],
  isLoading = false,
  actionLabel = 'Open module',
  emptyTitle = 'No modules available for this session',
  emptyDescription = 'Your current role or permission set does not expose modules in this section.',
  headingId = 'portal-modules-heading',
}) {
  return (
    <section aria-labelledby={headingId} className="space-y-4">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id={headingId} className="text-lg font-semibold text-navy-950">
            {heading}
          </h2>
          {description ? <p className="text-sm text-ink-muted">{description}</p> : null}
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <Card key={idx}>
              <CardHeader>
                <Skeleton className="h-5 w-28" />
                <Skeleton className="h-6 w-44" />
                <Skeleton className="h-4 w-full" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-4 w-3/4" />
              </CardContent>
              <CardFooter>
                <Skeleton className="h-9 w-32" />
              </CardFooter>
            </Card>
          ))}
        </div>
      ) : items.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>{emptyTitle}</CardTitle>
            <CardDescription>{emptyDescription}</CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.id || item.to} className="flex flex-col justify-between">
                <div>
                  <CardHeader className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-md bg-brand-blue/10 text-brand-blue">
                        {Icon ? <Icon className="h-4 w-4" aria-hidden="true" /> : null}
                      </span>
                      {item.category ? <Badge variant="neutral">{item.category}</Badge> : null}
                    </div>
                    <CardTitle>{item.label}</CardTitle>
                    {item.description ? (
                      <CardDescription>{item.description}</CardDescription>
                    ) : null}
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div className="rounded-md border border-dashed border-surface-border bg-surface-canvas/70 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-ink-muted">Data slot</span>
                        <Badge variant="info">{item.apiStatus || 'API contract pending'}</Badge>
                      </div>
                      <div className="mt-2.5 space-y-1.5" aria-hidden="true">
                        <Skeleton className="h-2.5 w-3/4" />
                        <Skeleton className="h-2.5 w-1/2" />
                      </div>
                    </div>
                  </CardContent>
                </div>
                <CardFooter className="justify-between">
                  <Button variant="outline" size="sm" asChild className="w-full justify-between">
                    <Link to={item.to}>
                      <span>{actionLabel}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
}
