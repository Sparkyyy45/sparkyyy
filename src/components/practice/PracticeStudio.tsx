'use client';

import React, { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import gsap from 'gsap';
import {
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Globe,
  KeyRound,
  Lightbulb,
  Play,
  Shuffle,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import type { ChallengeMode, LiveSessionOutput } from './LiveSessionCockpit';
import type { PracticeAnalysisResult } from './PracticeReportView';

const SetupCalibrationModal = dynamic(() => import('./SetupCalibrationModal'), { ssr: false });
const LiveSessionCockpit = dynamic(() => import('./LiveSessionCockpit'), {
  ssr: false,
  loading: () => (
    <div className="max-w-[980px] mx-auto bg-white rounded-[28px] border border-[#1111110d] p-12 text-center text-[14px] text-[#6f6f6f]">
      Preparing live coaching cockpit...
    </div>
  ),
});
const PracticeReportView = dynamic(() => import('./PracticeReportView'), {
  ssr: false,
  loading: () => (
    <div className="max-w-[960px] mx-auto bg-white rounded-[28px] border border-[#1111110d] p-12 text-center text-[14px] text-[#6f6f6f]">
      Loading session report...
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
  const [rollingTopic, setRollingTopic] = useState<string | null>(null);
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

  function handleShufflePrompt() {
    setCustomPrompt('');
    if (promptItems.length <= 1) return;

    const offset = 1 + Math.floor(Math.random() * (promptItems.length - 1));
    const targetIdx = (activeIdx + offset) % promptItems.length;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const el = promptReelRef.current;
    if (!el || prefersReducedMotion) {
      setRollingTopic(null);
      setPromptIndex(targetIdx);
      return;
    }

    shuffleTlRef.current?.kill();
    setIsShuffling(true);

    const spinPool = [1, 2, 3].map(
      (step) =>
        promptItems[(activeIdx + Math.floor((offset * step) / 4) + step) % promptItems.length].topic
    );

    const tl = gsap.timeline({
      onComplete: () => {
        setIsShuffling(false);
      },
    });
    shuffleTlRef.current = tl;

    // 1. Current prompt exits upward
    tl.to(el, {
      y: -26,
      opacity: 0,
      duration: 0.13,
      ease: 'power2.in',
    });

    // 2. Crisp slot-reel blur ticks (only prompt text moves; everything else stays stationary)
    for (const tickTopic of spinPool) {
      tl.call(() => setRollingTopic(tickTopic));
      tl.fromTo(
        el,
        { y: 24, opacity: 0.25, scale: 0.98 },
        { y: -18, opacity: 0.38, scale: 0.98, duration: 0.085, ease: 'none' }
      );
    }

    // 3. Land on final prompt & update surrounding badges/cue only upon landing
    tl.call(() => {
      setRollingTopic(null);
      setPromptIndex(targetIdx);
    });
    tl.fromTo(
      el,
      { y: 32, opacity: 0, scale: 0.97 },
      { y: 0, opacity: 1, scale: 1, duration: 0.42, ease: 'back.out(1.5)' }
    );
  }

  function handleLaunchMicroDrill(drill: (typeof MICRO_DRILLS)[number]) {
    setCustomPrompt(drill.prompt);
    setDurationSec(drill.durationSeconds);
    setPhase('calibrating');
  }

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
      <div className="max-w-[560px] mx-auto bg-white rounded-[24px] border border-[#1111110f] shadow-[0_12px_36px_-18px_rgba(17,17,17,0.12)] p-12 text-center space-y-3 mt-6">
        <div className="w-9 h-9 rounded-full border-2 border-[#2563eb] border-t-transparent animate-spin mx-auto" />
        <p className="text-[16px] font-semibold text-[#111111]">
          Transcribing &amp; scoring your session...
        </p>
        <p className="text-[13.5px] text-[#6f6f6f]">
          Analyzing speech cadence, filler words, gaze alignment, and structure.
        </p>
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
    <div className="max-w-[820px] mx-auto space-y-5">
      {/* Browser BYOK Notice when no Groq key is active */}
      {!hasUserGroqKey && !hasServerGroqKey && (
        <div className="rounded-2xl bg-[#fffbeb] border border-[#fde68a] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-[12.5px] sm:text-[13px] text-[#92400e]">
            <strong>Add your Groq API key in this browser</strong> to unlock Whisper transcription &amp; AI scoring.
          </p>
          <button
            type="button"
            onClick={onOpenGroqModal}
            className="pill-taffy px-3.5 py-1.5 text-[12px] font-semibold text-[#111111] bg-white hover:bg-[#fafaf8] gap-1.5 cursor-pointer shrink-0"
          >
            <KeyRound className="w-3.5 h-3.5 text-[#2563eb]" />
            Add Groq Key
          </button>
        </div>
      )}

      {/* Quiet Track Strip */}
      <div className="flex items-center sm:flex-wrap sm:justify-center gap-1 overflow-x-auto sm:overflow-visible pb-1 sm:pb-0 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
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
              className={`shrink-0 whitespace-nowrap px-3 py-1.5 rounded-full text-[12px] font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-[#111111] text-white'
                  : calibrated
                  ? 'bg-[#eff6ff] text-[#1d4ed8] hover:bg-[#dbeafe]'
                  : 'text-[#6f6f6f] hover:text-[#111111] hover:bg-[#f2f1ee]'
              }`}
            >
              {t.shortLabel}
            </button>
          );
        })}
      </div>

      {/* Single Focused Prompt Stage */}
      <div className="bg-white rounded-[24px] border border-[#1111110f] shadow-[0_12px_36px_-18px_rgba(17,17,17,0.12)] p-5 sm:p-8 space-y-5">
        {/* Top Utility Row */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-[#e1f0e7]/85 text-[12px] font-semibold text-[#047857] inline-flex items-center gap-1.5">
              <Sparkles className="w-3 h-3" />
              {customPrompt ? 'Custom Topic' : activePromptItem.category}
            </span>

            <button
              type="button"
              onClick={() => setShowFrameworkGuide((g) => !g)}
              aria-expanded={showFrameworkGuide}
              className={`px-2.5 py-1 rounded-full text-[12px] font-medium inline-flex items-center gap-1 cursor-pointer transition-colors ${
                showFrameworkGuide
                  ? 'bg-[#eff6ff] text-[#2563eb]'
                  : 'text-[#6f6f6f] hover:text-[#111111] hover:bg-[#f5f5f3]'
              }`}
            >
              <span>Guide: {selectedFramework}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${showFrameworkGuide ? 'rotate-180' : ''}`}
              />
            </button>
          </div>

          <div className="flex items-center gap-1 text-[12.5px] font-medium text-[#6f6f6f]">
            <button
              type="button"
              onClick={() => setShowHint((h) => !h)}
              className={`px-2.5 py-1.5 rounded-full inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                showHint ? 'bg-[#eff6ff] text-[#2563eb]' : 'hover:bg-[#f5f5f3] hover:text-[#111111]'
              }`}
            >
              <Lightbulb className="w-3.5 h-3.5" />
              Hint
            </button>
            <button
              type="button"
              onClick={() => setShowBrowseModal(true)}
              className="px-2.5 py-1.5 rounded-full hover:bg-[#f5f5f3] hover:text-[#111111] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              Browse ({promptItems.length})
            </button>
            <button
              type="button"
              onClick={() => setIsCustomEditorOpen((o) => !o)}
              className={`px-2.5 py-1.5 rounded-full inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                isCustomEditorOpen ? 'bg-[#eff6ff] text-[#2563eb]' : 'hover:bg-[#f5f5f3] hover:text-[#111111]'
              }`}
            >
              <Edit3 className="w-3.5 h-3.5" />
              Custom
            </button>
          </div>
        </div>

        {/* Collapsible Structure Guide (Progressive Disclosure) */}
        {showFrameworkGuide && (
          <div className="rounded-2xl bg-[#fafaf8] border border-[#1111110a] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {(['STAR', 'PREP', 'PPF'] as const).map((fw) => (
                  <button
                    key={fw}
                    type="button"
                    onClick={() => setSelectedFramework(fw)}
                    className={`px-2.5 py-1 rounded-full text-[11.5px] font-semibold cursor-pointer transition-colors ${
                      selectedFramework === fw
                        ? 'bg-[#111111] text-white'
                        : 'bg-white border border-[#11111110] text-[#6f6f6f] hover:text-[#111111]'
                    }`}
                  >
                    {fw}
                    {recommendedFramework === fw ? ' · Fit' : ''}
                  </button>
                ))}
              </div>
              <span className="text-[11.5px] text-[#6f6f6f]">
                {FRAMEWORK_DETAILS[selectedFramework].description}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {FRAMEWORK_DETAILS[selectedFramework].steps.map((s) => (
                <div key={s.label} className="rounded-xl bg-white border border-[#11111108] px-3 py-2">
                  <p className="text-[12px] font-semibold text-[#111111]">
                    {s.label} <span className="text-[#2563eb] font-medium">({s.time})</span>
                  </p>
                  <p className="text-[11.5px] text-[#6f6f6f] mt-0.5 leading-snug">{s.tip}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Custom Topic Editor */}
        {isCustomEditorOpen && (
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              placeholder="Type any movie, book, interview question, or free topic..."
              className="flex-1 rounded-xl bg-[#fafaf8] border border-[#11111114] px-4 py-2.5 text-[14px] focus-visible:outline-none focus-visible:border-[#2563eb] focus-visible:ring-2 focus-visible:ring-[#2563eb]/20"
            />
            <div className="flex items-center gap-2">
              {customPrompt && (
                <button
                  type="button"
                  onClick={() => setCustomPrompt('')}
                  className="px-3.5 py-2 rounded-xl border border-[#11111112] text-[12.5px] font-medium text-[#6f6f6f] hover:text-[#111111] cursor-pointer"
                >
                  Reset
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsCustomEditorOpen(false)}
                className="btn-taffy-dark !px-4 !py-2.5 !text-[13px]"
              >
                Use topic
              </button>
            </div>
          </div>
        )}

        {/* Clean Single-Focal Prompt Stage */}
        <div className="border-y border-[#1111110b] py-7 sm:py-9 flex items-center gap-2 sm:gap-4">
          {!customPrompt && promptItems.length > 1 && (
            <button
              type="button"
              onClick={() => setPromptIndex(prevIdx)}
              aria-label="Previous prompt"
              className="w-9 h-9 rounded-full hover:bg-[#f5f5f3] text-[#6f6f6f] hover:text-[#111111] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}

          <div className="flex-1 min-w-0 text-center overflow-hidden px-1">
            <h2
              ref={promptReelRef}
              className="text-[20px] sm:text-[25px] md:text-[27px] font-semibold tracking-[-0.025em] leading-[1.32] text-[#111111] break-words will-change-transform"
            >
              “{rollingTopic || effectiveTopic}”
            </h2>
          </div>

          {!customPrompt && promptItems.length > 1 && (
            <button
              type="button"
              onClick={() => setPromptIndex(nextIdx)}
              aria-label="Next prompt"
              className="w-9 h-9 rounded-full hover:bg-[#f5f5f3] text-[#6f6f6f] hover:text-[#111111] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Optional Coaching Cue */}
        {showHint && (
          <p className="text-[13px] text-[#1e3a8a] bg-[#eff6ff] border border-[#bfdbfe] rounded-xl px-4 py-2.5 text-center max-w-[600px] mx-auto">
            {effectiveHint}
          </p>
        )}

        {/* Clean Inline Controls Row (No Nested Box Clutter) */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-[12.5px]">
          <div className="flex flex-wrap items-center gap-2">
            {/* Duration segmented toggle */}
            <div className="inline-flex items-center gap-0.5 rounded-full bg-[#f5f5f3] p-1">
              {[30, 60, 90, 120].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setDurationSec(sec)}
                  className={`px-2.5 py-1 rounded-full text-[12px] font-semibold cursor-pointer transition-colors ${
                    durationSec === sec
                      ? 'bg-white text-[#111111] shadow-xs'
                      : 'text-[#6f6f6f] hover:text-[#111111]'
                  }`}
                >
                  {sec < 60 ? `${sec}s` : `${sec / 60}m`}
                </button>
              ))}
            </div>

            {/* Language select */}
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#f5f5f3] px-3 py-1.5">
              <Globe className="w-3.5 h-3.5 text-[#6f6f6f] shrink-0" />
              <select
                aria-label="Speaking language"
                value={lang}
                onChange={(e) => setLang(e.target.value)}
                className="bg-transparent text-[12px] font-medium text-[#111111] focus-visible:outline-none cursor-pointer"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.nativeName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Challenge Mode Segmented Control */}
          <div className="inline-flex items-center gap-0.5 rounded-full bg-[#f5f5f3] p-1">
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
                className={`px-2.5 py-1 rounded-full text-[11.5px] font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                  challengeMode === opt.id
                    ? 'bg-white text-[#111111] shadow-xs'
                    : 'text-[#6f6f6f] hover:text-[#111111]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Clear Action Footer */}
        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={() => {
              setCalibratedStream(null);
              setPhase('live');
            }}
            className="py-1.5 text-[12.5px] font-medium text-[#6f6f6f] hover:text-[#111111] cursor-pointer text-center sm:text-left"
          >
            Audio-only (no camera) →
          </button>

          <div className="grid grid-cols-2 sm:flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleShufflePrompt}
              className="pill-taffy !px-4 sm:!px-5 !py-2.5 !text-[13px] font-semibold text-[#111111] hover:border-[#2563eb] hover:text-[#2563eb] cursor-pointer gap-2 justify-center"
            >
              <Shuffle className={`w-3.5 h-3.5 ${isShuffling ? 'animate-spin' : ''}`} />
              Shuffle
            </button>

            <button
              type="button"
              onClick={() => setPhase('calibrating')}
              className="btn-brilliant-primary !px-5 sm:!px-6 !py-2.5 !text-[13.5px] sm:!text-[14px] justify-center whitespace-nowrap"
            >
              <Play className="w-4 h-4 shrink-0" />
              Start Practice
            </button>
          </div>
        </div>
      </div>

      {/* Quiet Quick Warm-Up Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <span className="text-[12px] font-medium text-[#6f6f6f] inline-flex items-center gap-1.5">
          <Zap className="w-3.5 h-3.5 text-[#f28c38]" /> Quick 30–45s drills:
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          {MICRO_DRILLS.map((drill) => (
            <button
              key={drill.id}
              type="button"
              title={drill.hint}
              onClick={() => handleLaunchMicroDrill(drill)}
              className="px-3 py-1.5 rounded-full bg-white border border-[#1111110f] hover:border-[#2563eb]/40 hover:bg-[#eff6ff]/60 text-[12px] font-medium text-[#111111] cursor-pointer transition-colors"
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
          className="fixed inset-0 z-50 bg-[#111111]/55 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-[28px] max-w-[640px] w-full max-h-[80vh] flex flex-col p-5 sm:p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 id="browse-prompts-title" className="text-[18px] font-semibold text-[#111111]">
                {trackObj.label} Prompts
              </h3>
              <button
                type="button"
                aria-label="Close prompts modal"
                onClick={() => setShowBrowseModal(false)}
                className="w-8 h-8 rounded-full bg-[#f5f5f3] flex items-center justify-center cursor-pointer"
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
                  className="w-full text-left rounded-2xl bg-[#fafaf8] hover:bg-[#eff6ff] border border-[#1111110d] p-4 cursor-pointer space-y-1"
                >
                  <span className="text-[11px] font-semibold uppercase text-[#2563eb]">
                    {item.category} {item.framework ? `· ${item.framework}` : ''}
                  </span>
                  <p className="text-[14px] font-medium text-[#111111]">{item.topic}</p>
                  <p className="text-[12px] text-[#6f6f6f]">{item.hint}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
