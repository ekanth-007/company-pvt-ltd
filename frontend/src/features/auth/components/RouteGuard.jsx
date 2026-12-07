import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { UnauthorizedPage } from '@/features/auth/pages/UnauthorizedPage';
import { hasAllowedRole } from '@/features/auth/services/authService';

/**
 * UX-only route wrapper for protected portals.
 * - While isBootstrapping is true, renders an accessible loading skeleton (no protected content flash).
 * - When unauthenticated, redirects to /session-expired or /auth/sign-in.
 * - When authenticated without UX role access, renders 403 UnauthorizedPage.
 *
 * Backend remains the sole security/authorization authority on every API request.
 */
export function RouteGuard({
  allowedRoles,
  allowedPortals,
  signInPath = '/auth/sign-in',
  children,
}) {
  const location = useLocation();
  const { user, isAuthenticated, isBootstrapping, sessionExpired } = useAuth();

  if (isBootstrapping) {
    return (
      <div
        role="status"
        aria-live="polite"
        aria-busy="true"
        aria-label="Verifying session"
        data-testid="auth-bootstrap-skeleton"
        className="mx-auto max-w-5xl space-y-6 px-4 py-12 sm:px-6"
      >
        <span className="sr-only">Verifying your session, please wait...</span>
        <div className="space-y-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-8 w-64" />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (!isAuthenticated) {
    const targetPath = sessionExpired ? '/session-expired' : signInPath;
    return <Navigate to={targetPath} replace state={{ from: location, signInPath }} />;
  }

  if (!hasAllowedRole(user, allowedRoles, allowedPortals)) {
    return <UnauthorizedPage />;
  }

  return children ?? <Outlet />;
}
