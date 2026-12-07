import { ErrorBoundary } from '@/components/feedback/ErrorBoundary';
import { ToastProvider } from '@/components/feedback/ToastProvider';
import { QueryProvider } from '@/app/providers/QueryProvider';
import { AuthProvider } from '@/features/auth/providers/AuthProvider';

export function AppProviders({ children, queryClient, onNavigate }) {
  return (
    <ErrorBoundary>
      <QueryProvider client={queryClient}>
        <ToastProvider>
          <AuthProvider onNavigate={onNavigate}>{children}</AuthProvider>
        </ToastProvider>
      </QueryProvider>
    </ErrorBoundary>
  );
}
