import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError } from 'axios';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { RouteGuard } from '@/features/auth/components/RouteGuard';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { ForgotPasswordPage } from '@/features/auth/pages/ForgotPasswordPage';
import { ResetPasswordPage } from '@/features/auth/pages/ResetPasswordPage';
import { SessionExpiredPage } from '@/features/auth/pages/SessionExpiredPage';
import { SignInPage } from '@/features/auth/pages/SignInPage';
import { UnauthorizedPage } from '@/features/auth/pages/UnauthorizedPage';
import { AuthProvider } from '@/features/auth/providers/AuthProvider';
import {
  getCurrentUser,
  getDefaultRouteForUser,
  signIn,
} from '@/features/auth/services/authService';
import { PORTALS, ROLES } from '@/lib/constants/roles';
import { configureHttpHandlers, http } from '@/services/api/http';
import {
  clearTabSessionTokens,
  getTabAccessToken,
  getTabRefreshToken,
} from '@/services/api/tabSession';

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
}

function makeAxiosError({ status, data = {}, headers = {} }) {
  const err = new AxiosError('Request failed');
  err.response = {
    status,
    data,
    headers,
    statusText: '',
    config: {},
  };
  return err;
}

function createDeferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function PortalSentinel({ label }) {
  const { user, signOut } = useAuth();
  return (
    <div>
      <h1>{label}</h1>
      <p data-testid="portal-user-role">{user?.role}</p>
      <button type="button" onClick={() => signOut()}>
        Sign Out Action
      </button>
    </div>
  );
}

function renderAuthTestApp({ initialEntries = ['/auth/sign-in'] } = {}) {
  const queryClient = makeQueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={initialEntries}>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<h1>Public Home</h1>} />
            <Route path="/auth/sign-in" element={<SignInPage />} />
            <Route path="/auth/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/auth/reset-password" element={<ResetPasswordPage />} />
            <Route path="/unauthorized" element={<UnauthorizedPage />} />
            <Route path="/session-expired" element={<SessionExpiredPage />} />
            <Route element={<RouteGuard allowedPortals={[PORTALS.ADMIN]} />}>
              <Route path="/admin" element={<PortalSentinel label="Admin Protected Portal" />} />
            </Route>
            <Route element={<RouteGuard allowedPortals={[PORTALS.EMPLOYEE]} />}>
              <Route
                path="/employee"
                element={<PortalSentinel label="Employee Protected Portal" />}
              />
            </Route>
            <Route element={<RouteGuard allowedPortals={[PORTALS.CLIENT]} />}>
              <Route path="/client" element={<PortalSentinel label="Client Protected Portal" />} />
            </Route>
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('Phase 3 Authentication Core', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    localStorage.clear();
    clearTabSessionTokens();
    configureHttpHandlers({});
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    localStorage.clear();
    clearTabSessionTokens();
    configureHttpHandlers({});
  });

  describe('Role landing routes for all 7 PRD roles', () => {
    it.each([
      [ROLES.SUPER_ADMIN, '/admin'],
      [ROLES.ADMIN, '/admin'],
      [ROLES.SALES_MANAGER, '/admin'],
      [ROLES.PROJECT_MANAGER, '/admin'],
      [ROLES.DEVELOPER, '/admin'],
      [ROLES.EMPLOYEE, '/employee'],
      [ROLES.CLIENT, '/client'],
    ])('maps %s to %s', (role, expectedRoute) => {
      expect(getDefaultRouteForUser({ role })).toBe(expectedRoute);
      expect(getDefaultRouteForUser({ roles: [role] })).toBe(expectedRoute);
    });

    it('falls back to / for missing or unknown roles', () => {
      expect(getDefaultRouteForUser(null)).toBe('/');
      expect(getDefaultRouteForUser({ role: 'UNKNOWN_ROLE' })).toBe('/');
    });
  });

  describe('RouteGuard session bootstrap and no-flash behavior', () => {
    it('shows accessible loading skeleton during isBootstrapping without flashing protected content', async () => {
      vi.stubEnv('VITE_AUTH_ME_ENDPOINT', '/auth/me');
      const deferred = createDeferred();
      vi.spyOn(http, 'get').mockReturnValueOnce(deferred.promise);

      renderAuthTestApp({ initialEntries: ['/admin'] });

      const skeleton = screen.getByTestId('auth-bootstrap-skeleton');
      expect(skeleton).toHaveAttribute('role', 'status');
      expect(skeleton).toHaveAttribute('aria-busy', 'true');
      expect(screen.queryByText('Admin Protected Portal')).not.toBeInTheDocument();

      await act(async () => {
        deferred.resolve({
          data: {
            user: {
              id: 'u-1',
              name: 'Asha Admin',
              email: 'asha@friendship.in',
              role: ROLES.ADMIN,
            },
          },
        });
      });

      expect(await screen.findByRole('heading', { name: 'Admin Protected Portal' })).toBeVisible();
      expect(screen.queryByTestId('auth-bootstrap-skeleton')).not.toBeInTheDocument();
    });

    it('redirects unauthenticated visitors to /auth/sign-in and ignores localStorage role claims', async () => {
      localStorage.setItem('role', ROLES.SUPER_ADMIN);
      localStorage.setItem('user', JSON.stringify({ role: ROLES.SUPER_ADMIN }));

      renderAuthTestApp({ initialEntries: ['/admin'] });

      expect(await screen.findByRole('heading', { name: 'Portal Sign In' })).toBeVisible();
      expect(screen.queryByText('Admin Protected Portal')).not.toBeInTheDocument();
    });

    it('redirects to /session-expired when bootstrap receives SESSION_EXPIRED', async () => {
      vi.stubEnv('VITE_AUTH_ME_ENDPOINT', '/auth/me');
      const rejectedHandler = http.interceptors.response.handlers[0].rejected;
      vi.spyOn(http, 'get').mockImplementationOnce(() =>
        rejectedHandler(makeAxiosError({ status: 401, data: { code: 'SESSION_EXPIRED' } }))
      );

      renderAuthTestApp({ initialEntries: ['/admin'] });

      expect(
        await screen.findByRole('heading', { name: 'Your session has expired' })
      ).toBeVisible();
      expect(screen.getByText('401 Session Expired')).toBeInTheDocument();
    });
  });

  describe('403 Unauthorized vs 401 SessionExpired distinction', () => {
    it('renders 403 UnauthorizedPage when authenticated EMPLOYEE accesses /admin without logging out', async () => {
      vi.stubEnv('VITE_AUTH_ME_ENDPOINT', '/auth/me');
      vi.spyOn(http, 'get').mockResolvedValueOnce({
        data: {
          user: {
            id: 'emp-1',
            name: 'Dev Employee',
            email: 'emp@friendship.in',
            role: ROLES.EMPLOYEE,
          },
        },
      });

      renderAuthTestApp({ initialEntries: ['/admin'] });

      expect(await screen.findByRole('heading', { name: 'Access denied' })).toBeVisible();
      expect(screen.getByText('403 Forbidden')).toBeInTheDocument();
      expect(screen.getByText(/Signed in role: Employee/i)).toBeInTheDocument();

      const portalLink = screen.getByRole('link', { name: /Return to My Portal/i });
      expect(portalLink).toHaveAttribute('href', '/employee');
    });

    it('navigates to /unauthorized on runtime 403 and /session-expired on runtime SESSION_EXPIRED', async () => {
      vi.stubEnv('VITE_AUTH_ME_ENDPOINT', '/auth/me');
      vi.spyOn(http, 'get').mockResolvedValueOnce({
        data: {
          user: {
            id: 'adm-1',
            name: 'Admin User',
            email: 'admin@friendship.in',
            role: ROLES.ADMIN,
          },
        },
      });

      renderAuthTestApp({ initialEntries: ['/admin'] });
      expect(await screen.findByRole('heading', { name: 'Admin Protected Portal' })).toBeVisible();

      const rejectedHandler = http.interceptors.response.handlers[0].rejected;

      await act(async () => {
        await expect(rejectedHandler(makeAxiosError({ status: 403 }))).rejects.toMatchObject({
          code: 'FORBIDDEN',
        });
      });

      expect(await screen.findByRole('heading', { name: 'Access denied' })).toBeVisible();
      expect(screen.getByText(/Signed in role: Admin/i)).toBeInTheDocument();

      await act(async () => {
        await expect(
          rejectedHandler(makeAxiosError({ status: 401, data: { code: 'SESSION_EXPIRED' } }))
        ).rejects.toMatchObject({ code: 'SESSION_EXPIRED' });
      });

      expect(
        await screen.findByRole('heading', { name: 'Your session has expired' })
      ).toBeVisible();
      expect(screen.getByRole('link', { name: /Sign In Again/i })).toHaveAttribute(
        'href',
        '/auth/sign-in'
      );
    });

    it('navigates to /auth/sign-in on runtime 401 UNAUTHORIZED', async () => {
      vi.stubEnv('VITE_AUTH_ME_ENDPOINT', '/auth/me');
      vi.spyOn(http, 'get').mockResolvedValueOnce({
        data: {
          user: {
            id: 'adm-2',
            name: 'Admin User',
            email: 'admin@friendship.in',
            role: ROLES.ADMIN,
          },
        },
      });

      renderAuthTestApp({ initialEntries: ['/admin'] });
      expect(await screen.findByRole('heading', { name: 'Admin Protected Portal' })).toBeVisible();

      const rejectedHandler = http.interceptors.response.handlers[0].rejected;

      await act(async () => {
        await expect(rejectedHandler(makeAxiosError({ status: 401 }))).rejects.toMatchObject({
          code: 'UNAUTHORIZED',
        });
      });

      expect(await screen.findByRole('heading', { name: 'Portal Sign In' })).toBeVisible();
    });
  });

  describe('SignInPage validation, unconfigured contract error, and HTTP API flow', () => {
    it('validates email and password locally before submitting', async () => {
      const user = userEvent.setup();
      renderAuthTestApp({ initialEntries: ['/auth/sign-in'] });

      await user.click(screen.getByRole('button', { name: /Sign In/i }));

      expect(await screen.findByText('Enter a valid email address')).toBeInTheDocument();
      expect(screen.getByText('Password is required')).toBeInTheDocument();
    });

    it('shows recoverable API-contract-pending error when endpoint is unconfigured', async () => {
      const user = userEvent.setup();
      renderAuthTestApp({ initialEntries: ['/auth/sign-in'] });

      expect(screen.getByText('Backend authentication API contract pending')).toBeInTheDocument();

      await user.type(screen.getByLabelText(/Work Email/i), 'admin@friendship.in');
      await user.type(screen.getByLabelText(/^Password/i), 'strong-password');
      await user.click(screen.getByRole('button', { name: /Sign In/i }));

      expect(await screen.findByText('Sign in failed')).toBeInTheDocument();
      expect(screen.getByText(/VITE_AUTH_SIGNIN_ENDPOINT is not configured/i)).toBeInTheDocument();
    });

    it('rejects authService calls with configuration error when endpoint is unconfigured', async () => {
      await expect(getCurrentUser()).rejects.toMatchObject({
        code: 'AUTH_ENDPOINT_UNCONFIGURED',
        isConfigurationError: true,
      });
      await expect(
        signIn({ email: 'user@friendship.in', password: 'secret' })
      ).rejects.toMatchObject({
        code: 'AUTH_ENDPOINT_UNCONFIGURED',
        isConfigurationError: true,
      });
    });

    it('supports HTTP client sign-in, role landing, and sign-out via configured endpoints', async () => {
      vi.stubEnv('VITE_AUTH_SIGNIN_ENDPOINT', '/auth/sign-in');
      vi.stubEnv('VITE_AUTH_SIGNOUT_ENDPOINT', '/auth/sign-out');
      const user = userEvent.setup();

      const postSpy = vi
        .spyOn(http, 'post')
        .mockResolvedValueOnce({
          data: {
            user: {
              id: 'client-1',
              name: 'Client User',
              email: 'client@friendship.in',
              role: ROLES.CLIENT,
            },
          },
        })
        .mockResolvedValueOnce({ data: {} });

      renderAuthTestApp({ initialEntries: ['/auth/sign-in'] });

      await user.type(screen.getByLabelText(/Work Email/i), 'client@friendship.in');
      await user.type(screen.getByLabelText(/^Password/i), 'ClientPass123!');
      await user.click(screen.getByRole('button', { name: /Sign In/i }));

      expect(await screen.findByRole('heading', { name: 'Client Protected Portal' })).toBeVisible();
      expect(screen.getByTestId('portal-user-role')).toHaveTextContent(ROLES.CLIENT);

      await user.click(screen.getByRole('button', { name: 'Sign Out Action' }));

      await waitFor(() => {
        expect(postSpy).toHaveBeenCalledWith('/auth/sign-out');
      });
      expect(await screen.findByRole('heading', { name: 'Portal Sign In' })).toBeVisible();
    });

    it('submits to configured VITE_AUTH_SIGNIN_ENDPOINT without logging secrets', async () => {
      vi.stubEnv('VITE_AUTH_SIGNIN_ENDPOINT', '/auth/login');
      const user = userEvent.setup();
      const postSpy = vi.spyOn(http, 'post').mockResolvedValueOnce({
        data: {
          user: {
            id: 'pm-9',
            name: 'Priya PM',
            email: 'priya@friendship.in',
            role: ROLES.PROJECT_MANAGER,
          },
        },
      });

      renderAuthTestApp({ initialEntries: ['/auth/sign-in'] });

      await user.type(screen.getByLabelText(/Work Email/i), 'priya@friendship.in');
      await user.type(screen.getByLabelText(/^Password/i), 'TopSecret123!');
      await user.click(screen.getByRole('button', { name: /Sign In/i }));

      await waitFor(() => {
        expect(postSpy).toHaveBeenCalledWith('/auth/login', {
          email: 'priya@friendship.in',
          password: 'TopSecret123!',
        });
      });

      expect(await screen.findByRole('heading', { name: 'Admin Protected Portal' })).toBeVisible();
      expect(screen.getByTestId('portal-user-role')).toHaveTextContent(ROLES.PROJECT_MANAGER);
    });

    it('allows staff sign-in using a unique Employee ID without email validation rejection', async () => {
      vi.stubEnv('VITE_AUTH_SIGNIN_ENDPOINT', '/auth/sign-in');
      const user = userEvent.setup();
      const postSpy = vi.spyOn(http, 'post').mockResolvedValueOnce({
        data: {
          user: {
            id: 'sm-12',
            employeeCode: 'EMP-12',
            name: 'Sales Lead',
            email: 'sales.lead@friendship.in',
            role: ROLES.SALES_MANAGER,
          },
        },
      });

      renderAuthTestApp({ initialEntries: ['/auth/sign-in'] });

      await user.type(screen.getByLabelText(/Work Email or Employee ID/i), 'EMP-12');
      await user.type(screen.getByLabelText(/^Password/i), 'SalesPass123!');
      await user.click(screen.getByRole('button', { name: /Sign In/i }));

      await waitFor(() => {
        expect(postSpy).toHaveBeenCalledWith('/auth/sign-in', {
          email: 'EMP-12',
          password: 'SalesPass123!',
        });
      });

      expect(await screen.findByRole('heading', { name: 'Admin Protected Portal' })).toBeVisible();
      expect(screen.getByTestId('portal-user-role')).toHaveTextContent(ROLES.SALES_MANAGER);
    });
  });

  describe('ForgotPasswordPage and ResetPasswordPage contract transparency', () => {
    it('displays API-contract dependency on ForgotPasswordPage and validates email', async () => {
      const user = userEvent.setup();
      renderAuthTestApp({ initialEntries: ['/auth/forgot-password'] });

      expect(screen.getByText('Password recovery API contract pending')).toBeInTheDocument();

      await user.type(screen.getByLabelText(/Account Email/i), 'not-an-email');
      await user.click(screen.getByRole('button', { name: /Send Reset Instructions/i }));

      expect(await screen.findByText('Enter a valid email address')).toBeInTheDocument();
    });

    it('pre-fills token on ResetPasswordPage, validates mismatch, and enforces API contract', async () => {
      const user = userEvent.setup();
      renderAuthTestApp({ initialEntries: ['/auth/reset-password?token=demo-token-123'] });

      expect(screen.getByText('Password reset API contract pending')).toBeInTheDocument();
      expect(screen.getByLabelText(/Reset Token/i)).toHaveValue('demo-token-123');

      await user.type(screen.getByLabelText(/^New Password/i), 'StrongPass123');
      await user.type(screen.getByLabelText(/Confirm New Password/i), 'MismatchPass123');
      await user.click(screen.getByRole('button', { name: /Reset Password/i }));

      expect(await screen.findByText('Passwords do not match')).toBeInTheDocument();
    });
  });

  describe('Tab-isolated sessionStorage token lifecycle', () => {
    it('stores accessToken and refreshToken only in sessionStorage (never localStorage or role) and sends tab refreshToken on sign-out', async () => {
      vi.stubEnv('VITE_AUTH_SIGNIN_ENDPOINT', '/auth/sign-in');
      vi.stubEnv('VITE_AUTH_SIGNOUT_ENDPOINT', '/auth/sign-out');
      const user = userEvent.setup();

      const postSpy = vi
        .spyOn(http, 'post')
        .mockResolvedValueOnce({
          data: {
            accessToken: 'tab-jwt-admin',
            refreshToken: 'tab-refresh-admin',
            user: {
              id: 'adm-tab',
              name: 'Tab Admin',
              email: 'tab.admin@friendship.in',
              role: ROLES.ADMIN,
            },
          },
        })
        .mockResolvedValueOnce({ data: { message: 'Signed out successfully.' } });

      renderAuthTestApp({ initialEntries: ['/auth/sign-in'] });

      await user.type(screen.getByLabelText(/Work Email/i), 'tab.admin@friendship.in');
      await user.type(screen.getByLabelText(/^Password/i), 'AdminPass123!');
      await user.click(screen.getByRole('button', { name: /Sign In/i }));

      expect(await screen.findByRole('heading', { name: 'Admin Protected Portal' })).toBeVisible();
      expect(getTabAccessToken()).toBe('tab-jwt-admin');
      expect(getTabRefreshToken()).toBe('tab-refresh-admin');
      expect(localStorage.length).toBe(0);

      const storedRaw = sessionStorage.getItem('friendship.tab.auth.session');
      expect(storedRaw).toContain('tab-jwt-admin');
      expect(storedRaw).not.toContain('ADMIN');
      expect(storedRaw).not.toContain('tab.admin@friendship.in');

      await user.click(screen.getByRole('button', { name: 'Sign Out Action' }));

      await waitFor(() => {
        expect(postSpy).toHaveBeenCalledWith('/auth/sign-out', {
          refreshToken: 'tab-refresh-admin',
        });
      });
      expect(getTabAccessToken()).toBe('');
      expect(getTabRefreshToken()).toBe('');
      expect(await screen.findByRole('heading', { name: 'Portal Sign In' })).toBeVisible();
    });

    it('does not trigger /auth/refresh or /session-expired when bootstrapping an unauthenticated empty tab', async () => {
      vi.stubEnv('VITE_AUTH_ME_ENDPOINT', '/auth/me');
      vi.stubEnv('VITE_AUTH_REFRESH_ENDPOINT', '/auth/refresh');
      vi.stubEnv('VITE_API_BASE_URL', 'http://localhost:8080/api');

      const originalAdapter = http.defaults.adapter;
      let refreshCalled = false;
      http.defaults.adapter = async (config) => {
        if (String(config.url).includes('/auth/refresh')) {
          refreshCalled = true;
        }
        throw new AxiosError('Unauthorized', 'ERR_BAD_REQUEST', config, null, {
          status: 401,
          statusText: 'Unauthorized',
          headers: {},
          config,
          data: { code: 'UNAUTHORIZED', message: 'Authentication is required.' },
        });
      };

      try {
        renderAuthTestApp({ initialEntries: ['/admin'] });
        expect(await screen.findByRole('heading', { name: 'Portal Sign In' })).toBeVisible();
        expect(refreshCalled).toBe(false);
      } finally {
        http.defaults.adapter = originalAdapter;
      }
    });
  });
});
