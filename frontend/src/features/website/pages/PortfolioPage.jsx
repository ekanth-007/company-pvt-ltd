import * as React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, FileText } from 'lucide-react';
import { EmptyState } from '@/components/feedback/EmptyState';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { PageHero } from '@/features/website/components/PageHero';
import { useBlueprintReveal } from '@/hooks/useBlueprintReveal';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import {
  PORTFOLIO_ITEMS,
  SAMPLE_TEMPLATE_LABEL,
  WORK_CATEGORIES,
} from '@/features/website/data/workWebsiteData';

/**
 * Public Portfolio showcase (`/portfolio`) using reusable illustrative templates.
 */
export function PortfolioPage() {
  useDocumentTitle('Portfolio');
  const [selectedCategory, setSelectedCategory] = React.useState('All');
  const rootRef = React.useRef(null);

  const filteredItems = React.useMemo(() => {
    if (selectedCategory === 'All') return PORTFOLIO_ITEMS;
    return PORTFOLIO_ITEMS.filter((item) => item.category === selectedCategory);
  }, [selectedCategory]);

  useBlueprintReveal(rootRef, {
    staggerSelector: '.bp-reveal',
    staggerMs: 55,
    triggerKey: selectedCategory,
  });

  return (
    <div ref={rootRef} className="home-blueprint space-y-12 pb-16 sm:space-y-14 sm:pb-20">
      <PageHero
        eyebrow={SAMPLE_TEMPLATE_LABEL}
        title="Solution Portfolio & Architecture Blueprints"
        description="Explore reusable reference architectures across web platforms, enterprise operations, cloud modernization, and assisted automation. All entries are illustrative templates until client-approved for public attribution."
        breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'Portfolio' }]}
        primaryAction={{ label: 'Explore Case Study Templates', to: '/case-studies' }}
        secondaryAction={{ label: 'Discuss Your Project', to: '/contact' }}
      />

      <section
        aria-labelledby="portfolio-filter-heading"
        className="home-blueprint__container space-y-8"
      >
        <div className="flex flex-col gap-4 border-b-2 border-[color:var(--bp-rule-dark-strong)] pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2
              id="portfolio-filter-heading"
              className="home-blueprint__section-head text-[color:var(--bp-ink-dark)]"
            >
              Filter by Capability Area
            </h2>
            <p className="home-blueprint__num mt-1.5 text-sm text-[color:var(--bp-ink-dark-muted)]">
              Showing {filteredItems.length} of {PORTFOLIO_ITEMS.length} illustrative templates
            </p>
          </div>

          <div role="group" aria-label="Portfolio category filter" className="flex flex-wrap gap-2">
            {WORK_CATEGORIES.map((category) => {
              const isSelected = selectedCategory === category;
              return (
                <Button
                  key={category}
                  type="button"
                  size="sm"
                  className="min-h-[44px] px-3.5"
                  variant={isSelected ? 'primary' : 'outline'}
                  aria-pressed={isSelected}
                  onClick={() => setSelectedCategory(category)}
                >
                  {category}
                </Button>
              );
            })}
          </div>
        </div>

        {filteredItems.length === 0 ? (
          <EmptyState
            title="No portfolio templates in this category"
            description="Select another capability area or reset to view all illustrative templates."
            className="border-[color:var(--bp-rule-dark-strong)] bg-[color:var(--bp-whiteprint)]"
            action={
              <Button type="button" variant="outline" onClick={() => setSelectedCategory('All')}>
                Show all categories
              </Button>
            }
          />
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {filteredItems.map((item, idx) => (
              <article
                key={item.id}
                className="home-blueprint__cell bp-reveal flex flex-col justify-between"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[color:var(--bp-rule-dark)] pb-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="home-blueprint__num text-xs text-[color:var(--bp-ink-dark-muted)]">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <Badge variant="warning" icon={FileText}>
                        {item.templateLabel}
                      </Badge>
                    </div>
                    <Badge variant="info">{item.category}</Badge>
                  </div>

                  <Link
                    to={`/case-studies/${item.caseStudySlug}`}
                    aria-label={`Inspect ${item.title} case study template`}
                    className="bp-media-zoom mt-4 block aspect-[16/6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2"
                  >
                    <div className="bp-media-zoom__inner flex h-full w-full items-center justify-between px-5 py-3 text-[color:var(--bp-ink-light)]">
                      <svg
                        viewBox="0 0 280 76"
                        fill="none"
                        className="h-full w-full"
                        aria-hidden="true"
                      >
                        <rect
                          x="8"
                          y="12"
                          width="64"
                          height="52"
                          stroke="currentColor"
                          strokeOpacity="0.55"
                          strokeWidth="1.25"
                        />
                        <rect
                          x="108"
                          y="12"
                          width="64"
                          height="52"
                          stroke="var(--bp-accent-signal)"
                          strokeOpacity="0.9"
                          strokeWidth="1.5"
                        />
                        <rect
                          x="208"
                          y="12"
                          width="64"
                          height="52"
                          stroke="currentColor"
                          strokeOpacity="0.55"
                          strokeWidth="1.25"
                        />
                        <path
                          d="M 72 38 H 108 M 172 38 H 208"
                          stroke="currentColor"
                          strokeOpacity="0.7"
                          strokeWidth="1.25"
                          strokeDasharray="3 3"
                        />
                        <circle cx="40" cy="38" r="6" stroke="currentColor" strokeWidth="1.25" />
                        <circle
                          cx="140"
                          cy="38"
                          r="7"
                          stroke="var(--bp-accent-signal)"
                          strokeWidth="1.5"
                        />
                        <circle cx="240" cy="38" r="6" stroke="currentColor" strokeWidth="1.25" />
                      </svg>
                    </div>
                    <div className="bp-media-zoom__overlay" aria-hidden="true">
                      <span className="home-blueprint__num text-xs tracking-wide">
                        BLUEPRINT // {item.category.toUpperCase()}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[color:var(--bp-accent-signal)]">
                        <span>Inspect Template</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </Link>

                  <h3 className="home-blueprint__item-title mt-4 text-[color:var(--bp-ink-dark)]">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-sm text-[color:var(--bp-ink-dark-muted)]">
                    {item.sectorContext}
                  </p>

                  <p className="mt-3 text-sm leading-relaxed text-[color:var(--bp-ink-dark)]">
                    {item.summary}
                  </p>

                  <ul className="mt-4 space-y-2 text-sm text-[color:var(--bp-ink-dark-muted)]">
                    {item.highlights.map((highlight) => (
                      <li key={highlight} className="flex items-start gap-2">
                        <CheckCircle2
                          className="mt-0.5 h-4 w-4 shrink-0 text-[color:var(--color-primary)]"
                          aria-hidden="true"
                        />
                        <span>{highlight}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {item.capabilities.map((cap) => (
                      <Badge key={cap} variant="neutral">
                        {cap}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[color:var(--bp-rule-dark)] pt-4">
                  <Button asChild variant="outline" size="sm">
                    <Link to={`/case-studies/${item.caseStudySlug}`}>
                      <span>View Case Study Template</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </Button>
                  <Button asChild variant="ghost" size="sm">
                    <Link to="/contact">Enquire About Scope</Link>
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
