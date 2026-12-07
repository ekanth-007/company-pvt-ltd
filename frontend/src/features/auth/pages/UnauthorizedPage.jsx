import * as React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Home, LogIn, ShieldAlert } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/Card';
import { useOptionalAuth } from '@/features/auth/hooks/useAuth';
import { getDefaultRouteForUser, ROLE_LABELS } from '@/features/auth/services/authService';
import { useBlueprintReveal } from '@/hooks/useBlueprintReveal';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

/**
 * HTTP 403 — Distinct from 401/session-expired.
 * Displayed when an authenticated user lacks backend permission for a resource.
 */
export function UnauthorizedPage() {
  useDocumentTitle('Access Denied');
  const rootRef = React.useRef(null);
  const auth = useOptionalAuth();
  const user = auth?.user || null;
  const portalPath = user ? getDefaultRouteForUser(user) : null;
  const roleLabel = user ? ROLE_LABELS[user.role] || user.role : null;

  useBlueprintReveal(rootRef, { hero: true, staggerSelector: '.bp-reveal', staggerMs: 55 });

  return (
    <div
      ref={rootRef}
      className="home-blueprint home-blueprint__hero flex items-center justify-center px-4 py-16"
    >
      <div className="w-full max-w-xl">
        <div className="mb-3 flex items-center justify-between gap-2 text-xs text-[color:var(--bp-ink-light-muted)]">
          <span className="home-blueprint__num">Status Sheet // Access Policy</span>
          <span className="home-blueprint__num">ERR-403</span>
        </div>
        <div className="home-blueprint__dim-rule bp-hero-rule mb-4" aria-hidden="true" />

        <Card className="w-full rounded-none border-2 border-navy-950/20 bg-[color:var(--bp-whiteprint)] text-center shadow-elevated bp-reveal">
          <CardHeader className="items-center border-b border-navy-950/15 pb-5">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-none border-2 border-amber-700/30 bg-amber-50 text-amber-800 bp-reveal">
              <ShieldAlert className="h-6 w-6" aria-hidden="true" />
            </div>
            <p className="home-blueprint__num text-sm font-semibold text-amber-800 bp-reveal">
              403 Forbidden
            </p>
            <h1 className="font-[family-name:var(--bp-font-display)] text-2xl font-semibold tracking-tight text-navy-950 sm:text-3xl bp-reveal">
              Access denied
            </h1>
            <CardDescription className="bp-reveal">
              Your account is signed in, but it does not have permission to view this area. Contact
              your administrator if you believe this is an error.
            </CardDescription>
            {roleLabel ? (
              <div className="pt-2 bp-reveal">
                <Badge variant="warning">Signed in role: {roleLabel}</Badge>
              </div>
            ) : null}
          </CardHeader>
          <CardContent className="flex flex-wrap justify-center gap-3 pt-5 sm:pt-6 bp-reveal">
            {portalPath && portalPath !== '/' ? (
              <Button asChild variant="primary">
                <Link to={portalPath}>
                  <span>Return to My Portal</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
            ) : null}
            <Button asChild variant={portalPath && portalPath !== '/' ? 'outline' : 'primary'}>
              <Link to="/">
                <Home className="h-4 w-4" aria-hidden="true" />
                <span>Return to Home</span>
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/auth/sign-in">
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>Switch Account</span>
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
