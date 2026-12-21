import { AxiosError } from 'axios';
import { configureHttpHandlers, http, normalizeApiError } from '@/services/api/http';
import {
  clearTabSessionTokens,
  getTabAccessToken,
  getTabRefreshToken,
  setTabSessionTokens,
} from '@/services/api/tabSession';

function makeAxiosError({ status, data = {}, headers = {}, hasResponse = true }) {
  const err = new AxiosError('Request failed');
  if (hasResponse) {
    err.response = {
      status,
      data,
      headers,
      statusText: '',
      config: {},
    };
  }
  return err;
}

describe('Centralized HTTP client error normalization', () => {
  afterEach(() => {
    configureHttpHandlers({});
    clearTabSessionTokens();
  });

  it('distinguishes 401 Unauthorized from 401 Session Expired and 403 Forbidden', () => {
    const unauthorized = normalizeApiError(makeAxiosError({ status: 401 }));
    expect(unauthorized.isUnauthorized).toBe(true);
    expect(unauthorized.isSessionExpired).toBe(false);
    expect(unauthorized.isForbidden).toBe(false);
    expect(unauthorized.code).toBe('UNAUTHORIZED');

    const expired = normalizeApiError(
      makeAxiosError({ status: 401, data: { code: 'SESSION_EXPIRED' } })
    );
    expect(expired.isSessionExpired).toBe(true);
    expect(expired.isUnauthorized).toBe(false);
    expect(expired.code).toBe('SESSION_EXPIRED');

    const forbidden = normalizeApiError(makeAxiosError({ status: 403 }));
    expect(forbidden.isForbidden).toBe(true);
    expect(forbidden.isUnauthorized).toBe(false);
    expect(forbidden.code).toBe('FORBIDDEN');
  });

  it('normalizes network errors without exposing request headers or tokens', () => {
    const netErr = normalizeApiError(makeAxiosError({ hasResponse: false }));
    expect(netErr.isNetworkError).toBe(true);
    expect(netErr.code).toBe('NETWORK_ERROR');
    expect(netErr).not.toHaveProperty('config');
    expect(netErr).not.toHaveProperty('headers');
  });

  it('invokes distinct handlers for 401, 403, and SESSION_EXPIRED responses', async () => {
    const onUnauthorized = vi.fn();
    const onForbidden = vi.fn();
    const onSessionExpired = vi.fn();

    configureHttpHandlers({ onUnauthorized, onForbidden, onSessionExpired });

    const rejectedHandler = http.interceptors.response.handlers[0].rejected;

    await expect(rejectedHandler(makeAxiosError({ status: 401 }))).rejects.toMatchObject({
      code: 'UNAUTHORIZED',
    });
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
    expect(onSessionExpired).not.toHaveBeenCalled();

    await expect(
      rejectedHandler(makeAxiosError({ status: 401, data: { code: 'SESSION_EXPIRED' } }))
    ).rejects.toMatchObject({ code: 'SESSION_EXPIRED' });
    expect(onSessionExpired).toHaveBeenCalledTimes(1);

    await expect(rejectedHandler(makeAxiosError({ status: 403 }))).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
    expect(onForbidden).toHaveBeenCalledTimes(1);
  });

  it('retries a 401 request once after refreshing when error.config is present and deduplicates concurrent refreshes', async () => {
    const originalAdapter = http.defaults.adapter;
    const prevBase = import.meta.env.VITE_API_BASE_URL;
    import.meta.env.VITE_API_BASE_URL = 'http://localhost:8080/api';

    let refreshCalls = 0;
    let dataCalls = 0;

    http.defaults.adapter = async (config) => {
      if (String(config.url).includes('/auth/refresh')) {
        refreshCalls += 1;
        return { status: 200, statusText: 'OK', headers: {}, config, data: { refreshed: true } };
      }
      dataCalls += 1;
      if (!config._retry) {
        const err = new AxiosError('Unauthorized', 'ERR_BAD_REQUEST', config, null, {
          status: 401,
          statusText: 'Unauthorized',
          headers: {},
          config,
          data: { code: 'UNAUTHORIZED' },
        });
        throw err;
      }
      return { status: 200, statusText: 'OK', headers: {}, config, data: { ok: true, id: config.url } };
    };

    try {
      const [r1, r2] = await Promise.all([http.get('/projects/1'), http.get('/projects/2')]);
      expect(r1.data).toEqual({ ok: true, id: '/projects/1' });
      expect(r2.data).toEqual({ ok: true, id: '/projects/2' });
      expect(refreshCalls).toBe(1);
      expect(dataCalls).toBe(4);
    } finally {
      http.defaults.adapter = originalAdapter;
      import.meta.env.VITE_API_BASE_URL = prevBase;
    }
  });

  it('attaches X-Auth-Mode: tab, Bearer token, and rotates tab sessionStorage tokens on 401 refresh', async () => {
    const originalAdapter = http.defaults.adapter;
    const prevBase = import.meta.env.VITE_API_BASE_URL;
    import.meta.env.VITE_API_BASE_URL = 'http://localhost:8080/api';

    setTabSessionTokens({
      accessToken: 'expired-tab-access',
      refreshToken: 'tab-refresh-1',
    });

    const observedAuthHeaders = [];
    let observedRefreshBody = null;

    http.defaults.adapter = async (config) => {
      expect(config.headers['X-Auth-Mode'] || config.headers.get?.('X-Auth-Mode')).toBe('tab');
      if (String(config.url).includes('/auth/refresh')) {
        observedRefreshBody =
          typeof config.data === 'string' ? JSON.parse(config.data) : config.data;
        return {
          status: 200,
          statusText: 'OK',
          headers: {},
          config,
          data: {
            accessToken: 'fresh-tab-access',
            refreshToken: 'tab-refresh-2',
          },
        };
      }
      const authHeader = config.headers.Authorization || config.headers.get?.('Authorization');
      observedAuthHeaders.push(authHeader);
      if (!config._retry) {
        throw new AxiosError('Expired', 'ERR_BAD_REQUEST', config, null, {
          status: 401,
          statusText: 'Unauthorized',
          headers: {},
          config,
          data: { code: 'SESSION_EXPIRED' },
        });
      }
      return { status: 200, statusText: 'OK', headers: {}, config, data: { ok: true } };
    };

    try {
      const response = await http.get('/projects/42');
      expect(response.data).toEqual({ ok: true });
      expect(observedRefreshBody).toEqual({ refreshToken: 'tab-refresh-1' });
      expect(observedAuthHeaders).toEqual([
        'Bearer expired-tab-access',
        'Bearer fresh-tab-access',
      ]);
      expect(getTabAccessToken()).toBe('fresh-tab-access');
      expect(getTabRefreshToken()).toBe('tab-refresh-2');
    } finally {
      http.defaults.adapter = originalAdapter;
      import.meta.env.VITE_API_BASE_URL = prevBase;
    }
  });
});
