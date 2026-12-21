import { PORTALS, ROLE_LABELS, ROLES } from '@/lib/constants/roles';
import { http } from '@/services/api/http';
import {
  clearTabSessionTokens,
  getTabRefreshToken,
  setTabSessionTokens,
} from '@/services/api/tabSession';

export { ROLE_LABELS };

export const ADMIN_PORTAL_ROLES = Object.freeze([
  ROLES.SUPER_ADMIN,
  ROLES.ADMIN,
  ROLES.SALES_MANAGER,
  ROLES.PROJECT_MANAGER,
  ROLES.DEVELOPER,
]);

export const PORTAL_ALLOWED_ROLES = Object.freeze({
  [PORTALS.ADMIN]: ADMIN_PORTAL_ROLES,
  [PORTALS.EMPLOYEE]: [ROLES.EMPLOYEE],
  [PORTALS.CLIENT]: [ROLES.CLIENT],
});

function readEnvPath(key) {
  const value = import.meta.env?.[key];
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * Read optional authentication endpoints from Vite env.
 * Never invents or defaults to unapproved production API paths.
 */
export function getAuthConfig() {
  const registerEndpoint = readEnvPath('VITE_AUTH_REGISTER_ENDPOINT');
  const signInEndpoint = readEnvPath('VITE_AUTH_SIGNIN_ENDPOINT');
  const signOutEndpoint = readEnvPath('VITE_AUTH_SIGNOUT_ENDPOINT');
  const meEndpoint = readEnvPath('VITE_AUTH_ME_ENDPOINT');
  const forgotPasswordEndpoint = readEnvPath('VITE_AUTH_FORGOT_PASSWORD_ENDPOINT');
  const resetPasswordEndpoint = readEnvPath('VITE_AUTH_RESET_PASSWORD_ENDPOINT');

  return {
    registerEndpoint,
    signInEndpoint,
    signOutEndpoint,
    meEndpoint,
    forgotPasswordEndpoint,
    resetPasswordEndpoint,
    hasRegisterContract: Boolean(registerEndpoint),
    hasSignInContract: Boolean(signInEndpoint),
    hasSessionContract: Boolean(meEndpoint),
    hasSignOutContract: Boolean(signOutEndpoint),
    hasForgotPasswordContract: Boolean(forgotPasswordEndpoint),
    hasResetPasswordContract: Boolean(resetPasswordEndpoint),
  };
}

function createAuthConfigError(actionLabel, envVarName) {
  const error = new Error(
    `${actionLabel} is unavailable because the backend API contract is pending (${envVarName} is not configured). Configure ${envVarName} to enable this workflow.`
  );
  error.status = null;
  error.code = 'AUTH_ENDPOINT_UNCONFIGURED';
  error.fieldErrors = null;
  error.isNetworkError = false;
  error.isUnauthorized = false;
  error.isForbidden = false;
  error.isSessionExpired = false;
  error.isConfigurationError = true;
  return error;
}

/**
 * Normalize backend-returned user profile without storing or returning secrets.
 * @param {unknown} rawPayload
 * @returns {{
 *   id: string|number|null,
 *   name: string,
 *   email: string,
 *   role: string,
 *   roles: string[],
 *   permissions: string[]|undefined,
 *   organizationName: string|null,
 * }|null}
 */
export function normalizeAuthUser(rawPayload) {
  if (!rawPayload || typeof rawPayload !== 'object') {
    return null;
  }

  const candidate =
    rawPayload.user && typeof rawPayload.user === 'object'
      ? rawPayload.user
      : rawPayload.data && typeof rawPayload.data === 'object' && !Array.isArray(rawPayload.data)
        ? rawPayload.data.user && typeof rawPayload.data.user === 'object'
          ? rawPayload.data.user
          : rawPayload.data
        : rawPayload;

  if (!candidate || typeof candidate !== 'object') {
    return null;
  }

  const rawRoles = Array.isArray(candidate.roles)
    ? candidate.roles
        .map((item) =>
          String(item || '')
            .trim()
            .toUpperCase()
        )
        .filter(Boolean)
    : [];
  const primaryRole = String(candidate.role || rawRoles[0] || '')
    .trim()
    .toUpperCase();

  if (!primaryRole && !candidate.email && !candidate.id) {
    return null;
  }

  const roles = primaryRole ? Array.from(new Set([primaryRole, ...rawRoles])) : rawRoles;
  const permissions = Array.isArray(candidate.permissions)
    ? candidate.permissions.map((perm) => String(perm || '').trim()).filter(Boolean)
    : undefined;

  return {
    id: candidate.id ?? candidate.userId ?? null,
    employeeCode: candidate.employeeCode ? String(candidate.employeeCode) : '',
    name: String(candidate.name || candidate.fullName || candidate.email || 'Authenticated User'),
    email: String(candidate.email || ''),
    role: primaryRole,
    roles,
    permissions,
    organizationName:
      typeof candidate.organizationName === 'string' ? candidate.organizationName : null,
  };
}

/**
 * Map a backend-returned user role to its default portal landing path.
 * @param {{ role?: string, roles?: string[] }|null|undefined} user
 * @returns {string}
 */
export function getDefaultRouteForUser(user) {
  const role = String(user?.role || user?.roles?.[0] || '')
    .trim()
    .toUpperCase();

  if (ADMIN_PORTAL_ROLES.includes(role)) {
    return '/admin';
  }
  if (role === ROLES.EMPLOYEE) {
    return '/employee';
  }
  if (role === ROLES.CLIENT) {
    return '/client';
  }
  return '/';
}

/**
 * Determine which portal enum corresponds to a backend user's primary role.
 * @param {{ role?: string, roles?: string[] }|null|undefined} user
 * @returns {string|null}
 */
export function getPortalForUser(user) {
  const route = getDefaultRouteForUser(user);
  if (route === '/admin') return PORTALS.ADMIN;
  if (route === '/employee') return PORTALS.EMPLOYEE;
  if (route === '/client') return PORTALS.CLIENT;
  return null;
}

/**
 * UX-only helper checking whether a backend-confirmed user matches route roles/portals.
 * @param {{ role?: string, roles?: string[] }|null|undefined} user
 * @param {string[]|undefined} allowedRoles
 * @param {string[]|undefined} allowedPortals
 * @returns {boolean}
 */
export function hasAllowedRole(user, allowedRoles, allowedPortals) {
  if (!user) return false;

  const hasRoleFilter = Array.isArray(allowedRoles) && allowedRoles.length > 0;
  const hasPortalFilter = Array.isArray(allowedPortals) && allowedPortals.length > 0;

  if (!hasRoleFilter && !hasPortalFilter) {
    return true;
  }

  const permittedRoles = new Set();
  if (hasRoleFilter) {
    for (const role of allowedRoles) {
      permittedRoles.add(
        String(role || '')
          .trim()
          .toUpperCase()
      );
    }
  }
  if (hasPortalFilter) {
    for (const portal of allowedPortals) {
      const portalRoles = PORTAL_ALLOWED_ROLES[portal] || [];
      for (const role of portalRoles) {
        permittedRoles.add(role);
      }
    }
  }

  const userRoles = Array.isArray(user.roles) && user.roles.length > 0 ? user.roles : [user.role];
  return userRoles.some((role) =>
    permittedRoles.has(
      String(role || '')
        .trim()
        .toUpperCase()
    )
  );
}

/**
 * Fetch the currently authenticated user from the backend session endpoint.
 */
export async function getCurrentUser() {
  const { meEndpoint } = getAuthConfig();

  if (meEndpoint) {
    const response = await http.get(meEndpoint);
    return normalizeAuthUser(response?.data);
  }

  throw createAuthConfigError('Session verification', 'VITE_AUTH_ME_ENDPOINT');
}

/**
 * Sign in via configured backend endpoint.
 * Never logs credentials, passwords, or tokens.
 * @param {{ email: string, password: string }} credentials
 */
export async function signIn(credentials) {
  const { signInEndpoint, meEndpoint } = getAuthConfig();

  if (signInEndpoint) {
    const response = await http.post(signInEndpoint, {
      email: credentials.email,
      password: credentials.password,
    });
    const accessToken =
      typeof response?.data?.accessToken === 'string' ? response.data.accessToken : '';
    const refreshToken =
      typeof response?.data?.refreshToken === 'string' ? response.data.refreshToken : '';
    if (accessToken || refreshToken) {
      setTabSessionTokens({ accessToken, refreshToken });
    }

    let user = normalizeAuthUser(response?.data);

    if (!user && meEndpoint) {
      user = await getCurrentUser();
    }

    if (!user) {
      clearTabSessionTokens();
      const invalidResponseError = new Error(
        'Sign-in succeeded, but no user profile was returned by the backend.'
      );
      invalidResponseError.status = null;
      invalidResponseError.code = 'AUTH_USER_PROFILE_MISSING';
      invalidResponseError.fieldErrors = null;
      invalidResponseError.isNetworkError = false;
      invalidResponseError.isUnauthorized = false;
      invalidResponseError.isForbidden = false;
      invalidResponseError.isSessionExpired = false;
      throw invalidResponseError;
    }

    return {
      user,
      mode: 'api',
      message:
        typeof response?.data?.message === 'string' && response.data.message
          ? response.data.message
          : 'Signed in successfully.',
    };
  }

  throw createAuthConfigError('Sign-in', 'VITE_AUTH_SIGNIN_ENDPOINT');
}

/**
 * Sign out from the current browser tab's backend session without affecting other tabs.
 */
export async function signOut() {
  const { signOutEndpoint } = getAuthConfig();

  if (signOutEndpoint) {
    const refreshToken = getTabRefreshToken();
    try {
      if (refreshToken) {
        await http.post(signOutEndpoint, { refreshToken });
      } else {
        await http.post(signOutEndpoint);
      }
      return { mode: 'api' };
    } finally {
      clearTabSessionTokens();
    }
  }

  clearTabSessionTokens();
  throw createAuthConfigError('Sign-out', 'VITE_AUTH_SIGNOUT_ENDPOINT');
}

/**
 * Request a password reset via configured backend contract.
 * @param {{ email: string }} payload
 */
export async function requestPasswordReset(payload) {
  const { forgotPasswordEndpoint } = getAuthConfig();

  if (forgotPasswordEndpoint) {
    const response = await http.post(forgotPasswordEndpoint, {
      email: payload.email,
    });
    return {
      mode: 'api',
      message:
        typeof response?.data?.message === 'string' && response.data.message
          ? response.data.message
          : 'If an account matches that email, password recovery instructions have been sent.',
    };
  }

  throw createAuthConfigError('Password recovery', 'VITE_AUTH_FORGOT_PASSWORD_ENDPOINT');
}

/**
 * Complete password reset via configured backend contract.
 * @param {{ token: string, password: string, confirmPassword: string }} payload
 */
export async function resetPassword(payload) {
  const { resetPasswordEndpoint } = getAuthConfig();

  if (resetPasswordEndpoint) {
    const response = await http.post(resetPasswordEndpoint, {
      token: payload.token,
      password: payload.password,
      confirmPassword: payload.confirmPassword,
    });
    return {
      mode: 'api',
      message:
        typeof response?.data?.message === 'string' && response.data.message
          ? response.data.message
          : 'Your password has been reset. You can now sign in.',
    };
  }

  throw createAuthConfigError('Password reset', 'VITE_AUTH_RESET_PASSWORD_ENDPOINT');
}

/**
 * Register a new Client Portal account via POST /api/auth/register.
 */
export async function registerClient(payload) {
  const { registerEndpoint } = getAuthConfig();
  const body = {
    name: String(payload?.name || '').trim(),
    email: String(payload?.email || '')
      .trim()
      .toLowerCase(),
    password: String(payload?.password || ''),
    phone: String(payload?.phone || '').trim() || undefined,
    jobTitle: String(payload?.jobTitle || '').trim() || undefined,
  };

  if (registerEndpoint) {
    const response = await http.post(registerEndpoint, body);
    const user = normalizeAuthUser(response?.data);
    return {
      user,
      mode: 'api',
      message: 'Client account created successfully.',
    };
  }

  throw createAuthConfigError('Client registration', 'VITE_AUTH_REGISTER_ENDPOINT');
}
