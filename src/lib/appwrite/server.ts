import { NextResponse } from 'next/server';
import { Account, Client, Databases, ID, OAuthProvider } from 'node-appwrite';

export const SESSION_COOKIE_NAME = 'sparkyyy_session';

export interface VocabItem {
  id: string;
  weak: string;
  strong: string;
  track: string;
  example: string;
  synonyms?: string[];
  antonyms?: string[];
  phonetic?: string;
  meaning?: string;
  mastered?: boolean;
  practicedDate?: string;
  custom?: boolean;
}

export interface DrillRecord {
  id: string;
  track: string;
  prompt: string;
  durationSec: number;
  wpm: number;
  clarityScore: number | null;
  structureScore: number | null;
  confidenceScore: number | null;
  eyeContactPct?: number | null;
  posturePct?: number | null;
  aiAnalyzed?: boolean;
  note: string;
  createdAt: string;
}

export interface SparkyyyPrefs {
  selected_tracks?: string[];
  current_stage?: string;
  pain_points?: string[];
  current_level?: number;
  onboarding_completed?: boolean;
  vocab_bank?: VocabItem[];
  recent_drills?: DrillRecord[];
  saved_recs?: string[];
}

export function getAppwriteServerConfig() {
  const endpoint = process.env.APPWRITE_ENDPOINT?.trim() || '';
  const projectId = process.env.APPWRITE_PROJECT_ID?.trim() || '';
  const apiKey = process.env.APPWRITE_API_KEY?.trim() || '';
  const databaseId = process.env.APPWRITE_DATABASE_ID?.trim() || '';
  const profilesCollectionId = process.env.APPWRITE_PROFILES_COLLECTION_ID?.trim() || '';

  return {
    endpoint,
    projectId,
    apiKey,
    databaseId,
    profilesCollectionId,
    configured: Boolean(endpoint && projectId && apiKey),
    hasPartialConfig: Boolean((projectId || apiKey) && !(endpoint && projectId && apiKey)),
  };
}

export function createAdminClient() {
  const { endpoint, projectId, apiKey, configured } = getAppwriteServerConfig();
  if (!configured) {
    throw new Error('Appwrite server environment variables are not configured.');
  }

  const client = new Client().setEndpoint(endpoint).setProject(projectId).setKey(apiKey);
  return {
    client,
    account: new Account(client),
    databases: new Databases(client),
  };
}

export function createSessionClient(sessionSecret: string) {
  const { endpoint, projectId } = getAppwriteServerConfig();
  if (!endpoint || !projectId) {
    throw new Error('Appwrite endpoint or project ID is not configured.');
  }

  const client = new Client().setEndpoint(endpoint).setProject(projectId).setSession(sessionSecret);
  return {
    client,
    account: new Account(client),
  };
}

export function attachSessionCookie(res: NextResponse, secret: string, expire?: string) {
  const maxAge =
    expire && !Number.isNaN(Date.parse(expire))
      ? Math.max(60, Math.floor((Date.parse(expire) - Date.now()) / 1000))
      : 60 * 60 * 24 * 30;

  res.cookies.set(SESSION_COOKIE_NAME, secret, {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge,
  });
}

export function clearSessionCookie(res: NextResponse) {
  res.cookies.set(SESSION_COOKIE_NAME, '', {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 0,
  });
}

export function parseAppwriteError(err: unknown, fallback: string): { message: string; status: number } {
  if (err && typeof err === 'object') {
    const maybeErr = err as { message?: unknown; code?: unknown };
    const code = typeof maybeErr.code === 'number' && maybeErr.code >= 400 && maybeErr.code < 600 ? maybeErr.code : 400;
    if (code >= 500) {
      return { message: fallback, status: code };
    }
    const message = typeof maybeErr.message === 'string' && maybeErr.message.trim() ? maybeErr.message : fallback;
    return { message, status: code };
  }
  return { message: fallback, status: 500 };
}

export { ID, OAuthProvider };
