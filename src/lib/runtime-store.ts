import fs from 'fs';
import os from 'os';
import path from 'path';

interface StoredEntry {
  value: unknown;
  expiresAt: number;
}

interface StoreData {
  rateLimits: Record<string, { count: number; resetAt: number }>;
  cache: Record<string, StoredEntry>;
}

const STORE_FILE = path.join(os.tmpdir(), 'sparkyyy-runtime-store.json');
const MAX_LOCAL_RATE_BUCKETS = 3000;
const MAX_LOCAL_CACHE_ENTRIES = 1000;

const globalStore = globalThis as unknown as {
  __sparkyyyRateMap?: Map<string, { count: number; resetAt: number }>;
  __sparkyyyCacheMap?: Map<string, StoredEntry>;
  __sparkyyyStoreLoaded?: boolean;
  __sparkyyyFlushTimer?: ReturnType<typeof setTimeout> | null;
};

function getMaps() {
  if (!globalStore.__sparkyyyRateMap) globalStore.__sparkyyyRateMap = new Map();
  if (!globalStore.__sparkyyyCacheMap) globalStore.__sparkyyyCacheMap = new Map();

  if (!globalStore.__sparkyyyStoreLoaded) {
    globalStore.__sparkyyyStoreLoaded = true;
    try {
      if (fs.existsSync(STORE_FILE)) {
        const raw = fs.readFileSync(STORE_FILE, 'utf8');
        const parsed = JSON.parse(raw) as Partial<StoreData>;
        const now = Date.now();
        if (parsed.rateLimits && typeof parsed.rateLimits === 'object') {
          for (const [k, v] of Object.entries(parsed.rateLimits)) {
            if (v && typeof v.count === 'number' && typeof v.resetAt === 'number' && v.resetAt > now) {
              globalStore.__sparkyyyRateMap.set(k, { count: v.count, resetAt: v.resetAt });
            }
          }
        }
        if (parsed.cache && typeof parsed.cache === 'object') {
          for (const [k, v] of Object.entries(parsed.cache)) {
            if (v && typeof v.expiresAt === 'number' && v.expiresAt > now) {
              globalStore.__sparkyyyCacheMap.set(k, { value: v.value, expiresAt: v.expiresAt });
            }
          }
        }
      }
    } catch {
      // Ignore corrupt or missing cache file on startup
    }
  }

  return {
    rateMap: globalStore.__sparkyyyRateMap,
    cacheMap: globalStore.__sparkyyyCacheMap,
  };
}

function scheduleFlush() {
  if (globalStore.__sparkyyyFlushTimer) return;
  globalStore.__sparkyyyFlushTimer = setTimeout(() => {
    globalStore.__sparkyyyFlushTimer = null;
    try {
      const { rateMap, cacheMap } = getMaps();
      const now = Date.now();
      const rateLimits: StoreData['rateLimits'] = {};
      for (const [k, v] of rateMap) {
        if (v.resetAt > now) rateLimits[k] = v;
      }
      const cache: StoreData['cache'] = {};
      for (const [k, v] of cacheMap) {
        if (v.expiresAt > now) cache[k] = v;
      }
      const tmpFile = `${STORE_FILE}.${process.pid}.tmp`;
      fs.writeFileSync(tmpFile, JSON.stringify({ rateLimits, cache }), 'utf8');
      fs.renameSync(tmpFile, STORE_FILE);
    } catch {
      // Non-fatal if temp directory is read-only
    }
  }, 250);
  if (typeof globalStore.__sparkyyyFlushTimer.unref === 'function') {
    globalStore.__sparkyyyFlushTimer.unref();
  }
}

function getUpstashConfig(): { url: string; token: string } | null {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim().replace(/\/+$/, '');
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) return null;
  return { url, token };
}

export function checkLocalDurableRateLimit(
  bucketKey: string,
  limit: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number } {
  const { rateMap } = getMaps();
  const now = Date.now();

  if (rateMap.size >= MAX_LOCAL_RATE_BUCKETS) {
    for (const [k, v] of rateMap) {
      if (v.resetAt <= now) rateMap.delete(k);
    }
    if (rateMap.size >= MAX_LOCAL_RATE_BUCKETS) {
      const oldest = rateMap.keys().next().value;
      if (oldest) rateMap.delete(oldest);
    }
  }

  const existing = rateMap.get(bucketKey);
  if (!existing || existing.resetAt <= now) {
    rateMap.set(bucketKey, { count: 1, resetAt: now + windowMs });
    scheduleFlush();
    return { allowed: true, retryAfterSec: 0 };
  }

  if (existing.count >= limit) {
    const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
    return { allowed: false, retryAfterSec };
  }

  existing.count += 1;
  scheduleFlush();
  return { allowed: true, retryAfterSec: 0 };
}

export async function checkDistributedRateLimit(
  bucketKey: string,
  limit: number,
  windowMs: number
): Promise<{ allowed: boolean; retryAfterSec: number }> {
  const upstash = getUpstashConfig();
  if (!upstash) {
    return checkLocalDurableRateLimit(bucketKey, limit, windowMs);
  }

  const windowSlot = Math.floor(Date.now() / windowMs);
  const redisKey = `sparkyyy:rl:${bucketKey}:${windowSlot}`;
  const ttlSec = Math.max(1, Math.ceil(windowMs / 1000));

  try {
    const res = await fetch(`${upstash.url}/pipeline`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${upstash.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify([
        ['INCR', redisKey],
        ['EXPIRE', redisKey, ttlSec, 'NX'],
        ['TTL', redisKey],
      ]),
      signal: AbortSignal.timeout(2500),
    });

    if (!res.ok) {
      return checkLocalDurableRateLimit(bucketKey, limit, windowMs);
    }

    const data = (await res.json()) as { result?: unknown }[];
    const count = Number(data?.[0]?.result);
    const remTtl = Number(data?.[2]?.result);

    if (!Number.isFinite(count)) {
      return checkLocalDurableRateLimit(bucketKey, limit, windowMs);
    }

    if (count > limit) {
      const retryAfterSec = Number.isFinite(remTtl) && remTtl > 0 ? remTtl : ttlSec;
      return { allowed: false, retryAfterSec };
    }

    return { allowed: true, retryAfterSec: 0 };
  } catch {
    return checkLocalDurableRateLimit(bucketKey, limit, windowMs);
  }
}

export async function distributedCacheGet<T>(key: string): Promise<T | null> {
  const upstash = getUpstashConfig();
  if (upstash) {
    try {
      const res = await fetch(`${upstash.url}/get/${encodeURIComponent(`sparkyyy:cache:${key}`)}`, {
        headers: { Authorization: `Bearer ${upstash.token}` },
        signal: AbortSignal.timeout(2000),
      });
      if (res.ok) {
        const data = (await res.json()) as { result?: string | null };
        if (typeof data?.result === 'string') {
          return JSON.parse(data.result) as T;
        }
        return null;
      }
    } catch {
      // Fallback to local durable cache
    }
  }

  const { cacheMap } = getMaps();
  const entry = cacheMap.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    cacheMap.delete(key);
    scheduleFlush();
    return null;
  }
  return entry.value as T;
}

export async function distributedCacheSet<T>(key: string, value: T, ttlMs: number): Promise<void> {
  const upstash = getUpstashConfig();
  if (upstash) {
    const ttlSec = Math.max(1, Math.ceil(ttlMs / 1000));
    try {
      await fetch(`${upstash.url}/set/${encodeURIComponent(`sparkyyy:cache:${key}`)}?EX=${ttlSec}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${upstash.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(value),
        signal: AbortSignal.timeout(2000),
      });
      return;
    } catch {
      // Fallback to local durable cache
    }
  }

  const { cacheMap } = getMaps();
  const now = Date.now();
  if (cacheMap.size >= MAX_LOCAL_CACHE_ENTRIES) {
    for (const [k, v] of cacheMap) {
      if (v.expiresAt <= now) cacheMap.delete(k);
    }
    if (cacheMap.size >= MAX_LOCAL_CACHE_ENTRIES) {
      const oldest = cacheMap.keys().next().value;
      if (oldest) cacheMap.delete(oldest);
    }
  }
  cacheMap.set(key, { value, expiresAt: now + ttlMs });
  scheduleFlush();
}
