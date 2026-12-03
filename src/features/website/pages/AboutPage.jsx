import { Link } from 'react-router-dom';
import { ArrowRight, Compass, HeartHandshake, ShieldCheck, Users } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { CtaBanner } from '@/features/website/components/CtaBanner';
import { PageHero } from '@/features/website/components/PageHero';
import { SeoHead } from '@/features/website/components/SeoHead';
import { ABOUT_CONTENT } from '@/features/website/data/coreWebsiteData';

/**
 * Public About page (`/about`) presenting Friendship's story, mission,
 * engineering approach, values, and multidisciplinary capabilities.
 */
export function AboutPage() {
  return (
    <div className="space-y-14 pb-16 sm:space-y-16 sm:pb-20">
      <SeoHead title={ABOUT_CONTENT.seo.title} description={ABOUT_CONTENT.seo.description} />

      <PageHero
        eyebrow={ABOUT_CONTENT.hero.eyebrow}
        title={ABOUT_CONTENT.hero.title}
        description={ABOUT_CONTENT.hero.description}
        breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'About' }]}
        primaryAction={{ label: 'Start an Enquiry', to: '/contact' }}
        secondaryAction={{ label: 'Explore Services', to: '/services' }}
      />

      <section
        aria-labelledby="about-story-heading"
        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
      >
        <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
          <div className="space-y-4 lg:col-span-7">
            <Badge variant="info" icon={HeartHandshake}>
              Our Purpose
            </Badge>
            <h2 id="about-story-heading" className="type-page-title">
              {ABOUT_CONTENT.story.title}
            </h2>
            <div className="space-y-4">
              {ABOUT_CONTENT.story.paragraphs.map((paragraph, index) => (
                <p key={index} className="type-body text-ink-muted">
                  {paragraph}
                </p>
              ))}
            </div>
          </div>

          <div className="grid gap-4 lg:col-span-5">
            {ABOUT_CONTENT.missionVision.map((item) => (
              <Card key={item.label}>
                <CardHeader>
                  <Badge variant="accent" className="w-fit">
                    {item.label}
                  </Badge>
                  <CardTitle className="pt-1">{item.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed text-ink-muted">{item.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section
        aria-labelledby="about-values-heading"
        className="border-y border-surface-border bg-surface-white py-14 sm:py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl space-y-2">
            <Badge variant="success" icon={ShieldCheck}>
              Engineering Principles
            </Badge>
            <h2 id="about-values-heading" className="type-page-title">
              Values that guide our work
            </h2>
            <p className="type-body text-ink-muted">
              Every project decision is shaped by clarity, honesty, and long-term maintainability.
            </p>
          </div>

          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {ABOUT_CONTENT.values.map((value) => (
              <Card key={value.title} className="h-full bg-surface-canvas/50">
                <CardHeader>
                  <CardTitle className="text-base">{value.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed text-ink-muted">{value.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section
        aria-labelledby="about-disciplines-heading"
        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl space-y-2">
            <Badge variant="neutral" icon={Users}>
              Team Disciplines
            </Badge>
            <h2 id="about-disciplines-heading" className="type-page-title">
              {ABOUT_CONTENT.disciplines.title}
            </h2>
            <p className="type-body text-ink-muted">{ABOUT_CONTENT.disciplines.description}</p>
          </div>
          <Button asChild variant="outline" className="self-start sm:self-auto">
            <Link to="/careers">
              <span>Explore Careers</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>

        <div className="mt-8 grid gap-6 sm:grid-cols-2">
          {ABOUT_CONTENT.disciplines.groups.map((group) => (
            <Card key={group.title}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Compass className="h-4 w-4 text-brand-blue" aria-hidden="true" />
                  <span>{group.title}</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed text-ink-muted">{group.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <CtaBanner
        title={ABOUT_CONTENT.cta.title}
        description={ABOUT_CONTENT.cta.description}
        primaryAction={ABOUT_CONTENT.cta.primaryAction}
        secondaryAction={ABOUT_CONTENT.cta.secondaryAction}
      />
    </div>
  );
}
