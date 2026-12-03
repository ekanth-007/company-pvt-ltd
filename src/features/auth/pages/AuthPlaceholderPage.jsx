import { Link } from 'react-router-dom';
import { KeyRound, LockKeyhole } from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';

/**
 * Phase 1 portal authentication route placeholder.
 * Real sign-in / password recovery requests are deferred until the backend OpenAPI contract
 * and Phase 3 authentication work are approved.
 */
export function AuthPlaceholderPage({ mode = 'sign-in' }) {
  const titles = {
    'sign-in': 'Portal Sign In',
    'forgot-password': 'Password Recovery',
    'reset-password': 'Reset Password',
  };

  const title = titles[mode] || titles['sign-in'];

  return (
    <div className="mx-auto flex max-w-lg items-center justify-center px-4 py-14">
      <Card className="w-full">
        <CardHeader>
          <div className="mb-2 flex items-center justify-between gap-2">
            <Badge variant="info" icon={LockKeyhole}>
              Phase 3 Auth Placeholder
            </Badge>
          </div>
          <CardTitle className="text-2xl">{title}</CardTitle>
          <CardDescription>
            Authentication endpoints are awaiting the separate Spring Boot backend OpenAPI contract.
            No endpoints are invented in Phase 1.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <Alert variant="info" title="Backend-authoritative authentication">
            Portal sessions, permissions, and token/cookie strategy will be wired in Phase 3 once
            the backend contract is finalized.
          </Alert>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Portal layout shell previews
            </p>
            <div className="grid gap-2 sm:grid-cols-3">
              <Button asChild variant="outline" size="sm">
                <Link to="/admin">Admin Shell</Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link to="/employee">Employee Shell</Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link to="/client">Client Shell</Link>
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-surface-border pt-4 text-xs text-ink-muted">
            <Link
              to={mode === 'sign-in' ? '/auth/forgot-password' : '/auth/sign-in'}
              className="inline-flex items-center gap-1.5 font-medium text-brand-blue hover:underline"
            >
              <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {mode === 'sign-in' ? 'Password recovery placeholder' : 'Back to Sign In'}
              </span>
            </Link>
            <Link to="/" className="font-medium text-ink-primary hover:underline">
              Public Website
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
