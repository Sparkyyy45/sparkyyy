'use client';

import React, { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Bell,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  User,
  LogOut,
  KeyRound,
  Clock,
  Menu,
  Mic,
  Search,
  Settings2,
  TrendingUp,
  X,
} from 'lucide-react';
import SparkyyyMascot from './SparkyyyMascot';
import PracticeStudio from './practice/PracticeStudio';
import ProgressOverview from './dashboard/ProgressOverview';
import { csrfHeaders } from '@/lib/csrf-client';
import {
  clearBrowserGroqKey,
  getBrowserGroqKey,
  GROQ_KEY_HEADER,
  setBrowserGroqKey,
} from '@/lib/groq-client';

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

type TabKey = 'practice' | 'progress' | 'vocab' | 'recommendations' | 'profile';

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
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [bellOpen, setBellOpen] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState('');
  const [isStudioSessionActive, setIsStudioSessionActive] = useState(false);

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
        const localGroqKey = getBrowserGroqKey();
        if (localGroqKey && active) {
          setHasUserGroqKey(true);
        }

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
          fetch('/api/groq/status', {
            credentials: 'same-origin',
            cache: 'no-store',
            headers: localGroqKey ? { [GROQ_KEY_HEADER]: localGroqKey } : undefined,
          }),
        ]);

        if (groqRes.ok && active) {
          const groqData = await groqRes.json();
          setHasServerGroqKey(Boolean(groqData?.hasServerKey));
          setHasUserGroqKey(Boolean(groqData?.hasUserKey || getBrowserGroqKey()));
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
        setBrowserGroqKey(trimmed);
        setHasUserGroqKey(true);
        setGroqKeyInput('');
        setGroqStatus('Verified & saved in your browser — Whisper transcription & AI scoring are active.');
      } else {
        setGroqStatus(data?.error || 'Could not verify Groq key.');
      }
    } catch {
      setGroqStatus('Unable to reach Groq API.');
    }
  }

  async function handleClearGroqKey() {
    clearBrowserGroqKey();
    try {
      await fetch('/api/groq/validate', {
        method: 'DELETE',
        headers: await csrfHeaders(),
        credentials: 'same-origin',
      });
    } catch {
      // Ignore network errors on clear
    }
    setGroqKeyInput('');
    setHasUserGroqKey(false);
    setGroqStatus('Personal Groq key cleared from this browser.');
  }

  async function handleLogout() {
    await fetch('/api/auth/logout', {
      method: 'POST',
      headers: await csrfHeaders(),
      credentials: 'same-origin',
    });
    localStorage.removeItem('sparkyyy_profile');
    clearBrowserGroqKey();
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

  const navTabs: {
    key: TabKey;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string;
  }[] = [
    { key: 'practice', label: 'Practice Studio', icon: Mic },
    {
      key: 'progress',
      label: 'Progress',
      icon: TrendingUp,
      badge: user.recentDrills.length > 0 ? String(user.recentDrills.length) : undefined,
    },
    {
      key: 'vocab',
      label: 'Vocab Bank',
      icon: BookOpen,
      badge: user.vocabBank.length > 0 ? String(user.vocabBank.length) : undefined,
    },
    { key: 'recommendations', label: 'Explore', icon: Compass },
    { key: 'profile', label: 'Profile', icon: Settings2 },
  ];

  const activeNavLabel = navTabs.find((t) => t.key === tab)?.label || 'Studio';

  if (loading) {
    return (
      <div className="min-h-screen bg-[#fafaf8] flex flex-col items-center justify-center gap-3">
        <SparkyyyMascot size={56} mood="wave" />
        <p className="text-[14px] font-medium text-[#6f6f6f]">Opening your sparkyyy studio...</p>
      </div>
    );
  }

  const hideChromeForLiveFocus = tab === 'practice' && isStudioSessionActive;

  return (
    <div className="min-h-screen bg-[#fafaf8] text-[#111111] flex">
      {/* ── Desktop Light Collapsible Sidebar ── */}
      {!hideChromeForLiveFocus && (
      <aside
        aria-label="Dashboard sidebar"
        className={`hidden lg:flex flex-col justify-between sticky top-0 h-screen shrink-0 bg-white border-r border-[#1111110e] transition-all duration-200 z-30 ${
          sidebarCollapsed ? 'w-[78px]' : 'w-[248px]'
        }`}
      >
        <div>
          {/* Brand + Collapse Toggle */}
          <div className="h-[68px] px-4 flex items-center justify-between border-b border-[#11111108]">
            <Link href="/" className="flex items-center gap-2.5 min-w-0">
              <SparkyyyMascot size={28} animate={false} />
              {!sidebarCollapsed && (
                <span className="font-brand text-[20px] font-extrabold tracking-[-0.04em] text-[#111111] truncate">
                  sparkyyy
                </span>
              )}
            </Link>
            <button
              type="button"
              onClick={() => setSidebarCollapsed((c) => !c)}
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="w-7 h-7 rounded-full border border-[#11111112] bg-[#fafaf8] text-[#6f6f6f] hover:text-[#111111] flex items-center justify-center cursor-pointer shrink-0"
            >
              {sidebarCollapsed ? (
                <ChevronRight className="w-3.5 h-3.5" />
              ) : (
                <ChevronLeft className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          {/* Nav Links */}
          <nav aria-label="Dashboard sections" className="p-3 space-y-1">
            {navTabs.map((item) => {
              const Icon = item.icon;
              const active = tab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTab(item.key)}
                  title={sidebarCollapsed ? item.label : undefined}
                  className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-[13.5px] font-medium transition-all cursor-pointer ${
                    active
                      ? 'bg-[#111111] text-white shadow-sm'
                      : 'text-[#6f6f6f] hover:text-[#111111] hover:bg-[#f5f4f2]'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#93c5fd]' : ''}`} />
                    {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                  </span>
                  {!sidebarCollapsed && item.badge && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                        active ? 'bg-white/15 text-white' : 'bg-[#f4f4f5] text-[#4b5563]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Sidebar AI Engine Card */}
        <div className="p-3 space-y-2.5 border-t border-[#11111108]">
          {!sidebarCollapsed ? (
            <div className="rounded-2xl bg-[#fafaf8] border border-[#11111110] p-3.5 space-y-2.5">
              <div className="flex items-center gap-2">
                <SparkyyyMascot size={28} mood="breathe" animate={false} />
                <div className="min-w-0">
                  <p className="text-[12px] font-semibold text-[#111111] truncate">
                    {userByokActive
                      ? 'Groq BYOK Active'
                      : hasServerGroqKey
                      ? 'Hosted AI Active'
                      : 'Connect Groq Key'}
                  </p>
                  <p className="text-[11px] text-[#6f6f6f] truncate">
                    {userByokActive || hasServerGroqKey
                      ? 'Whisper + 6-pillar scoring'
                      : 'Free with your own key'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGroqModal(true)}
                className="w-full py-1.5 px-3 rounded-xl bg-white border border-[#11111114] text-[12px] font-semibold text-[#111111] hover:bg-[#111111] hover:text-white transition-colors cursor-pointer"
              >
                {userByokActive ? 'Manage Groq Key' : 'Configure AI Key'}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowGroqModal(true)}
              aria-label="Configure Groq API key"
              className="w-full py-2.5 rounded-xl bg-[#fafaf8] border border-[#11111110] flex items-center justify-center text-[#111111] hover:bg-[#f4f4f5] cursor-pointer"
            >
              <KeyRound className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={handleLogout}
            title={sidebarCollapsed ? 'Sign out' : undefined}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium text-[#6f6f6f] hover:text-[#111111] hover:bg-[#f5f4f2] transition-colors cursor-pointer ${
              sidebarCollapsed ? 'justify-center' : ''
            }`}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!sidebarCollapsed && <span>Sign out</span>}
          </button>
        </div>
      </aside>
      )}

      {/* ── Main Content Column ── */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Command Header */}
        {!hideChromeForLiveFocus && (
        <header className="sticky top-0 z-40 bg-white/92 backdrop-blur-xl border-b border-[#1111110b]">
          <div className="max-w-[1240px] mx-auto h-[64px] sm:h-[68px] px-3.5 sm:px-6 flex items-center justify-between gap-3">
            {/* Left: Mobile Brand + Current Tab Title */}
            <div className="flex items-center gap-2.5 min-w-0">
              <Link href="/" className="lg:hidden flex items-center gap-2 shrink-0">
                <SparkyyyMascot size={24} animate={false} />
              </Link>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[15px] sm:text-[16px] font-semibold tracking-tight text-[#111111] truncate">
                    {activeNavLabel}
                  </span>
                  <span className="hidden sm:inline-flex px-2.5 py-0.5 rounded-full bg-[#eff6ff] text-[#2563eb] text-[11px] font-semibold">
                    {activeTrack.shortLabel} · {stageObj.captionMode}
                  </span>
                </div>
              </div>
            </div>

            {/* Right: Search + Streak Bell + Groq Key + User Pill + Mobile Menu */}
            <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
              {/* Global Search */}
              <div className="hidden md:flex items-center relative w-[220px] xl:w-[270px]">
                <Search className="w-3.5 h-3.5 text-[#9a9a9a] absolute left-3 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    if (tab !== 'progress' && e.target.value.trim()) {
                      setTab('progress');
                    }
                  }}
                  placeholder="Search prompts or drills..."
                  aria-label="Search prompts or drills"
                  className="w-full rounded-full bg-[#fafaf8] border border-[#11111112] pl-8 pr-3 py-1.5 text-[12.5px] text-[#111111] placeholder:text-[#9a9a9a] focus-visible:outline-none focus-visible:border-[#2563eb]"
                />
              </div>

              {/* Streak / Notifications Bell */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setBellOpen((o) => !o)}
                  aria-label="Speaking activity notifications"
                  className="relative w-9 h-9 rounded-full bg-[#fafaf8] border border-[#11111110] flex items-center justify-center text-[#4b5563] hover:text-[#111111] cursor-pointer"
                >
                  <Bell className="w-4 h-4" />
                  {(dayStreak > 0 || user.recentDrills.length === 0) && (
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#2563eb]" />
                  )}
                </button>
                {bellOpen && (
                  <div className="absolute right-0 mt-2 w-[260px] rounded-2xl bg-white border border-[#11111114] shadow-lg p-4 space-y-2 z-50">
                    <p className="text-[12px] font-semibold text-[#111111]">Today&apos;s Coaching</p>
                    <p className="text-[12.5px] text-[#6f6f6f] leading-relaxed">
                      {dayStreak > 0
                        ? `You're on a ${dayStreak}-day speaking streak. Keep it alive with one 60s rep.`
                        : 'Run one 60-second drill today to start your speaking streak.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setBellOpen(false);
                        setTab('practice');
                      }}
                      className="text-[12px] font-semibold text-[#2563eb] hover:underline cursor-pointer"
                    >
                      Go to Practice Studio →
                    </button>
                  </div>
                )}
              </div>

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
                <span className="sm:hidden">
                  {userByokActive ? 'Key' : hasServerGroqKey ? 'AI' : 'Add Key'}
                </span>
                <span className="hidden sm:inline">
                  {userByokActive ? 'Your Groq Key' : hasServerGroqKey ? 'Groq Active' : 'Add Groq Key'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setTab('profile')}
                className="hidden sm:inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#fafaf8] border border-[#11111110] text-[12.5px] font-medium text-[#111111] hover:bg-[#f4f4f5] cursor-pointer"
              >
                <span className="w-5 h-5 rounded-full bg-[#111111] text-white text-[11px] font-semibold flex items-center justify-center">
                  {firstName.slice(0, 1).toUpperCase()}
                </span>
                <span>{firstName}</span>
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

          {/* Mobile & Tablet Slide-Down Menu Drawer */}
          {mobileMenuOpen && (
            <div className="lg:hidden px-4 pb-4 pt-2 border-t border-[#11111108] bg-white space-y-3">
              <div className="grid grid-cols-1 gap-1.5">
                {navTabs.map((item) => {
                  const Icon = item.icon;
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
                          : 'bg-[#fafaf8] border border-[#1111110a] text-[#4b5563] hover:text-[#111111]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className={`w-4 h-4 ${active ? 'text-[#93c5fd]' : ''}`} />
                        <span>{item.label}</span>
                      </span>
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
        )}

        <main
          id="main-content"
          className={`flex-1 w-full mx-auto px-3.5 sm:px-6 space-y-6 sm:space-y-8 ${
            hideChromeForLiveFocus ? 'max-w-[1080px] py-4 sm:py-6' : 'max-w-[1240px] py-5 sm:py-8'
          }`}
        >
          {/* ───────── PROGRESS DASHBOARD TAB ───────── */}
          {tab === 'progress' && (
            <ProgressOverview
              firstName={firstName}
              dayStreak={dayStreak}
              avgScore={avgScore}
              recentDrills={user.recentDrills}
              vocabBank={user.vocabBank}
              activeTrack={activeTrack}
              searchQuery={searchQuery}
              onStartNewDrill={() => setTab('practice')}
              onPracticePrompt={(prompt) => {
                setPendingPracticePrompt(prompt);
                setTab('practice');
              }}
            />
          )}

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
              onSessionActiveChange={setIsStudioSessionActive}
            />

            {!hideChromeForLiveFocus && user.recentDrills.length > 0 && (
              <section className="max-w-[820px] mx-auto space-y-3 pt-2">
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
                Paste your own free Groq key (gsk_...) to power Whisper Large v3 Turbo transcription and GPT OSS 120B AI coaching. Saved locally in your browser (never stored in code or on Sparkyyy servers).{' '}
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
      </div>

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
                    Saved locally in your browser · never stored in code or DB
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
