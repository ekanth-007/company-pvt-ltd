import * as React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, CheckCircle2, HelpCircle, ShieldAlert } from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { PageHero } from '@/features/website/components/PageHero';
import { useBlueprintReveal } from '@/hooks/useBlueprintReveal';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { fetchPublicWebsitePlans } from '@/features/website/services/publicWebsiteService';
import {
  ENGAGEMENT_MODELS,
  PRICING_FAQS,
  PRICING_SCOPE_FACTORS,
  WEBSITE_DEVELOPMENT_PLANS,
} from '@/features/website/data/workWebsiteData';

const PLAN_PRICE_FIELD_MAP = {
  basic: 'basicPlanPrice',
  standard: 'standardPlanPrice',
  premium: 'premiumPlanPrice',
  enterprise: 'enterprisePlanPrice',
};

/**
 * Public Pricing & Engagement Models page (`/pricing`) with clear scope disclaimers
 * and no invented binding prices.
 */
export function PricingPage() {
  useDocumentTitle('Pricing & Engagement Models');
  const rootRef = React.useRef(null);

  const { data: livePlanPrices } = useQuery({
    queryKey: ['public-website-plans'],
    queryFn: fetchPublicWebsitePlans,
    retry: false,
    staleTime: 60_000,
  });

  useBlueprintReveal(rootRef, { staggerSelector: '.bp-reveal', staggerMs: 55 });

  const websitePlans = WEBSITE_DEVELOPMENT_PLANS.map((plan) => {
    const field = PLAN_PRICE_FIELD_MAP[plan.id];
    const dynamicPrice = field && livePlanPrices?.[field];
    return dynamicPrice ? { ...plan, price: dynamicPrice } : plan;
  });

  return (
    <div ref={rootRef} className="home-blueprint space-y-12 pb-16 sm:space-y-14 sm:pb-20">
      <PageHero
        eyebrow="Transparent Engagement Structure"
        title="Engagement Models & Commercial Scoping"
        description="Choose a collaboration model aligned with your delivery certainty, product stage, and internal engineering capacity. Formal quotations are prepared after technical discovery."
        breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'Pricing' }]}
        primaryAction={{ label: 'Request a Scoping Discussion', to: '/contact' }}
        secondaryAction={{ label: 'View Delivery Templates', to: '/case-studies' }}
      />

      <section aria-label="Scope and pricing disclaimer" className="home-blueprint__container">
        <Alert
          variant="warning"
          title="Scope & pricing disclaimer — no binding public rates"
          className="rounded-none border-[color:var(--bp-rule-dark-strong)] bg-[color:var(--bp-whiteprint-alt)] text-[color:var(--bp-ink-dark)]"
        >
          Friendship does not publish generic flat rates or binding online quotes. Final commercial
          terms, milestones, taxes, and timelines are issued only in a formal written quotation or
          statement of work after reviewing your requirements.
        </Alert>
      </section>

      <section aria-labelledby="website-plans-heading" className="home-blueprint__container space-y-6">
        <div className="space-y-2 border-b-2 border-[color:var(--bp-rule-dark-strong)] pb-5">
          <h2
            id="website-plans-heading"
            className="home-blueprint__section-head text-[color:var(--bp-ink-dark)]"
          >
            Custom Website Development Plans
          </h2>
          <p className="text-sm text-[color:var(--bp-ink-dark-muted)] sm:text-base">
            Powerful websites. Smart solutions. Real results. Indicatively scoped packages for
            business websites and custom web applications.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          {websitePlans.map((plan, idx) => (
            <article
              key={plan.id}
              className="home-blueprint__cell bp-reveal flex h-full flex-col justify-between"
            >
              <div>
                <div className="space-y-2 border-b border-[color:var(--bp-rule-dark)] pb-4">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant={plan.badgeVariant} className="w-fit">
                      {plan.tier}
                    </Badge>
                    <span className="home-blueprint__num text-xs text-[color:var(--bp-ink-dark-muted)]">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                  </div>
                  <h3 className="home-blueprint__item-title text-lg text-[color:var(--bp-ink-dark)]">
                    {plan.name}
                  </h3>
                  <p className="home-blueprint__num text-2xl font-bold text-[color:var(--bp-ink-dark)]">
                    {plan.price}
                  </p>
                  <p className="text-sm leading-relaxed text-[color:var(--bp-ink-dark-muted)]">
                    {plan.tagline}
                  </p>
                </div>

                <div className="mt-4 space-y-4">
                  <div>
                    <h4 className="text-xs font-semibold text-[color:var(--bp-ink-dark-muted)]">
                      Included Features
                    </h4>
                    <ul className="mt-2 space-y-1.5 text-xs text-[color:var(--bp-ink-dark)]">
                      {plan.features.map((feature) => (
                        <li key={feature} className="flex items-start gap-2">
                          <CheckCircle2
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[color:var(--bp-accent-signal)]"
                            aria-hidden="true"
                          />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="border border-[color:var(--bp-rule-dark)] bg-[color:var(--bp-whiteprint-alt)] p-3">
                    <p className="text-xs font-semibold text-[color:var(--bp-ink-dark-muted)]">
                      Suitable For
                    </p>
                    <p className="mt-1 text-xs font-medium text-[color:var(--bp-ink-dark)]">
                      {plan.suitableFor.join(', ')}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-6 border-t border-[color:var(--bp-rule-dark)] pt-4">
                <Button asChild variant="outline" size="sm" className="w-full">
                  <Link to="/contact">
                    <span>Choose {plan.tier}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section
        aria-labelledby="engagement-models-heading"
        className="home-blueprint__container space-y-6"
      >
        <div className="space-y-2 border-b-2 border-[color:var(--bp-rule-dark-strong)] pb-5">
          <h2
            id="engagement-models-heading"
            className="home-blueprint__section-head text-[color:var(--bp-ink-dark)]"
          >
            Four Flexible Engagement Models
          </h2>
          <p className="text-sm text-[color:var(--bp-ink-dark-muted)] sm:text-base">
            Structured options for startups, SMEs, and growing enterprises across India and beyond.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {ENGAGEMENT_MODELS.map((model, idx) => (
            <article
              key={model.id}
              className="home-blueprint__cell bp-reveal flex h-full flex-col justify-between"
            >
              <div>
                <div className="border-b border-[color:var(--bp-rule-dark)] pb-4">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="info">{model.badge}</Badge>
                    <span className="home-blueprint__num text-xs text-[color:var(--bp-ink-dark-muted)]">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                  </div>
                  <h3 className="home-blueprint__item-title mt-3 text-[color:var(--bp-ink-dark)]">
                    {model.name}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[color:var(--bp-ink-dark-muted)]">
                    {model.summary}
                  </p>
                </div>

                <div className="mt-4 space-y-4">
                  <div>
                    <h4 className="text-xs font-semibold text-[color:var(--bp-ink-dark-muted)]">
                      How it works
                    </h4>
                    <p className="mt-1 text-sm leading-relaxed text-[color:var(--bp-ink-dark)]">
                      {model.howItWorks}
                    </p>
                  </div>

                  <div>
                    <h4 className="text-xs font-semibold text-[color:var(--bp-ink-dark-muted)]">
                      Best suited for
                    </h4>
                    <ul className="mt-2 space-y-1.5 text-sm text-[color:var(--bp-ink-dark)]">
                      {model.bestFor.map((point) => (
                        <li key={point} className="flex items-start gap-2">
                          <CheckCircle2
                            className="mt-0.5 h-4 w-4 shrink-0 text-[color:var(--bp-accent-signal)]"
                            aria-hidden="true"
                          />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="border border-[color:var(--bp-rule-dark)] bg-[color:var(--bp-whiteprint-alt)] p-3 text-xs leading-relaxed text-[color:var(--bp-ink-dark-muted)]">
                    <strong className="font-semibold text-[color:var(--bp-ink-dark)]">
                      Commercial basis:{' '}
                    </strong>
                    {model.commercialStructure}
                  </div>
                </div>
              </div>

              <div className="mt-6 border-t border-[color:var(--bp-rule-dark)] pt-4">
                <Button asChild variant="outline" size="sm" className="w-full sm:w-auto">
                  <Link to="/contact">
                    <span>Discuss {model.name}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="scope-factors-heading" className="home-blueprint__container space-y-6">
        <div className="space-y-2 border-b-2 border-[color:var(--bp-rule-dark-strong)] pb-5">
          <h2
            id="scope-factors-heading"
            className="home-blueprint__section-head text-[color:var(--bp-ink-dark)]"
          >
            What Shapes Your Engagement Estimate
          </h2>
          <p className="text-sm text-[color:var(--bp-ink-dark-muted)] sm:text-base">
            Every proposal breaks down effort transparently across four technical and operational
            dimensions.
          </p>
        </div>

        <div className="grid gap-px border border-[color:var(--bp-rule-dark-strong)] bg-[color:var(--bp-rule-dark)] sm:grid-cols-2 lg:grid-cols-4">
          {PRICING_SCOPE_FACTORS.map((factor, idx) => (
            <article key={factor.title} className="bp-reveal bg-[color:var(--bp-whiteprint)] p-6">
              <span className="home-blueprint__num block text-xs text-[color:var(--bp-ink-dark-muted)]">
                {String(idx + 1).padStart(2, '0')}
              </span>
              <h3 className="home-blueprint__item-title mt-2 text-base text-[color:var(--bp-ink-dark)]">
                {factor.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[color:var(--bp-ink-dark-muted)]">
                {factor.description}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="pricing-faq-heading" className="home-blueprint__container space-y-6">
        <div className="flex items-center gap-2.5 border-b-2 border-[color:var(--bp-rule-dark-strong)] pb-5">
          <HelpCircle
            className="h-5 w-5 shrink-0 text-[color:var(--bp-ink-dark)]"
            aria-hidden="true"
          />
          <h2
            id="pricing-faq-heading"
            className="home-blueprint__section-head text-[color:var(--bp-ink-dark)]"
          >
            Commercial &amp; Scoping FAQs
          </h2>
        </div>

        <div className="grid gap-px border border-[color:var(--bp-rule-dark-strong)] bg-[color:var(--bp-rule-dark)] md:grid-cols-2">
          {PRICING_FAQS.map((faq, idx) => (
            <article key={faq.question} className="bp-reveal bg-[color:var(--bp-whiteprint)] p-6">
              <span className="home-blueprint__num block text-xs text-[color:var(--bp-ink-dark-muted)]">
                {String(idx + 1).padStart(2, '0')}
              </span>
              <h3 className="home-blueprint__item-title mt-2 text-base text-[color:var(--bp-ink-dark)]">
                {faq.question}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[color:var(--bp-ink-dark-muted)]">
                {faq.answer}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="pricing-cta-heading" className="home-blueprint__container">
        <div className="home-blueprint__frame flex flex-col justify-between gap-6 border-2 border-[color:var(--bp-rule-dark-strong)] bg-[color:var(--bp-paper)] p-7 text-[color:var(--bp-ink-light)] sm:p-10 lg:flex-row lg:items-center">
          <div className="max-w-2xl space-y-2">
            <p className="flex items-center gap-2 text-xs font-medium text-[color:var(--bp-ink-light-muted)]">
              <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Discovery-first quotations</span>
            </p>
            <h2
              id="pricing-cta-heading"
              className="home-blueprint__section-head text-[color:var(--bp-ink-light)]"
            >
              Ready for a realistic scope and estimate?
            </h2>
            <p className="text-sm leading-relaxed text-[color:var(--bp-ink-light-muted)] sm:text-base">
              Share your target outcomes, timeline, and existing systems. We will recommend the
              right engagement model and schedule a scoping conversation.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-3">
            <Link to="/contact" className="home-blueprint__btn home-blueprint__btn--primary">
              <span>Start an Enquiry</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
