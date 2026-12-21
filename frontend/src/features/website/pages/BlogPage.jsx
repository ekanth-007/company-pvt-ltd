import * as React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Clock, Search } from 'lucide-react';
import { EmptyState } from '@/components/feedback/EmptyState';
import { AnimatedCounter } from '@/components/ui/AnimatedCounter';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs';
import { CtaBanner } from '@/features/website/components/CtaBanner';
import { PageHero } from '@/features/website/components/PageHero';
import { SeoHead } from '@/features/website/components/SeoHead';
import { usePublicBlogs } from '@/features/blogs/hooks/useBlogQueries';
import { BLOG_CATEGORIES, BLOG_POSTS } from '@/features/website/data/workWebsiteData';
import { useBlueprintReveal } from '@/hooks/useBlueprintReveal';

/**
 * Editorial Blog listing (`/blog`) with category tabs, search input, and clear-filters empty state.
 */
export function BlogPage() {
  const [selectedCategory, setSelectedCategory] = React.useState('All');
  const [searchQuery, setSearchQuery] = React.useState('');

  const publicBlogsQuery = usePublicBlogs();
  const hasServerPosts = Array.isArray(publicBlogsQuery.data?.items);
  const allPosts = React.useMemo(
    () => (hasServerPosts ? publicBlogsQuery.data.items : BLOG_POSTS),
    [hasServerPosts, publicBlogsQuery.data]
  );
  const categories = React.useMemo(() => {
    if (Array.isArray(publicBlogsQuery.data?.categories) && publicBlogsQuery.data.categories.length > 0) {
      return publicBlogsQuery.data.categories;
    }
    const merged = new Set(BLOG_CATEGORIES);
    allPosts.forEach((post) => {
      if (post?.category) merged.add(post.category);
    });
    return Array.from(merged);
  }, [allPosts, publicBlogsQuery.data]);

  const rootRef = React.useRef(null);
  useBlueprintReveal(rootRef, {
    staggerSelector: '.bp-reveal',
    staggerMs: 50,
    triggerKey: `${selectedCategory}-${allPosts.length}`,
  });

  const filteredPosts = React.useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return allPosts.filter((post) => {
      const matchesCategory = selectedCategory === 'All' || post.category === selectedCategory;
      if (!matchesCategory) return false;
      if (!query) return true;
      const searchable = [post.title, post.summary, post.category, post.authorRole]
        .join(' ')
        .toLowerCase();
      return searchable.includes(query);
    });
  }, [allPosts, selectedCategory, searchQuery]);

  const handleClearFilters = () => {
    setSelectedCategory('All');
    setSearchQuery('');
  };

  return (
    <div ref={rootRef} className="home-blueprint">
      <SeoHead
        title="Blog & Engineering Notes"
        description="Practical guides from Friendship's delivery and architecture practices on software scoping, contract-first APIs, accessible web engineering, and pragmatic cloud readiness."
      />

      <PageHero
        eyebrow="Engineering & Advisory Journal"
        title="Blog & Technical Perspectives"
        description="Practical guides from Friendship's delivery and architecture practices on software scoping, contract-first APIs, accessible web engineering, and pragmatic cloud readiness."
        breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'Blog' }]}
      >
        <div className="inline-flex items-center gap-2 border border-[color:var(--bp-rule-light)] bg-[color:var(--bp-paper-deep)] px-3 py-1.5 text-xs font-medium text-[color:var(--bp-ink-light-muted)]">
          <BookOpen className="h-3.5 w-3.5 text-[color:var(--bp-accent-signal)]" aria-hidden="true" />
          <span>Engineering &amp; Advisory Journal</span>
          <span className="home-blueprint__num text-[color:var(--bp-ink-light)]">
            <AnimatedCounter value={allPosts.length} /> guides
          </span>
        </div>
      </PageHero>

      <section aria-labelledby="blog-controls-heading" className="home-blueprint__band-light">
        <div className="home-blueprint__container space-y-8">
          <h2 id="blog-controls-heading" className="sr-only">
            Browse and filter articles
          </h2>

          <Tabs value={selectedCategory} onValueChange={setSelectedCategory} className="space-y-8">
            <div className="bp-reveal flex flex-col gap-5 border border-[color:var(--bp-rule-dark-strong)] bg-[color:var(--bp-whiteprint-alt)] p-5 lg:flex-row lg:items-end lg:justify-between">
              <div className="space-y-2">
                <p className="text-sm font-semibold text-[color:var(--bp-ink-dark)]">
                  Browse by Topic
                </p>
                <TabsList aria-label="Blog categories">
                  {categories.map((category) => (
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
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[color:var(--bp-ink-dark-muted)]"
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

            {categories.map((category) => (
              <TabsContent key={category} value={category} className="mt-0">
                {filteredPosts.length === 0 ? (
                  <EmptyState
                    className="border-[color:var(--bp-rule-dark-strong)] bg-[color:var(--bp-whiteprint)]"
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
                    {filteredPosts.map((post, idx) => (
                      <article key={post.slug} className="home-blueprint__cell bp-reveal">
                        <div>
                          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[color:var(--bp-rule-dark)] pb-3 text-xs font-medium text-[color:var(--bp-ink-dark-muted)]">
                            <span>
                              <span className="home-blueprint__num mr-2">0{idx + 1}</span>
                              {post.category}
                            </span>
                            <span className="home-blueprint__num inline-flex items-center gap-1.5">
                              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>{post.readTime}</span>
                            </span>
                          </div>
                          <h3 className="home-blueprint__item-title text-[color:var(--bp-ink-dark)]">
                            {post.title}
                          </h3>
                          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-[color:var(--bp-ink-dark-muted)]">
                            <span>{post.authorRole}</span>
                            <span className="home-blueprint__num">{post.publishedAt}</span>
                          </div>
                          <p className="mt-3 text-sm leading-relaxed text-[color:var(--bp-ink-dark-muted)]">
                            {post.summary}
                          </p>
                        </div>

                        <div className="mt-6 border-t border-[color:var(--bp-rule-dark)] pt-4">
                          <Link
                            to={`/blog/${post.slug}`}
                            className="home-blueprint__link inline-flex items-center gap-1.5 text-sm font-medium text-[color:var(--color-primary)] hover:text-[color:var(--bp-ink-dark)]"
                          >
                            <span>Read Article</span>
                            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                          </Link>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </TabsContent>
            ))}
          </Tabs>
        </div>
      </section>

      <div className="home-blueprint__band-tinted">
        <CtaBanner
          title="Want to apply these practices to your roadmap?"
          description="Talk with Friendship's engineering team about architecture reviews, discovery sprints, or dedicated product delivery."
          primaryAction={{ label: 'Start an Enquiry', to: '/contact' }}
        />
      </div>
    </div>
  );
}
