import { ErrorBoundary } from '@/components/feedback/ErrorBoundary';
import { ToastProvider } from '@/components/feedback/ToastProvider';
import { QueryProvider } from '@/app/providers/QueryProvider';

export function AppProviders({ children, queryClient }) {
  return (
    <ErrorBoundary>
      <QueryProvider client={queryClient}>
        <ToastProvider>{children}</ToastProvider>
      </QueryProvider>
    </ErrorBoundary>
  );
}
