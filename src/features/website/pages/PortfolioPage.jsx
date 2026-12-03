import * as React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, FileText, Layers } from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { EmptyState } from '@/components/feedback/EmptyState';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card';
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

  const filteredItems = React.useMemo(() => {
    if (selectedCategory === 'All') return PORTFOLIO_ITEMS;
    return PORTFOLIO_ITEMS.filter((item) => item.category === selectedCategory);
  }, [selectedCategory]);

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <header className="rounded-xl bg-gradient-to-br from-navy-950 via-navy-800 to-brand-blue p-6 text-white shadow-elevated sm:p-10">
        <Badge
          variant="accent"
          icon={Layers}
          className="mb-4 border-white/25 bg-white/15 text-white"
        >
          {SAMPLE_TEMPLATE_LABEL}
        </Badge>
        <h1 className="max-w-3xl text-3xl font-bold tracking-tight sm:text-4xl">
          Solution Portfolio &amp; Architecture Blueprints
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-200 sm:text-base">
          Explore reusable reference architectures across web platforms, enterprise operations,
          cloud modernization, and assisted automation. All entries are illustrative templates until
          client-approved for public attribution.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild variant="teal" size="md">
            <Link to="/case-studies">
              <span>Explore Case Study Templates</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            size="md"
            className="border-white/30 bg-white/10 text-white hover:bg-white/20"
          >
            <Link to="/contact">Discuss Your Project</Link>
          </Button>
        </div>
      </header>

      <Alert variant="info" title="Content transparency notice">
        Every portfolio card below is a <strong>{SAMPLE_TEMPLATE_LABEL}</strong> demonstrating
        Friendship&apos;s delivery patterns. We do not publish fabricated client logos, quotes, or
        unverified ROI claims.
      </Alert>

      <section aria-labelledby="portfolio-filter-heading" className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 id="portfolio-filter-heading" className="type-section-heading">
              Filter by Capability Area
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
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
            action={
              <Button type="button" variant="outline" onClick={() => setSelectedCategory('All')}>
                Show all categories
              </Button>
            }
          />
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {filteredItems.map((item) => (
              <Card key={item.id} className="flex flex-col justify-between">
                <div>
                  <CardHeader>
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <Badge variant="warning" icon={FileText}>
                        {item.templateLabel}
                      </Badge>
                      <Badge variant="info">{item.category}</Badge>
                    </div>
                    <CardTitle>{item.title}</CardTitle>
                    <CardDescription>{item.sectorContext}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-sm leading-relaxed text-ink-primary">{item.summary}</p>
                    <ul className="space-y-2 text-sm text-ink-muted">
                      {item.highlights.map((highlight) => (
                        <li key={highlight} className="flex items-start gap-2">
                          <CheckCircle2
                            className="mt-0.5 h-4 w-4 shrink-0 text-brand-teal"
                            aria-hidden="true"
                          />
                          <span>{highlight}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {item.capabilities.map((cap) => (
                        <Badge key={cap} variant="neutral">
                          {cap}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </div>

                <CardFooter className="flex flex-wrap justify-between gap-3">
                  <Button asChild variant="outline" size="sm">
                    <Link to={`/case-studies/${item.caseStudySlug}`}>
                      <span>View Case Study Template</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </Button>
                  <Button asChild variant="ghost" size="sm">
                    <Link to="/contact">Enquire About Scope</Link>
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
