import { Link } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { ArrowLeft, KeyRound, Loader2, Send } from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { FormField } from '@/components/forms/FormField';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import {
  forgotPasswordDefaultValues,
  forgotPasswordSchema,
} from '@/features/auth/schemas/authSchemas';
import {
  DEV_MOCK_SESSION_LABEL,
  getAuthConfig,
  requestPasswordReset,
} from '@/features/auth/services/authService';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function ForgotPasswordPage() {
  useDocumentTitle('Forgot Password');
  const { forgotPasswordEndpoint, enableDevMocks } = getAuthConfig();
  const isMockMode = !forgotPasswordEndpoint && enableDevMocks;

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
    <div className="mx-auto flex max-w-lg items-center justify-center px-4 py-12 sm:py-16">
      <Card className="w-full">
        <CardHeader>
          <div className="mb-2 flex items-center justify-between gap-2">
            <Badge variant={isMockMode ? 'warning' : 'info'} icon={KeyRound}>
              {isMockMode ? 'Development Mock Mode' : 'Password Recovery'}
            </Badge>
            {forgotPasswordEndpoint ? <Badge variant="success">API Connected</Badge> : null}
          </div>
          <CardTitle className="text-2xl">Password Recovery</CardTitle>
          <CardDescription>
            Enter your work or client email address to request password recovery instructions.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5">
          {!forgotPasswordEndpoint && enableDevMocks ? (
            <Alert variant="warning" title={DEV_MOCK_SESSION_LABEL}>
              <p>
                <code>VITE_AUTH_FORGOT_PASSWORD_ENDPOINT</code> is not configured. Submissions are
                simulated locally because <code>VITE_ENABLE_DEV_MOCKS=true</code>.
              </p>
            </Alert>
          ) : null}

          {!forgotPasswordEndpoint && !enableDevMocks ? (
            <Alert variant="info" title="Password recovery API contract pending">
              <p>
                Password recovery depends on the backend contract (
                <code>VITE_AUTH_FORGOT_PASSWORD_ENDPOINT</code>). No endpoint is invented until the
                backend OpenAPI specification is finalized.
              </p>
            </Alert>
          ) : null}

          {mutation.isSuccess ? (
            <div className="space-y-4">
              <Alert variant="success" title="Recovery request submitted">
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
                <Alert variant="error" title="Unable to send recovery request">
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

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-surface-border pt-4 text-xs text-ink-muted">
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
  );
}
