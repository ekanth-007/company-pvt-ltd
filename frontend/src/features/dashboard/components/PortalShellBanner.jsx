import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';

/**
 * Accessible header and API-contract readiness banner for Phase 3 portal dashboards.
 * Communicates role scope, data boundaries, and backend integration status without
 * displaying fabricated operational counts or metrics.
 */
export function PortalShellBanner({
  title,
  subtitle,
  portalBadge,
  badgeVariant = 'info',
  phaseBadge = 'Phase 3 Structural Shell',
  user = null,
  boundaryTitle = 'Access & Data Boundary',
  boundaryMessage,
  boundaryVariant = 'info',
  apiReadinessTitle = 'API Contract Readiness',
  apiReadinessMessage,
  primaryAction = null,
  secondaryAction = null,
  isLoading = false,
}) {
  const displayRole = user?.role || (Array.isArray(user?.roles) ? user.roles[0] : null);
  const displayName = user?.name || user?.email || null;

  return (
    <section aria-labelledby="portal-dashboard-heading" className="space-y-4">
      <div className="flex flex-col gap-4 rounded-none border border-surface-border border-t-2 border-t-navy-950 bg-surface-white p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              {portalBadge ? (
                <Badge variant={badgeVariant} icon={ShieldCheck}>
                  {portalBadge}
                </Badge>
              ) : null}
              {phaseBadge ? <Badge variant="neutral">{phaseBadge}</Badge> : null}
              {displayRole ? <Badge variant="accent">Role: {displayRole}</Badge> : null}
            </div>
            {isLoading ? (
              <div className="space-y-2 pt-1">
                <Skeleton className="h-7 w-56" />
                <Skeleton className="h-4 w-full max-w-xl" />
              </div>
            ) : (
              <>
                <h1 id="portal-dashboard-heading" className="type-page-title">
                  {title}
                </h1>
                <p className="max-w-3xl text-sm leading-relaxed text-ink-muted">{subtitle}</p>
                {displayName ? (
                  <p className="text-xs font-medium text-ink-muted">
                    Signed-in session: <span className="text-ink-primary">{displayName}</span>
                  </p>
                ) : null}
              </>
            )}
          </div>

          {primaryAction || secondaryAction ? (
            <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
              {secondaryAction ? (
                <Button variant="outline" size="sm" asChild>
                  <Link to={secondaryAction.to}>
                    {secondaryAction.icon ? (
                      <secondaryAction.icon className="h-4 w-4" aria-hidden="true" />
                    ) : null}
                    <span>{secondaryAction.label}</span>
                  </Link>
                </Button>
              ) : null}
              {primaryAction ? (
                <Button variant="primary" size="sm" asChild>
                  <Link to={primaryAction.to}>
                    {primaryAction.icon ? (
                      <primaryAction.icon className="h-4 w-4" aria-hidden="true" />
                    ) : null}
                    <span>{primaryAction.label}</span>
                  </Link>
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {boundaryMessage ? (
            <Alert variant={boundaryVariant} title={boundaryTitle}>
              {boundaryMessage}
            </Alert>
          ) : null}
          {apiReadinessMessage ? (
            <Alert variant="warning" title={apiReadinessTitle}>
              {apiReadinessMessage}
            </Alert>
          ) : null}
        </div>
      </div>
    </section>
  );
}
