import { getStoredToken } from './auth.js';

const BASE = '/api/websites';

async function request(url, options = {}) {
  const token = getStoredToken();
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
    ...options,
  });

  if (res.status === 204) {
    return null;
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || `Request failed (${res.status})`);
  }
  return data;
}

export function getWebsites() {
  return request(BASE);
}

export function getWebsite(id) {
  return request(`${BASE}/${id}`);
}

export function createWebsite(payload) {
  return request(BASE, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateWebsite(id, payload) {
  return request(`${BASE}/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function deleteWebsite(id) {
  return request(`${BASE}/${id}`, {
    method: 'DELETE',
  });
}

export function checkWebsite(id) {
  return request(`${BASE}/${id}/check`, {
    method: 'POST',
  });
}

export function checkAllWebsites() {
  return request(`${BASE}/check-all`, {
    method: 'POST',
  });
}

export function getWebsiteChecks(id) {
  return request(`${BASE}/${id}/checks`);
}
