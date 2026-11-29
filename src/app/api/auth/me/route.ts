import { NextRequest, NextResponse } from 'next/server';
import {
  clearSessionCookie,
  createSessionClient,
  getAppwriteServerConfig,
  SESSION_COOKIE_NAME,
  type SparkyyyPrefs,
} from '@/lib/appwrite/server';

export async function GET(req: NextRequest) {
  const config = getAppwriteServerConfig();
  const secret = req.cookies.get(SESSION_COOKIE_NAME)?.value;

  if (!config.configured || !secret) {
    return NextResponse.json(
      {
        configured: config.configured,
        authenticated: false,
        user: null,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }

  try {
    const { account } = createSessionClient(secret);
    const user = await account.get<SparkyyyPrefs>();

    return NextResponse.json(
      {
        configured: true,
        authenticated: true,
        user: {
          id: user.$id,
          name: user.name,
          email: user.email,
          prefs: user.prefs || {},
        },
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch {
    const res = NextResponse.json(
      {
        configured: true,
        authenticated: false,
        user: null,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
    clearSessionCookie(res);
    return res;
  }
}
