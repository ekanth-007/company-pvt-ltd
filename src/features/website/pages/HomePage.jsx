import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Compass,
  Layers,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { CtaBanner } from '@/features/website/components/CtaBanner';
import { PageHero } from '@/features/website/components/PageHero';
import { SeoHead } from '@/features/website/components/SeoHead';
import {
  HOME_CONTENT,
  INDUSTRIES_CONTENT,
  SERVICES_CATALOG,
} from '@/features/website/data/coreWebsiteData';

const FEATURED_SERVICES = SERVICES_CATALOG.slice(0, 6);
const FEATURED_INDUSTRIES = INDUSTRIES_CONTENT.industries.slice(0, 4);

/**
 * Public home page (`/`) presenting Friendship's positioning, core services,
 * delivery process, industry focus, capabilities, and enquiry CTA.
 */
export function HomePage() {
  return (
    <div className="space-y-16 pb-16 sm:space-y-20 sm:pb-20">
      <SeoHead title={HOME_CONTENT.seo.title} description={HOME_CONTENT.seo.description} />

      <PageHero
        eyebrow={HOME_CONTENT.hero.eyebrow}
        title={HOME_CONTENT.hero.title}
        description={HOME_CONTENT.hero.description}
        primaryAction={HOME_CONTENT.hero.primaryCta}
        secondaryAction={HOME_CONTENT.hero.secondaryCta}
        highlights={HOME_CONTENT.hero.highlights}
      />

      <section
        aria-labelledby="home-positioning-heading"
        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
      >
        <div className="max-w-3xl space-y-2">
          <Badge variant="info" icon={Sparkles}>
            {HOME_CONTENT.positioning.eyebrow}
          </Badge>
          <h2 id="home-positioning-heading" className="type-page-title">
            {HOME_CONTENT.positioning.title}
          </h2>
          <p className="type-body text-ink-muted">{HOME_CONTENT.positioning.description}</p>
        </div>

        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {HOME_CONTENT.positioning.pillars.map((pillar) => (
            <Card key={pillar.title} className="h-full">
              <CardHeader>
                <CardTitle className="text-base">{pillar.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed text-ink-muted">{pillar.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section
        aria-labelledby="home-services-heading"
        className="border-y border-surface-border bg-surface-white py-14 sm:py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-2xl space-y-2">
              <Badge variant="accent" icon={Layers}>
                Service Capabilities
              </Badge>
              <h2 id="home-services-heading" className="type-page-title">
                End-to-end engineering and consulting services
              </h2>
              <p className="type-body text-ink-muted">
                From custom software and web platforms to cloud architecture and ongoing support.
              </p>
            </div>
            <Button asChild variant="outline" className="self-start sm:self-auto">
              <Link to="/services">
                <span>View all {SERVICES_CATALOG.length} services</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>

          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURED_SERVICES.map((service) => (
              <Card key={service.slug} className="flex h-full flex-col justify-between">
                <CardHeader>
                  <div className="mb-2">
                    <Badge variant="neutral">{service.category}</Badge>
                  </div>
                  <CardTitle>{service.title}</CardTitle>
                  <CardDescription className="leading-relaxed">
                    {service.shortSummary}
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-2">
                  <Link
                    to={`/services/${service.slug}`}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-blue hover:text-navy-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue rounded-sm"
                  >
                    <span>Explore {service.title}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section
        aria-labelledby="home-process-heading"
        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
      >
        <div className="max-w-2xl space-y-2">
          <Badge variant="success" icon={Compass}>
            {HOME_CONTENT.process.eyebrow}
          </Badge>
          <h2 id="home-process-heading" className="type-page-title">
            {HOME_CONTENT.process.title}
          </h2>
          <p className="type-body text-ink-muted">{HOME_CONTENT.process.description}</p>
        </div>

        <ol className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {HOME_CONTENT.process.steps.map((item) => (
            <li
              key={item.step}
              className="rounded-lg border border-surface-border bg-surface-white p-6 shadow-soft"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-navy-950 text-xs font-bold text-white">
                {item.step}
              </span>
              <h3 className="mt-4 text-base font-semibold text-navy-950">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">{item.description}</p>
            </li>
          ))}
        </ol>
      </section>

      <section
        aria-labelledby="home-industries-heading"
        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl space-y-2">
            <Badge variant="info" icon={Building2}>
              Industries We Serve
            </Badge>
            <h2 id="home-industries-heading" className="type-page-title">
              Built for startups, SMEs, and growing operations
            </h2>
            <p className="type-body text-ink-muted">
              Practical platforms adapted to your industry rules, user roles, and operational pace.
            </p>
          </div>
          <Button asChild variant="outline" className="self-start sm:self-auto">
            <Link to="/industries">
              <span>Explore industries</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>

        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURED_INDUSTRIES.map((industry) => (
            <Card key={industry.slug} className="h-full">
              <CardHeader>
                <CardTitle className="text-base">{industry.name}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed text-ink-muted">{industry.summary}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section
        aria-labelledby="home-capabilities-heading"
        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl space-y-2">
            <Badge variant="neutral" icon={ShieldCheck}>
              {HOME_CONTENT.selectedCapabilities.eyebrow}
            </Badge>
            <h2 id="home-capabilities-heading" className="type-page-title">
              {HOME_CONTENT.selectedCapabilities.title}
            </h2>
            <p className="type-body text-ink-muted">
              {HOME_CONTENT.selectedCapabilities.description}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" size="sm">
              <Link to="/portfolio">Sample Portfolio</Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link to="/technologies">Technology Stack</Link>
            </Button>
          </div>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {HOME_CONTENT.selectedCapabilities.items.map((item) => (
            <Card key={item.title} className="flex h-full flex-col justify-between">
              <CardHeader>
                <div className="mb-2">
                  <Badge variant="info">{item.category}</Badge>
                </div>
                <CardTitle>{item.title}</CardTitle>
                <CardDescription className="leading-relaxed">{item.description}</CardDescription>
              </CardHeader>
              <CardContent className="pt-2">
                <Link
                  to={item.to}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-blue hover:text-navy-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue rounded-sm"
                >
                  <CheckCircle2 className="h-4 w-4 text-brand-teal" aria-hidden="true" />
                  <span>Related capability</span>
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <CtaBanner
        title={HOME_CONTENT.cta.title}
        description={HOME_CONTENT.cta.description}
        primaryAction={HOME_CONTENT.cta.primaryAction}
        secondaryAction={HOME_CONTENT.cta.secondaryAction}
      />
    </div>
  );
}
