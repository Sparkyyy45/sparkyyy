import { NextRequest, NextResponse } from 'next/server';
import { resolveGroqKey } from '@/lib/groq';
import {
  checkRateLimitAsync,
  getClientIp,
  rateLimitResponse,
  requireSessionIfConfigured,
  sanitizeText,
  verifyCsrf,
} from '@/lib/security';

const ORPHEUS_MODEL = 'canopylabs/orpheus-v1-english';
const ALLOWED_VOICES = new Set(['troy', 'autumn', 'diana', 'hannah', 'austin', 'daniel']);
const MAX_CHUNKS = 6;
const MAX_CHUNK_CHARS = 175;

function splitIntoOrpheusChunks(text: string): string[] {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];

  const sentences = cleaned
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  for (const sentence of sentences) {
    if (sentence.length <= MAX_CHUNK_CHARS) {
      chunks.push(sentence);
      continue;
    }

    const words = sentence.split(/\s+/);
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (candidate.length > MAX_CHUNK_CHARS) {
        if (current) chunks.push(current);
        current = word.slice(0, MAX_CHUNK_CHARS);
      } else {
        current = candidate;
      }
    }
    if (current) chunks.push(current);
  }

  return chunks.slice(0, MAX_CHUNKS);
}

async function synthesizeChunk(
  groqKey: string,
  voice: string,
  input: string
): Promise<string | null> {
  try {
    const res = await fetch('https://api.groq.com/openai/v1/audio/speech', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${groqKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: ORPHEUS_MODEL,
        voice,
        input,
        response_format: 'wav',
      }),
      signal: AbortSignal.timeout(12_000),
    });

    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    if (!buf.byteLength) return null;
    return Buffer.from(buf).toString('base64');
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  const csrf = verifyCsrf(req);
  if (!csrf.valid) return csrf.response;

  const session = await requireSessionIfConfigured(req);
  if (!session.allowed) return session.response;

  const rl = await checkRateLimitAsync(`tts:${session.userId || getClientIp(req)}`, 30, 60_000);
  if (!rl.allowed) {
    return rateLimitResponse(rl.retryAfterSec, 'Voice synthesis rate limit reached. Try again shortly.');
  }

  const { key: groqKey } = resolveGroqKey(req);
  if (!groqKey) {
    return NextResponse.json({ fallback: 'webspeech', chunks: [] }, { status: 200 });
  }

  try {
    const body = (await req.json()) as {
      text?: unknown;
      segments?: unknown;
      voice?: unknown;
      direction?: unknown;
    };

    const rawVoice = sanitizeText(body?.voice, 24).toLowerCase();
    const voice = ALLOWED_VOICES.has(rawVoice) ? rawVoice : 'troy';

    const rawDirection = sanitizeText(body?.direction, 24).toLowerCase();
    const prefix =
      rawDirection === 'cheerful' || rawDirection === 'warm' || rawDirection === 'curious'
        ? `[${rawDirection}] `
        : '';

    let textSegments: { segmentIndex: number; text: string }[] = [];
    if (Array.isArray(body?.segments)) {
      textSegments = body.segments
        .map((s, segmentIndex) => ({ segmentIndex, raw: sanitizeText(s, 360) }))
        .filter((item) => Boolean(item.raw))
        .flatMap((item) =>
          splitIntoOrpheusChunks(item.raw).map((chunk) => ({
            segmentIndex: item.segmentIndex,
            text: chunk,
          }))
        )
        .slice(0, MAX_CHUNKS);
    } else {
      const fullText = sanitizeText(body?.text, 1200);
      textSegments = splitIntoOrpheusChunks(fullText).map((text, idx) => ({
        segmentIndex: idx,
        text,
      }));
    }

    if (textSegments.length === 0) {
      return NextResponse.json({ error: 'Text is required for synthesis.' }, { status: 400 });
    }

    const audioResults = await Promise.all(
      textSegments.map(async (seg, idx) => {
        const directed =
          idx === 0 && prefix && `${prefix}${seg.text}`.length <= 198
            ? `${prefix}${seg.text}`
            : seg.text;
        const audioBase64 = await synthesizeChunk(groqKey, voice, directed);
        return { segmentIndex: seg.segmentIndex, text: seg.text, audioBase64 };
      })
    );

    if (audioResults.some((item) => !item.audioBase64)) {
      return NextResponse.json({ fallback: 'webspeech', chunks: [] }, { status: 200 });
    }

    return NextResponse.json(
      {
        fallback: null,
        mimeType: 'audio/wav',
        model: ORPHEUS_MODEL,
        voice,
        chunks: audioResults,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch {
    return NextResponse.json({ fallback: 'webspeech', chunks: [] }, { status: 200 });
  }
}
