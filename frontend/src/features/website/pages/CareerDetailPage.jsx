import * as React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Briefcase, CheckCircle2, Clock, MapPin } from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { EmptyState } from '@/components/feedback/EmptyState';
import { Button } from '@/components/ui/Button';
import { SeoHead } from '@/features/website/components/SeoHead';
import { getCareerRoleBySlug } from '@/features/website/data/engageWebsiteData';
import { useBlueprintReveal } from '@/hooks/useBlueprintReveal';

export function CareerDetailPage() {
  const { slug } = useParams();
  const role = getCareerRoleBySlug(slug);
  const rootRef = React.useRef(null);
  useBlueprintReveal(rootRef, {
    staggerSelector: '.bp-reveal',
    staggerMs: 50,
    triggerKey: slug || '',
  });

  if (!role) {
    return (
      <div ref={rootRef} className="home-blueprint">
        <SeoHead
          title="Role Template Not Found"
          description="The requested career role template could not be found."
        />
        <section className="home-blueprint__band-light">
          <div className="home-blueprint__container max-w-4xl">
            <EmptyState
              className="rounded-none border-[color:var(--bp-rule-dark-strong)] bg-[color:var(--bp-whiteprint)]"
              icon={Briefcase}
              title="Role Template Not Found"
              description={`We could not find a career role template matching "${slug || ''}". Browse all available role templates or contact our team directly.`}
              action={
                <div className="flex flex-wrap justify-center gap-3">
                  <Button asChild variant="primary" size="sm">
                    <Link to="/careers">
                      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                      <span>Back to Careers</span>
                    </Link>
                  </Button>
                  <Button asChild variant="outline" size="sm">
                    <Link to="/contact">Contact Friendship</Link>
                  </Button>
                </div>
              }
            />
          </div>
        </section>
      </div>
    );
  }

  return (
    <div ref={rootRef} className="home-blueprint">
      <SeoHead title={`${role.title} — Careers`} description={role.summary} />

      <header className="home-blueprint__hero home-blueprint__hero--compact">
        <div className="home-blueprint__container max-w-5xl">
          <div className="mb-5">
            <Link
              to="/careers"
              className="home-blueprint__link inline-flex items-center gap-1.5 text-sm font-medium text-[color:var(--bp-ink-light-muted)] hover:text-[color:var(--bp-ink-light)]"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Back to all role templates</span>
            </Link>
          </div>

          <div className="home-blueprint__dim-rule mb-6" aria-hidden="true" />

          <div className="mb-4 flex flex-wrap items-center gap-3 text-xs font-medium">
            <span className="border border-amber-300/70 bg-[color:var(--bp-paper-deep)] px-2.5 py-1 text-amber-200">
              {role.templateLabel}
            </span>
            <span className="border border-[color:var(--bp-rule-light)] bg-[color:var(--bp-paper-deep)] px-2.5 py-1 text-[color:var(--bp-ink-light)]">
              {role.department}
            </span>
          </div>

          <h1 className="home-blueprint__display">{role.title}</h1>
          <p className="home-blueprint__lead mt-4">{role.summary}</p>

          <dl className="mt-8 grid gap-px border border-[color:var(--bp-rule-light)] bg-[color:var(--bp-rule-light)] sm:grid-cols-3">
            <div className="flex items-center gap-2.5 bg-[color:var(--bp-paper-deep)] px-4 py-3 text-sm text-[color:var(--bp-ink-light)]">
              <MapPin
                className="h-4 w-4 shrink-0 text-[color:var(--bp-accent-signal)]"
                aria-hidden="true"
              />
              <dt className="sr-only">Location</dt>
              <dd>{role.location}</dd>
            </div>
            <div className="flex items-center gap-2.5 bg-[color:var(--bp-paper-deep)] px-4 py-3 text-sm text-[color:var(--bp-ink-light)]">
              <Clock
                className="h-4 w-4 shrink-0 text-[color:var(--bp-accent-signal)]"
                aria-hidden="true"
              />
              <dt className="sr-only">Employment type</dt>
              <dd>{role.employmentType}</dd>
            </div>
            <div className="flex items-center gap-2.5 bg-[color:var(--bp-paper-deep)] px-4 py-3 text-sm text-[color:var(--bp-ink-light)]">
              <Briefcase
                className="h-4 w-4 shrink-0 text-[color:var(--bp-accent-signal)]"
                aria-hidden="true"
              />
              <dt className="sr-only">Experience range</dt>
              <dd className="home-blueprint__num">{role.experienceRange}</dd>
            </div>
          </dl>
        </div>
      </header>

      <section className="home-blueprint__band-light">
        <div className="home-blueprint__container max-w-5xl space-y-8">
          <Alert
            variant="warning"
            className="rounded-none bp-reveal"
            title="Online Applications Paused — Backend Careers API Contract Pending"
          >
            <p>
              This page presents an illustrative role template. Direct application submission and
              resume uploads are intentionally disabled until the backend career-application API
              contract and file-upload rules are approved.
            </p>
          </Alert>

          <div className="grid gap-6 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
              <section className="bp-reveal border border-[color:var(--bp-rule-dark-strong)] bg-[color:var(--bp-whiteprint)] p-6 sm:p-8">
                <div className="mb-4 flex items-baseline gap-3 border-b border-[color:var(--bp-rule-dark)] pb-3">
                  <span className="home-blueprint__num text-xs text-[color:var(--bp-ink-dark-muted)]">
                    01
                  </span>
                  <h2 className="home-blueprint__item-title text-[color:var(--bp-ink-dark)]">
                    Key Responsibilities
                  </h2>
                </div>
                <ul className="space-y-3 text-sm leading-relaxed text-[color:var(--bp-ink-dark)]">
                  {role.responsibilities.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-[color:var(--color-primary)]"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="bp-reveal border border-[color:var(--bp-rule-dark-strong)] bg-[color:var(--bp-whiteprint)] p-6 sm:p-8">
                <div className="mb-4 flex items-baseline gap-3 border-b border-[color:var(--bp-rule-dark)] pb-3">
                  <span className="home-blueprint__num text-xs text-[color:var(--bp-ink-dark-muted)]">
                    02
                  </span>
                  <h2 className="home-blueprint__item-title text-[color:var(--bp-ink-dark)]">
                    Core Qualifications
                  </h2>
                </div>
                <ul className="space-y-3 text-sm leading-relaxed text-[color:var(--bp-ink-dark)]">
                  {role.qualifications.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-[color:var(--color-primary)]"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </section>

              {role.niceToHave?.length ? (
                <section className="bp-reveal border border-[color:var(--bp-rule-dark)] bg-[color:var(--bp-whiteprint-alt)] p-6 sm:p-8">
                  <div className="mb-4 flex items-baseline gap-3 border-b border-[color:var(--bp-rule-dark)] pb-3">
                    <span className="home-blueprint__num text-xs text-[color:var(--bp-ink-dark-muted)]">
                      03
                    </span>
                    <h2 className="home-blueprint__item-title text-[color:var(--bp-ink-dark)]">
                      Helpful Additional Experience
                    </h2>
                  </div>
                  <ul className="space-y-2.5 text-sm leading-relaxed text-[color:var(--bp-ink-dark-muted)]">
                    {role.niceToHave.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <span
                          className="mt-2 h-1.5 w-1.5 shrink-0 bg-[color:var(--bp-accent-signal)]"
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}
            </div>

            <aside aria-label="Application status">
              <div className="bp-reveal sticky top-24 space-y-4 border border-[color:var(--bp-rule-dark-strong)] bg-[color:var(--bp-whiteprint-alt)] p-6">
                <h2 className="home-blueprint__item-title border-b border-[color:var(--bp-rule-dark)] pb-3 text-[color:var(--bp-ink-dark)]">
                  Application Availability
                </h2>
                <p className="text-sm leading-relaxed text-[color:var(--bp-ink-dark-muted)]">
                  Direct role applications will be enabled here once the backend hiring workflow API
                  is connected.
                </p>
                <Button type="button" variant="outline" className="w-full" disabled>
                  Applications Unavailable (Pending API)
                </Button>
                <div className="border-t border-[color:var(--bp-rule-dark)] pt-4">
                  <p className="text-xs font-medium text-[color:var(--bp-ink-dark-muted)]">
                    Looking to reach our team for business enquiries?
                  </p>
                  <Link
                    to="/contact"
                    className="home-blueprint__btn home-blueprint__btn--ghost-dark mt-3 w-full"
                  >
                    <span>Go to Contact Page</span>
                    <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </div>
  );
}
