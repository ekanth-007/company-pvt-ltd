import * as React from 'react';
import { Link } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { Controller, useForm } from 'react-hook-form';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  Loader2,
  Mail,
  MapPin,
  RefreshCw,
  Send,
} from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { useToast } from '@/components/feedback/ToastProvider';
import { FormField } from '@/components/forms/FormField';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import {
  BUDGET_RANGE_OPTIONS,
  contactEnquiryDefaultValues,
  contactEnquirySchema,
  SERVICE_INTEREST_OPTIONS,
  TIMELINE_OPTIONS,
} from '@/features/website/schemas/contactEnquirySchema';
import {
  getEnquirySubmissionConfig,
  submitPublicEnquiry,
} from '@/features/website/services/publicWebsiteService';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

const ENQUIRY_FIELD_NAMES = new Set([
  'name',
  'email',
  'phone',
  'company',
  'serviceInterest',
  'budgetRange',
  'timeline',
  'message',
  'consent',
]);

function SelectField({
  id,
  name,
  label,
  placeholder,
  options,
  control,
  error,
  required = true,
  disabled = false,
}) {
  const errorId = error ? `${id}-error` : undefined;

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="inline-flex items-center gap-1">
        <span>{label}</span>
        {required ? (
          <span className="text-red-600" aria-hidden="true">
            *
          </span>
        ) : null}
        {required ? <span className="sr-only">(required)</span> : null}
      </Label>
      <Controller
        name={name}
        control={control}
        render={({ field }) => (
          <Select value={field.value} onValueChange={field.onChange} disabled={disabled}>
            <SelectTrigger
              id={id}
              aria-invalid={error ? true : undefined}
              aria-describedby={errorId}
            >
              <SelectValue placeholder={placeholder} />
            </SelectTrigger>
            <SelectContent>
              {options.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      />
      {error ? (
        <p id={errorId} role="alert" className="text-xs font-medium text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function ContactPage() {
  useDocumentTitle('Contact');
  const { toast } = useToast();
  const [submittedResult, setSubmittedResult] = React.useState(null);
  const { endpoint, enableDevMocks } = getEnquirySubmissionConfig();

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(contactEnquirySchema),
    defaultValues: contactEnquiryDefaultValues,
  });

  const mutation = useMutation({
    mutationFn: submitPublicEnquiry,
    onSuccess: (result) => {
      setSubmittedResult(result);
      toast({
        title: result.isDevMock ? 'Enquiry simulated (Dev Mock)' : 'Enquiry submitted',
        description: result.message,
        variant: 'success',
      });
    },
    onError: (error) => {
      if (error?.fieldErrors && typeof error.fieldErrors === 'object') {
        for (const [field, message] of Object.entries(error.fieldErrors)) {
          if (ENQUIRY_FIELD_NAMES.has(field) && message) {
            setError(field, { type: 'server', message: String(message) });
          }
        }
      }

      toast({
        title: 'Enquiry could not be submitted',
        description: error?.message || 'Please review your details and try again.',
        variant: 'error',
      });
    },
  });

  const onSubmit = (values) => {
    setSubmittedResult(null);
    mutation.mutate(values);
  };

  const handleResetAfterSuccess = () => {
    setSubmittedResult(null);
    mutation.reset();
    reset(contactEnquiryDefaultValues);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <header className="space-y-3">
        <Badge variant="info">Start a Conversation</Badge>
        <h1 className="type-page-title">Contact Friendship</h1>
        <p className="max-w-2xl text-sm leading-relaxed text-ink-muted sm:text-base">
          Tell us about your software goals, technical challenges, or consulting needs. Our team
          reviews enquiries from startups, SMEs, and growing enterprises across India.
        </p>
      </header>

      {!endpoint && enableDevMocks ? (
        <Alert variant="info" title="Development Mock Mode Enabled">
          <p>
            <code>VITE_ENABLE_DEV_MOCKS=true</code> is active. Form submissions will be simulated
            locally until <code>VITE_PUBLIC_ENQUIRY_ENDPOINT</code> is configured.
          </p>
        </Alert>
      ) : null}

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Project &amp; Consulting Enquiry</CardTitle>
              <CardDescription>
                Fields marked with <span className="text-red-600">*</span> are required so we can
                route your enquiry to the right practice lead.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {submittedResult ? (
                <div className="space-y-5" data-testid="enquiry-success-state">
                  <Alert
                    variant="success"
                    title={
                      submittedResult.isDevMock
                        ? 'Enquiry Simulated in Development Mock Mode'
                        : 'Thank You — Your Enquiry Has Been Received'
                    }
                  >
                    <p>{submittedResult.message}</p>
                    {submittedResult.referenceId ? (
                      <p className="mt-2 text-xs font-semibold">
                        Reference ID: {submittedResult.referenceId}
                      </p>
                    ) : null}
                  </Alert>

                  <div className="flex flex-wrap gap-3">
                    <Button type="button" variant="primary" onClick={handleResetAfterSuccess}>
                      Send Another Enquiry
                    </Button>
                    <Button asChild type="button" variant="outline">
                      <Link to="/faq">Browse FAQs</Link>
                    </Button>
                  </div>
                </div>
              ) : (
                <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                  {mutation.isError ? (
                    <Alert
                      variant="error"
                      title="Submission failed — your form details were preserved"
                      action={
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={handleSubmit(onSubmit)}
                          disabled={mutation.isPending}
                        >
                          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Retry</span>
                        </Button>
                      }
                    >
                      <p>
                        {mutation.error?.message ||
                          'We could not submit your enquiry right now. Please try again.'}
                      </p>
                    </Alert>
                  ) : null}

                  <div className="grid gap-5 sm:grid-cols-2">
                    <FormField id="name" label="Full Name" required error={errors.name?.message}>
                      <Input
                        placeholder="Aarav Kulkarni"
                        autoComplete="name"
                        disabled={mutation.isPending}
                        {...register('name')}
                      />
                    </FormField>

                    <FormField id="email" label="Work Email" required error={errors.email?.message}>
                      <Input
                        type="email"
                        placeholder="name@company.com"
                        autoComplete="email"
                        disabled={mutation.isPending}
                        {...register('email')}
                      />
                    </FormField>

                    <FormField
                      id="phone"
                      label="Phone Number"
                      hint="Optional — include country code if outside India"
                      error={errors.phone?.message}
                    >
                      <Input
                        type="tel"
                        placeholder="+91 98XXXXXXXX"
                        autoComplete="tel"
                        disabled={mutation.isPending}
                        {...register('phone')}
                      />
                    </FormField>

                    <FormField
                      id="company"
                      label="Company / Organization"
                      hint="Optional"
                      error={errors.company?.message}
                    >
                      <Input
                        placeholder="Acme Technologies Pvt. Ltd."
                        autoComplete="organization"
                        disabled={mutation.isPending}
                        {...register('company')}
                      />
                    </FormField>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-3">
                    <SelectField
                      id="serviceInterest"
                      name="serviceInterest"
                      label="Service Interest"
                      placeholder="Select service"
                      options={SERVICE_INTEREST_OPTIONS}
                      control={control}
                      error={errors.serviceInterest?.message}
                      disabled={mutation.isPending}
                    />

                    <SelectField
                      id="budgetRange"
                      name="budgetRange"
                      label="Budget Range (Indicative)"
                      placeholder="Select range"
                      options={BUDGET_RANGE_OPTIONS}
                      control={control}
                      error={errors.budgetRange?.message}
                      disabled={mutation.isPending}
                    />

                    <SelectField
                      id="timeline"
                      name="timeline"
                      label="Target Timeline"
                      placeholder="Select timeline"
                      options={TIMELINE_OPTIONS}
                      control={control}
                      error={errors.timeline?.message}
                      disabled={mutation.isPending}
                    />
                  </div>

                  <FormField
                    id="message"
                    label="Project Details"
                    required
                    hint="Share your goals, key workflows, or systems to integrate (at least 20 characters)."
                    error={errors.message?.message}
                  >
                    <Textarea
                      rows={5}
                      placeholder="Describe what you are looking to build, modernize, or evaluate..."
                      disabled={mutation.isPending}
                      {...register('message')}
                    />
                  </FormField>

                  <div className="space-y-1.5 rounded-lg border border-surface-border bg-surface-canvas p-4">
                    <div className="flex items-start gap-3">
                      <input
                        id="consent"
                        type="checkbox"
                        disabled={mutation.isPending}
                        aria-invalid={errors.consent ? true : undefined}
                        aria-describedby={errors.consent ? 'consent-error' : undefined}
                        className="mt-1 h-4 w-4 rounded border-surface-border text-brand-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
                        {...register('consent')}
                      />
                      <label htmlFor="consent" className="text-sm leading-relaxed text-ink-primary">
                        I consent to Friendship processing the details submitted above to respond to
                        this enquiry, as outlined in the{' '}
                        <Link
                          to="/privacy"
                          className="font-medium text-brand-blue underline hover:text-navy-800"
                        >
                          Privacy Policy
                        </Link>{' '}
                        and{' '}
                        <Link
                          to="/terms"
                          className="font-medium text-brand-blue underline hover:text-navy-800"
                        >
                          Terms of Use
                        </Link>
                        .{' '}
                        <span className="text-red-600" aria-hidden="true">
                          *
                        </span>
                        <span className="sr-only">(required)</span>
                      </label>
                    </div>
                    {errors.consent ? (
                      <p
                        id="consent-error"
                        role="alert"
                        className="pl-7 text-xs font-medium text-red-700"
                      >
                        {errors.consent.message}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <p className="text-xs text-ink-muted">
                      Budget ranges are indicative only; formal estimates follow scoping discovery.
                    </p>
                    <Button type="submit" variant="primary" size="lg" disabled={mutation.isPending}>
                      {mutation.isPending ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          <span>Sending Enquiry...</span>
                        </>
                      ) : (
                        <>
                          <Send className="h-4 w-4" aria-hidden="true" />
                          <span>Submit Enquiry</span>
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              )}
            </CardContent>
          </Card>
        </div>

        <aside aria-label="Contact context and next steps" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">What Happens Next</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm text-ink-muted">
              <div className="flex items-start gap-3">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-brand-teal"
                  aria-hidden="true"
                />
                <p>
                  <strong className="font-semibold text-navy-950">Initial review:</strong> Our
                  consulting team reviews your goals, timeline, and technical context.
                </p>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-brand-blue" aria-hidden="true" />
                <p>
                  <strong className="font-semibold text-navy-950">Discovery call:</strong> We
                  schedule a focused walkthrough to clarify scope and integration constraints.
                </p>
              </div>
              <div className="flex items-start gap-3">
                <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-navy-800" aria-hidden="true" />
                <p>
                  <strong className="font-semibold text-navy-950">Structured proposal:</strong>{' '}
                  Receive recommended engagement options, milestones, and deliverables.
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Regional Focus</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-ink-muted">
              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-blue" aria-hidden="true" />
                <span>
                  Serving startups, SMEs, and growing enterprises in Pune and across India.
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-brand-teal" aria-hidden="true" />
                <span>
                  Enquiries are handled directly through our approved consultation workflow once the
                  backend API is connected.
                </span>
              </div>
              <div className="border-t border-surface-border pt-3">
                <Link
                  to="/pricing"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-blue hover:text-navy-800"
                >
                  <span>Explore engagement models</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
