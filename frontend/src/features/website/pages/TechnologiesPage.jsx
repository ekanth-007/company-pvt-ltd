import * as React from 'react';
import { Alert } from '@/components/feedback/Alert';
import { CtaBanner } from '@/features/website/components/CtaBanner';
import { PageHero } from '@/features/website/components/PageHero';
import { SeoHead } from '@/features/website/components/SeoHead';
import { TECHNOLOGIES_CONTENT } from '@/features/website/data/coreWebsiteData';
import { useBlueprintReveal } from '@/hooks/useBlueprintReveal';

/**
 * Public Technologies page (`/technologies`) presenting technology capability
 * categories with an explicit disclaimer against implied certifications or partnerships.
 */
export function TechnologiesPage() {
  const rootRef = React.useRef(null);
  useBlueprintReveal(rootRef, { staggerSelector: '.bp-reveal', staggerMs: 55 });

  return (
    <div ref={rootRef} className="home-blueprint space-y-12 pb-16 sm:space-y-14 sm:pb-20">
      <SeoHead
        title={TECHNOLOGIES_CONTENT.seo.title}
        description={TECHNOLOGIES_CONTENT.seo.description}
      />

      <PageHero
        eyebrow={TECHNOLOGIES_CONTENT.hero.eyebrow}
        title={TECHNOLOGIES_CONTENT.hero.title}
        description={TECHNOLOGIES_CONTENT.hero.description}
        breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'Technologies' }]}
        primaryAction={{ label: 'Discuss Your Architecture', to: '/contact' }}
        secondaryAction={{ label: 'IT Consulting', to: '/it-consulting' }}
      />

      <section aria-label="Technology listing disclaimer" className="home-blueprint__container">
        <Alert
          variant="info"
          title={TECHNOLOGIES_CONTENT.disclaimer.title}
          className="rounded-none border-[color:var(--bp-rule-dark)] bg-[color:var(--bp-whiteprint-alt)] text-[color:var(--bp-ink-dark)]"
        >
          {TECHNOLOGIES_CONTENT.disclaimer.description}
        </Alert>
      </section>

      <section aria-labelledby="tech-categories-heading" className="home-blueprint__container">
        <div className="max-w-2xl space-y-2 border-b-2 border-[color:var(--bp-rule-dark-strong)] pb-6">
          <h2
            id="tech-categories-heading"
            className="home-blueprint__section-head text-[color:var(--bp-ink-dark)]"
          >
            Core Technology Categories
          </h2>
          <p className="text-base leading-relaxed text-[color:var(--bp-ink-dark-muted)]">
            Selected tools and platforms we use across web, backend, data, cloud, quality, and
            workflow automation engagements.
          </p>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {TECHNOLOGIES_CONTENT.categories.map((category, idx) => (
            <article key={category.id} className="home-blueprint__cell bp-reveal justify-start">
              <div className="border-b border-[color:var(--bp-rule-dark)] pb-4">
                <span className="home-blueprint__num block text-xs text-[color:var(--bp-ink-dark-muted)]">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <h3 className="home-blueprint__item-title mt-2 text-[color:var(--bp-ink-dark)]">
                  {category.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[color:var(--bp-ink-dark-muted)]">
                  {category.description}
                </p>
              </div>

              <ul className="mt-4 space-y-2">
                {category.items.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 text-sm text-[color:var(--bp-ink-dark)]"
                  >
                    <span
                      aria-hidden="true"
                      className="mt-2 h-1.5 w-1.5 shrink-0 bg-[color:var(--bp-accent-signal)]"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>

      <CtaBanner
        title={TECHNOLOGIES_CONTENT.cta.title}
        description={TECHNOLOGIES_CONTENT.cta.description}
        primaryAction={TECHNOLOGIES_CONTENT.cta.primaryAction}
        secondaryAction={TECHNOLOGIES_CONTENT.cta.secondaryAction}
      />
    </div>
  );
}
