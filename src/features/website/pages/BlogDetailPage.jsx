import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, Clock } from 'lucide-react';
import { EmptyState } from '@/components/feedback/EmptyState';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { BLOG_POSTS } from '@/features/website/data/workWebsiteData';

/**
 * Editorial Blog detail view (`/blog/:slug`) with structured sections, related posts,
 * CTA, and clean unknown-slug fallback.
 */
export function BlogDetailPage() {
  const { slug } = useParams();
  const post = BLOG_POSTS.find((item) => item.slug === slug);

  useDocumentTitle(post ? post.title : 'Article Not Found');

  if (!post) {
    return (
      <div className="mx-auto max-w-3xl space-y-6 px-4 py-12 sm:px-6 lg:px-8">
        <EmptyState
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
    );
  }

  const relatedPosts = BLOG_POSTS.filter((item) => item.slug !== post.slug).slice(0, 2);

  return (
    <article className="mx-auto max-w-4xl space-y-10 px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-3">
          <Link to="/blog">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to all articles</span>
          </Link>
        </Button>
      </div>

      <header className="space-y-4 border-b border-surface-border pb-8">
        <div className="flex flex-wrap items-center gap-3">
          <Badge variant="info">{post.category}</Badge>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {post.readTime}
          </span>
          <span className="text-xs font-medium text-ink-muted">
            {post.authorRole} &middot; {post.publishedAt}
          </span>
        </div>
        <h1 className="type-display">{post.title}</h1>
        <p className="type-body text-ink-muted">{post.summary}</p>
      </header>

      <Card className="border-brand-blue/20 bg-surface-white">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Key Takeaways</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 text-sm leading-relaxed text-ink-primary">
            {post.takeaways.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-brand-teal"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <div className="space-y-8">
        {post.sections.map((section) => (
          <section key={section.heading} className="space-y-3">
            <h2 className="type-section-heading">{section.heading}</h2>
            {section.paragraphs.map((paragraph) => (
              <p key={paragraph} className="type-body text-ink-primary">
                {paragraph}
              </p>
            ))}
          </section>
        ))}
      </div>

      {relatedPosts.length > 0 ? (
        <section aria-labelledby="related-articles-heading" className="space-y-4 pt-4">
          <h2 id="related-articles-heading" className="type-section-heading">
            Related Articles
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {relatedPosts.map((related) => (
              <Card key={related.slug} className="flex flex-col justify-between">
                <CardHeader className="pb-3">
                  <div className="mb-1.5 flex items-center gap-2">
                    <Badge variant="neutral">{related.category}</Badge>
                    <span className="type-meta">{related.readTime}</span>
                  </div>
                  <CardTitle className="text-base">{related.title}</CardTitle>
                  <CardDescription>{related.summary}</CardDescription>
                </CardHeader>
                <CardContent>
                  <Button asChild variant="outline" size="sm">
                    <Link to={`/blog/${related.slug}`}>
                      <span>Read Article</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      ) : null}

      <section
        aria-labelledby="blog-cta-heading"
        className="rounded-xl bg-navy-950 p-6 text-white shadow-soft sm:p-8"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h2 id="blog-cta-heading" className="text-xl font-semibold">
              Want to apply these practices to your roadmap?
            </h2>
            <p className="max-w-xl text-sm text-slate-300">
              Talk with Friendship&apos;s engineering team about architecture reviews, discovery
              sprints, or dedicated product delivery.
            </p>
          </div>
          <Button asChild variant="teal">
            <Link to="/contact">
              <span>Start an Enquiry</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </section>
    </article>
  );
}
