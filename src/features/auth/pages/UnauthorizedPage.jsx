import { Link } from 'react-router-dom';
import { ArrowRight, Home, LogIn, ShieldAlert } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { useOptionalAuth } from '@/features/auth/hooks/useAuth';
import { getDefaultRouteForUser, ROLE_LABELS } from '@/features/auth/services/authService';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

/**
 * HTTP 403 — Distinct from 401/session-expired.
 * Displayed when an authenticated user lacks backend permission for a resource.
 */
export function UnauthorizedPage() {
  useDocumentTitle('Access Denied');
  const auth = useOptionalAuth();
  const user = auth?.user || null;
  const portalPath = user ? getDefaultRouteForUser(user) : null;
  const roleLabel = user ? ROLE_LABELS[user.role] || user.role : null;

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
            Your account is signed in, but it does not have permission to view this area. Contact
            your administrator if you believe this is an error.
          </CardDescription>
          {roleLabel ? (
            <div className="pt-2">
              <Badge variant="warning">Signed in role: {roleLabel}</Badge>
            </div>
          ) : null}
        </CardHeader>
        <CardContent className="flex flex-wrap justify-center gap-3">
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
  );
}
