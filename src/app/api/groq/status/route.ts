import { connection, NextRequest, NextResponse } from 'next/server';
import {
  GROQ_BYOK_COOKIE_NAME,
  GROQ_KEY_HEADER,
  decryptGroqKey,
  hasPersistentCookieSecret,
  isValidGroqKeyFormat,
} from '@/lib/groq';
import { checkRateLimitAsync, getClientIp, rateLimitResponse } from '@/lib/security';

export async function GET(req: NextRequest) {
  await connection();
  const rl = await checkRateLimitAsync(`groq-status:${getClientIp(req)}`, 300, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);
  const serverKey = process.env.GROQ_API_KEY?.trim() || '';
  const hasServerKey = isValidGroqKeyFormat(serverKey);
  const headerKey = req.headers.get(GROQ_KEY_HEADER)?.trim() || '';
  const cookieKey = decryptGroqKey(req.cookies.get(GROQ_BYOK_COOKIE_NAME)?.value);
  const hasUserKey = isValidGroqKeyFormat(headerKey) || Boolean(cookieKey);

  return NextResponse.json(
    {
      hasServerKey,
      hasUserKey,
      activeSource: hasUserKey ? 'byok' : hasServerKey ? 'server' : 'none',
      persistentCookieSupported: hasPersistentCookieSecret(),
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
