import { Link, useLocation } from 'react-router-dom';
import { Clock, Home, LogIn } from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

/**
 * HTTP 401 Session Expiry — Distinct from 403 Unauthorized.
 * Prompts the user to re-authenticate cleanly without leaking stale data.
 */
export function SessionExpiredPage() {
  useDocumentTitle('Session Expired');
  const location = useLocation();
  const from = location.state?.from;

  return (
    <div className="mx-auto flex max-w-xl items-center justify-center px-4 py-16">
      <Card className="w-full text-center">
        <CardHeader className="items-center">
          <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-brand-blue/10 text-brand-blue">
            <Clock className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-blue">
            401 Session Expired
          </p>
          <CardTitle className="text-2xl">Your session has expired</CardTitle>
          <CardDescription>
            For your security, cached portal session data was cleared. Please sign in again to
            continue working in your portal.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <Alert variant="info" className="text-left">
            <p>Re-authenticating restores your session with fresh backend-verified permissions.</p>
          </Alert>
          <div className="flex flex-wrap justify-center gap-3">
            <Button asChild variant="primary">
              <Link to="/auth/sign-in" state={from ? { from } : undefined}>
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
  );
}
