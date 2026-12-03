import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, FileText, Layers } from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { EmptyState } from '@/components/feedback/EmptyState';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { CASE_STUDY_TEMPLATES } from '@/features/website/data/workWebsiteData';

/**
 * Case Study detail template (`/case-studies/:slug`) with clean unknown-slug fallback.
 */
export function CaseStudyDetailPage() {
  const { slug } = useParams();
  const caseStudy = CASE_STUDY_TEMPLATES.find((item) => item.slug === slug);

  useDocumentTitle(caseStudy ? caseStudy.title : 'Case Study Not Found');

  if (!caseStudy) {
    return (
      <div className="mx-auto max-w-3xl space-y-6 px-4 py-12 sm:px-6 lg:px-8">
        <EmptyState
          icon={FileText}
          title="Case study template not found"
          description="The requested case study slug does not match an available template. Browse our active case study templates or contact our team."
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Button asChild variant="primary">
                <Link to="/case-studies">
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Back to Case Studies</span>
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/contact">Contact Friendship</Link>
              </Button>
            </div>
          }
        />
      </div>
    );
  }

  return (
    <article className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-3">
          <Link to="/case-studies">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>All Case Study Templates</span>
          </Link>
        </Button>
      </div>

      <header className="space-y-4 border-b border-surface-border pb-8">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="warning" icon={FileText}>
            {caseStudy.templateLabel}
          </Badge>
          <Badge variant="info">{caseStudy.category}</Badge>
        </div>
        <h1 className="type-display">{caseStudy.title}</h1>
        <p className="type-body text-ink-muted">{caseStudy.summary}</p>
        <p className="type-meta">{caseStudy.timelineTemplate}</p>
      </header>

      <Alert variant="warning" title={caseStudy.templateLabel}>
        This document is an illustrative solution template outlining Friendship&apos;s engineering
        approach and deliverables. Specific client names and production metrics are added only with
        written client approval.
      </Alert>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Problem &amp; Operational Challenge</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm leading-relaxed text-ink-primary">
            {caseStudy.challenge.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Architecture Approach</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2.5 text-sm leading-relaxed text-ink-primary">
              {caseStudy.architectureApproach.map((step) => (
                <li key={step} className="flex items-start gap-2">
                  <Layers className="mt-0.5 h-4 w-4 shrink-0 text-brand-blue" aria-hidden="true" />
                  <span>{step}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Core Deliverables</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2.5 text-sm leading-relaxed text-ink-primary">
              {caseStudy.deliverables.map((deliverable) => (
                <li key={deliverable} className="flex items-start gap-2">
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-brand-teal"
                    aria-hidden="true"
                  />
                  <span>{deliverable}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Outcome Template</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-xs font-medium text-ink-muted">{caseStudy.outcomeTemplate.note}</p>
            <ul className="space-y-2.5 text-sm leading-relaxed text-ink-primary">
              {caseStudy.outcomeTemplate.dimensions.map((dimension) => (
                <li key={dimension} className="flex items-start gap-2">
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-brand-blue"
                    aria-hidden="true"
                  />
                  <span>{dimension}</span>
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-1.5 pt-2">
              {caseStudy.technologies.map((tech) => (
                <Badge key={tech} variant="neutral">
                  {tech}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <section
        aria-labelledby="case-study-cta-heading"
        className="rounded-xl border border-surface-border bg-navy-950 p-6 text-white shadow-soft sm:p-8"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <h2 id="case-study-cta-heading" className="text-xl font-semibold">
              Planning a similar system or modernization?
            </h2>
            <p className="max-w-xl text-sm text-slate-300">
              Start with a scoped discovery conversation to map workflows, APIs, and realistic
              delivery milestones.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button asChild variant="teal">
              <Link to="/contact">
                <span>Start an Enquiry</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              className="border-white/30 bg-white/10 text-white hover:bg-white/20"
            >
              <Link to="/pricing">Review Engagement Models</Link>
            </Button>
          </div>
        </div>
      </section>
    </article>
  );
}
