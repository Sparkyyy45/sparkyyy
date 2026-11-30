'use client';

import React, { useEffect, useState } from 'react';
import { Plus, Minus, Check, ArrowRight, Sparkles, X, BookOpen } from 'lucide-react';
import Link from 'next/link';
import SparkyyyMascot from './SparkyyyMascot';

const faqs = [
  {
    q: 'What is included in the ₹249/month plan?',
    a: 'Unlimited 60-second unprompted speaking drills across all 6 tracks (MUN, HR, Tech, GD, Founder Pitch, and Table Topics), instant Whisper transcription, 6-pillar confidence reports, and your personal Word Bank.',
  },
  {
    q: 'Is my webcam video uploaded to any server?',
    a: 'Never. Face landmarks, eye contact, posture, and volume cues run 100% locally in your browser using MediaPipe and Web Audio. Only your short audio clip is scored when you click Finish.',
  },
  {
    q: 'What topics can I practice?',
    a: 'Pick your track — Geopolitics & MUN, HR & Behavioral, Tech Interviews, Group Discussions, Founder Pitches, or Toastmasters-style random Table Topics. Every session gives you a fresh unprompted prompt.',
  },
  {
    q: 'How do Guided Captions work?',
    a: 'If you are just starting out, sparkyyy shows calm structure prompts on screen (Point → Reason → Example → Close). As your confidence score climbs, captions fade away until you speak completely unprompted.',
  },
  {
    q: 'Does it help with vocabulary and pronunciation?',
    a: 'Yes. Every report flags slurred or low-confidence words from Whisper, extracts weak phrases you used ("I think it is really good"), and gives sharper upgrades you can save to your personal Word Bank.',
  },
  {
    q: 'Does it work well with Indian accents?',
    a: 'Yes — sparkyyy runs Whisper Large v3 Turbo, which understands Indian English accents and natural fast speech accurately without forcing you to fake an accent.',
  },
];

export function FaqAccordion() {
  const [openIndices, setOpenIndices] = useState<number[]>([0]);

  function toggleFaq(idx: number) {
    setOpenIndices((prev) =>
      prev.includes(idx) ? prev.filter((item) => item !== idx) : [...prev, idx]
    );
  }

  return (
    <div className="divide-y divide-[#1111110f] relative z-10">
      {faqs.map((item, idx) => {
        const isOpen = openIndices.includes(idx);
        return (
          <div
            key={item.q}
            className={`transition-colors duration-200 ${
              isOpen ? 'bg-[#f5f5f3]/85 rounded-[20px] px-6 py-5 border-b-0 my-1.5' : 'px-3 py-5'
            }`}
          >
            <button
              type="button"
              onClick={() => toggleFaq(idx)}
              aria-expanded={isOpen}
              className="w-full flex items-center justify-between gap-4 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] rounded-lg"
            >
              <div className="flex items-center gap-4 min-w-0">
                <span
                  className={`text-[15px] font-serif-italic shrink-0 w-6 ${
                    isOpen ? 'text-[#2563eb]' : 'text-[#9a9a9a]'
                  }`}
                >
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span className="text-[16px] md:text-[17px] font-medium text-[#111111] tracking-[-0.02em] leading-snug">
                  {item.q}
                </span>
              </div>
              <span
                className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-colors"
                style={{
                  backgroundColor: isOpen ? '#111111' : '#f1f1f1',
                  color: isOpen ? '#ffffff' : '#111111',
                }}
              >
                {isOpen ? (
                  <Minus className="w-4 h-4 stroke-[#ffffff]" strokeWidth={2} />
                ) : (
                  <Plus className="w-4 h-4 stroke-[#111111]" strokeWidth={2} />
                )}
              </span>
            </button>

            {isOpen && (
              <div className="mt-3 pl-10 pr-2 text-[14.5px] leading-[1.65] text-[#6f6f6f]">
                {item.a}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

const samplePrompts: Record<string, string> = {
  'Geopolitics & MUN':
    'Should UN Security Council veto power be suspended on humanitarian resolutions?',
  'HR & Behavioral':
    'Tell me about a high-stakes conflict inside your team and how you resolved it.',
  'Tech & System Interviews':
    'Explain rate limiting at scale to a non-technical VP in under 60 seconds.',
  'Group Discussions (GD)':
    'Is AI coding productivity hurting junior developer mentorship?',
  'Founder & Product Pitch':
    'Why can an incumbent not simply copy your core workflow in six months?',
  'Random Table Topics':
    'Convince this room that boredom is the most underrated productivity tool.',
};

export function TrackBaselineSetup() {
  const [track, setTrack] = useState('Geopolitics & MUN');
  const [duration, setDuration] = useState<'60s' | '90s' | '120s'>('60s');
  const [saved, setSaved] = useState(false);

  function handleLockTrack(e: React.FormEvent) {
    e.preventDefault();
    if (typeof window !== 'undefined') {
      localStorage.setItem('wf_track', track);
      localStorage.setItem('wf_duration', duration);
    }
    setSaved(true);
  }

  return (
    <form
      onSubmit={handleLockTrack}
      className="bg-white rounded-[28px] p-7 md:p-8 border border-[#1111110d] shadow-[0_1px_2px_rgba(0,0,0,0.04),0_24px_60px_rgba(0,0,0,0.08)] space-y-5"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[18px] font-medium tracking-[-0.02em] text-[#111111]">
          Your first drill
        </span>
        <span className="text-[12.5px] font-medium text-[#6f6f6f]">30s setup</span>
      </div>

      <div>
        <label className="block text-[12px] font-medium text-[#6f6f6f] mb-1.5">
          Speaking track
        </label>
        <select
          value={track}
          onChange={(e) => {
            setTrack(e.target.value);
            setSaved(false);
          }}
          className="w-full rounded-[14px] bg-[#f7f7f7] border border-[#11111110] px-4 py-3 text-[14.5px] text-[#111111] focus-visible:outline-none focus-visible:border-[#2563eb] focus-visible:ring-2 focus-visible:ring-[#2563eb]/20"
        >
          {Object.keys(samplePrompts).map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-[12px] font-medium text-[#6f6f6f] mb-1.5">
          Duration
        </label>
        <div className="grid grid-cols-3 gap-2">
          {(['60s', '90s', '120s'] as const).map((len) => (
            <button
              key={len}
              type="button"
              onClick={() => {
                setDuration(len);
                setSaved(false);
              }}
              className={`py-2.5 rounded-[12px] text-[13.5px] font-medium border transition-all cursor-pointer ${
                duration === len
                  ? 'bg-[#111111] text-white border-[#111111]'
                  : 'bg-[#f7f7f7] text-[#4b5563] border-[#11111110] hover:bg-[#efeeec]'
              }`}
            >
              {len}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-[16px] bg-[#fafaf8] border border-[#1111110a] p-4">
        <p className="text-[11px] font-medium text-[#2563eb] mb-1 flex items-center gap-1.5">
          <Sparkles className="w-3 h-3" /> Preview prompt · {duration}
        </p>
        <p className="text-[13.5px] text-[#111111] leading-relaxed">
          &ldquo;{samplePrompts[track]}&rdquo;
        </p>
      </div>

      {saved && (
        <div className="flex items-center justify-between gap-2 rounded-[14px] bg-[#EFF6FF] px-3.5 py-2.5 text-[13px] text-[#1d4ed8] font-medium">
          <span className="inline-flex items-center gap-1.5">
            <Check className="w-4 h-4 shrink-0" /> {track} ({duration}) saved
          </span>
          <Link href="/signup" className="inline-flex items-center gap-1 font-semibold underline">
            Continue <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      <button type="submit" className="btn-taffy-dark w-full !py-3.5">
        Lock track &amp; start practicing
      </button>

      <p className="font-serif-italic text-[16px] text-center text-[#6f6f6f]">
        ₹249 per month — cancel anytime
      </p>
    </form>
  );
}

export function SampleReportModalButton() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="btn-taffy-dark !px-6 !py-3 text-[14px]"
      >
        See a sample report
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#111111]/60 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Sample sparkyyy session report"
          onClick={() => setOpen(false)}
        >
          <div
            className="bg-white rounded-[28px] max-w-[660px] w-full p-6 md:p-8 shadow-2xl border border-[#11111114] text-left space-y-5 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <SparkyyyMascot size={40} animate={false} />
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-[#2563eb]">
                    Session #7 · MUN &amp; Geopolitics
                  </p>
                  <h3 className="text-[22px] font-semibold tracking-tight text-[#111111]">
                    76 / 100 Confidence Score
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close sample report"
                className="w-9 h-9 rounded-full bg-[#f1f1f1] hover:bg-[#e5e5e5] flex items-center justify-center text-[#111111] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl bg-[#fafaf8] border border-[#1111110d] p-4 space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6f6f6f]">
                Annotated Transcript Excerpt
              </p>
              <p className="text-[14px] leading-relaxed text-[#374151]">
                &ldquo;When maritime chokepoints freeze, diplomatic neutrality becomes an expensive
                illusion. If the council,{' '}
                <span className="underline decoration-[#ef4444] decoration-2 font-semibold text-[#111111]">
                  um
                </span>
                , fails to ratify transit protection, we{' '}
                <span className="underline decoration-[#f59e0b] decoration-2 font-semibold text-[#111111]">
                  basically
                </span>{' '}
                risk cascading supply delays across three continents.&rdquo;
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-2xl bg-[#eff6ff] border border-[#bfdbfe] p-4 space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#2563eb] flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5" /> Word Bank Upgrade
                </p>
                <p className="text-[13px] text-[#6f6f6f] line-through">a lot of problems</p>
                <p className="text-[14px] font-semibold text-[#111111]">→ systemic friction</p>
              </div>
              <div className="rounded-2xl bg-[#e1f0e7] border border-[#1111110c] p-4 space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#059669]">
                  Next Cue
                </p>
                <p className="text-[13.5px] font-medium text-[#111111]">
                  Hold a 1-second silent beat after your thesis hook — drop &ldquo;basically&rdquo;.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <span className="text-[13px] text-[#6f6f6f]">
                Eye Contact: <strong className="text-[#111111]">82%</strong> · Pace:{' '}
                <strong className="text-[#111111]">142 WPM</strong>
              </span>
              <Link href="/signup" className="btn-brilliant-primary !px-6 !py-2.5 text-[13.5px]">
                Start practicing →
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
