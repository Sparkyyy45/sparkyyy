import { NextRequest, NextResponse } from 'next/server';
import { getDailyFiveWords, type DictionaryEntry } from '@/lib/dictionary-data';
import { checkRateLimitAsync, getClientIp, rateLimitResponse } from '@/lib/security';
import { distributedCacheGet, distributedCacheSet } from '@/lib/runtime-store';

interface DictApiPhonetic {
  text?: string;
  audio?: string;
}

interface DictApiMeaning {
  partOfSpeech?: string;
  definitions?: { definition?: string; example?: string }[];
  synonyms?: string[];
  antonyms?: string[];
}

interface DictApiEntry {
  word: string;
  phonetic?: string;
  phonetics?: DictApiPhonetic[];
  meanings?: DictApiMeaning[];
}

interface DatamuseCandidate {
  word: string;
  score?: number;
  tags?: string[];
}

const DAILY_THEMES = [
  'eloquent', 'clarify', 'persuade', 'strategy', 'resilient', 'insight', 'negotiate', 'empathy',
  'precision', 'brevity', 'conviction', 'nuance', 'narrative', 'diplomatic', 'decisive', 'curious',
  'articulate', 'candor', 'innovate', 'compose', 'discern', 'amplify', 'synthesize', 'harmonize',
  'leadership', 'credibility', 'momentum', 'perspective', 'pragmatic', 'lucid', 'cogent', 'astute',
  'graceful', 'measured', 'catalyst', 'integrity', 'visionary', 'reconcile', 'calibrate', 'elevate',
  'discipline', 'paradox', 'contrast', 'chronicle', 'rhetoric', 'premise', 'theorem', 'hypothesis',
  'resolve', 'vigilant', 'tenacious', 'adept', 'agile', 'tactful', 'sincere', 'profound',
  'vibrant', 'poise', 'authority', 'dialogue', 'consensus', 'distill', 'galvanize', 'substantiate',
  'reframe', 'underscore', 'navigate', 'adaptable', 'original', 'analytical', 'cohesive', 'salient',
  'inventive', 'eloquence', 'temperate', 'purposeful', 'steward', 'alacrity', 'fortitude', 'equanimity',
  'subtle', 'concise', 'explicit', 'evocative', 'compelling', 'relevant', 'objective', 'candid',
];

const CACHE_TTL_MS = 12 * 60 * 60 * 1000;
const DAILY_TTL_MS = 24 * 60 * 60 * 1000;
const WORD_CACHE = new Map<string, { data: DictionaryEntry | null; expiresAt: number }>();
const DAILY_CACHE = new Map<string, { data: DictionaryEntry[]; expiresAt: number }>();
const AUDIO_PROBE_CACHE = new Map<string, { ok: boolean; expiresAt: number }>();
const MAX_AUDIO_STREAM_BYTES = 2 * 1024 * 1024;

function pruneMap<T extends { expiresAt: number }>(map: Map<string, T>, maxEntries: number) {
  if (map.size < maxEntries) return;
  const now = Date.now();
  for (const [k, v] of map) {
    if (v.expiresAt <= now) map.delete(k);
  }
  if (map.size >= maxEntries) {
    const first = map.keys().next().value;
    if (first) map.delete(first);
  }
}

function isAllowedAudioUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    return (
      parsed.protocol === 'https:' &&
      parsed.hostname === 'api.dictionaryapi.dev' &&
      !parsed.username &&
      !parsed.password &&
      parsed.pathname.startsWith('/media/pronunciations/') &&
      parsed.pathname.endsWith('.mp3') &&
      !parsed.pathname.includes('..')
    );
  } catch {
    return false;
  }
}

async function resolveVerifiedAudioUrl(phonetics?: DictApiPhonetic[]): Promise<string> {
  const candidates = (phonetics || [])
    .map((p) => p.audio?.trim() || '')
    .filter(isAllowedAudioUrl)
    .slice(0, 3);

  if (candidates.length === 0) return '';

  const now = Date.now();
  for (const url of candidates) {
    const cached = AUDIO_PROBE_CACHE.get(url);
    if (cached && cached.expiresAt > now) {
      if (cached.ok) return `/api/dictionary?audio=${encodeURIComponent(url)}`;
    }
  }

  const uncached = candidates.filter((url) => {
    const cached = AUDIO_PROBE_CACHE.get(url);
    return !cached || cached.expiresAt <= now;
  });

  if (uncached.length === 0) return '';

  const checks = await Promise.all(
    uncached.map(async (url) => {
      try {
        const res = await fetch(url, {
          method: 'HEAD',
          signal: AbortSignal.timeout(1000),
          next: { revalidate: 86400 },
        });
        const contentType = res.headers.get('content-type') || '';
        const ok = res.ok && contentType.startsWith('audio/');
        pruneMap(AUDIO_PROBE_CACHE, 500);
        AUDIO_PROBE_CACHE.set(url, { ok, expiresAt: Date.now() + CACHE_TTL_MS });
        return ok ? url : '';
      } catch {
        pruneMap(AUDIO_PROBE_CACHE, 500);
        AUDIO_PROBE_CACHE.set(url, { ok: false, expiresAt: Date.now() + 30 * 60 * 1000 });
        return '';
      }
    })
  );

  const valid = checks.find(Boolean) || '';
  return valid ? `/api/dictionary?audio=${encodeURIComponent(valid)}` : '';
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function getFrequencyScore(tags?: string[]): number {
  if (!tags) return 0;
  for (const tag of tags) {
    if (tag.startsWith('f:')) {
      const val = Number(tag.slice(2));
      return Number.isFinite(val) ? val : 0;
    }
  }
  return 0;
}

async function fetchSingleWord(rawWord: string, skipAudioProbe = false): Promise<DictionaryEntry | null> {
  const clean = rawWord.trim().toLowerCase().replace(/[^a-z-]/g, '');
  if (!clean || clean.length > 40) return null;

  const cached = WORD_CACHE.get(clean);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3200);

  try {
    const [dictRes, synRes, antRes] = await Promise.allSettled([
      fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(clean)}`, {
        signal: controller.signal,
        next: { revalidate: 86400 },
      }),
      fetch(`https://api.datamuse.com/words?rel_syn=${encodeURIComponent(clean)}&max=5`, {
        signal: controller.signal,
        next: { revalidate: 86400 },
      }),
      fetch(`https://api.datamuse.com/words?rel_ant=${encodeURIComponent(clean)}&max=4`, {
        signal: controller.signal,
        next: { revalidate: 86400 },
      }),
    ]);

    if (dictRes.status !== 'fulfilled' || !dictRes.value.ok) {
      pruneMap(WORD_CACHE, 600);
      WORD_CACHE.set(clean, { data: null, expiresAt: Date.now() + 10 * 60 * 1000 });
      return null;
    }

    const entries = (await dictRes.value.json()) as DictApiEntry[];
    const first = entries?.[0];
    if (!first) return null;

    const primaryMeaning = first.meanings?.find((m) => m.definitions?.[0]?.definition) || first.meanings?.[0];
    const primaryDef =
      primaryMeaning?.definitions?.find((d) => d.example && d.definition) ||
      primaryMeaning?.definitions?.[0];

    if (!primaryDef?.definition) return null;

    const audioUrl = skipAudioProbe ? '' : await resolveVerifiedAudioUrl(first.phonetics);
    const phonetic =
      first.phonetic?.trim() ||
      (first.phonetics || []).find((p) => p.text && p.text.trim())?.text?.trim() ||
      '';

    const dmSyns: string[] =
      synRes.status === 'fulfilled' && synRes.value.ok
        ? ((await synRes.value.json()) as { word: string }[])
            .map((x) => x.word)
            .filter((w) => w !== clean)
        : [];
    const dmAnts: string[] =
      antRes.status === 'fulfilled' && antRes.value.ok
        ? ((await antRes.value.json()) as { word: string }[])
            .map((x) => x.word)
            .filter((w) => w !== clean)
        : [];

    const dictSyns = primaryMeaning?.synonyms || [];
    const dictAnts = primaryMeaning?.antonyms || [];

    const synonyms = Array.from(new Set([...dictSyns, ...dmSyns])).slice(0, 4);
    const antonyms = Array.from(new Set([...dictAnts, ...dmAnts])).slice(0, 4);

    const trackPool: DictionaryEntry['track'][] = ['hr', 'pitch', 'tech', 'mun', 'gd', 'impromptu'];
    const track = trackPool[hashString(clean) % trackPool.length];

    const entry: DictionaryEntry = {
      id: `corpus-${clean}`,
      word: first.word.charAt(0).toUpperCase() + first.word.slice(1),
      phonetic,
      audioUrl,
      partOfSpeech: (primaryMeaning?.partOfSpeech || 'word').slice(0, 10),
      meaning: primaryDef.definition,
      replaces: dmSyns[0] ? `basic "${dmSyns[0]}" / vague phrasing` : 'vague everyday phrasing',
      synonyms,
      antonyms,
      example:
        primaryDef.example ||
        `Try framing your point with "${first.word}" to make the idea sharper.`,
      track,
    };

    pruneMap(WORD_CACHE, 600);
    WORD_CACHE.set(clean, { data: entry, expiresAt: Date.now() + CACHE_TTL_MS });
    return entry;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

async function getInfiniteDailyFive(dateKey: string): Promise<DictionaryEntry[]> {
  const cached = DAILY_CACHE.get(dateKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }
  const distCached = await distributedCacheGet<DictionaryEntry[]>(`dict:daily:${dateKey}`);
  if (distCached && distCached.length > 0) {
    DAILY_CACHE.set(dateKey, { data: distCached, expiresAt: Date.now() + DAILY_TTL_MS });
    return distCached;
  }

  const fallback = getDailyFiveWords().entries;
  const epochDays = Math.floor(Date.parse(`${dateKey}T00:00:00Z`) / 86_400_000) || 1;
  const seed = hashString(dateKey);

  // Pick 5 distinct thematic seeds rotated across the infinite calendar
  const selectedThemes: string[] = [];
  for (let i = 0; i < 5; i++) {
    const idx = (epochDays * 5 + i * 17 + (seed % DAILY_THEMES.length)) % DAILY_THEMES.length;
    const theme = DAILY_THEMES[idx];
    if (!selectedThemes.includes(theme)) {
      selectedThemes.push(theme);
    } else {
      selectedThemes.push(DAILY_THEMES[(idx + 7) % DAILY_THEMES.length]);
    }
  }

  const candidateBatches = await Promise.all(
    selectedThemes.map(async (theme, slotIdx) => {
      try {
        const res = await fetch(
          `https://api.datamuse.com/words?ml=${encodeURIComponent(theme)}&md=pf&max=90`,
          {
            signal: AbortSignal.timeout(2800),
            next: { revalidate: 86400 },
          }
        );
        if (!res.ok) return [];
        const raw = (await res.json()) as DatamuseCandidate[];
        const cleanPool = raw
          .filter((item) => {
            const w = item.word || '';
            if (!/^[a-z]{5,14}$/.test(w)) return false;
            if (item.tags?.includes('prop')) return false;
            const freq = getFrequencyScore(item.tags);
            return freq >= 0.35;
          })
          .map((item) => item.word);

        if (cleanPool.length === 0) return [];
        const startOffset = (epochDays * 3 + slotIdx * 11 + seed) % cleanPool.length;
        const rotated: string[] = [];
        for (let k = 0; k < Math.min(6, cleanPool.length); k++) {
          rotated.push(cleanPool[(startOffset + k * 7) % cleanPool.length]);
        }
        return rotated;
      } catch {
        return [];
      }
    })
  );

  const usedWords = new Set<string>();
  const pickedWords: string[] = [];
  for (const batch of candidateBatches) {
    const pick = batch.find((w) => !usedWords.has(w));
    if (pick) {
      usedWords.add(pick);
      pickedWords.push(pick);
    }
  }

  // Enrich each daily word in parallel; fill any miss with remaining candidates or fallback
  const enriched = await Promise.all(
    pickedWords.map((w) => fetchSingleWord(w))
  );

  const finalEntries: DictionaryEntry[] = [];
  for (let i = 0; i < 5; i++) {
    const resolved = enriched[i];
    if (resolved) {
      finalEntries.push(resolved);
    } else {
      // Try backup candidate from slot batch before falling back
      let backupEntry: DictionaryEntry | null = null;
      const backups = candidateBatches[i] || [];
      for (const bw of backups.slice(1, 4)) {
        if (usedWords.has(bw)) continue;
        usedWords.add(bw);
        backupEntry = await fetchSingleWord(bw, true);
        if (backupEntry) break;
      }
      finalEntries.push(backupEntry || fallback[i]);
    }
  }

  pruneMap(DAILY_CACHE, 30);
  DAILY_CACHE.set(dateKey, { data: finalEntries, expiresAt: Date.now() + DAILY_TTL_MS });
  void distributedCacheSet(`dict:daily:${dateKey}`, finalEntries, DAILY_TTL_MS);
  return finalEntries;
}

export async function GET(req: NextRequest) {
  const rl = await checkRateLimitAsync(`dict:${getClientIp(req)}`, 90, 60_000);
  if (!rl.allowed) {
    return rateLimitResponse(rl.retryAfterSec, 'Dictionary lookup limit reached. Try again in a moment.');
  }

  const audioTarget = req.nextUrl.searchParams.get('audio');
  const dailyParam = req.nextUrl.searchParams.get('daily');
  const singleWord = req.nextUrl.searchParams.get('word');

  if (audioTarget) {
    if (!isAllowedAudioUrl(audioTarget)) {
      return NextResponse.json({ error: 'Invalid audio source.' }, { status: 400 });
    }
    try {
      const audioRes = await fetch(audioTarget, {
        signal: AbortSignal.timeout(3000),
        next: { revalidate: 86400 },
      });
      const contentType = audioRes.headers.get('content-type') || '';
      if (!audioRes.ok || !contentType.startsWith('audio/')) {
        return NextResponse.json({ error: 'Audio unavailable.' }, { status: 404 });
      }
      const bytes = await audioRes.arrayBuffer();
      if (bytes.byteLength > MAX_AUDIO_STREAM_BYTES) {
        return NextResponse.json({ error: 'Audio stream too large.' }, { status: 502 });
      }
      return new NextResponse(bytes, {
        status: 200,
        headers: {
          'Content-Type': contentType,
          'Cache-Control': 'public, max-age=86400',
        },
      });
    } catch {
      return NextResponse.json({ error: 'Could not stream audio.' }, { status: 502 });
    }
  }

  if (dailyParam) {
    const cleanDate = /^\d{4}-\d{2}-\d{2}$/.test(dailyParam.trim())
      ? dailyParam.trim()
      : new Date().toISOString().slice(0, 10);
    const items = await getInfiniteDailyFive(cleanDate);
    return NextResponse.json(
      { dateKey: cleanDate, source: 'live-corpus', items },
      { headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800' } }
    );
  }

  if (!singleWord || !singleWord.trim()) {
    return NextResponse.json({ error: 'Word query parameter is required.' }, { status: 400 });
  }

  const entry = await fetchSingleWord(singleWord);
  if (!entry) {
    return NextResponse.json({ found: false, entry: null }, { status: 404 });
  }

  return NextResponse.json(
    { found: true, entry },
    { headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800' } }
  );
}
