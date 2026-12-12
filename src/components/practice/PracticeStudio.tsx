'use client';

import React, { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import gsap from 'gsap';
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Globe,
  KeyRound,
  Lightbulb,
  Shuffle,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import type { ChallengeMode, LiveSessionOutput } from './LiveSessionCockpit';
import type { PracticeAnalysisResult } from './PracticeReportView';
import { PixlDotMatrixLoader, PixlRulerSlider } from '../ui/PixlControls';

const SetupCalibrationModal = dynamic(() => import('./SetupCalibrationModal'), { ssr: false });
const LiveSessionCockpit = dynamic(() => import('./LiveSessionCockpit'), {
  ssr: false,
  loading: () => (
    <div className="max-w-[980px] mx-auto surface-dualite p-12 flex justify-center text-[#4d5763]">
      <PixlDotMatrixLoader label="Preparing live coaching cockpit..." />
    </div>
  ),
});
const PracticeReportView = dynamic(() => import('./PracticeReportView'), {
  ssr: false,
  loading: () => (
    <div className="max-w-[960px] mx-auto surface-dualite p-12 flex justify-center text-[#4d5763]">
      <PixlDotMatrixLoader label="Loading session report..." />
    </div>
  ),
});

function createTimestampId(prefix: string) {
  return `${prefix}-${Date.now()}`;
}
import {
  FRAMEWORK_DETAILS,
  MICRO_DRILLS,
  TRACK_OPTIONS,
} from '@/lib/sparkyyy-data';
import { SUPPORTED_LANGUAGES } from '@/lib/languages';
import { getBrowserGroqKey, groqApiHeaders } from '@/lib/groq-client';
import type { DrillRecord, VocabItem } from '@/lib/appwrite/server';

interface AnalyzeApiResponse {
  incomplete?: boolean;
  transcript?: string;
  wpm?: number;
  metrics?: {
    wordCount: number;
    uniqueWordCount: number;
    lexicalDiversityPct: number;
    sentenceCount: number;
    avgSentenceLength: number;
    wpm: number;
    paceLabel: string;
    hedgeWords: string[];
  };
  missingKey?: boolean;
  invalidKey?: boolean;
  error?: string;
  feedback?: {
    structure_score?: number;
    articulation_score?: number;
    persuasion_score?: number;
    relevance_score?: number;
    adaptability_score?: number | null;
    off_topic?: boolean;
    verdict_headline?: string;
    score_reasons?: {
      structure?: string;
      articulation?: string;
      persuasion?: string;
      relevance?: string;
      adaptability?: string;
    };
    filler_words?: string[];
    sparkyyy_note?: string;
    strengths?: string[];
    improvements?: string[];
    confident_rewrite?: { hook?: string; point?: string; example?: string; close?: string } | null;
    vocab_upgrades?: { weak: string; strong: string; reason?: string }[];
    next_drill?: string;
    media_pick?: { type: string; title: string; why: string } | null;
  };
}

interface PracticeStudioProps {
  activeTrackId: string;
  onChangeTrack: (trackId: string) => void;
  initialPrompt?: string;
  onConsumeInitialPrompt?: () => void;
  userTracks: string[];
  userStage: string;
  userProblems: string[];
  hasUserGroqKey: boolean;
  hasServerGroqKey: boolean;
  savedVocabIds: Set<string>;
  onSaveVocabUpgrade: (item: VocabItem) => void;
  onRecordCompleted: (record: DrillRecord) => void;
  onOpenGroqModal: () => void;
  onSessionActiveChange?: (active: boolean) => void;
}

export default function PracticeStudio({
  activeTrackId,
  onChangeTrack,
  initialPrompt,
  onConsumeInitialPrompt,
  userTracks,
  userStage,
  userProblems,
  hasUserGroqKey,
  hasServerGroqKey,
  savedVocabIds,
  onSaveVocabUpgrade,
  onRecordCompleted,
  onOpenGroqModal,
  onSessionActiveChange,
}: PracticeStudioProps) {
  const [phase, setPhase] = useState<'prompter' | 'calibrating' | 'live' | 'processing' | 'report'>('prompter');
  const [promptIndex, setPromptIndex] = useState(0);
  const [customPrompt, setCustomPrompt] = useState('');
  const [isCustomEditorOpen, setIsCustomEditorOpen] = useState(false);
  const [isShuffling, setIsShuffling] = useState(false);
  const promptReelRef = useRef<HTMLHeadingElement | null>(null);
  const shuffleTlRef = useRef<gsap.core.Timeline | null>(null);
  const [showBrowseModal, setShowBrowseModal] = useState(false);
  const [showFrameworkGuide, setShowFrameworkGuide] = useState(false);
  const [selectedFramework, setSelectedFramework] = useState<'STAR' | 'PREP' | 'PPF'>('STAR');
  const [showHint, setShowHint] = useState(false);
  const [challengeMode, setChallengeMode] = useState<ChallengeMode>('solo');
  const [durationSec, setDurationSec] = useState<number>(60);
  const [lang, setLang] = useState('en-IN');

  const [calibratedStream, setCalibratedStream] = useState<MediaStream | null>(null);
  const [report, setReport] = useState<PracticeAnalysisResult | null>(null);
  const [lastSessionOutput, setLastSessionOutput] = useState<LiveSessionOutput | null>(null);

  useEffect(() => {
    if (!initialPrompt) return;
    queueMicrotask(() => {
      setCustomPrompt(initialPrompt);
      setPhase('prompter');
      onConsumeInitialPrompt?.();
    });
  }, [initialPrompt, onConsumeInitialPrompt]);

  useEffect(() => {
    if (!showBrowseModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowBrowseModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showBrowseModal]);

  useEffect(() => {
    const activeSession = phase === 'calibrating' || phase === 'live' || phase === 'processing';
    onSessionActiveChange?.(activeSession);
  }, [phase, onSessionActiveChange]);

  useEffect(() => {
    return () => {
      onSessionActiveChange?.(false);
      shuffleTlRef.current?.kill();
    };
  }, [onSessionActiveChange]);

  const trackObj = TRACK_OPTIONS.find((t) => t.id === activeTrackId) || TRACK_OPTIONS[0];
  const promptItems = trackObj.detailedPrompts;
  const activeIdx = promptIndex % promptItems.length;
  const prevIdx = (activeIdx - 1 + promptItems.length) % promptItems.length;
  const nextIdx = (activeIdx + 1) % promptItems.length;
  const activePromptItem = promptItems[activeIdx];
  const recommendedFramework = (activePromptItem.framework || trackObj.frameworkName || 'STAR') as
    | 'STAR'
    | 'PREP'
    | 'PPF';
  const effectiveTopic = customPrompt.trim() || activePromptItem.topic;
  const effectiveHint = customPrompt.trim()
    ? 'Deliver your scenario with steady pacing, clear structure, and lens eye contact.'
    : activePromptItem.hint;

  function transitionToPrompt(targetIdx: number, spinIcon = false) {
    setCustomPrompt('');
    if (promptItems.length <= 1) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const el = promptReelRef.current;
    if (!el || prefersReducedMotion) {
      setPromptIndex(targetIdx);
      return;
    }

    shuffleTlRef.current?.kill();
    if (spinIcon) setIsShuffling(true);

    const tl = gsap.timeline({
      onComplete: () => {
        setIsShuffling(false);
      },
    });
    shuffleTlRef.current = tl;

    tl.to(el, {
      y: -10,
      opacity: 0,
      duration: 0.14,
      ease: 'power2.in',
    });
    tl.call(() => setPromptIndex(targetIdx));
    tl.fromTo(
      el,
      { y: 12, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.34, ease: 'power3.out' }
    );
  }

  function handleShufflePrompt() {
    if (promptItems.length <= 1) return;
    const offset = 1 + Math.floor(Math.random() * (promptItems.length - 1));
    const targetIdx = (activeIdx + offset) % promptItems.length;
    transitionToPrompt(targetIdx, true);
  }

  function handleLaunchMicroDrill(drill: (typeof MICRO_DRILLS)[number]) {
    setCustomPrompt(drill.prompt);
    setDurationSec(drill.durationSeconds);
    setPhase('calibrating');
  }

  useEffect(() => {
    if (!showBrowseModal) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [showBrowseModal]);

  async function handleLiveSessionFinish(output: LiveSessionOutput) {
    setLastSessionOutput(output);
    setPhase('processing');

    const audioUrl = output.audioBlob ? URL.createObjectURL(output.audioBlob) : null;
    const localWords = output.transcript.trim().split(/\s+/).filter(Boolean);
    const measuredWpm =
      output.actualDuration > 0 && localWords.length > 0
        ? Math.round((localWords.length / output.actualDuration) * 60)
        : 0;

    let aiResponse: AnalyzeApiResponse | null = null;

    let keyMissingError: string | undefined;
    let analysisError: string | undefined;
    const hasActiveGroqKey = Boolean(getBrowserGroqKey() || hasUserGroqKey || hasServerGroqKey);
    const canAnalyzeWithGroq = Boolean(hasActiveGroqKey && (output.audioBlob || output.transcript.trim()));

    if (canAnalyzeWithGroq) {
      try {
        const fd = new FormData();
        if (output.audioBlob) {
          const mime = (output.audioBlob.type || '').toLowerCase();
          const ext = mime.includes('mp4')
            ? 'mp4'
            : mime.includes('ogg')
            ? 'ogg'
            : mime.includes('wav')
            ? 'wav'
            : 'webm';
          fd.append('audio', output.audioBlob, `speech.${ext}`);
        }
        if (output.transcript.trim()) fd.append('spokenTranscript', output.transcript.trim());
        fd.append('prompt', effectiveTopic);
        fd.append('track', trackObj.label);
        fd.append('lang', lang);
        fd.append('durationSec', String(output.actualDuration));
        if (output.avgEyeContactPct !== null) fd.append('eyeContactPct', String(output.avgEyeContactPct));
        if (output.avgPosturePct !== null) fd.append('posturePct', String(output.avgPosturePct));
        if (output.avgVolumeDb !== null) fd.append('volumeDb', String(output.avgVolumeDb));
        if (output.followUpExchange) {
          fd.append('followUpQuestion', output.followUpExchange.question);
          fd.append('quotedClaim', output.followUpExchange.quotedClaim);
          fd.append('defenseTranscript', output.followUpExchange.defenseTranscript);
        }

        const res = await fetch('/api/analyze', {
          method: 'POST',
          credentials: 'same-origin',
          headers: await groqApiHeaders(),
          body: fd,
        });

        const rawText = await res.text();
        let parsed: Record<string, unknown> | null = null;
        try {
          parsed = rawText ? (JSON.parse(rawText) as Record<string, unknown>) : null;
        } catch {
          parsed = null;
        }

        if (res.ok && parsed) {
          aiResponse = parsed as AnalyzeApiResponse;
        } else if (res.status === 401 || parsed?.missingKey || parsed?.invalidKey) {
          keyMissingError =
            typeof parsed?.error === 'string'
              ? parsed.error
              : 'Your Groq API key is missing or invalid. Please check your key.';
        } else if (res.status === 413) {
          analysisError = 'Audio recording exceeded upload limit — try a slightly shorter drill.';
        } else {
          analysisError =
            typeof parsed?.error === 'string'
              ? parsed.error
              : `Groq analysis failed (HTTP ${res.status}). Please retry.`;
        }
      } catch {
        analysisError = 'Could not reach analysis endpoint. Check your connection and retry.';
      }
    } else if (!hasActiveGroqKey) {
      keyMissingError = 'No Groq API key active in your browser yet.';
    }

    const aiFeedback = aiResponse?.feedback;
    const aiAnalyzed = Boolean(aiResponse && !aiResponse.incomplete);
    const incomplete = Boolean(aiResponse?.incomplete || (!output.audioBlob && localWords.length < 4));

    const finalTranscript = (aiResponse?.transcript || output.transcript || '').trim();
    const finalWpm = typeof aiResponse?.wpm === 'number' ? aiResponse.wpm : measuredWpm;
    const structureScore = aiAnalyzed && typeof aiFeedback?.structure_score === 'number' ? aiFeedback.structure_score : null;
    const clarityScore = aiAnalyzed && typeof aiFeedback?.articulation_score === 'number' ? aiFeedback.articulation_score : null;
    const persuasionScore = aiAnalyzed && typeof aiFeedback?.persuasion_score === 'number' ? aiFeedback.persuasion_score : null;
    const relevanceScore = aiAnalyzed && typeof aiFeedback?.relevance_score === 'number' ? aiFeedback.relevance_score : null;

    const fallbackWords = finalTranscript.split(/\s+/).filter(Boolean);
    const fallbackUnique = new Set(fallbackWords.map((w) => w.toLowerCase().replace(/[^a-z0-9']/gi, '')).filter(Boolean)).size;
    const fallbackSentences = Math.max(1, finalTranscript.split(/[.!?]+/).filter((s) => s.trim().length > 0).length);
    const fallbackPaceLabel =
      finalWpm === 0 ? 'No Speech' : finalWpm < 105 ? 'Too Slow' : finalWpm <= 155 ? 'Ideal' : finalWpm <= 178 ? 'Brisk' : 'Rushed';
    const speechMetrics = aiResponse?.metrics || {
      wordCount: fallbackWords.length,
      uniqueWordCount: fallbackUnique,
      lexicalDiversityPct: fallbackWords.length > 0 ? Math.min(100, Math.round((fallbackUnique / fallbackWords.length) * 100)) : 0,
      sentenceCount: fallbackSentences,
      avgSentenceLength: fallbackWords.length > 0 ? Math.round(fallbackWords.length / fallbackSentences) : 0,
      wpm: finalWpm,
      paceLabel: fallbackPaceLabel,
      hedgeWords: [],
    };

    const offTopic = Boolean(aiFeedback?.off_topic || (relevanceScore !== null && relevanceScore < 40));

    let confidenceScore: number | null = null;
    if (aiAnalyzed && structureScore !== null && clarityScore !== null) {
      const components: { val: number; w: number }[] = [
        { val: structureScore, w: 0.24 },
        { val: clarityScore, w: 0.22 },
      ];
      if (relevanceScore !== null) components.push({ val: relevanceScore, w: 0.22 });
      if (persuasionScore !== null) components.push({ val: persuasionScore, w: 0.14 });
      if (output.avgEyeContactPct !== null) components.push({ val: output.avgEyeContactPct, w: 0.1 });
      if (output.avgPosturePct !== null) components.push({ val: output.avgPosturePct, w: 0.08 });
      const totalWeight = components.reduce((s, c) => s + c.w, 0);
      confidenceScore = Math.round(components.reduce((s, c) => s + c.val * c.w, 0) / totalWeight);
      if (offTopic && relevanceScore !== null) {
        confidenceScore = Math.min(confidenceScore, Math.max(18, relevanceScore + 10));
      }
    }

    const fillerWords = Array.isArray(aiResponse?.feedback?.filler_words)
      ? aiResponse.feedback.filler_words
      : [];
    const fillerCount = aiResponse?.feedback?.filler_words
      ? fillerWords.length
      : output.liveFillersCount;

    const drillRecord: DrillRecord = {
      id: createTimestampId('drill'),
      track: trackObj.shortLabel,
      prompt: effectiveTopic,
      durationSec: output.actualDuration,
      wpm: finalWpm,
      clarityScore,
      structureScore,
      confidenceScore,
      eyeContactPct: output.avgEyeContactPct,
      posturePct: output.avgPosturePct,
      aiAnalyzed,
      note:
        aiFeedback?.sparkyyy_note ||
        (keyMissingError
          ? `Recorded ${output.actualDuration}s locally. Add your Groq API key to unlock Whisper transcription & AI critique.`
          : analysisError
          ? analysisError
          : `No audible speech detected across ${output.actualDuration}s. Enable your microphone and speak aloud for a full report.`),
      createdAt: new Date().toISOString(),
    };

    const vocabUpgrades: VocabItem[] = Array.isArray(aiFeedback?.vocab_upgrades)
      ? aiFeedback.vocab_upgrades.map((u, idx) => ({
          id: `${createTimestampId('ai-vocab')}-${idx}`,
          weak: u.weak,
          strong: u.strong,
          track: activeTrackId,
          example: u.reason || `Upgrade "${u.weak}" to "${u.strong}".`,
        }))
      : [];

    onRecordCompleted(drillRecord);

    setReport({
      drillRecord,
      transcript: finalTranscript,
      fillerCount,
      fillerWords,
      persuasionScore,
      relevanceScore,
      adaptabilityScore:
        aiAnalyzed && typeof aiFeedback?.adaptability_score === 'number'
          ? aiFeedback.adaptability_score
          : null,
      followUpExchange: output.followUpExchange || null,
      offTopic,
      verdictHeadline: aiFeedback?.verdict_headline || null,
      scoreReasons: aiFeedback?.score_reasons || null,
      metrics: speechMetrics,
      strengths: Array.isArray(aiFeedback?.strengths) ? aiFeedback.strengths : [],
      improvements: Array.isArray(aiFeedback?.improvements) ? aiFeedback.improvements : [],
      nextDrill: aiFeedback?.next_drill || null,
      eyeContactPct: output.avgEyeContactPct,
      posturePct: output.avgPosturePct,
      volumeDb: output.avgVolumeDb,
      audioUrl,
      lang,
      aiAnalyzed,
      incomplete,
      keyMissingError,
      analysisError,
      confidentRewrite: aiFeedback?.confident_rewrite || null,
      vocabUpgrades,
      mediaPick: aiFeedback?.media_pick || null,
    });
    setPhase('report');
  }

  if (phase === 'calibrating') {
    return (
      <SetupCalibrationModal
        topicTitle={effectiveTopic}
        durationSec={durationSec}
        lang={lang}
        onReadyToSpeak={(stream) => {
          setCalibratedStream(stream);
          setPhase('live');
        }}
        onCancel={() => setPhase('prompter')}
      />
    );
  }

  if (phase === 'live') {
    return (
      <LiveSessionCockpit
        trackLabel={trackObj.shortLabel}
        frameworkName={selectedFramework}
        cues={trackObj.cues}
        topicPrompt={effectiveTopic}
        targetSeconds={durationSec}
        mediaStream={calibratedStream}
        lang={lang}
        stageMode={userStage}
        userProblems={userProblems}
        allowServerGroq={Boolean(getBrowserGroqKey() || hasUserGroqKey || hasServerGroqKey)}
        challengeMode={challengeMode}
        onExitSession={() => {
          calibratedStream?.getTracks().forEach((t) => t.stop());
          setCalibratedStream(null);
          setPhase('prompter');
        }}
        onFinishSession={handleLiveSessionFinish}
      />
    );
  }

  if (phase === 'processing') {
    return (
      <div className="max-w-[560px] mx-auto surface-dualite pixl-modal-enter p-10 sm:p-12 text-center flex flex-col items-center space-y-4 mt-6">
        <PixlDotMatrixLoader tone="cobalt" />
        <div className="space-y-1.5">
          <p className="text-[16px] font-semibold text-[#000000]">
            Transcribing &amp; scoring your session...
          </p>
          <p className="text-[13.5px] text-[#4d5763]">
            Analyzing speech cadence, filler words, gaze alignment, and structure.
          </p>
        </div>
      </div>
    );
  }

  if (phase === 'report' && report) {
    return (
      <PracticeReportView
        report={report}
        trackId={activeTrackId}
        savedVocabIds={savedVocabIds}
        onSaveVocabUpgrade={onSaveVocabUpgrade}
        onOpenGroqModal={onOpenGroqModal}
        canAnalyzeNow={Boolean(getBrowserGroqKey() || hasUserGroqKey || hasServerGroqKey)}
        onRetryAnalysis={
          lastSessionOutput
            ? () => {
                void handleLiveSessionFinish(lastSessionOutput);
              }
            : undefined
        }
        onLaunchNextDrill={(nextPrompt) => {
          setReport(null);
          setLastSessionOutput(null);
          setCustomPrompt(nextPrompt);
          setPhase('calibrating');
        }}
        onRetrySamePrompt={() => {
          setReport(null);
          setLastSessionOutput(null);
          setPhase('calibrating');
        }}
        onPracticeAgain={() => {
          setReport(null);
          setLastSessionOutput(null);
          setPhase('prompter');
          setPromptIndex((i) => i + 1);
          setCustomPrompt('');
        }}
      />
    );
  }

  return (
    <div className="max-w-[880px] mx-auto space-y-5">
      {/* Browser BYOK Notice when no Groq key is active */}
      {!hasUserGroqKey && !hasServerGroqKey && (
        <div className="rounded-[14px] bg-[#fffbeb] border border-[#fde68a] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-[12.5px] sm:text-[13px] text-[#92400e]">
            <strong>Add your Groq API key in this browser</strong> to unlock Whisper transcription &amp; AI scoring.
          </p>
          <button
            type="button"
            onClick={onOpenGroqModal}
            className="pill-taffy px-3.5 py-1.5 text-[12px] font-semibold text-[#111111] bg-white gap-1.5 cursor-pointer shrink-0"
          >
            <KeyRound className="w-3.5 h-3.5 text-[#1082fe]" />
            Add Groq Key
          </button>
        </div>
      )}

      {/* Editorial Studio Header (Dualite serif + clean sans hierarchy) */}
      <div className="text-center space-y-1 pt-1">
        <h1 className="font-serif-display text-[32px] sm:text-[42px] leading-[1.06] tracking-[-0.02em] text-[#000000]">
          Speak <span className="font-serif-italic text-[#1082fe]">without</span> hesitation
        </h1>
        <p className="text-[13.5px] text-[#4d5763]">
          Pick a track, lock your cadence, and rehearse in distraction-free focus mode.
        </p>
      </div>

      {/* Architectural Hairline Track Tabs (left-aligned when scrollable, centered only when fitting on lg+) */}
      <div className="relative border-b border-[#eceae4]">
        <div className="flex items-center lg:justify-center gap-1 overflow-x-auto pr-8 lg:pr-0 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {TRACK_OPTIONS.map((t) => {
            const active = t.id === activeTrackId;
            const calibrated = userTracks.includes(t.id);
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  onChangeTrack(t.id);
                  setPromptIndex(0);
                  setCustomPrompt('');
                  const nextFw = (t.frameworkName || 'STAR') as 'STAR' | 'PREP' | 'PPF';
                  setSelectedFramework(nextFw);
                }}
                className={`shrink-0 whitespace-nowrap px-3 py-2.5 text-[12.5px] font-medium border-b-2 transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                  active
                    ? 'border-[#000000] text-[#000000]'
                    : 'border-transparent text-[#4d5763] hover:text-[#000000]'
                }`}
              >
                {calibrated && (
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                      active ? 'bg-[#1082fe]' : 'bg-[#1082fe]/55'
                    }`}
                  />
                )}
                <span>{t.shortLabel}</span>
              </button>
            );
          })}
        </div>
        <div
          aria-hidden="true"
          className="lg:hidden pointer-events-none absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-[#fcfcfb] to-transparent"
        />
      </div>

      {/* Architectural Studio Prompt Sheet */}
      <div className="surface-dualite overflow-hidden">
        {/* Top Utility Chrome */}
        <div className="px-4 sm:px-7 py-3.5 border-b border-[#eceae4] bg-[#fcfcfb] flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-1 rounded-full bg-[#e1f0e7]/80 text-[11.5px] font-semibold text-[#047857] inline-flex items-center gap-1.5">
              <Sparkles className="w-3 h-3" />
              {customPrompt ? 'Custom Topic' : activePromptItem.category}
            </span>

            <button
              type="button"
              onClick={() => setShowFrameworkGuide((g) => !g)}
              aria-expanded={showFrameworkGuide}
              className={`px-2.5 py-1 rounded-full text-[12px] font-medium inline-flex items-center gap-1 cursor-pointer transition-colors ${
                showFrameworkGuide
                  ? 'bg-[#eff6ff] text-[#1082fe]'
                  : 'text-[#4d5763] hover:text-[#000000] hover:bg-[#f2f1ed]'
              }`}
            >
              <span>Guide: {selectedFramework}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-200 ${showFrameworkGuide ? 'rotate-180' : ''}`}
              />
            </button>
          </div>

          <div className="flex items-center gap-1 text-[12px] font-medium text-[#4d5763]">
            <button
              type="button"
              onClick={() => setShowHint((h) => !h)}
              className={`px-2.5 py-1.5 rounded-lg inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                showHint ? 'bg-[#eff6ff] text-[#1082fe]' : 'hover:bg-[#f2f1ed] hover:text-[#000000]'
              }`}
            >
              <Lightbulb className="w-3.5 h-3.5" />
              Hint
            </button>
            <button
              type="button"
              onClick={() => setShowBrowseModal(true)}
              className="px-2.5 py-1.5 rounded-lg hover:bg-[#f2f1ed] hover:text-[#000000] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5" />
              Browse ({promptItems.length})
            </button>
            <button
              type="button"
              onClick={() => setIsCustomEditorOpen((o) => !o)}
              className={`px-2.5 py-1.5 rounded-lg inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                isCustomEditorOpen ? 'bg-[#eff6ff] text-[#1082fe]' : 'hover:bg-[#f2f1ed] hover:text-[#000000]'
              }`}
            >
              <Edit3 className="w-3.5 h-3.5" />
              Custom
            </button>
          </div>
        </div>

        {/* Collapsible Structure Guide */}
        {showFrameworkGuide && (
          <div className="pixl-fade-slide px-5 sm:px-7 py-4 border-b border-[#eceae4] bg-[#fcfcfb] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {(['STAR', 'PREP', 'PPF'] as const).map((fw) => (
                  <button
                    key={fw}
                    type="button"
                    onClick={() => setSelectedFramework(fw)}
                    className={`px-2.5 py-1 rounded-md text-[11.5px] font-semibold cursor-pointer transition-colors ${
                      selectedFramework === fw
                        ? 'bg-[#000000] text-white'
                        : 'bg-white border border-[#e8e6e1] text-[#4d5763] hover:text-[#000000]'
                    }`}
                  >
                    {fw}
                    {recommendedFramework === fw ? ' · Fit' : ''}
                  </button>
                ))}
              </div>
              <span className="text-[11.5px] text-[#4d5763]">
                {FRAMEWORK_DETAILS[selectedFramework].description}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {FRAMEWORK_DETAILS[selectedFramework].steps.map((s) => (
                <div key={s.label} className="rounded-[12px] bg-white border border-[#e8e6e1] px-3 py-2.5">
                  <p className="text-[12px] font-semibold text-[#000000]">
                    {s.label} <span className="text-[#1082fe] font-medium tabular-nums">({s.time})</span>
                  </p>
                  <p className="text-[11.5px] text-[#4d5763] mt-0.5 leading-snug">{s.tip}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Custom Topic Editor */}
        {isCustomEditorOpen && (
          <div className="pixl-fade-slide px-5 sm:px-7 py-3.5 border-b border-[#eceae4] bg-[#fcfcfb] flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              aria-label="Custom practice topic"
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              placeholder="Type any movie, book, interview question, or free topic..."
              className="flex-1 rounded-[12px] bg-white border border-[#e6e4df] px-4 py-2 text-[13.5px] text-[#000000] placeholder:text-[#7c8490] focus-visible:outline-none focus-visible:border-[#1082fe] focus-visible:ring-2 focus-visible:ring-[#1082fe]/20 transition-all"
            />
            <div className="flex items-center gap-2">
              {customPrompt && (
                <button
                  type="button"
                  onClick={() => setCustomPrompt('')}
                  className="px-3.5 py-2 rounded-[10px] border border-[#e6e4df] bg-white text-[12.5px] font-medium text-[#4d5763] hover:text-[#000000] cursor-pointer"
                >
                  Reset
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsCustomEditorOpen(false)}
                className="px-4 py-2 rounded-[10px] bg-[#0a0a0c] text-white text-[12.5px] font-medium hover:bg-[#1c1d22] cursor-pointer"
              >
                Use topic
              </button>
            </div>
          </div>
        )}

        {/* Architectural Studio Prompt Canvas */}
        <div className="bg-grid-hairline px-4 sm:px-8 py-9 sm:py-13 flex items-center gap-3.5 sm:gap-6">
          {!customPrompt && promptItems.length > 1 && (
            <button
              type="button"
              onClick={() => transitionToPrompt(prevIdx)}
              aria-label="Previous prompt"
              className="pill-taffy w-9 h-9 justify-center text-[#4d5763] hover:text-[#000000] hover:-translate-x-0.5 shrink-0 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}

          <div className="flex-1 min-w-0 text-center overflow-hidden px-1 space-y-3">
            <h2
              ref={promptReelRef}
              className="font-serif-display text-[26px] sm:text-[34px] md:text-[38px] leading-[1.16] tracking-[-0.02em] text-[#000000] break-words will-change-transform"
            >
              “{effectiveTopic}”
            </h2>

            {showHint && (
              <p className="pixl-fade-slide text-[13px] text-[#03101f] bg-white/95 border border-[#e6e4df] rounded-[12px] px-4 py-2 max-w-[580px] mx-auto shadow-xs">
                {effectiveHint}
              </p>
            )}
          </div>

          {!customPrompt && promptItems.length > 1 && (
            <button
              type="button"
              onClick={() => transitionToPrompt(nextIdx)}
              aria-label="Next prompt"
              className="pill-taffy w-9 h-9 justify-center text-[#4d5763] hover:text-[#000000] hover:translate-x-0.5 shrink-0 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Studio Controls & Action Footer */}
        <div className="px-4 sm:px-7 py-4 border-t border-[#eceae4] bg-white space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3.5 text-[12.5px]">
            <div className="flex flex-wrap items-center gap-3">
              <PixlRulerSlider
                value={durationSec}
                presets={[
                  { value: 30, label: '30s' },
                  { value: 60, label: '1m' },
                  { value: 90, label: '1.5m' },
                  { value: 120, label: '2m' },
                ]}
                ariaLabel="Practice duration"
                formatBadge={(sec) => (sec < 60 ? `${sec}s` : `${sec / 60}m`)}
                onChange={setDurationSec}
              />

              <div className="relative inline-flex items-center gap-1.5 rounded-full bg-[#fcfcfb] border border-[#e6e4df] pl-3 pr-2.5 py-1.5 focus-within:border-[#1082fe] focus-within:ring-2 focus-within:ring-[#1082fe]/20 transition-all">
                <Globe className="w-3.5 h-3.5 text-[#4d5763] shrink-0" />
                <select
                  aria-label="Speaking language"
                  value={lang}
                  onChange={(e) => setLang(e.target.value)}
                  className="appearance-none bg-transparent pr-5 text-[12px] font-medium text-[#000000] focus:outline-none cursor-pointer"
                >
                  {SUPPORTED_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.nativeName}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-[#4d5763] absolute right-2.5 pointer-events-none" />
              </div>
            </div>

            <div className="inline-flex items-center gap-0.5 rounded-full bg-[#f5f4f0] border border-[#e6e4df] p-0.5">
              {(
                [
                  { id: 'solo', label: 'Solo Flow' },
                  { id: 'after_round', label: 'After-Round Q' },
                  { id: 'live_interrupt', label: 'Live Challenge' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setChallengeMode(opt.id)}
                  className={`px-2.5 py-1 rounded-full text-[11.5px] font-medium cursor-pointer transition-all whitespace-nowrap ${
                    challengeMode === opt.id
                      ? 'bg-white text-[#000000] shadow-xs'
                      : 'text-[#4d5763] hover:text-[#000000]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={() => {
                setCalibratedStream(null);
                setPhase('live');
              }}
              className="py-1 text-[12.5px] font-medium text-[#4d5763] hover:text-[#000000] cursor-pointer text-center sm:text-left transition-colors"
            >
              Audio-only (no camera) →
            </button>

            <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2.5">
              <button
                type="button"
                onClick={handleShufflePrompt}
                className="pill-taffy !px-4 sm:!px-5 !py-2.5 !text-[13px] font-medium text-[#000000] cursor-pointer gap-2 justify-center"
              >
                <Shuffle className={`w-3.5 h-3.5 transition-transform duration-300 ${isShuffling ? 'rotate-180' : ''}`} />
                Shuffle
              </button>

              <button
                type="button"
                onClick={() => setPhase('calibrating')}
                className="group btn-brilliant-primary !pl-5 !pr-2.5 !py-2 !text-[13.5px] justify-center whitespace-nowrap"
              >
                <span>Start Practice</span>
                <span className="w-6 h-6 rounded-full bg-white text-[#1082fe] flex items-center justify-center transition-transform duration-200 group-hover:translate-x-0.5 shrink-0">
                  <ArrowRight className="w-3.5 h-3.5 stroke-[2.25]" />
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Quiet Quick Warm-Up Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <span className="text-[12px] font-medium text-[#4d5763] inline-flex items-center gap-1.5">
          <Zap className="w-3.5 h-3.5 text-[#f59e0b]" /> Quick 30–45s drills:
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          {MICRO_DRILLS.map((drill) => (
            <button
              key={drill.id}
              type="button"
              title={drill.hint}
              onClick={() => handleLaunchMicroDrill(drill)}
              className="pill-taffy px-3 py-1.5 text-[12px] font-medium text-[#000000] hover:text-[#1082fe] hover:border-[#1082fe]/40 cursor-pointer"
            >
              {drill.title}
            </button>
          ))}
        </div>
      </div>

      {/* Browse Prompts Modal */}
      {showBrowseModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="browse-prompts-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowBrowseModal(false);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setShowBrowseModal(false);
          }}
          className="fixed inset-0 z-50 bg-[#0a0a0c]/55 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="surface-dualite pixl-modal-enter max-w-[640px] w-full max-h-[80vh] flex flex-col p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[#eceae4]">
              <h3 id="browse-prompts-title" className="font-serif-display text-[24px] leading-tight text-[#000000]">
                {trackObj.label} <span className="italic text-[#1082fe]">prompts</span>
              </h3>
              <button
                type="button"
                aria-label="Close prompts modal"
                onClick={() => setShowBrowseModal(false)}
                className="w-8 h-8 rounded-full bg-[#fcfcfb] border border-[#e6e4df] text-[#4d5763] hover:text-[#000000] transition-colors flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-y-auto space-y-2.5 pr-1">
              {promptItems.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setCustomPrompt('');
                    setPromptIndex(idx);
                    setShowBrowseModal(false);
                  }}
                  className="w-full text-left rounded-[14px] bg-[#fcfcfb] hover:bg-[#eff6ff]/70 border border-[#e8e6e1] hover:border-[#1082fe]/40 p-4 cursor-pointer space-y-1 transition-all"
                >
                  <span className="text-[11px] font-semibold text-[#1082fe]">
                    {item.category} {item.framework ? `· ${item.framework}` : ''}
                  </span>
                  <p className="text-[14px] font-medium text-[#000000]">{item.topic}</p>
                  <p className="text-[12px] text-[#4d5763]">{item.hint}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
