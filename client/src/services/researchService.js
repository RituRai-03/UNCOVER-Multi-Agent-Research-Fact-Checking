/**
 * UNCOVER - Research, History & Reports API Service
 */

import { apiRequest } from './api.js';

export async function checkBackendHealth() {
  return await apiRequest('/health', { method: 'GET', skipAuth: true, timeoutMs: 8000 });
}

export async function runResearchStep({ step, query, depth = 'standard', inputData = {}, signal = null }) {
  const res = await apiRequest('/research', {
    method: 'POST',
    body: { step, query, depth, inputData },
    signal,
    timeoutMs: 55000
  });
  return {
    data: res.data,
    persistence: res.persistence || null
  };
}

export async function fetchResearchHistory({ status = '', q = '', page = 1, limit = 20 } = {}) {
  const params = new URLSearchParams();
  if (status && status !== 'ALL') params.set('status', status);
  if (q && q.trim()) params.set('q', q.trim());
  params.set('page', String(page));
  params.set('limit', String(limit));

  const res = await apiRequest(`/research/history?${params.toString()}`, { method: 'GET' });
  return res.data || { items: [], pagination: { total: 0, page: 1, limit, totalPages: 1 } };
}

export async function fetchHistoryItemById(id) {
  const res = await apiRequest(`/research/history/${encodeURIComponent(id)}`, { method: 'GET' });
  return res.data?.item || null;
}

export async function deleteHistoryItemById(id) {
  const res = await apiRequest(`/research/history/${encodeURIComponent(id)}`, { method: 'DELETE' });
  return res.data;
}

export async function fetchSavedReports({ page = 1, limit = 20 } = {}) {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  const res = await apiRequest(`/reports?${params.toString()}`, { method: 'GET' });
  return res.data || { reports: [], pagination: { total: 0, page: 1, limit, totalPages: 1 } };
}

export async function fetchReportById(id) {
  const res = await apiRequest(`/reports/${encodeURIComponent(id)}`, { method: 'GET' });
  return res.data?.report || null;
}
