import * as React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, FileText, Search } from 'lucide-react';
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
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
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

  const handleClearFilters = () => {
    setSelectedCategory('All');
    setSearchQuery('');
  };

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <header className="space-y-4 border-b border-surface-border pb-8">
        <Badge variant="warning" icon={FileText}>
          {SAMPLE_TEMPLATE_LABEL}
        </Badge>
        <h1 className="type-display">Case Study Templates</h1>
        <p className="max-w-3xl type-body text-ink-muted">
          Structured walkthroughs showing how Friendship approaches problem framing, system
          architecture, deliverables, and outcome measurement. All entries remain clearly marked as
          illustrative templates until approved for specific client attribution.
        </p>
      </header>

      <Alert variant="info" title="Illustrative sample templates">
        Each case study below is a <strong>{SAMPLE_TEMPLATE_LABEL}</strong>. Target outcomes
        describe measurement criteria rather than fabricated production statistics.
      </Alert>

      <section aria-labelledby="case-studies-filter-heading" className="space-y-6">
        <div className="flex flex-col gap-4 rounded-lg border border-surface-border bg-surface-white p-4 shadow-soft sm:p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-2">
              <h2 id="case-studies-filter-heading" className="text-sm font-semibold text-navy-950">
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
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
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
            action={
              <Button type="button" variant="outline" onClick={handleClearFilters}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {filteredCaseStudies.map((study) => (
              <Card key={study.slug} className="flex flex-col justify-between">
                <div>
                  <CardHeader>
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <Badge variant="warning">{study.templateLabel}</Badge>
                      <Badge variant="info">{study.category}</Badge>
                    </div>
                    <CardTitle>{study.title}</CardTitle>
                    <CardDescription>{study.timelineTemplate}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-sm leading-relaxed text-ink-primary">{study.summary}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {study.technologies.map((tech) => (
                        <Badge key={tech} variant="neutral">
                          {tech}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </div>

                <CardFooter className="flex flex-wrap justify-between gap-3">
                  <Button asChild variant="primary" size="sm">
                    <Link to={`/case-studies/${study.slug}`}>
                      <span>Read Template</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </Button>
                  <Button asChild variant="ghost" size="sm">
                    <Link to="/contact">Request Scoping Call</Link>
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
