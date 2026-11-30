import { NextRequest, NextResponse } from 'next/server';
import {
  createAdminClient,
  getAppwriteServerConfig,
  OAuthProvider,
  parseAppwriteError,
} from '@/lib/appwrite/server';
import { checkRateLimitAsync, getClientIp, rateLimitResponse } from '@/lib/security';

export async function GET(req: NextRequest) {
  const rl = await checkRateLimitAsync(`oauth:${getClientIp(req)}`, 60, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  const modeParam = req.nextUrl.searchParams.get('mode');
  const mode = modeParam === 'signup' ? 'signup' : 'login';
  const config = getAppwriteServerConfig();

  if (!config.configured) {
    return NextResponse.json({
      configured: false,
      error:
        'Google login activates once APPWRITE_ENDPOINT, APPWRITE_PROJECT_ID, and APPWRITE_API_KEY are added in .env.local — you can continue with email below.',
    });
  }

  try {
    const { account } = createAdminClient();
    const origin = req.nextUrl.origin;
    const redirectUrl = await account.createOAuth2Token({
      provider: OAuthProvider.Google,
      success: `${origin}/api/auth/oauth/callback?next=${mode === 'signup' ? '/onboarding' : '/'}`,
      failure: `${origin}/${mode}?error=oauth_failed`,
    });

    return NextResponse.json({
      configured: true,
      url: redirectUrl,
    });
  } catch (err) {
    const { message, status } = parseAppwriteError(err, 'Google sign-in could not start.');
    return NextResponse.json({ error: message }, { status });
  }
}
