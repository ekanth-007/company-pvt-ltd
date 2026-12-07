import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { buttonVariants } from '@/components/ui/buttonVariants';
import { cn } from '@/lib/utils/cn';

const Button = React.forwardRef(
  ({ className, variant, size, asChild = false, type = 'button', ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        ref={ref}
        type={asChild ? undefined : type}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';

const IconButton = React.forwardRef(
  ({ className, variant = 'ghost', size = 'icon', 'aria-label': ariaLabel, ...props }, ref) => {
    return (
      <Button
        ref={ref}
        variant={variant}
        size={size}
        aria-label={ariaLabel}
        className={cn('shrink-0', className)}
        {...props}
      />
    );
  }
);
IconButton.displayName = 'IconButton';

export { Button, IconButton };
