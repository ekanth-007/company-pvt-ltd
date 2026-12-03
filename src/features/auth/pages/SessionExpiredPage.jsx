import { Link } from 'react-router-dom';
import { Clock } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';

/**
 * HTTP 401 Session Expiry — Distinct from 403 Unauthorized.
 * Prompts the user to re-authenticate cleanly without leaking stale data.
 */
export function SessionExpiredPage() {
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
            For your security, please sign in again to continue working in your portal.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap justify-center gap-3">
          <Button asChild variant="primary">
            <Link to="/auth/sign-in">Sign In Again</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/">Return to Home</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
