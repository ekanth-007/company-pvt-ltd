import * as React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { animate, createScope, createTimeline, cubicBezier, stagger, svg } from 'animejs';
import { AnimatedCounter } from '@/components/ui/AnimatedCounter';
import { SeoHead } from '@/features/website/components/SeoHead';
import { useBlueprintParallax } from '@/hooks/useBlueprintParallax';
import { prefersReducedMotion } from '@/hooks/useBlueprintReveal';
import {
  BRAND_INFO,
  HOME_CONTENT,
  INDUSTRIES_CONTENT,
  SERVICES_CATALOG,
} from '@/features/website/data/coreWebsiteData';

const FEATURED_SERVICES = SERVICES_CATALOG.slice(0, 6);
const FEATURED_INDUSTRIES = INDUSTRIES_CONTENT.industries.slice(0, 4);
const HERO_TITLE_ACCENT = 'Growing Businesses';

/**
 * Redesigned public home page (`/`) built on the Hallmark Blueprint system
 * with Anime.js hero timeline, drafted SVG keylines, and staggered section reveals.
 */
export function HomePage() {
  const rootRef = React.useRef(null);
  const heroParallaxRef = React.useRef(null);
  const positioningSectionRef = React.useRef(null);
  const processSectionRef = React.useRef(null);
  const capabilitiesSectionRef = React.useRef(null);
  const servicesSectionRef = React.useRef(null);
  const industriesSectionRef = React.useRef(null);

  useBlueprintParallax(heroParallaxRef, { speed: 0.05, maxOffset: 16 });

  React.useEffect(() => {
    if (!rootRef.current || prefersReducedMotion()) {
      return undefined;
    }

    const stagedElements = new Set();
    const clearInlineStyles = (els) => {
      els.forEach((el) => {
        el.style.opacity = '';
        el.style.transform = '';
        el.style.willChange = '';
      });
    };

    const scope = createScope({ root: rootRef }).add(() => {
      const heroEase = cubicBezier(0.16, 1, 0.3, 1);
      const tl = createTimeline({
        defaults: {
          ease: heroEase,
          duration: 620,
        },
      });

      tl.add('.bp-hero-stagger', {
        translateY: [18, 0],
        opacity: [0.15, 1],
        delay: stagger(75),
      })
        .add(
          '.bp-hero-frame',
          {
            translateY: [22, 0],
            opacity: [0.2, 1],
          },
          '-=440'
        );

      // Guard SVG path drawing in non-browser/jsdom environments lacking getTotalLength
      const samplePath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      if (typeof samplePath.getTotalLength === 'function') {
        const drawables = svg.createDrawable('.bp-svg-draw');
        if (drawables.length > 0) {
          animate(drawables, {
            draw: ['0 0', '0 1'],
            ease: heroEase,
            duration: 900,
            delay: stagger(140, { start: 180 }),
          });
        }
      }
    });

    const observers = [];
    const observeReveal = (targetRef, selector, opts = {}) => {
      const container = targetRef.current;
      if (!container || typeof IntersectionObserver !== 'function') {
        return;
      }
      const targets = Array.from(container.querySelectorAll(selector));
      const ruleTargets = opts.ruleSelector
        ? Array.from(container.querySelectorAll(opts.ruleSelector))
        : [];
      if (targets.length === 0 && ruleTargets.length === 0) {
        return;
      }

      const viewportHeight = window.innerHeight || 900;
      const isInitiallyBelow = container.getBoundingClientRect().top > viewportHeight * 0.96;

      if (isInitiallyBelow) {
        targets.forEach((el) => {
          stagedElements.add(el);
          el.style.opacity = '0';
          el.style.transform = 'translateY(16px)';
          el.style.willChange = 'transform, opacity';
        });
        ruleTargets.forEach((el) => {
          stagedElements.add(el);
          el.style.transform = 'scaleX(0)';
          el.style.willChange = 'transform';
        });
      }

      let played = false;
      const observer = new IntersectionObserver(
        (entries) => {
          if (played) return;
          if (entries.some((entry) => entry.isIntersecting)) {
            played = true;
            observer.disconnect();
            const ease = cubicBezier(0.16, 1, 0.3, 1);
            if (ruleTargets.length > 0) {
              animate(ruleTargets, {
                scaleX: [0, 1],
                ease,
                duration: 520,
                onComplete: () => {
                  ruleTargets.forEach((el) => stagedElements.delete(el));
                  clearInlineStyles(ruleTargets);
                },
              });
            }
            if (targets.length > 0) {
              animate(targets, {
                translateY: [16, 0],
                opacity: [isInitiallyBelow ? 0 : 0.35, 1],
                ease,
                duration: 560,
                delay: stagger(opts.staggerMs ?? 70),
                onComplete: () => {
                  targets.forEach((el) => stagedElements.delete(el));
                  clearInlineStyles(targets);
                },
              });
            }
          }
        },
        { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }
      );
      observer.observe(container);
      observers.push(observer);
    };

    observeReveal(positioningSectionRef, '.bp-pillar-cell', { staggerMs: 70 });
    observeReveal(capabilitiesSectionRef, '.bp-cap-row', { staggerMs: 80 });
    observeReveal(servicesSectionRef, '.bp-service-cell', { staggerMs: 55 });
    observeReveal(processSectionRef, '.bp-process-step', {
      staggerMs: 80,
      ruleSelector: '.bp-process-rule',
    });
    observeReveal(industriesSectionRef, '.bp-industry-cell, .bp-cta-sheet', { staggerMs: 65 });

    return () => {
      observers.forEach((obs) => obs.disconnect());
      if (stagedElements.size > 0) {
        clearInlineStyles(Array.from(stagedElements));
        stagedElements.clear();
      }
      scope.revert();
    };
  }, []);

  return (
    <div ref={rootRef} className="home-blueprint">
      <SeoHead title={HOME_CONTENT.seo.title} description={HOME_CONTENT.seo.description} />

      {/* 1. Editorial hero */}
      <section aria-labelledby="home-hero-heading" className="home-blueprint__hero">
        <div className="home-blueprint__container">
          <div className="home-blueprint__hero-grid">
            <div className="space-y-6">
              <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[color:var(--bp-accent-signal)] bp-hero-stagger sm:text-sm">
                <span
                  className="h-2 w-2 rounded-full bg-[color:var(--bp-accent-signal)]"
                  aria-hidden="true"
                />
                {BRAND_INFO.category}
              </p>

              <h1 id="home-hero-heading" className="home-blueprint__display bp-hero-stagger">
                {HOME_CONTENT.hero.title.endsWith(HERO_TITLE_ACCENT) ? (
                  <>
                    {HOME_CONTENT.hero.title.slice(0, -HERO_TITLE_ACCENT.length)}
                    <span className="home-blueprint__display-accent">{HERO_TITLE_ACCENT}</span>
                  </>
                ) : (
                  HOME_CONTENT.hero.title
                )}
              </h1>

              <p className="home-blueprint__lead bp-hero-stagger">
                {HOME_CONTENT.hero.description}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1 bp-hero-stagger">
                <Link
                  to={HOME_CONTENT.hero.primaryCta.to}
                  className="home-blueprint__btn home-blueprint__btn--primary"
                >
                  <span>{HOME_CONTENT.hero.primaryCta.label}</span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </Link>
                <Link
                  to={HOME_CONTENT.hero.secondaryCta.to}
                  className="home-blueprint__btn home-blueprint__btn--ghost-light"
                >
                  <span>{HOME_CONTENT.hero.secondaryCta.label}</span>
                </Link>
              </div>
            </div>

            {/* Practice overview with verified service-area information */}
            <div ref={heroParallaxRef}>
              <aside
                aria-label="Friendship practice overview"
                className="home-blueprint__frame bp-hero-frame"
              >
              <div className="mb-4 flex items-center justify-between border-b border-[color:var(--bp-rule-light)] pb-3">
                <span className="text-sm font-medium text-[color:var(--bp-ink-light)]">
                  {BRAND_INFO.name}
                </span>
                <span className="home-blueprint__num text-xs text-[color:var(--bp-ink-light-muted)]">
                  {BRAND_INFO.region}
                </span>
              </div>

              <svg
                viewBox="0 0 360 52"
                fill="none"
                className="mb-4 h-12 w-full"
                aria-hidden="true"
              >
                <path
                  className="bp-svg-draw"
                  d="M 10 26 H 350"
                  stroke="currentColor"
                  strokeOpacity="0.4"
                  strokeWidth="1"
                />
                <path
                  className="bp-svg-draw"
                  d="M 10 14 V 38 M 123 18 V 34 M 236 18 V 34 M 350 14 V 38"
                  stroke="currentColor"
                  strokeOpacity="0.85"
                  strokeWidth="1.25"
                />
                <circle
                  className="bp-svg-draw"
                  cx="10"
                  cy="26"
                  r="4"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
                <circle
                  className="bp-svg-draw"
                  cx="180"
                  cy="26"
                  r="4"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
                <circle
                  className="bp-svg-draw"
                  cx="350"
                  cy="26"
                  r="4"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
              </svg>

              <dl className="divide-y divide-[color:var(--bp-rule-light)]">
                {HOME_CONTENT.hero.highlights.map((item, idx) => (
                  <div
                    key={item.label}
                    className="-mx-2 grid grid-cols-[2.5rem_minmax(0,1fr)] gap-3 px-2 py-3 transition-colors duration-200 hover:bg-white/[0.04] first:pt-0 last:pb-0"
                  >
                    <dt className="home-blueprint__num text-xs text-[color:var(--bp-ink-light-muted)]">
                      0{idx + 1}
                    </dt>
                    <dd className="min-w-0">
                      <p className="text-xs font-medium text-[color:var(--bp-ink-light-muted)]">
                        {item.label}
                      </p>
                      <p className="mt-0.5 text-sm font-medium text-[color:var(--bp-ink-light)]">
                        {item.value}
                      </p>
                    </dd>
                  </div>
                ))}
              </dl>
              </aside>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Positioning Split & Four-Pillar Keylined Matrix */}
      <section
        ref={positioningSectionRef}
        aria-labelledby="home-positioning-heading"
        className="home-blueprint__band-light"
      >
        <div className="home-blueprint__container">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
            <div className="space-y-4 lg:col-span-5">
              <h2
                id="home-positioning-heading"
                className="home-blueprint__section-head text-[color:var(--bp-ink-dark)]"
              >
                {HOME_CONTENT.positioning.title}
              </h2>
              <p className="max-w-[60ch] text-base leading-relaxed text-[color:var(--bp-ink-dark-muted)]">
                {HOME_CONTENT.positioning.description}
              </p>
            </div>

            <div className="grid gap-px border border-[color:var(--bp-rule-dark-strong)] bg-[color:var(--bp-rule-dark)] sm:grid-cols-2 lg:col-span-7">
              {HOME_CONTENT.positioning.pillars.map((pillar, idx) => (
                <article
                  key={pillar.title}
                  className="home-blueprint__matrix-cell bp-pillar-cell bg-[color:var(--bp-whiteprint)] p-6 sm:p-7"
                >
                  <span className="home-blueprint__num block text-xs text-[color:var(--bp-ink-dark-muted)]">
                    0{idx + 1}
                  </span>
                  <h3 className="home-blueprint__item-title mt-2 text-[color:var(--bp-ink-dark)]">
                    {pillar.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[color:var(--bp-ink-dark-muted)]">
                    {pillar.description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3. Selected Capabilities Index Rows */}
      <section
        ref={capabilitiesSectionRef}
        aria-labelledby="home-capabilities-heading"
        className="home-blueprint__band-tinted"
      >
        <div className="home-blueprint__container">
          <div className="flex flex-col justify-between gap-6 border-b-2 border-[color:var(--bp-rule-dark-strong)] pb-6 sm:flex-row sm:items-end">
            <div className="max-w-2xl space-y-2">
              <h2
                id="home-capabilities-heading"
                className="home-blueprint__section-head text-[color:var(--bp-ink-dark)]"
              >
                {HOME_CONTENT.selectedCapabilities.title}
              </h2>
              <p className="max-w-[62ch] text-base text-[color:var(--bp-ink-dark-muted)]">
                {HOME_CONTENT.selectedCapabilities.description}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                to="/portfolio"
                className="home-blueprint__btn home-blueprint__btn--ghost-dark text-sm"
              >
                Sample Portfolio
              </Link>
              <Link
                to="/technologies"
                className="home-blueprint__btn home-blueprint__btn--ghost-dark text-sm"
              >
                Technology Stack
              </Link>
            </div>
          </div>

          <div className="divide-y divide-[color:var(--bp-rule-dark)]">
            {HOME_CONTENT.selectedCapabilities.items.map((item, idx) => (
              <div
                key={item.title}
                className="home-blueprint__cap-row bp-cap-row grid gap-4 py-6 sm:grid-cols-12 sm:items-center"
              >
                <div className="sm:col-span-5">
                  <span className="text-xs font-medium text-[color:var(--bp-ink-dark-muted)]">
                    <span className="home-blueprint__num mr-2">0{idx + 1}</span>
                    {item.category}
                  </span>
                  <h3 className="home-blueprint__item-title mt-1 text-[color:var(--bp-ink-dark)]">
                    {item.title}
                  </h3>
                </div>
                <p className="text-sm leading-relaxed text-[color:var(--bp-ink-dark-muted)] sm:col-span-5">
                  {item.description}
                </p>
                <div className="sm:col-span-2 sm:text-right">
                  <Link
                    to={item.to}
                    className="home-blueprint__link inline-flex items-center gap-1.5 text-sm font-medium text-[color:var(--color-primary)] hover:text-[color:var(--bp-ink-dark)]"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Related capability</span>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Engineering & Consulting Services Keylined Sheet Grid */}
      <section
        ref={servicesSectionRef}
        aria-labelledby="home-services-heading"
        className="home-blueprint__band-light"
      >
        <div className="home-blueprint__container">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-2xl space-y-2">
              <h2
                id="home-services-heading"
                className="home-blueprint__section-head text-[color:var(--bp-ink-dark)]"
              >
                End-to-end engineering and consulting services
              </h2>
              <p className="max-w-[60ch] text-base text-[color:var(--bp-ink-dark-muted)]">
                From custom software and web platforms to cloud architecture and ongoing support.
              </p>
            </div>
            <Link
              to="/services"
              className="home-blueprint__btn home-blueprint__btn--ghost-dark self-start sm:self-auto"
            >
              <span>
                View all <AnimatedCounter value={SERVICES_CATALOG.length} /> services
              </span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURED_SERVICES.map((service) => (
              <article key={service.slug} className="home-blueprint__cell bp-service-cell">
                <div>
                  <p className="text-xs font-medium text-[color:var(--bp-ink-dark-muted)]">
                    {service.category}
                  </p>
                  <h3 className="home-blueprint__item-title mt-2 text-[color:var(--bp-ink-dark)]">
                    {service.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[color:var(--bp-ink-dark-muted)]">
                    {service.shortSummary}
                  </p>
                </div>
                <div className="mt-5 border-t border-[color:var(--bp-rule-dark)] pt-3">
                  <Link
                    to={`/services/${service.slug}`}
                    className="home-blueprint__link inline-flex items-center gap-1.5 text-sm font-medium text-[color:var(--color-primary)] hover:text-[color:var(--bp-ink-dark)]"
                  >
                    <span>Explore {service.title}</span>
                    <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Delivery Process Elevation (Prussian-blue Drafting Band) */}
      <section
        ref={processSectionRef}
        aria-labelledby="home-process-heading"
        className="home-blueprint__band-sheet"
      >
        <div className="home-blueprint__container">
          <div className="max-w-2xl space-y-2">
            <h2
              id="home-process-heading"
              className="home-blueprint__section-head text-[color:var(--bp-ink-light)]"
            >
              {HOME_CONTENT.process.title}
            </h2>
            <p className="max-w-[60ch] text-base text-[color:var(--bp-ink-light-muted)]">
              {HOME_CONTENT.process.description}
            </p>
          </div>

          <div className="home-blueprint__dim-rule bp-process-rule mt-8" aria-hidden="true" />

          <ol className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {HOME_CONTENT.process.steps.map((item) => (
              <li
                key={item.step}
                className="home-blueprint__step-card bp-process-step border border-[color:var(--bp-rule-light)] bg-[color:var(--bp-paper-deep)] p-6"
              >
                <span className="home-blueprint__num inline-flex h-8 w-8 items-center justify-center border border-[color:var(--bp-rule-light-strong)] text-xs text-[color:var(--bp-ink-light)] transition-colors duration-200">
                  {item.step}
                </span>
                <h3 className="home-blueprint__item-title mt-4 text-[color:var(--bp-ink-light)]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[color:var(--bp-ink-light-muted)]">
                  {item.description}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 6. Industries Register & Enquiry Close */}
      <section
        ref={industriesSectionRef}
        aria-labelledby="home-industries-heading"
        className="home-blueprint__band-light"
      >
        <div className="home-blueprint__container">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-2xl space-y-2">
              <h2
                id="home-industries-heading"
                className="home-blueprint__section-head text-[color:var(--bp-ink-dark)]"
              >
                Built for startups, SMEs, and growing operations
              </h2>
              <p className="max-w-[60ch] text-base text-[color:var(--bp-ink-dark-muted)]">
                Practical platforms adapted to your industry rules, user roles, and operational
                pace.
              </p>
            </div>
            <Link
              to="/industries"
              className="home-blueprint__btn home-blueprint__btn--ghost-dark self-start sm:self-auto"
            >
              <span>Explore industries</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-10 grid gap-px border border-[color:var(--bp-rule-dark-strong)] bg-[color:var(--bp-rule-dark)] sm:grid-cols-2 lg:grid-cols-4">
            {FEATURED_INDUSTRIES.map((industry) => (
              <article
                key={industry.slug}
                className="home-blueprint__matrix-cell bp-industry-cell bg-[color:var(--bp-whiteprint)] p-6"
              >
                <h3 className="home-blueprint__item-title text-[color:var(--bp-ink-dark)]">
                  {industry.name}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[color:var(--bp-ink-dark-muted)]">
                  {industry.summary}
                </p>
              </article>
            ))}
          </div>

          <div className="home-blueprint__frame bp-cta-sheet mt-14 border-2 border-[color:var(--bp-rule-dark-strong)] bg-[color:var(--bp-paper)] p-8 text-[color:var(--bp-ink-light)] sm:p-10">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
              <div className="max-w-2xl space-y-2">
                <h2 className="home-blueprint__section-head text-[color:var(--bp-ink-light)]">
                  {HOME_CONTENT.cta.title}
                </h2>
                <p className="text-base leading-relaxed text-[color:var(--bp-ink-light-muted)]">
                  {HOME_CONTENT.cta.description}
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link
                  to={HOME_CONTENT.cta.primaryAction.to}
                  className="home-blueprint__btn home-blueprint__btn--primary"
                >
                  <span>{HOME_CONTENT.cta.primaryAction.label}</span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </Link>
                <Link
                  to={HOME_CONTENT.cta.secondaryAction.to}
                  className="home-blueprint__btn home-blueprint__btn--ghost-light"
                >
                  <span>{HOME_CONTENT.cta.secondaryAction.label}</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
