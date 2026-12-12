'use client';

import { csrfHeaders } from '@/lib/csrf-client';
import {
  GROQ_BROWSER_KEY_STORAGE,
  GROQ_KEY_HEADER,
  isValidGroqKeyFormat,
} from '@/lib/groq-shared';

export { GROQ_BROWSER_KEY_STORAGE, GROQ_KEY_HEADER, isValidGroqKeyFormat };

export function getBrowserGroqKey(): string {
  if (typeof window === 'undefined') return '';
  try {
    const raw = window.localStorage.getItem(GROQ_BROWSER_KEY_STORAGE) || '';
    const trimmed = raw.trim();
    return isValidGroqKeyFormat(trimmed) ? trimmed : '';
  } catch {
    return '';
  }
}

export function setBrowserGroqKey(apiKey: string): boolean {
  if (typeof window === 'undefined') return false;
  const trimmed = apiKey.trim();
  if (!isValidGroqKeyFormat(trimmed)) return false;
  try {
    window.localStorage.setItem(GROQ_BROWSER_KEY_STORAGE, trimmed);
    return true;
  } catch {
    return false;
  }
}

export function clearBrowserGroqKey(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(GROQ_BROWSER_KEY_STORAGE);
  } catch {
    // Ignore storage access errors
  }
}

export async function groqApiHeaders(
  extra: Record<string, string> = {}
): Promise<Record<string, string>> {
  const headers = await csrfHeaders(extra);
  const browserKey = getBrowserGroqKey();
  if (browserKey) {
    headers[GROQ_KEY_HEADER] = browserKey;
  }
  return headers;
}
