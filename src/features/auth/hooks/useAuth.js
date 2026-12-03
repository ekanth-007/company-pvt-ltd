import * as React from 'react';
import { AuthContext } from '@/features/auth/providers/AuthProvider';

/**
 * Access current authentication state and actions from AuthProvider.
 * Throws if used outside AuthProvider.
 */
export function useAuth() {
  const context = React.useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }
  return context;
}

/**
 * Optional auth context accessor for fallback/shared components that may render
 * outside AuthProvider (e.g., standalone route-fallback tests).
 */
export function useOptionalAuth() {
  return React.useContext(AuthContext);
}
