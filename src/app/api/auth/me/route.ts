import { NextRequest, NextResponse } from 'next/server';
import {
  clearSessionCookie,
  createSessionClient,
  getAppwriteServerConfig,
  SESSION_COOKIE_NAME,
  type SparkyyyPrefs,
} from '@/lib/appwrite/server';
import {
  attachCsrfCookie,
  checkRateLimitAsync,
  CSRF_COOKIE_NAME,
  generateCsrfToken,
  getClientIp,
  isValidCsrfFormat,
  rateLimitResponse,
} from '@/lib/security';

function withEnsuredCsrf(req: NextRequest, res: NextResponse): NextResponse {
  const existing = req.cookies.get(CSRF_COOKIE_NAME)?.value;
  if (!isValidCsrfFormat(existing)) {
    attachCsrfCookie(res, generateCsrfToken(), req);
  }
  return res;
}

export async function GET(req: NextRequest) {
  const rl = await checkRateLimitAsync(`me:${getClientIp(req)}`, 300, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  const config = getAppwriteServerConfig();
  const secret = req.cookies.get(SESSION_COOKIE_NAME)?.value;

  if (!config.configured || !secret) {
    return withEnsuredCsrf(
      req,
      NextResponse.json(
        {
          configured: config.configured,
          authenticated: false,
          user: null,
        },
        { headers: { 'Cache-Control': 'no-store' } }
      )
    );
  }

  try {
    const { account } = createSessionClient(secret);
    const user = await account.get<SparkyyyPrefs>();

    return withEnsuredCsrf(
      req,
      NextResponse.json(
        {
          configured: true,
          authenticated: true,
          user: {
            id: user.$id,
            name: user.name,
            email: user.email,
            prefs: user.prefs || {},
          },
        },
        { headers: { 'Cache-Control': 'no-store' } }
      )
    );
  } catch {
    const res = NextResponse.json(
      {
        configured: true,
        authenticated: false,
        user: null,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
    clearSessionCookie(res);
    return res;
  }
}
