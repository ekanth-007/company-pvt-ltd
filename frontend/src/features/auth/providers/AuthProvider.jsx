import * as React from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useInRouterContext, useNavigate } from 'react-router-dom';
import {
  getCurrentUser,
  signIn as signInRequest,
  signOut as signOutRequest,
} from '@/features/auth/services/authService';
import { queryKeys } from '@/lib/constants/queryKeys';
import { configureHttpHandlers } from '@/services/api/http';
import { clearTabSessionTokens } from '@/services/api/tabSession';

// eslint-disable-next-line react-refresh/only-export-components
export const AuthContext = React.createContext(null);

function RouterNavigateRegistrar({ navigateRef }) {
  const navigate = useNavigate();

  React.useEffect(() => {
    navigateRef.current = navigate;
    return () => {
      navigateRef.current = null;
    };
  }, [navigate, navigateRef]);

  return null;
}

/**
 * Provides backend-authoritative session state, bootstrap loading status,
 * sign-in/sign-out actions, and global 401/SESSION_EXPIRED/403 HTTP integration.
 */
export function AuthProvider({ children, onNavigate }) {
  const queryClient = useQueryClient();
  const inRouter = useInRouterContext();
  const routerNavigateRef = React.useRef(null);
  const onNavigateRef = React.useRef(onNavigate);
  onNavigateRef.current = onNavigate;

  const [user, setUser] = React.useState(null);
  const [isBootstrapping, setIsBootstrapping] = React.useState(true);
  const [sessionExpired, setSessionExpired] = React.useState(false);
  const [bootstrapError, setBootstrapError] = React.useState(null);
  const [forbiddenError, setForbiddenError] = React.useState(null);

  const isBootstrappingRef = React.useRef(true);

  const navigateTo = React.useCallback((path, options) => {
    const handler = onNavigateRef.current || routerNavigateRef.current;
    if (typeof handler === 'function') {
      handler(path, options);
    }
  }, []);

  const clearProtectedCaches = React.useCallback(() => {
    queryClient.clear();
    queryClient.setQueryData(queryKeys.auth.session(), null);
  }, [queryClient]);

  const refreshSession = React.useCallback(async () => {
    try {
      const currentUser = await getCurrentUser();
      setUser(currentUser);
      setSessionExpired(false);
      setBootstrapError(null);
      setForbiddenError(null);
      queryClient.setQueryData(queryKeys.auth.session(), currentUser);
      return currentUser;
    } catch (error) {
      if (error?.isSessionExpired) {
        clearTabSessionTokens();
        setUser(null);
        setSessionExpired(true);
        setBootstrapError(null);
        clearProtectedCaches();
        return null;
      }

      if (error?.isUnauthorized || error?.isConfigurationError) {
        clearTabSessionTokens();
        setUser(null);
        setSessionExpired(false);
        setBootstrapError(null);
        clearProtectedCaches();
        return null;
      }

      setUser(null);
      setBootstrapError(error);
      clearProtectedCaches();
      return null;
    }
  }, [clearProtectedCaches, queryClient]);

  React.useEffect(() => {
    configureHttpHandlers({
      onSessionExpired: () => {
        clearTabSessionTokens();
        setUser(null);
        setSessionExpired(true);
        setForbiddenError(null);
        clearProtectedCaches();
        if (!isBootstrappingRef.current) {
          navigateTo('/session-expired', { replace: true });
        }
      },
      onUnauthorized: () => {
        clearTabSessionTokens();
        setUser(null);
        setSessionExpired(false);
        setForbiddenError(null);
        clearProtectedCaches();
        if (!isBootstrappingRef.current) {
          navigateTo('/auth/sign-in', { replace: true });
        }
      },
      onForbidden: (error) => {
        setForbiddenError(error || null);
        navigateTo('/unauthorized');
      },
    });

    return () => {
      configureHttpHandlers({});
    };
  }, [clearProtectedCaches, navigateTo]);

  React.useEffect(() => {
    let active = true;
    isBootstrappingRef.current = true;
    setIsBootstrapping(true);

    getCurrentUser()
      .then((currentUser) => {
        if (!active) return;
        setUser(currentUser);
        setSessionExpired(false);
        setBootstrapError(null);
        queryClient.setQueryData(queryKeys.auth.session(), currentUser);
      })
      .catch((error) => {
        if (!active) return;
        clearProtectedCaches();

        if (error?.isSessionExpired) {
          clearTabSessionTokens();
          setUser(null);
          setSessionExpired(true);
          setBootstrapError(null);
          return;
        }

        if (error?.isUnauthorized || error?.isConfigurationError) {
          clearTabSessionTokens();
          setUser(null);
          setSessionExpired(false);
          setBootstrapError(null);
          return;
        }

        setUser(null);
        setBootstrapError(error);
      })
      .finally(() => {
        if (!active) return;
        isBootstrappingRef.current = false;
        setIsBootstrapping(false);
      });

    return () => {
      active = false;
    };
  }, [clearProtectedCaches, queryClient]);

  const signIn = React.useCallback(
    async (credentials) => {
      const result = await signInRequest(credentials);
      clearProtectedCaches();
      setUser(result.user);
      setSessionExpired(false);
      setBootstrapError(null);
      setForbiddenError(null);
      queryClient.setQueryData(queryKeys.auth.session(), result.user);
      return result;
    },
    [clearProtectedCaches, queryClient]
  );

  const signOut = React.useCallback(async () => {
    try {
      const result = await signOutRequest();
      return result;
    } catch (error) {
      if (!error?.isUnauthorized && !error?.isSessionExpired) {
        throw error;
      }
      return { mode: 'cleared' };
    } finally {
      clearTabSessionTokens();
      setUser(null);
      setSessionExpired(false);
      setBootstrapError(null);
      setForbiddenError(null);
      clearProtectedCaches();
    }
  }, [clearProtectedCaches]);

  const clearAuthNotices = React.useCallback(() => {
    setSessionExpired(false);
    setBootstrapError(null);
    setForbiddenError(null);
  }, []);

  const value = React.useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isBootstrapping,
      sessionExpired,
      bootstrapError,
      forbiddenError,
      signIn,
      signOut,
      refreshSession,
      clearAuthNotices,
    }),
    [
      user,
      isBootstrapping,
      sessionExpired,
      bootstrapError,
      forbiddenError,
      signIn,
      signOut,
      refreshSession,
      clearAuthNotices,
    ]
  );

  return (
    <AuthContext.Provider value={value}>
      {inRouter ? <RouterNavigateRegistrar navigateRef={routerNavigateRef} /> : null}
      {children}
    </AuthContext.Provider>
  );
}
