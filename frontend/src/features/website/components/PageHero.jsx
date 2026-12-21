import * as React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Breadcrumbs } from '@/components/navigation/Breadcrumbs';
import { useBlueprintReveal } from '@/hooks/useBlueprintReveal';
import { cn } from '@/lib/utils/cn';

/**
 * Shared editorial hero banner for public website pages.
 * Keeps each route's content and actions intact with shared editorial styling.
 */
export function PageHero({
  eyebrow,
  title,
  description,
  breadcrumbs,
  primaryAction,
  secondaryAction,
  highlights,
  children,
  className,
}) {
  const heroRef = React.useRef(null);
  useBlueprintReveal(heroRef, { hero: true, staggerSelector: '.bp-hero-stagger', staggerMs: 65 });

  return (
    <section
      ref={heroRef}
      aria-labelledby="page-hero-title"
      className={cn(
        'home-blueprint home-blueprint__hero home-blueprint__hero--compact',
        className
      )}
    >
      <div className="home-blueprint__container">
        {breadcrumbs?.length ? (
          <div className="mb-4 text-[color:var(--bp-ink-light-muted)] [&_a]:text-[color:var(--bp-ink-light)] [&_span]:text-[color:var(--bp-ink-light-muted)]">
            <Breadcrumbs items={breadcrumbs} />
          </div>
        ) : null}

        {eyebrow ? (
          <p className="mb-5 text-xs font-semibold uppercase tracking-[0.18em] text-[color:var(--bp-accent-signal)] bp-hero-stagger sm:text-sm">
            {eyebrow}
          </p>
        ) : null}

        <div className="max-w-4xl space-y-4">
          <h1 id="page-hero-title" className="home-blueprint__display bp-hero-stagger">
            {title}
          </h1>

          {description ? (
            <p className="home-blueprint__lead bp-hero-stagger">{description}</p>
          ) : null}

          {primaryAction || secondaryAction ? (
            <div className="flex flex-wrap items-center gap-3 pt-2 bp-hero-stagger">
              {primaryAction ? (
                <Link
                  to={primaryAction.to}
                  className="home-blueprint__btn home-blueprint__btn--primary"
                >
                  <span>{primaryAction.label}</span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </Link>
              ) : null}

              {secondaryAction ? (
                <Link
                  to={secondaryAction.to}
                  className="home-blueprint__btn home-blueprint__btn--ghost-light"
                >
                  <span>{secondaryAction.label}</span>
                </Link>
              ) : null}
            </div>
          ) : null}
        </div>

        {highlights?.length ? (
          <dl
            aria-label={eyebrow || 'Page overview'}
            className="mt-8 grid gap-px border border-[color:var(--bp-rule-light)] bg-[color:var(--bp-rule-light)] sm:grid-cols-3 bp-hero-stagger"
          >
            {highlights.map((item, idx) => (
              <div
                key={item.label}
                className="bg-[color:var(--bp-paper-deep)] px-5 py-4 space-y-1"
              >
                <dt className="text-xs font-medium text-[color:var(--bp-ink-light-muted)]">
                  <span className="home-blueprint__num mr-2">0{idx + 1}</span>
                  {item.label}
                </dt>
                <dd className="text-sm font-medium text-[color:var(--bp-ink-light)]">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        ) : null}

        {children ? <div className="mt-6 bp-hero-stagger">{children}</div> : null}
      </div>
    </section>
  );
}
