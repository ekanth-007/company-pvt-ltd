import * as React from 'react';
import { Link } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { ArrowLeft, KeyRound, Loader2, Send } from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { FormField } from '@/components/forms/FormField';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import {
  forgotPasswordDefaultValues,
  forgotPasswordSchema,
} from '@/features/auth/schemas/authSchemas';
import { getAuthConfig, requestPasswordReset } from '@/features/auth/services/authService';
import { useBlueprintReveal } from '@/hooks/useBlueprintReveal';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function ForgotPasswordPage() {
  useDocumentTitle('Forgot Password');
  const rootRef = React.useRef(null);
  const { forgotPasswordEndpoint } = getAuthConfig();

  useBlueprintReveal(rootRef, { hero: true, staggerSelector: '.bp-reveal', staggerMs: 55 });

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: forgotPasswordDefaultValues,
  });

  const mutation = useMutation({
    mutationFn: requestPasswordReset,
    onError: (error) => {
      if (error?.fieldErrors?.email) {
        setError('email', { type: 'server', message: String(error.fieldErrors.email) });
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
          <span className="home-blueprint__num">Portal Sheet // Recovery</span>
          <span className="home-blueprint__num">03</span>
        </div>
        <div className="home-blueprint__dim-rule bp-hero-rule mb-4" aria-hidden="true" />

        <Card className="w-full rounded-none border-2 border-navy-950/20 bg-[color:var(--bp-whiteprint)] shadow-elevated bp-reveal">
          <CardHeader className="border-b border-navy-950/15 pb-5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <Badge variant="info" icon={KeyRound}>
                Password Recovery
              </Badge>
              {forgotPasswordEndpoint ? <Badge variant="success">API Connected</Badge> : null}
            </div>
            <h1 className="font-[family-name:var(--bp-font-display)] text-2xl font-semibold tracking-tight text-navy-950 sm:text-[1.75rem]">
              Password Recovery
            </h1>
            <CardDescription>
              Enter your work or client email address to request password recovery instructions.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-5 pt-5 sm:pt-6">
            {!forgotPasswordEndpoint ? (
              <Alert variant="info" title="Password recovery API contract pending" className="rounded-none">
                <p>
                  Password recovery depends on the backend contract (
                  <code>VITE_AUTH_FORGOT_PASSWORD_ENDPOINT</code>). No endpoint is invented until the
                  backend OpenAPI specification is finalized.
                </p>
              </Alert>
            ) : null}

            {mutation.isSuccess ? (
              <div className="space-y-4">
                <Alert variant="success" title="Recovery request submitted" className="rounded-none">
                  <p>{mutation.data.message}</p>
                </Alert>
                <div className="flex flex-wrap gap-3">
                  <Button asChild variant="primary">
                    <Link to="/auth/reset-password">Enter Reset Token</Link>
                  </Button>
                  <Button asChild variant="outline">
                    <Link to="/auth/sign-in">Back to Sign In</Link>
                  </Button>
                </div>
              </div>
            ) : (
              <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                {mutation.isError ? (
                  <Alert variant="error" title="Unable to send recovery request" className="rounded-none">
                    <p>
                      {mutation.error?.message ||
                        'Password recovery request failed. Please try again later.'}
                    </p>
                  </Alert>
                ) : null}

                <FormField id="email" label="Account Email" required error={errors.email?.message}>
                  <Input
                    type="email"
                    placeholder="name@company.com"
                    autoComplete="email"
                    disabled={mutation.isPending}
                    {...register('email')}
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
                      <span>Sending Request...</span>
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" aria-hidden="true" />
                      <span>Send Reset Instructions</span>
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
                to="/auth/reset-password"
                className="font-medium text-ink-primary hover:underline"
              >
                Have a reset token?
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
