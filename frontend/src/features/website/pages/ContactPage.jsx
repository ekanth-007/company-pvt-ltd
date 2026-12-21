import * as React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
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
import { Button } from '@/components/ui/Button';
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
import { PageHero } from '@/features/website/components/PageHero';
import { SeoHead } from '@/features/website/components/SeoHead';
import {
  BUDGET_RANGE_OPTIONS,
  contactEnquiryDefaultValues,
  contactEnquirySchema,
  SERVICE_INTEREST_OPTIONS,
  TIMELINE_OPTIONS,
} from '@/features/website/schemas/contactEnquirySchema';
import { submitPublicEnquiry } from '@/features/website/services/publicWebsiteService';
import { useBlueprintReveal } from '@/hooks/useBlueprintReveal';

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
  const rootRef = React.useRef(null);
  useBlueprintReveal(rootRef, { staggerSelector: '.bp-reveal', staggerMs: 50 });

  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const [submittedResult, setSubmittedResult] = React.useState(null);

  const prefilledValues = React.useMemo(() => {
    const requestedService = searchParams.get('service') || '';
    const requestedPlan = searchParams.get('plan') || '';
    const requestedBudget = searchParams.get('budget') || '';
    const validService = SERVICE_INTEREST_OPTIONS.some((o) => o.value === requestedService)
      ? requestedService
      : contactEnquiryDefaultValues.serviceInterest;
    const validBudget = BUDGET_RANGE_OPTIONS.some((o) => o.value === requestedBudget)
      ? requestedBudget
      : contactEnquiryDefaultValues.budgetRange;
    return {
      ...contactEnquiryDefaultValues,
      serviceInterest: validService,
      budgetRange: validBudget,
      message: requestedPlan
        ? `Interested in ${requestedPlan}. Please share scope, timeline, and commercial details.`
        : contactEnquiryDefaultValues.message,
    };
  }, [searchParams]);

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(contactEnquirySchema),
    defaultValues: prefilledValues,
  });

  const mutation = useMutation({
    mutationFn: submitPublicEnquiry,
    onSuccess: (result) => {
      setSubmittedResult(result);
      toast({
        title: 'Enquiry submitted',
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
    <div ref={rootRef} className="home-blueprint">
      <SeoHead
        title="Contact"
        description="Tell us about your software goals, technical challenges, or consulting needs. Our team reviews enquiries from startups, SMEs, and growing enterprises across India."
      />

      <PageHero
        eyebrow="Start a Conversation"
        title="Contact Friendship"
        description="Tell us about your software goals, technical challenges, or consulting needs. Our team reviews enquiries from startups, SMEs, and growing enterprises across India."
        breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'Contact' }]}
      >
        <div className="inline-flex items-center gap-2 border border-[color:var(--bp-rule-light)] bg-[color:var(--bp-paper-deep)] px-3 py-1.5 text-xs font-medium text-[color:var(--bp-ink-light-muted)]">
          <Mail className="h-3.5 w-3.5 text-[color:var(--bp-accent-signal)]" aria-hidden="true" />
          <span>Start a Conversation</span>
        </div>
      </PageHero>

      <section className="home-blueprint__band-light">
        <div className="home-blueprint__container">
          <div className="grid gap-8 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <div className="bp-reveal rounded-xl border border-[color:var(--bp-rule-dark-strong)] bg-[color:var(--bp-whiteprint)]">
                <div className="border-b border-[color:var(--bp-rule-dark)] p-6 sm:p-8">
                  <h2 className="home-blueprint__section-head text-[color:var(--bp-ink-dark)]">
                    Project &amp; Consulting Enquiry
                  </h2>
                  <p className="mt-2 text-sm text-[color:var(--bp-ink-dark-muted)]">
                    Fields marked with <span className="text-red-600">*</span> are required so we
                    can route your enquiry to the right practice lead.
                  </p>
                </div>

                <div className="p-6 sm:p-8">
                  {submittedResult ? (
                    <div className="space-y-5" data-testid="enquiry-success-state">
                      <Alert
                        variant="success"
                        title="Thank You — Your Enquiry Has Been Received"
                      >
                        <p>{submittedResult.message}</p>
                        {submittedResult.referenceId ? (
                          <p className="home-blueprint__num mt-2 text-xs font-semibold">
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
                        <FormField
                          id="name"
                          label="Full Name"
                          required
                          error={errors.name?.message}
                        >
                          <Input
                            placeholder="Full Name"
                            autoComplete="name"
                            disabled={mutation.isPending}
                            {...register('name')}
                          />
                        </FormField>

                        <FormField
                          id="email"
                          label="Work Email"
                          required
                          error={errors.email?.message}
                        >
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
                            placeholder="Company Name"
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

                      <div className="space-y-1.5 rounded-lg border border-[color:var(--bp-rule-dark)] bg-[color:var(--bp-whiteprint-alt)] p-4">
                        <div className="flex items-start gap-3">
                          <input
                            id="consent"
                            type="checkbox"
                            disabled={mutation.isPending}
                            aria-invalid={errors.consent ? true : undefined}
                            aria-describedby={errors.consent ? 'consent-error' : undefined}
                            className="mt-1 h-4 w-4 rounded border-[color:var(--bp-rule-dark-strong)] text-[color:var(--color-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--focus-ring-color)]"
                            {...register('consent')}
                          />
                          <label
                            htmlFor="consent"
                            className="text-sm leading-relaxed text-[color:var(--bp-ink-dark)]"
                          >
                            I consent to Friendship processing the details submitted above to
                            respond to this enquiry, as outlined in the{' '}
                            <Link
                              to="/privacy"
                              className="home-blueprint__link font-medium text-[color:var(--color-primary)] underline hover:text-[color:var(--bp-ink-dark)]"
                            >
                              Privacy Policy
                            </Link>{' '}
                            and{' '}
                            <Link
                              to="/terms"
                              className="home-blueprint__link font-medium text-[color:var(--color-primary)] underline hover:text-[color:var(--bp-ink-dark)]"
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

                      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[color:var(--bp-rule-dark)] pt-5">
                        <p className="text-xs text-[color:var(--bp-ink-dark-muted)]">
                          Budget ranges are indicative only; formal estimates follow scoping
                          discovery.
                        </p>
                        <Button
                          type="submit"
                          variant="primary"
                          size="lg"
                          disabled={mutation.isPending}
                        >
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
                </div>
              </div>
            </div>

            <aside aria-label="Contact context and next steps" className="space-y-6">
              <div className="bp-reveal border border-[color:var(--bp-rule-dark)] bg-[color:var(--bp-whiteprint-alt)] p-6">
                <div className="mb-4 flex items-baseline gap-3 border-b border-[color:var(--bp-rule-dark)] pb-3">
                  <span className="home-blueprint__num text-xs text-[color:var(--bp-ink-dark-muted)]">
                    01
                  </span>
                  <h2 className="home-blueprint__item-title text-[color:var(--bp-ink-dark)]">
                    What Happens Next
                  </h2>
                </div>
                <div className="space-y-4 text-sm text-[color:var(--bp-ink-dark-muted)]">
                  <div className="flex items-start gap-3">
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-[color:var(--color-primary)]"
                      aria-hidden="true"
                    />
                    <p>
                      <strong className="font-semibold text-[color:var(--bp-ink-dark)]">
                        Initial review:
                      </strong>{' '}
                      Our consulting team reviews your goals, timeline, and technical context.
                    </p>
                  </div>
                  <div className="flex items-start gap-3">
                    <Clock
                      className="mt-0.5 h-4 w-4 shrink-0 text-[color:var(--color-primary)]"
                      aria-hidden="true"
                    />
                    <p>
                      <strong className="font-semibold text-[color:var(--bp-ink-dark)]">
                        Discovery call:
                      </strong>{' '}
                      We schedule a focused walkthrough to clarify scope and integration
                      constraints.
                    </p>
                  </div>
                  <div className="flex items-start gap-3">
                    <Building2
                      className="mt-0.5 h-4 w-4 shrink-0 text-[color:var(--bp-ink-dark)]"
                      aria-hidden="true"
                    />
                    <p>
                      <strong className="font-semibold text-[color:var(--bp-ink-dark)]">
                        Structured proposal:
                      </strong>{' '}
                      Receive recommended engagement options, milestones, and deliverables.
                    </p>
                  </div>
                </div>
              </div>

              <div className="bp-reveal border border-[color:var(--bp-rule-dark)] bg-[color:var(--bp-whiteprint)] p-6">
                <div className="mb-4 flex items-baseline gap-3 border-b border-[color:var(--bp-rule-dark)] pb-3">
                  <span className="home-blueprint__num text-xs text-[color:var(--bp-ink-dark-muted)]">
                    02
                  </span>
                  <h2 className="home-blueprint__item-title text-[color:var(--bp-ink-dark)]">
                    Regional Focus
                  </h2>
                </div>
                <div className="space-y-3 text-sm text-[color:var(--bp-ink-dark-muted)]">
                  <div className="flex items-start gap-2.5">
                    <MapPin
                      className="mt-0.5 h-4 w-4 shrink-0 text-[color:var(--color-primary)]"
                      aria-hidden="true"
                    />
                    <span>
                      Serving startups, SMEs, and growing enterprises in Pune and across India.
                    </span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Mail
                      className="mt-0.5 h-4 w-4 shrink-0 text-[color:var(--color-primary)]"
                      aria-hidden="true"
                    />
                    <span>
                      Enquiries are handled directly through our approved consultation workflow once
                      the backend API is connected.
                    </span>
                  </div>
                  <div className="border-t border-[color:var(--bp-rule-dark)] pt-3">
                    <Link
                      to="/pricing"
                      className="home-blueprint__link inline-flex items-center gap-1.5 text-xs font-semibold text-[color:var(--color-primary)] hover:text-[color:var(--bp-ink-dark)]"
                    >
                      <span>Explore engagement models</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </div>
  );
}
