import { useOptionalAuth } from '@/features/auth/hooks/useAuth';

/**
 * Connects a structural dashboard page component to the current AuthProvider session.
 */
export function ConnectedDashboard({ Component }) {
  const auth = useOptionalAuth();
  return <Component user={auth?.user ?? null} isLoading={Boolean(auth?.isBootstrapping)} />;
}
