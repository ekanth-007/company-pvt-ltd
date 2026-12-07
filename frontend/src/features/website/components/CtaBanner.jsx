import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils/cn';

/**
 * Reusable Blueprint call-to-action sheet for public website pages.
 */
export function CtaBanner({
  title,
  description,
  primaryAction = { label: 'Start an Enquiry', to: '/contact' },
  secondaryAction,
  className,
}) {
  return (
    <section
      aria-label="Enquiry call to action"
      className={cn('mx-auto max-w-7xl px-4 sm:px-6 lg:px-8', className)}
    >
      <div className="home-blueprint__frame flex flex-col justify-between gap-6 border-2 border-[color:var(--bp-rule-dark-strong)] bg-[color:var(--bp-paper)] p-7 text-[color:var(--bp-ink-light)] sm:p-10 lg:flex-row lg:items-center">
        <div className="max-w-2xl space-y-2">
          <h2 className="home-blueprint__section-head text-[color:var(--bp-ink-light)]">
            {title}
          </h2>
          {description ? (
            <p className="text-sm leading-relaxed text-[color:var(--bp-ink-light-muted)] sm:text-base">
              {description}
            </p>
          ) : null}
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-3">
          {primaryAction ? (
            <Link
              to={primaryAction.to}
              className="home-blueprint__btn home-blueprint__btn--primary"
            >
              <span>{primaryAction.label}</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </Link>
          ) : null}

          {secondaryAction ? (
            <Link
              to={secondaryAction.to}
              className="home-blueprint__btn home-blueprint__btn--ghost-light"
            >
              <span>{secondaryAction.label}</span>
            </Link>
          ) : null}
        </div>
      </div>
    </section>
  );
}
