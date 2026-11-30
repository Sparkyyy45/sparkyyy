'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  Eye,
  Mic,
  Sparkles,
  Check,
  X,
  ArrowUpRight,
  ShieldCheck,
  Clock,
  BookOpen,
} from 'lucide-react';
import Navbar from '@/components/Navbar';
import SparkyyyMascot from '@/components/SparkyyyMascot';
import { DoodleSpeakerScene, SpeakerVariant } from '@/components/DoodleScenes';
import {
  FaqAccordion,
  TrackBaselineSetup,
  SampleReportModalButton,
} from '@/components/LandingInteractive';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

/* ─────────────────────────────────────────────
   GSAP ANIMATED NUMBER
───────────────────────────────────────────── */
function AnimatedNumber({
  value,
  prefix = '',
  suffix = '',
  className = '',
  immediate = false,
}: {
  value: number;
  prefix?: string;
  suffix?: string;
  className?: string;
  immediate?: boolean;
}) {
  const spanRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = spanRef.current;
    if (!el) return;

    const proxy = { n: 0 };
    const animConfig: gsap.TweenVars = {
      n: value,
      duration: 1.25,
      ease: 'power3.out',
      onUpdate: () => {
        if (spanRef.current) {
          spanRef.current.textContent = `${prefix}${Math.round(proxy.n)}${suffix}`;
        }
      },
    };

    if (!immediate) {
      animConfig.scrollTrigger = {
        trigger: el,
        start: 'top 90%',
        once: true,
      };
    }

    const tween = gsap.to(proxy, animConfig);
    return () => {
      tween.kill();
    };
  }, [value, prefix, suffix, immediate]);

  return (
    <span ref={spanRef} className={className}>
      {prefix}
      {value}
      {suffix}
    </span>
  );
}

/* ─────────────────────────────────────────────
   MINIMAL SPARK DOODLE (Taffy signature accent)
───────────────────────────────────────────── */
function SparkDoodle({ className = '' }: { className?: string }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      className={`inline-block shrink-0 ${className}`}
      aria-hidden="true"
    >
      <path d="M5 12L2 5" stroke="#2563EB" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M12 9V2" stroke="#2563EB" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M18 12L22 6" stroke="#2563EB" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

/* ─────────────────────────────────────────────
   HERO 5 CLEAN EDITORIAL PHOTO CARDS
───────────────────────────────────────────── */
const heroPhotoCards: {
  variant: SpeakerVariant;
  badge: string;
  liveDot?: boolean;
  handle: string;
  meta: string;
  rotate: string;
  offset: string;
  hideMobile?: boolean;
  center?: boolean;
}[] = [
  {
    variant: 'mun',
    badge: '▶ 82% eye',
    handle: '@mun_delegate',
    meta: 'Steady gaze',
    rotate: '-8deg',
    offset: 'translateY(34px)',
    hideMobile: true,
  },
  {
    variant: 'hr',
    badge: '● Live',
    liveDot: true,
    handle: '@hr_behavioral',
    meta: '142 WPM',
    rotate: '-4deg',
    offset: 'translateY(14px)',
  },
  {
    variant: 'studio',
    badge: '● Live · 60s',
    liveDot: true,
    handle: '@live_studio',
    meta: 'PREP active',
    rotate: '0deg',
    offset: 'translateY(0px)',
    center: true,
  },
  {
    variant: 'vocab',
    badge: '▶ +5 vocab',
    handle: '@word_bank',
    meta: 'Clarity 96%',
    rotate: '4deg',
    offset: 'translateY(14px)',
  },
  {
    variant: 'pitch',
    badge: '▶ 76 / 100',
    handle: '@seed_pitch',
    meta: '+18 pts',
    rotate: '8deg',
    offset: 'translateY(34px)',
    hideMobile: true,
  },
];

/* ─────────────────────────────────────────────
   TICKER MARQUEE
───────────────────────────────────────────── */
function Ticker() {
  const items = [
    'MUN & Diplomacy',
    'HR & Behavioral',
    'Tech Interviews',
    'Group Discussions',
    'Founder Pitches',
    'Table Topics',
    'Whisper Large v3',
    'Llama 3.3 Feedback',
    'MUN & Diplomacy',
    'HR & Behavioral',
    'Tech Interviews',
    'Group Discussions',
    'Founder Pitches',
    'Table Topics',
    'Whisper Large v3',
    'Llama 3.3 Feedback',
  ];
  return (
    <div className="overflow-hidden py-4 select-none">
      <div className="animate-ticker flex gap-10 w-max">
        {items.map((item, i) => (
          <span
            key={i}
            className="text-[13.5px] font-medium text-[#6f6f6f] whitespace-nowrap flex items-center gap-4"
          >
            <span>{item}</span>
            <span className="w-1 h-1 rounded-full bg-[#11111125] inline-block" />
          </span>
        ))}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   STAIRCASE STEPS DATA
───────────────────────────────────────────── */
const staircaseSteps = [
  {
    num: '01',
    timing: '30 seconds',
    title: 'Pick your track',
    body: 'MUN, HR, Tech, GD, or Founder Pitch — calibrated cleanly for your target rubric.',
    metricNum: 6,
    metricSuffix: ' tracks ready',
    bg: '#e1f0e7',
    heightClass: 'min-h-[250px] lg:min-h-[255px]',
  },
  {
    num: '02',
    timing: '60 seconds',
    title: 'Speak on camera',
    body: 'Answer an unprompted topic with subtle live cues for eye contact, pace, and volume.',
    metricNum: 60,
    metricSuffix: 's live capture',
    bg: '#fce6d4',
    heightClass: 'min-h-[250px] lg:min-h-[310px]',
  },
  {
    num: '03',
    timing: 'In <2s',
    title: 'Read your report',
    body: 'Whisper + GPT OSS scores your 6 pillars, flags slurs, and surfaces crisp upgrades.',
    metricNum: 6,
    metricSuffix: ' pillars scored',
    bg: '#deecf5',
    heightClass: 'min-h-[250px] lg:min-h-[365px]',
  },
  {
    num: '04',
    timing: 'Every week',
    title: 'Save & level up',
    body: 'Save phrases to your Word Bank while guided captions fade until you speak fluently.',
    metricPrefix: '+',
    metricNum: 18,
    metricSuffix: ' avg score lift',
    bg: '#e6e1f7',
    heightClass: 'min-h-[250px] lg:min-h-[420px]',
  },
];

/* ─────────────────────────────────────────────
   COMPARISON DATA
───────────────────────────────────────────── */
const aloneItems = [
  'No feedback on filler words',
  'Blanking out mid-sentence',
  'Guesswork on eye contact',
  'Same repetitive adjectives',
  'Zero speaking pace tracking',
  'No week-over-week score',
];

const withSparkItems = [
  'Live filler & volume alerts',
  'Auto-fading PREP / STAR cues',
  'Browser-local eye contact %',
  'Personal Word Bank upgrades',
  '6-pillar report in <2 seconds',
  'Weekly confidence progression',
];

/* ─────────────────────────────────────────────
   REPORT TAB DATASETS
───────────────────────────────────────────── */
const reportDatasets = {
  week: {
    subtitle: 'MUN Geopolitics · Weekly progression',
    score: 76,
    delta: '+18 since Week 1',
    calloutTitle: 'Clean PREP closing',
    calloutSub: '142 WPM · 0 fillers',
    path: 'M16 122 C75 118, 120 105, 175 94 C230 82, 275 74, 335 58 C395 42, 465 34, 540 20',
    area: 'M16 122 C75 118, 120 105, 175 94 C230 82, 275 74, 335 58 C395 42, 465 34, 540 20 V134 H16 Z',
    dots: [
      [16, 122],
      [120, 105],
      [230, 82],
      [335, 58],
      [440, 37],
    ],
    finalDot: [540, 20],
    labels: [
      ['W1', 16],
      ['W2', 120],
      ['W3', 230],
      ['W4', 335],
      ['W5', 440],
      ['W6', 540],
    ],
    eyePct: 82,
    wpm: 142,
  },
  session: {
    subtitle: 'HR Behavioral · Last 6 drills',
    score: 84,
    delta: '+11 this week',
    calloutTitle: 'STAR Metric Proof',
    calloutSub: '138 WPM · Crisp pause',
    path: 'M16 108 C75 104, 120 88, 175 92 C230 76, 275 56, 335 48 C395 40, 465 26, 540 16',
    area: 'M16 108 C75 104, 120 88, 175 92 C230 76, 275 56, 335 48 C395 40, 465 26, 540 16 V134 H16 Z',
    dots: [
      [16, 108],
      [120, 88],
      [230, 76],
      [335, 48],
      [440, 34],
    ],
    finalDot: [540, 16],
    labels: [
      ['D1', 16],
      ['D2', 120],
      ['D3', 230],
      ['D4', 335],
      ['D5', 440],
      ['D6', 540],
    ],
    eyePct: 87,
    wpm: 138,
  },
  track: {
    subtitle: 'All 6 Tracks · Combined mastery',
    score: 81,
    delta: '+14 across tracks',
    calloutTitle: 'Founder Pitch Peak',
    calloutSub: '91% Hook clarity',
    path: 'M16 116 C75 108, 120 98, 175 82 C230 72, 275 64, 335 50 C395 36, 465 30, 540 18',
    area: 'M16 116 C75 108, 120 98, 175 82 C230 72, 275 64, 335 50 C395 36, 465 30, 540 18 V134 H16 Z',
    dots: [
      [16, 116],
      [120, 98],
      [230, 72],
      [335, 50],
      [440, 34],
    ],
    finalDot: [540, 18],
    labels: [
      ['MUN', 16],
      ['HR', 120],
      ['Tech', 230],
      ['GD', 335],
      ['Pitch', 440],
      ['Table', 540],
    ],
    eyePct: 85,
    wpm: 145,
  },
};

export default function HomePage() {
  const [reportView, setReportView] = useState<'week' | 'session' | 'track'>('week');
  const chartPathRef = useRef<SVGPathElement>(null);

  const activeReport = reportDatasets[reportView];

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.hero-settle', {
        y: 18,
        duration: 0.65,
        stagger: 0.06,
        ease: 'power3.out',
        clearProps: 'transform',
      });

      gsap.from('.hero-fan-card', {
        y: 32,
        scale: 0.96,
        duration: 0.72,
        stagger: { each: 0.06, from: 'center' },
        ease: 'power3.out',
        clearProps: 'transform',
      });

      gsap.from('.feature-bento-card', {
        scrollTrigger: {
          trigger: '#features',
          start: 'top 80%',
          once: true,
        },
        y: 26,
        duration: 0.65,
        stagger: 0.1,
        ease: 'power3.out',
        clearProps: 'transform',
      });

      gsap.utils.toArray<HTMLElement>('.gsap-progress-fill').forEach((bar) => {
        const targetWidth = bar.dataset.width || '80%';
        gsap.fromTo(
          bar,
          { width: '8%' },
          {
            width: targetWidth,
            duration: 1.25,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: bar,
              start: 'top 90%',
              once: true,
            },
          }
        );
      });

      gsap.from('.step-stair-card', {
        scrollTrigger: {
          trigger: '#how',
          start: 'top 80%',
          once: true,
        },
        y: 28,
        duration: 0.6,
        stagger: 0.09,
        ease: 'power3.out',
        clearProps: 'transform',
      });

      gsap.fromTo(
        '.gsap-pace-ring',
        { strokeDashoffset: 138 },
        {
          strokeDashoffset: 34,
          duration: 1.4,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '#report',
            start: 'top 78%',
            once: true,
          },
        }
      );
    });

    return () => ctx.revert();
  }, []);

  useEffect(() => {
    const el = chartPathRef.current;
    if (!el) return;
    const len = el.getTotalLength();
    gsap.fromTo(
      el,
      { strokeDasharray: len, strokeDashoffset: len },
      {
        strokeDashoffset: 0,
        duration: 1.15,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: '#report',
          start: 'top 82%',
          once: true,
        },
      }
    );
  }, [reportView]);

  return (
    <div className="min-h-screen bg-[#fafaf8] text-[#111111] overflow-x-clip">
      <Navbar />

      <main id="main-content">
      {/* ══════════════════════════════════════════
          01 · HERO (Clean, minimal, breathable Taffy luxury)
      ══════════════════════════════════════════ */}
      <section className="relative haze-hero pt-14 md:pt-20 pb-24 px-5 overflow-hidden">
        <div className="max-w-[1160px] mx-auto relative">
          {/* Calm free-floating Sparkyyy mascot */}
          <div className="hero-settle flex justify-center mb-5">
            <SparkyyyMascot size={92} mood="wave" />
          </div>

          <div className="relative max-w-[740px] mx-auto text-center">
            <p className="hero-settle text-[12.5px] font-medium text-[#6f6f6f] tracking-[0.06em] uppercase mb-4">
              MUN · HR · Tech · GD · Founder Pitch
            </p>

            <h1 className="hero-settle text-[42px] sm:text-[58px] md:text-[72px] font-medium tracking-[-0.04em] leading-[1.03] text-[#111111] mb-6">
              Stop blanking out
              <br />
              when the mic turns{' '}
              <span className="font-serif-italic text-[48px] sm:text-[66px] md:text-[82px] text-[#2563eb]">
                on
              </span>
            </h1>

            <p className="hero-settle max-w-[500px] mx-auto text-[16px] md:text-[17.5px] text-[#6f6f6f] leading-[1.65] mb-9">
              <span className="font-brand font-bold text-[#111111]">sparkyyy</span> is your
              personal unprompted speaking coach — real-time camera cues, 6-pillar reports, and
              sharper phrasing.
            </p>

            <div className="hero-settle flex flex-wrap items-center justify-center gap-3.5 mb-16">
              <Link href="/signup" className="btn-taffy-dark !px-8 !py-4 text-[15px]">
                Start practicing — ₹249/mo
              </Link>
              <a
                href="#how"
                className="pill-taffy px-6 py-3.5 text-[14px] font-medium text-[#111111] hover:bg-[#f7f7f7] transition-colors"
              >
                See how it works
              </a>
            </div>
          </div>

          {/* ── 5 Clean Uncluttered Fanned Photo Cards (Exact Taffy Discipline) ── */}
          <div className="hero-settle flex items-end justify-center gap-3 md:gap-4 pt-2 pb-4 max-w-[1080px] mx-auto">
            {heroPhotoCards.map((card) => (
              <div
                key={card.variant}
                className={`hero-fan-card ${
                  card.hideMobile ? 'hidden lg:flex' : 'flex'
                } flex-col justify-between rounded-[28px] overflow-hidden border-[3px] border-white shadow-[0_24px_56px_-16px_rgba(17,17,17,0.22)] transition-transform duration-300 hover:-translate-y-3 shrink-0 relative`}
                style={{
                  width: card.center ? 220 : 194,
                  height: card.center ? 306 : 272,
                  transform: `${card.rotate !== '0deg' ? `rotate(${card.rotate})` : ''} ${card.offset}`.trim(),
                  transformOrigin: 'bottom center',
                }}
              >
                <div className="absolute inset-0">
                  <DoodleSpeakerScene variant={card.variant} priority />
                </div>

                {/* Single clean top pill */}
                <div className="relative z-10 p-3.5 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/92 backdrop-blur-md text-[11px] font-semibold text-[#111111] shadow-sm">
                    {card.liveDot && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#22c55e] inline-block" />
                    )}
                    {card.badge.replace('● ', '')}
                  </span>
                </div>

                {/* Clean quiet bottom vignette */}
                <div className="relative z-10 p-4 pt-10 bg-gradient-to-t from-[#111111]/75 via-[#111111]/25 to-transparent text-white">
                  <p className="text-[12px] font-medium">{card.handle}</p>
                  <p className="text-[11px] text-white/80">{card.meta}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          TICKER + 02 · CLEAN NUMBERS STRIP
      ══════════════════════════════════════════ */}
      <div className="border-y border-[#1111110a] bg-white">
        <Ticker />
      </div>

      <section className="bg-white py-20 md:py-24 px-5 md:px-8 border-b border-[#1111110a]">
        <div className="max-w-[1040px] mx-auto grid grid-cols-2 md:grid-cols-4 gap-10 md:gap-6 md:divide-x divide-[#1111110d]">
          <div className="flex flex-col items-center md:items-start gap-1.5">
            <AnimatedNumber
              value={6}
              className="font-serif-italic text-[56px] md:text-[68px] leading-[0.95] tracking-[-0.04em] text-[#111111]"
            />
            <p className="text-[13.5px] text-[#6f6f6f] leading-[1.45] text-center md:text-left max-w-[180px]">
              confidence pillars scored every session
            </p>
          </div>

          <div className="flex flex-col items-center md:items-start md:pl-8 gap-1.5">
            <AnimatedNumber
              value={2}
              prefix="<"
              suffix="s"
              className="font-serif-italic text-[56px] md:text-[68px] leading-[0.95] tracking-[-0.04em] text-[#111111]"
            />
            <p className="text-[13.5px] text-[#6f6f6f] leading-[1.45] text-center md:text-left max-w-[180px]">
              Whisper + Llama report turnaround
            </p>
          </div>

          <div className="flex flex-col items-center md:items-start md:pl-8 gap-1.5">
            <AnimatedNumber
              value={249}
              prefix="₹"
              className="font-serif-italic text-[56px] md:text-[68px] leading-[0.95] tracking-[-0.04em] text-[#2563eb]"
            />
            <p className="text-[13.5px] text-[#6f6f6f] leading-[1.45] text-center md:text-left max-w-[180px]">
              per month — unlimited drills &amp; tracks
            </p>
          </div>

          <div className="flex flex-col items-center md:items-start md:pl-8 gap-1.5">
            <AnimatedNumber
              value={100}
              suffix="%"
              className="font-serif-italic text-[56px] md:text-[68px] leading-[0.95] tracking-[-0.04em] text-[#111111]"
            />
            <p className="text-[13.5px] text-[#6f6f6f] leading-[1.45] text-center md:text-left max-w-[180px]">
              webcam landmarks stay in browser
            </p>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          03 · EXPLORE FEATURES (Clean 2×2 Pastel Bento)
      ══════════════════════════════════════════ */}
      <section id="features" className="py-28 md:py-32 px-5 md:px-8 bg-[#fafaf8]">
        <div className="max-w-[1100px] mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-[38px] md:text-[54px] font-medium tracking-[-0.038em] leading-[1.06] text-[#111111] mb-4">
              Everything you need to speak{' '}
              <span className="font-serif-italic text-[42px] md:text-[60px]">calmly</span>
            </h2>
            <p className="text-[16px] text-[#6f6f6f] max-w-[460px] mx-auto">
              Live browser vision telemetry meets calm structure coaching and sharp AI feedback.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Feature Card 1 — Peach: Clean Studio Viewfinder */}
            <div className="feature-bento-card card-taffy bg-[#fce6d4]/65 p-8 md:p-10 rounded-[32px] flex flex-col justify-between min-h-[430px]">
              <div className="bg-white rounded-[22px] shadow-[0_18px_40px_-14px_rgba(0,0,0,0.12)] border border-[#1111110a] overflow-hidden mb-8">
                <div className="px-4 py-2.5 bg-[#f7f7f7] border-b border-[#11111108] flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#e5e7eb]" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#e5e7eb]" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#e5e7eb]" />
                  </div>
                  <span className="text-[11px] font-medium text-[#6f6f6f]">
                    sparkyyy.app/studio
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10.5px] font-medium text-[#111111]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#22c55e]" /> Live
                  </span>
                </div>

                <div className="grid grid-cols-12 h-[186px]">
                  <div className="col-span-7 relative overflow-hidden">
                    <DoodleSpeakerScene variant="studio" />
                  </div>
                  <div className="col-span-5 p-4 bg-[#111111] text-white flex flex-col justify-between">
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-white/45 mb-0.5">
                        Eye contact
                      </p>
                      <p className="text-[24px] font-semibold leading-tight text-[#60a5fa]">
                        <AnimatedNumber value={84} suffix="%" />
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-white/45 mb-0.5">
                        Pace
                      </p>
                      <p className="text-[18px] font-semibold leading-tight">
                        <AnimatedNumber value={142} suffix=" wpm" />
                      </p>
                    </div>
                    <p className="text-[11px] text-white/70">Browser private</p>
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center gap-2 mb-2">
                  <SparkDoodle />
                  <h3 className="text-[22px] font-medium tracking-[-0.025em]">
                    Live Camera &amp; Mic Studio
                  </h3>
                </div>
                <p className="text-[14.5px] text-[#6f6f6f] leading-[1.6] mb-5">
                  MediaPipe landmarks and Web Audio meter your gaze, pace, and projection locally
                  without uploading a single frame of video.
                </p>
                <div className="flex flex-wrap gap-2">
                  {['Eye contact', 'WPM Pace', 'Projection'].map((tag) => (
                    <span
                      key={tag}
                      className="px-3.5 py-1 rounded-full bg-white/85 border border-[#1111110a] text-[12px] font-medium text-[#4b5563]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Feature Card 2 — Mint: Guided PREP Scorecard */}
            <div className="feature-bento-card card-taffy bg-[#e1f0e7]/70 p-8 md:p-10 rounded-[32px] flex flex-col justify-between min-h-[430px]">
              <div className="py-2 mb-8 flex justify-center">
                <div className="w-full max-w-[390px] bg-white rounded-[22px] p-5 shadow-[0_18px_40px_-14px_rgba(0,0,0,0.1)] border border-[#11111108] -rotate-[1deg] space-y-4">
                  <div className="flex items-center justify-between text-[12px] font-medium text-[#111111]">
                    <span>Structure · PREP</span>
                    <span className="font-serif-italic text-[#6f6f6f]">auto-fade</span>
                  </div>

                  <div className="space-y-3">
                    {[
                      { label: 'P · Clear opening claim', num: 92 },
                      { label: 'R · Reason + causal link', num: 84 },
                      { label: 'E · Concrete evidence', num: 76 },
                    ].map((row) => (
                      <div key={row.label} className="space-y-1.5">
                        <div className="flex justify-between text-[12.5px]">
                          <span className="text-[#111111]">{row.label}</span>
                          <span className="font-semibold text-[#2563eb]">
                            <AnimatedNumber value={row.num} suffix="%" />
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-[#eff6ff] overflow-hidden">
                          <div
                            className="gsap-progress-fill h-1.5 rounded-full bg-[#2563eb]"
                            data-width={`${row.num}%`}
                            style={{ width: `${row.num}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center gap-2 mb-2">
                  <SparkDoodle />
                  <h3 className="text-[22px] font-medium tracking-[-0.025em]">
                    Guided PREP &amp; STAR Captions
                  </h3>
                </div>
                <p className="text-[14.5px] text-[#6f6f6f] leading-[1.6] mb-5">
                  Subtle on-screen scaffolding keeps you structured under pressure, fading gradually
                  as your confidence climbs.
                </p>
                <div className="flex flex-wrap gap-2">
                  {['PREP', 'STAR', 'Auto-fade'].map((tag) => (
                    <span
                      key={tag}
                      className="px-3.5 py-1 rounded-full bg-white/85 border border-[#1111110a] text-[12px] font-medium text-[#4b5563]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Feature Card 3 — Sky Blue: Transcript Clarity */}
            <div className="feature-bento-card card-taffy bg-[#deecf5]/75 p-8 md:p-10 rounded-[32px] flex flex-col justify-between min-h-[395px]">
              <div className="py-2 mb-8 flex justify-center">
                <div className="w-full max-w-[390px] bg-white rounded-[22px] p-5 shadow-[0_18px_40px_-14px_rgba(0,0,0,0.1)] border border-[#11111108] rotate-[1deg] space-y-3.5">
                  <div className="flex items-center justify-between text-[12px] font-medium text-[#111111]">
                    <span>Transcript analysis</span>
                    <span className="text-[#2563eb] font-semibold">
                      +<AnimatedNumber value={5} suffix=" saved" />
                    </span>
                  </div>

                  <p className="text-[13px] leading-[1.65] text-[#4b5563]">
                    &ldquo;...so <span className="underline decoration-[#f59e0b] decoration-2 underline-offset-2 text-[#111111]">I think maybe</span> carbon tariffs offer a{' '}
                    <span className="underline decoration-[#2563eb] decoration-2 underline-offset-2 text-[#111111]">very good</span> enforcement mechanism...&rdquo;
                  </p>

                  <div className="flex items-center justify-between gap-2 rounded-xl bg-[#fafaf8] px-3.5 py-2.5 border border-[#11111108] text-[12.5px]">
                    <span>
                      <span className="text-[#9a9a9a] line-through mr-1.5">very good</span>
                      <span className="font-semibold text-[#111111]">→ formidable</span>
                    </span>
                    <span className="text-[11.5px] font-semibold text-[#2563eb]">Saved</span>
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center gap-2 mb-2">
                  <SparkDoodle />
                  <h3 className="text-[22px] font-medium tracking-[-0.025em]">
                    Personal Word Bank
                  </h3>
                </div>
                <p className="text-[14.5px] text-[#6f6f6f] leading-[1.6] mb-5">
                  Whisper v3 spots filler spikes across natural Indian &amp; global accents while
                  Llama extracts crisp phrasing upgrades.
                </p>
                <div className="flex flex-wrap gap-2">
                  {['Whisper v3', 'Filler count', 'Word Bank'].map((tag) => (
                    <span
                      key={tag}
                      className="px-3.5 py-1 rounded-full bg-white/85 border border-[#1111110a] text-[12px] font-medium text-[#4b5563]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Feature Card 4 — Lilac: Adaptive Track Drills */}
            <div className="feature-bento-card card-taffy bg-[#e6e1f7]/70 p-8 md:p-10 rounded-[32px] flex flex-col justify-between min-h-[395px]">
              <div className="py-2 mb-8 flex justify-center">
                <div className="w-full max-w-[390px] bg-white rounded-[22px] p-5 shadow-[0_18px_40px_-14px_rgba(0,0,0,0.1)] border border-[#11111108] -rotate-[1deg] space-y-2.5">
                  <div className="flex items-center justify-between text-[12px] font-medium text-[#111111] mb-1">
                    <span>Adaptive next queue</span>
                    <span className="font-serif-italic text-[#6f6f6f]">personalized</span>
                  </div>
                  {[
                    { track: 'MUN Crisis', prompt: 'Unannounced sanctions rebuttal', score: 'Next' },
                    { track: 'HR Round', prompt: 'High-stakes team disagreement', score: '84/100' },
                    { track: 'Seed Pitch', prompt: 'Why incumbents cannot copy', score: '91/100' },
                  ].map((item, idx) => (
                    <div
                      key={item.track}
                      className={`flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 ${
                        idx === 0 ? 'bg-[#eff6ff]' : 'bg-[#fafaf8]'
                      }`}
                    >
                      <div className="min-w-0">
                        <span className="text-[11px] font-semibold text-[#2563eb] block">
                          {item.track}
                        </span>
                        <span className="text-[12.5px] text-[#111111] truncate block">
                          {item.prompt}
                        </span>
                      </div>
                      <span className="text-[11.5px] font-medium text-[#6f6f6f] shrink-0">
                        {item.score}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center gap-2 mb-2">
                  <SparkDoodle />
                  <h3 className="text-[22px] font-medium tracking-[-0.025em]">
                    Adaptive Track Drills
                  </h3>
                </div>
                <p className="text-[14.5px] text-[#6f6f6f] leading-[1.6] mb-5">
                  Every next prompt automatically targets your weakest pillar — pace, opening hook,
                  or pauses.
                </p>
                <div className="flex flex-wrap gap-2">
                  {['MUN', 'HR', 'Tech', 'Pitch'].map((tag) => (
                    <span
                      key={tag}
                      className="px-3.5 py-1 rounded-full bg-white/85 border border-[#1111110a] text-[12px] font-medium text-[#4b5563]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          04 · HOW IT WORKS (Clean Ascending Staircase)
      ══════════════════════════════════════════ */}
      <section id="how" className="py-28 md:py-32 px-5 md:px-8 haze-pastel-soft">
        <div className="max-w-[1120px] mx-auto">
          <div className="text-center max-w-[600px] mx-auto mb-16">
            <h2 className="text-[38px] md:text-[54px] font-medium tracking-[-0.038em] leading-[1.06] mb-4">
              Your first confident speech{' '}
              <span className="font-serif-italic text-[42px] md:text-[60px]">in 4 steps</span>
            </h2>
            <p className="text-[16px] text-[#6f6f6f] mb-8">
              Four steps, each building on the last. Five calm minutes a day.
            </p>
            <Link href="/signup" className="btn-taffy-dark !px-6 !py-3 text-[14px]">
              Try your first 60s drill
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch lg:items-end">
            {staircaseSteps.map((s) => (
              <div
                key={s.num}
                className={`step-stair-card card-taffy rounded-[28px] p-6 md:p-7 flex flex-col justify-between ${s.heightClass}`}
                style={{ backgroundColor: s.bg }}
              >
                <div>
                  <div className="flex items-baseline justify-between mb-8">
                    <span className="text-[30px] font-medium tracking-[-0.03em] text-[#111111]">
                      {s.num}
                    </span>
                    <span className="font-serif-italic text-[17px] text-[#6f6f6f]">
                      {s.timing}
                    </span>
                  </div>

                  <h3 className="text-[19px] font-medium tracking-[-0.02em] text-[#111111] mb-2">
                    {s.title}
                  </h3>
                  <p className="text-[13.5px] text-[#4b5563] leading-[1.6] mb-6">{s.body}</p>
                </div>

                <div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white text-[12px] font-medium text-[#111111] shadow-sm whitespace-nowrap">
                    <span className="text-[#2563eb] font-bold">↑</span>
                    <AnimatedNumber
                      value={s.metricNum}
                      prefix={s.metricPrefix || ''}
                      suffix={s.metricSuffix}
                    />
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-12 flex flex-wrap items-center justify-center gap-2.5 text-[14px]">
            <span className="font-serif-italic text-[18px] text-[#6f6f6f] mr-1">Your session:</span>
            <span className="px-3.5 py-1.5 rounded-full bg-[#e1f0e7] text-[13px] text-[#111111]">
              <strong className="font-medium">10s</strong> prep
            </span>
            <span className="px-3.5 py-1.5 rounded-full bg-[#fce6d4] text-[13px] text-[#111111]">
              <strong className="font-medium">60s</strong> speak
            </span>
            <span className="px-3.5 py-1.5 rounded-full bg-[#deecf5] text-[13px] text-[#111111]">
              <strong className="font-medium">&lt;2s</strong> report
            </span>
            <span className="px-3.5 py-1.5 rounded-full bg-[#e6e1f7] text-[13px] text-[#111111]">
              <strong className="font-medium">Save</strong> &amp; level up
            </span>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          05 · REPORT BENTO (Clean Analytics + Modal)
      ══════════════════════════════════════════ */}
      <section id="report" className="py-28 md:py-32 px-5 md:px-8 bg-white">
        <div className="max-w-[1100px] mx-auto">
          <div className="text-center max-w-[540px] mx-auto mb-14">
            <h2 className="text-[38px] md:text-[54px] font-medium tracking-[-0.038em] leading-[1.06] mb-4">
              A report you&apos;ll{' '}
              <span className="font-serif-italic text-[42px] md:text-[60px]">actually read</span>
            </h2>
            <p className="text-[16px] text-[#6f6f6f] mb-7">
              After every 60-second drill: what clicked, what hesitated, and what to sharpen next.
            </p>
            <SampleReportModalButton />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mb-5">
            <div className="lg:col-span-8 card-taffy-dark p-7 md:p-9 text-white flex flex-col justify-between">
              <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
                <div>
                  <p className="text-[12.5px] text-white/50 mb-1.5">{activeReport.subtitle}</p>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-[36px] md:text-[42px] font-semibold tracking-[-0.03em] leading-none">
                      <AnimatedNumber
                        key={`score-${reportView}`}
                        value={activeReport.score}
                        immediate={reportView !== 'week'}
                      />{' '}
                      <span className="font-serif-italic font-normal text-[38px] md:text-[44px]">
                        score
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#2563eb] text-[12px] font-medium text-white">
                      ▲ {activeReport.delta}
                    </span>
                  </div>
                </div>

                <div className="inline-flex items-center p-1 rounded-full bg-white/10 border border-white/10 text-[12px]">
                  {(['week', 'session', 'track'] as const).map((tab) => {
                    const isActive = reportView === tab;
                    return (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setReportView(tab)}
                        style={{
                          backgroundColor: isActive ? '#ffffff' : 'transparent',
                          color: isActive ? '#111111' : 'rgba(255,255,255,0.75)',
                        }}
                        className="px-3.5 py-1 rounded-full capitalize font-medium transition-all cursor-pointer"
                      >
                        {tab}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="relative pt-4">
                <div className="hidden sm:flex items-center gap-2.5 bg-white text-[#111111] rounded-2xl px-3.5 py-2 shadow-xl w-fit mb-2 ml-[40%]">
                  <span className="w-6 h-6 rounded-lg bg-[#eff6ff] text-[#2563eb] flex items-center justify-center shrink-0">
                    <Sparkles className="w-3.5 h-3.5" />
                  </span>
                  <div className="leading-tight">
                    <p className="text-[11.5px] font-semibold">{activeReport.calloutTitle}</p>
                    <p className="text-[10.5px] text-[#6f6f6f]">{activeReport.calloutSub}</p>
                  </div>
                </div>

                <svg viewBox="0 0 560 155" fill="none" className="w-full h-[145px]">
                  <defs>
                    <linearGradient id="taffyChartArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#2563eb" stopOpacity="0.4" />
                      <stop offset="100%" stopColor="#2563eb" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  {[30, 70, 110].map((y) => (
                    <line
                      key={y}
                      x1="14"
                      y1={y}
                      x2="546"
                      y2={y}
                      stroke="rgba(255,255,255,0.08)"
                      strokeDasharray="3 4"
                    />
                  ))}
                  <path d={activeReport.area} fill="url(#taffyChartArea)" />
                  <path
                    ref={chartPathRef}
                    d={activeReport.path}
                    stroke="#60a5fa"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    fill="none"
                  />
                  {activeReport.dots.map(([cx, cy], idx) => (
                    <circle
                      key={idx}
                      cx={cx}
                      cy={cy}
                      r="4"
                      fill="#141414"
                      stroke="#60a5fa"
                      strokeWidth="2"
                    />
                  ))}
                  <circle
                    cx={activeReport.finalDot[0]}
                    cy={activeReport.finalDot[1]}
                    r="8"
                    fill="#2563eb"
                    fillOpacity="0.32"
                  />
                  <circle
                    cx={activeReport.finalDot[0]}
                    cy={activeReport.finalDot[1]}
                    r="4.5"
                    fill="#ffffff"
                    stroke="#2563eb"
                    strokeWidth="2.5"
                  />
                  {activeReport.labels.map(([lbl, x]) => (
                    <text
                      key={String(lbl)}
                      x={Number(x)}
                      y="150"
                      fontSize="10"
                      fill="rgba(255,255,255,0.45)"
                      textAnchor="middle"
                    >
                      {lbl}
                    </text>
                  ))}
                </svg>
              </div>
            </div>

            <div className="lg:col-span-4 flex flex-col gap-5">
              <div className="card-taffy bg-[#fce6d4]/70 rounded-[28px] p-7 flex-1 flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-medium text-[#4b5563]">
                    Eye contact this week
                  </span>
                  <span className="text-[11.5px] font-semibold text-[#2563eb]">▲ +14%</span>
                </div>
                <div className="flex items-end justify-between mt-4">
                  <div>
                    <p className="text-[40px] font-semibold tracking-[-0.03em] leading-none text-[#111111]">
                      <AnimatedNumber
                        key={`eye-${reportView}`}
                        value={activeReport.eyePct}
                        immediate={reportView !== 'week'}
                      />
                      <span className="font-serif-italic font-normal text-[36px]">%</span>
                    </p>
                    <p className="text-[12.5px] text-[#6f6f6f] mt-1.5">Up from 68% in Week 1</p>
                  </div>
                  <div className="w-9 h-9 rounded-xl bg-white flex items-center justify-center text-[#2563eb] shadow-sm">
                    <Eye className="w-4 h-4" />
                  </div>
                </div>
              </div>

              <div className="card-taffy bg-white rounded-[28px] p-7 flex-1 flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-medium text-[#4b5563]">Avg speaking pace</span>
                  <span className="text-[11.5px] font-medium text-[#059669]">Ideal range</span>
                </div>
                <div className="flex items-end justify-between mt-4">
                  <div>
                    <p className="text-[36px] font-semibold tracking-[-0.03em] leading-none text-[#111111]">
                      <AnimatedNumber
                        key={`wpm-${reportView}`}
                        value={activeReport.wpm}
                        immediate={reportView !== 'week'}
                      />{' '}
                      <span className="font-serif-italic font-normal text-[28px]">wpm</span>
                    </p>
                    <p className="text-[12.5px] text-[#6f6f6f] mt-1.5">
                      0 filler spikes in closing 15s
                    </p>
                  </div>
                  <div className="relative w-12 h-12 flex items-center justify-center shrink-0">
                    <svg width="48" height="48" viewBox="0 0 52 52" className="-rotate-90">
                      <circle cx="26" cy="26" r="21" stroke="#eff6ff" strokeWidth="5" fill="none" />
                      <circle
                        cx="26"
                        cy="26"
                        r="21"
                        stroke="#2563eb"
                        strokeWidth="5"
                        strokeLinecap="round"
                        fill="none"
                        strokeDasharray="132"
                        strokeDashoffset="34"
                        className="gsap-pace-ring"
                      />
                    </svg>
                    <Mic className="w-4 h-4 text-[#2563eb] absolute" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            <div className="md:col-span-5 card-taffy bg-[#fafaf8] rounded-[28px] p-7">
              <div className="flex items-baseline justify-between mb-5">
                <h3 className="text-[16px] font-medium text-[#111111]">Top moments scored</h3>
                <span className="font-serif-italic text-[15px] text-[#6f6f6f]">
                  the ones to repeat
                </span>
              </div>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { rank: '1', label: 'Crisp hook', val: 91, bg: '#eff6ff' },
                  { rank: '2', label: 'Zero um/uh', val: 100, bg: '#e1f0e7' },
                  { rank: '3', label: 'Clean close', val: 86, bg: '#fce6d4' },
                ].map((m) => (
                  <div
                    key={m.rank}
                    className="rounded-2xl p-3.5 flex flex-col justify-between min-h-[108px] border border-[#11111108]"
                    style={{ background: m.bg }}
                  >
                    <span className="w-5 h-5 rounded-full bg-[#111111] text-white text-[10px] font-semibold flex items-center justify-center">
                      {m.rank}
                    </span>
                    <div>
                      <p className="text-[18px] font-semibold text-[#111111] leading-none mb-1">
                        <AnimatedNumber value={m.val} suffix="%" />
                      </p>
                      <p className="text-[11px] text-[#4b5563]">{m.label}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="md:col-span-4 card-taffy bg-[#deecf5]/75 rounded-[28px] p-7">
              <h3 className="text-[16px] font-medium text-[#111111] mb-4">
                Where your score came from
              </h3>
              <div className="h-2.5 rounded-full overflow-hidden flex gap-0.5 mb-5 bg-white p-0.5">
                <div className="h-full rounded-l-full bg-[#2563eb]" style={{ width: '28%' }} />
                <div className="h-full bg-[#60a5fa]" style={{ width: '24%' }} />
                <div className="h-full bg-[#8b5cf6]" style={{ width: '22%' }} />
                <div className="h-full rounded-r-full bg-[#10b981]" style={{ width: '26%' }} />
              </div>
              <div className="space-y-2.5 text-[13px]">
                {[
                  { dot: '#2563eb', name: 'Structure (PREP)', num: 82 },
                  { dot: '#60a5fa', name: 'Eye Contact', num: 82 },
                  { dot: '#8b5cf6', name: 'Vocab & Clarity', num: 74 },
                  { dot: '#10b981', name: 'Filler Control', num: 90 },
                ].map((r) => (
                  <div key={r.name} className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-[#111111]">
                      <span
                        className="w-2 h-2 rounded-full inline-block"
                        style={{ background: r.dot }}
                      />
                      {r.name}
                    </span>
                    <span className="font-semibold text-[#111111]">
                      <AnimatedNumber value={r.num} suffix="%" />
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="md:col-span-3 card-taffy bg-[#e1f0e7]/75 rounded-[28px] p-7">
              <h3 className="font-serif-italic text-[20px] text-[#111111] mb-4">
                Drills queued next
              </h3>
              <div className="space-y-2.5">
                {['MUN 60s rebuttal', 'STAR conflict prompt', 'Drop "basically"'].map((task) => (
                  <div
                    key={task}
                    className="bg-white rounded-full px-3.5 py-2 flex items-center gap-2.5 shadow-sm border border-[#11111108]"
                  >
                    <span className="w-4 h-4 rounded-full bg-[#2563eb] text-white flex items-center justify-center shrink-0">
                      <Check className="w-2.5 h-2.5 stroke-[2.8]" />
                    </span>
                    <span className="text-[12.5px] font-medium text-[#111111] truncate">
                      {task}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          06 · ALONE vs WITH SPARKYYY
      ══════════════════════════════════════════ */}
      <section className="py-28 md:py-32 px-5 md:px-8 bg-[#fafaf8]">
        <div className="max-w-[1080px] mx-auto">
          <div className="text-center max-w-[540px] mx-auto mb-14">
            <h2 className="text-[38px] md:text-[52px] font-medium tracking-[-0.038em] leading-[1.06] mb-3">
              Practicing alone{' '}
              <span className="font-serif-italic text-[42px] md:text-[58px]">
                vs. with sparkyyy
              </span>
            </h2>
            <p className="text-[16px] text-[#6f6f6f]">
              Live vision telemetry, calm prompts, and measurable growth — ₹249 per month.
            </p>
          </div>

          <div className="relative grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
            <div
              aria-hidden="true"
              className="hidden md:flex items-center justify-center w-12 h-12 rounded-full bg-[#111111] text-white font-serif-italic text-[20px] shadow-xl absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 border-4 border-[#fafaf8]"
            >
              vs
            </div>

            <div className="card-taffy bg-[#f3f3f1] rounded-[30px] p-8 md:p-10 flex flex-col justify-between">
              <div>
                <h3 className="text-[20px] font-medium tracking-[-0.02em] text-[#111111] mb-1">
                  Practicing in front of a mirror
                </h3>
                <p className="text-[13.5px] text-[#6f6f6f] mb-8">
                  Rehearsing scripted lines without pressure
                </p>

                <div className="flex flex-wrap gap-2.5">
                  {aloneItems.map((item) => (
                    <span
                      key={item}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white text-[13.5px] text-[#6f6f6f] shadow-sm border border-[#11111108]"
                    >
                      <X className="w-3.5 h-3.5 text-[#9ca3af] shrink-0" />
                      {item}
                    </span>
                  ))}
                </div>
              </div>

              <p className="font-serif-italic text-[19px] text-[#6f6f6f] mt-10">
                Sound familiar?
              </p>
            </div>

            <div
              className="card-taffy rounded-[30px] p-8 md:p-10"
              style={{
                background: 'linear-gradient(145deg, #eff6ff 0%, #dbeafe 45%, #e6e1f7 100%)',
              }}
            >
              <div className="flex items-center justify-between gap-3 mb-1">
                <div className="flex items-center gap-2.5">
                  <SparkyyyMascot size={30} animate={false} />
                  <h3 className="text-[20px] font-medium tracking-[-0.02em] text-[#111111]">
                    With sparkyyy
                  </h3>
                </div>
                <span className="pill-taffy px-3 py-1 text-[11.5px] font-semibold text-[#2563eb]">
                  +<AnimatedNumber value={18} suffix=" pts in 7 days" />
                </span>
              </div>
              <p className="text-[13.5px] text-[#4b5563] mb-8">
                ₹249 per month — cancel anytime
              </p>

              <div className="space-y-2.5">
                {withSparkItems.map((item) => (
                  <div
                    key={item}
                    className="flex items-center gap-3 rounded-2xl bg-white px-4 py-3 shadow-sm border border-[#11111108]"
                  >
                    <span className="w-5 h-5 rounded-full bg-[#2563eb] text-white flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3 stroke-[2.8]" />
                    </span>
                    <span className="text-[14px] font-medium text-[#111111]">{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          07 · PRICING (Clean Minimal Flagship ₹249 / month)
      ══════════════════════════════════════════ */}
      <section id="pricing" className="py-28 md:py-32 px-5 md:px-8 bg-white">
        <div className="max-w-[920px] mx-auto">
          <div className="text-center max-w-[520px] mx-auto mb-14">
            <h2 className="text-[38px] md:text-[54px] font-medium tracking-[-0.038em] leading-[1.06] mb-3">
              Simple,{' '}
              <span className="font-serif-italic text-[42px] md:text-[60px]">one-plan</span>{' '}
              pricing
            </h2>
            <p className="text-[16px] text-[#6f6f6f]">
              Everything unlocked across all 6 tracks for ₹249 per month.
            </p>
          </div>

          <div
            className="card-taffy rounded-[34px] p-8 sm:p-10 md:p-12 relative"
            style={{
              background: 'linear-gradient(145deg, #fce6d4 0%, #eff6ff 52%, #e6e1f7 100%)',
            }}
          >
            <div className="grid grid-cols-1 md:grid-cols-12 gap-10 items-center">
              <div className="md:col-span-8">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-7">
                  <div className="flex items-center gap-2">
                    <SparkDoodle />
                    <span className="font-serif-italic text-[19px] text-[#111111]">
                      All-access pass
                    </span>
                  </div>
                  <span className="pill-taffy px-3.5 py-1.5 text-[12px] font-medium text-[#111111] flex items-center gap-2">
                    <span className="text-[#2563eb]">★★★★★</span> Student favorite
                  </span>
                </div>

                <h3 className="text-[24px] font-medium tracking-[-0.025em] text-[#111111] mb-1">
                  sparkyyy Pro
                </h3>
                <p className="text-[14.5px] text-[#4b5563] mb-7">
                  Unlimited drills across every speaking track, instant reports, and Word Bank.
                </p>

                <div className="flex items-baseline gap-1.5 mb-8 pb-8 border-b border-[#11111110]">
                  <span className="text-[58px] md:text-[64px] font-semibold tracking-[-0.04em] leading-none text-[#111111]">
                    <AnimatedNumber value={249} prefix="₹" />
                  </span>
                  <span className="font-serif-italic text-[22px] text-[#6f6f6f]">/month</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mb-9">
                  {[
                    'Unlimited 60s camera drills',
                    '6-pillar score in <2s',
                    'PREP / STAR auto-fade cues',
                    'Personal Word Bank deck',
                    'Weekly progress graphs',
                    '100% browser video privacy',
                  ].map((item) => (
                    <div key={item} className="flex items-center gap-2.5 text-[14px] text-[#111111]">
                      <span className="w-5 h-5 rounded-full bg-white flex items-center justify-center shrink-0 shadow-sm">
                        <Check className="w-3 h-3 text-[#2563eb] stroke-[2.8]" />
                      </span>
                      <span>{item}</span>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <Link href="/signup" className="btn-brilliant-primary !px-8 !py-4">
                    Start at ₹249 / month
                  </Link>
                  <span className="font-serif-italic text-[16px] text-[#6f6f6f]">
                    Cancel anytime · No lock-in
                  </span>
                </div>
              </div>

              <div className="md:col-span-4 flex justify-center">
                <div className="w-[216px] h-[274px] rounded-[26px] border-[3px] border-white bg-white shadow-[0_24px_50px_-14px_rgba(17,17,17,0.2)] rotate-[4deg] overflow-hidden relative flex flex-col justify-between transition-transform duration-300 hover:rotate-0">
                  <div className="absolute inset-0">
                    <DoodleSpeakerScene variant="vocab" />
                  </div>
                  <div className="relative z-10 p-3 flex justify-between">
                    <span className="px-2.5 py-1 rounded-full bg-white/92 backdrop-blur text-[#111111] text-[10.5px] font-semibold shadow-sm">
                      Unlimited drills
                    </span>
                  </div>
                  <div className="relative z-10 p-4 pt-10 bg-gradient-to-t from-[#111111]/75 via-[#111111]/25 to-transparent text-white">
                    <p className="text-[12px] font-medium">All 6 tracks included</p>
                    <p className="text-[10.5px] text-white/80">MUN · HR · Tech · GD · Pitch</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-3 text-[13px]">
            <span className="font-serif-italic text-[17px] text-[#6f6f6f] mr-1">
              Included every month
            </span>
            {[
              { icon: ShieldCheck, text: 'Browser video privacy' },
              { icon: Clock, text: '<2s Whisper scoring' },
              { icon: BookOpen, text: 'Word Bank saves' },
            ].map(({ icon: Icon, text }) => (
              <span
                key={text}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#fafaf8] border border-[#1111110a] text-[#4b5563]"
              >
                <Icon className="w-3.5 h-3.5 text-[#2563eb]" />
                {text}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          08 · TRACK BASELINE CONFIGURATOR
      ══════════════════════════════════════════ */}
      <section className="py-16 px-5 md:px-8 bg-white">
        <div
          className="max-w-[1060px] mx-auto rounded-[36px] p-8 sm:p-12 md:p-14 border border-[#1111110a] grid grid-cols-1 lg:grid-cols-12 gap-12 items-center"
          style={{
            background:
              'radial-gradient(circle at 18% 30%, rgba(220,214,244,0.6) 0%, transparent 50%), radial-gradient(circle at 82% 75%, rgba(252,230,212,0.6) 0%, transparent 50%), radial-gradient(circle at 20% 85%, rgba(207,232,218,0.5) 0%, transparent 45%), #fafaf8',
          }}
        >
          <div className="lg:col-span-6 space-y-5">
            <SparkDoodle />
            <h2 className="text-[36px] md:text-[48px] font-medium tracking-[-0.038em] leading-[1.06]">
              Configure your{' '}
              <span className="font-serif-italic text-[40px] md:text-[54px]">first drill</span>
            </h2>
            <p className="text-[15.5px] text-[#6f6f6f] leading-[1.65] max-w-[420px]">
              Pick your speaking track and drill length — preview a real unprompted question before
              stepping into the studio.
            </p>
            <ul className="space-y-3 pt-1">
              {[
                'Your first 60 seconds, scored across 6 pillars',
                'Weak phrases extracted with crisp upgrades',
                'Exact pace (WPM) & eye contact % tracked live',
              ].map((line) => (
                <li key={line} className="flex items-center gap-3 text-[14.5px] text-[#111111]">
                  <span className="w-5 h-5 rounded-full bg-[#111111] text-white flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3 stroke-[2.5]" />
                  </span>
                  {line}
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-6">
            <TrackBaselineSetup />
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          09 · FAQ
      ══════════════════════════════════════════ */}
      <section id="faq" className="py-28 md:py-32 px-5 md:px-8 bg-white">
        <div className="max-w-[1060px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-28">
            <div>
              <SparkDoodle className="mb-3" />
              <h2 className="text-[36px] md:text-[46px] font-medium tracking-[-0.038em] leading-[1.06] mb-3">
                Questions,{' '}
                <span className="font-serif-italic text-[40px] md:text-[50px]">answered</span>
              </h2>
              <p className="text-[15px] text-[#6f6f6f] leading-[1.65]">
                Everything speakers ask before their first 60-second drill. Still curious? Jump in
                and try a session.
              </p>
            </div>

            <div className="rounded-[24px] p-7 border border-[#1111110a] bg-gradient-to-br from-[#fce6d4]/50 via-[#fafaf8] to-[#e6e1f7]/50 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <SparkyyyMascot size={48} animate={false} />
                <span className="pill-taffy px-3 py-1.5 text-[12px] font-medium text-[#111111]">
                  Ask anything
                </span>
              </div>
              <div>
                <p className="text-[15.5px] font-medium text-[#111111]">
                  Train live with sparkyyy
                </p>
                <p className="text-[12.5px] text-[#6f6f6f] flex items-center gap-1.5 mt-1">
                  <span className="w-2 h-2 rounded-full bg-[#22c55e]" />
                  Full report in under 2 seconds
                </p>
              </div>
              <Link href="/signup" className="btn-taffy-dark !px-5 !py-2.5 text-[13.5px]">
                Start practicing
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7">
            <FaqAccordion />
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          10 · CLOSING CTA
      ══════════════════════════════════════════ */}
      <section className="py-12 px-5 md:px-8 bg-white">
        <div className="max-w-[900px] mx-auto">
          <div className="card-taffy-dark text-white text-center py-16 px-7 md:px-14 rounded-[36px] relative overflow-hidden">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse 65% 50% at 50% 0%, rgba(37,99,235,0.34), transparent 70%)',
              }}
            />
            <div className="relative">
              <div className="flex justify-center mb-5">
                <SparkyyyMascot size={88} mood="breathe" />
              </div>
              <h2 className="text-[32px] md:text-[46px] font-medium tracking-[-0.038em] leading-[1.06] mb-4">
                Your first session is{' '}
                <span className="font-serif-italic text-[36px] md:text-[52px]">waiting</span>
              </h2>
              <p className="text-[15.5px] text-white/75 mb-9 max-w-[440px] mx-auto leading-[1.6]">
                Pick your track, speak for 60 seconds unprompted, and get your full 6-pillar
                confidence report in under two seconds.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-4">
                <Link
                  href="/signup"
                  className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-[#ffffff] text-[#111111] text-[15px] font-semibold shadow-[0_4px_0_0_#d1d5db] hover:bg-[#f5f5f5] active:translate-y-[2px] transition-all"
                >
                  <span>Start practicing — ₹249/mo</span>
                </Link>
                <Link
                  href="/login"
                  className="text-[13.5px] font-medium text-white/75 hover:text-white transition-colors inline-flex items-center gap-1"
                >
                  Sign in <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          11 · FROSTED GLASS FOOTER + WATERMARK
      ══════════════════════════════════════════ */}
      </main>

      <footer className="haze-hero pt-16 pb-0 px-5 md:px-8 overflow-hidden border-t border-[#11111108]">
        <div className="max-w-[1100px] mx-auto">
          <div className="glass-card rounded-[32px] p-8 md:p-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pb-10 border-b border-[#1111110d]">
              <div className="lg:col-span-6 space-y-4">
                <h3 className="text-[28px] md:text-[32px] font-medium tracking-[-0.03em] leading-tight text-[#111111]">
                  Speak clearly,{' '}
                  <span className="font-serif-italic font-normal">every session</span>
                </h3>
                <p className="text-[14.5px] text-[#6f6f6f] max-w-[360px] leading-[1.6]">
                  One 60-second unprompted test a day builds poise, structure, and camera presence —
                  ₹249 per month.
                </p>
                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <Link href="/signup" className="btn-taffy-dark !px-6 !py-3 text-[13.5px]">
                    Start practicing
                  </Link>
                  <Link
                    href="/login"
                    className="pill-taffy px-5 py-3 text-[13.5px] font-medium text-[#111111] hover:bg-[#f7f7f7]"
                  >
                    Sign in
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-6 grid grid-cols-2 sm:grid-cols-3 gap-8 text-[13.5px]">
                <div className="space-y-3">
                  <p className="font-medium text-[#111111]">Tracks</p>
                  <ul className="space-y-2 text-[#6f6f6f]">
                    <li>
                      <a href="#features" className="hover:text-[#111111]">
                        MUN &amp; Diplomacy
                      </a>
                    </li>
                    <li>
                      <a href="#features" className="hover:text-[#111111]">
                        HR &amp; Behavioral
                      </a>
                    </li>
                    <li>
                      <a href="#features" className="hover:text-[#111111]">
                        Tech Interviews
                      </a>
                    </li>
                    <li>
                      <a href="#features" className="hover:text-[#111111]">
                        Founder Pitch
                      </a>
                    </li>
                  </ul>
                </div>

                <div className="space-y-3">
                  <p className="font-medium text-[#111111]">Product</p>
                  <ul className="space-y-2 text-[#6f6f6f]">
                    <li>
                      <a href="#how" className="hover:text-[#111111]">
                        How it works
                      </a>
                    </li>
                    <li>
                      <a href="#report" className="hover:text-[#111111]">
                        Sample report
                      </a>
                    </li>
                    <li>
                      <a href="#pricing" className="hover:text-[#111111]">
                        Pricing (₹249/mo)
                      </a>
                    </li>
                    <li>
                      <a href="#faq" className="hover:text-[#111111]">
                        FAQ
                      </a>
                    </li>
                  </ul>
                </div>

                <div className="space-y-3">
                  <p className="font-medium text-[#111111]">Account</p>
                  <ul className="space-y-2 text-[#6f6f6f]">
                    <li>
                      <Link href="/signup" className="hover:text-[#111111]">
                        Get started
                      </Link>
                    </li>
                    <li>
                      <Link href="/login" className="hover:text-[#111111]">
                        Sign in
                      </Link>
                    </li>
                    <li>
                      <Link href="/privacy" className="hover:text-[#111111]">
                        Privacy Policy
                      </Link>
                    </li>
                    <li>
                      <Link href="/terms" className="hover:text-[#111111]">
                        Terms of Service
                      </Link>
                    </li>
                    <li>
                      <a href="mailto:hello@sparkyyy.app" className="hover:text-[#111111]">
                        hello@sparkyyy.app
                      </a>
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="pt-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <Link href="/" className="flex items-center gap-2">
                <SparkyyyMascot size={28} animate={false} />
                <span className="font-brand text-[20px] font-extrabold tracking-[-0.04em] text-[#111111]">
                  sparkyyy
                </span>
              </Link>
              <p className="text-[12.5px] text-[#6f6f6f]">
                © 2026 sparkyyy. Built for calm unprompted speaking.
              </p>
              <p className="font-serif-italic text-[15px] text-[#6f6f6f]">
                speak like you mean it.
              </p>
            </div>
          </div>

          <div
            aria-hidden="true"
            className="text-center select-none pointer-events-none pb-2 sm:pb-0 sm:-mb-6 md:-mb-12 pt-4"
          >
            <span className="font-brand font-extrabold text-[72px] sm:text-[148px] md:text-[210px] tracking-[-0.05em] leading-[0.86] text-[#111111]/[0.055]">
              sparkyyy
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
