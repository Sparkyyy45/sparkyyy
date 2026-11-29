import { NextRequest, NextResponse } from 'next/server';
import {
  createAdminClient,
  createSessionClient,
  getAppwriteServerConfig,
  parseAppwriteError,
  SESSION_COOKIE_NAME,
  type SparkyyyPrefs,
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

  const rl = await checkRateLimitAsync(`onboarding:${getClientIp(req)}`, 30, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);
  try {
    const body = await req.json();
    const rawLevel = typeof body?.current_level === 'number' ? Math.round(body.current_level) : 2;
    const clampedLevel = Math.max(1, Math.min(5, Number.isFinite(rawLevel) ? rawLevel : 2));
    const prefs: SparkyyyPrefs = {
      selected_tracks: Array.isArray(body?.selected_tracks)
        ? body.selected_tracks.slice(0, 10).map((t: unknown) => sanitizeText(t, 40)).filter(Boolean)
        : ['hr'],
      current_stage: sanitizeText(body?.current_stage, 40) || 'nervous',
      pain_points: Array.isArray(body?.pain_points)
        ? body.pain_points.slice(0, 10).map((p: unknown) => sanitizeText(p, 40)).filter(Boolean)
        : ['blanking'],
      current_level: clampedLevel,
      onboarding_completed: true,
    };
    if (!prefs.selected_tracks?.length) prefs.selected_tracks = ['hr'];
    if (!prefs.pain_points?.length) prefs.pain_points = ['blanking'];

    const config = getAppwriteServerConfig();
    const secret = req.cookies.get(SESSION_COOKIE_NAME)?.value;

    if (!config.configured) {
      return NextResponse.json({
        configured: false,
        savedRemotely: false,
      });
    }

    if (!secret) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }

    const { account } = createSessionClient(secret);
    const user = await account.get<SparkyyyPrefs>();

    await account.updatePrefs<SparkyyyPrefs>({
      prefs: {
        ...user.prefs,
        ...prefs,
      },
    });

    if (config.databaseId && config.profilesCollectionId) {
      const { databases } = createAdminClient();
      const payload = {
        email: user.email,
        full_name: user.name || user.email.split('@')[0],
        selected_tracks: prefs.selected_tracks,
        current_stage: prefs.current_stage,
        pain_points: prefs.pain_points,
        current_level: prefs.current_level,
        onboarding_completed: prefs.onboarding_completed,
      };

      try {
        await databases.updateDocument({
          databaseId: config.databaseId,
          collectionId: config.profilesCollectionId,
          documentId: user.$id,
          data: payload,
        });
      } catch {
        await databases.createDocument({
          databaseId: config.databaseId,
          collectionId: config.profilesCollectionId,
          documentId: user.$id,
          data: payload,
        });
      }
    }

    return NextResponse.json({
      configured: true,
      savedRemotely: true,
    });
  } catch (err) {
    const { message, status } = parseAppwriteError(err, 'Could not save onboarding calibration.');
    return NextResponse.json({ error: message }, { status });
  }
}
