import { NextRequest, NextResponse } from 'next/server';
import {
  createAdminClient,
  getAppwriteServerConfig,
  parseAppwriteError,
} from '@/lib/appwrite/server';
import {
  checkRateLimitAsync,
  getClientIp,
  rateLimitResponse,
  sanitizeText,
  verifyCsrf,
} from '@/lib/security';

export async function POST(req: NextRequest) {
  const csrf = verifyCsrf(req);
  if (!csrf.valid) return csrf.response;

  const ip = getClientIp(req);
  const rl = await checkRateLimitAsync(`reset-pw:${ip}`, 10, 15 * 60_000);
  if (!rl.allowed) {
    return rateLimitResponse(
      rl.retryAfterSec,
      'Too many reset attempts. Please wait a few minutes.'
    );
  }

  let body: { userId?: unknown; secret?: unknown; password?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const userId = sanitizeText(body?.userId, 128);
  const secret = sanitizeText(body?.secret, 512);
  const password = typeof body?.password === 'string' ? body.password : '';

  if (!userId || !secret) {
    return NextResponse.json(
      { error: 'Reset link is invalid or expired. Please request a new one.' },
      { status: 400 }
    );
  }

  if (password.length < 8 || password.length > 128) {
    return NextResponse.json(
      { error: 'Password must be between 8 and 128 characters.' },
      { status: 400 }
    );
  }

  const config = getAppwriteServerConfig();
  if (!config.configured) {
    return NextResponse.json(
      { error: 'Cloud authentication is not configured in this environment.' },
      { status: 400 }
    );
  }

  try {
    const { account } = createAdminClient();
    await account.updateRecovery({ userId, secret, password });
    return NextResponse.json({
      ok: true,
      message: 'Your password has been updated. You can now log in.',
    });
  } catch (err) {
    const { message, status } = parseAppwriteError(
      err,
      'Could not reset password. Your link may have expired.'
    );
    return NextResponse.json({ error: message }, { status });
  }
}
