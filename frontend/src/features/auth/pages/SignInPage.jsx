import * as React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import {
  ArrowRight,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  LockKeyhole,
  LogIn,
  LogOut,
} from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { FormField } from '@/components/forms/FormField';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { useOptionalAuth } from '@/features/auth/hooks/useAuth';
import { signInDefaultValues, signInSchema } from '@/features/auth/schemas/authSchemas';
import {
  getAuthConfig,
  getDefaultRouteForUser,
  ROLE_LABELS,
  signIn as signInService,
} from '@/features/auth/services/authService';
import { ROLES } from '@/lib/constants/roles';
import { useBlueprintReveal } from '@/hooks/useBlueprintReveal';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

const SIGNIN_FIELDS = new Set(['email', 'password']);

export function SignInPage({ mode = 'staff' }) {
  const isClientMode = mode === 'client';
  useDocumentTitle(isClientMode ? 'Client Portal Sign In' : 'Sign In');
  const navigate = useNavigate();
  const location = useLocation();
  const auth = useOptionalAuth();
  const rootRef = React.useRef(null);
  const [showPassword, setShowPassword] = React.useState(false);
  const [portalError, setPortalError] = React.useState('');

  useBlueprintReveal(rootRef, { hero: true, staggerSelector: '.bp-reveal', staggerMs: 55 });

  const { signInEndpoint } = getAuthConfig();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(signInSchema),
    defaultValues: signInDefaultValues,
  });

  const signInMutation = useMutation({
    mutationFn: async (values) => {
      setPortalError('');
      const result = auth?.signIn ? await auth.signIn(values) : await signInService(values);
      if (isClientMode && result?.user?.role !== ROLES.CLIENT) {
        if (auth?.signOut) {
          await auth.signOut().catch(() => {});
        }
        throw new Error(
          'This sign-in portal is exclusively for Client accounts. Please use a valid Client account.'
        );
      }
      return result;
    },
    onSuccess: (result) => {
      const defaultRoute = getDefaultRouteForUser(result.user);
      const requestedFrom = location.state?.from?.pathname;
      const canReturnToFrom =
        typeof requestedFrom === 'string' &&
        defaultRoute !== '/' &&
        (requestedFrom === defaultRoute || requestedFrom.startsWith(`${defaultRoute}/`));

      navigate(canReturnToFrom ? requestedFrom : defaultRoute, { replace: true });
    },
    onError: (error) => {
      if (error?.fieldErrors && typeof error.fieldErrors === 'object') {
        for (const [field, message] of Object.entries(error.fieldErrors)) {
          if (SIGNIN_FIELDS.has(field) && message) {
            setError(field, { type: 'server', message: String(message) });
          }
        }
      }
    },
  });

  const signOutMutation = useMutation({
    mutationFn: async () => {
      if (auth?.signOut) {
        return auth.signOut();
      }
      return null;
    },
  });

  const onSubmit = (values) => {
    setPortalError('');
    signInMutation.mutate(values);
  };

  const currentUser = auth?.user || null;
  const currentPortalRoute = currentUser ? getDefaultRouteForUser(currentUser) : '/';
  const clientPortalLayoutClass = isClientMode
    ? 'home-blueprint home-blueprint__hero flex min-h-screen items-center justify-center px-4 py-12'
    : 'home-blueprint home-blueprint__hero flex items-center justify-center px-4 py-12 sm:py-16';

  return (
    <div ref={rootRef} className={clientPortalLayoutClass}>
      <div className="w-full max-w-lg">
        <div className="mb-3 flex items-center justify-between gap-2 text-xs text-[color:var(--bp-ink-light-muted)]">
          <span className="home-blueprint__num">
            {isClientMode ? 'Portal Sheet // Client Sign In' : 'Portal Sheet // Authentication'}
          </span>
          <span className="home-blueprint__num">02</span>
        </div>
        <div className="home-blueprint__dim-rule bp-hero-rule mb-4" aria-hidden="true" />

        <Card className="w-full border-surface-border bg-[color:var(--bp-whiteprint)] shadow-elevated bp-reveal">
          <CardHeader className="border-b border-navy-950/15 pb-5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <Badge variant={isClientMode ? 'success' : 'info'} icon={LockKeyhole}>
                {isClientMode ? 'Client Engagement Portal' : 'Portal Authentication'}
              </Badge>
              {signInEndpoint ? <Badge variant="success">API Connected</Badge> : null}
            </div>
            {isClientMode ? (
              <div className="mb-3 grid grid-cols-2 gap-1 rounded-none border-2 border-navy-950/20 bg-surface-white p-1 text-xs font-medium">
                <Link
                  to="/client/register"
                  className="rounded-none px-3 py-2 text-center text-ink-muted transition-colors hover:bg-surface-canvas hover:text-navy-950"
                >
                  Client Registration
                </Link>
                <span className="rounded-none bg-navy-950 px-3 py-2 text-center font-semibold text-white">
                  Sign In
                </span>
              </div>
            ) : null}
            <h1 className="font-[family-name:var(--bp-font-display)] text-2xl font-semibold tracking-tight text-navy-950 sm:text-[1.75rem]">
              {isClientMode ? 'Client Portal Sign In' : 'Portal Sign In'}
            </h1>
            <CardDescription>
              {isClientMode
                ? 'Sign in with your client account to view project milestones, shared deliverables, approvals, invoices, and support tickets.'
                : 'Sign in to access your Friendship Admin, Employee, or Client portal workspace.'}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-5 pt-5 sm:pt-6">
            {isClientMode && location.state?.registeredNotice ? (
              <Alert variant="success" title="Registration complete" className="rounded-none">
                <p>{location.state.registeredNotice}</p>
              </Alert>
            ) : null}

            {auth?.sessionExpired ? (
              <Alert variant="warning" title="Session expired" className="rounded-none">
                <p>Your previous session expired. Please sign in again to continue.</p>
              </Alert>
            ) : null}

            {!signInEndpoint ? (
              <Alert variant="info" title="Backend authentication API contract pending" className="rounded-none">
                <p>
                  <code>VITE_AUTH_SIGNIN_ENDPOINT</code> is not configured yet. No login endpoint is
                  assumed; configure the approved backend endpoint before signing in.
                </p>
              </Alert>
            ) : null}

            {currentUser ? (
              <Alert variant="success" title="Active session detected" className="rounded-none">
                <div className="space-y-3">
                  <p>
                    Signed in as <strong>{currentUser.email || currentUser.name}</strong> (
                    {ROLE_LABELS[currentUser.role] || currentUser.role}
                    {currentUser.employeeCode ? ` · ${currentUser.employeeCode}` : ''}).
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button asChild size="sm" variant="primary">
                      <Link to={currentPortalRoute}>
                        <span>Go to My Portal</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => signOutMutation.mutate()}
                      disabled={signOutMutation.isPending}
                    >
                      <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{signOutMutation.isPending ? 'Signing Out...' : 'Sign Out'}</span>
                    </Button>
                  </div>
                </div>
              </Alert>
            ) : null}

            {signInMutation.isError || portalError ? (
              <Alert
                variant="error"
                title={
                  signInMutation.error?.code === 'LATE_LOGIN' ||
                  signInMutation.error?.code === 'HOLIDAY'
                    ? 'Login Denied — Admin Approval Required'
                    : 'Sign in failed'
                }
                className="rounded-none"
              >
                <p>
                  {portalError ||
                    signInMutation.error?.message ||
                    'Unable to sign in right now. Please verify your details and try again.'}
                </p>
              </Alert>
            ) : null}

            <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                id="email"
                label={isClientMode ? 'Work Email' : 'Work Email or Employee ID'}
                required
                error={errors.email?.message}
              >
                <Input
                  type={isClientMode ? 'email' : 'text'}
                  placeholder={isClientMode ? 'name@company.com' : 'name@company.com or EMP-1'}
                  autoComplete="username"
                  disabled={signInMutation.isPending}
                  {...register('email')}
                />
              </FormField>

              <div className="space-y-1.5">
                <Label htmlFor="password" className="inline-flex items-center gap-1">
                  <span>Password</span>
                  <span className="text-red-600" aria-hidden="true">
                    *
                  </span>
                  <span className="sr-only">(required)</span>
                </Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    disabled={signInMutation.isPending}
                    aria-invalid={errors.password ? true : undefined}
                    aria-describedby={errors.password ? 'password-error' : undefined}
                    className="pr-10"
                    {...register('password')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-ink-muted hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
                {errors.password ? (
                  <p id="password-error" role="alert" className="text-xs font-medium text-red-700">
                    {errors.password.message}
                  </p>
                ) : null}
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="w-full"
                disabled={signInMutation.isPending}
              >
                {signInMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Signing In...</span>
                  </>
                ) : (
                  <>
                    <LogIn className="h-4 w-4" aria-hidden="true" />
                    <span>Sign In</span>
                  </>
                )}
              </Button>
            </form>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-navy-950/15 pt-4 text-xs text-ink-muted">
              {isClientMode ? (
                <span>
                  First time here?{' '}
                  <Link to="/client/register" className="font-medium text-brand-blue hover:underline">
                    Create Client Account
                  </Link>
                </span>
              ) : (
                <Link
                  to="/auth/forgot-password"
                  className="inline-flex items-center gap-1.5 font-medium text-brand-blue hover:underline"
                >
                  <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Forgot password?</span>
                </Link>
              )}
              <Link to="/" className="font-medium text-ink-primary hover:underline">
                Public Website
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
