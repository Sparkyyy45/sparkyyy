import { NextRequest, NextResponse } from 'next/server';
import {
  clearSessionCookie,
  createSessionClient,
  getAppwriteServerConfig,
  SESSION_COOKIE_NAME,
} from '@/lib/appwrite/server';

import { invalidateSessionCache, verifyCsrf } from '@/lib/security';
import { clearGroqByokCookie, isHttpsRequest } from '@/lib/groq';

export async function POST(req: NextRequest) {
  const csrf = verifyCsrf(req);
  if (!csrf.valid) return csrf.response;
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
