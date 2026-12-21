import * as React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Compass } from 'lucide-react';
import { CtaBanner } from '@/features/website/components/CtaBanner';
import { PageHero } from '@/features/website/components/PageHero';
import { SeoHead } from '@/features/website/components/SeoHead';
import { ABOUT_CONTENT } from '@/features/website/data/coreWebsiteData';
import { useBlueprintReveal } from '@/hooks/useBlueprintReveal';

/**
 * Public About page (`/about`) presenting Friendship's story, mission,
 * engineering approach, values, and multidisciplinary capabilities.
 */
export function AboutPage() {
  const rootRef = React.useRef(null);
  useBlueprintReveal(rootRef, { staggerSelector: '.bp-reveal', staggerMs: 55 });

  return (
    <div ref={rootRef} className="home-blueprint">
      <SeoHead title={ABOUT_CONTENT.seo.title} description={ABOUT_CONTENT.seo.description} />

      <PageHero
        eyebrow={ABOUT_CONTENT.hero.eyebrow}
        title={ABOUT_CONTENT.hero.title}
        description={ABOUT_CONTENT.hero.description}
        breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'About' }]}
        primaryAction={{ label: 'Start an Enquiry', to: '/contact' }}
        secondaryAction={{ label: 'Explore Services', to: '/services' }}
      />

      <section aria-labelledby="about-story-heading" className="home-blueprint__band-light">
        <div className="home-blueprint__container">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
            <div className="bp-reveal space-y-4 lg:col-span-7">
              <h2
                id="about-story-heading"
                className="home-blueprint__section-head text-[color:var(--bp-ink-dark)]"
              >
                {ABOUT_CONTENT.story.title}
              </h2>
              <div className="space-y-4">
                {ABOUT_CONTENT.story.paragraphs.map((paragraph, index) => (
                  <p
                    key={index}
                    className="max-w-[65ch] text-base leading-relaxed text-[color:var(--bp-ink-dark-muted)]"
                  >
                    {paragraph}
                  </p>
                ))}
              </div>
            </div>

            <div className="grid gap-4 lg:col-span-5">
              {ABOUT_CONTENT.missionVision.map((item, idx) => (
                <article
                  key={item.label}
                  className="home-blueprint__matrix-cell bp-reveal border border-[color:var(--bp-rule-dark)] bg-[color:var(--bp-whiteprint-alt)] p-6"
                >
                  <span className="text-xs font-medium text-[color:var(--bp-ink-dark-muted)]">
                    <span className="home-blueprint__num mr-2">0{idx + 1}</span>
                    {item.label}
                  </span>
                  <h3 className="home-blueprint__item-title mt-2 text-[color:var(--bp-ink-dark)]">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[color:var(--bp-ink-dark-muted)]">
                    {item.description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="about-values-heading" className="home-blueprint__band-tinted">
        <div className="home-blueprint__container">
          <div className="max-w-2xl space-y-2">
            <h2
              id="about-values-heading"
              className="home-blueprint__section-head text-[color:var(--bp-ink-dark)]"
            >
              Values that guide our work
            </h2>
            <p className="max-w-[60ch] text-base text-[color:var(--bp-ink-dark-muted)]">
              Every project decision is shaped by clarity, honesty, and long-term maintainability.
            </p>
          </div>

          <div className="mt-10 grid gap-px border border-[color:var(--bp-rule-dark-strong)] bg-[color:var(--bp-rule-dark)] sm:grid-cols-2 lg:grid-cols-4">
            {ABOUT_CONTENT.values.map((value, idx) => (
              <article
                key={value.title}
                className="home-blueprint__matrix-cell bp-reveal bg-[color:var(--bp-whiteprint)] p-6"
              >
                <span className="home-blueprint__num block text-xs text-[color:var(--bp-ink-dark-muted)]">
                  0{idx + 1}
                </span>
                <h3 className="home-blueprint__item-title mt-2 text-[color:var(--bp-ink-dark)]">
                  {value.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[color:var(--bp-ink-dark-muted)]">
                  {value.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section aria-labelledby="about-disciplines-heading" className="home-blueprint__band-light">
        <div className="home-blueprint__container">
          <div className="flex flex-col justify-between gap-4 border-b border-[color:var(--bp-rule-dark)] pb-6 sm:flex-row sm:items-end">
            <div className="max-w-2xl space-y-2">
              <h2
                id="about-disciplines-heading"
                className="home-blueprint__section-head text-[color:var(--bp-ink-dark)]"
              >
                {ABOUT_CONTENT.disciplines.title}
              </h2>
              <p className="max-w-[60ch] text-base text-[color:var(--bp-ink-dark-muted)]">
                {ABOUT_CONTENT.disciplines.description}
              </p>
            </div>
            <Link
              to="/careers"
              className="home-blueprint__btn home-blueprint__btn--ghost-dark self-start sm:self-auto"
            >
              <span>Explore Careers</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            {ABOUT_CONTENT.disciplines.groups.map((group) => (
              <article key={group.title} className="home-blueprint__cell bp-reveal">
                <div>
                  <h3 className="home-blueprint__item-title flex items-center gap-2 text-[color:var(--bp-ink-dark)]">
                    <Compass
                      className="bp-icon-subtle h-4 w-4 shrink-0 text-[color:var(--color-primary)]"
                      aria-hidden="true"
                    />
                    <span>{group.title}</span>
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[color:var(--bp-ink-dark-muted)]">
                    {group.description}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <div className="home-blueprint__band-tinted">
        <CtaBanner
          title={ABOUT_CONTENT.cta.title}
          description={ABOUT_CONTENT.cta.description}
          primaryAction={ABOUT_CONTENT.cta.primaryAction}
          secondaryAction={ABOUT_CONTENT.cta.secondaryAction}
        />
      </div>
    </div>
  );
}
