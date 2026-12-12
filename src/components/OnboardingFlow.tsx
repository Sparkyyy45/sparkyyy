'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { csrfHeaders } from '@/lib/csrf-client';
import {
  Briefcase,
  Globe2,
  Cpu,
  Users,
  Rocket,
  MessageSquare,
  ArrowRight,
  ArrowLeft,
  Sparkles,
} from 'lucide-react';
import SparkyyyMascot from './SparkyyyMascot';
import { PixlCheckbox, PixlRadioDot } from './ui/PixlControls';

const GOAL_OPTIONS = [
  {
    id: 'hr',
    label: 'Placements & HR Interviews',
    desc: 'STAR answers, Tell me about yourself, salary Q&A',
    icon: Briefcase,
  },
  {
    id: 'mun',
    label: 'Model UN & Debate',
    desc: 'Unmoderated caucuses, rebuttals, POIs on the spot',
    icon: Globe2,
  },
  {
    id: 'tech',
    label: 'Tech & System Design',
    desc: 'Explaining trade-offs clearly without rambling',
    icon: Cpu,
  },
  {
    id: 'gd',
    label: 'Group Discussions (GD)',
    desc: 'Entering cleanly and holding the room',
    icon: Users,
  },
  {
    id: 'pitch',
    label: 'Founder & Startup Pitch',
    desc: '60-second hooks and sharp investor Q&A',
    icon: Rocket,
  },
  {
    id: 'impromptu',
    label: 'Daily Fluency & Table Topics',
    desc: 'Speaking calmly whenever put on the spot',
    icon: MessageSquare,
  },
];

const STAGE_OPTIONS = [
  {
    id: 'freeze',
    title: 'I freeze when the mic or camera turns on',
    desc: 'Start me with calm guided captions that gently fade later.',
    level: 1,
  },
  {
    id: 'nervous',
    title: 'Okay 1-on-1, nervous in front of rooms or cameras',
    desc: 'Focus on steady eye contact, slower pace, and vocal projection.',
    level: 2,
  },
  {
    id: 'polish',
    title: 'Comfortable talking, want sharper structure & vocabulary',
    desc: 'Challenge me with tighter timers, fewer cues, and word upgrades.',
    level: 3,
  },
];

const PROBLEM_OPTIONS = [
  { id: 'blanking', label: 'Mind goes blank mid-sentence' },
  { id: 'fillers', label: 'Too many fillers (um, uh, basically)' },
  { id: 'fast', label: 'Speaking too fast when nervous' },
  { id: 'eye_contact', label: 'Weak eye contact with the camera lens' },
  { id: 'rambling', label: 'Rambling without a clean closing line' },
  { id: 'weak_vocab', label: 'Repeating simple words ("very good", "nice")' },
  { id: 'slurring', label: 'Mumbling or swallowing word endings' },
];

export default function OnboardingFlow() {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [userName, setUserName] = useState('there');
  const [selectedGoals, setSelectedGoals] = useState<string[]>(['hr']);
  const [currentStage, setCurrentStage] = useState<string>('nervous');
  const [problems, setProblems] = useState<string[]>(['blanking', 'fillers']);
  const [saving, setSaving] = useState(false);
  const [syncWarning, setSyncWarning] = useState(false);

  useEffect(() => {
    let active = true;

    async function hydrateUser() {
      try {
        const res = await fetch('/api/auth/me', {
          credentials: 'same-origin',
          cache: 'no-store',
        });
        if (res.ok && active) {
          const data = await res.json();
          const user = data?.user;
          if (user) {
            if (user.name) setUserName(user.name.split(' ')[0]);
            if (Array.isArray(user.prefs?.selected_tracks) && user.prefs.selected_tracks.length > 0) {
              setSelectedGoals(user.prefs.selected_tracks);
            }
            if (user.prefs?.current_stage) setCurrentStage(user.prefs.current_stage);
            if (Array.isArray(user.prefs?.pain_points) && user.prefs.pain_points.length > 0) {
              setProblems(user.prefs.pain_points);
            }
            return;
          }
        }

        const raw = localStorage.getItem('sparkyyy_profile');
        if (raw && active) {
          const parsed = JSON.parse(raw);
          if (parsed.name) setUserName(parsed.name.split(' ')[0]);
          if (Array.isArray(parsed.tracks) && parsed.tracks.length > 0) {
            setSelectedGoals(parsed.tracks);
          }
          if (parsed.currentStage) setCurrentStage(parsed.currentStage);
          if (Array.isArray(parsed.painPoints) && parsed.painPoints.length > 0) {
            setProblems(parsed.painPoints);
          }
        }
      } catch {
        // ignore offline/unauthenticated read errors
      }
    }

    hydrateUser();
    return () => {
      active = false;
    };
  }, []);

  function toggleGoal(id: string) {
    setSelectedGoals((prev) =>
      prev.includes(id)
        ? prev.length > 1
          ? prev.filter((item) => item !== id)
          : prev
        : [...prev, id]
    );
  }

  function toggleProblem(id: string) {
    setProblems((prev) =>
      prev.includes(id)
        ? prev.length > 1
          ? prev.filter((item) => item !== id)
          : prev
        : [...prev, id]
    );
  }

  async function handleFinishOnboarding() {
    setSaving(true);
    setSyncWarning(false);
    const chosenStage = STAGE_OPTIONS.find((s) => s.id === currentStage) || STAGE_OPTIONS[1];

    try {
      const res = await fetch('/api/auth/onboarding', {
        method: 'POST',
        headers: await csrfHeaders({ 'Content-Type': 'application/json' }),
        credentials: 'same-origin',
        body: JSON.stringify({
          selected_tracks: selectedGoals,
          current_stage: currentStage,
          pain_points: problems,
          current_level: chosenStage.level,
          onboarding_completed: true,
        }),
      });
      if (!res.ok) {
        setSyncWarning(true);
      }

      const raw = localStorage.getItem('sparkyyy_profile');
      const existing = raw ? JSON.parse(raw) : {};
      localStorage.setItem(
        'sparkyyy_profile',
        JSON.stringify({
          ...existing,
          tracks: selectedGoals,
          currentStage,
          painPoints: problems,
          level: chosenStage.level,
          onboardingCompleted: true,
        })
      );
      localStorage.setItem('wf_track', GOAL_OPTIONS.find((g) => g.id === selectedGoals[0])?.label || 'HR & Behavioral');
    } catch {
      setSyncWarning(true);
    } finally {
      setSaving(false);
      setStep(4);
    }
  }

  const primaryGoalLabel =
    GOAL_OPTIONS.find((g) => g.id === selectedGoals[0])?.label || 'Unprompted Speaking';
  const progressPct = step === 4 ? 100 : (step / 3) * 100;

  return (
    <div className="min-h-screen haze-hero text-[#000000] flex flex-col">
      {/* Minimal Header */}
      <header className="max-w-[960px] w-full mx-auto px-4 sm:px-6 md:px-8 h-[76px] flex items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2 shrink-0">
          <SparkyyyMascot size={28} animate={false} />
          <span className="font-brand text-[19px] sm:text-[21px] font-extrabold tracking-[-0.04em] text-[#000000]">
            sparkyyy
          </span>
        </Link>

        {/* Clean Progress Bar */}
        <div className="flex-1 max-w-[240px] min-w-[90px]">
          <div className="flex justify-between text-[11px] font-medium text-[#4d5763] mb-1.5 tabular-nums">
            <span>{step <= 3 ? `Step ${step} of 3` : 'Calibrated'}</span>
            <span>{Math.round(progressPct)}%</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-[#eceae4] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#1082fe] transition-all duration-300 ease-out"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <Link
          href="/"
          className="text-[12.5px] sm:text-[13px] font-medium text-[#4d5763] hover:text-[#000000] transition-colors shrink-0"
        >
          Skip
        </Link>
      </header>

      {/* Main Content */}
      <main id="main-content" className="flex-1 flex items-center justify-center px-4 sm:px-5 py-7 md:py-12">
        <div className="w-full max-w-[660px]">
          {step <= 3 ? (
            <div className="surface-dualite pixl-modal-enter p-6 sm:p-10 md:p-11">
              {/* Step 1: Goals / What they have coming up */}
              {step === 1 && (
                <div key="step-1" className="pixl-fade-slide">
                  <div className="flex items-center gap-3.5 mb-5">
                    <SparkyyyMascot size={50} mood="wave" />
                    <div>
                      <p className="text-[12px] font-medium text-[#1082fe]">
                        Hey {userName}
                      </p>
                      <h1 className="font-serif-display text-[32px] sm:text-[38px] leading-[1.06] text-[#000000]">
                        What do you have{' '}
                        <span className="italic text-[#1082fe]">coming up</span> right now?
                      </h1>
                    </div>
                  </div>
                  <p className="text-[14.5px] text-[#4d5763] mb-6">
                    Pick one or more — sparkyyy tailors your prompts and grading rubric around these.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-8">
                    {GOAL_OPTIONS.map((g) => {
                      const Icon = g.icon;
                      const active = selectedGoals.includes(g.id);
                      return (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => toggleGoal(g.id)}
                          aria-pressed={active}
                          className={`group p-4 rounded-[16px] border text-left transition-all cursor-pointer flex items-start gap-3 ${
                            active
                              ? 'bg-[#eff6ff]/70 border-[#1082fe] shadow-[0_1px_2px_rgba(16,130,254,0.08)]'
                              : 'bg-[#fcfcfb] border-[#e8e6e1] hover:bg-white hover:border-[#d2cec5]'
                          }`}
                        >
                          <span
                            className={`w-9 h-9 rounded-[11px] flex items-center justify-center shrink-0 transition-colors ${
                              active ? 'bg-[#1082fe] text-white' : 'bg-[#f3f2ee] text-[#000000]'
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-[14px] font-semibold text-[#000000] leading-snug">
                              {g.label}
                            </p>
                            <p className="text-[12px] text-[#4d5763] mt-0.5 leading-snug">
                              {g.desc}
                            </p>
                          </div>
                          <span className="mt-0.5">
                            <PixlCheckbox checked={active} decorative size="sm" />
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="btn-brilliant-primary !pl-6 !pr-3 !py-2.5 gap-2.5"
                    >
                      <span>Continue</span>
                      <span className="w-6 h-6 rounded-full bg-white text-[#1082fe] inline-flex items-center justify-center">
                        <ArrowRight className="w-3.5 h-3.5 stroke-[2.25]" />
                      </span>
                    </button>
                  </div>
                </div>
              )}

              {/* Step 2: Current stage */}
              {step === 2 && (
                <div key="step-2" className="pixl-fade-slide">
                  <div className="mb-6">
                    <p className="text-[12px] font-medium text-[#1082fe] mb-1">
                      Current baseline
                    </p>
                    <h1 className="font-serif-display text-[32px] sm:text-[38px] leading-[1.06] text-[#000000]">
                      Where are you at{' '}
                      <span className="italic text-[#1082fe]">right now?</span>
                    </h1>
                    <p className="text-[14.5px] text-[#4d5763] mt-1.5">
                      This decides how much on-screen scaffolding you see during your first drills.
                    </p>
                  </div>

                  <div className="space-y-3 mb-8">
                    {STAGE_OPTIONS.map((s) => {
                      const active = currentStage === s.id;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => setCurrentStage(s.id)}
                          aria-pressed={active}
                          className={`group w-full p-5 rounded-[16px] border text-left transition-all cursor-pointer flex items-center justify-between gap-4 ${
                            active
                              ? 'bg-[#eff6ff]/70 border-[#1082fe] shadow-[0_1px_2px_rgba(16,130,254,0.08)]'
                              : 'bg-[#fcfcfb] border-[#e8e6e1] hover:bg-white hover:border-[#d2cec5]'
                          }`}
                        >
                          <div>
                            <p className="text-[15px] font-semibold text-[#000000]">{s.title}</p>
                            <p className="text-[13px] text-[#4d5763] mt-0.5">{s.desc}</p>
                          </div>
                          <PixlRadioDot selected={active} />
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="pill-taffy px-5 py-3 text-[13.5px] font-medium text-[#000000] cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <ArrowLeft className="w-4 h-4 text-[#4d5763]" /> Back
                    </button>
                    <button
                      type="button"
                      onClick={() => setStep(3)}
                      className="btn-brilliant-primary !pl-6 !pr-3 !py-2.5 gap-2.5"
                    >
                      <span>Continue</span>
                      <span className="w-6 h-6 rounded-full bg-white text-[#1082fe] inline-flex items-center justify-center">
                        <ArrowRight className="w-3.5 h-3.5 stroke-[2.25]" />
                      </span>
                    </button>
                  </div>
                </div>
              )}

              {/* Step 3: Speaking Problems */}
              {step === 3 && (
                <div key="step-3" className="pixl-fade-slide">
                  <div className="mb-6">
                    <p className="text-[12px] font-medium text-[#1082fe] mb-1">
                      What to fix first
                    </p>
                    <h1 className="font-serif-display text-[32px] sm:text-[38px] leading-[1.06] text-[#000000]">
                      What holds you back{' '}
                      <span className="italic text-[#1082fe]">the most?</span>
                    </h1>
                    <p className="text-[14.5px] text-[#4d5763] mt-1.5">
                      Pick at least one habit — sparkyyy focuses live alerts on these.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2.5 mb-8">
                    {PROBLEM_OPTIONS.map((p) => {
                      const active = problems.includes(p.id);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => toggleProblem(p.id)}
                          aria-pressed={active}
                          className={`group px-3.5 py-2.5 rounded-[12px] border text-[13.5px] font-medium transition-all cursor-pointer inline-flex items-center gap-2.5 ${
                            active
                              ? 'bg-[#eff6ff]/80 text-[#000000] border-[#1082fe]'
                              : 'bg-[#fcfcfb] text-[#4d5763] border-[#e8e6e1] hover:bg-white hover:text-[#000000] hover:border-[#d2cec5]'
                          }`}
                        >
                          <PixlCheckbox checked={active} decorative size="sm" />
                          <span>{p.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="pill-taffy px-5 py-3 text-[13.5px] font-medium text-[#000000] cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <ArrowLeft className="w-4 h-4 text-[#4d5763]" /> Back
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleFinishOnboarding}
                      className="btn-brilliant-primary !pl-6 !pr-3 !py-2.5 gap-2.5 disabled:opacity-55 disabled:cursor-not-allowed"
                    >
                      <span>{saving ? 'Calibrating...' : 'Personalize my coach'}</span>
                      {!saving && (
                        <span className="w-6 h-6 rounded-full bg-white text-[#1082fe] inline-flex items-center justify-center">
                          <ArrowRight className="w-3.5 h-3.5 stroke-[2.25]" />
                        </span>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Step 4: Calibrated Complete Card */
            <div key="step-4" className="surface-dualite pixl-modal-enter p-8 sm:p-11 text-center">
              <div className="flex justify-center mb-4">
                <SparkyyyMascot size={74} mood="celebrate" />
              </div>

              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#eff6ff] border border-[#bfdbfe] text-[12px] font-medium text-[#1082fe] mb-4">
                <Sparkles className="w-3.5 h-3.5" /> Coach calibrated for {userName}
              </span>

              <h1 className="font-serif-display text-[36px] sm:text-[42px] leading-[1.06] text-[#000000] mb-3">
                You&apos;re all set to{' '}
                <span className="italic text-[#1082fe]">begin</span>
              </h1>
              <p className="text-[15px] text-[#4d5763] max-w-[460px] mx-auto leading-[1.6] mb-7">
                sparkyyy tuned your studio around <strong className="text-[#000000]">{primaryGoalLabel}</strong> and flagged{' '}
                <strong className="text-[#000000]">{problems.length} target habits</strong> for live coaching.
              </p>

              {syncWarning && (
                <div className="mb-5 rounded-[12px] bg-[#fffbeb] border border-[#fde68a] px-4 py-2.5 text-[12.5px] text-[#92400e]">
                  Preferences saved in this browser. Sign in to sync calibration across devices.
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left mb-8">
                <div className="rounded-[14px] bg-[#fcfcfb] p-4 border border-[#e8e6e1]">
                  <p className="text-[11.5px] font-medium text-[#059669] mb-1">
                    Primary track
                  </p>
                  <p className="text-[13.5px] font-semibold text-[#000000]">{primaryGoalLabel}</p>
                </div>
                <div className="rounded-[14px] bg-[#fcfcfb] p-4 border border-[#e8e6e1]">
                  <p className="text-[11.5px] font-medium text-[#d97706] mb-1">
                    Live captions
                  </p>
                  <p className="text-[13.5px] font-semibold text-[#000000]">
                    {currentStage === 'polish' ? 'Minimal cues' : 'Guided auto-fade'}
                  </p>
                </div>
                <div className="rounded-[14px] bg-[#fcfcfb] p-4 border border-[#e8e6e1]">
                  <p className="text-[11.5px] font-medium text-[#1082fe] mb-1">
                    Focus radar
                  </p>
                  <p className="text-[13.5px] font-semibold text-[#000000] tabular-nums">
                    {problems.length} active alerts
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <Link
                  href="/dashboard"
                  className="btn-brilliant-primary !pl-6 !pr-3 !py-2.5 text-[14.5px] gap-2.5"
                >
                  <span>Open my dashboard</span>
                  <span className="w-6 h-6 rounded-full bg-white text-[#1082fe] inline-flex items-center justify-center">
                    <ArrowRight className="w-3.5 h-3.5 stroke-[2.25]" />
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="pill-taffy px-5 py-3 text-[13.5px] font-medium text-[#000000] cursor-pointer"
                >
                  Edit answers
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
