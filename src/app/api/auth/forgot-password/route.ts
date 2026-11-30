import { NextRequest, NextResponse } from 'next/server';
import {
  createAdminClient,
  getAppwriteServerConfig,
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
  const rl = await checkRateLimitAsync(`forgot-pw:${ip}`, 10, 15 * 60_000);
  if (!rl.allowed) {
    return rateLimitResponse(
      rl.retryAfterSec,
      'Too many password reset requests. Please wait a few minutes.'
    );
  }

  let body: { email?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (!isValidEmail(email)) {
    return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
  }

  const config = getAppwriteServerConfig();
  if (!config.configured) {
    return NextResponse.json({
      configured: false,
      ok: true,
      message:
        'Local studio mode is active — no cloud password is stored. You can sign in directly.',
    });
  }

  const origin = req.nextUrl.origin;
  const recoveryUrl = `${origin}/reset-password`;

  try {
    const { account } = createAdminClient();
    await account.createRecovery({ email, url: recoveryUrl });
  } catch {
    // Intentionally return a generic success response to prevent account enumeration.
  }

  return NextResponse.json({
    configured: true,
    ok: true,
    message:
      'If an account exists for that email, a password reset link has been sent.',
  });
}
