import * as React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, Clock } from 'lucide-react';
import { EmptyState } from '@/components/feedback/EmptyState';
import { Button } from '@/components/ui/Button';
import { CtaBanner } from '@/features/website/components/CtaBanner';
import { SeoHead } from '@/features/website/components/SeoHead';
import { usePublicBlogDetail, usePublicBlogs } from '@/features/blogs/hooks/useBlogQueries';
import { getPublicBlogsEndpoint } from '@/features/blogs/services/blogService';
import { BLOG_POSTS } from '@/features/website/data/workWebsiteData';
import { useBlueprintReveal } from '@/hooks/useBlueprintReveal';

/**
 * Editorial Blog detail view (`/blog/:slug`) with structured sections, related posts,
 * CTA, and clean unknown-slug fallback.
 */
export function BlogDetailPage() {
  const { slug } = useParams();
  const hasPublicApi = Boolean(getPublicBlogsEndpoint());
  const detailQuery = usePublicBlogDetail(slug);
  const publicBlogsQuery = usePublicBlogs();

  const fallbackPost = BLOG_POSTS.find((item) => item.slug === slug) || null;
  const post = hasPublicApi ? detailQuery.data || fallbackPost : fallbackPost;

  const rootRef = React.useRef(null);
  useBlueprintReveal(rootRef, {
    staggerSelector: '.bp-reveal',
    staggerMs: 50,
    triggerKey: `${slug || ''}-${post?.title || ''}`,
  });

  if (hasPublicApi && detailQuery.isLoading) {
    return (
      <div ref={rootRef} className="home-blueprint">
        <SeoHead
          title="Loading Article"
          description="Loading editorial article from Friendship Engineering Journal."
        />
        <section className="home-blueprint__band-light">
          <div className="home-blueprint__container max-w-3xl py-16 text-center text-sm text-[color:var(--bp-ink-dark-muted)]">
            Loading article...
          </div>
        </section>
      </div>
    );
  }

  if (!post) {
    return (
      <div ref={rootRef} className="home-blueprint">
        <SeoHead
          title="Article Not Found"
          description="The requested article could not be found. Browse all engineering notes or get in touch with our team."
        />
        <section className="home-blueprint__band-light">
          <div className="home-blueprint__container max-w-3xl">
            <EmptyState
              className="border-[color:var(--bp-rule-dark-strong)] bg-[color:var(--bp-whiteprint)]"
              icon={BookOpen}
              title="Article not found"
              description="The requested article could not be found. Browse all engineering notes or get in touch with our team."
              action={
                <div className="flex flex-wrap justify-center gap-3">
                  <Button asChild variant="primary">
                    <Link to="/blog">
                      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                      <span>Back to Blog</span>
                    </Link>
                  </Button>
                  <Button asChild variant="outline">
                    <Link to="/contact">Contact Us</Link>
                  </Button>
                </div>
              }
            />
          </div>
        </section>
      </div>
    );
  }

  const allPosts = Array.isArray(publicBlogsQuery.data?.items)
    ? publicBlogsQuery.data.items
    : BLOG_POSTS;
  const relatedPosts = allPosts.filter((item) => item.slug !== post.slug).slice(0, 2);
  const takeaways = Array.isArray(post.takeaways) ? post.takeaways : [];
  const sections = Array.isArray(post.sections) ? post.sections : [];

  return (
    <article ref={rootRef} className="home-blueprint">
      <SeoHead title={post.title} description={post.summary} />

      <header className="home-blueprint__hero home-blueprint__hero--compact">
        <div className="home-blueprint__container max-w-5xl">
          <div className="mb-5">
            <Link
              to="/blog"
              className="home-blueprint__link inline-flex items-center gap-1.5 text-sm font-medium text-[color:var(--bp-ink-light-muted)] hover:text-[color:var(--bp-ink-light)]"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Back to all articles</span>
            </Link>
          </div>

          <div className="home-blueprint__dim-rule mb-6" aria-hidden="true" />

          <dl className="mb-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-[color:var(--bp-ink-light-muted)]">
            <div>
              <dt className="sr-only">Category</dt>
              <dd className="border border-[color:var(--bp-rule-light)] bg-[color:var(--bp-paper-deep)] px-2.5 py-1 text-[color:var(--bp-ink-light)]">
                {post.category}
              </dd>
            </div>
            <div className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              <dt className="sr-only">Read time</dt>
              <dd className="home-blueprint__num">{post.readTime}</dd>
            </div>
            <div>
              <dt className="sr-only">Author</dt>
              <dd>{post.authorRole}</dd>
            </div>
            <div>
              <dt className="sr-only">Publication type</dt>
              <dd className="home-blueprint__num">{post.publishedAt}</dd>
            </div>
          </dl>

          <h1 className="home-blueprint__display">{post.title}</h1>
          <p className="home-blueprint__lead mt-4">{post.summary}</p>
        </div>
      </header>

      <section className="home-blueprint__band-light">
        <div className="home-blueprint__container max-w-4xl space-y-10">
          {takeaways.length > 0 ? (
            <div className="bp-reveal border border-[color:var(--bp-rule-dark-strong)] bg-[color:var(--bp-whiteprint-alt)] p-6 sm:p-8">
              <h2 className="home-blueprint__item-title mb-4 text-[color:var(--bp-ink-dark)]">
                Key Takeaways
              </h2>
              <ul className="space-y-2.5 text-sm leading-relaxed text-[color:var(--bp-ink-dark)]">
                {takeaways.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-[color:var(--color-primary)]"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="divide-y divide-[color:var(--bp-rule-dark)] border-t border-[color:var(--bp-rule-dark)]">
            {sections.map((section, idx) => (
              <section key={section.heading} className="bp-reveal space-y-3 py-8">
                <div className="flex items-baseline gap-3">
                  <span className="home-blueprint__num text-xs text-[color:var(--bp-ink-dark-muted)]">
                    0{idx + 1}
                  </span>
                  <h2 className="home-blueprint__section-head text-[color:var(--bp-ink-dark)]">
                    {section.heading}
                  </h2>
                </div>
                {section.paragraphs.map((paragraph) => (
                  <p
                    key={paragraph}
                    className="max-w-[68ch] text-base leading-relaxed text-[color:var(--bp-ink-dark-muted)]"
                  >
                    {paragraph}
                  </p>
                ))}
              </section>
            ))}
          </div>
        </div>
      </section>

      {relatedPosts.length > 0 ? (
        <section aria-labelledby="related-articles-heading" className="home-blueprint__band-tinted">
          <div className="home-blueprint__container max-w-4xl space-y-6">
            <h2
              id="related-articles-heading"
              className="home-blueprint__section-head text-[color:var(--bp-ink-dark)]"
            >
              Related Articles
            </h2>
            <div className="grid gap-6 sm:grid-cols-2">
              {relatedPosts.map((related, idx) => (
                <article key={related.slug} className="home-blueprint__cell bp-reveal">
                  <div>
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[color:var(--bp-rule-dark)] pb-3 text-xs font-medium text-[color:var(--bp-ink-dark-muted)]">
                      <span>
                        <span className="home-blueprint__num mr-2">0{idx + 1}</span>
                        {related.category}
                      </span>
                      <span className="home-blueprint__num">{related.readTime}</span>
                    </div>
                    <h3 className="home-blueprint__item-title text-[color:var(--bp-ink-dark)]">
                      {related.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-[color:var(--bp-ink-dark-muted)]">
                      {related.summary}
                    </p>
                  </div>
                  <div className="mt-5 border-t border-[color:var(--bp-rule-dark)] pt-4">
                    <Link
                      to={`/blog/${related.slug}`}
                      className="home-blueprint__link inline-flex items-center gap-1.5 text-sm font-medium text-[color:var(--color-primary)] hover:text-[color:var(--bp-ink-dark)]"
                    >
                      <span>Read Article</span>
                      <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <div className="home-blueprint__band-light">
        <CtaBanner
          title="Want to apply these practices to your roadmap?"
          description="Talk with Friendship's engineering team about architecture reviews, discovery sprints, or dedicated product delivery."
          primaryAction={{ label: 'Start an Enquiry', to: '/contact' }}
        />
      </div>
    </article>
  );
}
