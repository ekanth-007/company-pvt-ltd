import * as React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronDown, HelpCircle, Search } from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { EmptyState } from '@/components/feedback/EmptyState';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { FAQ_CATEGORIES, FAQ_META } from '@/features/website/data/engageWebsiteData';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { cn } from '@/lib/utils/cn';

export function FaqPage() {
  useDocumentTitle('Frequently Asked Questions');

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
    <div className="mx-auto max-w-5xl space-y-10 px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <header className="space-y-3">
        <Badge variant="info">Help &amp; Frequently Asked Questions</Badge>
        <h1 className="type-page-title">Frequently Asked Questions</h1>
        <p className="max-w-2xl text-sm leading-relaxed text-ink-muted sm:text-base">
          Common questions about how Friendship scopes software projects, structures engagements,
          and handles communication and support.
        </p>
      </header>

      <Alert variant="info" title={FAQ_META.noticeTitle}>
        <p>{FAQ_META.noticeDescription}</p>
      </Alert>

      <section aria-label="Search and filter FAQs" className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="faq-search">Search questions</Label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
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
        <div className="space-y-8">
          {filteredCategories.map((category) => (
            <section
              key={category.id}
              aria-labelledby={`faq-cat-${category.id}`}
              className="space-y-3"
            >
              <div>
                <h2 id={`faq-cat-${category.id}`} className="type-section-heading">
                  {category.title}
                </h2>
                <p className="mt-0.5 text-sm text-ink-muted">{category.description}</p>
              </div>

              <div className="divide-y divide-surface-border overflow-hidden rounded-lg border border-surface-border bg-surface-white shadow-soft">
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
                          className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-navy-950 transition-colors hover:bg-surface-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-blue sm:text-base"
                        >
                          <span>{item.question}</span>
                          <ChevronDown
                            className={cn(
                              'h-4 w-4 shrink-0 text-ink-muted transition-transform',
                              isOpen && 'rotate-180 text-brand-blue'
                            )}
                            aria-hidden="true"
                          />
                        </button>
                      </h3>
                      <div
                        id={panelId}
                        role="region"
                        aria-labelledby={buttonId}
                        hidden={!isOpen}
                        className="border-t border-surface-border/60 bg-surface-canvas/50 px-5 py-4 text-sm leading-relaxed text-ink-primary"
                      >
                        {item.answer}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      <Card className="bg-navy-950 text-white">
        <CardContent className="flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-semibold">Still have a question about your project?</h2>
            <p className="mt-1 text-sm text-slate-300">
              Share your goals with our team and we will follow up with the right technical lead.
            </p>
          </div>
          <Button asChild variant="teal" size="md" className="shrink-0">
            <Link to="/contact">
              <span>Start an Enquiry</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
