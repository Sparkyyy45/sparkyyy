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

    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const proxy = { n: 0 };
      const animConfig: gsap.TweenVars = {
        n: value,
        duration: 1.15,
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

      gsap.to(proxy, animConfig);
    });

    return () => {
      mm.revert();
    };
  }, [value, prefix, suffix, immediate]);

  return (
    <span ref={spanRef} className={`tabular-nums ${className}`}>
      {prefix}
      {value}
      {suffix}
    </span>
  );
}

/* ─────────────────────────────────────────────
   MINIMAL SPARK DOODLE (Editorial Cobalt Accent)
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
      <path d="M5 12L2 5" stroke="#1082fe" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M12 9V2" stroke="#1082fe" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M18 12L22 6" stroke="#1082fe" strokeWidth="2.2" strokeLinecap="round" />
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
    <div className="overflow-hidden py-3.5 select-none">
      <div className="animate-ticker flex gap-10 w-max">
        {items.map((item, i) => (
          <span
            key={i}
            className="text-[13px] font-medium text-[#4d5763] whitespace-nowrap flex items-center gap-4"
          >
            <span>{item}</span>
            <span className="w-1 h-1 rounded-full bg-[#d2cec5] inline-block" />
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
    accentDot: '#059669',
    heightClass: 'min-h-[240px] lg:min-h-[255px]',
  },
  {
    num: '02',
    timing: '60 seconds',
    title: 'Speak on camera',
    body: 'Answer an unprompted topic with subtle live cues for eye contact, pace, and volume.',
    metricNum: 60,
    metricSuffix: 's live capture',
    accentDot: '#f59e0b',
    heightClass: 'min-h-[240px] lg:min-h-[305px]',
  },
  {
    num: '03',
    timing: 'In <2s',
    title: 'Read your report',
    body: 'Whisper + GPT OSS scores your 6 pillars, flags slurs, and surfaces crisp upgrades.',
    metricNum: 6,
    metricSuffix: ' pillars scored',
    accentDot: '#1082fe',
    heightClass: 'min-h-[240px] lg:min-h-[355px]',
  },
  {
    num: '04',
    timing: 'Every week',
    title: 'Save & level up',
    body: 'Save phrases to your Word Bank while guided captions fade until you speak fluently.',
    metricPrefix: '+',
    metricNum: 18,
    metricSuffix: ' avg score lift',
    accentDot: '#0a0a0c',
    heightClass: 'min-h-[240px] lg:min-h-[405px]',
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
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.from('.hero-settle', {
        y: 16,
        duration: 0.6,
        stagger: 0.055,
        ease: 'power3.out',
        clearProps: 'transform',
      });

      gsap.from('.hero-fan-card', {
        y: 28,
        scale: 0.96,
        duration: 0.68,
        stagger: { each: 0.055, from: 'center' },
        ease: 'power3.out',
        clearProps: 'transform',
      });

      gsap.from('.feature-bento-card', {
        scrollTrigger: {
          trigger: '#features',
          start: 'top 82%',
          once: true,
        },
        y: 22,
        duration: 0.6,
        stagger: 0.09,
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
            duration: 1.15,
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
          start: 'top 82%',
          once: true,
        },
        y: 24,
        duration: 0.58,
        stagger: 0.085,
        ease: 'power3.out',
        clearProps: 'transform',
      });

      gsap.fromTo(
        '.gsap-pace-ring',
        { strokeDashoffset: 138 },
        {
          strokeDashoffset: 34,
          duration: 1.3,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '#report',
            start: 'top 78%',
            once: true,
          },
        }
      );
    });

    return () => mm.revert();
  }, []);

  useEffect(() => {
    const el = chartPathRef.current;
    if (!el) return;
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const len = el.getTotalLength();
      gsap.fromTo(
        el,
        { strokeDasharray: len, strokeDashoffset: len },
        {
          strokeDashoffset: 0,
          duration: 1.05,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: '#report',
            start: 'top 82%',
            once: true,
          },
        }
      );
    });
    return () => mm.revert();
  }, [reportView]);

  return (
    <div className="min-h-screen bg-[#fcfcfb] text-[#000000] overflow-x-clip">
      <Navbar />

      <main id="main-content">
      {/* ══════════════════════════════════════════
          01 · HERO (Editorial Serif + Real Product Frames)
      ══════════════════════════════════════════ */}
      <section className="relative haze-hero pt-12 md:pt-18 pb-20 md:pb-24 px-4 sm:px-5 overflow-hidden">
        <div className="max-w-[1160px] mx-auto relative">
          <div className="hero-settle flex justify-center mb-5">
            <SparkyyyMascot size={86} mood="wave" />
          </div>

          <div className="relative max-w-[760px] mx-auto text-center">
            <div className="hero-settle inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white border border-[#e8e6e1] text-[12px] font-medium text-[#4d5763] mb-5 shadow-[0_1px_2px_rgba(0,0,0,0.025)]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#1082fe]" />
              <span>MUN · HR · Tech · GD · Founder Pitch</span>
            </div>

            <h1 className="hero-settle font-serif-display text-[44px] sm:text-[64px] md:text-[78px] leading-[0.98] text-[#000000] mb-6">
              Stop blanking out
              <br />
              when the mic turns{' '}
              <span className="italic text-[#1082fe]">
                on
              </span>
            </h1>

            <p className="hero-settle max-w-[500px] mx-auto text-[15.5px] md:text-[17px] text-[#4d5763] leading-[1.65] mb-8">
              <span className="font-brand font-bold text-[#000000]">sparkyyy</span> is your
              personal unprompted speaking coach — real-time camera cues, 6-pillar reports, and
              sharper phrasing.
            </p>

            <div className="hero-settle flex flex-wrap items-center justify-center gap-3.5 mb-14 md:mb-16">
              <Link
                href="/signup"
                className="btn-brilliant-primary !pl-6 !pr-3 !py-2.5 text-[14.5px] gap-3"
              >
                <span>Start practicing — ₹249/mo</span>
                <span className="w-6 h-6 rounded-full bg-white text-[#1082fe] inline-flex items-center justify-center shrink-0">
                  <ArrowUpRight className="w-3.5 h-3.5 stroke-[2.25]" />
                </span>
              </Link>
              <a
                href="#how"
                className="pill-taffy px-5 py-3 text-[14px] font-medium text-[#000000]"
              >
                See how it works
              </a>
            </div>
          </div>

          {/* ── 5 Clean Architectural Fanned Photo Cards (Zero Mobile Clipping) ── */}
          <div className="hero-settle flex items-end justify-center gap-2 sm:gap-3.5 md:gap-4 pt-2 pb-4 max-w-[1080px] mx-auto">
            {heroPhotoCards.map((card) => (
              <div
                key={card.variant}
                className={`hero-fan-card ${
                  card.hideMobile ? 'hidden lg:flex' : 'flex'
                } ${
                  card.center
                    ? 'w-[126px] h-[184px] sm:w-[220px] sm:h-[306px]'
                    : 'w-[104px] h-[156px] sm:w-[194px] sm:h-[272px]'
                } flex-col justify-between rounded-[18px] sm:rounded-[24px] overflow-hidden border-[2px] sm:border-[3px] border-white shadow-[0_20px_48px_-16px_rgba(17,17,17,0.2)] transition-transform duration-300 hover:-translate-y-2.5 shrink-0 relative`}
                style={{
                  transform: `${card.rotate !== '0deg' ? `rotate(${card.rotate})` : ''} ${card.offset}`.trim(),
                  transformOrigin: 'bottom center',
                }}
              >
                <div className="absolute inset-0">
                  <DoodleSpeakerScene variant={card.variant} priority />
                </div>

                {/* Single clean top pill */}
                <div className="relative z-10 p-2 sm:p-3.5 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full bg-white/95 backdrop-blur-md text-[9.5px] sm:text-[11px] font-semibold text-[#000000] shadow-sm tabular-nums">
                    {card.liveDot && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#22c55e] inline-block" />
                    )}
                    {card.badge.replace('● ', '')}
                  </span>
                </div>

                {/* Clean quiet bottom vignette */}
                <div className="relative z-10 p-2.5 sm:p-4 pt-6 sm:pt-10 bg-gradient-to-t from-[#0a0a0c]/80 via-[#0a0a0c]/25 to-transparent text-white">
                  <p className="text-[10.5px] sm:text-[12px] font-medium truncate">{card.handle}</p>
                  <p className="text-[9.5px] sm:text-[11px] text-white/80 truncate">{card.meta}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          TICKER + 02 · CLEAN NUMBERS STRIP
      ══════════════════════════════════════════ */}
      <div className="border-y border-[#eceae4] bg-white">
        <Ticker />
      </div>

      <section className="bg-white py-18 md:py-24 px-5 md:px-8 border-b border-[#eceae4]">
        <div className="max-w-[1040px] mx-auto grid grid-cols-2 md:grid-cols-4 gap-10 md:gap-6 md:divide-x divide-[#eceae4]">
          <div className="flex flex-col items-center md:items-start gap-1.5">
            <AnimatedNumber
              value={6}
              className="font-serif-display text-[52px] md:text-[64px] leading-[0.95] text-[#000000]"
            />
            <p className="text-[13.5px] text-[#4d5763] leading-[1.45] text-center md:text-left max-w-[180px]">
              confidence pillars scored every session
            </p>
          </div>

          <div className="flex flex-col items-center md:items-start md:pl-8 gap-1.5">
            <AnimatedNumber
              value={2}
              prefix="<"
              suffix="s"
              className="font-serif-display text-[52px] md:text-[64px] leading-[0.95] text-[#000000]"
            />
            <p className="text-[13.5px] text-[#4d5763] leading-[1.45] text-center md:text-left max-w-[180px]">
              Whisper + GPT OSS report turnaround
            </p>
          </div>

          <div className="flex flex-col items-center md:items-start md:pl-8 gap-1.5">
            <AnimatedNumber
              value={249}
              prefix="₹"
              className="font-serif-display text-[52px] md:text-[64px] leading-[0.95] text-[#1082fe]"
            />
            <p className="text-[13.5px] text-[#4d5763] leading-[1.45] text-center md:text-left max-w-[180px]">
              per month — unlimited drills &amp; tracks
            </p>
          </div>

          <div className="flex flex-col items-center md:items-start md:pl-8 gap-1.5">
            <AnimatedNumber
              value={100}
              suffix="%"
              className="font-serif-display text-[52px] md:text-[64px] leading-[0.95] text-[#000000]"
            />
            <p className="text-[13.5px] text-[#4d5763] leading-[1.45] text-center md:text-left max-w-[180px]">
              webcam landmarks stay in browser
            </p>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          03 · EXPLORE FEATURES (Architectural 2×2 Bento)
      ══════════════════════════════════════════ */}
      <section id="features" className="py-24 md:py-28 px-5 md:px-8 bg-[#fcfcfb]">
        <div className="max-w-[1100px] mx-auto">
          <div className="text-center mb-14 md:mb-16">
            <h2 className="font-serif-display text-[40px] md:text-[56px] leading-[1.04] text-[#000000] mb-4">
              Everything you need to speak{' '}
              <span className="italic text-[#1082fe]">calmly</span>
            </h2>
            <p className="text-[16px] text-[#4d5763] max-w-[460px] mx-auto">
              Live browser vision telemetry meets calm structure coaching and sharp AI feedback.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Feature Card 1 — Studio Viewfinder */}
            <div className="feature-bento-card surface-dualite card-interactive p-6 sm:p-8 flex flex-col justify-between min-h-[410px]">
              <div className="bg-[#fcfcfb] rounded-[16px] border border-[#eceae4] overflow-hidden mb-7">
                <div className="px-4 py-2.5 bg-white border-b border-[#eceae4] flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#d6d3cb]" />
                    <span className="w-2 h-2 rounded-full bg-[#d6d3cb]" />
                    <span className="w-2 h-2 rounded-full bg-[#d6d3cb]" />
                  </div>
                  <span className="text-[11px] font-medium text-[#4d5763]">
                    sparkyyy.app/studio
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10.5px] font-medium text-[#000000]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#22c55e]" /> Live
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 h-auto sm:h-[184px]">
                  <div className="sm:col-span-7 relative h-[145px] sm:h-auto overflow-hidden">
                    <DoodleSpeakerScene variant="studio" />
                  </div>
                  <div className="sm:col-span-5 p-4 bg-[#0a0a0c] text-white flex sm:flex-col justify-between gap-3">
                    <div>
                      <p className="text-[10.5px] text-white/50 mb-0.5">
                        Eye contact
                      </p>
                      <p className="text-[22px] sm:text-[24px] font-semibold leading-tight text-[#60a5fa] tabular-nums">
                        <AnimatedNumber value={84} suffix="%" />
                      </p>
                    </div>
                    <div>
                      <p className="text-[10.5px] text-white/50 mb-0.5">
                        Pace
                      </p>
                      <p className="text-[17px] sm:text-[18px] font-semibold leading-tight tabular-nums">
                        <AnimatedNumber value={142} suffix=" wpm" />
                      </p>
                    </div>
                    <p className="hidden sm:block text-[11px] text-white/65">Browser private</p>
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center gap-2 mb-2">
                  <SparkDoodle />
                  <h3 className="text-[21px] font-semibold tracking-[-0.025em] text-[#000000]">
                    Live Camera &amp; Mic Studio
                  </h3>
                </div>
                <p className="text-[14.5px] text-[#4d5763] leading-[1.6] mb-5">
                  MediaPipe landmarks and Web Audio meter your gaze, pace, and projection locally
                  without uploading a single frame of video.
                </p>
                <div className="flex flex-wrap gap-2">
                  {['Eye contact', 'WPM Pace', 'Projection'].map((tag) => (
                    <span
                      key={tag}
                      className="px-3 py-1 rounded-full bg-[#fcfcfb] border border-[#e6e4df] text-[12px] font-medium text-[#4d5763]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Feature Card 2 — Guided PREP Scorecard */}
            <div className="feature-bento-card surface-dualite card-interactive p-6 sm:p-8 flex flex-col justify-between min-h-[410px]">
              <div className="rounded-[16px] bg-[#fcfcfb] border border-[#eceae4] p-4 sm:p-5 mb-7 flex justify-center">
                <div className="w-full bg-white rounded-[14px] p-4 sm:p-5 border border-[#e8e6e1] space-y-4">
                  <div className="flex items-center justify-between text-[12px] font-medium text-[#000000]">
                    <span>Structure · PREP</span>
                    <span className="font-serif-italic text-[14px] text-[#1082fe]">auto-fade</span>
                  </div>

                  <div className="space-y-3">
                    {[
                      { label: 'P · Clear opening claim', num: 92 },
                      { label: 'R · Reason + causal link', num: 84 },
                      { label: 'E · Concrete evidence', num: 76 },
                    ].map((row) => (
                      <div key={row.label} className="space-y-1.5">
                        <div className="flex justify-between text-[12.5px]">
                          <span className="text-[#000000]">{row.label}</span>
                          <span className="font-semibold tabular-nums text-[#1082fe]">
                            <AnimatedNumber value={row.num} suffix="%" />
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-[#eff6ff] overflow-hidden">
                          <div
                            className="gsap-progress-fill h-1.5 rounded-full bg-[#1082fe]"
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
                  <h3 className="text-[21px] font-semibold tracking-[-0.025em] text-[#000000]">
                    Guided PREP &amp; STAR Captions
                  </h3>
                </div>
                <p className="text-[14.5px] text-[#4d5763] leading-[1.6] mb-5">
                  Subtle on-screen scaffolding keeps you structured under pressure, fading gradually
                  as your confidence climbs.
                </p>
                <div className="flex flex-wrap gap-2">
                  {['PREP', 'STAR', 'Auto-fade'].map((tag) => (
                    <span
                      key={tag}
                      className="px-3 py-1 rounded-full bg-[#fcfcfb] border border-[#e6e4df] text-[12px] font-medium text-[#4d5763]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Feature Card 3 — Personal Word Bank */}
            <div className="feature-bento-card surface-dualite card-interactive p-6 sm:p-8 flex flex-col justify-between min-h-[385px]">
              <div className="rounded-[16px] bg-[#fcfcfb] border border-[#eceae4] p-4 sm:p-5 mb-7 flex justify-center">
                <div className="w-full bg-white rounded-[14px] p-4 sm:p-5 border border-[#e8e6e1] space-y-3.5">
                  <div className="flex items-center justify-between text-[12px] font-medium text-[#000000]">
                    <span>Transcript analysis</span>
                    <span className="text-[#1082fe] font-semibold tabular-nums">
                      +<AnimatedNumber value={5} suffix=" saved" />
                    </span>
                  </div>

                  <p className="text-[13px] leading-[1.65] text-[#4d5763]">
                    &ldquo;...so <span className="px-1 py-0.5 rounded bg-[#fef3c7] text-[#92400e] font-medium">I think maybe</span> carbon tariffs offer a{' '}
                    <span className="px-1 py-0.5 rounded bg-[#eff6ff] text-[#1082fe] font-medium">very good</span> enforcement mechanism...&rdquo;
                  </p>

                  <div className="flex items-center justify-between gap-2 rounded-[10px] bg-[#fcfcfb] px-3.5 py-2.5 border border-[#eceae4] text-[12.5px]">
                    <span>
                      <span className="text-[#7c8490] line-through mr-1.5">very good</span>
                      <span className="font-semibold text-[#000000]">→ formidable</span>
                    </span>
                    <span className="text-[11.5px] font-semibold text-[#1082fe]">Saved</span>
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center gap-2 mb-2">
                  <SparkDoodle />
                  <h3 className="text-[21px] font-semibold tracking-[-0.025em] text-[#000000]">
                    Personal Word Bank
                  </h3>
                </div>
                <p className="text-[14.5px] text-[#4d5763] leading-[1.6] mb-5">
                  Whisper v3 spots filler spikes across natural Indian &amp; global accents while
                  GPT OSS extracts crisp phrasing upgrades.
                </p>
                <div className="flex flex-wrap gap-2">
                  {['Whisper v3', 'Filler count', 'Word Bank'].map((tag) => (
                    <span
                      key={tag}
                      className="px-3 py-1 rounded-full bg-[#fcfcfb] border border-[#e6e4df] text-[12px] font-medium text-[#4d5763]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Feature Card 4 — Adaptive Track Drills */}
            <div className="feature-bento-card surface-dualite card-interactive p-6 sm:p-8 flex flex-col justify-between min-h-[385px]">
              <div className="rounded-[16px] bg-[#fcfcfb] border border-[#eceae4] p-4 sm:p-5 mb-7 flex justify-center">
                <div className="w-full bg-white rounded-[14px] p-4 sm:p-5 border border-[#e8e6e1] space-y-2.5">
                  <div className="flex items-center justify-between text-[12px] font-medium text-[#000000] mb-1">
                    <span>Adaptive next queue</span>
                    <span className="font-serif-italic text-[14px] text-[#4d5763]">personalized</span>
                  </div>
                  {[
                    { track: 'MUN Crisis', prompt: 'Unannounced sanctions rebuttal', score: 'Next' },
                    { track: 'HR Round', prompt: 'High-stakes team disagreement', score: '84/100' },
                    { track: 'Seed Pitch', prompt: 'Why incumbents cannot copy', score: '91/100' },
                  ].map((item, idx) => (
                    <div
                      key={item.track}
                      className={`flex items-center justify-between gap-3 rounded-[10px] px-3.5 py-2.5 border ${
                        idx === 0
                          ? 'bg-[#eff6ff]/70 border-[#bfdbfe]'
                          : 'bg-[#fcfcfb] border-[#eceae4]'
                      }`}
                    >
                      <div className="min-w-0">
                        <span className="text-[11px] font-semibold text-[#1082fe] block">
                          {item.track}
                        </span>
                        <span className="text-[12.5px] text-[#000000] truncate block">
                          {item.prompt}
                        </span>
                      </div>
                      <span className="text-[11.5px] font-medium text-[#4d5763] tabular-nums shrink-0">
                        {item.score}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center gap-2 mb-2">
                  <SparkDoodle />
                  <h3 className="text-[21px] font-semibold tracking-[-0.025em] text-[#000000]">
                    Adaptive Track Drills
                  </h3>
                </div>
                <p className="text-[14.5px] text-[#4d5763] leading-[1.6] mb-5">
                  Every next prompt automatically targets your weakest pillar — pace, opening hook,
                  or pauses.
                </p>
                <div className="flex flex-wrap gap-2">
                  {['MUN', 'HR', 'Tech', 'Pitch'].map((tag) => (
                    <span
                      key={tag}
                      className="px-3 py-1 rounded-full bg-[#fcfcfb] border border-[#e6e4df] text-[12px] font-medium text-[#4d5763]"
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
          04 · HOW IT WORKS (Architectural Ascending Staircase)
      ══════════════════════════════════════════ */}
      <section id="how" className="py-24 md:py-28 px-5 md:px-8 haze-pastel-soft border-y border-[#eceae4]">
        <div className="max-w-[1120px] mx-auto">
          <div className="text-center max-w-[600px] mx-auto mb-14 md:mb-16">
            <h2 className="font-serif-display text-[40px] md:text-[56px] leading-[1.04] text-[#000000] mb-4">
              Your first confident speech{' '}
              <span className="italic text-[#1082fe]">in 4 steps</span>
            </h2>
            <p className="text-[16px] text-[#4d5763] mb-8">
              Four steps, each building on the last. Five calm minutes a day.
            </p>
            <Link
              href="/signup"
              className="btn-brilliant-primary !pl-5 !pr-2.5 !py-2 text-[14px] gap-2.5"
            >
              <span>Try your first 60s drill</span>
              <span className="w-6 h-6 rounded-full bg-white text-[#1082fe] inline-flex items-center justify-center shrink-0">
                <ArrowUpRight className="w-3.5 h-3.5 stroke-[2.25]" />
              </span>
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch lg:items-end">
            {staircaseSteps.map((s) => (
              <div
                key={s.num}
                className={`step-stair-card surface-dualite card-interactive p-6 md:p-7 flex flex-col justify-between ${s.heightClass}`}
              >
                <div>
                  <div className="flex items-baseline justify-between mb-8 pb-3 border-b border-[#eceae4]">
                    <span className="font-serif-display text-[34px] leading-none text-[#000000] tabular-nums">
                      {s.num}
                    </span>
                    <span className="font-serif-italic text-[16px] text-[#4d5763] inline-flex items-center gap-1.5">
                      <span
                        className="w-1.5 h-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: s.accentDot }}
                      />
                      {s.timing}
                    </span>
                  </div>

                  <h3 className="text-[18.5px] font-semibold tracking-[-0.02em] text-[#000000] mb-2">
                    {s.title}
                  </h3>
                  <p className="text-[13.5px] text-[#4d5763] leading-[1.6] mb-6">{s.body}</p>
                </div>

                <div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#fcfcfb] border border-[#e6e4df] text-[12px] font-medium text-[#000000] whitespace-nowrap tabular-nums">
                    <span className="text-[#1082fe] font-bold">↑</span>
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
            <span className="font-serif-italic text-[18px] text-[#4d5763] mr-1">Your session:</span>
            {[
              { lead: '10s', text: 'prep' },
              { lead: '60s', text: 'speak' },
              { lead: '<2s', text: 'report' },
              { lead: 'Save', text: '& level up' },
            ].map((chip) => (
              <span
                key={chip.lead}
                className="pill-taffy px-3.5 py-1.5 text-[13px] text-[#4d5763] gap-1"
              >
                <strong className="font-semibold text-[#000000] tabular-nums">{chip.lead}</strong>{' '}
                {chip.text}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          05 · REPORT BENTO (Clean Analytics + Modal)
      ══════════════════════════════════════════ */}
      <section id="report" className="py-24 md:py-28 px-5 md:px-8 bg-white">
        <div className="max-w-[1100px] mx-auto">
          <div className="text-center max-w-[540px] mx-auto mb-14">
            <h2 className="font-serif-display text-[40px] md:text-[56px] leading-[1.04] text-[#000000] mb-4">
              A report you&apos;ll{' '}
              <span className="italic text-[#1082fe]">actually read</span>
            </h2>
            <p className="text-[16px] text-[#4d5763] mb-7">
              After every 60-second drill: what clicked, what hesitated, and what to sharpen next.
            </p>
            <SampleReportModalButton />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mb-5">
            <div className="lg:col-span-8 card-taffy-dark p-6 sm:p-8 text-white flex flex-col justify-between">
              <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
                <div>
                  <p className="text-[12.5px] text-white/55 mb-1.5">{activeReport.subtitle}</p>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-[36px] md:text-[42px] font-semibold tracking-[-0.03em] leading-none tabular-nums">
                      <AnimatedNumber
                        key={`score-${reportView}`}
                        value={activeReport.score}
                        immediate={reportView !== 'week'}
                      />{' '}
                      <span className="font-serif-italic font-normal text-[38px] md:text-[44px]">
                        score
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#1082fe] text-[12px] font-medium text-white tabular-nums">
                      ▲ {activeReport.delta}
                    </span>
                  </div>
                </div>

                <div
                  role="tablist"
                  aria-label="Report view mode"
                  className="inline-flex items-center p-1 rounded-full bg-white/10 border border-white/10 text-[12px]"
                >
                  {(['week', 'session', 'track'] as const).map((tab) => {
                    const isActive = reportView === tab;
                    return (
                      <button
                        key={tab}
                        role="tab"
                        aria-selected={isActive}
                        type="button"
                        onClick={() => setReportView(tab)}
                        className={`px-3.5 py-1 rounded-full capitalize font-medium transition-all cursor-pointer ${
                          isActive
                            ? 'bg-white text-[#000000] shadow-sm'
                            : 'text-white/75 hover:text-white'
                        }`}
                      >
                        {tab}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="relative pt-2">
                <div
                  key={`callout-${reportView}`}
                  className="pixl-fade-slide flex items-center gap-2.5 bg-white text-[#000000] rounded-[14px] px-3.5 py-2 shadow-xl w-fit mb-2 sm:ml-auto"
                >
                  <span className="w-6 h-6 rounded-lg bg-[#eff6ff] text-[#1082fe] flex items-center justify-center shrink-0">
                    <Sparkles className="w-3.5 h-3.5" />
                  </span>
                  <div className="leading-tight">
                    <p className="text-[11.5px] font-semibold">{activeReport.calloutTitle}</p>
                    <p className="text-[10.5px] text-[#4d5763] tabular-nums">{activeReport.calloutSub}</p>
                  </div>
                </div>

                <svg viewBox="0 0 560 155" fill="none" className="w-full h-[145px]">
                  <defs>
                    <linearGradient id="taffyChartArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#1082fe" stopOpacity="0.38" />
                      <stop offset="100%" stopColor="#1082fe" stopOpacity="0" />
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
                      fill="#0a0a0c"
                      stroke="#60a5fa"
                      strokeWidth="2"
                    />
                  ))}
                  <circle
                    cx={activeReport.finalDot[0]}
                    cy={activeReport.finalDot[1]}
                    r="8"
                    fill="#1082fe"
                    fillOpacity="0.32"
                  />
                  <circle
                    cx={activeReport.finalDot[0]}
                    cy={activeReport.finalDot[1]}
                    r="4.5"
                    fill="#ffffff"
                    stroke="#1082fe"
                    strokeWidth="2.5"
                  />
                  {activeReport.labels.map(([lbl, x]) => (
                    <text
                      key={String(lbl)}
                      x={Number(x)}
                      y="150"
                      fontSize="10"
                      fill="rgba(255,255,255,0.5)"
                      textAnchor="middle"
                    >
                      {lbl}
                    </text>
                  ))}
                </svg>
              </div>
            </div>

            <div className="lg:col-span-4 flex flex-col gap-5">
              <div className="surface-dualite p-6 sm:p-7 flex-1 flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-medium text-[#4d5763]">
                    Eye contact this week
                  </span>
                  <span className="text-[11.5px] font-semibold text-[#1082fe] tabular-nums">▲ +14%</span>
                </div>
                <div className="flex items-end justify-between mt-4">
                  <div>
                    <p className="text-[38px] font-semibold tracking-[-0.03em] leading-none text-[#000000] tabular-nums">
                      <AnimatedNumber
                        key={`eye-${reportView}`}
                        value={activeReport.eyePct}
                        immediate={reportView !== 'week'}
                      />
                      <span className="font-serif-italic font-normal text-[34px]">%</span>
                    </p>
                    <p className="text-[12.5px] text-[#4d5763] mt-1.5">Up from 68% in Week 1</p>
                  </div>
                  <div className="w-9 h-9 rounded-[11px] bg-[#eff6ff] border border-[#bfdbfe] flex items-center justify-center text-[#1082fe]">
                    <Eye className="w-4 h-4" />
                  </div>
                </div>
              </div>

              <div className="surface-dualite p-6 sm:p-7 flex-1 flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-medium text-[#4d5763]">Avg speaking pace</span>
                  <span className="text-[11.5px] font-medium text-[#059669]">Ideal range</span>
                </div>
                <div className="flex items-end justify-between mt-4">
                  <div>
                    <p className="text-[34px] font-semibold tracking-[-0.03em] leading-none text-[#000000] tabular-nums">
                      <AnimatedNumber
                        key={`wpm-${reportView}`}
                        value={activeReport.wpm}
                        immediate={reportView !== 'week'}
                      />{' '}
                      <span className="font-serif-italic font-normal text-[26px]">wpm</span>
                    </p>
                    <p className="text-[12.5px] text-[#4d5763] mt-1.5">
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
                        stroke="#1082fe"
                        strokeWidth="5"
                        strokeLinecap="round"
                        fill="none"
                        strokeDasharray="132"
                        strokeDashoffset="34"
                        className="gsap-pace-ring"
                      />
                    </svg>
                    <Mic className="w-4 h-4 text-[#1082fe] absolute" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            <div className="md:col-span-5 surface-dualite p-6 sm:p-7">
              <div className="flex items-baseline justify-between mb-5">
                <h3 className="text-[16px] font-semibold text-[#000000]">Top moments scored</h3>
                <span className="font-serif-italic text-[15px] text-[#4d5763]">
                  the ones to repeat
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { rank: '1', label: 'Crisp hook', val: 91, accent: '#1082fe' },
                  { rank: '2', label: 'Zero um/uh', val: 100, accent: '#059669' },
                  { rank: '3', label: 'Clean close', val: 86, accent: '#d97706' },
                ].map((m) => (
                  <div
                    key={m.rank}
                    className="rounded-[14px] p-3.5 flex sm:flex-col items-center sm:items-start justify-between sm:min-h-[104px] bg-[#fcfcfb] border border-[#eceae4] gap-2"
                  >
                    <span className="w-5 h-5 rounded-full bg-[#0a0a0c] text-white text-[10px] font-semibold flex items-center justify-center shrink-0 tabular-nums">
                      {m.rank}
                    </span>
                    <div className="text-right sm:text-left">
                      <p className="text-[18px] font-semibold tabular-nums leading-none mb-1" style={{ color: m.accent }}>
                        <AnimatedNumber value={m.val} suffix="%" />
                      </p>
                      <p className="text-[11.5px] text-[#4d5763]">{m.label}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="md:col-span-4 surface-dualite p-6 sm:p-7">
              <h3 className="text-[16px] font-semibold text-[#000000] mb-4">
                Where your score came from
              </h3>
              <div className="h-2.5 rounded-full overflow-hidden flex gap-0.5 mb-5 bg-[#fcfcfb] border border-[#eceae4] p-0.5">
                <div className="h-full rounded-l-full bg-[#1082fe]" style={{ width: '28%' }} />
                <div className="h-full bg-[#60a5fa]" style={{ width: '24%' }} />
                <div className="h-full bg-[#f59e0b]" style={{ width: '22%' }} />
                <div className="h-full rounded-r-full bg-[#10b981]" style={{ width: '26%' }} />
              </div>
              <div className="space-y-2.5 text-[13px]">
                {[
                  { dot: '#1082fe', name: 'Structure (PREP)', num: 82 },
                  { dot: '#60a5fa', name: 'Eye Contact', num: 82 },
                  { dot: '#f59e0b', name: 'Vocab & Clarity', num: 74 },
                  { dot: '#10b981', name: 'Filler Control', num: 90 },
                ].map((r) => (
                  <div key={r.name} className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-[#000000]">
                      <span
                        className="w-2 h-2 rounded-full inline-block"
                        style={{ background: r.dot }}
                      />
                      {r.name}
                    </span>
                    <span className="font-semibold tabular-nums text-[#000000]">
                      <AnimatedNumber value={r.num} suffix="%" />
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="md:col-span-3 surface-dualite p-6 sm:p-7">
              <h3 className="font-serif-italic text-[20px] text-[#000000] mb-4">
                Drills queued next
              </h3>
              <div className="space-y-2.5">
                {['MUN 60s rebuttal', 'STAR conflict prompt', 'Drop "basically"'].map((task) => (
                  <div
                    key={task}
                    className="bg-[#fcfcfb] rounded-full px-3.5 py-2 flex items-center gap-2.5 border border-[#eceae4]"
                  >
                    <span className="w-4 h-4 rounded-full bg-[#1082fe] text-white flex items-center justify-center shrink-0">
                      <Check className="w-2.5 h-2.5 stroke-[2.8]" />
                    </span>
                    <span className="text-[12.5px] font-medium text-[#000000] truncate">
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
      <section className="py-24 md:py-28 px-5 md:px-8 bg-[#fcfcfb] border-t border-[#eceae4]">
        <div className="max-w-[1080px] mx-auto">
          <div className="text-center max-w-[540px] mx-auto mb-14">
            <h2 className="font-serif-display text-[40px] md:text-[54px] leading-[1.04] text-[#000000] mb-3">
              Practicing alone{' '}
              <span className="italic text-[#1082fe]">
                vs. with sparkyyy
              </span>
            </h2>
            <p className="text-[16px] text-[#4d5763]">
              Live vision telemetry, calm prompts, and measurable growth — ₹249 per month.
            </p>
          </div>

          <div className="relative grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
            <div
              aria-hidden="true"
              className="hidden md:flex items-center justify-center w-11 h-11 rounded-full bg-[#0a0a0c] text-white font-serif-italic text-[19px] shadow-xl absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 border-4 border-[#fcfcfb]"
            >
              vs
            </div>

            <div className="rounded-[20px] bg-[#f5f4f0] border border-[#e6e4df] p-7 sm:p-9 flex flex-col justify-between">
              <div>
                <h3 className="text-[19px] font-semibold tracking-[-0.02em] text-[#000000] mb-1">
                  Practicing in front of a mirror
                </h3>
                <p className="text-[13.5px] text-[#4d5763] mb-7">
                  Rehearsing scripted lines without pressure
                </p>

                <div className="flex flex-wrap gap-2">
                  {aloneItems.map((item) => (
                    <span
                      key={item}
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[12px] bg-white text-[13px] text-[#4d5763] border border-[#e6e4df]"
                    >
                      <X className="w-3.5 h-3.5 text-[#7c8490] shrink-0" />
                      {item}
                    </span>
                  ))}
                </div>
              </div>

              <p className="font-serif-italic text-[18px] text-[#4d5763] mt-9">
                Sound familiar?
              </p>
            </div>

            <div className="surface-dualite !border-[#1082fe]/35 p-7 sm:p-9 relative overflow-hidden">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-20 -right-20 w-56 h-56 rounded-full bg-[#1082fe]/[0.06] blur-2xl"
              />
              <div className="relative flex flex-wrap items-center justify-between gap-3 mb-1">
                <div className="flex items-center gap-2.5">
                  <SparkyyyMascot size={28} animate={false} />
                  <h3 className="text-[19px] font-semibold tracking-[-0.02em] text-[#000000]">
                    With sparkyyy
                  </h3>
                </div>
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#eff6ff] border border-[#bfdbfe] text-[11.5px] font-semibold text-[#1082fe] tabular-nums">
                  +<AnimatedNumber value={18} suffix=" pts in 7 days" />
                </span>
              </div>
              <p className="relative text-[13.5px] text-[#4d5763] mb-7">
                ₹249 per month — cancel anytime
              </p>

              <div className="relative space-y-2.5">
                {withSparkItems.map((item) => (
                  <div
                    key={item}
                    className="flex items-center gap-3 rounded-[12px] bg-[#fcfcfb] px-4 py-2.5 border border-[#eceae4]"
                  >
                    <span className="w-5 h-5 rounded-full bg-[#1082fe] text-white flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3 stroke-[2.8]" />
                    </span>
                    <span className="text-[14px] font-medium text-[#000000]">{item}</span>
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
      <section id="pricing" className="py-24 md:py-28 px-5 md:px-8 bg-white border-t border-[#eceae4]">
        <div className="max-w-[920px] mx-auto">
          <div className="text-center max-w-[520px] mx-auto mb-14">
            <h2 className="font-serif-display text-[40px] md:text-[56px] leading-[1.04] text-[#000000] mb-3">
              Simple,{' '}
              <span className="italic text-[#1082fe]">one-plan</span>{' '}
              pricing
            </h2>
            <p className="text-[16px] text-[#4d5763]">
              Everything unlocked across all 6 tracks for ₹249 per month.
            </p>
          </div>

          <div className="surface-dualite p-7 sm:p-10 md:p-12 relative overflow-hidden">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse 65% 50% at 85% 0%, rgba(16,130,254,0.06), transparent 65%)',
              }}
            />
            <div className="relative grid grid-cols-1 md:grid-cols-12 gap-10 items-center">
              <div className="md:col-span-8">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-7">
                  <div className="flex items-center gap-2">
                    <SparkDoodle />
                    <span className="font-serif-italic text-[19px] text-[#000000]">
                      All-access pass
                    </span>
                  </div>
                  <span className="pill-taffy px-3.5 py-1.5 text-[12px] font-medium text-[#000000] flex items-center gap-2">
                    <span className="text-[#1082fe]">★★★★★</span> Student favorite
                  </span>
                </div>

                <h3 className="text-[24px] font-semibold tracking-[-0.025em] text-[#000000] mb-1">
                  sparkyyy Pro
                </h3>
                <p className="text-[14.5px] text-[#4d5763] mb-7">
                  Unlimited drills across every speaking track, instant reports, and Word Bank.
                </p>

                <div className="flex items-baseline gap-1.5 mb-8 pb-8 border-b border-[#eceae4]">
                  <span className="font-serif-display text-[60px] md:text-[68px] leading-none text-[#000000] tabular-nums">
                    <AnimatedNumber value={249} prefix="₹" />
                  </span>
                  <span className="font-serif-italic text-[22px] text-[#4d5763]">/month</span>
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
                    <div key={item} className="flex items-center gap-2.5 text-[14px] text-[#000000]">
                      <span className="w-5 h-5 rounded-full bg-[#eff6ff] border border-[#bfdbfe] flex items-center justify-center shrink-0">
                        <Check className="w-3 h-3 text-[#1082fe] stroke-[2.8]" />
                      </span>
                      <span>{item}</span>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <Link
                    href="/signup"
                    className="btn-brilliant-primary !pl-6 !pr-3 !py-2.5 gap-3"
                  >
                    <span>Start at ₹249 / month</span>
                    <span className="w-6 h-6 rounded-full bg-white text-[#1082fe] inline-flex items-center justify-center shrink-0">
                      <ArrowUpRight className="w-3.5 h-3.5 stroke-[2.25]" />
                    </span>
                  </Link>
                  <span className="font-serif-italic text-[16px] text-[#4d5763]">
                    Cancel anytime · No lock-in
                  </span>
                </div>
              </div>

              <div className="md:col-span-4 flex justify-center">
                <div className="w-[216px] h-[274px] rounded-[20px] border border-[#e8e6e1] bg-white shadow-[0_18px_42px_-16px_rgba(17,17,17,0.18)] overflow-hidden relative flex flex-col justify-between transition-transform duration-300 hover:-translate-y-1">
                  <div className="absolute inset-0">
                    <DoodleSpeakerScene variant="vocab" />
                  </div>
                  <div className="relative z-10 p-3 flex justify-between">
                    <span className="px-2.5 py-1 rounded-full bg-white/95 backdrop-blur text-[#000000] text-[10.5px] font-semibold shadow-sm">
                      Unlimited drills
                    </span>
                  </div>
                  <div className="relative z-10 p-4 pt-10 bg-gradient-to-t from-[#0a0a0c]/80 via-[#0a0a0c]/25 to-transparent text-white">
                    <p className="text-[12px] font-medium">All 6 tracks included</p>
                    <p className="text-[10.5px] text-white/80">MUN · HR · Tech · GD · Pitch</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-3 text-[13px]">
            <span className="font-serif-italic text-[17px] text-[#4d5763] mr-1">
              Included every month
            </span>
            {[
              { icon: ShieldCheck, text: 'Browser video privacy' },
              { icon: Clock, text: '<2s Whisper scoring' },
              { icon: BookOpen, text: 'Word Bank saves' },
            ].map(({ icon: Icon, text }) => (
              <span
                key={text}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#fcfcfb] border border-[#e6e4df] text-[#4d5763]"
              >
                <Icon className="w-3.5 h-3.5 text-[#1082fe]" />
                {text}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          08 · TRACK BASELINE CONFIGURATOR
      ══════════════════════════════════════════ */}
      <section className="py-16 px-5 md:px-8 bg-[#fcfcfb] border-t border-[#eceae4]">
        <div className="max-w-[1060px] mx-auto rounded-[24px] p-7 sm:p-11 md:p-14 border border-[#e8e6e1] bg-white grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-5">
            <SparkDoodle />
            <h2 className="font-serif-display text-[38px] md:text-[50px] leading-[1.04] text-[#000000]">
              Configure your{' '}
              <span className="italic text-[#1082fe]">first drill</span>
            </h2>
            <p className="text-[15.5px] text-[#4d5763] leading-[1.65] max-w-[420px]">
              Pick your speaking track and drill length — preview a real unprompted question before
              stepping into the studio.
            </p>
            <ul className="space-y-3 pt-1">
              {[
                'Your first 60 seconds, scored across 6 pillars',
                'Weak phrases extracted with crisp upgrades',
                'Exact pace (WPM) & eye contact % tracked live',
              ].map((line) => (
                <li key={line} className="flex items-center gap-3 text-[14.5px] text-[#000000]">
                  <span className="w-5 h-5 rounded-full bg-[#0a0a0c] text-white flex items-center justify-center shrink-0">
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
      <section id="faq" className="py-24 md:py-28 px-5 md:px-8 bg-white border-t border-[#eceae4]">
        <div className="max-w-[1060px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-28">
            <div>
              <SparkDoodle className="mb-3" />
              <h2 className="font-serif-display text-[38px] md:text-[48px] leading-[1.04] text-[#000000] mb-3">
                Questions,{' '}
                <span className="italic text-[#1082fe]">answered</span>
              </h2>
              <p className="text-[15px] text-[#4d5763] leading-[1.65]">
                Everything speakers ask before their first 60-second drill. Still curious? Jump in
                and try a session.
              </p>
            </div>

            <div className="surface-dualite p-6 sm:p-7 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <SparkyyyMascot size={46} animate={false} />
                <span className="pill-taffy px-3 py-1.5 text-[12px] font-medium text-[#000000]">
                  Ask anything
                </span>
              </div>
              <div>
                <p className="text-[15.5px] font-semibold text-[#000000]">
                  Train live with sparkyyy
                </p>
                <p className="text-[12.5px] text-[#4d5763] flex items-center gap-1.5 mt-1">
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
      <section className="py-14 px-5 md:px-8 bg-white">
        <div className="max-w-[900px] mx-auto">
          <div className="card-taffy-dark text-white text-center py-14 sm:py-16 px-7 md:px-14 rounded-[24px] relative overflow-hidden">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse 65% 50% at 50% 0%, rgba(16,130,254,0.28), transparent 70%)',
              }}
            />
            <div className="relative">
              <div className="flex justify-center mb-5">
                <SparkyyyMascot size={82} mood="breathe" />
              </div>
              <h2 className="font-serif-display text-[36px] md:text-[50px] leading-[1.04] mb-4">
                Your first session is{' '}
                <span className="italic text-[#60a5fa]">waiting</span>
              </h2>
              <p className="text-[15.5px] text-white/75 mb-9 max-w-[440px] mx-auto leading-[1.6]">
                Pick your track, speak for 60 seconds unprompted, and get your full 6-pillar
                confidence report in under two seconds.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-4">
                <Link
                  href="/signup"
                  className="btn-brilliant-primary !pl-6 !pr-3 !py-2.5 text-[14.5px] gap-3"
                >
                  <span>Start practicing — ₹249/mo</span>
                  <span className="w-6 h-6 rounded-full bg-white text-[#1082fe] inline-flex items-center justify-center shrink-0">
                    <ArrowUpRight className="w-3.5 h-3.5 stroke-[2.25]" />
                  </span>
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
          11 · FOOTER + EDITORIAL WATERMARK
      ══════════════════════════════════════════ */}
      </main>

      <footer className="haze-hero pt-14 pb-0 px-5 md:px-8 overflow-hidden border-t border-[#eceae4]">
        <div className="max-w-[1100px] mx-auto">
          <div className="surface-dualite p-7 sm:p-10 md:p-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pb-10 border-b border-[#eceae4]">
              <div className="lg:col-span-6 space-y-4">
                <h3 className="font-serif-display text-[32px] md:text-[36px] leading-tight text-[#000000]">
                  Speak clearly,{' '}
                  <span className="italic text-[#1082fe]">every session</span>
                </h3>
                <p className="text-[14.5px] text-[#4d5763] max-w-[360px] leading-[1.6]">
                  One 60-second unprompted test a day builds poise, structure, and camera presence —
                  ₹249 per month.
                </p>
                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <Link href="/signup" className="btn-brilliant-primary !px-5 !py-2.5 text-[13.5px]">
                    Start practicing
                  </Link>
                  <Link
                    href="/login"
                    className="pill-taffy px-5 py-2.5 text-[13.5px] font-medium text-[#000000]"
                  >
                    Sign in
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-6 grid grid-cols-2 sm:grid-cols-3 gap-8 text-[13.5px]">
                <div className="space-y-3">
                  <p className="font-semibold text-[#000000]">Tracks</p>
                  <ul className="space-y-2 text-[#4d5763]">
                    <li>
                      <a href="#features" className="hover:text-[#000000] transition-colors">
                        MUN &amp; Diplomacy
                      </a>
                    </li>
                    <li>
                      <a href="#features" className="hover:text-[#000000] transition-colors">
                        HR &amp; Behavioral
                      </a>
                    </li>
                    <li>
                      <a href="#features" className="hover:text-[#000000] transition-colors">
                        Tech Interviews
                      </a>
                    </li>
                    <li>
                      <a href="#features" className="hover:text-[#000000] transition-colors">
                        Founder Pitch
                      </a>
                    </li>
                  </ul>
                </div>

                <div className="space-y-3">
                  <p className="font-semibold text-[#000000]">Product</p>
                  <ul className="space-y-2 text-[#4d5763]">
                    <li>
                      <a href="#how" className="hover:text-[#000000] transition-colors">
                        How it works
                      </a>
                    </li>
                    <li>
                      <a href="#report" className="hover:text-[#000000] transition-colors">
                        Sample report
                      </a>
                    </li>
                    <li>
                      <a href="#pricing" className="hover:text-[#000000] transition-colors">
                        Pricing (₹249/mo)
                      </a>
                    </li>
                    <li>
                      <a href="#faq" className="hover:text-[#000000] transition-colors">
                        FAQ
                      </a>
                    </li>
                  </ul>
                </div>

                <div className="space-y-3">
                  <p className="font-semibold text-[#000000]">Account</p>
                  <ul className="space-y-2 text-[#4d5763]">
                    <li>
                      <Link href="/signup" className="hover:text-[#000000] transition-colors">
                        Get started
                      </Link>
                    </li>
                    <li>
                      <Link href="/login" className="hover:text-[#000000] transition-colors">
                        Sign in
                      </Link>
                    </li>
                    <li>
                      <Link href="/privacy" className="hover:text-[#000000] transition-colors">
                        Privacy Policy
                      </Link>
                    </li>
                    <li>
                      <Link href="/terms" className="hover:text-[#000000] transition-colors">
                        Terms of Service
                      </Link>
                    </li>
                    <li>
                      <a href="mailto:hello@sparkyyy.app" className="hover:text-[#000000] transition-colors">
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
                <span className="font-brand text-[20px] font-extrabold tracking-[-0.04em] text-[#000000]">
                  sparkyyy
                </span>
              </Link>
              <p className="text-[12.5px] text-[#4d5763]">
                © 2026 sparkyyy. Built for calm unprompted speaking.
              </p>
              <p className="font-serif-italic text-[15px] text-[#4d5763]">
                speak like you mean it.
              </p>
            </div>
          </div>

          <div
            aria-hidden="true"
            className="text-center select-none pointer-events-none pb-2 sm:pb-0 sm:-mb-4 md:-mb-8 pt-4"
          >
            <span className="font-brand font-extrabold text-[clamp(3.6rem,16vw,12.5rem)] tracking-[-0.05em] leading-[0.86] text-[#000000]/[0.045] block">
              sparkyyy
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
