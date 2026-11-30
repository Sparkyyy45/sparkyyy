'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  Download,
  Eye,
  Gauge,
  Plus,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import type { DrillRecord, VocabItem } from '@/lib/appwrite/server';
import type { TrackOption } from '@/lib/sparkyyy-data';

type Timeframe = 'daily' | 'weekly' | 'monthly';
type DonutMode = 'tracks' | 'pillars';

interface ProgressOverviewProps {
  firstName: string;
  dayStreak: number;
  avgScore: number | null;
  recentDrills: DrillRecord[];
  vocabBank: VocabItem[];
  activeTrack: TrackOption;
  searchQuery: string;
  onStartNewDrill: () => void;
  onPracticePrompt: (prompt: string) => void;
}

const SAMPLE_SERIES = [
  { label: 'Rep 1', clarity: 62, confidence: 58, wpm: 158, track: 'Sample' },
  { label: 'Rep 2', clarity: 68, confidence: 64, wpm: 149, track: 'Sample' },
  { label: 'Rep 3', clarity: 71, confidence: 69, wpm: 142, track: 'Sample' },
  { label: 'Rep 4', clarity: 77, confidence: 74, wpm: 138, track: 'Sample' },
  { label: 'Rep 5', clarity: 82, confidence: 80, wpm: 134, track: 'Sample' },
  { label: 'Rep 6', clarity: 86, confidence: 84, wpm: 132, track: 'Sample' },
];

function buildSmoothPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const cx = ((p0.x + p1.x) / 2).toFixed(1);
    d += ` C ${cx} ${p0.y.toFixed(1)}, ${cx} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  return d;
}

function csvEscape(value: string | number | null | undefined): string {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export default function ProgressOverview({
  firstName,
  dayStreak,
  avgScore,
  recentDrills,
  vocabBank,
  activeTrack,
  searchQuery,
  onStartNewDrill,
  onPracticePrompt,
}: ProgressOverviewProps) {
  const [timeframe, setTimeframe] = useState<Timeframe>('weekly');
  const [donutMode, setDonutMode] = useState<DonutMode>('tracks');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [customPrompt, setCustomPrompt] = useState('');

  // KPI calculations
  const stats = useMemo(() => {
    const scored = recentDrills.filter((d) => typeof d.confidenceScore === 'number');
    const latest = scored[0]?.confidenceScore ?? null;
    const prev = scored[1]?.confidenceScore ?? null;
    const scoreDelta = latest !== null && prev !== null ? latest - prev : null;

    const wpmList = recentDrills.map((d) => d.wpm).filter((w) => Number.isFinite(w) && w > 0);
    const avgWpm = wpmList.length
      ? Math.round(wpmList.reduce((a, b) => a + b, 0) / wpmList.length)
      : null;

    const eyeList = recentDrills
      .map((d) => d.eyeContactPct)
      .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
    const avgEye = eyeList.length
      ? Math.round(eyeList.reduce((a, b) => a + b, 0) / eyeList.length)
      : null;

    const masteredVocab = vocabBank.filter((v) => v.mastered).length;

    return {
      scoreDelta,
      avgWpm,
      avgEye,
      masteredVocab,
    };
  }, [recentDrills, vocabBank]);

  // Chart data series (uses real drills when >= 2, otherwise clean sample preview)
  const isSampleChart = recentDrills.length < 2;
  const chartSeries = useMemo(() => {
    if (isSampleChart) return SAMPLE_SERIES;

    const limit = timeframe === 'daily' ? 6 : timeframe === 'weekly' ? 10 : 16;
    const ordered = [...recentDrills].slice(0, limit).reverse();
    return ordered.map((d, i) => ({
      label: new Date(d.createdAt).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      }) || `Rep ${i + 1}`,
      clarity: d.clarityScore ?? d.structureScore ?? 72,
      confidence: d.confidenceScore ?? 70,
      wpm: d.wpm || 130,
      track: d.track,
    }));
  }, [isSampleChart, recentDrills, timeframe]);

  // SVG Spline Geometry
  const svgW = 640;
  const svgH = 210;
  const padX = 28;
  const padTop = 18;
  const padBot = 28;
  const plotW = svgW - padX * 2;
  const plotH = svgH - padTop - padBot;

  const clarityPts = chartSeries.map((pt, i) => ({
    x: padX + (chartSeries.length === 1 ? plotW / 2 : (i / (chartSeries.length - 1)) * plotW),
    y: padTop + plotH - (Math.max(0, Math.min(100, pt.clarity)) / 100) * plotH,
  }));
  const confPts = chartSeries.map((pt, i) => ({
    x: padX + (chartSeries.length === 1 ? plotW / 2 : (i / (chartSeries.length - 1)) * plotW),
    y: padTop + plotH - (Math.max(0, Math.min(100, pt.confidence)) / 100) * plotH,
  }));

  const clarityLine = buildSmoothPath(clarityPts);
  const confLine = buildSmoothPath(confPts);
  const clarityArea = `${clarityLine} L ${clarityPts[clarityPts.length - 1]?.x ?? padX} ${
    padTop + plotH
  } L ${clarityPts[0]?.x ?? padX} ${padTop + plotH} Z`;
  const confArea = `${confLine} L ${confPts[confPts.length - 1]?.x ?? padX} ${
    padTop + plotH
  } L ${confPts[0]?.x ?? padX} ${padTop + plotH} Z`;

  // Donut breakdown
  const donutSegments = useMemo(() => {
    const colors = ['#2563eb', '#10b981', '#f59e0b', '#8b5cf6'];
    if (donutMode === 'pillars') {
      const clarityAvg =
        recentDrills.length > 0
          ? Math.round(
              recentDrills.reduce((s, d) => s + (d.clarityScore ?? 76), 0) / recentDrills.length
            )
          : 78;
      const structureAvg =
        recentDrills.length > 0
          ? Math.round(
              recentDrills.reduce((s, d) => s + (d.structureScore ?? 74), 0) / recentDrills.length
            )
          : 75;
      const confAvg = avgScore ?? 80;
      const total = Math.max(1, clarityAvg + structureAvg + confAvg);
      return [
        { label: 'Clarity', pct: Math.round((clarityAvg / total) * 100), color: colors[0] },
        { label: 'Structure', pct: Math.round((structureAvg / total) * 100), color: colors[1] },
        { label: 'Confidence', pct: Math.max(1, 100 - Math.round((clarityAvg / total) * 100) - Math.round((structureAvg / total) * 100)), color: colors[2] },
      ];
    }

    if (recentDrills.length === 0) {
      return [
        { label: activeTrack.shortLabel, pct: 55, color: colors[0] },
        { label: 'Tech', pct: 25, color: colors[1] },
        { label: 'Pitch', pct: 20, color: colors[2] },
      ];
    }

    const counts = new Map<string, number>();
    for (const d of recentDrills) {
      const key = d.track || 'General';
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);
    const total = sorted.reduce((acc, [, c]) => acc + c, 0);
    return sorted.map(([label, count], idx) => ({
      label,
      pct: Math.round((count / total) * 100),
      color: colors[idx % colors.length],
    }));
  }, [activeTrack.shortLabel, avgScore, donutMode, recentDrills]);

  // Filtered prompts & recent drills via global search
  const normalizedQ = searchQuery.trim().toLowerCase();
  const filteredPrompts = useMemo(() => {
    const list = activeTrack.detailedPrompts || [];
    if (!normalizedQ) return list.slice(0, 3);
    return list
      .filter(
        (p) =>
          p.topic.toLowerCase().includes(normalizedQ) ||
          p.category.toLowerCase().includes(normalizedQ)
      )
      .slice(0, 4);
  }, [activeTrack.detailedPrompts, normalizedQ]);

  const filteredDrills = useMemo(() => {
    if (!normalizedQ) return recentDrills.slice(0, 5);
    return recentDrills
      .filter(
        (d) =>
          d.prompt.toLowerCase().includes(normalizedQ) ||
          d.track.toLowerCase().includes(normalizedQ)
      )
      .slice(0, 5);
  }, [normalizedQ, recentDrills]);

  function handleExportCsv() {
    if (recentDrills.length === 0) return;
    const header = [
      'Date',
      'Track',
      'Prompt',
      'DurationSec',
      'WPM',
      'Clarity',
      'Structure',
      'Confidence',
      'EyeContactPct',
    ];
    const rows = recentDrills.map((d) =>
      [
        d.createdAt,
        d.track,
        d.prompt,
        d.durationSec,
        d.wpm,
        d.clarityScore,
        d.structureScore,
        d.confidenceScore,
        d.eyeContactPct,
      ]
        .map(csvEscape)
        .join(',')
    );
    const blob = new Blob([[header.join(','), ...rows].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sparkyyy-drills-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleCustomSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = customPrompt.trim();
    if (!trimmed) return;
    onPracticePrompt(trimmed);
    setCustomPrompt('');
  }

  const activePoint = hoveredIdx !== null ? chartSeries[hoveredIdx] : chartSeries[chartSeries.length - 1];

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[24px] sm:text-[30px] font-semibold tracking-[-0.03em] text-[#111111]">
            Speaking Progress
          </h1>
          <p className="text-[14px] text-[#6f6f6f] mt-0.5">
            Welcome back, {firstName}.{' '}
            {recentDrills.length > 0
              ? `You've logged ${recentDrills.length} rehearsal${recentDrills.length === 1 ? '' : 's'}${
                  dayStreak > 0 ? ` with a ${dayStreak}-day streak.` : '.'
                }`
              : 'Complete your first drill or pick a prompt below to start tracking.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={recentDrills.length === 0}
            className="pill-taffy px-4 py-2 text-[13px] font-medium text-[#111111] bg-white hover:bg-[#f7f7f7] disabled:opacity-45 cursor-pointer gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={onStartNewDrill}
            className="btn-taffy-dark !px-4 !py-2 text-[13px] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Drill</span>
          </button>
        </div>
      </div>

      {/* 4 Colored-Icon KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Card 1: Confidence */}
        <div className="rounded-2xl border border-[#1111110e] bg-white p-5 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 rounded-xl bg-violet-500/10 text-violet-600 flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-[#f4f4f5] text-[11.5px] font-semibold text-[#111111]">
              {stats.scoreDelta !== null
                ? `${stats.scoreDelta >= 0 ? '↗ +' : '↘ '}${stats.scoreDelta} pts`
                : 'Baseline'}
            </span>
          </div>
          <p className="text-[12.5px] text-[#6f6f6f] font-medium">Confidence Score</p>
          <p className="text-[26px] font-semibold tracking-[-0.03em] text-[#111111] mt-0.5 tabular-nums">
            {avgScore !== null ? `${avgScore} / 100` : '—'}
          </p>
        </div>

        {/* Card 2: Speaking Pace */}
        <div className="rounded-2xl border border-[#1111110e] bg-white p-5 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 rounded-xl bg-orange-500/10 text-orange-600 flex items-center justify-center">
              <Gauge className="w-5 h-5" />
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-orange-50 text-[11.5px] font-semibold text-orange-700">
              {stats.avgWpm === null
                ? 'Target 115–155'
                : stats.avgWpm < 115
                ? 'Slow'
                : stats.avgWpm > 155
                ? 'Fast'
                : 'Ideal band'}
            </span>
          </div>
          <p className="text-[12.5px] text-[#6f6f6f] font-medium">Speaking Pace</p>
          <p className="text-[26px] font-semibold tracking-[-0.03em] text-[#111111] mt-0.5 tabular-nums">
            {stats.avgWpm !== null ? `${stats.avgWpm} WPM` : '—'}
          </p>
        </div>

        {/* Card 3: Eye Contact */}
        <div className="rounded-2xl border border-[#1111110e] bg-white p-5 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 rounded-xl bg-sky-500/10 text-sky-600 flex items-center justify-center">
              <Eye className="w-5 h-5" />
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-sky-50 text-[11.5px] font-semibold text-sky-700">
              On-device
            </span>
          </div>
          <p className="text-[12.5px] text-[#6f6f6f] font-medium">Eye Contact</p>
          <p className="text-[26px] font-semibold tracking-[-0.03em] text-[#111111] mt-0.5 tabular-nums">
            {stats.avgEye !== null ? `${stats.avgEye}%` : '—'}
          </p>
        </div>

        {/* Card 4: Drills & Vocab */}
        <div className="rounded-2xl border border-[#1111110e] bg-white p-5 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
              <Award className="w-5 h-5" />
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-[11.5px] font-semibold text-emerald-700">
              {stats.masteredVocab} mastered
            </span>
          </div>
          <p className="text-[12.5px] text-[#6f6f6f] font-medium">Drills &amp; Vocab</p>
          <p className="text-[26px] font-semibold tracking-[-0.03em] text-[#111111] mt-0.5 tabular-nums">
            {recentDrills.length} {recentDrills.length === 1 ? 'Drill' : 'Drills'}
          </p>
        </div>
      </div>

      {/* 2-Column Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Dual-Curve Speaking Performance Chart */}
        <div className="lg:col-span-8 rounded-2xl border border-[#1111110e] bg-white p-5 sm:p-6 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-[16px] font-semibold text-[#111111]">
                  Speaking Performance
                </h2>
                {isSampleChart && (
                  <span className="px-2 py-0.5 rounded-full bg-[#eff6ff] text-[#2563eb] text-[11px] font-medium">
                    Sample curve · Run 2 drills to plot live
                  </span>
                )}
              </div>
              <p className="text-[12.5px] text-[#6f6f6f] mt-0.5">
                {activePoint
                  ? `${activePoint.label} · Clarity ${activePoint.clarity} · Confidence ${activePoint.confidence} · ${activePoint.wpm} WPM`
                  : 'Clarity vs Confidence trajectory'}
              </p>
            </div>

            <div className="flex items-center gap-1 rounded-lg bg-[#f4f4f5] p-1 text-[12px]">
              {(['daily', 'weekly', 'monthly'] as const).map((tf) => (
                <button
                  key={tf}
                  type="button"
                  onClick={() => setTimeframe(tf)}
                  className={`px-2.5 py-1 rounded-md font-medium capitalize transition-colors cursor-pointer ${
                    timeframe === tf
                      ? 'bg-white text-[#111111] shadow-xs'
                      : 'text-[#6f6f6f] hover:text-[#111111]'
                  }`}
                >
                  {tf}
                </button>
              ))}
            </div>
          </div>

          {/* SVG Dual Spline Chart */}
          <div className="relative w-full overflow-hidden">
            <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-[210px]" role="img" aria-label="Speaking performance chart">
              <defs>
                <linearGradient id="clarityGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
                </linearGradient>
                <linearGradient id="confGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2563eb" stopOpacity="0.18" />
                  <stop offset="100%" stopColor="#2563eb" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Horizontal Gridlines */}
              {[25, 50, 75, 100].map((tick) => {
                const y = padTop + plotH - (tick / 100) * plotH;
                return (
                  <g key={tick}>
                    <line
                      x1={padX}
                      y1={y}
                      x2={svgW - padX}
                      y2={y}
                      stroke="#1111110d"
                      strokeDasharray="4 4"
                    />
                    <text x={4} y={y + 4} fontSize="10" fill="#9a9a9a">
                      {tick}
                    </text>
                  </g>
                );
              })}

              {/* Areas & Curves */}
              <path d={clarityArea} fill="url(#clarityGrad)" />
              <path d={confArea} fill="url(#confGrad)" />
              <path d={clarityLine} fill="none" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" />
              <path d={confLine} fill="none" stroke="#2563eb" strokeWidth="2.5" strokeLinecap="round" />

              {/* Interactive Points & X Labels */}
              {chartSeries.map((pt, i) => {
                const cp = clarityPts[i];
                const fp = confPts[i];
                const isHover = hoveredIdx === i;
                return (
                  <g
                    key={`${pt.label}-${i}`}
                    onMouseEnter={() => setHoveredIdx(i)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={cp.x - 16}
                      y={padTop}
                      width={32}
                      height={plotH}
                      fill="transparent"
                    />
                    {isHover && (
                      <line
                        x1={cp.x}
                        y1={padTop}
                        x2={cp.x}
                        y2={padTop + plotH}
                        stroke="#11111120"
                        strokeDasharray="3 3"
                      />
                    )}
                    <circle
                      cx={cp.x}
                      cy={cp.y}
                      r={isHover ? 5 : 3}
                      fill="#10b981"
                      stroke="#ffffff"
                      strokeWidth="1.5"
                    />
                    <circle
                      cx={fp.x}
                      cy={fp.y}
                      r={isHover ? 5 : 3}
                      fill="#2563eb"
                      stroke="#ffffff"
                      strokeWidth="1.5"
                    />
                    <text
                      x={cp.x}
                      y={svgH - 6}
                      textAnchor="middle"
                      fontSize="10"
                      fill="#6f6f6f"
                    >
                      {pt.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="flex items-center gap-5 pt-2 text-[12px] text-[#6f6f6f]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#10b981]" />
              Clarity &amp; Structure
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#2563eb]" />
              Confidence Score
            </span>
          </div>
        </div>

        {/* Right: Track / Pillar Donut Chart */}
        <div className="lg:col-span-4 rounded-2xl border border-[#1111110e] bg-white p-5 sm:p-6 shadow-[0_2px_10px_rgba(0,0,0,0.02)] flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-[16px] font-semibold text-[#111111]">Focus Mix</h2>
            <select
              aria-label="Donut breakdown mode"
              value={donutMode}
              onChange={(e) => setDonutMode(e.target.value as DonutMode)}
              className="text-[12px] font-medium text-[#4b5563] bg-[#f4f4f5] rounded-lg px-2.5 py-1 cursor-pointer focus-visible:outline-none"
            >
              <option value="tracks">By Track</option>
              <option value="pillars">By Pillar</option>
            </select>
          </div>

          {/* Multi-segment SVG Donut */}
          <div className="flex items-center justify-center py-2">
            <div className="relative w-[156px] h-[156px]">
              <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
                <circle
                  cx="60"
                  cy="60"
                  r="46"
                  fill="none"
                  stroke="#f4f4f5"
                  strokeWidth="16"
                />
                {donutSegments.map((seg, idx) => {
                  const circumference = 2 * Math.PI * 46;
                  const prevPct = donutSegments
                    .slice(0, idx)
                    .reduce((sum, item) => sum + item.pct, 0);
                  const offset = (prevPct / 100) * circumference;
                  const dash = (seg.pct / 100) * circumference;
                  return (
                    <circle
                      key={seg.label}
                      cx="60"
                      cy="60"
                      r="46"
                      fill="none"
                      stroke={seg.color}
                      strokeWidth="16"
                      strokeDasharray={`${dash} ${circumference}`}
                      strokeDashoffset={-offset}
                      strokeLinecap="butt"
                    />
                  );
                })}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-[22px] font-semibold tracking-tight text-[#111111]">
                  {avgScore !== null ? `${avgScore}%` : `${recentDrills.length}`}
                </span>
                <span className="text-[11px] text-[#6f6f6f]">
                  {avgScore !== null ? 'Avg score' : 'Drills'}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-4 border-t border-[#1111110a] text-center">
            {donutSegments.map((seg) => (
              <div key={seg.label} className="min-w-0">
                <p className="text-[16px] font-semibold text-[#111111] tabular-nums">{seg.pct}%</p>
                <p className="text-[11.5px] text-[#6f6f6f] truncate flex items-center justify-center gap-1">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: seg.color }}
                  />
                  <span className="truncate">{seg.label}</span>
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Row: Direct Prompt Launcher + Recent Rehearsals */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Direct Prompt Launcher */}
        <div className="lg:col-span-6 rounded-2xl border border-[#1111110e] bg-white p-5 sm:p-6 shadow-[0_2px_10px_rgba(0,0,0,0.02)] space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[16px] font-semibold text-[#111111]">
                Quick-Launch a Prompt
              </h2>
              <p className="text-[12.5px] text-[#6f6f6f]">
                Add your own question or jump straight into {activeTrack.shortLabel}.
              </p>
            </div>
          </div>

          <form onSubmit={handleCustomSubmit} className="flex items-center gap-2">
            <input
              type="text"
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              placeholder="Type any topic or interview question..."
              className="flex-1 rounded-xl bg-[#fafaf8] border border-[#11111114] px-3.5 py-2.5 text-[13.5px] text-[#111111] placeholder:text-[#9a9a9a] focus-visible:outline-none focus-visible:border-[#2563eb]"
            />
            <button
              type="submit"
              disabled={!customPrompt.trim()}
              className="btn-taffy-dark !px-4 !py-2.5 text-[13px] disabled:opacity-45 cursor-pointer shrink-0"
            >
              <span>Practice this</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </form>

          <div className="space-y-2.5">
            {filteredPrompts.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-[#1111110e] bg-[#fafaf8] p-3.5 flex items-center justify-between gap-3 hover:border-[#2563eb]/40 transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[#2563eb]">
                      {item.category}
                    </span>
                    {item.framework && (
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-white border border-[#11111110] text-[#4b5563]">
                        {item.framework}
                      </span>
                    )}
                  </div>
                  <p className="text-[13.5px] font-medium text-[#111111] line-clamp-2">
                    {item.topic}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onPracticePrompt(item.topic)}
                  className="shrink-0 px-3 py-1.5 rounded-lg bg-white border border-[#11111114] text-[12px] font-semibold text-[#111111] hover:bg-[#111111] hover:text-white transition-colors cursor-pointer"
                >
                  Practice →
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Rehearsals */}
        <div className="lg:col-span-6 rounded-2xl border border-[#1111110e] bg-white p-5 sm:p-6 shadow-[0_2px_10px_rgba(0,0,0,0.02)] space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-[16px] font-semibold text-[#111111]">Recent Rehearsals</h2>
              <p className="text-[12.5px] text-[#6f6f6f]">
                Retry any past prompt to compare your improvement.
              </p>
            </div>
            <span className="text-[12px] text-[#6f6f6f]">{recentDrills.length} total</span>
          </div>

          {filteredDrills.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#1111111a] bg-[#fafaf8] p-8 text-center space-y-3">
              <p className="text-[14px] font-medium text-[#111111]">No drills recorded yet</p>
              <p className="text-[12.5px] text-[#6f6f6f] max-w-[300px] mx-auto">
                Record your first 60-second answer in Practice Studio to see scores, WPM, and eye
                contact trends here.
              </p>
              <button
                type="button"
                onClick={onStartNewDrill}
                className="pill-taffy px-4 py-2 text-[12.5px] font-semibold text-[#111111] cursor-pointer"
              >
                Open Practice Studio →
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredDrills.map((drill) => (
                <div
                  key={drill.id}
                  className="rounded-xl border border-[#1111110e] bg-[#fafaf8] p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="text-[11px] font-semibold text-[#2563eb]">
                        {drill.track}
                      </span>
                      <span className="text-[11px] text-[#6f6f6f]">{drill.wpm} WPM</span>
                      {typeof drill.confidenceScore === 'number' && (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                          {drill.confidenceScore}/100
                        </span>
                      )}
                    </div>
                    <p className="text-[13.5px] font-medium text-[#111111] truncate">
                      {drill.prompt}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onPracticePrompt(drill.prompt)}
                    className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-[#11111114] text-[12px] font-semibold text-[#111111] hover:bg-[#111111] hover:text-white transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Retry</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
