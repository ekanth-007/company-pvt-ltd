import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils/cn';

/**
 * Reusable enquiry call-to-action banner for public website pages.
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
      <div className="flex flex-col justify-between gap-6 rounded-xl border border-navy-800/20 bg-navy-950 p-6 text-white shadow-elevated sm:p-10 lg:flex-row lg:items-center">
        <div className="max-w-2xl space-y-2">
          <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">{title}</h2>
          {description ? (
            <p className="text-sm leading-relaxed text-slate-200 sm:text-base">{description}</p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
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
      </div>
    </section>
  );
}
