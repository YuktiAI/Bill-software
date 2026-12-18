/**
 * Resolves API URLs and optional API key headers from Vite build-time env vars.
 * When VITE_API_URL is unset, relative /api paths are used for localhost/Vite dev.
 */
const rawBase = String(import.meta.env?.VITE_API_URL || '').trim().replace(/\/+$/, '');
const apiKey = String(import.meta.env?.VITE_API_KEY || '').trim();

export const API_BASE = rawBase ? `${rawBase}/api` : '/api';

export function apiUrl(path) {
  if (!rawBase || /^https?:\/\//i.test(path)) return path;
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${rawBase}${normalized}`;
}

export function apiFetchRaw(path, options = {}) {
  const headers = new Headers(options.headers || {});
  if (apiKey && !headers.has('X-API-Key')) {
    headers.set('X-API-Key', apiKey);
  }
  return fetch(apiUrl(path), { ...options, headers });
}
