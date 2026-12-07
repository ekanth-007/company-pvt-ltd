import * as React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { ArrowRight, Eye, EyeOff, Loader2, LockKeyhole, LogOut, UserPlus } from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { FormField } from '@/components/forms/FormField';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { useOptionalAuth } from '@/features/auth/hooks/useAuth';
import {
  clientRegisterDefaultValues,
  clientRegisterSchema,
} from '@/features/auth/schemas/authSchemas';
import {
  getAuthConfig,
  getDefaultRouteForUser,
  registerClient as registerClientService,
  ROLE_LABELS,
} from '@/features/auth/services/authService';
import { useBlueprintReveal } from '@/hooks/useBlueprintReveal';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

const REGISTER_FIELDS = new Set(['name', 'email', 'password', 'confirmPassword', 'phone', 'jobTitle']);

export function ClientRegisterPage() {
  useDocumentTitle('Client Registration');
  const navigate = useNavigate();
  const auth = useOptionalAuth();
  const rootRef = React.useRef(null);
  const [showPassword, setShowPassword] = React.useState(false);

  useBlueprintReveal(rootRef, { hero: true, staggerSelector: '.bp-reveal', staggerMs: 55 });

  const { registerEndpoint, signInEndpoint } = getAuthConfig();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(clientRegisterSchema),
    defaultValues: clientRegisterDefaultValues,
  });

  const registerMutation = useMutation({
    mutationFn: async (values) => {
      const regResult = await registerClientService(values);
      if (auth?.signIn && signInEndpoint) {
        try {
          const signInResult = await auth.signIn({
            email: values.email.trim().toLowerCase(),
            password: values.password,
          });
          return { autoSignedIn: true, user: signInResult?.user || regResult.user };
        } catch {
          return { autoSignedIn: false, user: regResult.user };
        }
      }
      return { autoSignedIn: false, user: regResult.user };
    },
    onSuccess: (result) => {
      if (result.autoSignedIn) {
        navigate('/client', { replace: true });
      } else {
        navigate('/client/sign-in', {
          replace: true,
          state: {
            registeredNotice: 'Client account registered successfully. Please sign in to continue.',
          },
        });
      }
    },
    onError: (error) => {
      if (error?.fieldErrors && typeof error.fieldErrors === 'object') {
        for (const [field, message] of Object.entries(error.fieldErrors)) {
          if (REGISTER_FIELDS.has(field) && message) {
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
    registerMutation.mutate(values);
  };

  const currentUser = auth?.user || null;
  const currentPortalRoute = currentUser ? getDefaultRouteForUser(currentUser) : '/';

  return (
    <div
      ref={rootRef}
      className="home-blueprint home-blueprint__hero flex min-h-screen items-center justify-center px-4 py-12"
    >
      <div className="w-full max-w-lg">
        <div className="mb-3 flex items-center justify-between gap-2 text-xs text-[color:var(--bp-ink-light-muted)]">
          <span className="home-blueprint__num">Portal Sheet // Client Registration</span>
          <span className="home-blueprint__num">01</span>
        </div>
        <div className="home-blueprint__dim-rule bp-hero-rule mb-4" aria-hidden="true" />

        <Card className="w-full rounded-none border-2 border-navy-950/20 bg-[color:var(--bp-whiteprint)] shadow-elevated bp-reveal">
          <CardHeader className="border-b border-navy-950/15 pb-5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <Badge variant="success" icon={LockKeyhole}>
                Client Engagement Portal
              </Badge>
              {registerEndpoint ? <Badge variant="success">API Connected</Badge> : null}
            </div>
            <div className="mb-3 grid grid-cols-2 gap-1 rounded-none border-2 border-navy-950/20 bg-surface-white p-1 text-xs font-medium">
              <span className="rounded-none bg-navy-950 px-3 py-2 text-center font-semibold text-white">
                Client Registration
              </span>
              <Link
                to="/client/sign-in"
                className="rounded-none px-3 py-2 text-center text-ink-muted transition-colors hover:bg-surface-canvas hover:text-navy-950"
              >
                Sign In
              </Link>
            </div>
            <h1 className="font-[family-name:var(--bp-font-display)] text-2xl font-semibold tracking-tight text-navy-950 sm:text-[1.75rem]">
              Create Client Account
            </h1>
            <CardDescription>
              Register first to access the Friendship Client Portal for project milestones, shared
              deliverables, approvals, invoices, and support.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-5 pt-5 sm:pt-6">
            {!registerEndpoint ? (
              <Alert variant="info" title="Backend registration API contract pending" className="rounded-none">
                <p>
                  <code>VITE_AUTH_REGISTER_ENDPOINT</code> is not configured yet. Configure the
                  approved backend endpoint to enable client self-registration.
                </p>
              </Alert>
            ) : null}

            {currentUser ? (
              <Alert variant="success" title="Active session detected" className="rounded-none">
                <div className="space-y-3">
                  <p>
                    Signed in as <strong>{currentUser.email || currentUser.name}</strong> (
                    {ROLE_LABELS[currentUser.role] || currentUser.role}).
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

            {registerMutation.isError ? (
              <Alert variant="error" title="Registration failed" className="rounded-none">
                <p>
                  {registerMutation.error?.message ||
                    'Unable to register your client account right now. Please check your details.'}
                </p>
              </Alert>
            ) : null}

            <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <FormField id="name" label="Full Name" required error={errors.name?.message}>
                <Input
                  type="text"
                  placeholder="Aarav Mehta"
                  autoComplete="name"
                  disabled={registerMutation.isPending}
                  {...register('name')}
                />
              </FormField>

              <FormField id="email" label="Work Email" required error={errors.email?.message}>
                <Input
                  type="email"
                  placeholder="name@company.com"
                  autoComplete="email"
                  disabled={registerMutation.isPending}
                  {...register('email')}
                />
              </FormField>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField id="phone" label="Phone" error={errors.phone?.message}>
                  <Input
                    type="tel"
                    placeholder="+91 98200 12345"
                    autoComplete="tel"
                    disabled={registerMutation.isPending}
                    {...register('phone')}
                  />
                </FormField>

                <FormField id="jobTitle" label="Job Title" error={errors.jobTitle?.message}>
                  <Input
                    type="text"
                    placeholder="Product Director"
                    autoComplete="organization-title"
                    disabled={registerMutation.isPending}
                    {...register('jobTitle')}
                  />
                </FormField>
              </div>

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
                    placeholder="Minimum 8 characters"
                    autoComplete="new-password"
                    disabled={registerMutation.isPending}
                    aria-invalid={errors.password ? true : undefined}
                    aria-describedby={errors.password ? 'reg-password-error' : undefined}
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
                  <p id="reg-password-error" role="alert" className="text-xs font-medium text-red-700">
                    {errors.password.message}
                  </p>
                ) : null}
              </div>

              <FormField
                id="confirmPassword"
                label="Confirm Password"
                required
                error={errors.confirmPassword?.message}
              >
                <Input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Re-enter your password"
                  autoComplete="new-password"
                  disabled={registerMutation.isPending}
                  {...register('confirmPassword')}
                />
              </FormField>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="w-full"
                disabled={registerMutation.isPending}
              >
                {registerMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Creating Client Account...</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="h-4 w-4" aria-hidden="true" />
                    <span>Register Client Account</span>
                  </>
                )}
              </Button>
            </form>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-navy-950/15 pt-4 text-xs text-ink-muted">
              <span>
                Already have a client account?{' '}
                <Link to="/client/sign-in" className="font-medium text-brand-blue hover:underline">
                  Sign In
                </Link>
              </span>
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
