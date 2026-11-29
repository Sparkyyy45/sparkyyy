'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Mic, RotateCcw, Square, Volume2, X } from 'lucide-react';
import SparkyyyMascot from '@/components/SparkyyyMascot';
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';
import { useOrpheusPlayer } from '@/hooks/useOrpheusPlayer';

interface ShadowSprintModalProps {
  rewrite: {
    hook?: string;
    point?: string;
    example?: string;
    close?: string;
  };
  lang: string;
  originalWpm: number;
  originalFillers: number;
  onClose: () => void;
}

const SPRINT_SECONDS = 25;

export default function ShadowSprintModal({
  rewrite,
  lang,
  originalWpm,
  originalFillers,
  onClose,
}: ShadowSprintModalProps) {
  const [phase, setPhase] = useState<'ready' | 'running' | 'done'>('ready');
  const [elapsed, setElapsed] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const {
    transcript,
    interimTranscript,
    currentWpm,
    liveFillersCount,
    isSupported,
    startListening,
    stopListening,
  } = useSpeechRecognition(lang);

  const { isPlaying, activeIndex, playSegments, stop: stopAudio } = useOrpheusPlayer();

  const sections = useMemo(
    () =>
      [
        { label: 'Hook', text: rewrite.hook || '' },
        { label: 'Point', text: rewrite.point || '' },
        { label: 'Example', text: rewrite.example || '' },
        { label: 'Close', text: rewrite.close || '' },
      ].filter((s) => s.text.trim().length > 0),
    [rewrite]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopAudio();
        stopListening();
        if (timerRef.current) clearInterval(timerRef.current);
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (timerRef.current) clearInterval(timerRef.current);
      stopAudio();
      stopListening();
    };
  }, [onClose, stopAudio, stopListening]);

  function finishSprint() {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    stopListening();
    setPhase('done');
  }

  function handleStartSprint() {
    stopAudio();
    setElapsed(0);
    setPhase('running');
    startListening();

    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setElapsed((prev) => {
        if (prev + 1 >= SPRINT_SECONDS) {
          queueMicrotask(() => finishSprint());
          return SPRINT_SECONDS;
        }
        return prev + 1;
      });
    }, 1000);
  }

  const combinedSpoken = `${transcript} ${interimTranscript}`.trim();

  const shadowStats = useMemo(() => {
    const spokenWords = combinedSpoken
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, '')
      .split(/\s+/)
      .filter(Boolean);
    const targetWords = sections
      .map((s) => s.text)
      .join(' ')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, '')
      .split(/\s+/)
      .filter((w) => w.length > 3);

    const uniqueTargets = Array.from(new Set(targetWords));
    const spokenSet = new Set(spokenWords);
    const matched = uniqueTargets.filter((w) => spokenSet.has(w)).length;
    const coveragePct = uniqueTargets.length > 0 ? Math.round((matched / uniqueTargets.length) * 100) : 0;

    const effectiveSec = Math.max(3, elapsed);
    const computedWpm =
      currentWpm > 0
        ? currentWpm
        : spokenWords.length > 0
        ? Math.round((spokenWords.length / effectiveSec) * 60)
        : 0;

    return {
      wordCount: spokenWords.length,
      coveragePct,
      wpm: computedWpm,
      fillers: liveFillersCount,
    };
  }, [combinedSpoken, currentWpm, elapsed, liveFillersCount, sections]);

  const remaining = Math.max(0, SPRINT_SECONDS - elapsed);
  const improved =
    shadowStats.wordCount >= 8 &&
    (shadowStats.fillers <= originalFillers || shadowStats.coveragePct >= 45);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="shadow-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          stopAudio();
          stopListening();
          onClose();
        }
      }}
      className="fixed inset-0 z-50 bg-[#111111]/60 backdrop-blur-sm flex items-center justify-center p-3.5 sm:p-5 overflow-y-auto"
    >
      <div className="bg-white rounded-[28px] max-w-[660px] w-full p-5 sm:p-7 space-y-5 shadow-2xl border border-[#11111110] my-auto">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <SparkyyyMascot
              size={40}
              mood={phase === 'done' ? (improved ? 'celebrate' : 'wave') : 'wave'}
            />
            <div>
              <h3 id="shadow-modal-title" className="text-[18px] font-semibold text-[#111111]">
                Shadow Sprint · Match the Upgrade
              </h3>
              <p className="text-[12.5px] text-[#6f6f6f]">
                Deliver the rewritten answer aloud in ~25 seconds to lock in cleaner rhythm.
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close shadow sprint"
            onClick={() => {
              stopAudio();
              stopListening();
              onClose();
            }}
            className="w-8 h-8 rounded-full bg-[#f5f5f3] flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Teleprompter Cards */}
        <div className="space-y-2 max-h-[270px] overflow-y-auto pr-1">
          {sections.map((sec, idx) => (
            <div
              key={sec.label}
              className={`rounded-2xl px-4 py-3 border transition-colors ${
                activeIndex === idx
                  ? 'bg-[#eff6ff] border-[#2563eb]'
                  : 'bg-[#fafaf8] border-[#11111108]'
              }`}
            >
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#2563eb]">
                {sec.label}
              </span>
              <p className="text-[14px] text-[#111111] leading-relaxed mt-0.5">{sec.text}</p>
            </div>
          ))}
        </div>

        {/* Controls / Results */}
        {phase === 'ready' && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#1111110a]">
            <button
              type="button"
              onClick={() => {
                if (isPlaying) stopAudio();
                else void playSegments(sections.map((s) => s.text), { rate: 0.92, direction: 'warm' });
              }}
              className="pill-taffy px-4 py-2 text-[13px] font-semibold text-[#111111] gap-1.5 cursor-pointer"
            >
              <Volume2 className="w-4 h-4 text-[#2563eb]" />
              {isPlaying ? 'Stop guide audio' : 'Listen first'}
            </button>

            <button
              type="button"
              onClick={handleStartSprint}
              className="btn-brilliant-primary !px-6 !py-2.5 !text-[14px]"
            >
              <Mic className="w-4 h-4" />
              Start 25s Shadow
            </button>
          </div>
        )}

        {phase === 'running' && (
          <div className="space-y-3 pt-2 border-t border-[#1111110a]">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#ef4444] animate-pulse" />
                <span className="font-mono text-[15px] font-bold text-[#111111]">
                  00:{String(remaining).padStart(2, '0')}
                </span>
                <span className="text-[12.5px] text-[#6f6f6f]">
                  {shadowStats.wordCount} words · {shadowStats.fillers} fillers
                </span>
              </div>

              <button
                type="button"
                onClick={finishSprint}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#ef4444] text-white px-4 py-2 text-[13px] font-semibold cursor-pointer"
              >
                <Square className="w-3.5 h-3.5 fill-current" /> Done
              </button>
            </div>

            <div className="rounded-2xl bg-[#111111] text-white p-4 min-h-[68px] text-[13.5px] leading-relaxed">
              {combinedSpoken || (
                <span className="text-white/55 italic">
                  {isSupported
                    ? 'Speak the teleprompter lines aloud right now...'
                    : 'Live speech recognition unavailable in this browser — speak aloud to practice pacing.'}
                </span>
              )}
            </div>
          </div>
        )}

        {phase === 'done' && (
          <div className="space-y-4 pt-2 border-t border-[#1111110a]">
            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-2xl bg-[#fafaf8] border border-[#11111108] p-3.5 text-center">
                <p className="text-[11px] font-semibold uppercase text-[#6f6f6f]">Rewrite Match</p>
                <p className="text-[20px] font-bold text-[#2563eb] mt-0.5">
                  {shadowStats.coveragePct}%
                </p>
              </div>
              <div className="rounded-2xl bg-[#fafaf8] border border-[#11111108] p-3.5 text-center">
                <p className="text-[11px] font-semibold uppercase text-[#6f6f6f]">Pace</p>
                <p className="text-[20px] font-bold text-[#111111] mt-0.5">
                  {shadowStats.wpm > 0 ? `${shadowStats.wpm}` : '—'}
                </p>
                <p className="text-[10.5px] text-[#6f6f6f]">
                  was {originalWpm > 0 ? `${originalWpm}` : '—'} WPM
                </p>
              </div>
              <div className="rounded-2xl bg-[#fafaf8] border border-[#11111108] p-3.5 text-center">
                <p className="text-[11px] font-semibold uppercase text-[#6f6f6f]">Fillers</p>
                <p className="text-[20px] font-bold text-[#059669] mt-0.5">{shadowStats.fillers}</p>
                <p className="text-[10.5px] text-[#6f6f6f]">was {originalFillers}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-[13px] font-medium text-[#111111]">
                {improved
                  ? 'Clean muscle-memory upgrade — notice how much tighter that sounded!'
                  : 'Nice warm-up! Hit Retry to lock in the phrasing without rushing.'}
              </p>
              <button
                type="button"
                onClick={handleStartSprint}
                className="pill-taffy px-4 py-2 text-[13px] font-semibold text-[#111111] gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Retry Sprint
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
