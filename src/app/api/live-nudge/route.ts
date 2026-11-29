import { NextRequest, NextResponse } from 'next/server';
import { callGroqJsonChat, GROQ_FAST_MODELS, resolveGroqKey } from '@/lib/groq';
import {
  checkRateLimitAsync,
  getClientIp,
  rateLimitResponse,
  requireSessionIfConfigured,
  sanitizeText,
  verifyCsrf,
} from '@/lib/security';

export async function POST(req: NextRequest) {
  const csrf = verifyCsrf(req);
  if (!csrf.valid) return csrf.response;

  const session = await requireSessionIfConfigured(req);
  if (!session.allowed) return session.response;

  const rl = await checkRateLimitAsync(`nudge:${session.userId || getClientIp(req)}`, 40, 60_000);
  if (!rl.allowed) {
    return rateLimitResponse(rl.retryAfterSec, 'Live prompter rate limit reached.');
  }

  const { key: groqKey } = resolveGroqKey(req);
  if (!groqKey) {
    return NextResponse.json({ skipped: true }, { status: 200 });
  }

  try {
    const body = await req.json();
    const topic = sanitizeText(body?.topic, 400);
    const spokenText = sanitizeText(body?.spoken_text, 3000);
    const rawElapsed = Number(body?.elapsed_seconds);
    const elapsedSeconds = Number.isFinite(rawElapsed) ? Math.max(0, Math.min(1800, Math.round(rawElapsed))) : 0;
    const trigger = sanitizeText(body?.trigger, 40);
    const mode = sanitizeText(body?.mode, 60);

    const llmResult = await callGroqJsonChat({
      groqKey,
      models: GROQ_FAST_MODELS,
      systemPrompt:
        'You are Sparkyyy — a witty, warm, quirky sun speaking coach in the speaker’s corner. Keep them on-topic and lively. Return JSON with { directive (<=9 words, playful & direct), suggested_words (1 crisp natural sentence starter <=18 words tailored to their exact prompt) }.',
      userContent: `Track=${JSON.stringify(mode)}, Elapsed=${elapsedSeconds}s, Trigger=${JSON.stringify(trigger)}, Prompt=${JSON.stringify(topic)}, SpokenSoFar=${JSON.stringify(spokenText)}`,
      temperature: 0.4,
      reasoningEffort: 'low',
      maxCompletionTokens: 420,
      timeoutMs: 5000,
    });

    if (!llmResult.ok) {
      return NextResponse.json({ skipped: true }, { status: 200 });
    }

    const parsed = JSON.parse(llmResult.content || '{}');
    return NextResponse.json({
      directive: typeof parsed.directive === 'string' ? parsed.directive : null,
      suggested_words: typeof parsed.suggested_words === 'string' ? parsed.suggested_words : null,
    });
  } catch {
    return NextResponse.json({ skipped: true }, { status: 200 });
  }
}
