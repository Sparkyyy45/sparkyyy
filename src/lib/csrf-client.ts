'use client';

const CSRF_COOKIE_NAME = 'sparkyyy_csrf';

function readCsrfCookie(): string {
  if (typeof document === 'undefined') return '';
  const pairs = document.cookie.split(';');
  for (const part of pairs) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const name = part.slice(0, idx).trim();
    if (name === CSRF_COOKIE_NAME) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return '';
}

export async function getCsrfToken(): Promise<string> {
  const existing = readCsrfCookie();
  if (existing && /^[a-f0-9]{32,64}$/.test(existing)) {
    return existing;
  }

  const res = await fetch('/api/auth/csrf', {
    credentials: 'same-origin',
    cache: 'no-store',
  });
  if (!res.ok) return '';
  const data = (await res.json()) as { csrfToken?: string };
  return typeof data?.csrfToken === 'string' ? data.csrfToken : '';
}

export async function csrfHeaders(extra: Record<string, string> = {}): Promise<Record<string, string>> {
  const token = await getCsrfToken();
  return token ? { ...extra, 'x-csrf-token': token } : extra;
}
