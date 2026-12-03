import { cva } from 'class-variance-authority';

export const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        primary: 'bg-brand-blue text-white hover:bg-navy-800 shadow-sm',
        secondary: 'bg-navy-950 text-white hover:bg-navy-800 shadow-sm',
        teal: 'bg-brand-teal text-white hover:bg-navy-800 shadow-sm',
        outline:
          'border border-surface-border bg-surface-white text-ink-primary hover:bg-surface-canvas',
        ghost: 'text-ink-primary hover:bg-surface-canvas',
        danger: 'bg-red-600 text-white hover:bg-red-700 shadow-sm',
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
