import { connection, NextRequest, NextResponse } from 'next/server';
import {
  attachCsrfCookie,
  checkRateLimitAsync,
  CSRF_COOKIE_NAME,
  generateCsrfToken,
  getClientIp,
  isValidCsrfFormat,
  rateLimitResponse,
} from '@/lib/security';

export async function GET(req: NextRequest) {
  await connection();
  const rl = await checkRateLimitAsync(`csrf:${getClientIp(req)}`, 300, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  const existing = req.cookies.get(CSRF_COOKIE_NAME)?.value;
  const token = isValidCsrfFormat(existing) ? existing : generateCsrfToken();

  const res = NextResponse.json(
    { csrfToken: token },
    { headers: { 'Cache-Control': 'no-store' } }
  );
  attachCsrfCookie(res, token, req);
  return res;
}
