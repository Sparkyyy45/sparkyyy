import { connection, NextRequest, NextResponse } from 'next/server';
import {
  attachCsrfCookie,
  CSRF_COOKIE_NAME,
  generateCsrfToken,
  isValidCsrfFormat,
} from '@/lib/security';

export async function GET(req: NextRequest) {
  await connection();
  const existing = req.cookies.get(CSRF_COOKIE_NAME)?.value;
  const token = isValidCsrfFormat(existing) ? existing : generateCsrfToken();

  const res = NextResponse.json(
    { csrfToken: token },
    { headers: { 'Cache-Control': 'no-store' } }
  );
  attachCsrfCookie(res, token, req);
  return res;
}
