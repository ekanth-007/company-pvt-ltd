import { Code2 } from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { Badge } from '@/components/ui/Badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { CtaBanner } from '@/features/website/components/CtaBanner';
import { PageHero } from '@/features/website/components/PageHero';
import { SeoHead } from '@/features/website/components/SeoHead';
import { TECHNOLOGIES_CONTENT } from '@/features/website/data/coreWebsiteData';

/**
 * Public Technologies page (`/technologies`) presenting technology capability
 * categories with an explicit disclaimer against implied certifications or partnerships.
 */
export function TechnologiesPage() {
  return (
    <div className="space-y-12 pb-16 sm:space-y-14 sm:pb-20">
      <SeoHead
        title={TECHNOLOGIES_CONTENT.seo.title}
        description={TECHNOLOGIES_CONTENT.seo.description}
      />

      <PageHero
        eyebrow={TECHNOLOGIES_CONTENT.hero.eyebrow}
        title={TECHNOLOGIES_CONTENT.hero.title}
        description={TECHNOLOGIES_CONTENT.hero.description}
        breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'Technologies' }]}
        primaryAction={{ label: 'Discuss Your Architecture', to: '/contact' }}
        secondaryAction={{ label: 'IT Consulting', to: '/it-consulting' }}
      />

      <section
        aria-label="Technology listing disclaimer"
        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
      >
        <Alert variant="info" title={TECHNOLOGIES_CONTENT.disclaimer.title}>
          {TECHNOLOGIES_CONTENT.disclaimer.description}
        </Alert>
      </section>

      <section
        aria-labelledby="tech-categories-heading"
        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
      >
        <div className="max-w-2xl space-y-2">
          <Badge variant="accent" icon={Code2}>
            Engineering Capabilities
          </Badge>
          <h2 id="tech-categories-heading" className="type-page-title">
            Core Technology Categories
          </h2>
          <p className="type-body text-ink-muted">
            Selected tools and platforms we use across web, backend, data, cloud, quality, and
            workflow automation engagements.
          </p>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {TECHNOLOGIES_CONTENT.categories.map((category) => (
            <Card key={category.id} className="h-full">
              <CardHeader>
                <CardTitle>{category.title}</CardTitle>
                <CardDescription className="leading-relaxed">
                  {category.description}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {category.items.map((item) => (
                    <li key={item} className="flex items-start gap-2 text-sm text-ink-primary">
                      <span
                        aria-hidden="true"
                        className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-blue"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <CtaBanner
        title={TECHNOLOGIES_CONTENT.cta.title}
        description={TECHNOLOGIES_CONTENT.cta.description}
        primaryAction={TECHNOLOGIES_CONTENT.cta.primaryAction}
        secondaryAction={TECHNOLOGIES_CONTENT.cta.secondaryAction}
      />
    </div>
  );
}
