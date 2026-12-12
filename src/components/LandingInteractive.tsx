'use client';

import React, { useEffect, useState } from 'react';
import { Plus, Minus, Check, ArrowRight, Sparkles, X, BookOpen, ChevronDown } from 'lucide-react';
import Link from 'next/link';
import SparkyyyMascot from './SparkyyyMascot';
import { PixlRulerSlider } from './ui/PixlControls';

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
    <div className="divide-y divide-[#eceae4] relative z-10">
      {faqs.map((item, idx) => {
        const isOpen = openIndices.includes(idx);
        return (
          <div
            key={item.q}
            className={`transition-all duration-200 ${
              isOpen
                ? 'bg-white border border-[#e8e6e1] shadow-[0_1px_2px_rgba(0,0,0,0.025),0_12px_28px_-18px_rgba(17,17,17,0.1)] rounded-[16px] px-5 sm:px-6 py-5 my-2'
                : 'px-3 py-5'
            }`}
          >
            <button
              type="button"
              onClick={() => toggleFaq(idx)}
              aria-expanded={isOpen}
              className="w-full flex items-center justify-between gap-4 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1082fe] rounded-lg"
            >
              <div className="flex items-center gap-4 min-w-0">
                <span
                  className={`text-[15px] font-serif-italic tabular-nums shrink-0 w-6 transition-colors ${
                    isOpen ? 'text-[#1082fe]' : 'text-[#7c8490]'
                  }`}
                >
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span className="text-[16px] md:text-[17px] font-medium text-[#000000] tracking-[-0.02em] leading-snug">
                  {item.q}
                </span>
              </div>
              <span
                className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                  isOpen
                    ? 'bg-[#0a0a0c] text-white'
                    : 'bg-[#f5f4f0] border border-[#e8e6e1] text-[#000000]'
                }`}
              >
                {isOpen ? (
                  <Minus className="w-4 h-4" strokeWidth={2} />
                ) : (
                  <Plus className="w-4 h-4" strokeWidth={2} />
                )}
              </span>
            </button>

            {isOpen && (
              <div className="pixl-fade-slide mt-3 pl-10 pr-2 text-[14.5px] leading-[1.65] text-[#4d5763]">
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
  const [durationSec, setDurationSec] = useState<60 | 90 | 120>(60);
  const [saved, setSaved] = useState(false);

  const duration = `${durationSec}s` as '60s' | '90s' | '120s';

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
      className="surface-dualite p-6 sm:p-7 md:p-8 space-y-5"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[18px] font-medium tracking-[-0.02em] text-[#000000]">
          Your first drill
        </span>
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#fcfcfb] border border-[#e6e4df] text-[12px] font-medium text-[#4d5763] tabular-nums">
          30s setup
        </span>
      </div>

      <div>
        <label htmlFor="baseline-track" className="block text-[12px] font-medium text-[#4d5763] mb-1.5">
          Speaking track
        </label>
        <div className="relative">
          <select
            id="baseline-track"
            value={track}
            onChange={(e) => {
              setTrack(e.target.value);
              setSaved(false);
            }}
            className="w-full appearance-none rounded-[12px] bg-[#fcfcfb] border border-[#e8e6e1] pl-4 pr-10 py-3 text-[14.5px] text-[#000000] focus-visible:outline-none focus-visible:bg-white focus-visible:border-[#1082fe] focus-visible:ring-2 focus-visible:ring-[#1082fe]/20 transition-all cursor-pointer"
          >
            {Object.keys(samplePrompts).map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <ChevronDown className="w-4 h-4 text-[#4d5763] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
      </div>

      <div>
        <PixlRulerSlider
          value={durationSec}
          presets={[
            { value: 60, label: '60s' },
            { value: 90, label: '90s' },
            { value: 120, label: '120s' },
          ]}
          ariaLabel="Drill duration"
          formatBadge={(v) => `${v}s`}
          onChange={(v) => {
            setDurationSec(v as 60 | 90 | 120);
            setSaved(false);
          }}
        />
      </div>

      <div className="rounded-[14px] bg-[#fcfcfb] border border-[#eceae4] p-4">
        <p className="text-[11.5px] font-medium text-[#1082fe] mb-1 flex items-center gap-1.5 tabular-nums">
          <Sparkles className="w-3 h-3" /> Preview prompt · {duration}
        </p>
        <p className="font-serif-display text-[19px] leading-snug text-[#000000]">
          &ldquo;{samplePrompts[track]}&rdquo;
        </p>
      </div>

      {saved && (
        <div className="pixl-fade-slide flex items-center justify-between gap-2 rounded-[12px] bg-[#eff6ff] border border-[#bfdbfe] px-3.5 py-2.5 text-[13px] text-[#1082fe] font-medium">
          <span className="inline-flex items-center gap-1.5">
            <Check className="w-4 h-4 shrink-0" /> {track} ({duration}) saved
          </span>
          <Link href="/signup" className="inline-flex items-center gap-1 font-semibold underline">
            Continue <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      <button
        type="submit"
        className="btn-brilliant-primary w-full !pl-5 !pr-2.5 !py-2.5 justify-between"
      >
        <span>Lock track &amp; start practicing</span>
        <span className="w-6 h-6 rounded-full bg-white text-[#1082fe] inline-flex items-center justify-center shrink-0">
          <ArrowRight className="w-3.5 h-3.5 stroke-[2.25]" />
        </span>
      </button>

      <p className="font-serif-italic text-[16px] text-center text-[#4d5763]">
        ₹249 per month — cancel anytime
      </p>
    </form>
  );
}

export function SampleReportModalButton() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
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
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#0a0a0c]/55 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Sample sparkyyy session report"
          onClick={() => setOpen(false)}
        >
          <div
            className="surface-dualite pixl-modal-enter max-w-[660px] w-full p-6 md:p-8 text-left space-y-5 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <SparkyyyMascot size={40} animate={false} />
                <div>
                  <p className="text-[12px] font-medium text-[#1082fe]">
                    Session #7 · MUN &amp; Geopolitics
                  </p>
                  <h3 className="font-serif-display text-[26px] leading-tight text-[#000000]">
                    76 / 100 Confidence Score
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close sample report"
                className="w-9 h-9 rounded-full bg-[#fcfcfb] border border-[#e6e4df] hover:bg-[#f3f2ee] flex items-center justify-center text-[#000000] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-[14px] bg-[#fcfcfb] border border-[#eceae4] p-4 space-y-2">
              <p className="text-[12px] font-medium text-[#4d5763]">
                Annotated transcript excerpt
              </p>
              <p className="text-[14px] leading-relaxed text-[#374151]">
                &ldquo;When maritime chokepoints freeze, diplomatic neutrality becomes an expensive
                illusion. If the council,{' '}
                <span className="px-1 py-0.5 rounded bg-[#fee2e2] text-[#991b1b] font-semibold">
                  um
                </span>
                , fails to ratify transit protection, we{' '}
                <span className="px-1 py-0.5 rounded bg-[#fef3c7] text-[#92400e] font-semibold">
                  basically
                </span>{' '}
                risk cascading supply delays across three continents.&rdquo;
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-[14px] bg-[#eff6ff] border border-[#bfdbfe] p-4 space-y-1.5">
                <p className="text-[12px] font-semibold text-[#1082fe] flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5" /> Word Bank Upgrade
                </p>
                <p className="text-[13px] text-[#7c8490] line-through">a lot of problems</p>
                <p className="text-[14px] font-semibold text-[#000000]">→ systemic friction</p>
              </div>
              <div className="rounded-[14px] bg-[#edf7f1] border border-[#cde5d7] p-4 space-y-1.5">
                <p className="text-[12px] font-semibold text-[#059669]">
                  Next Cue
                </p>
                <p className="text-[13.5px] font-medium text-[#000000]">
                  Hold a 1-second silent beat after your thesis hook — drop &ldquo;basically&rdquo;.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#eceae4]">
              <span className="text-[13px] text-[#4d5763] tabular-nums">
                Eye Contact: <strong className="text-[#000000]">82%</strong> · Pace:{' '}
                <strong className="text-[#000000]">142 WPM</strong>
              </span>
              <Link
                href="/signup"
                className="btn-brilliant-primary !pl-5 !pr-2.5 !py-2 text-[13.5px] gap-2.5"
              >
                <span>Start practicing</span>
                <span className="w-6 h-6 rounded-full bg-white text-[#1082fe] inline-flex items-center justify-center">
                  <ArrowRight className="w-3.5 h-3.5 stroke-[2.25]" />
                </span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
