import * as React from 'react';
import { AuthContext } from '@/features/auth/providers/AuthProvider';
import { ROLES } from '@/lib/constants/roles';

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

/**
 * Frontend usability check for Super Admin controls.
 * Spring Boot backend strictly enforces `@PreAuthorize("hasAuthority('*')")`.
 */
export function isSuperAdminUser(user) {
  if (!user) return false;
  if (String(user.role || '').toUpperCase() === ROLES.SUPER_ADMIN) return true;
  if (Array.isArray(user.roles) && user.roles.some((r) => String(r).toUpperCase() === ROLES.SUPER_ADMIN)) {
    return true;
  }
  if (Array.isArray(user.permissions) && user.permissions.includes('*')) {
    return true;
  }
  return false;
}

export function useIsSuperAdmin() {
  const auth = useOptionalAuth();
  return isSuperAdminUser(auth?.user);
}
