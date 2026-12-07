import { AlertCircle, CheckCircle2, Info, TriangleAlert } from 'lucide-react';
import { cva } from 'class-variance-authority';
import { cn } from '@/lib/utils/cn';

const alertVariants = cva('flex items-start gap-3 rounded-none border px-4 py-3 text-sm', {
  variants: {
    variant: {
      info: 'border-brand-blue/25 bg-brand-blue/5 text-navy-950',
      success: 'border-brand-teal/30 bg-brand-teal/10 text-teal-950',
      warning: 'border-amber-300 bg-amber-50 text-amber-950',
      error: 'border-red-300 bg-red-50 text-red-950',
    },
  },
  defaultVariants: {
    variant: 'info',
  },
});

const variantIcons = {
  info: Info,
  success: CheckCircle2,
  warning: TriangleAlert,
  error: AlertCircle,
};

/**
 * Accessible alert banner with semantic icon and status/alert role.
 */
export function Alert({ variant = 'info', title, children, action, className }) {
  const Icon = variantIcons[variant] || Info;
  const role = variant === 'error' || variant === 'warning' ? 'alert' : 'status';

  return (
    <div role={role} className={cn(alertVariants({ variant }), className)}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1 space-y-1">
        {title ? <p className="font-semibold">{title}</p> : null}
        {children ? <div className="text-sm leading-relaxed">{children}</div> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
