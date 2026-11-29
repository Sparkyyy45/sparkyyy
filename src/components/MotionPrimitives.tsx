'use client';

import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Eye, Mic, Wind } from 'lucide-react';
import SparkyyyMascot from './SparkyyyMascot';

gsap.registerPlugin(ScrollTrigger);

/**
 * ReactBits-inspired Magnet button wrapper
 */
export function Magnet({
  children,
  strength = 0.22,
  className = '',
}: {
  children: React.ReactNode;
  strength?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  function handleMove(e: React.MouseEvent<HTMLDivElement>) {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const x = (e.clientX - (rect.left + rect.width / 2)) * strength;
    const y = (e.clientY - (rect.top + rect.height / 2)) * strength;
    gsap.to(ref.current, { x, y, duration: 0.35, ease: 'power2.out' });
  }

  function handleLeave() {
    if (!ref.current) return;
    gsap.to(ref.current, { x: 0, y: 0, duration: 0.5, ease: 'elastic.out(1, 0.4)' });
  }

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={`inline-block ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * ReactBits-inspired SpotlightCard
 */
export function SpotlightCard({
  children,
  className = '',
  spotlightColor = 'rgba(242, 140, 56, 0.14)',
  style,
}: {
  children: React.ReactNode;
  className?: string;
  spotlightColor?: string;
  style?: React.CSSProperties;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x: 0, y: 0, opacity: 0 });

  function handleMove(e: React.MouseEvent<HTMLDivElement>) {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    setPos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      opacity: 1,
    });
  }

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMove}
      onMouseLeave={() => setPos((p) => ({ ...p, opacity: 0 }))}
      style={style}
      className={`relative overflow-hidden ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: pos.opacity,
          background: `radial-gradient(420px circle at ${pos.x}px ${pos.y}px, ${spotlightColor}, transparent 65%)`,
        }}
      />
      <div className="relative z-10 h-full flex flex-col justify-between">{children}</div>
    </div>
  );
}

/**
 * Brilliant.org-style Fanned Lesson Card Arc at the bottom of the Hero
 */
export function ReactBitsArenaCards() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('[data-bounce-card]', {
        y: 28,
        duration: 0.6,
        stagger: 0.06,
        ease: 'power2.out',
        clearProps: 'transform',
      });
    }, containerRef);
    return () => ctx.revert();
  }, []);

  const cards = [
    { id: 'eye', title: 'Track your eye contact.', baseRotate: -8, baseY: 34 },
    { id: 'pace', title: 'Lock in a calm pace.', baseRotate: -4, baseY: 12 },
    { id: 'sparkyyy', title: 'Speak with sparkyyy.', baseRotate: 0, baseY: 0, isCenter: true },
    { id: 'prep', title: 'Structure with PREP.', baseRotate: 4, baseY: 12 },
    { id: 'score', title: 'Watch your score rise.', baseRotate: 8, baseY: 34 },
  ];

  return (
    <div ref={containerRef} className="relative max-w-[1160px] mx-auto pt-4 overflow-hidden pb-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end px-2">
        {cards.map((c, i) => {
          const isHovered = hoveredIdx === i;
          const pushX = hoveredIdx === null ? 0 : i < hoveredIdx ? -8 : i > hoveredIdx ? 8 : 0;

          return (
            <div
              key={c.id}
              data-bounce-card
              onMouseEnter={() => setHoveredIdx(i)}
              onMouseLeave={() => setHoveredIdx(null)}
              style={{
                transform: isHovered
                  ? 'translateY(-8px) rotate(0deg) scale(1.03)'
                  : `translateX(${pushX}px) translateY(${c.baseY}px) rotate(${c.baseRotate}deg)`,
                zIndex: isHovered ? 30 : c.isCenter ? 15 : 10 - Math.abs(i - 2),
              }}
              className={`${
                c.isCenter ? 'order-first lg:order-none' : ''
              } bg-white rounded-[22px] border border-[#e5e4e2] p-5 text-center shadow-[0_12px_32px_rgba(0,0,0,0.07)] min-h-[235px] flex flex-col justify-between transition-all duration-300 ease-out cursor-pointer`}
            >
              <div className="text-[13px] font-medium text-[#111111]">{c.title}</div>

              <div className="my-3 flex items-center justify-center">
                {c.id === 'eye' && (
                  <svg viewBox="0 0 120 90" className="w-28 h-20">
                    <rect x="10" y="10" width="100" height="70" rx="12" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="2" />
                    <circle cx="60" cy="40" r="14" fill="#eff6ff" stroke="#2563eb" strokeWidth="2.5" />
                    <circle cx="60" cy="40" r="5" fill="#2563eb" />
                    <path d="M36 70 C42 58, 78 58, 84 70" fill="#2563eb" fillOpacity="0.14" />
                  </svg>
                )}
                {c.id === 'pace' && (
                  <svg viewBox="0 0 120 90" className="w-28 h-20">
                    <path d="M20 68 A 40 40 0 0 1 100 68" fill="none" stroke="#e2e8f0" strokeWidth="8" strokeLinecap="round" />
                    <path d="M20 68 A 40 40 0 0 1 84 36" fill="none" stroke="#2563eb" strokeWidth="8" strokeLinecap="round" />
                    <text x="60" y="66" textAnchor="middle" fontSize="16" fontWeight="700" fill="#111111">142</text>
                  </svg>
                )}
                {c.id === 'sparkyyy' && <SparkyyyMascot size={94} mood="wave" />}
                {c.id === 'prep' && (
                  <svg viewBox="0 0 120 90" className="w-28 h-20">
                    <rect x="12" y="20" width="20" height="52" rx="6" fill="#eff6ff" stroke="#bfdbfe" strokeWidth="1.5" />
                    <rect x="37" y="20" width="20" height="52" rx="6" fill="#2563eb" />
                    <rect x="62" y="20" width="20" height="52" rx="6" fill="#eff6ff" stroke="#bfdbfe" strokeWidth="1.5" />
                    <rect x="87" y="20" width="20" height="52" rx="6" fill="#111111" />
                  </svg>
                )}
                {c.id === 'score' && (
                  <svg viewBox="0 0 120 90" className="w-28 h-20">
                    <path d="M14 70 C36 66, 52 46, 72 40 C90 34, 100 20, 108 16" fill="none" stroke="#2563eb" strokeWidth="3" strokeLinecap="round" />
                    <circle cx="108" cy="16" r="5" fill="#2563eb" stroke="#ffffff" strokeWidth="2" />
                  </svg>
                )}
              </div>

              <div className="text-[12px] font-medium text-[#6f6f6f]">
                {c.id === 'eye' && '84% lens focus'}
                {c.id === 'pace' && '142 WPM steady'}
                {c.id === 'sparkyyy' && '0ms live cues'}
                {c.id === 'prep' && 'Point → Example'}
                {c.id === 'score' && '+18 vs Week 1'}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * GSAP ScrollTrigger Motion Root — never hides content at opacity 0 on anchor jumps or mobile
 */
export function GsapMotionRoot({ children }: { children: React.ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // Subtle upward settle for hero items (always visible, never stuck at opacity 0)
        gsap.from('[data-hero-item]', {
          y: 14,
          duration: 0.55,
          stagger: 0.06,
          ease: 'power2.out',
          clearProps: 'transform',
        });

        // Subtle upward settle for scroll sections (always readable even on instant anchor jump)
        gsap.utils.toArray<HTMLElement>('[data-gsap-group]').forEach((group) => {
          const items = group.querySelectorAll('[data-gsap-card]');
          if (!items.length) return;
          gsap.from(items, {
            y: 18,
            duration: 0.5,
            stagger: 0.06,
            ease: 'power2.out',
            clearProps: 'transform',
            scrollTrigger: {
              trigger: group,
              start: 'top 92%',
              once: true,
            },
          });
        });

        gsap.utils.toArray<HTMLElement>('[data-count-to]').forEach((el) => {
          const target = Number(el.dataset.countTo || 0);
          const prefix = el.dataset.prefix || '';
          const obj = { val: 0 };
          gsap.to(obj, {
            val: target,
            duration: 1.0,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: el,
              start: 'top 92%',
              once: true,
            },
            onUpdate: () => {
              el.textContent = `${prefix}${Math.round(obj.val)}`;
            },
          });
        });
      });
    }, rootRef);

    return () => ctx.revert();
  }, []);

  return <div ref={rootRef}>{children}</div>;
}

/**
 * Interactive Live Cue Previewer
 */
export function InteractiveSparkyyyDemo() {
  const [activeCue, setActiveCue] = useState<'eye' | 'breathe' | 'volume'>('breathe');
  const mascotWrapRef = useRef<HTMLDivElement>(null);

  const cues = {
    eye: {
      label: 'Eye Contact',
      cueText: 'Look into the camera lens',
      detail: 'Gaze drifted 18° left for 2.6s',
      icon: Eye,
      bg: '#eef6f1',
    },
    breathe: {
      label: 'Pace & Breath',
      cueText: 'Breathe · slow down slightly',
      detail: 'Pace hit 172 WPM — target 135–150',
      icon: Wind,
      bg: '#fce6d4',
    },
    volume: {
      label: 'Vocal Energy',
      cueText: 'Project a little louder',
      detail: 'Mic level dipped below -42 dBFS',
      icon: Mic,
      bg: '#deecf5',
    },
  };

  useEffect(() => {
    if (!mascotWrapRef.current) return;
    if (activeCue === 'breathe') {
      gsap.fromTo(
        mascotWrapRef.current,
        { scale: 0.94 },
        { scale: 1.06, duration: 1.4, repeat: 1, yoyo: true, ease: 'sine.inOut' }
      );
    } else if (activeCue === 'eye') {
      gsap.fromTo(
        mascotWrapRef.current,
        { x: -6 },
        { x: 0, duration: 0.45, ease: 'back.out(2)' }
      );
    } else {
      gsap.fromTo(
        mascotWrapRef.current,
        { y: 6 },
        { y: -4, duration: 0.35, ease: 'power2.out', yoyo: true, repeat: 1 }
      );
    }
  }, [activeCue]);

  const current = cues[activeCue];
  const ActiveIcon = current.icon;

  return (
    <div className="bg-white rounded-[22px] p-5 border border-[#1111110d] space-y-4">
      <div className="flex flex-wrap items-center gap-2 border-b border-[#1111110d] pb-3">
        {(Object.keys(cues) as Array<'eye' | 'breathe' | 'volume'>).map((key) => {
          const active = activeCue === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setActiveCue(key)}
              className={`px-3 py-1.5 text-[12px] font-medium rounded-lg transition-colors cursor-pointer ${
                active
                  ? 'bg-[#111111] text-white'
                  : 'bg-[#f5f4f2] text-[#6f6f6f] hover:text-[#111111]'
              }`}
            >
              {cues[key].label}
            </button>
          );
        })}
      </div>

      <div
        className="rounded-[16px] p-4 flex items-center gap-4 transition-colors duration-300"
        style={{ backgroundColor: current.bg }}
      >
        <div ref={mascotWrapRef} className="shrink-0">
          <SparkyyyMascot size={66} animate={false} />
        </div>
        <div className="min-w-0">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#6f6f6f] mb-0.5">
            <ActiveIcon className="w-3.5 h-3.5 text-[#111111]" />
            <span>sparkyyy live cue</span>
          </div>
          <div className="text-[16px] font-medium text-[#111111] tracking-[-0.02em]">
            &ldquo;{current.cueText}&rdquo;
          </div>
          <div className="text-[12px] text-[#6f6f6f] mt-0.5">{current.detail}</div>
        </div>
      </div>
    </div>
  );
}
