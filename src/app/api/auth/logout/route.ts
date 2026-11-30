import { NextRequest, NextResponse } from 'next/server';
import {
  clearSessionCookie,
  createSessionClient,
  getAppwriteServerConfig,
  SESSION_COOKIE_NAME,
} from '@/lib/appwrite/server';

import { checkRateLimitAsync, getClientIp, invalidateSessionCache, rateLimitResponse, verifyCsrf } from '@/lib/security';
import { clearGroqByokCookie, isHttpsRequest } from '@/lib/groq';

export async function POST(req: NextRequest) {
  const csrf = verifyCsrf(req);
  if (!csrf.valid) return csrf.response;

  const rl = await checkRateLimitAsync(`logout:${getClientIp(req)}`, 120, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);
  const secret = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  invalidateSessionCache(secret);
  const config = getAppwriteServerConfig();

  if (secret && config.configured) {
    try {
      const { account } = createSessionClient(secret);
      await account.deleteSession({ sessionId: 'current' });
    } catch {
      // Ignore already-expired sessions
    }
  }

  const res = NextResponse.json({ ok: true });
  clearSessionCookie(res);
  clearGroqByokCookie(res, isHttpsRequest(req));
  return res;
}
