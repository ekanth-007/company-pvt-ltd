import { PORTALS, ROLES } from '@/lib/constants/roles';
import { http } from '@/services/api/http';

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

export const ROLE_LABELS = Object.freeze({
  [ROLES.SUPER_ADMIN]: 'Super Admin',
  [ROLES.ADMIN]: 'Admin',
  [ROLES.SALES_MANAGER]: 'Sales Manager',
  [ROLES.PROJECT_MANAGER]: 'Project Manager',
  [ROLES.DEVELOPER]: 'Developer',
  [ROLES.EMPLOYEE]: 'Employee',
  [ROLES.CLIENT]: 'Client',
});

export const DEV_MOCK_SESSION_LABEL = 'Development Mock Session — Do not use in production';

/**
 * Local development mock presets used ONLY when VITE_ENABLE_DEV_MOCKS === 'true'.
 * Never used in production or treated as an authorization boundary.
 */
export const DEV_MOCK_PRESETS = Object.freeze([
  {
    role: ROLES.SUPER_ADMIN,
    email: 'superadmin@friendship.local',
    name: 'Dev Super Admin',
    permissions: ['*'],
  },
  {
    role: ROLES.ADMIN,
    email: 'admin@friendship.local',
    name: 'Dev Admin',
    permissions: ['admin:access'],
  },
  {
    role: ROLES.SALES_MANAGER,
    email: 'sales@friendship.local',
    name: 'Dev Sales Manager',
    permissions: ['crm:read', 'crm:write', 'quotations:write'],
  },
  {
    role: ROLES.PROJECT_MANAGER,
    email: 'pm@friendship.local',
    name: 'Dev Project Manager',
    permissions: ['projects:read', 'projects:write', 'tasks:write'],
  },
  {
    role: ROLES.DEVELOPER,
    email: 'developer@friendship.local',
    name: 'Dev Developer',
    permissions: ['projects:read', 'tasks:read', 'tasks:write'],
  },
  {
    role: ROLES.EMPLOYEE,
    email: 'employee@friendship.local',
    name: 'Dev Employee',
    permissions: ['employee:access', 'tasks:read'],
  },
  {
    role: ROLES.CLIENT,
    email: 'client@friendship.local',
    name: 'Dev Client',
    permissions: ['client:access'],
  },
]);

/**
 * In-memory dev-mock session only. Never persisted to localStorage so local
 * storage role values are never used as authentication/authorization authority.
 */
let devMockSessionUser = null;

export function resetDevMockSession() {
  devMockSessionUser = null;
}

function readEnvPath(key) {
  const value = import.meta.env?.[key];
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * Read optional authentication endpoints and explicit dev-mock opt-in from Vite env.
 * Never invents or defaults to unapproved production API paths.
 */
export function getAuthConfig() {
  const signInEndpoint = readEnvPath('VITE_AUTH_SIGNIN_ENDPOINT');
  const signOutEndpoint = readEnvPath('VITE_AUTH_SIGNOUT_ENDPOINT');
  const meEndpoint = readEnvPath('VITE_AUTH_ME_ENDPOINT');
  const forgotPasswordEndpoint = readEnvPath('VITE_AUTH_FORGOT_PASSWORD_ENDPOINT');
  const resetPasswordEndpoint = readEnvPath('VITE_AUTH_RESET_PASSWORD_ENDPOINT');
  const enableDevMocks =
    String(import.meta.env?.VITE_ENABLE_DEV_MOCKS || '')
      .trim()
      .toLowerCase() === 'true';

  return {
    signInEndpoint,
    signOutEndpoint,
    meEndpoint,
    forgotPasswordEndpoint,
    resetPasswordEndpoint,
    enableDevMocks,
    hasSignInContract: Boolean(signInEndpoint),
    hasSessionContract: Boolean(meEndpoint),
    hasSignOutContract: Boolean(signOutEndpoint),
    hasForgotPasswordContract: Boolean(forgotPasswordEndpoint),
    hasResetPasswordContract: Boolean(resetPasswordEndpoint),
  };
}

function createAuthConfigError(actionLabel, envVarName) {
  const error = new Error(
    `${actionLabel} is unavailable because the backend API contract is pending (${envVarName} is not configured). Configure ${envVarName} or set VITE_ENABLE_DEV_MOCKS=true for local development.`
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
 *   permissions: string[],
 *   organizationName: string|null,
 *   isDevMock: boolean,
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
    name: String(candidate.name || candidate.fullName || candidate.email || 'Authenticated User'),
    email: String(candidate.email || ''),
    role: primaryRole,
    roles,
    permissions,
    organizationName:
      typeof candidate.organizationName === 'string' ? candidate.organizationName : null,
    isDevMock: Boolean(candidate.isDevMock),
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
  const { meEndpoint, enableDevMocks } = getAuthConfig();

  if (meEndpoint) {
    const response = await http.get(meEndpoint);
    return normalizeAuthUser(response?.data);
  }

  if (enableDevMocks) {
    return devMockSessionUser;
  }

  throw createAuthConfigError('Session verification', 'VITE_AUTH_ME_ENDPOINT');
}

/**
 * Sign in via configured backend endpoint or explicit local development mock mode.
 * Never logs credentials, passwords, or tokens.
 * @param {{ email: string, password: string, devRole?: string }} credentials
 */
export async function signIn(credentials) {
  const { signInEndpoint, meEndpoint, enableDevMocks } = getAuthConfig();

  if (signInEndpoint) {
    const response = await http.post(signInEndpoint, {
      email: credentials.email,
      password: credentials.password,
    });
    let user = normalizeAuthUser(response?.data);

    if (!user && meEndpoint) {
      user = await getCurrentUser();
    }

    if (!user) {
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
      isDevMock: false,
      message:
        typeof response?.data?.message === 'string' && response.data.message
          ? response.data.message
          : 'Signed in successfully.',
    };
  }

  if (enableDevMocks) {
    const normalizedEmail = String(credentials.email || '')
      .trim()
      .toLowerCase();
    const requestedRole = String(credentials.devRole || '')
      .trim()
      .toUpperCase();

    const matchedPreset =
      DEV_MOCK_PRESETS.find((preset) => preset.role === requestedRole) ||
      DEV_MOCK_PRESETS.find((preset) => preset.email.toLowerCase() === normalizedEmail) ||
      DEV_MOCK_PRESETS.find((preset) => preset.role === ROLES.ADMIN);

    const mockUser = {
      id: `dev-mock-${matchedPreset.role.toLowerCase()}`,
      name: matchedPreset.name,
      email: credentials.email.trim() || matchedPreset.email,
      role: matchedPreset.role,
      roles: [matchedPreset.role],
      permissions: [...matchedPreset.permissions],
      organizationName: 'Friendship (Dev Mock)',
      isDevMock: true,
    };

    devMockSessionUser = mockUser;

    return {
      user: mockUser,
      mode: 'dev-mock',
      isDevMock: true,
      message: DEV_MOCK_SESSION_LABEL,
    };
  }

  throw createAuthConfigError('Sign-in', 'VITE_AUTH_SIGNIN_ENDPOINT');
}

/**
 * Sign out from the backend session or clear the local development mock session.
 */
export async function signOut() {
  const { signOutEndpoint, enableDevMocks } = getAuthConfig();

  if (signOutEndpoint) {
    await http.post(signOutEndpoint);
    devMockSessionUser = null;
    return { mode: 'api', isDevMock: false };
  }

  if (enableDevMocks) {
    devMockSessionUser = null;
    return { mode: 'dev-mock', isDevMock: true };
  }

  throw createAuthConfigError('Sign-out', 'VITE_AUTH_SIGNOUT_ENDPOINT');
}

/**
 * Request a password reset via configured backend contract or explicit dev mock.
 * @param {{ email: string }} payload
 */
export async function requestPasswordReset(payload) {
  const { forgotPasswordEndpoint, enableDevMocks } = getAuthConfig();

  if (forgotPasswordEndpoint) {
    const response = await http.post(forgotPasswordEndpoint, {
      email: payload.email,
    });
    return {
      mode: 'api',
      isDevMock: false,
      message:
        typeof response?.data?.message === 'string' && response.data.message
          ? response.data.message
          : 'If an account matches that email, password recovery instructions have been sent.',
    };
  }

  if (enableDevMocks) {
    return {
      mode: 'dev-mock',
      isDevMock: true,
      message: `${DEV_MOCK_SESSION_LABEL}: password recovery request simulated locally.`,
    };
  }

  throw createAuthConfigError('Password recovery', 'VITE_AUTH_FORGOT_PASSWORD_ENDPOINT');
}

/**
 * Complete password reset via configured backend contract or explicit dev mock.
 * @param {{ token: string, password: string, confirmPassword: string }} payload
 */
export async function resetPassword(payload) {
  const { resetPasswordEndpoint, enableDevMocks } = getAuthConfig();

  if (resetPasswordEndpoint) {
    const response = await http.post(resetPasswordEndpoint, {
      token: payload.token,
      password: payload.password,
      confirmPassword: payload.confirmPassword,
    });
    return {
      mode: 'api',
      isDevMock: false,
      message:
        typeof response?.data?.message === 'string' && response.data.message
          ? response.data.message
          : 'Your password has been reset. You can now sign in.',
    };
  }

  if (enableDevMocks) {
    return {
      mode: 'dev-mock',
      isDevMock: true,
      message: `${DEV_MOCK_SESSION_LABEL}: password reset simulated locally.`,
    };
  }

  throw createAuthConfigError('Password reset', 'VITE_AUTH_RESET_PASSWORD_ENDPOINT');
}
