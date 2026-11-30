import { NextRequest, NextResponse } from 'next/server';
import {
  attachSessionCookie,
  createAdminClient,
  createSessionClient,
  getAppwriteServerConfig,
  type SparkyyyPrefs,
} from '@/lib/appwrite/server';
import { checkRateLimitAsync, getClientIp, rateLimitResponse } from '@/lib/security';

export async function GET(req: NextRequest) {
  const rl = await checkRateLimitAsync(`oauth-cb:${getClientIp(req)}`, 60, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  const userId = req.nextUrl.searchParams.get('userId') || '';
  const secret = req.nextUrl.searchParams.get('secret') || '';
  const nextParam = req.nextUrl.searchParams.get('next');
  const origin = req.nextUrl.origin;

  const config = getAppwriteServerConfig();
  if (!config.configured || !userId || !secret) {
    return NextResponse.redirect(`${origin}/login?error=oauth_missing_params`);
  }

  try {
    const { account } = createAdminClient();
    const session = await account.createSession({ userId, secret });

    let redirectPath = nextParam === '/onboarding' ? '/onboarding' : '/dashboard';
    if (session.secret) {
      try {
        const { account: sessionAccount } = createSessionClient(session.secret);
        const user = await sessionAccount.get<SparkyyyPrefs>();
        if (!user.prefs?.onboarding_completed) {
          redirectPath = '/onboarding';
        }
      } catch {
        // Fallback to requested path
      }
    }

    const res = NextResponse.redirect(`${origin}${redirectPath}`);
    if (session.secret) {
      attachSessionCookie(res, session.secret, session.expire);
    }
    return res;
  } catch {
    return NextResponse.redirect(`${origin}/login?error=oauth_failed`);
  }
}
