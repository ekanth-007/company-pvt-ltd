import * as React from 'react';
import { AlertCircle, CheckCircle2, Info, TriangleAlert, X } from 'lucide-react';
import { cn } from '@/lib/utils/cn';

const ToastContext = React.createContext(null);

const toastToneStyles = {
  info: 'border-brand-blue/30 bg-surface-white text-ink-primary',
  success: 'border-brand-teal/40 bg-surface-white text-ink-primary',
  warning: 'border-amber-300 bg-amber-50 text-amber-950',
  error: 'border-red-300 bg-red-50 text-red-950',
};

const toastIcons = {
  info: Info,
  success: CheckCircle2,
  warning: TriangleAlert,
  error: AlertCircle,
};

let nextToastId = 1;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = React.useState([]);

  const dismiss = React.useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const toast = React.useCallback(
    ({ title, description, variant = 'info', duration = 5000 }) => {
      const id = `toast-${nextToastId++}`;
      setToasts((prev) => [...prev, { id, title, description, variant }]);
      if (duration > 0) {
        window.setTimeout(() => {
          dismiss(id);
        }, duration);
      }
      return id;
    },
    [dismiss]
  );

  const success = React.useCallback(
    (input, description) =>
      typeof input === 'string'
        ? toast({ title: input, description, variant: 'success' })
        : toast({ ...(input || {}), variant: 'success' }),
    [toast]
  );

  const error = React.useCallback(
    (input, description) =>
      typeof input === 'string'
        ? toast({ title: input, description, variant: 'error' })
        : toast({ ...(input || {}), variant: 'error' }),
    [toast]
  );

  const warning = React.useCallback(
    (input, description) =>
      typeof input === 'string'
        ? toast({ title: input, description, variant: 'warning' })
        : toast({ ...(input || {}), variant: 'warning' }),
    [toast]
  );

  const value = React.useMemo(
    () => ({ toast, success, error, warning, dismiss, toasts }),
    [toast, success, error, warning, dismiss, toasts]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
      >
        {toasts.map((item) => {
          const Icon = toastIcons[item.variant] || Info;
          return (
            <div
              key={item.id}
              role={item.variant === 'error' ? 'alert' : 'status'}
              className={cn(
                'bp-anim-toast pointer-events-auto flex items-start gap-3 rounded-lg border p-4 shadow-elevated',
                toastToneStyles[item.variant] || toastToneStyles.info
              )}
            >
              <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div className="min-w-0 flex-1 space-y-0.5">
                {item.title ? <p className="text-sm font-semibold">{item.title}</p> : null}
                {item.description ? (
                  <p className="text-xs leading-relaxed text-ink-muted">{item.description}</p>
                ) : null}
              </div>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => dismiss(item.id)}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-canvas hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
  const ctx = React.useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useOptionalToast() {
  return React.useContext(ToastContext);
}
