import { cva } from 'class-variance-authority';
import { cn } from '@/lib/utils/cn';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium',
  {
    variants: {
      variant: {
        neutral: 'border-surface-border bg-surface-canvas text-ink-primary',
        info: 'border-brand-blue/25 bg-brand-blue/10 text-navy-800',
        accent: 'border-brand-cyan/30 bg-brand-cyan/10 text-navy-950',
        success: 'border-brand-teal/30 bg-brand-teal/10 text-teal-900',
        warning: 'border-amber-300 bg-amber-50 text-amber-900',
        danger: 'border-red-300 bg-red-50 text-red-900',
        internal: 'border-navy-800/30 bg-navy-950 text-white',
      },
    },
    defaultVariants: {
      variant: 'neutral',
    },
  }
);

/**
 * Accessible status badge. Always includes explicit text label; optional icon complements color.
 */
export function Badge({ className, variant, icon: Icon, children, ...props }) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props}>
      {Icon ? <Icon className="h-3 w-3 shrink-0" aria-hidden="true" /> : null}
      <span>{children}</span>
    </span>
  );
}
