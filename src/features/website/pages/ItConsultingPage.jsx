import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Compass } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { CtaBanner } from '@/features/website/components/CtaBanner';
import { PageHero } from '@/features/website/components/PageHero';
import { SeoHead } from '@/features/website/components/SeoHead';
import { IT_CONSULTING_CONTENT } from '@/features/website/data/coreWebsiteData';

/**
 * Public IT Consulting page (`/it-consulting`) covering discovery,
 * architecture, legacy modernization, and ongoing technology advisory.
 */
export function ItConsultingPage() {
  return (
    <div className="space-y-14 pb-16 sm:space-y-16 sm:pb-20">
      <SeoHead
        title={IT_CONSULTING_CONTENT.seo.title}
        description={IT_CONSULTING_CONTENT.seo.description}
      />

      <PageHero
        eyebrow={IT_CONSULTING_CONTENT.hero.eyebrow}
        title={IT_CONSULTING_CONTENT.hero.title}
        description={IT_CONSULTING_CONTENT.hero.description}
        breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'IT Consulting' }]}
        primaryAction={IT_CONSULTING_CONTENT.hero.primaryCta}
        secondaryAction={IT_CONSULTING_CONTENT.hero.secondaryCta}
      />

      <section
        aria-labelledby="consulting-offerings-heading"
        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
      >
        <div className="max-w-2xl space-y-2">
          <Badge variant="info" icon={Compass}>
            Consulting Practice
          </Badge>
          <h2 id="consulting-offerings-heading" className="type-page-title">
            Core IT Consulting Offerings
          </h2>
          <p className="type-body text-ink-muted">
            Focused advisory engagements designed to de-risk technical decisions and align software
            investments with business priorities.
          </p>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {IT_CONSULTING_CONTENT.offerings.map((offering) => (
            <Card key={offering.id} className="flex h-full flex-col justify-between">
              <CardHeader>
                <Badge variant="accent" className="w-fit">
                  {offering.tag}
                </Badge>
                <CardTitle className="pt-1">{offering.title}</CardTitle>
                <CardDescription className="leading-relaxed">
                  {offering.description}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  Expected Outcomes
                </p>
                <ul className="space-y-2">
                  {offering.outcomes.map((outcome) => (
                    <li key={outcome} className="flex items-start gap-2 text-sm text-ink-primary">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-brand-teal"
                        aria-hidden="true"
                      />
                      <span>{outcome}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section
        aria-labelledby="consulting-triggers-heading"
        className="border-y border-surface-border bg-surface-white py-14 sm:py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="space-y-3 lg:col-span-5">
              <h2 id="consulting-triggers-heading" className="type-page-title">
                When organizations engage our advisory team
              </h2>
              <p className="type-body text-ink-muted">
                You do not need a finalized specification to talk to us. Early architecture and
                scope alignment often prevents costly rework later.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Button asChild variant="primary" size="sm">
                  <Link to="/services/it-consulting-digital-transformation">
                    <span>Consulting Service Detail</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="sm">
                  <Link to="/technologies">Review Our Stack</Link>
                </Button>
              </div>
            </div>

            <div className="grid gap-4 lg:col-span-7">
              {IT_CONSULTING_CONTENT.whenToEngage.map((scenario, index) => (
                <div
                  key={scenario}
                  className="flex items-start gap-3 rounded-lg border border-surface-border bg-surface-canvas/60 p-4"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-blue text-xs font-bold text-white">
                    {index + 1}
                  </span>
                  <p className="text-sm leading-relaxed text-ink-primary">{scenario}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <CtaBanner
        title={IT_CONSULTING_CONTENT.cta.title}
        description={IT_CONSULTING_CONTENT.cta.description}
        primaryAction={IT_CONSULTING_CONTENT.cta.primaryAction}
        secondaryAction={IT_CONSULTING_CONTENT.cta.secondaryAction}
      />
    </div>
  );
}
