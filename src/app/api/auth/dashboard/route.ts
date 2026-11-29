import { NextRequest, NextResponse } from 'next/server';
import {
  createSessionClient,
  getAppwriteServerConfig,
  parseAppwriteError,
  SESSION_COOKIE_NAME,
  type DrillRecord,
  type SparkyyyPrefs,
  type VocabItem,
} from '@/lib/appwrite/server';
import {
  checkRateLimitAsync,
  getClientIp,
  rateLimitResponse,
  sanitizeText,
  verifyCsrf,
} from '@/lib/security';

function sanitizeScore(val: unknown): number | null {
  if (val === null || val === undefined) return null;
  const num = Number(val);
  if (!Number.isFinite(num)) return null;
  return Math.max(0, Math.min(100, Math.round(num)));
}

function sanitizeVocabList(items: unknown[]): VocabItem[] {
  return items.slice(0, 60).map((raw, idx) => {
    const item = (raw && typeof raw === 'object' ? raw : {}) as Partial<VocabItem>;
    return {
      id: sanitizeText(item.id, 64) || `vocab-${idx}`,
      weak: sanitizeText(item.weak, 120),
      strong: sanitizeText(item.strong, 120),
      track: sanitizeText(item.track, 40) || 'hr',
      example: sanitizeText(item.example, 280),
      ...(Array.isArray(item.synonyms)
        ? { synonyms: item.synonyms.slice(0, 6).map((s) => sanitizeText(s, 48)).filter(Boolean) }
        : {}),
      ...(Array.isArray(item.antonyms)
        ? { antonyms: item.antonyms.slice(0, 6).map((a) => sanitizeText(a, 48)).filter(Boolean) }
        : {}),
      ...(item.phonetic ? { phonetic: sanitizeText(item.phonetic, 64) } : {}),
      ...(item.meaning ? { meaning: sanitizeText(item.meaning, 280) } : {}),
      ...(typeof item.mastered === 'boolean' ? { mastered: item.mastered } : {}),
      ...(item.practicedDate ? { practicedDate: sanitizeText(item.practicedDate, 16) } : {}),
      ...(typeof item.custom === 'boolean' ? { custom: item.custom } : {}),
    };
  });
}

function sanitizeDrillsList(items: unknown[]): DrillRecord[] {
  return items.slice(0, 15).map((raw, idx) => {
    const d = (raw && typeof raw === 'object' ? raw : {}) as Partial<DrillRecord>;
    const dur = Number(d.durationSec);
    const wpm = Number(d.wpm);
    return {
      id: sanitizeText(d.id, 64) || `drill-${idx}`,
      track: sanitizeText(d.track, 64) || 'Drill',
      prompt: sanitizeText(d.prompt, 320),
      durationSec: Number.isFinite(dur) ? Math.max(1, Math.min(1800, Math.round(dur))) : 60,
      wpm: Number.isFinite(wpm) ? Math.max(0, Math.min(400, Math.round(wpm))) : 0,
      clarityScore: sanitizeScore(d.clarityScore),
      structureScore: sanitizeScore(d.structureScore),
      confidenceScore: sanitizeScore(d.confidenceScore),
      eyeContactPct: sanitizeScore(d.eyeContactPct),
      posturePct: sanitizeScore(d.posturePct),
      aiAnalyzed: Boolean(d.aiAnalyzed),
      note: sanitizeText(d.note, 360),
      createdAt: sanitizeText(d.createdAt, 40) || new Date().toISOString(),
    };
  });
}

function fitPrefsToLimit(prefs: SparkyyyPrefs, maxBytes = 60_000): SparkyyyPrefs {
  const next: SparkyyyPrefs = {
    ...prefs,
    vocab_bank: Array.isArray(prefs.vocab_bank) ? [...prefs.vocab_bank] : undefined,
    recent_drills: Array.isArray(prefs.recent_drills) ? [...prefs.recent_drills] : undefined,
    saved_recs: Array.isArray(prefs.saved_recs) ? [...prefs.saved_recs] : undefined,
  };

  while (Buffer.byteLength(JSON.stringify(next), 'utf8') > maxBytes) {
    if (next.recent_drills && next.recent_drills.length > 5) {
      next.recent_drills.pop();
    } else if (next.vocab_bank && next.vocab_bank.length > 10) {
      next.vocab_bank.pop();
    } else if (next.saved_recs && next.saved_recs.length > 10) {
      next.saved_recs.pop();
    } else {
      break;
    }
  }
  return next;
}

export async function POST(req: NextRequest) {
  const csrf = verifyCsrf(req);
  if (!csrf.valid) return csrf.response;

  const rl = await checkRateLimitAsync(`dashboard:${getClientIp(req)}`, 45, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  try {
    const body = (await req.json()) as Partial<SparkyyyPrefs>;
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

    const nextPrefs: SparkyyyPrefs = {
      ...user.prefs,
      ...(Array.isArray(body.vocab_bank) ? { vocab_bank: sanitizeVocabList(body.vocab_bank) } : {}),
      ...(Array.isArray(body.recent_drills) ? { recent_drills: sanitizeDrillsList(body.recent_drills) } : {}),
      ...(Array.isArray(body.saved_recs)
        ? {
            saved_recs: Array.from(
              new Set(body.saved_recs.slice(0, 40).map((r) => sanitizeText(r, 64)).filter(Boolean))
            ),
          }
        : {}),
    };

    const boundedPrefs = fitPrefsToLimit(nextPrefs);
    await account.updatePrefs<SparkyyyPrefs>({ prefs: boundedPrefs });

    return NextResponse.json({
      configured: true,
      savedRemotely: true,
      prefs: boundedPrefs,
    });
  } catch (err) {
    const { message, status } = parseAppwriteError(err, 'Could not save dashboard updates.');
    return NextResponse.json({ error: message }, { status });
  }
}
