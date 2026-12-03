import * as React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Layers } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { CtaBanner } from '@/features/website/components/CtaBanner';
import { PageHero } from '@/features/website/components/PageHero';
import { SeoHead } from '@/features/website/components/SeoHead';
import { SERVICES_CATALOG } from '@/features/website/data/coreWebsiteData';

const SERVICE_CATEGORIES = [
  'All',
  ...Array.from(new Set(SERVICES_CATALOG.map((item) => item.category))),
];

/**
 * Public Services catalogue page (`/services`) displaying all 10 PRD service
 * categories with category filtering and links to individual detail pages.
 */
export function ServicesPage() {
  const [activeCategory, setActiveCategory] = React.useState('All');

  const visibleServices =
    activeCategory === 'All'
      ? SERVICES_CATALOG
      : SERVICES_CATALOG.filter((service) => service.category === activeCategory);

  return (
    <div className="space-y-14 pb-16 sm:space-y-16 sm:pb-20">
      <SeoHead
        title="Services"
        description="Explore Friendship's 10 core IT services: custom software, web and mobile applications, AI/ML automation, cloud consulting, UI/UX, cybersecurity, IT consulting, enterprise integrations, and maintenance."
      />

      <PageHero
        eyebrow="Service Catalogue"
        title="Software Engineering & IT Consulting Services"
        description="Structured technical capabilities designed to help startups, SMEs, and growing organizations build, connect, secure, and sustain critical digital systems."
        breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'Services' }]}
        primaryAction={{ label: 'Discuss Your Requirements', to: '/contact' }}
        secondaryAction={{ label: 'IT Consulting Advisory', to: '/it-consulting' }}
      />

      <section
        aria-labelledby="services-catalogue-heading"
        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <h2 id="services-catalogue-heading" className="type-page-title">
              All Capabilities ({visibleServices.length})
            </h2>
            <p className="text-sm text-ink-muted">
              Select a service to review problem fit, delivery process, deliverables, and FAQs.
            </p>
          </div>

          <div
            role="group"
            aria-label="Filter services by category"
            className="flex flex-wrap gap-2"
          >
            {SERVICE_CATEGORIES.map((category) => {
              const isSelected = activeCategory === category;
              return (
                <Button
                  key={category}
                  type="button"
                  size="sm"
                  variant={isSelected ? 'primary' : 'outline'}
                  aria-pressed={isSelected}
                  onClick={() => setActiveCategory(category)}
                >
                  {category}
                </Button>
              );
            })}
          </div>
        </div>

        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {visibleServices.map((service) => (
            <Card key={service.slug} className="flex h-full flex-col justify-between">
              <CardHeader>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <Badge variant="info">{service.category}</Badge>
                  <Layers className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                </div>
                <CardTitle>{service.title}</CardTitle>
                <CardDescription className="leading-relaxed">
                  {service.shortSummary}
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-4 pt-2">
                <ul className="space-y-1.5 text-xs text-ink-muted">
                  {service.deliverables.slice(0, 2).map((deliverable) => (
                    <li key={deliverable} className="flex items-start gap-2">
                      <span
                        aria-hidden="true"
                        className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-teal"
                      />
                      <span>{deliverable}</span>
                    </li>
                  ))}
                </ul>

                <Button asChild variant="outline" size="sm" className="w-full justify-between">
                  <Link to={`/services/${service.slug}`}>
                    <span>View {service.title} Details</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <CtaBanner
        title="Not sure which service combination fits your goals?"
        description="Start with an open technical conversation. We will help map the right scope across advisory, engineering, and support."
        primaryAction={{ label: 'Start an Enquiry', to: '/contact' }}
        secondaryAction={{ label: 'View Engagement Models', to: '/pricing' }}
      />
    </div>
  );
}
