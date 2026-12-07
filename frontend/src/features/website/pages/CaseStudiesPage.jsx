import * as React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Search } from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { EmptyState } from '@/components/feedback/EmptyState';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { PageHero } from '@/features/website/components/PageHero';
import { useBlueprintReveal } from '@/hooks/useBlueprintReveal';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import {
  CASE_STUDY_TEMPLATES,
  SAMPLE_TEMPLATE_LABEL,
  WORK_CATEGORIES,
} from '@/features/website/data/workWebsiteData';

/**
 * Reusable Case Studies listing (`/case-studies`) with category filter, search, and empty state.
 */
export function CaseStudiesPage() {
  useDocumentTitle('Case Studies');
  const [selectedCategory, setSelectedCategory] = React.useState('All');
  const [searchQuery, setSearchQuery] = React.useState('');
  const rootRef = React.useRef(null);

  const filteredCaseStudies = React.useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return CASE_STUDY_TEMPLATES.filter((item) => {
      const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
      if (!matchesCategory) return false;
      if (!query) return true;
      const searchable = [item.title, item.summary, item.category, ...item.technologies]
        .join(' ')
        .toLowerCase();
      return searchable.includes(query);
    });
  }, [selectedCategory, searchQuery]);

  useBlueprintReveal(rootRef, {
    staggerSelector: '.bp-reveal',
    staggerMs: 55,
    triggerKey: selectedCategory,
  });

  const handleClearFilters = () => {
    setSelectedCategory('All');
    setSearchQuery('');
  };

  return (
    <div ref={rootRef} className="home-blueprint space-y-12 pb-16 sm:space-y-14 sm:pb-20">
      <PageHero
        eyebrow={SAMPLE_TEMPLATE_LABEL}
        title="Case Study Templates"
        description="Structured walkthroughs showing how Friendship approaches problem framing, system architecture, deliverables, and outcome measurement. All entries remain clearly marked as illustrative templates until approved for specific client attribution."
        breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'Case Studies' }]}
      />

      <section aria-label="Illustrative sample templates notice" className="home-blueprint__container">
        <Alert
          variant="info"
          title="Illustrative sample templates"
          className="rounded-none border-[color:var(--bp-rule-dark)] bg-[color:var(--bp-whiteprint-alt)] text-[color:var(--bp-ink-dark)]"
        >
          Each case study below is a <strong>{SAMPLE_TEMPLATE_LABEL}</strong>. Target outcomes
          describe measurement criteria rather than fabricated production statistics.
        </Alert>
      </section>

      <section
        aria-labelledby="case-studies-filter-heading"
        className="home-blueprint__container space-y-8"
      >
        <div className="border border-[color:var(--bp-rule-dark-strong)] bg-[color:var(--bp-whiteprint-alt)] p-4 sm:p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-2.5">
              <h2
                id="case-studies-filter-heading"
                className="text-sm font-semibold text-[color:var(--bp-ink-dark)]"
              >
                Filter by Practice Area
              </h2>
              <div
                role="group"
                aria-label="Case study category filter"
                className="flex flex-wrap gap-2"
              >
                {WORK_CATEGORIES.map((category) => {
                  const isSelected = selectedCategory === category;
                  return (
                    <Button
                      key={category}
                      type="button"
                      size="sm"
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

            <div className="w-full space-y-1.5 lg:max-w-xs">
              <Label htmlFor="case-study-search">Search case studies</Label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[color:var(--bp-ink-dark-muted)]"
                  aria-hidden="true"
                />
                <Input
                  id="case-study-search"
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Search by topic or technology..."
                  className="pl-9"
                />
              </div>
            </div>
          </div>
        </div>

        {filteredCaseStudies.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="No matching case study templates"
            description="Try clearing your search term or switching back to all practice areas."
            className="rounded-none border-[color:var(--bp-rule-dark-strong)] bg-[color:var(--bp-whiteprint)]"
            action={
              <Button type="button" variant="outline" onClick={handleClearFilters}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {filteredCaseStudies.map((study, idx) => (
              <article
                key={study.slug}
                className="home-blueprint__cell bp-reveal flex flex-col justify-between"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[color:var(--bp-rule-dark)] pb-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="home-blueprint__num text-xs text-[color:var(--bp-ink-dark-muted)]">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <Badge variant="warning">{study.templateLabel}</Badge>
                    </div>
                    <Badge variant="info">{study.category}</Badge>
                  </div>

                  <h3 className="home-blueprint__item-title mt-4 text-[color:var(--bp-ink-dark)]">
                    {study.title}
                  </h3>
                  <p className="mt-1 text-xs text-[color:var(--bp-ink-dark-muted)]">
                    {study.timelineTemplate}
                  </p>

                  <p className="mt-3 text-sm leading-relaxed text-[color:var(--bp-ink-dark)]">
                    {study.summary}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {study.technologies.map((tech) => (
                      <Badge key={tech} variant="neutral">
                        {tech}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[color:var(--bp-rule-dark)] pt-4">
                  <Button asChild variant="primary" size="sm">
                    <Link to={`/case-studies/${study.slug}`}>
                      <span>Read Template</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </Button>
                  <Button asChild variant="ghost" size="sm">
                    <Link to="/contact">Request Scoping Call</Link>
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
