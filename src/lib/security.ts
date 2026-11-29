import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import {
  clearSessionCookie,
  createSessionClient,
  getAppwriteServerConfig,
  SESSION_COOKIE_NAME,
  type SparkyyyPrefs,
} from '@/lib/appwrite/server';
import { isHttpsRequest } from '@/lib/groq';
import {
  checkDistributedRateLimit,
  checkLocalDurableRateLimit,
} from '@/lib/runtime-store';

export const CSRF_COOKIE_NAME = 'sparkyyy_csrf';
export const CSRF_HEADER_NAME = 'x-csrf-token';
const CSRF_TOKEN_REGEX = /^[a-f0-9]{32,64}$/;

interface CachedSession {
  userId: string;
  expiresAt: number;
}

const SESSION_CACHE = new Map<string, CachedSession>();
const SESSION_CACHE_TTL_MS = 10_000;
const MAX_SESSION_CACHE = 1000;

export function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = req.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  return 'local';
}

export function checkRateLimit(
  bucketKey: string,
  limit: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number } {
  return checkLocalDurableRateLimit(bucketKey, limit, windowMs);
}

export async function checkRateLimitAsync(
  bucketKey: string,
  limit: number,
  windowMs: number
): Promise<{ allowed: boolean; retryAfterSec: number }> {
  return checkDistributedRateLimit(bucketKey, limit, windowMs);
}

export function generateCsrfToken(): string {
  return crypto.randomBytes(24).toString('hex');
}

export function isValidCsrfFormat(token: string | undefined | null): token is string {
  return typeof token === 'string' && CSRF_TOKEN_REGEX.test(token);
}

export function attachCsrfCookie(res: NextResponse, token: string, req?: NextRequest) {
  res.cookies.set(CSRF_COOKIE_NAME, token, {
    path: '/',
    httpOnly: false,
    sameSite: 'lax',
    secure: isHttpsRequest(req),
    maxAge: 60 * 60 * 24 * 7,
  });
}

export function verifyCsrf(
  req: NextRequest
): { valid: true } | { valid: false; response: NextResponse } {
  const origin = req.headers.get('origin');
  if (origin) {
    const host = req.headers.get('x-forwarded-host')?.split(',')[0]?.trim() || req.headers.get('host');
    try {
      const originHost = new URL(origin).host;
      if (host && originHost !== host) {
        return {
          valid: false,
          response: NextResponse.json({ error: 'Cross-origin request blocked.' }, { status: 403 }),
        };
      }
    } catch {
      return {
        valid: false,
        response: NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 }),
      };
    }
  }

  const cookieToken = req.cookies.get(CSRF_COOKIE_NAME)?.value;
  const headerToken = req.headers.get(CSRF_HEADER_NAME)?.trim();

  if (!isValidCsrfFormat(cookieToken) || !isValidCsrfFormat(headerToken)) {
    return {
      valid: false,
      response: NextResponse.json(
        { error: 'Invalid or missing CSRF token. Refresh the page and try again.' },
        { status: 403 }
      ),
    };
  }

  const a = Buffer.from(cookieToken, 'utf8');
  const b = Buffer.from(headerToken, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return {
      valid: false,
      response: NextResponse.json(
        { error: 'CSRF token mismatch. Refresh the page and try again.' },
        { status: 403 }
      ),
    };
  }

  return { valid: true };
}

export function rateLimitResponse(retryAfterSec: number, message = 'Too many requests. Please slow down.') {
  return NextResponse.json(
    { error: message },
    {
      status: 429,
      headers: { 'Retry-After': String(retryAfterSec) },
    }
  );
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidEmail(email: string): boolean {
  return email.length >= 5 && email.length <= 254 && EMAIL_REGEX.test(email);
}

export function sanitizeText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, maxLength);
}

function hashSecret(secret: string): string {
  return crypto.createHash('sha256').update(secret).digest('hex');
}

export function invalidateSessionCache(secret: string | undefined) {
  if (!secret) return;
  SESSION_CACHE.delete(hashSecret(secret));
}

export async function requireSessionIfConfigured(req: NextRequest): Promise<
  | { allowed: true; configured: boolean; userId: string | null }
  | { allowed: false; response: NextResponse }
> {
  const config = getAppwriteServerConfig();
  if (!config.configured) {
    return { allowed: true, configured: false, userId: null };
  }

  const secret = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!secret) {
    return {
      allowed: false,
      response: NextResponse.json({ error: 'Authentication required.' }, { status: 401 }),
    };
  }

  const secretHash = hashSecret(secret);
  const cached = SESSION_CACHE.get(secretHash);
  const now = Date.now();
  if (cached && cached.expiresAt > now) {
    return { allowed: true, configured: true, userId: cached.userId };
  }

  try {
    const { account } = createSessionClient(secret);
    const user = await account.get<SparkyyyPrefs>();

    if (SESSION_CACHE.size >= MAX_SESSION_CACHE) {
      for (const [k, v] of SESSION_CACHE) {
        if (v.expiresAt <= now) SESSION_CACHE.delete(k);
      }
    }
    SESSION_CACHE.set(secretHash, {
      userId: user.$id,
      expiresAt: now + SESSION_CACHE_TTL_MS,
    });

    return { allowed: true, configured: true, userId: user.$id };
  } catch {
    SESSION_CACHE.delete(secretHash);
    const res = NextResponse.json({ error: 'Session expired. Please sign in again.' }, { status: 401 });
    clearSessionCookie(res);
    return { allowed: false, response: res };
  }
}
