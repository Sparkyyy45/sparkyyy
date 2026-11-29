import { connection, NextRequest, NextResponse } from 'next/server';
import { GROQ_BYOK_COOKIE_NAME, decryptGroqKey, isValidGroqKeyFormat } from '@/lib/groq';

export async function GET(req: NextRequest) {
  await connection();
  const serverKey = process.env.GROQ_API_KEY?.trim() || '';
  const hasServerKey = isValidGroqKeyFormat(serverKey);
  const userKey = decryptGroqKey(req.cookies.get(GROQ_BYOK_COOKIE_NAME)?.value);
  const hasUserKey = Boolean(userKey);

  return NextResponse.json(
    {
      hasServerKey,
      hasUserKey,
      activeSource: hasUserKey ? 'byok' : hasServerKey ? 'server' : 'none',
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
