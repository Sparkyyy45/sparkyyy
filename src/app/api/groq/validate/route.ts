import { NextRequest, NextResponse } from 'next/server';
import {
  attachGroqByokCookie,
  clearGroqByokCookie,
  hasPersistentCookieSecret,
  isHttpsRequest,
  isValidGroqKeyFormat,
} from '@/lib/groq';
import {
  checkRateLimitAsync,
  getClientIp,
  rateLimitResponse,
  requireSessionIfConfigured,
  verifyCsrf,
} from '@/lib/security';

export async function POST(req: NextRequest) {
  const csrf = verifyCsrf(req);
  if (!csrf.valid) return csrf.response;

  const session = await requireSessionIfConfigured(req);
  if (!session.allowed) return session.response;

  const rl = await checkRateLimitAsync(`groq-val:${session.userId || getClientIp(req)}`, 12, 60_000);
  if (!rl.allowed) {
    return rateLimitResponse(rl.retryAfterSec, 'Too many validation requests. Try again shortly.');
  }

  try {
    const body = (await req.json()) as { apiKey?: unknown };
    const apiKey = typeof body?.apiKey === 'string' ? body.apiKey.trim() : '';

    if (!isValidGroqKeyFormat(apiKey)) {
      return NextResponse.json(
        { valid: false, error: 'Key must start with gsk_ and have valid length.' },
        { status: 400 }
      );
    }

    const res = await fetch('https://api.groq.com/openai/v1/models', {
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    });

    if (!res.ok) {
      return NextResponse.json(
        { valid: false, error: 'Invalid or revoked Groq API key' },
        { status: 401 }
      );
    }

    const persistentCookie = hasPersistentCookieSecret();
    const response = NextResponse.json(
      {
        valid: true,
        hasUserKey: true,
        storageMode: persistentCookie ? 'cookie' : 'browser',
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
    if (persistentCookie) {
      attachGroqByokCookie(response, apiKey, isHttpsRequest(req));
    } else {
      clearGroqByokCookie(response, isHttpsRequest(req));
    }
    return response;
  } catch {
    return NextResponse.json(
      { valid: false, error: 'Unable to reach Groq API' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const csrf = verifyCsrf(req);
  if (!csrf.valid) return csrf.response;

  const session = await requireSessionIfConfigured(req);
  if (!session.allowed) return session.response;

  const response = NextResponse.json(
    { cleared: true, hasUserKey: false },
    { headers: { 'Cache-Control': 'no-store' } }
  );
  clearGroqByokCookie(response, isHttpsRequest(req));
  return response;
}
