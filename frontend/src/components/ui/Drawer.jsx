import * as React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils/cn';

const Drawer = DialogPrimitive.Root;
const DrawerTrigger = DialogPrimitive.Trigger;
const DrawerClose = DialogPrimitive.Close;

const drawerSideClasses = {
  left: 'bp-anim-drawer-left inset-y-0 left-0 h-full w-80 max-w-[85vw] border-r',
  right: 'bp-anim-drawer-right inset-y-0 right-0 h-full w-80 max-w-[85vw] border-l',
};

const DrawerContent = React.forwardRef(
  ({ side = 'left', className, children, closeLabel = 'Close navigation', ...props }, ref) => (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="bp-anim-fade fixed inset-0 z-50 bg-navy-950/60 backdrop-blur-[1px]" />
      <DialogPrimitive.Content
        ref={ref}
        className={cn(
          'fixed z-50 flex flex-col border-surface-border bg-surface-white shadow-elevated focus:outline-none',
          drawerSideClasses[side] || drawerSideClasses.left,
          className
        )}
        {...props}
      >
        <DialogPrimitive.Close
          aria-label={closeLabel}
          className="absolute right-2.5 top-2.5 inline-flex h-10 w-10 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-canvas hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </DialogPrimitive.Close>
        {children}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  )
);
DrawerContent.displayName = 'DrawerContent';

function DrawerHeader({ className, ...props }) {
  return <div className={cn('border-b border-surface-border px-5 py-4', className)} {...props} />;
}

const DrawerTitle = React.forwardRef(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn('text-base font-semibold text-navy-950', className)}
    {...props}
  />
));
DrawerTitle.displayName = 'DrawerTitle';

const DrawerDescription = React.forwardRef(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn('text-xs text-ink-muted', className)}
    {...props}
  />
));
DrawerDescription.displayName = 'DrawerDescription';

export {
  Drawer,
  DrawerTrigger,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
};
