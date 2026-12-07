import * as React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, FileText, Layers } from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { EmptyState } from '@/components/feedback/EmptyState';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { CtaBanner } from '@/features/website/components/CtaBanner';
import { PageHero } from '@/features/website/components/PageHero';
import { useBlueprintReveal } from '@/hooks/useBlueprintReveal';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { CASE_STUDY_TEMPLATES } from '@/features/website/data/workWebsiteData';

/**
 * Case Study detail template (`/case-studies/:slug`) with clean unknown-slug fallback.
 */
export function CaseStudyDetailPage() {
  const { slug } = useParams();
  const caseStudy = CASE_STUDY_TEMPLATES.find((item) => item.slug === slug);
  const rootRef = React.useRef(null);

  useDocumentTitle(caseStudy ? caseStudy.title : 'Case Study Not Found');
  useBlueprintReveal(rootRef, {
    staggerSelector: '.bp-reveal',
    staggerMs: 55,
    triggerKey: slug || '',
  });

  if (!caseStudy) {
    return (
      <div className="home-blueprint mx-auto max-w-3xl space-y-6 px-4 py-12 sm:px-6 lg:px-8">
        <EmptyState
          icon={FileText}
          title="Case study template not found"
          description="The requested case study slug does not match an available template. Browse our active case study templates or contact our team."
          className="rounded-none border-[color:var(--bp-rule-dark-strong)] bg-[color:var(--bp-whiteprint)]"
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
    <article ref={rootRef} className="home-blueprint space-y-12 pb-16 sm:space-y-14 sm:pb-20">
      <PageHero
        eyebrow={caseStudy.category}
        title={caseStudy.title}
        description={caseStudy.summary}
        breadcrumbs={[
          { label: 'Home', to: '/' },
          { label: 'Case Studies', to: '/case-studies' },
          { label: caseStudy.title },
        ]}
        secondaryAction={{ label: 'All Case Study Templates', to: '/case-studies' }}
      >
        <dl className="grid gap-px border border-[color:var(--bp-rule-light)] bg-[color:var(--bp-rule-light)] sm:grid-cols-3">
          <div className="bg-[color:var(--bp-paper-deep)] px-5 py-3.5">
            <dt className="text-xs font-medium text-[color:var(--bp-ink-light-muted)]">
              <span className="home-blueprint__num mr-2">01</span>
              Classification
            </dt>
            <dd className="mt-1 text-sm font-medium text-[color:var(--bp-ink-light)]">
              {caseStudy.templateLabel}
            </dd>
          </div>
          <div className="bg-[color:var(--bp-paper-deep)] px-5 py-3.5">
            <dt className="text-xs font-medium text-[color:var(--bp-ink-light-muted)]">
              <span className="home-blueprint__num mr-2">02</span>
              Practice Area
            </dt>
            <dd className="mt-1 text-sm font-medium text-[color:var(--bp-ink-light)]">
              {caseStudy.category}
            </dd>
          </div>
          <div className="bg-[color:var(--bp-paper-deep)] px-5 py-3.5">
            <dt className="text-xs font-medium text-[color:var(--bp-ink-light-muted)]">
              <span className="home-blueprint__num mr-2">03</span>
              Cadence
            </dt>
            <dd className="mt-1 text-sm font-medium text-[color:var(--bp-ink-light)]">
              {caseStudy.timelineTemplate}
            </dd>
          </div>
        </dl>
      </PageHero>

      <div className="home-blueprint__container space-y-8">
        <Alert
          variant="warning"
          title={caseStudy.templateLabel}
          className="rounded-none border-[color:var(--bp-rule-dark-strong)] bg-[color:var(--bp-whiteprint-alt)] text-[color:var(--bp-ink-dark)]"
        >
          This document is an illustrative solution template outlining Friendship&apos;s engineering
          approach and deliverables. Specific client names and production metrics are added only with
          written client approval.
        </Alert>

        <div className="grid gap-6 md:grid-cols-2">
          <section
            aria-labelledby="case-study-challenge-heading"
            className="home-blueprint__cell bp-reveal justify-start"
          >
            <div className="border-b border-[color:var(--bp-rule-dark)] pb-3">
              <span className="home-blueprint__num block text-xs text-[color:var(--bp-ink-dark-muted)]">
                01
              </span>
              <h2
                id="case-study-challenge-heading"
                className="home-blueprint__item-title mt-1.5 text-[color:var(--bp-ink-dark)]"
              >
                Problem &amp; Operational Challenge
              </h2>
            </div>
            <div className="mt-4 space-y-3 text-sm leading-relaxed text-[color:var(--bp-ink-dark)]">
              {caseStudy.challenge.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </section>

          <section
            aria-labelledby="case-study-architecture-heading"
            className="home-blueprint__cell bp-reveal justify-start"
          >
            <div className="border-b border-[color:var(--bp-rule-dark)] pb-3">
              <span className="home-blueprint__num block text-xs text-[color:var(--bp-ink-dark-muted)]">
                02
              </span>
              <h2
                id="case-study-architecture-heading"
                className="home-blueprint__item-title mt-1.5 text-[color:var(--bp-ink-dark)]"
              >
                Architecture Approach
              </h2>
            </div>
            <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-[color:var(--bp-ink-dark)]">
              {caseStudy.architectureApproach.map((step) => (
                <li key={step} className="flex items-start gap-2.5">
                  <Layers
                    className="mt-0.5 h-4 w-4 shrink-0 text-[color:var(--bp-accent-signal)]"
                    aria-hidden="true"
                  />
                  <span>{step}</span>
                </li>
              ))}
            </ul>
          </section>

          <section
            aria-labelledby="case-study-deliverables-heading"
            className="home-blueprint__cell bp-reveal justify-start"
          >
            <div className="border-b border-[color:var(--bp-rule-dark)] pb-3">
              <span className="home-blueprint__num block text-xs text-[color:var(--bp-ink-dark-muted)]">
                03
              </span>
              <h2
                id="case-study-deliverables-heading"
                className="home-blueprint__item-title mt-1.5 text-[color:var(--bp-ink-dark)]"
              >
                Core Deliverables
              </h2>
            </div>
            <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-[color:var(--bp-ink-dark)]">
              {caseStudy.deliverables.map((deliverable) => (
                <li key={deliverable} className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-[color:var(--bp-accent-signal)]"
                    aria-hidden="true"
                  />
                  <span>{deliverable}</span>
                </li>
              ))}
            </ul>
          </section>

          <section
            aria-labelledby="case-study-outcome-heading"
            className="home-blueprint__cell bp-reveal justify-start"
          >
            <div className="border-b border-[color:var(--bp-rule-dark)] pb-3">
              <span className="home-blueprint__num block text-xs text-[color:var(--bp-ink-dark-muted)]">
                04
              </span>
              <h2
                id="case-study-outcome-heading"
                className="home-blueprint__item-title mt-1.5 text-[color:var(--bp-ink-dark)]"
              >
                Outcome Template
              </h2>
            </div>
            <div className="mt-4 space-y-3">
              <p className="text-xs font-medium text-[color:var(--bp-ink-dark-muted)]">
                {caseStudy.outcomeTemplate.note}
              </p>
              <ul className="space-y-2.5 text-sm leading-relaxed text-[color:var(--bp-ink-dark)]">
                {caseStudy.outcomeTemplate.dimensions.map((dimension) => (
                  <li key={dimension} className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-[color:var(--bp-accent-signal)]"
                      aria-hidden="true"
                    />
                    <span>{dimension}</span>
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-1.5 border-t border-[color:var(--bp-rule-dark)] pt-3">
                {caseStudy.technologies.map((tech) => (
                  <Badge key={tech} variant="neutral">
                    {tech}
                  </Badge>
                ))}
              </div>
            </div>
          </section>
        </div>
      </div>

      <CtaBanner
        title="Planning a similar system or modernization?"
        description="Start with a scoped discovery conversation to map workflows, APIs, and realistic delivery milestones."
        primaryAction={{ label: 'Start an Enquiry', to: '/contact' }}
        secondaryAction={{ label: 'Review Engagement Models', to: '/pricing' }}
      />
    </article>
  );
}
