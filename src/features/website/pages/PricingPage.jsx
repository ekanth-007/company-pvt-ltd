import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, HelpCircle, Scale, ShieldAlert } from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import {
  ENGAGEMENT_MODELS,
  PRICING_FAQS,
  PRICING_SCOPE_FACTORS,
} from '@/features/website/data/workWebsiteData';

/**
 * Public Pricing & Engagement Models page (`/pricing`) with clear scope disclaimers
 * and no invented binding prices.
 */
export function PricingPage() {
  useDocumentTitle('Pricing & Engagement Models');

  return (
    <div className="mx-auto max-w-7xl space-y-12 px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <header className="rounded-xl bg-gradient-to-br from-navy-950 via-navy-800 to-brand-blue p-6 text-white shadow-elevated sm:p-10">
        <Badge
          variant="accent"
          icon={Scale}
          className="mb-4 border-white/25 bg-white/15 text-white"
        >
          Transparent Engagement Structure
        </Badge>
        <h1 className="max-w-3xl text-3xl font-bold tracking-tight sm:text-4xl">
          Engagement Models &amp; Commercial Scoping
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-200 sm:text-base">
          Choose a collaboration model aligned with your delivery certainty, product stage, and
          internal engineering capacity. Formal quotations are prepared after technical discovery.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild variant="teal" size="md">
            <Link to="/contact">
              <span>Request a Scoping Discussion</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            size="md"
            className="border-white/30 bg-white/10 text-white hover:bg-white/20"
          >
            <Link to="/case-studies">View Delivery Templates</Link>
          </Button>
        </div>
      </header>

      <Alert variant="warning" title="Scope & pricing disclaimer — no binding public rates">
        Friendship does not publish generic flat rates or binding online quotes. Final commercial
        terms, milestones, taxes, and timelines are issued only in a formal written quotation or
        statement of work after reviewing your requirements.
      </Alert>

      <section aria-labelledby="engagement-models-heading" className="space-y-6">
        <div className="space-y-1">
          <h2 id="engagement-models-heading" className="type-section-heading">
            Four Flexible Engagement Models
          </h2>
          <p className="text-sm text-ink-muted">
            Structured options for startups, SMEs, and growing enterprises across India and beyond.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {ENGAGEMENT_MODELS.map((model) => (
            <Card key={model.id} className="flex flex-col justify-between">
              <div>
                <CardHeader>
                  <div className="mb-2">
                    <Badge variant="info">{model.badge}</Badge>
                  </div>
                  <CardTitle>{model.name}</CardTitle>
                  <CardDescription>{model.summary}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                      How it works
                    </h4>
                    <p className="mt-1 text-sm leading-relaxed text-ink-primary">
                      {model.howItWorks}
                    </p>
                  </div>

                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                      Best suited for
                    </h4>
                    <ul className="mt-2 space-y-1.5 text-sm text-ink-primary">
                      {model.bestFor.map((point) => (
                        <li key={point} className="flex items-start gap-2">
                          <CheckCircle2
                            className="mt-0.5 h-4 w-4 shrink-0 text-brand-teal"
                            aria-hidden="true"
                          />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-md border border-surface-border bg-surface-canvas p-3 text-xs leading-relaxed text-ink-muted">
                    <strong className="font-semibold text-navy-950">Commercial basis: </strong>
                    {model.commercialStructure}
                  </div>
                </CardContent>
              </div>

              <CardFooter>
                <Button asChild variant="outline" size="sm" className="w-full sm:w-auto">
                  <Link to="/contact">
                    <span>Discuss {model.name}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      </section>

      <section aria-labelledby="scope-factors-heading" className="space-y-6">
        <div className="space-y-1">
          <h2 id="scope-factors-heading" className="type-section-heading">
            What Shapes Your Engagement Estimate
          </h2>
          <p className="text-sm text-ink-muted">
            Every proposal breaks down effort transparently across four technical and operational
            dimensions.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PRICING_SCOPE_FACTORS.map((factor) => (
            <Card key={factor.title}>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">{factor.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed text-ink-muted">{factor.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section aria-labelledby="pricing-faq-heading" className="space-y-6">
        <div className="flex items-center gap-2">
          <HelpCircle className="h-5 w-5 text-brand-blue" aria-hidden="true" />
          <h2 id="pricing-faq-heading" className="type-section-heading">
            Commercial &amp; Scoping FAQs
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {PRICING_FAQS.map((faq) => (
            <Card key={faq.question}>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">{faq.question}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed text-ink-muted">{faq.answer}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section
        aria-labelledby="pricing-cta-heading"
        className="rounded-xl border border-surface-border bg-surface-white p-6 shadow-soft sm:p-8"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-sm font-medium text-brand-blue">
              <ShieldAlert className="h-4 w-4" aria-hidden="true" />
              <span>Discovery-first quotations</span>
            </div>
            <h2 id="pricing-cta-heading" className="type-page-title">
              Ready for a realistic scope and estimate?
            </h2>
            <p className="max-w-2xl text-sm text-ink-muted">
              Share your target outcomes, timeline, and existing systems. We will recommend the
              right engagement model and schedule a scoping conversation.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button asChild variant="primary" size="lg">
              <Link to="/contact">
                <span>Start an Enquiry</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
