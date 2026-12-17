export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

function readCookie(name: string) {
  const match = document.cookie.split('; ').find((c) => c.startsWith(name + '='));
  return match ? decodeURIComponent(match.split('=')[1]) : null;
}

// The server sets the csrf_token cookie; we copy it into a header on every change request.
export async function ensureCsrfToken() {
  if (!readCookie('csrf_token')) {
    await fetch('/api/auth/csrf', { credentials: 'include' });
  }
}

// If several requests get 401 at the same time, they all wait for the same refresh.
let refreshing: Promise<boolean> | null = null;

function refreshSession() {
  refreshing ??= fetch('/api/auth/refresh', {
    method: 'POST',
    credentials: 'include',
    headers: { 'X-CSRF-Token': readCookie('csrf_token') ?? '' },
  })
    .then((res) => res.ok)
    .finally(() => (refreshing = null));
  return refreshing;
}

interface Options {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
}

export async function api<T>(path: string, options: Options = {}, canRetry = true): Promise<T> {
  const method = options.method ?? 'GET';
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (method !== 'GET') headers['X-CSRF-Token'] = readCookie('csrf_token') ?? '';

  const res = await fetch('/api' + path, {
    method,
    headers,
    credentials: 'include',
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  // The access token lasts 15 minutes: when it expires we refresh it once and repeat the request.
  if (res.status === 401 && canRetry && path !== '/auth/refresh') {
    if (await refreshSession()) return api<T>(path, options, false);
  }
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new ApiError(res.status, data.error ?? 'Request failed');
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}
