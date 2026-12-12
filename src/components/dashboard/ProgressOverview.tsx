'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  ChevronDown,
  Download,
  Eye,
  Gauge,
  Mic,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
} from 'lucide-react';
import type { DrillRecord, VocabItem } from '@/lib/appwrite/server';
import type { TrackOption } from '@/lib/sparkyyy-data';
import { PixlEmptyState } from '../ui/PixlControls';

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
    const colors = ['#1082fe', '#10b981', '#f59e0b', '#0a0a0c'];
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
    <div className="space-y-6 pixl-fade-slide">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif-display text-[32px] sm:text-[36px] leading-[1.08] text-[#000000]">
            Speaking <span className="italic text-[#1082fe]">Progress</span>
          </h1>
          <p className="text-[14px] text-[#4d5763] mt-1">
            Welcome back, <span className="text-[#000000] font-medium">{firstName}</span>.{' '}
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
            className="pill-taffy px-4 py-2 text-[13px] font-medium text-[#000000] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer gap-1.5"
          >
            <Download className="w-3.5 h-3.5 text-[#4d5763]" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={onStartNewDrill}
            className="btn-brilliant-primary !px-4 !py-2 text-[13px] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Drill</span>
          </button>
        </div>
      </div>

      {/* 4 Architectural KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Card 1: Confidence */}
        <div className="surface-dualite !rounded-[18px] p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="w-9 h-9 rounded-[11px] bg-[#eff6ff] border border-[#bfdbfe] text-[#1082fe] flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-[#fcfcfb] border border-[#e6e4df] text-[11.5px] font-medium tabular-nums text-[#000000]">
              {stats.scoreDelta !== null
                ? `${stats.scoreDelta >= 0 ? '↗ +' : '↘ '}${stats.scoreDelta} pts`
                : 'Baseline'}
            </span>
          </div>
          <p className="text-[12.5px] text-[#4d5763] font-medium">Confidence Score</p>
          <p className="text-[26px] font-semibold tracking-[-0.03em] text-[#000000] mt-0.5 tabular-nums">
            {avgScore !== null ? `${avgScore} / 100` : '—'}
          </p>
        </div>

        {/* Card 2: Speaking Pace */}
        <div className="surface-dualite !rounded-[18px] p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="w-9 h-9 rounded-[11px] bg-[#fffbeb] border border-[#fde68a] text-[#d97706] flex items-center justify-center">
              <Gauge className="w-4 h-4" />
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-[#fffbeb] border border-[#fde68a] text-[11.5px] font-medium text-[#b45309]">
              {stats.avgWpm === null
                ? 'Target 115–155'
                : stats.avgWpm < 115
                ? 'Slow'
                : stats.avgWpm > 155
                ? 'Fast'
                : 'Ideal band'}
            </span>
          </div>
          <p className="text-[12.5px] text-[#4d5763] font-medium">Speaking Pace</p>
          <p className="text-[26px] font-semibold tracking-[-0.03em] text-[#000000] mt-0.5 tabular-nums">
            {stats.avgWpm !== null ? `${stats.avgWpm} WPM` : '—'}
          </p>
        </div>

        {/* Card 3: Eye Contact */}
        <div className="surface-dualite !rounded-[18px] p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="w-9 h-9 rounded-[11px] bg-[#eff6ff] border border-[#bfdbfe] text-[#1082fe] flex items-center justify-center">
              <Eye className="w-4 h-4" />
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-[#fcfcfb] border border-[#e6e4df] text-[11.5px] font-medium text-[#4d5763]">
              On-device
            </span>
          </div>
          <p className="text-[12.5px] text-[#4d5763] font-medium">Eye Contact</p>
          <p className="text-[26px] font-semibold tracking-[-0.03em] text-[#000000] mt-0.5 tabular-nums">
            {stats.avgEye !== null ? `${stats.avgEye}%` : '—'}
          </p>
        </div>

        {/* Card 4: Drills & Vocab */}
        <div className="surface-dualite !rounded-[18px] p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="w-9 h-9 rounded-[11px] bg-[#ecfdf5] border border-[#a7f3d0] text-[#059669] flex items-center justify-center">
              <Award className="w-4 h-4" />
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-[#ecfdf5] border border-[#a7f3d0] text-[11.5px] font-medium tabular-nums text-[#047857]">
              {stats.masteredVocab} mastered
            </span>
          </div>
          <p className="text-[12.5px] text-[#4d5763] font-medium">Drills &amp; Vocab</p>
          <p className="text-[26px] font-semibold tracking-[-0.03em] text-[#000000] mt-0.5 tabular-nums">
            {recentDrills.length} {recentDrills.length === 1 ? 'Drill' : 'Drills'}
          </p>
        </div>
      </div>

      {/* 2-Column Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Dual-Curve Speaking Performance Chart */}
        <div className="lg:col-span-8 surface-dualite p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-[16px] font-semibold text-[#000000]">
                  Speaking Performance
                </h2>
                {isSampleChart && (
                  <span className="px-2.5 py-0.5 rounded-full bg-[#eff6ff] border border-[#bfdbfe] text-[#1082fe] text-[11px] font-medium">
                    Sample curve · Run 2 drills to plot live
                  </span>
                )}
              </div>
              <p className="text-[12.5px] text-[#4d5763] mt-0.5 tabular-nums">
                {activePoint
                  ? `${activePoint.label} · Clarity ${activePoint.clarity} · Confidence ${activePoint.confidence} · ${activePoint.wpm} WPM`
                  : 'Clarity vs Confidence trajectory'}
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Chart timeframe"
              className="flex items-center gap-1 rounded-full bg-[#fcfcfb] border border-[#e6e4df] p-1 text-[12px]"
            >
              {(['daily', 'weekly', 'monthly'] as const).map((tf) => (
                <button
                  key={tf}
                  role="tab"
                  aria-selected={timeframe === tf}
                  type="button"
                  onClick={() => setTimeframe(tf)}
                  className={`px-3 py-1 rounded-full font-medium capitalize transition-colors cursor-pointer ${
                    timeframe === tf
                      ? 'bg-[#0a0a0c] text-white'
                      : 'text-[#4d5763] hover:text-[#000000]'
                  }`}
                >
                  {tf}
                </button>
              ))}
            </div>
          </div>

          {/* SVG Dual Spline Chart */}
          <div className="relative w-full overflow-hidden rounded-[14px] bg-[#fcfcfb] border border-[#eceae4] p-2">
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="w-full h-[175px] sm:h-[210px]"
              role="img"
              aria-label="Speaking performance chart"
            >
              <defs>
                <linearGradient id="clarityGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity="0.2" />
                  <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
                </linearGradient>
                <linearGradient id="confGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#1082fe" stopOpacity="0.18" />
                  <stop offset="100%" stopColor="#1082fe" stopOpacity="0.0" />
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
                      stroke="#eceae4"
                      strokeDasharray="4 4"
                    />
                    <text x={4} y={y + 4} fontSize="10" fill="#7c8490">
                      {tick}
                    </text>
                  </g>
                );
              })}

              {/* Areas & Curves */}
              <path d={clarityArea} fill="url(#clarityGrad)" />
              <path d={confArea} fill="url(#confGrad)" />
              <path d={clarityLine} fill="none" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" />
              <path d={confLine} fill="none" stroke="#1082fe" strokeWidth="2.5" strokeLinecap="round" />

              {/* Interactive Points & X Labels (hover + click/tap supported) */}
              {chartSeries.map((pt, i) => {
                const cp = clarityPts[i];
                const fp = confPts[i];
                const isHover = hoveredIdx === i;
                return (
                  <g
                    key={`${pt.label}-${i}`}
                    onMouseEnter={() => setHoveredIdx(i)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    onClick={() => setHoveredIdx(i)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={cp.x - 18}
                      y={padTop}
                      width={36}
                      height={plotH}
                      fill="transparent"
                    />
                    {isHover && (
                      <line
                        x1={cp.x}
                        y1={padTop}
                        x2={cp.x}
                        y2={padTop + plotH}
                        stroke="#d6d3cb"
                        strokeDasharray="3 3"
                      />
                    )}
                    <circle
                      cx={cp.x}
                      cy={cp.y}
                      r={isHover ? 5.5 : 3.5}
                      fill="#10b981"
                      stroke="#ffffff"
                      strokeWidth="1.5"
                    />
                    <circle
                      cx={fp.x}
                      cy={fp.y}
                      r={isHover ? 5.5 : 3.5}
                      fill="#1082fe"
                      stroke="#ffffff"
                      strokeWidth="1.5"
                    />
                    <text
                      x={cp.x}
                      y={svgH - 6}
                      textAnchor="middle"
                      fontSize="10"
                      fill="#4d5763"
                    >
                      {pt.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="flex items-center gap-5 pt-3 text-[12px] text-[#4d5763]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#10b981]" />
              Clarity &amp; Structure
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#1082fe]" />
              Confidence Score
            </span>
          </div>
        </div>

        {/* Right: Track / Pillar Donut Chart */}
        <div className="lg:col-span-4 surface-dualite p-5 sm:p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <h2 className="text-[16px] font-semibold text-[#000000]">Focus Mix</h2>
              {recentDrills.length === 0 && donutMode === 'tracks' && (
                <span className="px-2 py-0.5 rounded-full bg-[#fcfcfb] border border-[#e6e4df] text-[10.5px] font-medium text-[#7c8490]">
                  Sample
                </span>
              )}
            </div>
            <div className="relative">
              <select
                aria-label="Donut breakdown mode"
                value={donutMode}
                onChange={(e) => setDonutMode(e.target.value as DonutMode)}
                className="appearance-none text-[12px] font-medium text-[#000000] bg-[#fcfcfb] border border-[#e6e4df] rounded-full pl-3 pr-7 py-1 cursor-pointer focus-visible:outline-none focus-visible:border-[#1082fe] focus-visible:ring-2 focus-visible:ring-[#1082fe]/20 transition-all"
              >
                <option value="tracks">By Track</option>
                <option value="pillars">By Pillar</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-[#4d5763] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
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
                  stroke="#f3f2ee"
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
                      className="transition-all duration-300"
                    />
                  );
                })}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-[22px] font-semibold tracking-tight tabular-nums text-[#000000]">
                  {avgScore !== null ? `${avgScore}%` : `${recentDrills.length}`}
                </span>
                <span className="text-[11px] text-[#4d5763]">
                  {avgScore !== null ? 'Avg score' : 'Drills'}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-4 border-t border-[#eceae4] text-center">
            {donutSegments.map((seg) => (
              <div key={seg.label} className="min-w-0">
                <p className="text-[16px] font-semibold text-[#000000] tabular-nums">{seg.pct}%</p>
                <p className="text-[11.5px] text-[#4d5763] truncate flex items-center justify-center gap-1">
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
        <div className="lg:col-span-6 surface-dualite p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[16px] font-semibold text-[#000000]">
                Quick-Launch a Prompt
              </h2>
              <p className="text-[12.5px] text-[#4d5763]">
                Add your own question or jump straight into {activeTrack.shortLabel}.
              </p>
            </div>
          </div>

          <form onSubmit={handleCustomSubmit} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <input
              type="text"
              aria-label="Custom speaking prompt"
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              placeholder="Type any topic or interview question..."
              className="flex-1 min-w-0 rounded-[12px] bg-[#fcfcfb] border border-[#e8e6e1] px-3.5 py-2.5 text-[13.5px] text-[#000000] placeholder:text-[#7c8490] focus-visible:outline-none focus-visible:bg-white focus-visible:border-[#1082fe] focus-visible:ring-2 focus-visible:ring-[#1082fe]/20 transition-all"
            />
            <button
              type="submit"
              disabled={!customPrompt.trim()}
              className="btn-taffy-dark !px-4 !py-2.5 text-[13px] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer shrink-0"
            >
              <span>Practice this</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </form>

          {filteredPrompts.length === 0 ? (
            <div className="rounded-[14px] border border-dashed border-[#e8e6e1] bg-[#fcfcfb] p-5 text-center text-[13px] text-[#4d5763]">
              No preset prompts match “{searchQuery}”. Enter a topic above to rehearse it immediately.
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredPrompts.map((item) => (
                <div
                  key={item.id}
                  className="rounded-[14px] border border-[#e8e6e1] bg-[#fcfcfb] p-3.5 flex items-center justify-between gap-3 hover:border-[#1082fe]/45 hover:bg-white transition-all"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[11px] font-semibold text-[#1082fe]">
                        {item.category}
                      </span>
                      {item.framework && (
                        <span className="text-[10.5px] font-medium px-1.5 py-0.5 rounded bg-white border border-[#e6e4df] text-[#4d5763]">
                          {item.framework}
                        </span>
                      )}
                    </div>
                    <p className="text-[13.5px] font-medium text-[#000000] line-clamp-2">
                      {item.topic}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onPracticePrompt(item.topic)}
                    className="pill-taffy shrink-0 px-3 py-1.5 text-[12px] font-semibold text-[#000000] hover:border-[#1082fe] hover:text-[#1082fe] cursor-pointer"
                  >
                    Practice →
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Rehearsals */}
        <div className="lg:col-span-6 surface-dualite p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-[16px] font-semibold text-[#000000]">Recent Rehearsals</h2>
              <p className="text-[12.5px] text-[#4d5763]">
                Retry any past prompt to compare your improvement.
              </p>
            </div>
            <span className="text-[12px] text-[#4d5763] tabular-nums">{recentDrills.length} total</span>
          </div>

          {recentDrills.length === 0 ? (
            <PixlEmptyState
              compact
              icon={<Mic className="w-5 h-5" />}
              title="No drills recorded yet"
              description="Record your first 60-second answer in Practice Studio to see scores, WPM, and eye contact trends here."
              actionLabel="Open Practice Studio →"
              onAction={onStartNewDrill}
              actionVariant="pill"
            />
          ) : filteredDrills.length === 0 ? (
            <PixlEmptyState
              compact
              icon={<Search className="w-5 h-5" />}
              title={`No rehearsals matching “${searchQuery}”`}
              description="Try searching another track keyword or clear your search query in the top bar."
            />
          ) : (
            <div className="space-y-2.5">
              {filteredDrills.map((drill) => (
                <div
                  key={drill.id}
                  className="rounded-[14px] border border-[#e8e6e1] bg-[#fcfcfb] p-3.5 flex items-center justify-between gap-3 hover:border-[#d2cec5] transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="text-[11px] font-semibold text-[#1082fe]">
                        {drill.track}
                      </span>
                      <span className="text-[11px] text-[#4d5763] tabular-nums">{drill.wpm} WPM</span>
                      {typeof drill.confidenceScore === 'number' && (
                        <span className="text-[11px] font-semibold tabular-nums px-2 py-0.5 rounded-full bg-[#ecfdf5] text-[#047857]">
                          {drill.confidenceScore}/100
                        </span>
                      )}
                    </div>
                    <p className="text-[13.5px] font-medium text-[#000000] truncate">
                      {drill.prompt}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onPracticePrompt(drill.prompt)}
                    className="pill-taffy shrink-0 inline-flex items-center gap-1 px-3 py-1.5 text-[12px] font-semibold text-[#000000] hover:border-[#1082fe] hover:text-[#1082fe] cursor-pointer"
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
