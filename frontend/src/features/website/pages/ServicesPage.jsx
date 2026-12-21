import * as React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Layers } from 'lucide-react';
import { CtaBanner } from '@/features/website/components/CtaBanner';
import { PageHero } from '@/features/website/components/PageHero';
import { SeoHead } from '@/features/website/components/SeoHead';
import { SERVICES_CATALOG } from '@/features/website/data/coreWebsiteData';
import { useBlueprintReveal } from '@/hooks/useBlueprintReveal';
import { cn } from '@/lib/utils/cn';

const SERVICE_CATEGORIES = [
  'All',
  ...Array.from(new Set(SERVICES_CATALOG.map((item) => item.category))),
];

/**
 * Public Services catalogue page (`/services`) displaying all 10 PRD service
 * categories with category filtering and links to individual detail pages.
 */
export function ServicesPage() {
  const rootRef = React.useRef(null);
  const [activeCategory, setActiveCategory] = React.useState('All');

  useBlueprintReveal(rootRef, {
    staggerSelector: '.bp-reveal',
    staggerMs: 55,
    triggerKey: activeCategory,
  });

  const visibleServices =
    activeCategory === 'All'
      ? SERVICES_CATALOG
      : SERVICES_CATALOG.filter((service) => service.category === activeCategory);

  return (
    <div ref={rootRef} className="home-blueprint">
      <SeoHead
        title="Services"
        description="Explore Friendship's 10 core IT services: custom software, web and mobile applications, AI/ML automation, cloud consulting, UI/UX, cybersecurity, IT consulting, enterprise integrations, and maintenance."
      />

      <PageHero
        eyebrow="Service Catalogue"
        title="Software Engineering & IT Consulting Services"
        description="Structured technical capabilities designed to help startups, SMEs, and growing organizations build, connect, secure, and sustain critical digital systems."
        breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'Services' }]}
        primaryAction={{ label: 'Discuss Your Requirements', to: '/contact' }}
        secondaryAction={{ label: 'IT Consulting Advisory', to: '/it-consulting' }}
      />

      <section aria-labelledby="services-catalogue-heading" className="home-blueprint__band-light">
        <div className="home-blueprint__container">
          <div className="flex flex-col justify-between gap-6 border-b-2 border-[color:var(--bp-rule-dark-strong)] pb-6 sm:flex-row sm:items-end">
            <div className="space-y-2">
              <h2
                id="services-catalogue-heading"
                className="home-blueprint__section-head text-[color:var(--bp-ink-dark)]"
              >
                All Capabilities ({visibleServices.length})
              </h2>
              <p className="max-w-[60ch] text-sm text-[color:var(--bp-ink-dark-muted)]">
                Select a service to review problem fit, delivery process, deliverables, and FAQs.
              </p>
            </div>

            <div
              role="group"
              aria-label="Filter services by category"
              className="flex flex-wrap gap-2"
            >
              {SERVICE_CATEGORIES.map((category) => {
                const isSelected = activeCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setActiveCategory(category)}
                    className={cn(
                      'min-h-[44px] rounded-lg border px-3.5 py-2 text-xs font-medium transition-[transform,background-color,border-color,color,box-shadow] duration-200 ease-out active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus-ring-color)]',
                      isSelected
                        ? 'border-[color:var(--bp-paper)] bg-[color:var(--bp-paper)] text-[color:var(--bp-ink-light)] shadow-soft'
                        : 'border-[color:var(--bp-rule-dark-strong)] bg-[color:var(--bp-whiteprint)] text-[color:var(--bp-ink-dark)] hover:-translate-y-0.5 hover:border-[color:var(--bp-ink-dark)] hover:bg-[color:var(--bp-whiteprint-alt)]'
                    )}
                  >
                    {category}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {visibleServices.map((service, idx) => (
              <article key={service.slug} className="home-blueprint__cell bp-reveal">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[color:var(--bp-ink-dark-muted)]">
                      <span className="home-blueprint__num mr-2">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      {service.category}
                    </span>
                    <Layers
                      className="bp-icon-subtle h-4 w-4 shrink-0 text-[color:var(--bp-ink-dark-muted)]"
                      aria-hidden="true"
                    />
                  </div>
                  <h3 className="home-blueprint__item-title mt-3 text-[color:var(--bp-ink-dark)]">
                    {service.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[color:var(--bp-ink-dark-muted)]">
                    {service.shortSummary}
                  </p>

                  <ul className="mt-4 space-y-1.5 text-xs text-[color:var(--bp-ink-dark-muted)]">
                    {service.deliverables.slice(0, 2).map((deliverable) => (
                      <li key={deliverable} className="flex items-start gap-2">
                        <span
                          aria-hidden="true"
                          className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[color:var(--color-primary)]"
                        />
                        <span>{deliverable}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-5 border-t border-[color:var(--bp-rule-dark)] pt-3">
                  <Link
                    to={`/services/${service.slug}`}
                    className="home-blueprint__link inline-flex w-full items-center justify-between gap-2 text-sm font-medium text-[color:var(--color-primary)] hover:text-[color:var(--bp-ink-dark)]"
                  >
                    <span>View {service.title} Details</span>
                    <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <div className="home-blueprint__band-tinted">
        <CtaBanner
          title="Not sure which service combination fits your goals?"
          description="Start with an open technical conversation. We will help map the right scope across advisory, engineering, and support."
          primaryAction={{ label: 'Start an Enquiry', to: '/contact' }}
          secondaryAction={{ label: 'View Engagement Models', to: '/pricing' }}
        />
      </div>
    </div>
  );
}
