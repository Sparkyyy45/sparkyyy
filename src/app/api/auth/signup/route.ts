import { NextRequest, NextResponse } from 'next/server';
import {
  attachSessionCookie,
  createAdminClient,
  getAppwriteServerConfig,
  ID,
  parseAppwriteError,
  type SparkyyyPrefs,
} from '@/lib/appwrite/server';
import {
  checkRateLimitAsync,
  getClientIp,
  isValidEmail,
  rateLimitResponse,
  sanitizeText,
  verifyCsrf,
} from '@/lib/security';

export async function POST(req: NextRequest) {
  const csrf = verifyCsrf(req);
  if (!csrf.valid) return csrf.response;

  const ip = getClientIp(req);
  const rl = await checkRateLimitAsync(`signup:${ip}`, 15, 5 * 60_000);
  if (!rl.allowed) {
    return rateLimitResponse(rl.retryAfterSec, 'Too many signup attempts. Please wait a moment.');
  }

  try {
    let body: { name?: unknown; email?: unknown; password?: unknown };
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
    }
    const name = sanitizeText(body?.name, 80);
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body?.password === 'string' ? body.password : '';

    if (name.length < 2) {
      return NextResponse.json(
        { error: 'Please enter your name so sparkyyy knows who it is coaching.' },
        { status: 400 }
      );
    }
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
      return NextResponse.json({
        configured: false,
        user: { name, email, onboardingCompleted: false },
      });
    }

    const { account } = createAdminClient();
    const user = await account.create<SparkyyyPrefs>({
      userId: ID.unique(),
      email,
      password,
      name,
    });

    const session = await account.createEmailPasswordSession({
      email,
      password,
    });

    const res = NextResponse.json({
      configured: true,
      user: {
        id: user.$id,
        name: user.name || name,
        email: user.email,
        onboardingCompleted: false,
      },
    });

    if (session.secret) {
      attachSessionCookie(res, session.secret, session.expire);
    }
    return res;
  } catch (err) {
    const { message, status } = parseAppwriteError(err, 'Could not create account.');
    const friendlyMessage =
      status === 409
        ? 'An account with this email already exists — try logging in instead.'
        : message;
    return NextResponse.json({ error: friendlyMessage }, { status });
  }
}
