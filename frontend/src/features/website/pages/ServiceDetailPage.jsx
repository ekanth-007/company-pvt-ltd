import * as React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, ChevronDown, FileCheck2 } from 'lucide-react';
import { EmptyState } from '@/components/feedback/EmptyState';
import { CtaBanner } from '@/features/website/components/CtaBanner';
import { PageHero } from '@/features/website/components/PageHero';
import { SeoHead } from '@/features/website/components/SeoHead';
import { SERVICES_CATALOG } from '@/features/website/data/coreWebsiteData';
import { useBlueprintReveal } from '@/hooks/useBlueprintReveal';
import { cn } from '@/lib/utils/cn';

/**
 * Service detail page (`/services/:slug`) displaying problem context,
 * capabilities, delivery process, deliverables, FAQ, CTA, and clean not-found handling.
 */
export function ServiceDetailPage() {
  const { slug } = useParams();
  const rootRef = React.useRef(null);
  const service = SERVICES_CATALOG.find((item) => item.slug === slug);
  const [openFaqIndex, setOpenFaqIndex] = React.useState(0);

  useBlueprintReveal(rootRef, {
    staggerSelector: '.bp-reveal',
    staggerMs: 55,
    triggerKey: slug || '',
  });

  React.useEffect(() => {
    setOpenFaqIndex(0);
  }, [slug]);

  if (!service) {
    return (
      <div ref={rootRef} className="home-blueprint home-blueprint__band-light">
        <div className="home-blueprint__container max-w-4xl">
          <SeoHead
            title="Service Not Found"
            description="The requested service page could not be found. Browse Friendship's complete service catalogue."
          />
          <EmptyState
            title="Service not found"
            description={`We could not find a service matching "${slug || ''}". Browse our full service catalogue or contact us with your requirements.`}
            action={
              <div className="flex flex-wrap justify-center gap-3">
                <Link
                  to="/services"
                  className="home-blueprint__btn border-[color:var(--bp-paper)] bg-[color:var(--bp-paper)] text-[color:var(--bp-ink-light)] hover:bg-[color:var(--bp-paper-deep)]"
                >
                  <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Browse All Services</span>
                </Link>
                <Link to="/contact" className="home-blueprint__btn home-blueprint__btn--ghost-dark">
                  Start an Enquiry
                </Link>
              </div>
            }
          />
        </div>
      </div>
    );
  }

  const otherServices = SERVICES_CATALOG.filter((item) => item.slug !== service.slug).slice(0, 3);

  return (
    <div ref={rootRef} className="home-blueprint">
      <SeoHead title={service.title} description={service.shortSummary} />

      <PageHero
        eyebrow={service.category}
        title={service.title}
        description={service.shortSummary}
        breadcrumbs={[
          { label: 'Home', to: '/' },
          { label: 'Services', to: '/services' },
          { label: service.title },
        ]}
        primaryAction={{ label: `Enquire About ${service.title}`, to: '/contact' }}
        secondaryAction={{ label: 'All Services', to: '/services' }}
      />

      <section
        aria-labelledby="service-problem-capabilities"
        className="home-blueprint__band-light"
      >
        <div className="home-blueprint__container">
          <div className="grid gap-6 lg:grid-cols-12">
            <article className="bp-reveal border border-[color:var(--bp-rule-dark)] bg-[color:var(--bp-whiteprint-alt)] p-6 sm:p-7 lg:col-span-5">
              <span className="text-xs font-medium text-[color:var(--bp-ink-dark-muted)]">
                <span className="home-blueprint__num mr-2">01</span>
                Common Challenge
              </span>
              <h2
                id="service-problem-capabilities"
                className="home-blueprint__item-title mt-2 text-[color:var(--bp-ink-dark)]"
              >
                Problem we help solve
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[color:var(--bp-ink-dark-muted)] sm:text-base">
                {service.problem}
              </p>
            </article>

            <article className="bp-reveal border border-[color:var(--bp-rule-dark)] bg-[color:var(--bp-whiteprint)] p-6 sm:p-7 lg:col-span-7">
              <span className="text-xs font-medium text-[color:var(--bp-ink-dark-muted)]">
                <span className="home-blueprint__num mr-2">02</span>
                Core Capabilities
              </span>
              <h2 className="home-blueprint__item-title mt-2 text-[color:var(--bp-ink-dark)]">
                What Friendship delivers
              </h2>
              <ul className="mt-4 space-y-3">
                {service.capabilities.map((capability) => (
                  <li
                    key={capability}
                    className="flex items-start gap-2.5 text-sm text-[color:var(--bp-ink-dark)]"
                  >
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-[color:var(--color-primary)]"
                      aria-hidden="true"
                    />
                    <span>{capability}</span>
                  </li>
                ))}
              </ul>
            </article>
          </div>
        </div>
      </section>

      <section aria-labelledby="service-process-heading" className="home-blueprint__band-tinted">
        <div className="home-blueprint__container">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-7">
              <h2
                id="service-process-heading"
                className="home-blueprint__section-head text-[color:var(--bp-ink-dark)]"
              >
                Delivery Process
              </h2>
              <ol className="space-y-4">
                {service.process.map((step, index) => (
                  <li
                    key={step}
                    className="home-blueprint__matrix-cell bp-reveal flex items-start gap-4 border border-[color:var(--bp-rule-dark)] bg-[color:var(--bp-whiteprint)] p-4"
                  >
                    <span className="home-blueprint__num inline-flex h-7 w-7 shrink-0 items-center justify-center border border-[color:var(--bp-rule-dark-strong)] bg-[color:var(--bp-paper)] text-xs text-[color:var(--bp-ink-light)]">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <p className="text-sm leading-relaxed text-[color:var(--bp-ink-dark)]">
                      {step}
                    </p>
                  </li>
                ))}
              </ol>
            </div>

            <div className="space-y-5 lg:col-span-5">
              <h2 className="home-blueprint__section-head text-[color:var(--bp-ink-dark)]">
                Typical Deliverables
              </h2>
              <div className="bp-reveal border border-[color:var(--bp-rule-dark)] bg-[color:var(--bp-whiteprint)] p-6">
                <ul className="space-y-3">
                  {service.deliverables.map((deliverable) => (
                    <li
                      key={deliverable}
                      className="flex items-start gap-2.5 text-sm text-[color:var(--bp-ink-dark)]"
                    >
                      <FileCheck2
                        className="mt-0.5 h-4 w-4 shrink-0 text-[color:var(--color-primary)]"
                        aria-hidden="true"
                      />
                      <span>{deliverable}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="service-faq-heading" className="home-blueprint__band-light">
        <div className="home-blueprint__container">
          <div className="max-w-3xl space-y-6">
            <h2
              id="service-faq-heading"
              className="home-blueprint__section-head text-[color:var(--bp-ink-dark)]"
            >
              Frequently Asked Questions
            </h2>

            <div className="divide-y divide-[color:var(--bp-rule-dark)] border border-[color:var(--bp-rule-dark-strong)] bg-[color:var(--bp-whiteprint)]">
              {service.faq.map((entry, index) => {
                const isOpen = openFaqIndex === index;
                const panelId = `service-faq-panel-${index}`;
                const buttonId = `service-faq-btn-${index}`;
                return (
                  <div key={entry.question} className="bp-reveal">
                    <h3>
                      <button
                        id={buttonId}
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        onClick={() => setOpenFaqIndex(isOpen ? -1 : index)}
                        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-[color:var(--bp-ink-dark)] transition-colors duration-200 hover:bg-[color:var(--bp-whiteprint-alt)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[color:var(--focus-ring-color)] sm:text-base"
                      >
                        <span>{entry.question}</span>
                        <ChevronDown
                          className={cn(
                            'h-4 w-4 shrink-0 text-[color:var(--bp-ink-dark-muted)] transition-transform duration-200 ease-out',
                            isOpen ? 'rotate-180 text-[color:var(--color-primary)]' : ''
                          )}
                          aria-hidden="true"
                        />
                      </button>
                    </h3>
                    <div
                      id={panelId}
                      role="region"
                      aria-labelledby={buttonId}
                      aria-hidden={!isOpen}
                      data-open={isOpen ? 'true' : 'false'}
                      className="bp-accordion-panel"
                    >
                      <div className="bp-accordion-inner">
                        <div className="border-t border-[color:var(--bp-rule-dark)] bg-[color:var(--bp-whiteprint-alt)] px-5 py-4 text-sm leading-relaxed text-[color:var(--bp-ink-dark-muted)]">
                          {entry.answer}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="related-services-heading" className="home-blueprint__band-tinted">
        <div className="home-blueprint__container">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[color:var(--bp-rule-dark)] pb-4">
            <h2
              id="related-services-heading"
              className="home-blueprint__section-head text-[color:var(--bp-ink-dark)]"
            >
              Explore Related Services
            </h2>
            <Link
              to="/services"
              className="home-blueprint__btn home-blueprint__btn--ghost-dark text-sm"
            >
              All services
            </Link>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {otherServices.map((item, idx) => (
              <article key={item.slug} className="home-blueprint__cell bp-reveal">
                <div>
                  <span className="text-xs font-medium text-[color:var(--bp-ink-dark-muted)]">
                    <span className="home-blueprint__num mr-2">0{idx + 1}</span>
                    {item.category}
                  </span>
                  <h3 className="home-blueprint__item-title mt-2 text-[color:var(--bp-ink-dark)]">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[color:var(--bp-ink-dark-muted)]">
                    {item.shortSummary}
                  </p>
                </div>

                <div className="mt-5 border-t border-[color:var(--bp-rule-dark)] pt-3">
                  <Link
                    to={`/services/${item.slug}`}
                    className="home-blueprint__link inline-flex items-center gap-1.5 text-sm font-medium text-[color:var(--color-primary)] hover:text-[color:var(--bp-ink-dark)]"
                  >
                    <span>View service</span>
                    <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <div className="home-blueprint__band-light">
        <CtaBanner
          title={`Ready to explore ${service.title}?`}
          description="Share your context, goals, and timeline with Friendship to schedule an initial scoping discussion."
          primaryAction={{ label: 'Start an Enquiry', to: '/contact' }}
          secondaryAction={{ label: 'View Engagement Models', to: '/pricing' }}
        />
      </div>
    </div>
  );
}
