import * as React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Scale } from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { PageHero } from '@/features/website/components/PageHero';
import { SeoHead } from '@/features/website/components/SeoHead';
import { TERMS_META, TERMS_SECTIONS } from '@/features/website/data/engageWebsiteData';
import { useBlueprintReveal } from '@/hooks/useBlueprintReveal';

export function TermsPage() {
  const rootRef = React.useRef(null);
  useBlueprintReveal(rootRef, { staggerSelector: '.bp-reveal', staggerMs: 50 });

  return (
    <div ref={rootRef} className="home-blueprint">
      <SeoHead title="Terms of Use" description={TERMS_META.legalNoticeDescription} />

      <PageHero
        eyebrow="Terms of Use"
        title={TERMS_META.title}
        description={TERMS_META.lastReviewedLabel}
        breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'Terms of Use' }]}
      >
        <div className="inline-flex items-center gap-2 border border-amber-300/70 bg-[color:var(--bp-paper-deep)] px-3 py-1.5 text-xs font-medium text-amber-200">
          <Scale className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{TERMS_META.statusLabel}</span>
        </div>
      </PageHero>

      <section className="home-blueprint__band-light">
        <div className="home-blueprint__container max-w-4xl space-y-8">
          <Alert
            variant="warning"
            className="rounded-none bp-reveal"
            title={TERMS_META.legalNoticeTitle}
          >
            <p>{TERMS_META.legalNoticeDescription}</p>
          </Alert>

          <nav
            aria-label="Terms of use sections"
            className="bp-reveal border border-[color:var(--bp-rule-dark-strong)] bg-[color:var(--bp-whiteprint-alt)] p-6"
          >
            <p className="mb-3 text-sm font-semibold text-[color:var(--bp-ink-dark)]">
              Terms Sections
            </p>
            <ul className="grid gap-2 text-sm sm:grid-cols-2">
              {TERMS_SECTIONS.map((section) => (
                <li key={section.id}>
                  <a
                    href={`#${section.id}`}
                    className="home-blueprint__link text-[color:var(--color-primary)] hover:text-[color:var(--bp-ink-dark)] hover:underline"
                  >
                    {section.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <article aria-labelledby="terms-details-heading" className="space-y-6">
            <h2 id="terms-details-heading" className="sr-only">
              Draft Terms of Use Details
            </h2>
            {TERMS_SECTIONS.map((section) => (
              <section
                key={section.id}
                id={section.id}
                aria-labelledby={`terms-heading-${section.id}`}
                className="bp-reveal border border-[color:var(--bp-rule-dark)] bg-[color:var(--bp-whiteprint)] p-6 sm:p-8"
              >
                <h3
                  id={`terms-heading-${section.id}`}
                  className="home-blueprint__item-title border-b border-[color:var(--bp-rule-dark)] pb-3 text-[color:var(--bp-ink-dark)]"
                >
                  {section.title}
                </h3>
                <div className="mt-4 space-y-3 text-sm leading-relaxed text-[color:var(--bp-ink-dark)]">
                  {section.paragraphs.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                  {section.bullets?.length ? (
                    <ul className="list-disc space-y-1.5 pl-5 text-[color:var(--bp-ink-dark-muted)]">
                      {section.bullets.map((bullet) => (
                        <li key={bullet}>{bullet}</li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              </section>
            ))}
          </article>

          <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-[color:var(--bp-rule-dark)] pt-6">
            <Link
              to="/privacy"
              className="home-blueprint__link text-sm font-medium text-[color:var(--color-primary)] hover:text-[color:var(--bp-ink-dark)] hover:underline"
            >
              Read Draft Privacy Policy
            </Link>
            <Link to="/contact" className="home-blueprint__btn home-blueprint__btn--ghost-dark">
              <span>Contact Friendship</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </Link>
          </footer>
        </div>
      </section>
    </div>
  );
}
