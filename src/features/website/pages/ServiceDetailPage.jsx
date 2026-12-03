import * as React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, ChevronDown, FileCheck2 } from 'lucide-react';
import { EmptyState } from '@/components/feedback/EmptyState';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { CtaBanner } from '@/features/website/components/CtaBanner';
import { PageHero } from '@/features/website/components/PageHero';
import { SeoHead } from '@/features/website/components/SeoHead';
import { SERVICES_CATALOG } from '@/features/website/data/coreWebsiteData';
import { cn } from '@/lib/utils/cn';

/**
 * Service detail page (`/services/:slug`) displaying problem context,
 * capabilities, delivery process, deliverables, FAQ, CTA, and clean not-found handling.
 */
export function ServiceDetailPage() {
  const { slug } = useParams();
  const service = SERVICES_CATALOG.find((item) => item.slug === slug);
  const [openFaqIndex, setOpenFaqIndex] = React.useState(0);

  React.useEffect(() => {
    setOpenFaqIndex(0);
  }, [slug]);

  if (!service) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <SeoHead
          title="Service Not Found"
          description="The requested service page could not be found. Browse Friendship's complete service catalogue."
        />
        <EmptyState
          title="Service not found"
          description={`We could not find a service matching "${slug || ''}". Browse our full service catalogue or contact us with your requirements.`}
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Button asChild variant="primary">
                <Link to="/services">
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Browse All Services</span>
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/contact">Start an Enquiry</Link>
              </Button>
            </div>
          }
        />
      </div>
    );
  }

  const otherServices = SERVICES_CATALOG.filter((item) => item.slug !== service.slug).slice(0, 3);

  return (
    <div className="space-y-14 pb-16 sm:space-y-16 sm:pb-20">
      <SeoHead title={service.title} description={service.shortSummary} />

      <PageHero
        eyebrow={service.category}
        title={service.title}
        description={service.shortSummary}
        breadcrumbs={[
          { label: 'Home', to: '/' },
          { label: 'Services', to: '/services' },
          { label: service.title },
        ]}
        primaryAction={{ label: `Enquire About ${service.title}`, to: '/contact' }}
        secondaryAction={{ label: 'All Services', to: '/services' }}
      />

      <section
        aria-labelledby="service-problem-capabilities"
        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
      >
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5">
            <CardHeader>
              <Badge variant="warning" className="w-fit">
                Common Challenge
              </Badge>
              <CardTitle id="service-problem-capabilities" className="pt-1">
                Problem we help solve
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-relaxed text-ink-muted sm:text-base">
                {service.problem}
              </p>
            </CardContent>
          </Card>

          <Card className="lg:col-span-7">
            <CardHeader>
              <Badge variant="info" className="w-fit">
                Core Capabilities
              </Badge>
              <CardTitle className="pt-1">What Friendship delivers</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3">
                {service.capabilities.map((capability) => (
                  <li
                    key={capability}
                    className="flex items-start gap-2.5 text-sm text-ink-primary"
                  >
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-brand-teal"
                      aria-hidden="true"
                    />
                    <span>{capability}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>
      </section>

      <section
        aria-labelledby="service-process-heading"
        className="border-y border-surface-border bg-surface-white py-14 sm:py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <h2 id="service-process-heading" className="type-page-title">
                Delivery Process
              </h2>
              <ol className="space-y-4">
                {service.process.map((step, index) => (
                  <li
                    key={step}
                    className="flex items-start gap-4 rounded-lg border border-surface-border bg-surface-canvas/50 p-4"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-navy-950 text-xs font-bold text-white">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <p className="text-sm leading-relaxed text-ink-primary">{step}</p>
                  </li>
                ))}
              </ol>
            </div>

            <div className="space-y-4 lg:col-span-5">
              <h2 className="type-page-title">Typical Deliverables</h2>
              <Card>
                <CardContent className="pt-6">
                  <ul className="space-y-3">
                    {service.deliverables.map((deliverable) => (
                      <li
                        key={deliverable}
                        className="flex items-start gap-2.5 text-sm text-ink-primary"
                      >
                        <FileCheck2
                          className="mt-0.5 h-4 w-4 shrink-0 text-brand-blue"
                          aria-hidden="true"
                        />
                        <span>{deliverable}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      <section
        aria-labelledby="service-faq-heading"
        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
      >
        <div className="max-w-3xl space-y-6">
          <h2 id="service-faq-heading" className="type-page-title">
            Frequently Asked Questions
          </h2>

          <div className="space-y-3">
            {service.faq.map((entry, index) => {
              const isOpen = openFaqIndex === index;
              const panelId = `service-faq-panel-${index}`;
              const buttonId = `service-faq-btn-${index}`;
              return (
                <div
                  key={entry.question}
                  className="rounded-lg border border-surface-border bg-surface-white shadow-soft"
                >
                  <h3>
                    <button
                      id={buttonId}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setOpenFaqIndex(isOpen ? -1 : index)}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-navy-950 hover:bg-surface-canvas/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue sm:text-base"
                    >
                      <span>{entry.question}</span>
                      <ChevronDown
                        className={cn(
                          'h-4 w-4 shrink-0 text-ink-muted transition-transform',
                          isOpen ? 'rotate-180' : ''
                        )}
                        aria-hidden="true"
                      />
                    </button>
                  </h3>
                  {isOpen ? (
                    <div
                      id={panelId}
                      role="region"
                      aria-labelledby={buttonId}
                      className="border-t border-surface-border px-5 py-4 text-sm leading-relaxed text-ink-muted"
                    >
                      {entry.answer}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section
        aria-labelledby="related-services-heading"
        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
      >
        <div className="mb-6 flex items-center justify-between gap-4">
          <h2 id="related-services-heading" className="type-section-heading">
            Explore Related Services
          </h2>
          <Link
            to="/services"
            className="text-sm font-medium text-brand-blue hover:text-navy-800 rounded-sm"
          >
            All services
          </Link>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {otherServices.map((item) => (
            <Card key={item.slug} className="flex flex-col justify-between">
              <CardHeader>
                <Badge variant="neutral" className="w-fit">
                  {item.category}
                </Badge>
                <CardTitle className="pt-1 text-base">{item.title}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-ink-muted">{item.shortSummary}</p>
                <Link
                  to={`/services/${item.slug}`}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-blue hover:text-navy-800 rounded-sm"
                >
                  <span>View service</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <CtaBanner
        title={`Ready to explore ${service.title}?`}
        description="Share your context, goals, and timeline with Friendship to schedule an initial scoping discussion."
        primaryAction={{ label: 'Start an Enquiry', to: '/contact' }}
        secondaryAction={{ label: 'View Engagement Models', to: '/pricing' }}
      />
    </div>
  );
}
