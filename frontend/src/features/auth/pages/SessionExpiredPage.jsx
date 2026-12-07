import * as React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Clock, Home, LogIn } from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/Card';
import { useBlueprintReveal } from '@/hooks/useBlueprintReveal';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

/**
 * HTTP 401 Session Expiry — Distinct from 403 Unauthorized.
 * Prompts the user to re-authenticate cleanly without leaking stale data.
 */
export function SessionExpiredPage() {
  useDocumentTitle('Session Expired');
  const rootRef = React.useRef(null);
  const location = useLocation();
  const from = location.state?.from;
  const signInPath = location.state?.signInPath || '/auth/sign-in';

  useBlueprintReveal(rootRef, { hero: true, staggerSelector: '.bp-reveal', staggerMs: 55 });

  return (
    <div
      ref={rootRef}
      className="home-blueprint home-blueprint__hero flex items-center justify-center px-4 py-16"
    >
      <div className="w-full max-w-xl">
        <div className="mb-3 flex items-center justify-between gap-2 text-xs text-[color:var(--bp-ink-light-muted)]">
          <span className="home-blueprint__num">Status Sheet // Session Timeout</span>
          <span className="home-blueprint__num">ERR-401</span>
        </div>
        <div className="home-blueprint__dim-rule bp-hero-rule mb-4" aria-hidden="true" />

        <Card className="w-full rounded-none border-2 border-navy-950/20 bg-[color:var(--bp-whiteprint)] text-center shadow-elevated bp-reveal">
          <CardHeader className="items-center border-b border-navy-950/15 pb-5">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-none border-2 border-brand-blue/30 bg-brand-blue/10 text-brand-blue bp-reveal">
              <Clock className="h-6 w-6" aria-hidden="true" />
            </div>
            <p className="home-blueprint__num text-sm font-semibold text-brand-blue bp-reveal">
              401 Session Expired
            </p>
            <h1 className="font-[family-name:var(--bp-font-display)] text-2xl font-semibold tracking-tight text-navy-950 sm:text-3xl bp-reveal">
              Your session has expired
            </h1>
            <CardDescription className="bp-reveal">
              For your security, cached portal session data was cleared. Please sign in again to
              continue working in your portal.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5 pt-5 sm:pt-6">
            <Alert variant="info" className="rounded-none text-left bp-reveal">
              <p>Re-authenticating restores your session with fresh backend-verified permissions.</p>
            </Alert>
            <div className="flex flex-wrap justify-center gap-3 bp-reveal">
              <Button asChild variant="primary">
                <Link to={signInPath} state={from ? { from } : undefined}>
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  <span>Sign In Again</span>
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/">
                  <Home className="h-4 w-4" aria-hidden="true" />
                  <span>Return to Home</span>
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
