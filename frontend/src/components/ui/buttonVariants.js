import { cva } from 'class-variance-authority';

export const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-none text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-55',
  {
    variants: {
      variant: {
        primary: 'border border-brand-blue bg-brand-blue text-white hover:border-navy-800 hover:bg-navy-800',
        secondary: 'border border-navy-950 bg-navy-950 text-white hover:border-navy-800 hover:bg-navy-800',
        teal: 'border border-brand-teal bg-brand-teal text-white hover:border-navy-800 hover:bg-navy-800',
        outline:
          'border border-surface-border bg-surface-white text-ink-primary hover:border-navy-800/40 hover:bg-surface-canvas',
        ghost: 'border border-transparent text-ink-primary hover:border-surface-border hover:bg-surface-canvas',
        danger: 'border border-red-600 bg-red-600 text-white hover:border-red-700 hover:bg-red-700',
      },
      size: {
        sm: 'h-8 px-3 text-xs',
        md: 'h-10 px-4 py-2',
        lg: 'h-11 px-6 text-base',
        icon: 'h-10 w-10',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
);
