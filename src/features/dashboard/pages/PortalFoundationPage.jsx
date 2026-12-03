import { Alert } from '@/components/feedback/Alert';
import { Badge } from '@/components/ui/Badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';

/**
 * Reusable Phase 1 portal shell landing view.
 * Feature modules (Phases 4-10) will replace these workspace routes sequentially.
 */
export function PortalFoundationPage({
  title,
  subtitle,
  boundaryNotice,
  badgeLabel = 'Phase 1 Shell',
  badgeVariant = 'info',
}) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="type-page-title">{title}</h1>
          <p className="mt-1 text-sm text-ink-muted">{subtitle}</p>
        </div>
        <Badge variant={badgeVariant}>{badgeLabel}</Badge>
      </div>

      {boundaryNotice ? (
        <Alert variant="info" title="Access &amp; data boundary">
          {boundaryNotice}
        </Alert>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Navigation &amp; Shell</CardTitle>
            <CardDescription>
              Responsive desktop sidebar, topbar, breadcrumbs, and mobile drawer navigation are
              active.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-ink-muted">
            Keyboard focus rings and reduced-motion preferences are enabled globally.
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>API Contract Pending</CardTitle>
            <CardDescription>
              Centralized Axios client and TanStack Query provider are ready for backend endpoints.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-ink-muted">
            No endpoints or production metrics are invented in Phase 1.
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
