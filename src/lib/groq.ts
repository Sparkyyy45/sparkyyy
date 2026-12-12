import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { GROQ_KEY_HEADER, isValidGroqKeyFormat } from '@/lib/groq-shared';

export const GROQ_BYOK_COOKIE_NAME = 'sparkyyy_groq_byok';
export { GROQ_KEY_HEADER, isValidGroqKeyFormat };

function getEnvCookieSecret(): string {
  return (
    process.env.GROQ_COOKIE_SECRET?.trim() ||
    process.env.APPWRITE_API_KEY?.trim() ||
    process.env.SESSION_SECRET?.trim() ||
    ''
  );
}

export function hasPersistentCookieSecret(): boolean {
  return Boolean(getEnvCookieSecret());
}

function getCookieCipherKey(): Buffer | null {
  const envSecret = getEnvCookieSecret();
  if (!envSecret) return null;
  return crypto.createHash('sha256').update(`sparkyyy-groq-byok:${envSecret}`).digest();
}

export function encryptGroqKey(apiKey: string): string {
  const key = getCookieCipherKey();
  if (!key) return '';
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(apiKey, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('base64url')}.${tag.toString('base64url')}.${encrypted.toString('base64url')}`;
}

export function decryptGroqKey(token: string | undefined): string {
  if (!token) return '';
  const key = getCookieCipherKey();
  if (!key) return '';
  const parts = token.split('.');
  if (parts.length !== 3) return '';

  try {
    const [ivB64, tagB64, dataB64] = parts;
    const iv = Buffer.from(ivB64, 'base64url');
    const tag = Buffer.from(tagB64, 'base64url');
    const data = Buffer.from(dataB64, 'base64url');

    if (iv.length !== 12 || tag.length !== 16 || data.length === 0) return '';

    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8').trim();
    return isValidGroqKeyFormat(decrypted) ? decrypted : '';
  } catch {
    return '';
  }
}

export function isHttpsRequest(req?: NextRequest): boolean {
  if (!req) return process.env.NODE_ENV === 'production';
  const proto = req.headers.get('x-forwarded-proto')?.split(',')[0]?.trim().toLowerCase();
  if (proto) return proto === 'https';
  return req.nextUrl.protocol === 'https:';
}

export function attachGroqByokCookie(res: NextResponse, apiKey: string, secure: boolean = true) {
  const encrypted = encryptGroqKey(apiKey);
  if (!encrypted) return;
  res.cookies.set(GROQ_BYOK_COOKIE_NAME, encrypted, {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure,
    maxAge: 60 * 60 * 24 * 30,
  });
}

export function clearGroqByokCookie(res: NextResponse, secure: boolean = true) {
  res.cookies.set(GROQ_BYOK_COOKIE_NAME, '', {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure,
    maxAge: 0,
  });
}

export function resolveGroqKey(req: NextRequest): { key: string; source: 'byok' | 'server' | 'none' } {
  const headerKey = req.headers.get(GROQ_KEY_HEADER)?.trim() || '';
  if (isValidGroqKeyFormat(headerKey)) {
    return { key: headerKey, source: 'byok' };
  }

  const cookieToken = req.cookies.get(GROQ_BYOK_COOKIE_NAME)?.value;
  const userKey = decryptGroqKey(cookieToken);
  if (userKey) {
    return { key: userKey, source: 'byok' };
  }

  const serverKey = process.env.GROQ_API_KEY?.trim() || '';
  if (isValidGroqKeyFormat(serverKey)) {
    return { key: serverKey, source: 'server' };
  }

  return { key: '', source: 'none' };
}

export const GROQ_ANALYSIS_MODELS = ['openai/gpt-oss-120b', 'openai/gpt-oss-20b'] as const;
export const GROQ_FAST_MODELS = ['openai/gpt-oss-20b', 'openai/gpt-oss-120b'] as const;

export async function callGroqJsonChat({
  groqKey,
  models,
  systemPrompt,
  userContent,
  temperature = 0.3,
  reasoningEffort = 'low',
  maxCompletionTokens = 1600,
  timeoutMs = 20_000,
}: {
  groqKey: string;
  models: readonly string[];
  systemPrompt: string;
  userContent: string;
  temperature?: number;
  reasoningEffort?: 'low' | 'medium' | 'high';
  maxCompletionTokens?: number;
  timeoutMs?: number;
}): Promise<{ ok: boolean; status: number; content: string; modelUsed: string | null }> {
  let lastStatus = 502;

  for (const model of models) {
    try {
      const payload: Record<string, unknown> = {
        model,
        response_format: { type: 'json_object' },
        temperature,
        max_completion_tokens: maxCompletionTokens,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userContent },
        ],
      };

      if (model.startsWith('openai/gpt-oss')) {
        payload.reasoning_effort = reasoningEffort;
      }

      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${groqKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(timeoutMs),
      });

      if (res.status === 401) {
        return { ok: false, status: 401, content: '', modelUsed: null };
      }

      if (res.ok) {
        const data = await res.json();
        const content = data?.choices?.[0]?.message?.content;
        if (typeof content === 'string' && content.trim()) {
          return { ok: true, status: 200, content, modelUsed: model };
        }
      } else {
        lastStatus = res.status;
      }
    } catch {
      lastStatus = 504;
    }
  }

  return { ok: false, status: lastStatus, content: '', modelUsed: null };
}
