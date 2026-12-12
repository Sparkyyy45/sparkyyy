'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Eye,
  Flame,
  Gauge,
  KeyRound,
  MessageSquareText,
  Mic,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Target,
  Trophy,
  UserCheck,
  Volume2,
} from 'lucide-react';
import type { DrillRecord, VocabItem } from '@/lib/appwrite/server';
import { getFillersForLanguage } from '@/lib/languages';
import { useOrpheusPlayer } from '@/hooks/useOrpheusPlayer';
import ShadowSprintModal from './ShadowSprintModal';
import SparkyyyMascot from '../SparkyyyMascot';

export interface SpeechDiagnosticsMetrics {
  wordCount: number;
  uniqueWordCount: number;
  lexicalDiversityPct: number;
  sentenceCount: number;
  avgSentenceLength: number;
  wpm: number;
  paceLabel: string;
  hedgeWords: string[];
}

export interface PracticeAnalysisResult {
  drillRecord: DrillRecord;
  transcript: string;
  fillerCount: number;
  fillerWords?: string[];
  persuasionScore?: number | null;
  relevanceScore?: number | null;
  adaptabilityScore?: number | null;
  followUpExchange?: {
    quotedClaim: string;
    question: string;
    coachTip: string;
    defenseTranscript: string;
  } | null;
  offTopic?: boolean;
  verdictHeadline?: string | null;
  scoreReasons?: {
    structure?: string;
    articulation?: string;
    persuasion?: string;
    relevance?: string;
    adaptability?: string;
  } | null;
  metrics?: SpeechDiagnosticsMetrics;
  strengths?: string[];
  improvements?: string[];
  nextDrill?: string | null;
  eyeContactPct: number | null;
  posturePct: number | null;
  volumeDb: number | null;
  audioUrl: string | null;
  lang: string;
  aiAnalyzed: boolean;
  incomplete: boolean;
  keyMissingError?: string;
  analysisError?: string;
  confidentRewrite?: {
    hook?: string;
    point?: string;
    example?: string;
    close?: string;
  } | null;
  vocabUpgrades: VocabItem[];
  mediaPick?: { type: string; title: string; why: string } | null;
}

interface PracticeReportViewProps {
  report: PracticeAnalysisResult;
  trackId: string;
  savedVocabIds: Set<string>;
  onSaveVocabUpgrade: (item: VocabItem) => void;
  onPracticeAgain: () => void;
  onRetrySamePrompt?: () => void;
  onLaunchNextDrill?: (nextPrompt: string) => void;
  onRetryAnalysis?: () => void;
  canAnalyzeNow?: boolean;
  onOpenGroqModal: () => void;
}

type ReportTab = 'scorecard' | 'transcript' | 'rewrite' | 'delivery';
type TranscriptFilter = 'all' | 'fillers' | 'hedges';

function getScoreTone(score: number | null): { bar: string; badge: string; label: string } {
  if (score === null) {
    return { bar: 'bg-[#eceae4]', badge: 'bg-[#f5f4f0] text-[#4d5763]', label: 'Pending' };
  }
  if (score >= 82) {
    return { bar: 'bg-[#10b981]', badge: 'bg-[#edf7f1] text-[#047857]', label: 'Executive' };
  }
  if (score >= 65) {
    return { bar: 'bg-[#1082fe]', badge: 'bg-[#eff6ff] text-[#1082fe]', label: 'Strong' };
  }
  if (score >= 45) {
    return { bar: 'bg-[#f59e0b]', badge: 'bg-[#fef3c7] text-[#92400e]', label: 'Developing' };
  }
  return { bar: 'bg-[#ef4444]', badge: 'bg-[#fee2e2] text-[#991b1b]', label: 'Needs Focus' };
}

function getVolumeLabel(db: number | null): string {
  if (db === null) return 'No mic telemetry';
  if (db >= -18) return 'Strong projection';
  if (db >= -28) return 'Balanced level';
  return 'Soft — project louder';
}

export default function PracticeReportView({
  report,
  trackId,
  savedVocabIds,
  onSaveVocabUpgrade,
  onPracticeAgain,
  onRetrySamePrompt,
  onLaunchNextDrill,
  onRetryAnalysis,
  canAnalyzeNow,
  onOpenGroqModal,
}: PracticeReportViewProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeTab, setActiveTab] = useState<ReportTab>('scorecard');
  const [transcriptFilter, setTranscriptFilter] = useState<TranscriptFilter>('all');
  const [rewriteRate, setRewriteRate] = useState<1 | 0.85>(1);
  const [showShadowModal, setShowShadowModal] = useState(false);

  const {
    isLoading: ttsLoading,
    isPlaying: ttsPlaying,
    activeIndex: activeRewriteSegment,
    playSegments,
    stop: stopTts,
  } = useOrpheusPlayer();

  useEffect(() => {
    return () => {
      if (report.audioUrl) URL.revokeObjectURL(report.audioUrl);
    };
  }, [report.audioUrl]);

  const annotatedWords = useMemo(() => {
    const raw = report.transcript.trim();
    if (!raw) return [];
    const fillers = new Set([
      ...getFillersForLanguage(report.lang).map((w) => w.toLowerCase()),
      ...(report.fillerWords || []).map((w) => w.toLowerCase()),
    ]);
    const hedges = new Set(['maybe', 'probably', 'guess', 'kind', 'sort', 'perhaps', 'just', 'actually']);

    return raw.split(/\s+/).map((word, idx) => {
      const clean = word.toLowerCase().replace(/[^a-z']/g, '');
      return {
        id: `${word}-${idx}`,
        word,
        isFiller: fillers.has(clean),
        isHedge: hedges.has(clean),
      };
    });
  }, [report.transcript, report.lang, report.fillerWords]);

  function toggleAudio() {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
    }
  }

  const { drillRecord } = report;
  const overallTone = getScoreTone(drillRecord.confidenceScore);
  const wordCount = report.metrics?.wordCount ?? annotatedWords.length;
  const hedgeCount = report.metrics?.hedgeWords?.length ?? annotatedWords.filter((w) => w.isHedge).length;
  const fillerRatePer100 =
    wordCount > 0 ? Math.round((report.fillerCount / wordCount) * 1000) / 10 : 0;

  const paceScore =
    drillRecord.wpm > 0
      ? Math.max(20, Math.min(100, 100 - Math.abs(drillRecord.wpm - 135)))
      : null;

  const paceReason =
    drillRecord.wpm === 0
      ? 'No measurable speech pace captured.'
      : drillRecord.wpm < 105
      ? `Measured ${drillRecord.wpm} WPM — pick up cadence slightly toward 120–150 WPM.`
      : drillRecord.wpm <= 155
      ? `Measured ${drillRecord.wpm} WPM — right in the crisp 115–155 WPM conversational sweet spot.`
      : `Measured ${drillRecord.wpm} WPM — slightly brisk; insert 1-second pauses between key points.`;

  const scorecardRows = [
    {
      label: 'Topic Relevance',
      value: report.relevanceScore ?? null,
      display:
        report.relevanceScore !== null && report.relevanceScore !== undefined
          ? `${report.relevanceScore}%`
          : '—',
      reason:
        report.scoreReasons?.relevance ||
        (report.offTopic
          ? 'Your answer drifted away from the prompt — address the exact question directly.'
          : 'Measures how directly your answer addressed the prompt.'),
      icon: Target,
      iconColor: 'text-[#7c3aed]',
    },
    {
      label: 'Structure',
      value: drillRecord.structureScore,
      display: drillRecord.structureScore !== null ? `${drillRecord.structureScore}%` : '—',
      reason:
        report.scoreReasons?.structure ||
        'Evaluates opening hook, supporting logic, and closing takeaway.',
      icon: Sparkles,
      iconColor: 'text-[#ea580c]',
    },
    {
      label: 'Articulation & Clarity',
      value: drillRecord.clarityScore,
      display: drillRecord.clarityScore !== null ? `${drillRecord.clarityScore}%` : '—',
      reason:
        report.scoreReasons?.articulation ||
        'Evaluates phrasing precision, sentence completion, and filler control.',
      icon: MessageSquareText,
      iconColor: 'text-[#1082fe]',
    },
    {
      label: 'Persuasion & Impact',
      value: report.persuasionScore ?? null,
      display:
        report.persuasionScore !== null && report.persuasionScore !== undefined
          ? `${report.persuasionScore}%`
          : '—',
      reason:
        report.scoreReasons?.persuasion ||
        'Evaluates specificity, conviction, and audience resonance.',
      icon: Flame,
      iconColor: 'text-[#d97706]',
    },
    {
      label: 'Speaking Pace',
      value: paceScore,
      display: drillRecord.wpm > 0 ? `${drillRecord.wpm} WPM` : '—',
      reason: paceReason,
      icon: Activity,
      iconColor: 'text-[#059669]',
    },
    ...(report.followUpExchange
      ? [
          {
            label: 'Adaptability Under Pressure',
            value: report.adaptabilityScore ?? null,
            display:
              report.adaptabilityScore !== null && report.adaptabilityScore !== undefined
                ? `${report.adaptabilityScore}%`
                : '—',
            reason:
              report.scoreReasons?.adaptability ||
              `Defended Sparkyyy’s follow-up on “${report.followUpExchange.quotedClaim}”.`,
            icon: RefreshCw,
            iconColor: 'text-[#1082fe]',
          },
        ]
      : []),
  ];

  const uniqueFillers = useMemo(() => {
    const counts = new Map<string, number>();
    for (const w of report.fillerWords || []) {
      const k = w.toLowerCase();
      counts.set(k, (counts.get(k) || 0) + 1);
    }
    return Array.from(counts.entries()).slice(0, 10);
  }, [report.fillerWords]);

  const reportTabs: { key: ReportTab; label: string }[] = [
    { key: 'scorecard', label: 'Scorecard' },
    { key: 'transcript', label: `Transcript (${wordCount}w)` },
    { key: 'rewrite', label: 'Rewrite & Vocab' },
    { key: 'delivery', label: 'Delivery & Sensors' },
  ];

  return (
    <div className="max-w-[960px] mx-auto space-y-5">
      {/* 1. Unified Dark Hero Scorecard */}
      <div className="bg-[#0a0a0c] text-white rounded-[22px] border border-[#1f1f24] p-6 sm:p-8 space-y-5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-center gap-5 min-w-0">
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-[22px] bg-white/10 border border-white/15 flex flex-col items-center justify-center shrink-0">
              {drillRecord.confidenceScore !== null ? (
                <>
                  <span
                    className={`text-[36px] sm:text-[42px] font-bold tracking-[-0.04em] leading-none ${
                      report.offTopic ? 'text-[#f87171]' : 'text-[#60a5fa]'
                    }`}
                  >
                    {drillRecord.confidenceScore}
                  </span>
                  <span className="text-[10.5px] font-medium uppercase tracking-wider text-white/60 mt-1">
                    / 100
                  </span>
                </>
              ) : (
                <Trophy className="w-8 h-8 text-[#60a5fa]" />
              )}
            </div>

            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                {report.offTopic ? (
                  <span className="px-3 py-0.5 rounded-full bg-[#fee2e2] text-[#991b1b] text-[12px] font-semibold">
                    Off-Topic
                  </span>
                ) : drillRecord.confidenceScore !== null ? (
                  <span className={`px-3 py-0.5 rounded-full text-[12px] font-semibold ${overallTone.badge}`}>
                    {overallTone.label}
                  </span>
                ) : (
                  <span className="px-3 py-0.5 rounded-full bg-white/15 text-[12px] font-semibold text-white/80">
                    {report.incomplete ? 'Incomplete' : 'Sensors Only'}
                  </span>
                )}
                <span className="text-[12.5px] text-white/60">
                  {drillRecord.track} · {drillRecord.durationSec}s · {wordCount} words
                </span>
              </div>

              <h2 className="font-serif-display text-[26px] sm:text-[32px] font-normal tracking-[-0.02em] text-white leading-[1.15]">
                {report.verdictHeadline || 'Your Session Feedback'}
              </h2>

              <p className="text-[13px] text-white/65 line-clamp-1">
                Prompt: “{drillRecord.prompt}”
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {onRetrySamePrompt && (
              <button
                type="button"
                onClick={onRetrySamePrompt}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-white/18 text-white px-4 py-2.5 text-[13px] font-semibold cursor-pointer transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Retry
              </button>
            )}
            <button
              type="button"
              onClick={onPracticeAgain}
              className="inline-flex items-center gap-1.5 rounded-full bg-white text-[#111111] hover:bg-[#f5f5f3] px-5 py-2.5 text-[13.5px] font-semibold cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Next prompt
            </button>
          </div>
        </div>

        {!report.keyMissingError && !report.analysisError && drillRecord.note && (
          <div className="rounded-2xl bg-white/8 border border-white/10 px-4 py-3.5 flex items-start gap-3.5 text-[13.5px] sm:text-[14px] text-white/90 leading-relaxed">
            <SparkyyyMascot
              size={38}
              mood={
                report.offTopic || (drillRecord.confidenceScore !== null && drillRecord.confidenceScore < 45)
                  ? 'alert'
                  : drillRecord.confidenceScore !== null && drillRecord.confidenceScore >= 75
                  ? 'celebrate'
                  : 'wave'
              }
            />
            <div className="min-w-0">
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#fbbf24] mb-0.5">
                Sparkyyy says
              </p>
              <p>{drillRecord.note}</p>
            </div>
          </div>
        )}
      </div>

      {/* Off-Topic Alert Banner */}
      {report.offTopic && !report.keyMissingError && !report.analysisError && (
        <div className="rounded-[22px] bg-[#fef2f2] border border-[#fecaca] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-[#dc2626] shrink-0 mt-0.5" />
            <div>
              <p className="text-[14px] font-semibold text-[#991b1b]">
                Off-Topic Alert — Address the prompt directly
              </p>
              <p className="text-[13px] text-[#b91c1c] mt-0.5">
                Even fluent delivery scores low when it misses the question. Check <strong>Rewrite &amp; Vocab</strong> for how to answer this prompt, then hit <strong>Retry</strong>.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Missing Key / Analysis Error / Incomplete Audio Alert */}
      {(report.keyMissingError || report.analysisError || report.incomplete) && (
        <div className="rounded-[18px] bg-[#fffbeb] border border-[#fde68a] p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-[#d97706] shrink-0 mt-0.5" />
            <div>
              <p className="text-[14px] font-semibold text-[#92400e]">
                {report.keyMissingError
                  ? 'Add a Groq API key for AI Whisper transcription & topic-relevance grading'
                  : report.analysisError
                  ? 'AI transcription or grading could not complete'
                  : 'Too little spoken audio captured for full AI scoring'}
              </p>
              <p className="text-[13px] text-[#b45309] mt-0.5">
                {report.analysisError || report.keyMissingError || drillRecord.note}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {report.keyMissingError && (
              <button
                type="button"
                onClick={onOpenGroqModal}
                className="pill-taffy px-4 py-2 text-[13px] font-semibold text-[#000000] gap-1.5 cursor-pointer shrink-0"
              >
                <KeyRound className="w-3.5 h-3.5 text-[#1082fe]" /> Add Groq Key
              </button>
            )}
            {onRetryAnalysis && (canAnalyzeNow || report.analysisError) && (
              <button
                type="button"
                onClick={onRetryAnalysis}
                className="btn-brilliant-primary !px-4 !py-2 !text-[13px] gap-1.5 cursor-pointer shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Analyze Recording
              </button>
            )}
          </div>
        </div>
      )}

      {/* 2. Architectural Hairline 4-Tab Bar */}
      <div className="border-b border-[#eceae4] flex items-center gap-1 overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {reportTabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setActiveTab(t.key)}
            className={`shrink-0 whitespace-nowrap px-4 py-2.5 text-[13px] font-medium border-b-2 transition-colors cursor-pointer ${
              activeTab === t.key
                ? 'border-[#000000] text-[#000000]'
                : 'border-transparent text-[#4d5763] hover:text-[#000000]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: SCORECARD (Per-metric rows with 1-line specific AI reasons) */}
      {activeTab === 'scorecard' && (
        <div key="tab-scorecard" className="pixl-fade-slide space-y-5">
          <div className="surface-dualite divide-y divide-[#eceae4]">
            {scorecardRows.map((row) => {
              const Icon = row.icon;
              const tone = getScoreTone(row.value);
              return (
                <div key={row.label} className="p-5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <Icon className={`w-4 h-4 ${row.iconColor}`} />
                      <span className="text-[14.5px] font-semibold text-[#000000]">{row.label}</span>
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium ${tone.badge}`}>
                        {row.value !== null ? tone.label : 'Pending'}
                      </span>
                    </div>
                    <span className="text-[17px] font-semibold tabular-nums text-[#000000]">{row.display}</span>
                  </div>

                  <div className="h-1.5 rounded-full bg-[#eceae4] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ease-out ${tone.bar}`}
                      style={{ width: `${row.value !== null ? Math.max(5, Math.min(100, row.value)) : 0}%` }}
                    />
                  </div>

                  <p className="text-[13px] text-[#4d5763] leading-relaxed">{row.reason}</p>
                </div>
              );
            })}
          </div>

          {report.followUpExchange && (
            <div className="surface-dualite !border-[#1082fe]/25 p-5 sm:p-6 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[12px] font-medium text-[#1082fe]">
                  Follow-up probe · Heard “{report.followUpExchange.quotedClaim}”
                </span>
              </div>
              <p className="text-[15px] font-medium text-[#000000]">
                Sparkyyy asked: “{report.followUpExchange.question}”
              </p>
              <p className="text-[13px] text-[#4d5763] bg-[#fcfcfb] rounded-xl p-3.5 border border-[#eceae4]">
                <strong className="font-semibold text-[#000000]">Your defense:</strong>{' '}
                {report.followUpExchange.defenseTranscript || 'No spoken rebuttal captured.'}
              </p>
            </div>
          )}

          {((report.strengths && report.strengths.length > 0) ||
            (report.improvements && report.improvements.length > 0)) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {report.strengths && report.strengths.length > 0 && (
                <div className="surface-dualite p-5 sm:p-6 space-y-3">
                  <p className="text-[13.5px] font-semibold text-[#047857] flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" /> What landed well
                  </p>
                  <ul className="space-y-2 text-[13px] text-[#4d5763] leading-relaxed">
                    {report.strengths.map((s, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#10b981] mt-2 shrink-0" />
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {report.improvements && report.improvements.length > 0 && (
                <div className="surface-dualite p-5 sm:p-6 space-y-3">
                  <p className="text-[13.5px] font-semibold text-[#b45309] flex items-center gap-1.5">
                    <Target className="w-4 h-4" /> Priority fixes
                  </p>
                  <ul className="space-y-2 text-[13px] text-[#4d5763] leading-relaxed">
                    {report.improvements.map((imp, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#f59e0b] mt-2 shrink-0" />
                        <span>{imp}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: TRANSCRIPT & FILLERS */}
      {activeTab === 'transcript' && (
        <div key="tab-transcript" className="pixl-fade-slide surface-dualite p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { key: 'all', label: 'All highlights' },
                  { key: 'fillers', label: `Fillers (${report.fillerCount})` },
                  { key: 'hedges', label: `Hedges (${hedgeCount})` },
                ] as { key: TranscriptFilter; label: string }[]
              ).map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setTranscriptFilter(f.key)}
                  className={`px-3 py-1 rounded-full text-[12px] font-medium cursor-pointer transition-colors ${
                    transcriptFilter === f.key
                      ? 'bg-[#000000] text-white'
                      : 'bg-[#fcfcfb] border border-[#e6e4df] text-[#4d5763] hover:text-[#000000]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {report.audioUrl && (
              <div className="flex items-center gap-2">
                <audio ref={audioRef} src={report.audioUrl} onEnded={() => setIsPlaying(false)} />
                <button
                  type="button"
                  onClick={toggleAudio}
                  className="pill-taffy px-3.5 py-1.5 text-[12.5px] font-medium text-[#000000] gap-1.5 cursor-pointer"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5 text-[#1082fe]" /> : <Play className="w-3.5 h-3.5 text-[#1082fe]" />}
                  {isPlaying ? 'Pause' : 'Play recording'}
                </button>
              </div>
            )}
          </div>

          {uniqueFillers.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {uniqueFillers.map(([word, count]) => (
                <span
                  key={word}
                  className="px-2.5 py-0.5 rounded-full bg-[#fef2f2] border border-[#fecaca] text-[11.5px] font-medium text-[#991b1b]"
                >
                  “{word}” ×{count}
                </span>
              ))}
            </div>
          )}

          <div className="rounded-[16px] bg-[#fcfcfb] border border-[#eceae4] p-5 min-h-[120px]">
            {annotatedWords.length > 0 ? (
              <p className="text-[15px] leading-[1.9] text-[#000000]">
                {annotatedWords.map((item, idx) => {
                  const showFiller =
                    item.isFiller && (transcriptFilter === 'all' || transcriptFilter === 'fillers');
                  const showHedge =
                    item.isHedge && (transcriptFilter === 'all' || transcriptFilter === 'hedges');
                  return (
                    <React.Fragment key={item.id}>
                      {idx > 0 ? ' ' : ''}
                      <span
                        className={
                          showFiller
                            ? 'px-1.5 py-0.5 rounded bg-[#fee2e2] text-[#991b1b] font-semibold'
                            : showHedge
                            ? 'px-1.5 py-0.5 rounded bg-[#fef3c7] text-[#92400e] font-medium'
                            : 'text-[#000000]'
                        }
                      >
                        {item.word}
                      </span>
                    </React.Fragment>
                  );
                })}
              </p>
            ) : (
              <p className="text-[13.5px] text-[#4d5763] italic">
                No audible transcript was recorded in this session.
              </p>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: REWRITE & VOCAB */}
      {activeTab === 'rewrite' && (
        <div key="tab-rewrite" className="pixl-fade-slide grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className={`${report.vocabUpgrades.length > 0 || report.mediaPick ? 'lg:col-span-7' : 'lg:col-span-12'} space-y-5`}>
            {report.confidentRewrite ? (
              <div className="surface-dualite p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-serif-display text-[24px] leading-tight text-[#000000]">
                      Confident <span className="italic">rewrite</span>
                    </h3>
                    <p className="text-[12.5px] text-[#4d5763] mt-0.5">
                      Prompt-aligned model phrasing to shadow aloud
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setRewriteRate((r) => (r === 1 ? 0.85 : 1))}
                      className={`pill-taffy px-3 py-1.5 text-[12px] font-medium cursor-pointer ${
                        rewriteRate === 0.85 ? '!border-[#1082fe] text-[#1082fe] !bg-[#eff6ff]' : 'text-[#4d5763]'
                      }`}
                    >
                      {rewriteRate === 0.85 ? '0.85× Slow' : '1.0× Speed'}
                    </button>

                    <button
                      type="button"
                      disabled={ttsLoading}
                      onClick={() => {
                        if (ttsPlaying) {
                          stopTts();
                          return;
                        }
                        const segs = [
                          report.confidentRewrite?.hook || '',
                          report.confidentRewrite?.point || '',
                          report.confidentRewrite?.example || '',
                          report.confidentRewrite?.close || '',
                        ].filter(Boolean);
                        void playSegments(segs, { rate: rewriteRate, direction: 'warm' });
                      }}
                      className={`pill-taffy px-3.5 py-1.5 text-[12.5px] font-medium cursor-pointer gap-1.5 ${
                        ttsPlaying ? '!bg-[#000000] text-white !border-[#000000]' : 'text-[#000000] hover:border-[#1082fe]'
                      }`}
                    >
                      <Volume2 className={`w-3.5 h-3.5 ${ttsPlaying ? 'text-[#60a5fa]' : 'text-[#1082fe]'}`} />
                      {ttsLoading ? 'Generating voice...' : ttsPlaying ? 'Stop voice' : 'Hear Rewrite'}
                    </button>
                  </div>
                </div>

                <div className="space-y-3 text-[13.5px] text-[#4d5763]">
                  {(
                    [
                      { key: 'Hook', text: report.confidentRewrite.hook, color: 'text-[#1082fe]' },
                      { key: 'Core Point', text: report.confidentRewrite.point, color: 'text-[#059669]' },
                      { key: 'Concrete Example', text: report.confidentRewrite.example, color: 'text-[#ea580c]' },
                      { key: 'Closing Line', text: report.confidentRewrite.close, color: 'text-[#7c3aed]' },
                    ] as const
                  )
                    .filter((item) => Boolean(item.text))
                    .map((item, idx) => (
                      <div
                        key={item.key}
                        className={`rounded-[14px] p-3.5 border transition-colors ${
                          ttsPlaying && activeRewriteSegment === idx
                            ? 'bg-[#eff6ff] border-[#1082fe]'
                            : 'bg-[#fcfcfb] border-[#eceae4]'
                        }`}
                      >
                        <p className={`text-[12px] font-semibold mb-1 ${item.color}`}>
                          {item.key}
                        </p>
                        <p className="text-[#000000] leading-relaxed">{item.text}</p>
                      </div>
                    ))}
                </div>

                <div className="pt-3 border-t border-[#eceae4] flex flex-wrap items-center justify-between gap-3">
                  <p className="text-[12.5px] text-[#4d5763]">
                    Hear the cadence, then lock it in with a 25-second delivery sprint.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      stopTts();
                      setShowShadowModal(true);
                    }}
                    className="btn-brilliant-primary !pl-4 !pr-2 !py-1.5 !text-[12.5px] gap-2.5"
                  >
                    <span>Shadow Now (25s)</span>
                    <span className="w-5 h-5 rounded-full bg-white text-[#1082fe] inline-flex items-center justify-center shrink-0">
                      <ArrowRight className="w-3 h-3 stroke-[2.25]" />
                    </span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="surface-dualite p-6 text-[13.5px] text-[#4d5763]">
                Add a Groq API key and speak a full 20–60s answer to unlock a prompt-aligned rewrite.
              </div>
            )}

            {report.nextDrill && (
              <div className="rounded-[20px] bg-[#0a0a0c] border border-white/10 text-white p-5 sm:p-6 space-y-3">
                <p className="text-[12px] font-medium text-[#60a5fa]">
                  Recommended next drill
                </p>
                <p className="text-[13.5px] text-white/85 leading-relaxed">{report.nextDrill}</p>
                {onLaunchNextDrill && (
                  <button
                    type="button"
                    onClick={() => onLaunchNextDrill(report.nextDrill!)}
                    className="inline-flex items-center gap-2 rounded-full bg-white text-[#000000] pl-4 pr-2 py-1.5 text-[12.5px] font-medium hover:bg-white/90 transition-colors cursor-pointer"
                  >
                    <span>Practice this drill</span>
                    <span className="w-5 h-5 rounded-full bg-[#0a0a0c] text-white inline-flex items-center justify-center shrink-0">
                      <ArrowRight className="w-3 h-3 stroke-[2.25]" />
                    </span>
                  </button>
                )}
              </div>
            )}
          </div>

          {(report.vocabUpgrades.length > 0 || report.mediaPick) && (
            <div className="lg:col-span-5 space-y-5">
              {report.vocabUpgrades.length > 0 && (
                <div className="surface-dualite p-6 space-y-3.5">
                  <h3 className="text-[16px] font-semibold text-[#000000] flex items-center gap-1.5">
                    <BookOpen className="w-4 h-4 text-[#1082fe]" /> Vocabulary Upgrades
                  </h3>
                  <div className="space-y-2.5">
                    {report.vocabUpgrades.map((v) => {
                      const alreadySaved = savedVocabIds.has(v.id);
                      return (
                        <div
                          key={v.id}
                          className="rounded-[14px] bg-[#fcfcfb] border border-[#eceae4] p-3.5 flex items-start justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-[11.5px] text-[#7c8490] line-through">{v.weak}</p>
                            <p className="text-[14px] font-semibold text-[#000000]">→ {v.strong}</p>
                            <p className="text-[12px] text-[#4d5763] mt-0.5">{v.example}</p>
                          </div>
                          <button
                            type="button"
                            disabled={alreadySaved}
                            onClick={() => onSaveVocabUpgrade({ ...v, track: trackId })}
                            className={`px-3 py-1.5 rounded-full text-[11.5px] font-medium shrink-0 cursor-pointer inline-flex items-center gap-1 transition-colors ${
                              alreadySaved
                                ? 'bg-[#e1f0e7] text-[#047857]'
                                : 'bg-[#000000] text-white hover:bg-[#1f2937]'
                            }`}
                          >
                            {alreadySaved ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                            {alreadySaved ? 'Saved' : 'Save'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {report.mediaPick && (
                <div className="surface-dualite p-6 space-y-2">
                  <span className="text-[12px] font-medium text-[#1082fe]">
                    Recommended {report.mediaPick.type}
                  </span>
                  <p className="text-[15px] font-semibold text-[#000000]">{report.mediaPick.title}</p>
                  <p className="text-[13px] text-[#4d5763]">{report.mediaPick.why}</p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: DELIVERY & SENSORS */}
      {activeTab === 'delivery' && (
        <div key="tab-delivery" className="pixl-fade-slide grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="surface-dualite !rounded-[16px] p-5 space-y-2">
            <p className="text-[12px] text-[#4d5763] flex items-center gap-1.5">
              <Eye className="w-4 h-4 text-[#1082fe]" /> Eye Contact
            </p>
            <p className="text-[26px] font-semibold tabular-nums text-[#000000]">
              {report.eyeContactPct !== null ? `${report.eyeContactPct}%` : '—'}
            </p>
            <p className="text-[12px] text-[#4d5763]">
              {report.eyeContactPct !== null ? 'Iris/head alignment with lens' : 'Camera was off'}
            </p>
          </div>

          <div className="surface-dualite !rounded-[16px] p-5 space-y-2">
            <p className="text-[12px] text-[#4d5763] flex items-center gap-1.5">
              <UserCheck className="w-4 h-4 text-[#059669]" /> Posture Stability
            </p>
            <p className="text-[26px] font-semibold tabular-nums text-[#000000]">
              {report.posturePct !== null ? `${report.posturePct}%` : '—'}
            </p>
            <p className="text-[12px] text-[#4d5763]">
              {report.posturePct !== null ? 'Centered framing stability' : 'Camera was off'}
            </p>
          </div>

          <div className="surface-dualite !rounded-[16px] p-5 space-y-2">
            <p className="text-[12px] text-[#4d5763] flex items-center gap-1.5">
              <Volume2 className="w-4 h-4 text-[#1082fe]" /> Vocal Projection
            </p>
            <p className="text-[26px] font-semibold tabular-nums text-[#000000]">
              {report.volumeDb !== null ? `${report.volumeDb} dBFS` : '—'}
            </p>
            <p className="text-[12px] text-[#4d5763]">{getVolumeLabel(report.volumeDb)}</p>
          </div>

          <div className="surface-dualite !rounded-[16px] p-5 space-y-2">
            <p className="text-[12px] text-[#4d5763] flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-[#059669]" /> Lexical Diversity
            </p>
            <p className="text-[26px] font-semibold tabular-nums text-[#000000]">
              {report.metrics ? `${report.metrics.lexicalDiversityPct}%` : '—'}
            </p>
            <p className="text-[12px] text-[#4d5763]">
              {report.metrics ? `${report.metrics.uniqueWordCount} unique of ${wordCount} words` : 'No speech'}
            </p>
          </div>

          <div className="surface-dualite !rounded-[16px] p-5 space-y-2">
            <p className="text-[12px] text-[#4d5763] flex items-center gap-1.5">
              <Mic className="w-4 h-4 text-[#ef4444]" /> Filler Density
            </p>
            <p className="text-[26px] font-semibold tabular-nums text-[#000000]">
              {report.fillerCount}{' '}
              <span className="text-[14px] font-normal text-[#4d5763]">({fillerRatePer100}%)</span>
            </p>
            <p className="text-[12px] text-[#4d5763]">
              {report.fillerCount === 0 ? 'Zero fillers detected' : 'Fillers per 100 words'}
            </p>
          </div>

          <div className="surface-dualite !rounded-[16px] p-5 space-y-2">
            <p className="text-[12px] text-[#4d5763] flex items-center gap-1.5">
              <Gauge className="w-4 h-4 text-[#ea580c]" /> Sentence Control
            </p>
            <p className="text-[26px] font-semibold tabular-nums text-[#000000]">
              {report.metrics && report.metrics.avgSentenceLength > 0
                ? `${report.metrics.avgSentenceLength} w/sent`
                : '—'}
            </p>
            <p className="text-[12px] text-[#4d5763]">
              {report.metrics ? `${report.metrics.sentenceCount} sentences · ${hedgeCount} hedges` : '—'}
            </p>
          </div>
        </div>
      )}
      {showShadowModal && report.confidentRewrite && (
        <ShadowSprintModal
          rewrite={report.confidentRewrite}
          lang={report.lang}
          originalWpm={drillRecord.wpm}
          originalFillers={report.fillerCount}
          onClose={() => setShowShadowModal(false)}
        />
      )}
    </div>
  );
}
