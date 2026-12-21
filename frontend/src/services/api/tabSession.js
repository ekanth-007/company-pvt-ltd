const TAB_SESSION_STORAGE_KEY = 'friendship.tab.auth.session';

export const AUTH_MODE_HEADER = 'X-Auth-Mode';
export const AUTH_MODE_TAB = 'tab';

let memorySession = {
  accessToken: '',
  refreshToken: '',
};

function getSafeSessionStorage() {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      return window.sessionStorage;
    }
  } catch {
    // Ignore storage access errors in restricted contexts and fall back to tab-local memory.
  }
  return null;
}

function readTabSession() {
  const storage = getSafeSessionStorage();
  if (!storage) {
    return memorySession;
  }

  try {
    const raw = storage.getItem(TAB_SESSION_STORAGE_KEY);
    if (!raw) {
      return { accessToken: '', refreshToken: '' };
    }
    const parsed = JSON.parse(raw);
    return {
      accessToken: typeof parsed?.accessToken === 'string' ? parsed.accessToken.trim() : '',
      refreshToken: typeof parsed?.refreshToken === 'string' ? parsed.refreshToken.trim() : '',
    };
  } catch {
    return memorySession;
  }
}

export function getTabAccessToken() {
  return readTabSession().accessToken || '';
}

export function getTabRefreshToken() {
  return readTabSession().refreshToken || '';
}

export function hasTabSessionTokens() {
  const session = readTabSession();
  return Boolean(session.accessToken || session.refreshToken);
}

/**
 * Persist only tab-scoped bearer/refresh tokens in window.sessionStorage.
 * User profile, roles, and permissions are never persisted client-side.
 */
export function setTabSessionTokens({ accessToken, refreshToken } = {}) {
  const next = {
    accessToken: typeof accessToken === 'string' ? accessToken.trim() : '',
    refreshToken: typeof refreshToken === 'string' ? refreshToken.trim() : '',
  };

  if (!next.accessToken && !next.refreshToken) {
    clearTabSessionTokens();
    return;
  }

  memorySession = next;
  const storage = getSafeSessionStorage();
  if (storage) {
    try {
      storage.setItem(TAB_SESSION_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Keep tab-local memory fallback if sessionStorage quota/security fails.
    }
  }
}

export function clearTabSessionTokens() {
  memorySession = { accessToken: '', refreshToken: '' };
  const storage = getSafeSessionStorage();
  if (storage) {
    try {
      storage.removeItem(TAB_SESSION_STORAGE_KEY);
    } catch {
      // Ignore storage removal errors.
    }
  }
}
