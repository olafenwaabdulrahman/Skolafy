/**
 * Central API base URL helper.
 *
 * By default, returns a relative `/api/...` path so the browser talks to:
 * - the built-in Express server in local dev / AI Studio / full-stack Node hosting
 * - the built-in Netlify serverless function (`/api/*`) or Netlify proxy redirect on Netlify
 *
 * If `VITE_API_BASE_URL` is set (e.g. an external HTTPS backend host), it safely
 * routes requests there instead. Only `https://` URLs (or `http://localhost` for
 * local testing) are permitted to prevent protocol injection.
 */
/// <reference types="vite/client" />

function resolveApiBase(): string {
  const raw = String(import.meta.env?.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
  if (!raw) return '';
  try {
    const parsed = new URL(raw);
    const isLocalHttp =
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1');
    if (parsed.protocol === 'https:' || isLocalHttp) {
      return parsed.origin + parsed.pathname.replace(/\/+$/, '');
    }
  } catch {
    // Ignore malformed base URL and fall back to relative same-origin path
  }
  return '';
}

const API_BASE = resolveApiBase();

export function apiUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE}${normalized}`;
}

export function getSafeHttpUrl(raw?: string | null): string | undefined {
  if (!raw || typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
  } catch {
    return undefined;
  }
  return undefined;
}

export function getSafePaystackUrl(raw?: string | null): string | null {
  const safe = getSafeHttpUrl(raw);
  if (!safe) return null;
  try {
    const parsed = new URL(safe);
    if (parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase();
    if (host === 'checkout.paystack.com' || host.endsWith('.paystack.com') || host.endsWith('.paystack.co')) {
      return parsed.href;
    }
  } catch {
    return null;
  }
  return null;
}
