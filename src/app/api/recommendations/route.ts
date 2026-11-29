import { NextRequest, NextResponse } from 'next/server';
import { MICRO_DRILLS } from '@/lib/sparkyyy-data';
import { checkRateLimitAsync, getClientIp, rateLimitResponse } from '@/lib/security';
import { distributedCacheGet, distributedCacheSet } from '@/lib/runtime-store';

export interface InternetRecItem {
  id: string;
  kind: 'MOVIE' | 'NOVEL' | 'BOOK' | '5-MIN DRILL';
  title: string;
  creator: string;
  year?: number | string;
  coverUrl: string;
  takeaway: string;
  durationOrLength: string;
  actionTrack: string;
  externalUrl?: string;
}

const ALLOWED_COVER_HOSTS = new Set([
  'covers.openlibrary.org',
  'm.media-amazon.com',
  'static.tvmaze.com',
  'is1-ssl.mzstatic.com',
  'is2-ssl.mzstatic.com',
  'is3-ssl.mzstatic.com',
  'is4-ssl.mzstatic.com',
  'is5-ssl.mzstatic.com',
]);

const MAX_COVER_BYTES = 3 * 1024 * 1024;
const SEARCH_CACHE_TTL_MS = 30 * 60 * 1000;
const DAILY_CACHE_TTL_MS = 12 * 60 * 60 * 1000;

const SEARCH_CACHE = new Map<string, { data: InternetRecItem[]; expiresAt: number }>();
const DAILY_REC_CACHE = new Map<string, { data: InternetRecItem[]; expiresAt: number }>();

const MOVIE_ROTATION_SEEDS = [
  '12 angry men', 'the social network', 'good will hunting', 'her', 'whiplash',
  'dead poets society', 'spotlight', 'moneyball', 'erin brockovich', 'the king speech',
  'arrival', 'inside out', 'a few good men', 'hidden figures', 'parasite',
  'oppenheimer', 'the post', 'lincoln', 'bridge of spies', 'miss sloane',
  'moonlight', 'the pursuit of happyness', 'charlie wilson war', 'anatomy of a fall',
];

const NOVEL_ROTATION_SEEDS = [
  '1984 george orwell', 'to kill a mockingbird', 'the great gatsby', 'dune frank herbert',
  'brave new world', 'crime and punishment', 'the count of monte cristo', 'klara and the sun',
  'the kite runner', 'animal farm', 'project hail mary', 'meditations marcus aurelius',
  'the secret history', 'piranesi susanna clarke', 'the book thief', 'pachinko',
];

const BOOK_ROTATION_SEEDS = [
  'atomic habits', 'influence robert cialdini', 'thinking fast and slow', 'never split the difference',
  'talk like ted', 'the elements of style', 'made to stick', 'how to win friends',
  'say it well terry szuwalski', 'on writing stephen king', 'crucial conversations', 'quiet susan cain',
  'deep work cal newport', 'start with why', 'the art of clearly thinking', 'storyworthy matthew dicks',
];

function pruneMap<T extends { expiresAt: number }>(map: Map<string, T>, max: number) {
  if (map.size < max) return;
  const now = Date.now();
  for (const [k, v] of map) {
    if (v.expiresAt <= now) map.delete(k);
  }
  if (map.size >= max) {
    const first = map.keys().next().value;
    if (first) map.delete(first);
  }
}

function isAllowedCoverUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    return (
      parsed.protocol === 'https:' &&
      ALLOWED_COVER_HOSTS.has(parsed.hostname) &&
      !parsed.username &&
      !parsed.password &&
      !parsed.pathname.includes('..')
    );
  } catch {
    return false;
  }
}

function toProxiedCoverUrl(rawUrl: string): string {
  const clean = rawUrl.trim();
  if (!isAllowedCoverUrl(clean)) return '';
  return `/api/recommendations?cover=${encodeURIComponent(clean)}`;
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function stripHtmlText(raw: string, maxLen = 160): string {
  const cleaned = raw
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return '';
  return cleaned.length > maxLen ? `${cleaned.slice(0, maxLen).trim()}…` : cleaned;
}

interface ImdbSuggestItem {
  id: string;
  l?: string;
  s?: string;
  y?: number;
  qid?: string;
  i?: { imageUrl?: string };
}

async function fetchImdbMovies(query: string, limit = 6): Promise<InternetRecItem[]> {
  const slug = query
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .trim()
    .replace(/\s+/g, '_');
  if (!slug) return [];
  const firstChar = slug[0];
  if (!/[a-z0-9]/.test(firstChar)) return [];

  try {
    const res = await fetch(
      `https://v3.sg.media-imdb.com/suggestion/${firstChar}/${encodeURIComponent(slug)}.json`,
      {
        signal: AbortSignal.timeout(3000),
        next: { revalidate: 86400 },
      }
    );
    if (!res.ok) return [];
    const data = (await res.json()) as { d?: ImdbSuggestItem[] };
    const list = (data?.d || [])
      .filter(
        (m) =>
          m.l &&
          m.i?.imageUrl &&
          (!m.qid || m.qid === 'movie' || m.qid === 'tvSeries' || m.qid === 'tvMiniSeries')
      )
      .slice(0, limit);

    return list.map((m) => {
      const compactPoster = String(m.i?.imageUrl || '').replace('._V1_.jpg', '._V1_SX480_.jpg');
      return {
        id: `imdb-${m.id}`,
        kind: 'MOVIE',
        title: m.l || 'Film',
        creator: m.s || 'Feature Film',
        year: m.y,
        coverUrl: toProxiedCoverUrl(compactPoster),
        takeaway: `Study pacing, subtext, and vocal cadence from ${m.l}${m.y ? ` (${m.y})` : ''} — notice how key lines land cleanly after a beat.`,
        durationOrLength: m.y ? `${m.y} · Film` : 'Film',
        actionTrack: 'pitch',
        externalUrl: `https://www.imdb.com/title/${m.id}/`,
      };
    });
  } catch {
    return [];
  }
}

interface AppleRssEntry {
  id?: { attributes?: { 'im:id'?: string } };
  'im:name'?: { label?: string };
  'im:artist'?: { label?: string };
  'im:image'?: { label?: string }[];
  category?: { attributes?: { label?: string } };
  summary?: { label?: string };
}

async function fetchAppleTopMovies(limit = 10): Promise<InternetRecItem[]> {
  try {
    const res = await fetch('https://itunes.apple.com/us/rss/topmovies/limit=25/json', {
      signal: AbortSignal.timeout(3200),
      next: { revalidate: 86400 },
    });
    if (!res.ok) return [];
    const data = await res.json();
    const entries: AppleRssEntry[] = Array.isArray(data?.feed?.entry) ? data.feed.entry : [];
    return entries.slice(0, limit).map((e, idx) => {
      const title = e['im:name']?.label || 'Movie';
      const director = e['im:artist']?.label || 'Cinema';
      const genre = e.category?.attributes?.label || 'Feature';
      const rawImg = e['im:image']?.slice(-1)?.[0]?.label || '';
      const hiresImg = rawImg.replace(/\d+x\d+bb/, '400x400bb');
      const snippet = stripHtmlText(e.summary?.label || '', 155) ||
        `Observe character framing, vocal restraint, and scene pacing in "${title}".`;
      const movieId = e.id?.attributes?.['im:id'] || `top-${idx}`;
      return {
        id: `apple-${movieId}`,
        kind: 'MOVIE',
        title,
        creator: `${director} · ${genre}`,
        coverUrl: toProxiedCoverUrl(hiresImg),
        takeaway: snippet,
        durationOrLength: genre,
        actionTrack: 'impromptu',
      };
    });
  } catch {
    return [];
  }
}

interface ItunesEbookItem {
  trackId?: number;
  trackName?: string;
  artistName?: string;
  artworkUrl100?: string;
  genres?: string[];
  releaseDate?: string;
  description?: string;
  trackViewUrl?: string;
}

async function fetchItunesBooks(
  query: string,
  kind: 'NOVEL' | 'BOOK' | 'AUTO',
  limit = 8
): Promise<InternetRecItem[]> {
  try {
    const qParam =
      kind === 'NOVEL' && !query.toLowerCase().includes('fiction') && !query.toLowerCase().includes('novel')
        ? `${query} fiction`
        : query;
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(
      qParam
    )}&media=ebook&entity=ebook&limit=${limit + 4}`;

    const res = await fetch(url, {
      signal: AbortSignal.timeout(4500),
      next: { revalidate: 86400 },
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { results?: ItunesEbookItem[] };
    const filtered = (data?.results || [])
      .filter((b) => b.trackName && b.artworkUrl100)
      .slice(0, limit);

    return filtered.map((b) => {
      const hiresCover = String(b.artworkUrl100 || '').replace('100x100bb', '400x400bb');
      const year = b.releaseDate ? b.releaseDate.slice(0, 4) : '';
      const genres = b.genres || [];
      const hasFictionGenre = genres.some((g) => /fiction|novel|mystery|sci-fi|romance|literature/i.test(g));
      const hasNonFictionGenre = genres.some((g) =>
        /management|leadership|business|self-improvement|psychology|economics|communication|education/i.test(g)
      );
      const resolvedKind: 'NOVEL' | 'BOOK' =
        kind === 'NOVEL'
          ? 'NOVEL'
          : kind === 'BOOK'
          ? 'BOOK'
          : hasFictionGenre && !hasNonFictionGenre
          ? 'NOVEL'
          : 'BOOK';
      const summary =
        stripHtmlText(b.description || '', 155) ||
        `Study narrative flow, clarity, and imagery in "${b.trackName}" by ${b.artistName || 'Author'}.`;

      return {
        id: `ebook-${b.trackId}`,
        kind: resolvedKind,
        title: b.trackName || 'Book',
        creator: b.artistName || 'Author',
        year,
        coverUrl: toProxiedCoverUrl(hiresCover),
        takeaway: summary,
        durationOrLength: year ? `${year} · ${resolvedKind === 'NOVEL' ? 'Novel' : 'Book'}` : resolvedKind === 'NOVEL' ? 'Novel' : 'Book',
        actionTrack: resolvedKind === 'NOVEL' ? 'mun' : 'hr',
        externalUrl: b.trackViewUrl,
      };
    });
  } catch {
    return [];
  }
}

async function getDailyInternetPicks(dateKey: string): Promise<InternetRecItem[]> {
  const cached = DAILY_REC_CACHE.get(dateKey);
  if (cached && cached.expiresAt > Date.now() && cached.data.length >= 4) {
    return cached.data;
  }
  const distCached = await distributedCacheGet<InternetRecItem[]>(`recs:daily:${dateKey}`);
  if (distCached && distCached.length >= 4) {
    DAILY_REC_CACHE.set(dateKey, { data: distCached, expiresAt: Date.now() + DAILY_CACHE_TTL_MS });
    return distCached;
  }

  const epochDays = Math.floor(Date.parse(`${dateKey}T00:00:00Z`) / 86_400_000) || 1;
  const seed = hashString(dateKey);

  const movieSeed = MOVIE_ROTATION_SEEDS[(epochDays + seed) % MOVIE_ROTATION_SEEDS.length];
  const novelSeed = NOVEL_ROTATION_SEEDS[(epochDays * 3 + seed) % NOVEL_ROTATION_SEEDS.length];
  const bookSeed = BOOK_ROTATION_SEEDS[(epochDays * 5 + seed) % BOOK_ROTATION_SEEDS.length];

  const [imdbMovie, appleMovies, novels, books] = await Promise.all([
    fetchImdbMovies(movieSeed, 3),
    fetchAppleTopMovies(6),
    fetchItunesBooks(novelSeed, 'NOVEL', 3),
    fetchItunesBooks(bookSeed, 'BOOK', 3),
  ]);

  const dailyMovie =
    imdbMovie[0] ||
    appleMovies[(epochDays + seed) % Math.max(1, appleMovies.length)] ||
    null;
  const dailyNovel = novels[0] || null;
  const dailyBook = books[0] || null;
  const drillPick = MICRO_DRILLS[epochDays % MICRO_DRILLS.length];

  const drillRec: InternetRecItem = {
    id: `daily-drill-${drillPick.id}`,
    kind: '5-MIN DRILL',
    title: drillPick.title,
    creator: 'sparkyyy Live Studio',
    coverUrl: '',
    takeaway: drillPick.hint,
    durationOrLength: `${drillPick.durationSeconds}s drill`,
    actionTrack: 'impromptu',
  };

  const results = [dailyMovie, dailyNovel, dailyBook, drillRec].filter(
    (item): item is InternetRecItem => Boolean(item)
  );

  if (results.length >= 4) {
    pruneMap(DAILY_REC_CACHE, 30);
    DAILY_REC_CACHE.set(dateKey, { data: results, expiresAt: Date.now() + DAILY_CACHE_TTL_MS });
    void distributedCacheSet(`recs:daily:${dateKey}`, results, DAILY_CACHE_TTL_MS);
  }
  return results;
}

export async function GET(req: NextRequest) {
  const rl = await checkRateLimitAsync(`recs:${getClientIp(req)}`, 90, 60_000);
  if (!rl.allowed) {
    return rateLimitResponse(rl.retryAfterSec, 'Recommendations rate limit reached.');
  }

  const coverTarget = req.nextUrl.searchParams.get('cover');
  if (coverTarget) {
    if (!isAllowedCoverUrl(coverTarget)) {
      return NextResponse.json({ error: 'Invalid cover source.' }, { status: 400 });
    }
    try {
      const imgRes = await fetch(coverTarget, {
        signal: AbortSignal.timeout(4000),
        next: { revalidate: 86400 },
      });
      const contentType = imgRes.headers.get('content-type') || '';
      if (!imgRes.ok || !contentType.startsWith('image/')) {
        return NextResponse.json({ error: 'Cover unavailable.' }, { status: 404 });
      }
      const bytes = await imgRes.arrayBuffer();
      if (bytes.byteLength > MAX_COVER_BYTES) {
        return NextResponse.json({ error: 'Cover exceeds size cap.' }, { status: 502 });
      }
      return new NextResponse(bytes, {
        status: 200,
        headers: {
          'Content-Type': contentType,
          'Cache-Control': 'public, max-age=86400, s-maxage=604800',
        },
      });
    } catch {
      return NextResponse.json({ error: 'Unable to fetch cover.' }, { status: 502 });
    }
  }

  const dailyParam = req.nextUrl.searchParams.get('daily');
  if (dailyParam) {
    const cleanDate = /^\d{4}-\d{2}-\d{2}$/.test(dailyParam.trim())
      ? dailyParam.trim()
      : new Date().toISOString().slice(0, 10);
    const items = await getDailyInternetPicks(cleanDate);
    return NextResponse.json(
      { dateKey: cleanDate, items },
      {
        headers: {
          'Cache-Control':
            items.length >= 4
              ? 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400'
              : 'no-store',
        },
      }
    );
  }

  const rawQuery = (req.nextUrl.searchParams.get('q') || '').trim().slice(0, 80);
  const rawKind = (req.nextUrl.searchParams.get('kind') || 'ALL').toUpperCase();
  const kind = ['ALL', 'MOVIE', 'NOVEL', 'BOOK'].includes(rawKind) ? rawKind : 'ALL';

  const cacheKey = `${kind}:${rawQuery.toLowerCase() || 'featured'}`;
  const cached = SEARCH_CACHE.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return NextResponse.json(
      { items: cached.data, query: rawQuery, kind },
      { headers: { 'Cache-Control': 'public, max-age=1800, stale-while-revalidate=86400' } }
    );
  }

  const tasks: Promise<InternetRecItem[]>[] = [];

  if (kind === 'ALL' || kind === 'MOVIE') {
    if (rawQuery) {
      tasks.push(fetchImdbMovies(rawQuery, kind === 'MOVIE' ? 12 : 6));
    } else {
      tasks.push(fetchAppleTopMovies(kind === 'MOVIE' ? 12 : 6));
    }
  }

  if (kind === 'ALL' && rawQuery) {
    tasks.push(fetchItunesBooks(rawQuery, 'AUTO', 8));
  } else {
    if (kind === 'ALL' || kind === 'NOVEL') {
      const novelQuery = rawQuery || 'bestselling classic literary fiction novel';
      tasks.push(fetchItunesBooks(novelQuery, 'NOVEL', kind === 'NOVEL' ? 12 : 5));
    }
    if (kind === 'ALL' || kind === 'BOOK') {
      const bookQuery = rawQuery || 'communication persuasion psychology leadership';
      tasks.push(fetchItunesBooks(bookQuery, 'BOOK', kind === 'BOOK' ? 12 : 5));
    }
  }

  const settled = await Promise.all(tasks);
  const merged: InternetRecItem[] = [];
  const seenIds = new Set<string>();

  const maxLen = Math.max(0, ...settled.map((arr) => arr.length));
  for (let i = 0; i < maxLen; i++) {
    for (const bucket of settled) {
      const item = bucket[i];
      if (item && !seenIds.has(item.id)) {
        seenIds.add(item.id);
        merged.push(item);
      }
    }
  }

  if (rawQuery) {
    const qLower = rawQuery.toLowerCase();
    const qTokens = qLower.split(/\s+/).filter((t) => t.length >= 2);
    merged.sort((a, b) => {
      const score = (it: InternetRecItem) => {
        const title = it.title.toLowerCase();
        if (title === qLower) return 200;
        if (title.includes(qLower)) return 120;
        return qTokens.reduce((s, tok) => s + (title.includes(tok) ? 25 : 0), 0);
      };
      return score(b) - score(a);
    });
  }

  pruneMap(SEARCH_CACHE, 250);
  SEARCH_CACHE.set(cacheKey, { data: merged, expiresAt: Date.now() + SEARCH_CACHE_TTL_MS });

  return NextResponse.json(
    { items: merged, query: rawQuery, kind },
    { headers: { 'Cache-Control': 'public, max-age=1800, stale-while-revalidate=86400' } }
  );
}
