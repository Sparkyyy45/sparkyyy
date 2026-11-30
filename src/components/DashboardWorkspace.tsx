'use client';

import React, { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Check,
  User,
  LogOut,
  KeyRound,
  Clock,
  Menu,
  X,
} from 'lucide-react';
import SparkyyyMascot from './SparkyyyMascot';
import PracticeStudio from './practice/PracticeStudio';
import { csrfHeaders } from '@/lib/csrf-client';

const VocabBankSection = dynamic(() => import('./dashboard/VocabBankSection'), {
  loading: () => (
    <div className="max-w-[960px] mx-auto bg-white rounded-[28px] border border-[#1111110d] p-10 text-center text-[14px] text-[#6f6f6f]">
      Loading daily vocabulary studio...
    </div>
  ),
});

const RecommendationsSection = dynamic(() => import('./dashboard/RecommendationsSection'), {
  loading: () => (
    <div className="max-w-[1040px] mx-auto bg-white rounded-[28px] border border-[#1111110d] p-10 text-center text-[14px] text-[#6f6f6f]">
      Loading curated movies, books, and drills...
    </div>
  ),
});
import {
  PROBLEM_OPTIONS,
  STAGE_OPTIONS,
  TRACK_OPTIONS,
} from '@/lib/sparkyyy-data';
import type { DrillRecord, VocabItem } from '@/lib/appwrite/server';

type TabKey = 'practice' | 'vocab' | 'recommendations' | 'profile';

interface UserState {
  authenticated: boolean;
  configured: boolean;
  name: string;
  email: string;
  tracks: string[];
  stage: string;
  problems: string[];
  level: number;
  vocabBank: VocabItem[];
  recentDrills: DrillRecord[];
  savedRecs: string[];
}

const DEFAULT_STATE: UserState = {
  authenticated: false,
  configured: false,
  name: 'Speaker',
  email: '',
  tracks: ['hr'],
  stage: 'nervous',
  problems: ['blanking', 'fillers'],
  level: 2,
  vocabBank: [],
  recentDrills: [],
  savedRecs: [],
};

export default function DashboardWorkspace() {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>('practice');
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<UserState>(DEFAULT_STATE);

  const [activeTrackId, setActiveTrackId] = useState('hr');
  const [pendingPracticePrompt, setPendingPracticePrompt] = useState('');

  // Profile & Groq BYOK + Server Fallback State
  const [groqKeyInput, setGroqKeyInput] = useState('');
  const [hasUserGroqKey, setHasUserGroqKey] = useState(false);
  const [hasServerGroqKey, setHasServerGroqKey] = useState(false);
  const [groqStatus, setGroqStatus] = useState('');
  const [showGroqModal, setShowGroqModal] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState('');

  useEffect(() => {
    if (!showGroqModal && !mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowGroqModal(false);
        setMobileMenuOpen(false);
        setGroqStatus('');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showGroqModal, mobileMenuOpen]);

  useEffect(() => {
    let active = true;

    async function hydrateDashboard() {
      let nextState = { ...DEFAULT_STATE };

      try {
        // Scrub any legacy plaintext key from localStorage
        localStorage.removeItem('sparkyyy_groq_key');

        const rawLocal = localStorage.getItem('sparkyyy_profile');
        if (rawLocal) {
          const parsed = JSON.parse(rawLocal);
          nextState = {
            ...nextState,
            name: parsed.name || nextState.name,
            email: parsed.email || '',
            tracks: Array.isArray(parsed.tracks) && parsed.tracks.length > 0 ? parsed.tracks : nextState.tracks,
            stage: parsed.currentStage || nextState.stage,
            problems:
              Array.isArray(parsed.painPoints) && parsed.painPoints.length > 0
                ? parsed.painPoints
                : nextState.problems,
            level: parsed.level || nextState.level,
            vocabBank: Array.isArray(parsed.vocabBank) ? parsed.vocabBank : [],
            recentDrills: Array.isArray(parsed.recentDrills) ? parsed.recentDrills : [],
            savedRecs: Array.isArray(parsed.savedRecs) ? parsed.savedRecs : [],
          };
        }

        const [meRes, groqRes] = await Promise.all([
          fetch('/api/auth/me', { credentials: 'same-origin', cache: 'no-store' }),
          fetch('/api/groq/status', { credentials: 'same-origin', cache: 'no-store' }),
        ]);

        if (groqRes.ok && active) {
          const groqData = await groqRes.json();
          setHasServerGroqKey(Boolean(groqData?.hasServerKey));
          setHasUserGroqKey(Boolean(groqData?.hasUserKey));
        }

        if (meRes.ok && active) {
          const data = await meRes.json();
          if (data?.authenticated && data?.user) {
            const prefs = data.user.prefs || {};
            nextState = {
              authenticated: true,
              configured: Boolean(data.configured),
              name: data.user.name || 'Speaker',
              email: data.user.email || '',
              tracks:
                Array.isArray(prefs.selected_tracks) && prefs.selected_tracks.length > 0
                  ? prefs.selected_tracks
                  : DEFAULT_STATE.tracks,
              stage: prefs.current_stage || DEFAULT_STATE.stage,
              problems:
                Array.isArray(prefs.pain_points) && prefs.pain_points.length > 0
                  ? prefs.pain_points
                  : DEFAULT_STATE.problems,
              level: typeof prefs.current_level === 'number' ? prefs.current_level : DEFAULT_STATE.level,
              vocabBank: Array.isArray(prefs.vocab_bank) ? prefs.vocab_bank : [],
              recentDrills: Array.isArray(prefs.recent_drills) ? prefs.recent_drills : [],
              savedRecs: Array.isArray(prefs.saved_recs) ? prefs.saved_recs : [],
            };
            persistLocalProfile(nextState);
          } else if (data?.configured) {
            router.replace('/login');
            return;
          } else {
            nextState.configured = Boolean(data?.configured);
          }
        }
      } catch {
        // Keep graceful defaults
      }

      if (active) {
        setUser(nextState);
        setActiveTrackId(nextState.tracks[0] || 'hr');
        setLoading(false);
      }
    }

    hydrateDashboard();
    return () => {
      active = false;
    };
  }, [router]);

  function persistLocalProfile(updated: UserState) {
    try {
      const existingRaw = localStorage.getItem('sparkyyy_profile');
      const existing = existingRaw ? JSON.parse(existingRaw) : {};
      localStorage.setItem(
        'sparkyyy_profile',
        JSON.stringify({
          ...existing,
          name: updated.name,
          email: updated.email,
          tracks: updated.tracks,
          currentStage: updated.stage,
          painPoints: updated.problems,
          level: updated.level,
          vocabBank: updated.vocabBank,
          recentDrills: updated.recentDrills,
          savedRecs: updated.savedRecs,
          onboardingCompleted: true,
        })
      );
    } catch {
      // ignore storage errors
    }
  }

  async function syncDashboardPrefs(partial: {
    vocab_bank?: VocabItem[];
    recent_drills?: DrillRecord[];
    saved_recs?: string[];
  }) {
    try {
      const res = await fetch('/api/auth/dashboard', {
        method: 'POST',
        headers: await csrfHeaders({ 'Content-Type': 'application/json' }),
        credentials: 'same-origin',
        body: JSON.stringify(partial),
      });
      if (res.status === 401 && user.configured) {
        router.replace('/login');
      }
    } catch {
      // silent background sync
    }
  }

  function handleRecordCompleted(record: DrillRecord) {
    const updatedDrills = [record, ...user.recentDrills].slice(0, 15);
    const nextUser = { ...user, recentDrills: updatedDrills };
    setUser(nextUser);
    persistLocalProfile(nextUser);
    void syncDashboardPrefs({ recent_drills: updatedDrills });
  }

  function handleSaveVocab(item: VocabItem) {
    const exists = user.vocabBank.some((v) => v.id === item.id);
    const updatedVocab = exists
      ? user.vocabBank.filter((v) => v.id !== item.id)
      : [{ ...item, mastered: false }, ...user.vocabBank];
    const nextUser = { ...user, vocabBank: updatedVocab };
    setUser(nextUser);
    persistLocalProfile(nextUser);
    void syncDashboardPrefs({ vocab_bank: updatedVocab });
  }

  function handleToggleMastered(id: string) {
    const updatedVocab = user.vocabBank.map((v) =>
      v.id === id ? { ...v, mastered: !v.mastered } : v
    );
    const nextUser = { ...user, vocabBank: updatedVocab };
    setUser(nextUser);
    persistLocalProfile(nextUser);
    void syncDashboardPrefs({ vocab_bank: updatedVocab });
  }

  function handleToggleRec(id: string) {
    const exists = user.savedRecs.includes(id);
    const updatedRecs = exists
      ? user.savedRecs.filter((r) => r !== id)
      : [id, ...user.savedRecs];
    const nextUser = { ...user, savedRecs: updatedRecs };
    setUser(nextUser);
    persistLocalProfile(nextUser);
    void syncDashboardPrefs({ saved_recs: updatedRecs });
  }

  function handleToggleProfileTrack(id: string) {
    const exists = user.tracks.includes(id);
    if (exists && user.tracks.length === 1) return;
    setUser((prev) => ({
      ...prev,
      tracks: exists ? prev.tracks.filter((t) => t !== id) : [...prev.tracks, id],
    }));
    setProfileFeedback('');
  }

  function handleToggleProfileProblem(id: string) {
    const exists = user.problems.includes(id);
    if (exists && user.problems.length === 1) return;
    setUser((prev) => ({
      ...prev,
      problems: exists ? prev.problems.filter((p) => p !== id) : [...prev.problems, id],
    }));
    setProfileFeedback('');
  }

  async function handleSaveCalibration() {
    setProfileSaving(true);
    setProfileFeedback('');
    const stageObj = STAGE_OPTIONS.find((s) => s.id === user.stage) || STAGE_OPTIONS[1];
    const updated = { ...user, level: stageObj.level };
    setUser(updated);
    persistLocalProfile(updated);

    try {
      const res = await fetch('/api/auth/onboarding', {
        method: 'POST',
        headers: await csrfHeaders({ 'Content-Type': 'application/json' }),
        credentials: 'same-origin',
        body: JSON.stringify({
          selected_tracks: updated.tracks,
          current_stage: updated.stage,
          pain_points: updated.problems,
          current_level: updated.level,
          onboarding_completed: true,
        }),
      });
      const data = await res.json();
      setProfileFeedback(
        data?.savedRemotely
          ? 'Calibration saved to your Appwrite account.'
          : 'Calibration saved locally.'
      );
    } catch {
      setProfileFeedback('Saved locally.');
    } finally {
      setProfileSaving(false);
    }
  }

  async function handleValidateGroqKey(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = groqKeyInput.trim();
    if (!trimmed) {
      await handleClearGroqKey();
      return;
    }

    setGroqStatus('Validating key...');
    try {
      const res = await fetch('/api/groq/validate', {
        method: 'POST',
        credentials: 'same-origin',
        headers: await csrfHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ apiKey: trimmed }),
      });
      const data = await res.json();
      if (data?.valid) {
        setHasUserGroqKey(true);
        setGroqKeyInput('');
        setGroqStatus('Verified & stored in an encrypted HttpOnly session cookie.');
      } else {
        setGroqStatus(data?.error || 'Could not verify Groq key.');
      }
    } catch {
      setGroqStatus('Unable to reach Groq API.');
    }
  }

  async function handleClearGroqKey() {
    try {
      await fetch('/api/groq/validate', {
        method: 'DELETE',
        headers: await csrfHeaders(),
        credentials: 'same-origin',
      });
    } catch {
      // Ignore network errors on clear
    }
    localStorage.removeItem('sparkyyy_groq_key');
    setGroqKeyInput('');
    setHasUserGroqKey(false);
    setGroqStatus('Personal Groq key cleared from server session.');
  }

  async function handleLogout() {
    await fetch('/api/auth/logout', {
      method: 'POST',
      headers: await csrfHeaders(),
      credentials: 'same-origin',
    });
    localStorage.removeItem('sparkyyy_profile');
    localStorage.removeItem('sparkyyy_groq_key');
    router.push('/login');
  }

  const firstName = user.name.split(' ')[0] || 'Speaker';
  const activeTrack = TRACK_OPTIONS.find((t) => t.id === activeTrackId) || TRACK_OPTIONS[0];
  const stageObj = STAGE_OPTIONS.find((s) => s.id === user.stage) || STAGE_OPTIONS[1];
  const savedVocabIds = useMemo(() => new Set(user.vocabBank.map((v) => v.id)), [user.vocabBank]);
  const userByokActive = hasUserGroqKey;

  const { dayStreak, avgScore } = useMemo(() => {
    const scored = user.recentDrills
      .map((d) => d.confidenceScore)
      .filter((s): s is number => typeof s === 'number');
    const avg = scored.length > 0 ? Math.round(scored.reduce((a, b) => a + b, 0) / scored.length) : null;

    if (user.recentDrills.length === 0) {
      return { dayStreak: 0, avgScore: avg };
    }

    const toLocalKey = (date: Date) =>
      `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

    const daySet = new Set(
      user.recentDrills
        .map((d) => {
          const parsed = new Date(d.createdAt);
          return Number.isNaN(parsed.getTime()) ? '' : toLocalKey(parsed);
        })
        .filter(Boolean)
    );

    const cursor = new Date();
    if (!daySet.has(toLocalKey(cursor))) {
      cursor.setDate(cursor.getDate() - 1);
    }

    let streak = 0;
    while (daySet.has(toLocalKey(cursor))) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }

    return { dayStreak: streak, avgScore: avg };
  }, [user.recentDrills]);

  const navTabs: { key: TabKey; label: string }[] = [
    { key: 'practice', label: 'Practice' },
    { key: 'vocab', label: 'Vocab Bank' },
    { key: 'recommendations', label: 'Recommendations' },
    { key: 'profile', label: 'Profile' },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-[#fafaf8] flex flex-col items-center justify-center gap-3">
        <SparkyyyMascot size={56} mood="wave" />
        <p className="text-[14px] font-medium text-[#6f6f6f]">Opening your sparkyyy studio...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fafaf8] text-[#111111]">
      {/* Clean Minimal Top Header */}
      <header className="sticky top-0 z-40 bg-[#fafaf8]/92 backdrop-blur-xl border-b border-[#1111110b]">
        <div className="max-w-[1160px] mx-auto h-[62px] sm:h-[74px] px-3.5 sm:px-5 md:px-8 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <SparkyyyMascot size={26} animate={false} />
            <span className="font-brand text-[19px] sm:text-[20px] font-extrabold tracking-[-0.04em] text-[#111111]">
              sparkyyy
            </span>
          </Link>

          <nav
            aria-label="Dashboard sections"
            className="hidden lg:flex items-center gap-1 px-1.5 py-1.5 rounded-full bg-[#f1f1f1] border border-[#11111108]"
          >
            {navTabs.map((item) => {
              const active = tab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTab(item.key)}
                  className={`px-4 py-1.5 rounded-full text-[13px] font-medium transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-white text-[#111111] shadow-[0_1px_3px_rgba(0,0,0,0.08)]'
                      : 'text-[#6f6f6f] hover:text-[#111111]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <span className="lg:hidden px-2.5 py-1 rounded-full bg-[#f1f1f1] text-[11.5px] font-semibold text-[#111111]">
              {navTabs.find((t) => t.key === tab)?.label}
            </span>

            <button
              type="button"
              onClick={() => setShowGroqModal(true)}
              className={`pill-taffy px-2.5 sm:px-3 py-1.5 text-[12px] font-medium cursor-pointer gap-1.5 ${
                userByokActive
                  ? 'border-[#10b981]/50 text-[#047857]'
                  : hasServerGroqKey
                  ? 'border-[#2563eb]/35 text-[#2563eb]'
                  : 'border-[#f59e0b]/50 text-[#b45309]'
              }`}
              title="Configure your personal Groq API key"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {userByokActive ? 'Your Groq Key' : hasServerGroqKey ? 'Groq Active' : 'Add Groq Key'}
              </span>
            </button>

            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#11111110] text-[12.5px] font-medium text-[#4b5563]">
              <span
                className={`w-2 h-2 rounded-full ${
                  user.authenticated ? 'bg-[#10b981]' : 'bg-[#f59e0b]'
                }`}
              />
              {firstName}
            </span>

            <button
              type="button"
              onClick={handleLogout}
              className="hidden lg:inline-flex pill-taffy px-3.5 py-1.5 text-[12.5px] font-medium text-[#111111] hover:bg-[#f7f7f7] cursor-pointer gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign out</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              aria-label={mobileMenuOpen ? 'Close dashboard menu' : 'Open dashboard menu'}
              aria-expanded={mobileMenuOpen}
              className="lg:hidden w-9 h-9 rounded-full bg-[#111111] text-white flex items-center justify-center cursor-pointer shrink-0"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile & Tablet Slide-Down Menu Drawer (saves vertical space when closed) */}
        {mobileMenuOpen && (
          <div className="lg:hidden px-4 pb-4 pt-2 border-t border-[#11111108] bg-[#fafaf8]/98 backdrop-blur-xl space-y-3">
            <div className="grid grid-cols-1 gap-1.5">
              {navTabs.map((item) => {
                const active = tab === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      setTab(item.key);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full px-4 py-2.5 rounded-2xl text-[14px] font-semibold text-left flex items-center justify-between transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#111111] text-white'
                        : 'bg-white border border-[#1111110a] text-[#4b5563] hover:text-[#111111]'
                    }`}
                  >
                    <span>{item.label}</span>
                    {active && <Check className="w-4 h-4 text-[#60a5fa]" />}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#11111108]">
              <span className="inline-flex items-center gap-2 text-[12.5px] font-medium text-[#4b5563]">
                <span
                  className={`w-2 h-2 rounded-full ${
                    user.authenticated ? 'bg-[#10b981]' : 'bg-[#f59e0b]'
                  }`}
                />
                {user.name}
              </span>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  void handleLogout();
                }}
                className="pill-taffy px-3.5 py-1.5 text-[12.5px] font-medium text-[#111111] gap-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" /> Sign out
              </button>
            </div>
          </div>
        )}
      </header>

      <main id="main-content" className="max-w-[1160px] mx-auto px-3.5 sm:px-5 md:px-8 py-5 sm:py-8 md:py-12 space-y-6 sm:space-y-10">
        {/* Breathable Single-Row Greeting Strip */}
        <section className="max-w-[880px] mx-auto flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4 pb-1">
          <div className="min-w-0">
            <p className="text-[11.5px] sm:text-[12px] font-semibold uppercase tracking-wider text-[#2563eb] mb-1">
              {activeTrack.shortLabel} · {stageObj.captionMode}
            </p>
            <h1 className="text-[23px] sm:text-[28px] md:text-[36px] font-medium tracking-[-0.035em] leading-[1.15] text-[#111111]">
              Hey <span className="font-serif-italic text-[#2563eb]">{firstName}</span>, ready for a rep?
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3.5 sm:gap-5 text-[13px] text-[#6f6f6f] shrink-0">
            {dayStreak > 0 && (
              <span className="px-2.5 py-0.5 rounded-full bg-[#fce6d4] text-[#c2410c] font-semibold text-[12px]">
                {dayStreak}d streak
              </span>
            )}
            <span>
              <strong className="text-[#111111] font-semibold">{user.recentDrills.length}</strong> drills
            </span>
            {avgScore !== null && (
              <span>
                <strong className="text-[#2563eb] font-semibold">{avgScore}</strong> avg score
              </span>
            )}
            <span>
              <strong className="text-[#111111] font-semibold">{user.vocabBank.length}</strong> saved vocab
            </span>
          </div>
        </section>

        {/* ───────── SECTION 1: BREATHABLE PRACTICE WORKSPACE ───────── */}
        {tab === 'practice' && (
          <div className="space-y-10">
            <PracticeStudio
              activeTrackId={activeTrackId}
              onChangeTrack={setActiveTrackId}
              initialPrompt={pendingPracticePrompt}
              onConsumeInitialPrompt={() => setPendingPracticePrompt('')}
              userTracks={user.tracks}
              userStage={user.stage}
              userProblems={user.problems}
              hasUserGroqKey={hasUserGroqKey}
              hasServerGroqKey={hasServerGroqKey}
              savedVocabIds={savedVocabIds}
              onSaveVocabUpgrade={(item) => {
                if (!savedVocabIds.has(item.id)) handleSaveVocab(item);
              }}
              onRecordCompleted={handleRecordCompleted}
              onOpenGroqModal={() => setShowGroqModal(true)}
            />

            {user.recentDrills.length > 0 && (
              <section className="max-w-[880px] mx-auto space-y-3 pt-2">
                <h3 className="text-[13.5px] font-semibold text-[#4b5563] flex items-center gap-1.5 px-1">
                  <Clock className="w-3.5 h-3.5 text-[#2563eb]" /> Recent sessions
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {user.recentDrills.slice(0, 6).map((d) => (
                    <div
                      key={d.id}
                      className="rounded-2xl bg-white border border-[#1111110c] px-4 py-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-semibold text-[#111111] truncate">{d.track}</p>
                        <p className="text-[12px] text-[#6f6f6f] mt-0.5">
                          {d.durationSec}s{d.wpm > 0 ? ` · ${d.wpm} WPM` : ''}
                        </p>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-full text-[12px] font-semibold shrink-0 ${
                          d.confidenceScore !== null
                            ? 'bg-[#eff6ff] text-[#2563eb]'
                            : 'bg-[#f5f5f3] text-[#6f6f6f]'
                        }`}
                      >
                        {d.confidenceScore !== null ? d.confidenceScore : 'Local'}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        {/* ───────── SECTION 2: DAILY 5 & FULL SPEAKING DICTIONARY ───────── */}
        {tab === 'vocab' && (
          <VocabBankSection
            savedVocab={user.vocabBank}
            activeTrackId={activeTrackId}
            onSaveEntry={handleSaveVocab}
            onToggleMastered={handleToggleMastered}
            onPracticeWord={(trackId) => {
              setActiveTrackId(trackId);
              setTab('practice');
            }}
          />
        )}

        {/* ───────── SECTION 3: MOVIES, NOVELS, BOOKS & DRILLS ───────── */}
        {tab === 'recommendations' && (
          <RecommendationsSection
            userTracks={user.tracks}
            userProblems={user.problems}
            savedRecIds={user.savedRecs}
            onToggleSave={handleToggleRec}
            onPracticeTrack={(trackId, reviewPrompt) => {
              setActiveTrackId(trackId);
              setPendingPracticePrompt(reviewPrompt || '');
              setTab('practice');
            }}
          />
        )}

        {/* ───────── SECTION 4: PROFILE & BYOK GROQ SETTINGS ───────── */}
        {tab === 'profile' && (
          <div className="max-w-[960px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
            <div className="lg:col-span-7 bg-white rounded-[24px] sm:rounded-[28px] border border-[#1111110d] p-5 sm:p-7 md:p-8 space-y-6">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-full bg-[#eff6ff] text-[#2563eb] flex items-center justify-center shrink-0">
                  <User className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="text-[19px] sm:text-[20px] font-semibold tracking-[-0.02em] text-[#111111] truncate">
                    {user.name}
                  </h2>
                  <p className="text-[12.5px] sm:text-[13px] text-[#6f6f6f] break-all">
                    {user.email || 'Local profile'}
                  </p>
                  <p className="text-[11.5px] font-medium text-[#2563eb] mt-0.5">
                    {user.authenticated ? 'Synced with Appwrite' : 'Local browser profile'}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-[12px] font-semibold uppercase tracking-wider text-[#6f6f6f] mb-2.5">
                  Active speaking tracks
                </p>
                <div className="flex flex-wrap gap-2">
                  {TRACK_OPTIONS.map((t) => {
                    const active = user.tracks.includes(t.id);
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => handleToggleProfileTrack(t.id)}
                        className={`px-3.5 py-2 rounded-full text-[13px] font-medium cursor-pointer inline-flex items-center gap-1.5 border ${
                          active
                            ? 'bg-[#111111] text-white border-[#111111]'
                            : 'bg-[#fafaf8] text-[#4b5563] border-[#11111114]'
                        }`}
                      >
                        {active && <Check className="w-3.5 h-3.5 text-[#60a5fa]" />}
                        {t.shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-[12px] font-semibold uppercase tracking-wider text-[#6f6f6f] mb-2.5">
                  Guided captions mode
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {STAGE_OPTIONS.map((s) => {
                    const active = user.stage === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          setUser((prev) => ({ ...prev, stage: s.id }));
                          setProfileFeedback('');
                        }}
                        className={`p-3.5 rounded-2xl border text-left cursor-pointer ${
                          active
                            ? 'bg-[#eff6ff] border-[#2563eb]'
                            : 'bg-[#fafaf8] border-[#11111114]'
                        }`}
                      >
                        <p className="text-[13.5px] font-semibold text-[#111111]">{s.shortLabel}</p>
                        <p className="text-[12px] text-[#6f6f6f] mt-0.5">{s.captionMode}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-[12px] font-semibold uppercase tracking-wider text-[#6f6f6f] mb-2.5">
                  Focus alerts
                </p>
                <div className="flex flex-wrap gap-2">
                  {PROBLEM_OPTIONS.map((p) => {
                    const active = user.problems.includes(p.id);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => handleToggleProfileProblem(p.id)}
                        className={`px-3.5 py-2 rounded-2xl text-[12.5px] font-medium cursor-pointer border text-left ${
                          active
                            ? 'bg-[#111111] text-white border-[#111111]'
                            : 'bg-[#fafaf8] text-[#4b5563] border-[#11111114]'
                        }`}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {profileFeedback && (
                <div className="rounded-xl bg-[#eff6ff] border border-[#bfdbfe] px-4 py-2.5 text-[13px] font-medium text-[#1d4ed8]">
                  {profileFeedback}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  disabled={profileSaving}
                  onClick={handleSaveCalibration}
                  className="btn-taffy-dark !px-6 !py-3 !text-[14px]"
                >
                  {profileSaving ? 'Saving...' : 'Save calibration'}
                </button>
                <Link
                  href="/onboarding"
                  className="pill-taffy px-5 py-2.5 text-[13.5px] font-medium text-[#111111] hover:bg-[#f7f7f7]"
                >
                  Re-run full onboarding
                </Link>
              </div>
            </div>

            <form
              onSubmit={handleValidateGroqKey}
              className="lg:col-span-5 bg-white rounded-[28px] border border-[#1111110d] p-7 space-y-4"
            >
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-full bg-[#fce6d4] text-[#ea580c] flex items-center justify-center">
                  <KeyRound className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-[16px] font-semibold text-[#111111]">
                    Groq API Key (BYOK)
                  </h3>
                  <p className="text-[12px] text-[#6f6f6f]">
                    {userByokActive
                      ? 'Active — using your own key'
                      : hasServerGroqKey
                      ? 'Optional — server fallback active'
                      : 'Required for Whisper + AI critique'}
                  </p>
                </div>
              </div>
              <p className="text-[13px] text-[#6f6f6f] leading-relaxed">
                Paste your own free Groq key (gsk_...) to power Whisper Large v3 Turbo transcription and GPT OSS 120B AI coaching. Encrypted in an HttpOnly server session cookie — never stored in browser storage or exposed in headers.{' '}
                <a
                  href="https://console.groq.com/keys"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#2563eb] font-medium hover:underline"
                >
                  Get a free key in ~60s →
                </a>
              </p>
              <p className="text-[11.5px] text-[#9a9a9a]">
                Camera stays 100% browser-local; audio is transcribed by Groq and not archived by Sparkyyy.{' '}
                <Link href="/privacy" className="text-[#2563eb] hover:underline">
                  Privacy Policy
                </Link>
              </p>
              <input
                type="password"
                autoComplete="off"
                spellCheck={false}
                value={groqKeyInput}
                onChange={(e) => setGroqKeyInput(e.target.value)}
                placeholder={userByokActive ? '•••••••••••••••• (key active — paste to replace)' : 'gsk_...'}
                className="w-full rounded-xl bg-[#fafaf8] border border-[#11111114] px-4 py-2.5 text-[13.5px] focus-visible:outline-none focus-visible:border-[#2563eb] focus-visible:ring-2 focus-visible:ring-[#2563eb]/20"
              />
              {groqStatus && (
                <p className="text-[12.5px] font-medium text-[#2563eb]">{groqStatus}</p>
              )}
              <div className="flex flex-wrap items-center gap-2.5">
                <button type="submit" className="btn-brilliant-primary !py-2.5 !px-5 !text-[13.5px]">
                  Verify & save securely
                </button>
                {userByokActive && (
                  <button
                    type="button"
                    onClick={handleClearGroqKey}
                    className="pill-taffy px-4 py-2 text-[12.5px] font-medium text-[#6f6f6f] hover:text-[#111111] cursor-pointer"
                  >
                    Clear key
                  </button>
                )}
              </div>
            </form>
          </div>
        )}
      </main>

      {/* Quick BYOK Groq Key Modal (reachable from top bar or report banner) */}
      {showGroqModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="groq-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setShowGroqModal(false);
              setGroqStatus('');
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setShowGroqModal(false);
              setGroqStatus('');
            }
          }}
          className="fixed inset-0 z-50 bg-[#111111]/55 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleValidateGroqKey}
            className="bg-white rounded-[28px] max-w-[460px] w-full p-6 sm:p-7 space-y-4 shadow-2xl border border-[#11111110]"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-full bg-[#eff6ff] text-[#2563eb] flex items-center justify-center">
                  <KeyRound className="w-4 h-4" />
                </span>
                <div>
                  <h3 id="groq-modal-title" className="text-[17px] font-semibold text-[#111111]">
                    Your Groq API Key
                  </h3>
                  <p className="text-[12px] text-[#6f6f6f]">
                    Encrypted HttpOnly server cookie · never exposed to JS
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close Groq modal"
                onClick={() => {
                  setShowGroqModal(false);
                  setGroqStatus('');
                }}
                className="w-8 h-8 rounded-full bg-[#f5f5f3] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-[13px] text-[#6f6f6f] leading-relaxed">
              Add your personal Groq key (<code>gsk_...</code>) to analyze drills with Whisper Large v3 Turbo &amp; GPT OSS 120B using your own quota.
              {hasServerGroqKey && !userByokActive ? ' Server default key is currently active as fallback.' : ''}{' '}
              <a
                href="https://console.groq.com/keys"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#2563eb] font-medium hover:underline"
              >
                Create free key →
              </a>
            </p>
            <p className="text-[11.5px] text-[#9a9a9a]">
              Video stays 100% browser-local. Audio is processed via Groq Whisper and never saved on Sparkyyy servers.
            </p>

            <input
              type="password"
              autoComplete="off"
              spellCheck={false}
              value={groqKeyInput}
              onChange={(e) => setGroqKeyInput(e.target.value)}
              placeholder={userByokActive ? '•••••••••••••••• (key active — paste to replace)' : 'gsk_...'}
              className="w-full rounded-xl bg-[#fafaf8] border border-[#11111114] px-4 py-2.5 text-[14px] focus-visible:outline-none focus-visible:border-[#2563eb] focus-visible:ring-2 focus-visible:ring-[#2563eb]/20"
            />

            {groqStatus && (
              <p className="text-[12.5px] font-medium text-[#2563eb]">{groqStatus}</p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              {userByokActive ? (
                <button
                  type="button"
                  onClick={handleClearGroqKey}
                  className="text-[13px] font-medium text-[#6f6f6f] hover:text-[#111111] cursor-pointer"
                >
                  Clear saved key
                </button>
              ) : (
                <span />
              )}
              <button type="submit" className="btn-brilliant-primary !py-2.5 !px-5 !text-[13.5px]">
                Verify & save
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
