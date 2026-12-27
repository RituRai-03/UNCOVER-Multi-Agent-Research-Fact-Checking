/**
 * UNCOVER - Authentication API Service
 */

import { apiRequest, setStoredSession, clearStoredSession } from './api.js';

export async function registerUser({ name, email, password }) {
  const res = await apiRequest('/auth/register', {
    method: 'POST',
    body: { name, email, password },
    skipAuth: true
  });
  if (res?.data?.token && res?.data?.user) {
    setStoredSession(res.data.token, res.data.user);
  }
  return res.data;
}

export async function loginUser({ email, password }) {
  const res = await apiRequest('/auth/login', {
    method: 'POST',
    body: { email, password },
    skipAuth: true
  });
  if (res?.data?.token && res?.data?.user) {
    setStoredSession(res.data.token, res.data.user);
  }
  return res.data;
}

export async function fetchCurrentUser() {
  const res = await apiRequest('/auth/me', { method: 'GET' });
  return res.data?.user || null;
}

export function logoutUser() {
  clearStoredSession();
}

export async function requestPasswordReset({ email }) {
  return await apiRequest('/auth/forgot-password', {
    method: 'POST',
    body: { email },
    skipAuth: true
  });
}

export async function confirmPasswordReset({ token, password }) {
  return await apiRequest('/auth/reset-password', {
    method: 'POST',
    body: { token, password },
    skipAuth: true
  });
}
