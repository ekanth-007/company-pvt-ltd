import * as React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  Clock,
  Compass,
  HeartHandshake,
  Layers,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { EmptyState } from '@/components/feedback/EmptyState';
import { Button } from '@/components/ui/Button';
import { PageHero } from '@/features/website/components/PageHero';
import { SeoHead } from '@/features/website/components/SeoHead';
import {
  CAREER_CULTURE_PRINCIPLES,
  CAREER_DEPARTMENTS,
  CAREER_ROLE_TEMPLATES,
  CAREERS_META,
} from '@/features/website/data/engageWebsiteData';
import { useBlueprintReveal } from '@/hooks/useBlueprintReveal';

const PRINCIPLE_ICONS = {
  'craft-reliability': Layers,
  'transparent-collaboration': HeartHandshake,
  'accessible-by-default': ShieldCheck,
  'continuous-growth': Compass,
};

export function CareersPage() {
  const rootRef = React.useRef(null);
  useBlueprintReveal(rootRef, { staggerSelector: '.bp-reveal', staggerMs: 50 });

  const [selectedDepartment, setSelectedDepartment] = React.useState('All');

  const filteredRoles = React.useMemo(() => {
    if (selectedDepartment === 'All') {
      return CAREER_ROLE_TEMPLATES;
    }
    return CAREER_ROLE_TEMPLATES.filter((role) => role.department === selectedDepartment);
  }, [selectedDepartment]);

  return (
    <div ref={rootRef} className="home-blueprint">
      <SeoHead
        title="Careers"
        description="Explore how engineering, design, cloud, and delivery teams work together at Friendship across startups, SMEs, and enterprise engagements."
      />

      <PageHero
        eyebrow="Careers at Friendship"
        title="Build Reliable Software & Advisory With Us"
        description="Explore how engineering, design, cloud, and delivery teams work together at Friendship across startups, SMEs, and enterprise engagements."
        breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'Careers' }]}
      >
        <div className="flex flex-wrap items-center gap-3">
          <a href="#role-templates" className="home-blueprint__btn home-blueprint__btn--primary">
            <span>Browse Role Templates</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </a>
          <Link to="/contact" className="home-blueprint__btn home-blueprint__btn--ghost-light">
            <span>General Enquiry</span>
          </Link>
        </div>
      </PageHero>

      <section aria-labelledby="careers-contract-notice" className="home-blueprint__band-light">
        <div className="home-blueprint__container">
          <Alert variant="info" className="rounded-none bp-reveal" title={CAREERS_META.noticeTitle}>
            <p id="careers-contract-notice">{CAREERS_META.noticeDescription}</p>
          </Alert>
        </div>
      </section>

      <section aria-labelledby="culture-heading" className="home-blueprint__band-tinted">
        <div className="home-blueprint__container">
          <div className="mb-8 max-w-2xl space-y-2">
            <h2
              id="culture-heading"
              className="home-blueprint__section-head text-[color:var(--bp-ink-dark)]"
            >
              Engineering &amp; Delivery Culture
            </h2>
            <p className="text-base text-[color:var(--bp-ink-dark-muted)]">
              Principles that guide our architecture decisions, client collaboration, and team growth.
            </p>
          </div>

          <div className="grid gap-px border border-[color:var(--bp-rule-dark-strong)] bg-[color:var(--bp-rule-dark)] sm:grid-cols-2 lg:grid-cols-4">
            {CAREER_CULTURE_PRINCIPLES.map((principle, idx) => {
              const Icon = PRINCIPLE_ICONS[principle.id] || Compass;
              return (
                <article
                  key={principle.id}
                  className="bp-reveal bg-[color:var(--bp-whiteprint)] p-6"
                >
                  <div className="mb-4 flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center border border-[color:var(--bp-rule-dark)] bg-[color:var(--bp-whiteprint-alt)] text-[color:var(--color-primary)]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <span className="home-blueprint__num text-xs text-[color:var(--bp-ink-dark-muted)]">
                      0{idx + 1}
                    </span>
                  </div>
                  <h3 className="home-blueprint__item-title text-[color:var(--bp-ink-dark)]">
                    {principle.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[color:var(--bp-ink-dark-muted)]">
                    {principle.description}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section
        id="role-templates"
        aria-labelledby="roles-heading"
        className="home-blueprint__band-light"
      >
        <div className="home-blueprint__container space-y-8">
          <div className="flex flex-col gap-4 border-b border-[color:var(--bp-rule-dark)] pb-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-2">
              <h2
                id="roles-heading"
                className="home-blueprint__section-head text-[color:var(--bp-ink-dark)]"
              >
                Open Role Templates
              </h2>
              <p className="text-base text-[color:var(--bp-ink-dark-muted)]">
                Filter illustrative role templates by practice area (
                <span className="home-blueprint__num">{filteredRoles.length}</span> shown).
              </p>
            </div>

            <div
              role="group"
              aria-label="Filter role templates by department"
              className="flex flex-wrap gap-2"
            >
              {CAREER_DEPARTMENTS.map((department) => {
                const isSelected = selectedDepartment === department;
                return (
                  <Button
                    key={department}
                    type="button"
                    size="sm"
                    variant={isSelected ? 'primary' : 'outline'}
                    aria-pressed={isSelected}
                    onClick={() => setSelectedDepartment(department)}
                  >
                    {department}
                  </Button>
                );
              })}
            </div>
          </div>

          {filteredRoles.length === 0 ? (
            <EmptyState
              className="rounded-none border-[color:var(--bp-rule-dark-strong)] bg-[color:var(--bp-whiteprint)]"
              icon={Briefcase}
              title="No role templates in this department"
              description="Try selecting another department filter or view all role templates."
              action={
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedDepartment('All')}
                >
                  Show all departments
                </Button>
              }
            />
          ) : (
            <div className="grid gap-6 md:grid-cols-2">
              {filteredRoles.map((role, idx) => (
                <article key={role.slug} className="home-blueprint__cell bp-reveal">
                  <div>
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[color:var(--bp-rule-dark)] pb-3 text-xs font-medium">
                      <span className="text-[color:var(--bp-ink-dark-muted)]">
                        <span className="home-blueprint__num mr-2">0{idx + 1}</span>
                        {role.department}
                      </span>
                      <span className="border border-amber-300 bg-amber-50 px-2 py-0.5 text-amber-900">
                        {role.templateLabel}
                      </span>
                    </div>

                    <h3 className="home-blueprint__item-title text-[color:var(--bp-ink-dark)]">
                      {role.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-[color:var(--bp-ink-dark-muted)]">
                      {role.summary}
                    </p>

                    <dl className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-[color:var(--bp-ink-dark-muted)]">
                      <div className="flex items-center gap-1.5">
                        <MapPin
                          className="h-3.5 w-3.5 text-[color:var(--color-primary)]"
                          aria-hidden="true"
                        />
                        <dt className="sr-only">Location</dt>
                        <dd>{role.location}</dd>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Clock
                          className="h-3.5 w-3.5 text-[color:var(--color-primary)]"
                          aria-hidden="true"
                        />
                        <dt className="sr-only">Employment type</dt>
                        <dd>{role.employmentType}</dd>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Briefcase
                          className="h-3.5 w-3.5 text-[color:var(--bp-ink-dark)]"
                          aria-hidden="true"
                        />
                        <dt className="sr-only">Experience</dt>
                        <dd className="home-blueprint__num">{role.experienceRange}</dd>
                      </div>
                    </dl>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[color:var(--bp-rule-dark)] pt-4">
                    <span className="text-xs text-[color:var(--bp-ink-dark-muted)]">
                      Applications gated pending API
                    </span>
                    <Link
                      to={`/careers/${role.slug}`}
                      className="home-blueprint__link inline-flex items-center gap-1.5 text-sm font-medium text-[color:var(--color-primary)] hover:text-[color:var(--bp-ink-dark)]"
                    >
                      <span>View Role Details</span>
                      <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
