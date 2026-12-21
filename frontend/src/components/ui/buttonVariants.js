import { cva } from 'class-variance-authority';

export const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-[transform,background-color,border-color,color,box-shadow] duration-200 ease-out active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-55',
  {
    variants: {
      variant: {
        primary:
          'border border-brand-cyan bg-brand-cyan text-navy-950 hover:-translate-y-0.5 hover:border-brand-cyan hover:bg-[color:var(--color-accent-hover)] hover:shadow-soft',
        secondary:
          'border border-navy-950 bg-navy-950 text-white hover:-translate-y-0.5 hover:border-navy-800 hover:bg-navy-800 hover:shadow-soft',
        teal: 'border border-brand-teal bg-brand-teal text-white hover:-translate-y-0.5 hover:border-navy-800 hover:bg-navy-800 hover:shadow-soft',
        outline:
          'border border-surface-border bg-surface-white text-ink-primary hover:-translate-y-0.5 hover:border-navy-800/45 hover:bg-surface-canvas hover:shadow-soft',
        ghost:
          'border border-transparent text-ink-primary hover:border-surface-border hover:bg-surface-canvas',
        danger:
          'border border-red-600 bg-red-600 text-white hover:-translate-y-0.5 hover:border-red-700 hover:bg-red-700 hover:shadow-soft',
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
