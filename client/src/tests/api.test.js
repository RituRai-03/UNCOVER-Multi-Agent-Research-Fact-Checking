import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  apiRequest,
  setStoredSession,
  getStoredToken,
  clearStoredSession,
  ApiClientError
} from '../services/api.js';

describe('api.js HTTP client', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    clearStoredSession();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('attaches JSON headers and stored JWT Bearer token', async () => {
    setStoredSession('jwt-test-token', { id: 'u1', email: 'test@example.com' });
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ success: true, data: { ok: true } })
    });
    globalThis.fetch = fetchMock;

    const result = await apiRequest('/research/history', {
      method: 'POST',
      body: { query: 'test' }
    });

    expect(result).toEqual({ success: true, data: { ok: true } });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/v1/research/history');
    expect(options.method).toBe('POST');
    expect(options.headers.Authorization).toBe('Bearer jwt-test-token');
    expect(options.headers['Content-Type']).toBe('application/json');
    expect(options.body).toBe(JSON.stringify({ query: 'test' }));
  });

  it('clears stored session and dispatches uncover:unauthorized on 401', async () => {
    setStoredSession('expired-token', { id: 'u1' });
    const eventListener = vi.fn();
    window.addEventListener('uncover:unauthorized', eventListener);

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({
        success: false,
        code: 'TOKEN_EXPIRED',
        message: 'Session expired'
      })
    });

    await expect(apiRequest('/auth/me')).rejects.toThrow(ApiClientError);
    expect(getStoredToken()).toBeNull();
    expect(eventListener).toHaveBeenCalledTimes(1);

    window.removeEventListener('uncover:unauthorized', eventListener);
  });

  it('wraps network failures in ApiClientError with NETWORK_ERROR code', async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new Error('Failed to fetch'));

    try {
      await apiRequest('/health', { skipAuth: true });
      expect.fail('Expected apiRequest to reject');
    } catch (err) {
      expect(err).toBeInstanceOf(ApiClientError);
      expect(err.code).toBe('NETWORK_ERROR');
      expect(err.status).toBe(0);
    }
  });
});
