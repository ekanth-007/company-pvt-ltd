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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { useOptionalAuth } from '@/features/auth/hooks/useAuth';
import { signInDefaultValues, signInSchema } from '@/features/auth/schemas/authSchemas';
import {
  DEV_MOCK_PRESETS,
  DEV_MOCK_SESSION_LABEL,
  getAuthConfig,
  getDefaultRouteForUser,
  ROLE_LABELS,
  signIn as signInService,
} from '@/features/auth/services/authService';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

const SIGNIN_FIELDS = new Set(['email', 'password']);

export function SignInPage() {
  useDocumentTitle('Sign In');
  const navigate = useNavigate();
  const location = useLocation();
  const auth = useOptionalAuth();
  const [showPassword, setShowPassword] = React.useState(false);
  const [devRole, setDevRole] = React.useState(DEV_MOCK_PRESETS[1].role);

  const { signInEndpoint, enableDevMocks } = getAuthConfig();
  const isMockMode = !signInEndpoint && enableDevMocks;

  const {
    register,
    handleSubmit,
    setError,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(signInSchema),
    defaultValues: signInDefaultValues,
  });

  const signInMutation = useMutation({
    mutationFn: async (values) => {
      const payload = isMockMode ? { ...values, devRole } : values;
      if (auth?.signIn) {
        return auth.signIn(payload);
      }
      return signInService(payload);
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

  const handleDevRoleChange = (event) => {
    const nextRole = event.target.value;
    setDevRole(nextRole);
    const preset = DEV_MOCK_PRESETS.find((item) => item.role === nextRole);
    if (preset) {
      setValue('email', preset.email, { shouldValidate: false });
    }
  };

  const onSubmit = (values) => {
    signInMutation.mutate(values);
  };

  const currentUser = auth?.user || null;
  const currentPortalRoute = currentUser ? getDefaultRouteForUser(currentUser) : '/';

  return (
    <div className="mx-auto flex max-w-lg items-center justify-center px-4 py-12 sm:py-16">
      <Card className="w-full">
        <CardHeader>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <Badge variant={isMockMode ? 'warning' : 'info'} icon={LockKeyhole}>
              {isMockMode ? 'Development Mock Mode' : 'Portal Authentication'}
            </Badge>
            {signInEndpoint ? <Badge variant="success">API Connected</Badge> : null}
          </div>
          <CardTitle className="text-2xl">Portal Sign In</CardTitle>
          <CardDescription>
            Sign in to access your Friendship Admin, Employee, or Client portal workspace.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5">
          {auth?.sessionExpired ? (
            <Alert variant="warning" title="Session expired">
              <p>Your previous session expired. Please sign in again to continue.</p>
            </Alert>
          ) : null}

          {!signInEndpoint && enableDevMocks ? (
            <Alert variant="warning" title={DEV_MOCK_SESSION_LABEL}>
              <p>
                Local development mock authentication is enabled via{' '}
                <code>VITE_ENABLE_DEV_MOCKS=true</code>. Never enable mock sessions in production.
              </p>
            </Alert>
          ) : null}

          {!signInEndpoint && !enableDevMocks ? (
            <Alert variant="info" title="Backend authentication API contract pending">
              <p>
                <code>VITE_AUTH_SIGNIN_ENDPOINT</code> is not configured yet. No login endpoint is
                assumed; configure the approved backend endpoint or enable{' '}
                <code>VITE_ENABLE_DEV_MOCKS=true</code> for local UI verification.
              </p>
            </Alert>
          ) : null}

          {currentUser ? (
            <Alert variant="success" title="Active session detected">
              <div className="space-y-3">
                <p>
                  Signed in as <strong>{currentUser.email || currentUser.name}</strong> (
                  {ROLE_LABELS[currentUser.role] || currentUser.role}).
                </p>
                {currentUser.isDevMock ? (
                  <p className="text-xs font-medium">{DEV_MOCK_SESSION_LABEL}</p>
                ) : null}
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

          {signInMutation.isError ? (
            <Alert variant="error" title="Sign in failed">
              <p>
                {signInMutation.error?.message ||
                  'Unable to sign in right now. Please verify your details and try again.'}
              </p>
            </Alert>
          ) : null}

          <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {isMockMode ? (
              <div className="space-y-1.5 rounded-md border border-amber-200 bg-amber-50/70 p-3">
                <Label htmlFor="devRole">Development Mock Role</Label>
                <select
                  id="devRole"
                  value={devRole}
                  onChange={handleDevRoleChange}
                  disabled={signInMutation.isPending}
                  className="flex h-10 w-full rounded-md border border-surface-border bg-surface-white px-3 py-2 text-sm text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
                >
                  {DEV_MOCK_PRESETS.map((preset) => (
                    <option key={preset.role} value={preset.role}>
                      {ROLE_LABELS[preset.role] || preset.role} ({preset.role})
                    </option>
                  ))}
                </select>
                <p className="text-xs text-amber-900">
                  Simulates the backend-returned role in memory only.
                </p>
              </div>
            ) : null}

            <FormField id="email" label="Work Email" required error={errors.email?.message}>
              <Input
                type="email"
                placeholder="name@company.com"
                autoComplete="email"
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

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-surface-border pt-4 text-xs text-ink-muted">
            <Link
              to="/auth/forgot-password"
              className="inline-flex items-center gap-1.5 font-medium text-brand-blue hover:underline"
            >
              <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Forgot password?</span>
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
