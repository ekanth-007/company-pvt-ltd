import * as React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Clock, Search } from 'lucide-react';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { BLOG_CATEGORIES, BLOG_POSTS } from '@/features/website/data/workWebsiteData';

/**
 * Editorial Blog listing (`/blog`) with category tabs, search input, and clear-filters empty state.
 */
export function BlogPage() {
  useDocumentTitle('Blog & Engineering Notes');
  const [selectedCategory, setSelectedCategory] = React.useState('All');
  const [searchQuery, setSearchQuery] = React.useState('');

  const filteredPosts = React.useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return BLOG_POSTS.filter((post) => {
      const matchesCategory = selectedCategory === 'All' || post.category === selectedCategory;
      if (!matchesCategory) return false;
      if (!query) return true;
      const searchable = [post.title, post.summary, post.category, post.authorRole]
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
        <Badge variant="info" icon={BookOpen}>
          Engineering &amp; Advisory Journal
        </Badge>
        <h1 className="type-display">Blog &amp; Technical Perspectives</h1>
        <p className="max-w-3xl type-body text-ink-muted">
          Practical guides from Friendship&apos;s delivery and architecture practices on software
          scoping, contract-first APIs, accessible web engineering, and pragmatic cloud readiness.
        </p>
      </header>

      <section aria-labelledby="blog-controls-heading" className="space-y-6">
        <h2 id="blog-controls-heading" className="sr-only">
          Browse and filter articles
        </h2>

        <Tabs value={selectedCategory} onValueChange={setSelectedCategory} className="space-y-6">
          <div className="flex flex-col gap-4 rounded-lg border border-surface-border bg-surface-white p-4 shadow-soft lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-2">
              <p className="text-sm font-semibold text-navy-950">Browse by Topic</p>
              <TabsList aria-label="Blog categories">
                {BLOG_CATEGORIES.map((category) => (
                  <TabsTrigger key={category} value={category}>
                    {category}
                  </TabsTrigger>
                ))}
              </TabsList>
            </div>

            <div className="w-full space-y-1.5 lg:max-w-xs">
              <Label htmlFor="blog-search-input">Search articles</Label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                  aria-hidden="true"
                />
                <Input
                  id="blog-search-input"
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Search by title or topic..."
                  className="pl-9"
                />
              </div>
            </div>
          </div>

          {BLOG_CATEGORIES.map((category) => (
            <TabsContent key={category} value={category} className="mt-0">
              {filteredPosts.length === 0 ? (
                <EmptyState
                  icon={BookOpen}
                  title="No articles match your filters"
                  description="Try a different keyword or reset the topic and search filters to view all articles."
                  action={
                    <Button type="button" variant="outline" onClick={handleClearFilters}>
                      Clear filters
                    </Button>
                  }
                />
              ) : (
                <div className="grid gap-6 md:grid-cols-2">
                  {filteredPosts.map((post) => (
                    <Card key={post.slug} className="flex flex-col justify-between">
                      <div>
                        <CardHeader>
                          <div className="mb-2 flex flex-wrap items-center gap-2">
                            <Badge variant="info">{post.category}</Badge>
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted">
                              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                              {post.readTime}
                            </span>
                          </div>
                          <CardTitle>{post.title}</CardTitle>
                          <CardDescription>
                            {post.authorRole} &middot; {post.publishedAt}
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          <p className="text-sm leading-relaxed text-ink-primary">{post.summary}</p>
                        </CardContent>
                      </div>

                      <CardFooter>
                        <Button asChild variant="outline" size="sm">
                          <Link to={`/blog/${post.slug}`}>
                            <span>Read Article</span>
                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                          </Link>
                        </Button>
                      </CardFooter>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>
          ))}
        </Tabs>
      </section>
    </div>
  );
}
