import { NextRequest, NextResponse } from 'next/server';
import {
  attachSessionCookie,
  createAdminClient,
  createSessionClient,
  getAppwriteServerConfig,
  parseAppwriteError,
  type SparkyyyPrefs,
} from '@/lib/appwrite/server';
import {
  checkRateLimitAsync,
  getClientIp,
  isValidEmail,
  rateLimitResponse,
  verifyCsrf,
} from '@/lib/security';

export async function POST(req: NextRequest) {
  const csrf = verifyCsrf(req);
  if (!csrf.valid) return csrf.response;

  const ip = getClientIp(req);
  const rl = await checkRateLimitAsync(`login:${ip}`, 25, 5 * 60_000);
  if (!rl.allowed) {
    return rateLimitResponse(rl.retryAfterSec, 'Too many sign-in attempts. Please wait a moment.');
  }

  try {
    let body: { email?: unknown; password?: unknown };
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
    }
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body?.password === 'string' ? body.password : '';

    if (!isValidEmail(email)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }
    if (password.length < 8 || password.length > 128) {
      return NextResponse.json({ error: 'Password must be between 8 and 128 characters.' }, { status: 400 });
    }

    const config = getAppwriteServerConfig();
    if (!config.configured) {
      if (config.hasPartialConfig) {
        return NextResponse.json(
          { error: 'Finish setting APPWRITE_ENDPOINT, APPWRITE_PROJECT_ID, and APPWRITE_API_KEY in .env.local.' },
          { status: 500 }
        );
      }
      return NextResponse.json({ configured: false });
    }

    const { account: adminAccount } = createAdminClient();
    const session = await adminAccount.createEmailPasswordSession({ email, password });

    if (!session.secret) {
      return NextResponse.json(
        { error: 'Appwrite did not return a server session secret. Verify APPWRITE_API_KEY permissions.' },
        { status: 500 }
      );
    }

    const { account: sessionAccount } = createSessionClient(session.secret);
    const user = await sessionAccount.get<SparkyyyPrefs>();

    const res = NextResponse.json({
      configured: true,
      user: {
        id: user.$id,
        name: user.name || email.split('@')[0],
        email: user.email,
        prefs: user.prefs || {},
        onboardingCompleted: Boolean(user.prefs?.onboarding_completed),
      },
    });

    attachSessionCookie(res, session.secret, session.expire);
    return res;
  } catch (err) {
    const { message, status } = parseAppwriteError(err, 'Invalid email or password.');
    return NextResponse.json({ error: message }, { status });
  }
}
