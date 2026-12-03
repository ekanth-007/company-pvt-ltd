import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';

/**
 * HTTP 403 — Distinct from 401/session-expired.
 * Displayed when an authenticated user lacks backend permission for a resource.
 */
export function UnauthorizedPage() {
  return (
    <div className="mx-auto flex max-w-xl items-center justify-center px-4 py-16">
      <Card className="w-full text-center">
        <CardHeader className="items-center">
          <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-800">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-800">
            403 Forbidden
          </p>
          <CardTitle className="text-2xl">Access denied</CardTitle>
          <CardDescription>
            Your account does not have permission to view this area. Contact your administrator if
            you believe this is an error.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap justify-center gap-3">
          <Button asChild variant="primary">
            <Link to="/">Return to Home</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/auth/sign-in">Switch Account</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
