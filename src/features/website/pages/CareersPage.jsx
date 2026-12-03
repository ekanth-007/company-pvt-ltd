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
import {
  CAREER_CULTURE_PRINCIPLES,
  CAREER_DEPARTMENTS,
  CAREER_ROLE_TEMPLATES,
  CAREERS_META,
} from '@/features/website/data/engageWebsiteData';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

const PRINCIPLE_ICONS = {
  'craft-reliability': Layers,
  'transparent-collaboration': HeartHandshake,
  'accessible-by-default': ShieldCheck,
  'continuous-growth': Compass,
};

export function CareersPage() {
  useDocumentTitle('Careers');
  const [selectedDepartment, setSelectedDepartment] = React.useState('All');

  const filteredRoles = React.useMemo(() => {
    if (selectedDepartment === 'All') {
      return CAREER_ROLE_TEMPLATES;
    }
    return CAREER_ROLE_TEMPLATES.filter((role) => role.department === selectedDepartment);
  }, [selectedDepartment]);

  return (
    <div className="space-y-12 py-10 sm:py-14">
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-xl bg-gradient-to-br from-navy-950 via-navy-800 to-brand-blue p-7 text-white shadow-elevated sm:p-11">
          <Badge variant="accent" className="mb-4 border-white/25 bg-white/15 text-white">
            Careers at Friendship
          </Badge>
          <h1 className="max-w-3xl text-3xl font-bold tracking-tight sm:text-4xl">
            Build Reliable Software &amp; Advisory With Us
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-200 sm:text-base">
            Explore how engineering, design, cloud, and delivery teams work together at Friendship
            across startups, SMEs, and enterprise engagements.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild variant="teal" size="md">
              <a href="#role-templates">
                <span>Browse Role Templates</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </Button>
            <Button
              asChild
              variant="outline"
              size="md"
              className="border-white/30 bg-white/10 text-white hover:bg-white/20"
            >
              <Link to="/contact">General Enquiry</Link>
            </Button>
          </div>
        </div>
      </section>

      <section
        aria-labelledby="careers-contract-notice"
        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
      >
        <Alert variant="info" title={CAREERS_META.noticeTitle}>
          <p id="careers-contract-notice">{CAREERS_META.noticeDescription}</p>
        </Alert>
      </section>

      <section aria-labelledby="culture-heading" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h2 id="culture-heading" className="type-section-heading">
            Engineering &amp; Delivery Culture
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            Principles that guide our architecture decisions, client collaboration, and team growth.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {CAREER_CULTURE_PRINCIPLES.map((principle) => {
            const Icon = PRINCIPLE_ICONS[principle.id] || Compass;
            return (
              <Card key={principle.id}>
                <CardHeader>
                  <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-md bg-brand-blue/10 text-brand-blue">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <CardTitle className="text-base">{principle.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed text-ink-muted">{principle.description}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      <section
        id="role-templates"
        aria-labelledby="roles-heading"
        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
      >
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 id="roles-heading" className="type-section-heading">
              Open Role Templates
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Filter illustrative role templates by practice area ({filteredRoles.length} shown).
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
            {filteredRoles.map((role) => (
              <Card key={role.slug} className="flex flex-col justify-between">
                <CardHeader>
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <Badge variant="warning">{role.templateLabel}</Badge>
                    <Badge variant="info">{role.department}</Badge>
                  </div>
                  <CardTitle>{role.title}</CardTitle>
                  <CardDescription>{role.summary}</CardDescription>
                </CardHeader>
                <CardContent>
                  <dl className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-ink-muted">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-brand-blue" aria-hidden="true" />
                      <dt className="sr-only">Location</dt>
                      <dd>{role.location}</dd>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-brand-teal" aria-hidden="true" />
                      <dt className="sr-only">Employment type</dt>
                      <dd>{role.employmentType}</dd>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Briefcase className="h-3.5 w-3.5 text-navy-800" aria-hidden="true" />
                      <dt className="sr-only">Experience</dt>
                      <dd>{role.experienceRange}</dd>
                    </div>
                  </dl>
                </CardContent>
                <CardFooter className="justify-between">
                  <span className="text-xs text-ink-muted">Applications gated pending API</span>
                  <Button asChild variant="outline" size="sm">
                    <Link to={`/careers/${role.slug}`}>
                      <span>View Role Details</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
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
