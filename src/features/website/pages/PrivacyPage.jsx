import { Link } from 'react-router-dom';
import { ArrowRight, ShieldAlert } from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { PRIVACY_META, PRIVACY_SECTIONS } from '@/features/website/data/engageWebsiteData';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function PrivacyPage() {
  useDocumentTitle('Privacy Policy');

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="warning" icon={ShieldAlert}>
            {PRIVACY_META.statusLabel}
          </Badge>
        </div>
        <h1 className="type-page-title">{PRIVACY_META.title}</h1>
        <p className="text-sm text-ink-muted">{PRIVACY_META.lastReviewedLabel}</p>
      </header>

      <Alert variant="warning" title={PRIVACY_META.legalNoticeTitle}>
        <p>{PRIVACY_META.legalNoticeDescription}</p>
      </Alert>

      <nav
        aria-label="Privacy policy sections"
        className="rounded-lg border border-surface-border bg-surface-white p-5 shadow-soft"
      >
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink-muted">
          Policy Sections
        </p>
        <ul className="grid gap-2 text-sm sm:grid-cols-2">
          {PRIVACY_SECTIONS.map((section) => (
            <li key={section.id}>
              <a
                href={`#${section.id}`}
                className="rounded text-brand-blue hover:text-navy-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
              >
                {section.title}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <article aria-labelledby="privacy-details-heading" className="space-y-6">
        <h2 id="privacy-details-heading" className="sr-only">
          Draft Privacy Policy Details
        </h2>
        {PRIVACY_SECTIONS.map((section) => (
          <section
            key={section.id}
            id={section.id}
            aria-labelledby={`privacy-heading-${section.id}`}
          >
            <Card>
              <CardHeader>
                <CardTitle id={`privacy-heading-${section.id}`}>{section.title}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm leading-relaxed text-ink-primary">
                {section.paragraphs.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
                {section.bullets?.length ? (
                  <ul className="list-disc space-y-1.5 pl-5 text-ink-muted">
                    {section.bullets.map((bullet) => (
                      <li key={bullet}>{bullet}</li>
                    ))}
                  </ul>
                ) : null}
              </CardContent>
            </Card>
          </section>
        ))}
      </article>

      <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-surface-border pt-6">
        <Link
          to="/terms"
          className="text-sm font-medium text-brand-blue hover:text-navy-800 hover:underline"
        >
          Read Draft Terms of Use
        </Link>
        <Button asChild variant="outline" size="sm">
          <Link to="/contact">
            <span>Contact Friendship</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </Button>
      </footer>
    </div>
  );
}
