import { Link } from 'react-router-dom';
import { ArrowRight, Building2, CheckCircle2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { CtaBanner } from '@/features/website/components/CtaBanner';
import { PageHero } from '@/features/website/components/PageHero';
import { SeoHead } from '@/features/website/components/SeoHead';
import { INDUSTRIES_CONTENT } from '@/features/website/data/coreWebsiteData';

/**
 * Public Industries page (`/industries`) displaying target industry sectors,
 * common operational challenges, and solution narratives.
 */
export function IndustriesPage() {
  return (
    <div className="space-y-14 pb-16 sm:space-y-16 sm:pb-20">
      <SeoHead
        title={INDUSTRIES_CONTENT.seo.title}
        description={INDUSTRIES_CONTENT.seo.description}
      />

      <PageHero
        eyebrow={INDUSTRIES_CONTENT.hero.eyebrow}
        title={INDUSTRIES_CONTENT.hero.title}
        description={INDUSTRIES_CONTENT.hero.description}
        breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'Industries' }]}
        primaryAction={{ label: 'Discuss Your Sector', to: '/contact' }}
        secondaryAction={{ label: 'Explore Services', to: '/services' }}
      />

      <section
        aria-labelledby="industries-grid-heading"
        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
      >
        <div className="max-w-2xl space-y-2">
          <Badge variant="info" icon={Building2}>
            Industry Focus
          </Badge>
          <h2 id="industries-grid-heading" className="type-page-title">
            Sector Challenges &amp; Solution Approaches
          </h2>
          <p className="type-body text-ink-muted">
            Practical architectures adapted for startups, SMEs, and growing organizations across
            Pune and India.
          </p>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          {INDUSTRIES_CONTENT.industries.map((industry) => (
            <Card key={industry.slug} className="flex h-full flex-col justify-between">
              <CardHeader>
                <CardTitle>{industry.name}</CardTitle>
                <CardDescription className="leading-relaxed">{industry.summary}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    Typical Operational Friction
                  </h3>
                  <ul className="mt-2 space-y-1.5">
                    {industry.challenges.map((challenge) => (
                      <li key={challenge} className="flex items-start gap-2 text-sm text-ink-muted">
                        <span
                          aria-hidden="true"
                          className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500"
                        />
                        <span>{challenge}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    How Friendship Helps
                  </h3>
                  <ul className="mt-2 space-y-1.5">
                    {industry.solutions.map((solution) => (
                      <li
                        key={solution}
                        className="flex items-start gap-2 text-sm text-ink-primary"
                      >
                        <CheckCircle2
                          className="mt-0.5 h-4 w-4 shrink-0 text-brand-teal"
                          aria-hidden="true"
                        />
                        <span>{solution}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-1">
                  <Button asChild variant="outline" size="sm">
                    <Link to="/contact">
                      <span>Enquire for {industry.name}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <CtaBanner
        title={INDUSTRIES_CONTENT.cta.title}
        description={INDUSTRIES_CONTENT.cta.description}
        primaryAction={INDUSTRIES_CONTENT.cta.primaryAction}
        secondaryAction={INDUSTRIES_CONTENT.cta.secondaryAction}
      />
    </div>
  );
}
