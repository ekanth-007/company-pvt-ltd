import { Link } from 'react-router-dom';
import { Alert } from '@/components/feedback/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';

/**
 * Structural sub-route placeholder inside a guarded portal shell for feature modules
 * scheduled in Phases 4–10.
 */
export function PortalModuleShell({
  title,
  subtitle,
  boundaryNotice,
  badgeLabel = 'Module Shell',
  badgeVariant = 'info',
  dashboardPath = '/',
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
        <Alert variant="info" title="Module & API boundary">
          {boundaryNotice}
        </Alert>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Scheduled Feature Workspace</CardTitle>
          <CardDescription>
            This route is protected and wired into role-aware portal navigation. Detailed records
            and actions will activate once its scheduled phase and backend OpenAPI contract are
            delivered.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild variant="outline" size="sm">
            <Link to={dashboardPath}>Return to Dashboard</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
