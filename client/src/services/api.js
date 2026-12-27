/**
 * UNCOVER - Centralized Frontend HTTP Client
 * Uses VITE_API_BASE_URL (default '/api/v1'), attaches JWT Bearer tokens,
 * handles 401 unauthorized events, timeouts, and AbortSignal cancellation.
 */

const TOKEN_KEY = 'uncover_jwt_token_v2';
const USER_KEY = 'uncover_user_profile_v2';

export function getApiBaseUrl() {
  const configured =
    typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_BASE_URL
      ? import.meta.env.VITE_API_BASE_URL
      : '/api/v1';
  return String(configured).replace(/\/$/, '');
}

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || null;
  } catch {
    return null;
  }
}

export function setStoredSession(token, user) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch {
    // Ignore storage quota errors
  }
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearStoredSession() {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  } catch {
    // Ignore
  }
}

export class ApiClientError extends Error {
  constructor(message, code = 'API_ERROR', status = 500, extra = {}) {
    super(message);
    this.name = 'ApiClientError';
    this.code = code;
    this.status = status;
    Object.assign(this, extra);
  }
}

export async function apiRequest(path, options = {}) {
  const {
    method = 'GET',
    body = undefined,
    signal: externalSignal = null,
    timeoutMs = 45000,
    skipAuth = false
  } = options;

  const baseUrl = getApiBaseUrl();
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${baseUrl}${cleanPath}`;

  const headers = {
    Accept: 'application/json'
  };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (!skipAuth) {
    const token = getStoredToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const controller = new AbortController();
  const onExternalAbort = () => controller.abort();

  if (externalSignal) {
    if (externalSignal.aborted) {
      throw new ApiClientError('Request cancelled by user.', 'REQUEST_CANCELLED', 499);
    }
    externalSignal.addEventListener('abort', onExternalAbort, { once: true });
  }

  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal
    });

    const payload = await response.json().catch(() => ({}));

    if (response.status === 401 && !skipAuth) {
      clearStoredSession();
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('uncover:unauthorized', { detail: payload }));
      }
    }

    if (!response.ok) {
      throw new ApiClientError(
        payload.message || `Request failed with status ${response.status}`,
        payload.code || 'API_ERROR',
        response.status,
        { details: payload.details, missing: payload.missing }
      );
    }

    return payload;
  } catch (err) {
    if (err instanceof ApiClientError) {
      throw err;
    }
    if (externalSignal && externalSignal.aborted) {
      throw new ApiClientError('Request cancelled by user.', 'REQUEST_CANCELLED', 499);
    }
    if (err && err.name === 'AbortError') {
      throw new ApiClientError(
        `Request timed out after ${Math.round(timeoutMs / 1000)}s.`,
        'REQUEST_TIMEOUT',
        408
      );
    }
    throw new ApiClientError(
      err?.message || 'Unable to reach UNCOVER backend server.',
      'NETWORK_ERROR',
      0
    );
  } finally {
    clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}
