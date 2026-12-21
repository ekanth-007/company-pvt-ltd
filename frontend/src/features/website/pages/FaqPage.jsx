import * as React from 'react';
import { ChevronDown, HelpCircle, Search } from 'lucide-react';
import { EmptyState } from '@/components/feedback/EmptyState';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { CtaBanner } from '@/features/website/components/CtaBanner';
import { PageHero } from '@/features/website/components/PageHero';
import { SeoHead } from '@/features/website/components/SeoHead';
import { FAQ_CATEGORIES } from '@/features/website/data/engageWebsiteData';
import { useBlueprintReveal } from '@/hooks/useBlueprintReveal';
import { cn } from '@/lib/utils/cn';

export function FaqPage() {
  const rootRef = React.useRef(null);
  useBlueprintReveal(rootRef, { staggerSelector: '.bp-reveal', staggerMs: 50 });

  const [searchQuery, setSearchQuery] = React.useState('');
  const [selectedCategory, setSelectedCategory] = React.useState('All');
  const [openIds, setOpenIds] = React.useState(() => new Set(['faq-discovery-process']));

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const categoryNames = React.useMemo(
    () => ['All', ...FAQ_CATEGORIES.map((category) => category.title)],
    []
  );

  const filteredCategories = React.useMemo(() => {
    return FAQ_CATEGORIES.filter(
      (category) => selectedCategory === 'All' || category.title === selectedCategory
    )
      .map((category) => {
        const items = category.items.filter((item) => {
          if (!normalizedQuery) return true;
          return (
            item.question.toLowerCase().includes(normalizedQuery) ||
            item.answer.toLowerCase().includes(normalizedQuery) ||
            category.title.toLowerCase().includes(normalizedQuery)
          );
        });
        return { ...category, items };
      })
      .filter((category) => category.items.length > 0);
  }, [normalizedQuery, selectedCategory]);

  const toggleItem = (id) => {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
  };

  return (
    <div ref={rootRef} className="home-blueprint">
      <SeoHead
        title="Frequently Asked Questions"
        description="Common questions about how Friendship scopes software projects, structures engagements, and handles communication and support."
      />

      <PageHero
        eyebrow="Help & Frequently Asked Questions"
        title="Frequently Asked Questions"
        description="Common questions about how Friendship scopes software projects, structures engagements, and handles communication and support."
        breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'FAQ' }]}
      >
        <div className="inline-flex items-center gap-2 border border-[color:var(--bp-rule-light)] bg-[color:var(--bp-paper-deep)] px-3 py-1.5 text-xs font-medium text-[color:var(--bp-ink-light-muted)]">
          <HelpCircle
            className="h-3.5 w-3.5 text-[color:var(--bp-accent-signal)]"
            aria-hidden="true"
          />
          <span>Help &amp; Frequently Asked Questions</span>
        </div>
      </PageHero>

      <section className="home-blueprint__band-light">
        <div className="home-blueprint__container max-w-5xl space-y-10">
          <section
            aria-label="Search and filter FAQs"
            className="bp-reveal space-y-4 border border-[color:var(--bp-rule-dark-strong)] bg-[color:var(--bp-whiteprint-alt)] p-5"
          >
            <div className="space-y-1.5">
              <Label htmlFor="faq-search">Search questions</Label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[color:var(--bp-ink-dark-muted)]"
                  aria-hidden="true"
                />
                <Input
                  id="faq-search"
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Search by topic, discovery, pricing, NDA, support..."
                  className="pl-9"
                />
              </div>
            </div>

            <div role="group" aria-label="Filter FAQs by category" className="flex flex-wrap gap-2">
              {categoryNames.map((name) => {
                const isSelected = selectedCategory === name;
                return (
                  <Button
                    key={name}
                    type="button"
                    size="sm"
                    className="min-h-[44px] px-3.5"
                    variant={isSelected ? 'primary' : 'outline'}
                    aria-pressed={isSelected}
                    onClick={() => setSelectedCategory(name)}
                  >
                    {name}
                  </Button>
                );
              })}
            </div>
          </section>

          {filteredCategories.length === 0 ? (
            <EmptyState
              className="border-[color:var(--bp-rule-dark-strong)] bg-[color:var(--bp-whiteprint)]"
              icon={HelpCircle}
              title="No matching questions found"
              description="Try a different search keyword or reset the category filter to browse all questions."
              action={
                <Button type="button" variant="outline" size="sm" onClick={resetFilters}>
                  Clear filters
                </Button>
              }
            />
          ) : (
            <div className="space-y-10">
              {filteredCategories.map((category, catIdx) => (
                <section
                  key={category.id}
                  aria-labelledby={`faq-cat-${category.id}`}
                  className="space-y-4"
                >
                  <div>
                    <div className="flex items-baseline gap-3">
                      <span className="home-blueprint__num text-xs text-[color:var(--bp-ink-dark-muted)]">
                        0{catIdx + 1}
                      </span>
                      <h2
                        id={`faq-cat-${category.id}`}
                        className="home-blueprint__section-head text-[color:var(--bp-ink-dark)]"
                      >
                        {category.title}
                      </h2>
                    </div>
                    <p className="mt-1 text-sm text-[color:var(--bp-ink-dark-muted)]">
                      {category.description}
                    </p>
                  </div>

                  <div className="bp-reveal divide-y divide-[color:var(--bp-rule-dark)] border border-[color:var(--bp-rule-dark-strong)] bg-[color:var(--bp-whiteprint)]">
                    {category.items.map((item) => {
                      const isOpen = openIds.has(item.id);
                      const buttonId = `faq-btn-${item.id}`;
                      const panelId = `faq-panel-${item.id}`;

                      return (
                        <div key={item.id}>
                          <h3>
                            <button
                              id={buttonId}
                              type="button"
                              aria-expanded={isOpen}
                              aria-controls={panelId}
                              onClick={() => toggleItem(item.id)}
                              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-[color:var(--bp-ink-dark)] transition-colors hover:bg-[color:var(--bp-whiteprint-alt)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[color:var(--focus-ring-color)] sm:text-base"
                            >
                              <span>{item.question}</span>
                              <ChevronDown
                                className={cn(
                                  'h-4 w-4 shrink-0 text-[color:var(--bp-ink-dark-muted)] transition-transform duration-200 ease-out',
                                  isOpen && 'rotate-180 text-[color:var(--color-primary)]'
                                )}
                                aria-hidden="true"
                              />
                            </button>
                          </h3>
                          <div
                            id={panelId}
                            role="region"
                            aria-labelledby={buttonId}
                            aria-hidden={!isOpen}
                            data-open={isOpen ? 'true' : 'false'}
                            className="bp-accordion-panel"
                          >
                            <div className="bp-accordion-inner">
                              <div className="border-t border-[color:var(--bp-rule-dark)] bg-[color:var(--bp-whiteprint-alt)] px-5 py-4 text-sm leading-relaxed text-[color:var(--bp-ink-dark)]">
                                {item.answer}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>
      </section>

      <div className="home-blueprint__band-tinted">
        <CtaBanner
          title="Still have a question about your project?"
          description="Share your goals with our team and we will follow up with the right technical lead."
          primaryAction={{ label: 'Start an Enquiry', to: '/contact' }}
        />
      </div>
    </div>
  );
}
