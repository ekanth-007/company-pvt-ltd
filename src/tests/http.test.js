import { AxiosError } from 'axios';
import { configureHttpHandlers, http, normalizeApiError } from '@/services/api/http';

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
});
