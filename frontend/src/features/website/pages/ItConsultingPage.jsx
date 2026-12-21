import * as React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { CtaBanner } from '@/features/website/components/CtaBanner';
import { PageHero } from '@/features/website/components/PageHero';
import { SeoHead } from '@/features/website/components/SeoHead';
import { IT_CONSULTING_CONTENT } from '@/features/website/data/coreWebsiteData';
import { useBlueprintReveal } from '@/hooks/useBlueprintReveal';

/**
 * Public IT Consulting page (`/it-consulting`) covering discovery,
 * architecture, legacy modernization, and ongoing technology advisory.
 */
export function ItConsultingPage() {
  const rootRef = React.useRef(null);
  useBlueprintReveal(rootRef, { staggerSelector: '.bp-reveal', staggerMs: 55 });

  return (
    <div ref={rootRef} className="home-blueprint">
      <SeoHead
        title={IT_CONSULTING_CONTENT.seo.title}
        description={IT_CONSULTING_CONTENT.seo.description}
      />

      <PageHero
        eyebrow={IT_CONSULTING_CONTENT.hero.eyebrow}
        title={IT_CONSULTING_CONTENT.hero.title}
        description={IT_CONSULTING_CONTENT.hero.description}
        breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'IT Consulting' }]}
        primaryAction={IT_CONSULTING_CONTENT.hero.primaryCta}
        secondaryAction={IT_CONSULTING_CONTENT.hero.secondaryCta}
      />

      <section
        aria-labelledby="consulting-offerings-heading"
        className="home-blueprint__band-light"
      >
        <div className="home-blueprint__container">
          <div className="max-w-2xl space-y-2">
            <h2
              id="consulting-offerings-heading"
              className="home-blueprint__section-head text-[color:var(--bp-ink-dark)]"
            >
              Core IT Consulting Offerings
            </h2>
            <p className="max-w-[60ch] text-base text-[color:var(--bp-ink-dark-muted)]">
              Focused advisory engagements designed to de-risk technical decisions and align
              software investments with business priorities.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {IT_CONSULTING_CONTENT.offerings.map((offering, idx) => (
              <article key={offering.id} className="home-blueprint__cell bp-reveal">
                <div>
                  <span className="text-xs font-medium text-[color:var(--bp-ink-dark-muted)]">
                    <span className="home-blueprint__num mr-2">0{idx + 1}</span>
                    {offering.tag}
                  </span>
                  <h3 className="home-blueprint__item-title mt-2 text-[color:var(--bp-ink-dark)]">
                    {offering.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[color:var(--bp-ink-dark-muted)]">
                    {offering.description}
                  </p>
                </div>

                <div className="mt-5 border-t border-[color:var(--bp-rule-dark)] pt-4">
                  <p className="mb-2.5 text-sm font-medium text-[color:var(--bp-ink-dark)]">
                    Expected Outcomes
                  </p>
                  <ul className="space-y-2">
                    {offering.outcomes.map((outcome) => (
                      <li
                        key={outcome}
                        className="flex items-start gap-2 text-sm text-[color:var(--bp-ink-dark)]"
                      >
                        <CheckCircle2
                          className="mt-0.5 h-4 w-4 shrink-0 text-[color:var(--color-primary)]"
                          aria-hidden="true"
                        />
                        <span>{outcome}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section
        aria-labelledby="consulting-triggers-heading"
        className="home-blueprint__band-tinted"
      >
        <div className="home-blueprint__container">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
            <div className="space-y-4 lg:col-span-5">
              <h2
                id="consulting-triggers-heading"
                className="home-blueprint__section-head text-[color:var(--bp-ink-dark)]"
              >
                When organizations engage our advisory team
              </h2>
              <p className="max-w-[60ch] text-base leading-relaxed text-[color:var(--bp-ink-dark-muted)]">
                You do not need a finalized specification to talk to us. Early architecture and
                scope alignment often prevents costly rework later.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  to="/services/it-consulting-digital-transformation"
                  className="home-blueprint__btn border-[color:var(--bp-paper)] bg-[color:var(--bp-paper)] text-[color:var(--bp-ink-light)] hover:bg-[color:var(--bp-paper-deep)]"
                >
                  <span>Consulting Service Detail</span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </Link>
                <Link
                  to="/technologies"
                  className="home-blueprint__btn home-blueprint__btn--ghost-dark"
                >
                  Review Our Stack
                </Link>
              </div>
            </div>

            <div className="grid gap-4 lg:col-span-7">
              {IT_CONSULTING_CONTENT.whenToEngage.map((scenario, index) => (
                <div
                  key={scenario}
                  className="home-blueprint__matrix-cell bp-reveal flex items-start gap-3 border border-[color:var(--bp-rule-dark)] bg-[color:var(--bp-whiteprint)] p-4"
                >
                  <span className="home-blueprint__num inline-flex h-7 w-7 shrink-0 items-center justify-center border border-[color:var(--bp-rule-dark-strong)] bg-[color:var(--bp-paper)] text-xs text-[color:var(--bp-ink-light)]">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <p className="text-sm leading-relaxed text-[color:var(--bp-ink-dark)]">
                    {scenario}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="home-blueprint__band-light">
        <CtaBanner
          title={IT_CONSULTING_CONTENT.cta.title}
          description={IT_CONSULTING_CONTENT.cta.description}
          primaryAction={IT_CONSULTING_CONTENT.cta.primaryAction}
          secondaryAction={IT_CONSULTING_CONTENT.cta.secondaryAction}
        />
      </div>
    </div>
  );
}
