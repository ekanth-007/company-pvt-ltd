import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Briefcase, CheckCircle2, Clock, MapPin } from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { EmptyState } from '@/components/feedback/EmptyState';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { getCareerRoleBySlug } from '@/features/website/data/engageWebsiteData';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function CareerDetailPage() {
  const { slug } = useParams();
  const role = getCareerRoleBySlug(slug);

  useDocumentTitle(role ? `${role.title} — Careers` : 'Role Template Not Found');

  if (!role) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <EmptyState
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
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <div>
        <Link
          to="/careers"
          className="inline-flex items-center gap-1.5 rounded text-sm font-medium text-brand-blue hover:text-navy-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to all role templates</span>
        </Link>
      </div>

      <header className="rounded-xl border border-surface-border bg-surface-white p-6 shadow-soft sm:p-8">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <Badge variant="warning">{role.templateLabel}</Badge>
          <Badge variant="info">{role.department}</Badge>
        </div>

        <h1 className="type-page-title">{role.title}</h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-ink-muted sm:text-base">
          {role.summary}
        </p>

        <dl className="mt-5 flex flex-wrap gap-x-6 gap-y-2 border-t border-surface-border pt-4 text-sm text-ink-primary">
          <div className="flex items-center gap-1.5">
            <MapPin className="h-4 w-4 text-brand-blue" aria-hidden="true" />
            <dt className="sr-only">Location</dt>
            <dd>{role.location}</dd>
          </div>
          <div className="flex items-center gap-1.5">
            <Clock className="h-4 w-4 text-brand-teal" aria-hidden="true" />
            <dt className="sr-only">Employment type</dt>
            <dd>{role.employmentType}</dd>
          </div>
          <div className="flex items-center gap-1.5">
            <Briefcase className="h-4 w-4 text-navy-800" aria-hidden="true" />
            <dt className="sr-only">Experience range</dt>
            <dd>{role.experienceRange}</dd>
          </div>
        </dl>
      </header>

      <Alert
        variant="warning"
        title="Online Applications Paused — Backend Careers API Contract Pending"
      >
        <p>
          This page presents an illustrative role template. Direct application submission and resume
          uploads are intentionally disabled until the backend career-application API contract and
          file-upload rules are approved.
        </p>
      </Alert>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Key Responsibilities</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3 text-sm leading-relaxed text-ink-primary">
                {role.responsibilities.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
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

          <Card>
            <CardHeader>
              <CardTitle>Core Qualifications</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3 text-sm leading-relaxed text-ink-primary">
                {role.qualifications.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-brand-blue"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          {role.niceToHave?.length ? (
            <Card>
              <CardHeader>
                <CardTitle>Helpful Additional Experience</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2.5 text-sm leading-relaxed text-ink-muted">
                  {role.niceToHave.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <span
                        className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-cyan"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ) : null}
        </div>

        <aside aria-label="Application status">
          <Card className="sticky top-24">
            <CardHeader>
              <CardTitle className="text-base">Application Availability</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm leading-relaxed text-ink-muted">
                Direct role applications will be enabled here once the backend hiring workflow API
                is connected.
              </p>
              <Button type="button" variant="outline" className="w-full" disabled>
                Applications Unavailable (Pending API)
              </Button>
              <div className="border-t border-surface-border pt-4">
                <p className="text-xs font-medium text-ink-muted">
                  Looking to reach our team for business enquiries?
                </p>
                <Button asChild variant="primary" size="sm" className="mt-3 w-full">
                  <Link to="/contact">
                    <span>Go to Contact Page</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
