import * as React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { CtaBanner } from '@/features/website/components/CtaBanner';
import { PageHero } from '@/features/website/components/PageHero';
import { SeoHead } from '@/features/website/components/SeoHead';
import { INDUSTRIES_CONTENT } from '@/features/website/data/coreWebsiteData';
import { useBlueprintReveal } from '@/hooks/useBlueprintReveal';

/**
 * Public Industries page (`/industries`) displaying target industry sectors,
 * common operational challenges, and solution narratives.
 */
export function IndustriesPage() {
  const rootRef = React.useRef(null);
  useBlueprintReveal(rootRef, { staggerSelector: '.bp-reveal', staggerMs: 55 });

  return (
    <div ref={rootRef} className="home-blueprint">
      <SeoHead
        title={INDUSTRIES_CONTENT.seo.title}
        description={INDUSTRIES_CONTENT.seo.description}
      />

      <PageHero
        eyebrow={INDUSTRIES_CONTENT.hero.eyebrow}
        title={INDUSTRIES_CONTENT.hero.title}
        description={INDUSTRIES_CONTENT.hero.description}
        breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'Industries' }]}
        primaryAction={{ label: 'Discuss Your Sector', to: '/contact' }}
        secondaryAction={{ label: 'Explore Services', to: '/services' }}
      />

      <section aria-labelledby="industries-grid-heading" className="home-blueprint__band-light">
        <div className="home-blueprint__container">
          <div className="max-w-2xl space-y-2">
            <h2
              id="industries-grid-heading"
              className="home-blueprint__section-head text-[color:var(--bp-ink-dark)]"
            >
              Sector Challenges &amp; Solution Approaches
            </h2>
            <p className="max-w-[60ch] text-base text-[color:var(--bp-ink-dark-muted)]">
              Practical architectures adapted for startups, SMEs, and growing organizations across
              Pune and India.
            </p>
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-2">
            {INDUSTRIES_CONTENT.industries.map((industry, idx) => (
              <article key={industry.slug} className="home-blueprint__cell bp-reveal">
                <div>
                  <span className="home-blueprint__num block text-xs text-[color:var(--bp-ink-dark-muted)]">
                    0{idx + 1}
                  </span>
                  <h3 className="home-blueprint__item-title mt-2 text-[color:var(--bp-ink-dark)]">
                    {industry.name}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[color:var(--bp-ink-dark-muted)]">
                    {industry.summary}
                  </p>

                  <div className="mt-5 space-y-5 border-t border-[color:var(--bp-rule-dark)] pt-5">
                    <div>
                      <h4 className="text-sm font-medium text-[color:var(--bp-ink-dark)]">
                        Typical Operational Friction
                      </h4>
                      <ul className="mt-2 space-y-1.5">
                        {industry.challenges.map((challenge) => (
                          <li
                            key={challenge}
                            className="flex items-start gap-2 text-sm text-[color:var(--bp-ink-dark-muted)]"
                          >
                            <span
                              aria-hidden="true"
                              className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-700"
                            />
                            <span>{challenge}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <h4 className="text-sm font-medium text-[color:var(--bp-ink-dark)]">
                        How Friendship Helps
                      </h4>
                      <ul className="mt-2 space-y-1.5">
                        {industry.solutions.map((solution) => (
                          <li
                            key={solution}
                            className="flex items-start gap-2 text-sm text-[color:var(--bp-ink-dark)]"
                          >
                            <CheckCircle2
                              className="mt-0.5 h-4 w-4 shrink-0 text-[color:var(--color-primary)]"
                              aria-hidden="true"
                            />
                            <span>{solution}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>

                <div className="mt-6 border-t border-[color:var(--bp-rule-dark)] pt-4">
                  <Link
                    to="/contact"
                    className="home-blueprint__btn home-blueprint__btn--ghost-dark text-sm"
                  >
                    <span>Enquire for {industry.name}</span>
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
          title={INDUSTRIES_CONTENT.cta.title}
          description={INDUSTRIES_CONTENT.cta.description}
          primaryAction={INDUSTRIES_CONTENT.cta.primaryAction}
          secondaryAction={INDUSTRIES_CONTENT.cta.secondaryAction}
        />
      </div>
    </div>
  );
}
