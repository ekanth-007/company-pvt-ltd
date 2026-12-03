import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Breadcrumbs } from '@/components/navigation/Breadcrumbs';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils/cn';

/**
 * Reusable responsive hero section for public website pages.
 * Follows DESIGN.md palette tokens and maintains accessible contrast.
 */
export function PageHero({
  eyebrow,
  title,
  description,
  breadcrumbs,
  primaryAction,
  secondaryAction,
  highlights,
  children,
  className,
}) {
  return (
    <section
      aria-labelledby="page-hero-title"
      className={cn('mx-auto max-w-7xl px-4 pt-6 sm:px-6 sm:pt-10 lg:px-8', className)}
    >
      {breadcrumbs?.length ? <Breadcrumbs items={breadcrumbs} className="mb-4" /> : null}

      <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-navy-950 via-navy-800 to-brand-blue p-6 text-white shadow-elevated sm:p-10 lg:p-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-brand-cyan/15 blur-3xl"
        />

        <div className="relative z-10 max-w-3xl space-y-4">
          {eyebrow ? (
            <Badge
              variant="accent"
              className="border-white/25 bg-white/10 text-white backdrop-blur-sm"
            >
              {eyebrow}
            </Badge>
          ) : null}

          <h1
            id="page-hero-title"
            className="text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl"
          >
            {title}
          </h1>

          {description ? (
            <p className="max-w-2xl text-base leading-relaxed text-slate-200 sm:text-lg">
              {description}
            </p>
          ) : null}

          {primaryAction || secondaryAction ? (
            <div className="flex flex-wrap items-center gap-3 pt-2">
              {primaryAction ? (
                <Button asChild variant="teal" size="lg">
                  <Link to={primaryAction.to}>
                    <span>{primaryAction.label}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
              ) : null}

              {secondaryAction ? (
                <Button
                  asChild
                  variant="outline"
                  size="lg"
                  className="border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white"
                >
                  <Link to={secondaryAction.to}>{secondaryAction.label}</Link>
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>

        {highlights?.length ? (
          <dl className="relative z-10 mt-8 grid gap-4 border-t border-white/15 pt-6 sm:grid-cols-3">
            {highlights.map((item) => (
              <div key={item.label} className="space-y-1">
                <dt className="text-xs font-semibold uppercase tracking-wider text-brand-cyan">
                  {item.label}
                </dt>
                <dd className="text-sm font-medium text-slate-100">{item.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}

        {children ? <div className="relative z-10 mt-6">{children}</div> : null}
      </div>
    </section>
  );
}
