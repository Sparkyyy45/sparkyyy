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
  Check,
  ArrowRight,
  ArrowLeft,
  Sparkles,
} from 'lucide-react';
import SparkyyyMascot from './SparkyyyMascot';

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
    const chosenStage = STAGE_OPTIONS.find((s) => s.id === currentStage) || STAGE_OPTIONS[1];

    try {
      await fetch('/api/auth/onboarding', {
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
      // ignore remote error, local state persists
    } finally {
      setSaving(false);
      setStep(4);
    }
  }

  const primaryGoalLabel =
    GOAL_OPTIONS.find((g) => g.id === selectedGoals[0])?.label || 'Unprompted Speaking';
  const progressPct = step === 4 ? 100 : (step / 3) * 100;

  return (
    <div className="min-h-screen haze-hero flex flex-col">
      {/* Minimal Header */}
      <header className="max-w-[960px] w-full mx-auto px-5 md:px-8 h-[80px] flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2 shrink-0">
          <SparkyyyMascot size={30} animate={false} />
          <span className="font-brand text-[21px] font-extrabold tracking-[-0.04em] text-[#111111]">
            sparkyyy
          </span>
        </Link>

        {/* Clean Progress Bar */}
        <div className="flex-1 max-w-[260px]">
          <div className="flex justify-between text-[11.5px] font-medium text-[#6f6f6f] mb-1.5">
            <span>{step <= 3 ? `Step ${step} of 3` : 'Calibrated'}</span>
            <span>{Math.round(progressPct)}%</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-[#11111112] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#2563eb] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <Link
          href="/"
          className="text-[13px] font-medium text-[#6f6f6f] hover:text-[#111111] transition-colors shrink-0"
        >
          Skip for now
        </Link>
      </header>

      {/* Main Content */}
      <main id="main-content" className="flex-1 flex items-center justify-center px-5 py-8 md:py-12">
        <div className="w-full max-w-[660px]">
          {step <= 3 ? (
            <div className="glass-card rounded-[32px] p-7 sm:p-10 md:p-11">
              {/* Step 1: Goals / What they have coming up */}
              {step === 1 && (
                <div>
                  <div className="flex items-center gap-3 mb-6">
                    <SparkyyyMascot size={52} mood="wave" />
                    <div>
                      <p className="text-[12px] font-semibold uppercase tracking-wider text-[#2563eb]">
                        Hey {userName}
                      </p>
                      <h1 className="text-[26px] sm:text-[32px] font-medium tracking-[-0.035em] leading-[1.1] text-[#111111]">
                        What do you have{' '}
                        <span className="font-serif-italic text-[#2563eb]">coming up</span> right now?
                      </h1>
                    </div>
                  </div>
                  <p className="text-[14.5px] text-[#6f6f6f] mb-6">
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
                          className={`p-4 rounded-[20px] border text-left transition-all cursor-pointer flex items-start gap-3 ${
                            active
                              ? 'bg-[#eff6ff] border-[#2563eb] shadow-sm'
                              : 'bg-white border-[#11111112] hover:bg-[#fafaf8]'
                          }`}
                        >
                          <span
                            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                              active ? 'bg-[#2563eb] text-white' : 'bg-[#f4f4f2] text-[#111111]'
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-[14px] font-semibold text-[#111111] leading-snug">
                              {g.label}
                            </p>
                            <p className="text-[12px] text-[#6f6f6f] mt-0.5 leading-snug">
                              {g.desc}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="btn-taffy-dark !px-7 !py-3.5"
                    >
                      <span>Continue</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* Step 2: Current stage */}
              {step === 2 && (
                <div>
                  <div className="mb-6">
                    <p className="text-[12px] font-semibold uppercase tracking-wider text-[#2563eb] mb-1">
                      Current baseline
                    </p>
                    <h1 className="text-[26px] sm:text-[32px] font-medium tracking-[-0.035em] leading-[1.1] text-[#111111]">
                      Where are you at{' '}
                      <span className="font-serif-italic text-[#2563eb]">right now?</span>
                    </h1>
                    <p className="text-[14.5px] text-[#6f6f6f] mt-1.5">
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
                          className={`w-full p-5 rounded-[20px] border text-left transition-all cursor-pointer flex items-center justify-between gap-4 ${
                            active
                              ? 'bg-[#eff6ff] border-[#2563eb] shadow-sm'
                              : 'bg-white border-[#11111112] hover:bg-[#fafaf8]'
                          }`}
                        >
                          <div>
                            <p className="text-[15px] font-semibold text-[#111111]">{s.title}</p>
                            <p className="text-[13px] text-[#6f6f6f] mt-0.5">{s.desc}</p>
                          </div>
                          <span
                            className={`w-6 h-6 rounded-full border flex items-center justify-center shrink-0 ${
                              active
                                ? 'bg-[#2563eb] border-[#2563eb] text-white'
                                : 'border-[#11111122] bg-white'
                            }`}
                          >
                            {active && <Check className="w-3.5 h-3.5 stroke-[2.8]" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="pill-taffy px-5 py-3 text-[13.5px] font-medium text-[#111111] hover:bg-[#f7f7f7] cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <ArrowLeft className="w-4 h-4" /> Back
                    </button>
                    <button
                      type="button"
                      onClick={() => setStep(3)}
                      className="btn-taffy-dark !px-7 !py-3.5"
                    >
                      <span>Continue</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* Step 3: Speaking Problems */}
              {step === 3 && (
                <div>
                  <div className="mb-6">
                    <p className="text-[12px] font-semibold uppercase tracking-wider text-[#2563eb] mb-1">
                      What to fix first
                    </p>
                    <h1 className="text-[26px] sm:text-[32px] font-medium tracking-[-0.035em] leading-[1.1] text-[#111111]">
                      What holds you back{' '}
                      <span className="font-serif-italic text-[#2563eb]">the most?</span>
                    </h1>
                    <p className="text-[14.5px] text-[#6f6f6f] mt-1.5">
                      Pick everything that frustrates you when speaking — sparkyyy focuses live
                      alerts on these.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2.5 mb-9">
                    {PROBLEM_OPTIONS.map((p) => {
                      const active = problems.includes(p.id);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => toggleProblem(p.id)}
                          aria-pressed={active}
                          className={`px-4 py-3 rounded-[16px] border text-[13.5px] font-medium transition-all cursor-pointer inline-flex items-center gap-2 ${
                            active
                              ? 'bg-[#111111] text-white border-[#111111] shadow-sm'
                              : 'bg-white text-[#111111] border-[#11111114] hover:bg-[#fafaf8]'
                          }`}
                        >
                          {active && <Check className="w-3.5 h-3.5 text-[#60a5fa] stroke-[2.8]" />}
                          <span>{p.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="pill-taffy px-5 py-3 text-[13.5px] font-medium text-[#111111] hover:bg-[#f7f7f7] cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <ArrowLeft className="w-4 h-4" /> Back
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleFinishOnboarding}
                      className="btn-brilliant-primary !px-7 !py-3.5"
                    >
                      <span>{saving ? 'Calibrating...' : 'Personalize my coach'}</span>
                      {!saving && <ArrowRight className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Step 4: Calibrated Complete Card */
            <div className="glass-card rounded-[32px] p-8 sm:p-11 text-center">
              <div className="flex justify-center mb-4">
                <SparkyyyMascot size={78} mood="wave" />
              </div>

              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#eff6ff] text-[12px] font-semibold text-[#2563eb] mb-4">
                <Sparkles className="w-3.5 h-3.5" /> Coach calibrated for {userName}
              </span>

              <h1 className="text-[30px] sm:text-[38px] font-medium tracking-[-0.035em] leading-[1.08] text-[#111111] mb-3">
                You&apos;re all set to{' '}
                <span className="font-serif-italic text-[#2563eb]">begin</span>
              </h1>
              <p className="text-[15px] text-[#6f6f6f] max-w-[460px] mx-auto leading-[1.6] mb-8">
                sparkyyy tuned your studio around <strong>{primaryGoalLabel}</strong> and flagged{' '}
                <strong>{problems.length} target habits</strong> for live coaching.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left mb-8">
                <div className="rounded-2xl bg-[#e1f0e7]/80 p-4 border border-[#11111108]">
                  <p className="text-[11px] font-semibold uppercase text-[#059669] mb-1">
                    Primary track
                  </p>
                  <p className="text-[13.5px] font-semibold text-[#111111]">{primaryGoalLabel}</p>
                </div>
                <div className="rounded-2xl bg-[#fce6d4]/80 p-4 border border-[#11111108]">
                  <p className="text-[11px] font-semibold uppercase text-[#ea580c] mb-1">
                    Live captions
                  </p>
                  <p className="text-[13.5px] font-semibold text-[#111111]">
                    {currentStage === 'polish' ? 'Minimal cues' : 'Guided auto-fade'}
                  </p>
                </div>
                <div className="rounded-2xl bg-[#deecf5]/85 p-4 border border-[#11111108]">
                  <p className="text-[11px] font-semibold uppercase text-[#2563eb] mb-1">
                    Focus radar
                  </p>
                  <p className="text-[13.5px] font-semibold text-[#111111]">
                    {problems.length} active alerts
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <Link href="/dashboard" className="btn-taffy-dark !px-8 !py-3.5 text-[15px]">
                  Open my dashboard →
                </Link>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="pill-taffy px-5 py-3 text-[13.5px] font-medium text-[#111111] hover:bg-[#f7f7f7] cursor-pointer"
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
