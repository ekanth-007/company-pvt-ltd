import * as React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { ArrowLeft, Eye, EyeOff, KeyRound, Loader2, ShieldCheck } from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { FormField } from '@/components/forms/FormField';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import {
  resetPasswordDefaultValues,
  resetPasswordSchema,
} from '@/features/auth/schemas/authSchemas';
import { getAuthConfig, resetPassword } from '@/features/auth/services/authService';
import { useBlueprintReveal } from '@/hooks/useBlueprintReveal';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

const RESET_FIELDS = new Set(['token', 'password', 'confirmPassword']);

export function ResetPasswordPage() {
  useDocumentTitle('Reset Password');
  const [searchParams] = useSearchParams();
  const initialToken = searchParams.get('token') || '';
  const rootRef = React.useRef(null);
  const [showPassword, setShowPassword] = React.useState(false);

  useBlueprintReveal(rootRef, { hero: true, staggerSelector: '.bp-reveal', staggerMs: 55 });

  const { resetPasswordEndpoint } = getAuthConfig();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      ...resetPasswordDefaultValues,
      token: initialToken,
    },
  });

  const mutation = useMutation({
    mutationFn: resetPassword,
    onError: (error) => {
      if (error?.fieldErrors && typeof error.fieldErrors === 'object') {
        for (const [field, message] of Object.entries(error.fieldErrors)) {
          if (RESET_FIELDS.has(field) && message) {
            setError(field, { type: 'server', message: String(message) });
          }
        }
      }
    },
  });

  const onSubmit = (values) => {
    mutation.mutate(values);
  };

  return (
    <div
      ref={rootRef}
      className="home-blueprint home-blueprint__hero flex items-center justify-center px-4 py-12 sm:py-16"
    >
      <div className="w-full max-w-lg">
        <div className="mb-3 flex items-center justify-between gap-2 text-xs text-[color:var(--bp-ink-light-muted)]">
          <span className="home-blueprint__num">Portal Sheet // Credential Reset</span>
          <span className="home-blueprint__num">04</span>
        </div>
        <div className="home-blueprint__dim-rule bp-hero-rule mb-4" aria-hidden="true" />

        <Card className="w-full rounded-none border-2 border-navy-950/20 bg-[color:var(--bp-whiteprint)] shadow-elevated bp-reveal">
          <CardHeader className="border-b border-navy-950/15 pb-5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <Badge variant="info" icon={KeyRound}>
                Reset Password
              </Badge>
              {resetPasswordEndpoint ? <Badge variant="success">API Connected</Badge> : null}
            </div>
            <h1 className="font-[family-name:var(--bp-font-display)] text-2xl font-semibold tracking-tight text-navy-950 sm:text-[1.75rem]">
              Reset Password
            </h1>
            <CardDescription>
              Provide your password recovery token and choose a strong new password.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-5 pt-5 sm:pt-6">
            {!resetPasswordEndpoint ? (
              <Alert variant="info" title="Password reset API contract pending" className="rounded-none">
                <p>
                  Password reset confirmation depends on the backend contract (
                  <code>VITE_AUTH_RESET_PASSWORD_ENDPOINT</code>). No reset endpoint is invented until
                  approved.
                </p>
              </Alert>
            ) : null}

            {mutation.isSuccess ? (
              <div className="space-y-4">
                <Alert variant="success" title="Password reset complete" className="rounded-none">
                  <p>{mutation.data.message}</p>
                </Alert>
                <Button asChild variant="primary" className="w-full">
                  <Link to="/auth/sign-in">Proceed to Sign In</Link>
                </Button>
              </div>
            ) : (
              <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                {mutation.isError ? (
                  <Alert variant="error" title="Password reset failed" className="rounded-none">
                    <p>
                      {mutation.error?.message ||
                        'Unable to reset your password right now. Please verify your token.'}
                    </p>
                  </Alert>
                ) : null}

                <FormField
                  id="token"
                  label="Reset Token"
                  required
                  hint="Paste the token from your password recovery link."
                  error={errors.token?.message}
                >
                  <Input
                    type="text"
                    placeholder="Enter recovery token"
                    autoComplete="one-time-code"
                    disabled={mutation.isPending}
                    {...register('token')}
                  />
                </FormField>

                <div className="space-y-1.5">
                  <Label htmlFor="password" className="inline-flex items-center gap-1">
                    <span>New Password</span>
                    <span className="text-red-600" aria-hidden="true">
                      *
                    </span>
                    <span className="sr-only">(required)</span>
                  </Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Create a new password"
                      autoComplete="new-password"
                      disabled={mutation.isPending}
                      aria-invalid={errors.password ? true : undefined}
                      aria-describedby={errors.password ? 'password-error' : 'password-hint'}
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
                  {!errors.password ? (
                    <p id="password-hint" className="text-xs text-ink-muted">
                      Minimum 8 characters.
                    </p>
                  ) : (
                    <p id="password-error" role="alert" className="text-xs font-medium text-red-700">
                      {errors.password.message}
                    </p>
                  )}
                </div>

                <FormField
                  id="confirmPassword"
                  label="Confirm New Password"
                  required
                  error={errors.confirmPassword?.message}
                >
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Re-enter your new password"
                    autoComplete="new-password"
                    disabled={mutation.isPending}
                    {...register('confirmPassword')}
                  />
                </FormField>

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="w-full"
                  disabled={mutation.isPending}
                >
                  {mutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Updating Password...</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                      <span>Reset Password</span>
                    </>
                  )}
                </Button>
              </form>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-navy-950/15 pt-4 text-xs text-ink-muted">
              <Link
                to="/auth/sign-in"
                className="inline-flex items-center gap-1.5 font-medium text-brand-blue hover:underline"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Back to Sign In</span>
              </Link>
              <Link
                to="/auth/forgot-password"
                className="font-medium text-ink-primary hover:underline"
              >
                Request new token
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
