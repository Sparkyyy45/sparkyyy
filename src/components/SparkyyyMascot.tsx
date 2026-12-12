'use client';

import React, { useEffect, useId, useRef } from 'react';
import gsap from 'gsap';

interface SparkyyyProps {
  size?: number;
  className?: string;
  animate?: boolean;
  mood?: 'idle' | 'wave' | 'breathe' | 'celebrate' | 'alert';
}

export default function SparkyyyMascot({
  size = 110,
  className = '',
  animate = true,
  mood = 'wave',
}: SparkyyyProps) {
  const uid = useId().replace(/:/g, '');
  const sunBodyId = `sunBody-${uid}`;
  const sunRimId = `sunRim-${uid}`;
  const rayGradId = `rayGrad-${uid}`;
  const shadesGradId = `shadesGrad-${uid}`;
  const lensShineId = `lensShine-${uid}`;
  const sunShadowId = `sunShadow-${uid}`;
  const glowFilterId = `glowFilter-${uid}`;

  const rootRef = useRef<SVGSVGElement>(null);
  const raysRef = useRef<SVGGElement>(null);
  const bodyRef = useRef<SVGGElement>(null);
  const glintRef = useRef<SVGPathElement>(null);

  useEffect(() => {
    if (!animate || !rootRef.current) return;

    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      // Confident float for the whole mascot
      gsap.to(rootRef.current, {
        y: mood === 'celebrate' ? -9 : mood === 'breathe' ? -10 : mood === 'alert' ? -3 : -6,
        duration: mood === 'celebrate' ? 1.2 : mood === 'breathe' ? 2.6 : 2.1,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });

      // Slow ray rotation — centered at 128,128
      if (raysRef.current) {
        gsap.to(raysRef.current, {
          rotation: 360,
          svgOrigin: '128 128',
          duration: mood === 'celebrate' ? 22 : mood === 'alert' ? 90 : 60,
          repeat: -1,
          ease: 'none',
        });
      }

      // Very subtle body breathe/sway
      if (bodyRef.current) {
        gsap.to(bodyRef.current, {
          scaleX: 1.015,
          scaleY: 0.985,
          svgOrigin: '128 128',
          duration: 2.1,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });
      }

      // Lens reflection glint — recurring flash
      if (glintRef.current) {
        gsap.fromTo(
          glintRef.current,
          { opacity: 0.2 },
          {
            opacity: 0.85,
            duration: 0.5,
            repeat: -1,
            repeatDelay: 3.5,
            yoyo: true,
            ease: 'power2.inOut',
          }
        );
      }
    });

    return () => mm.revert();
  }, [animate, mood]);

  return (
    <svg
      ref={rootRef}
      width={size}
      height={size}
      viewBox="0 0 256 256"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`select-none shrink-0 overflow-visible ${className}`}
      aria-label="Sparkyyy sun mascot with sunglasses"
    >
      <defs>
        {/* Rich 2.5D sun gradient — warm top highlight, deep amber base */}
        <radialGradient id={sunBodyId} cx="38%" cy="28%" r="68%" gradientUnits="objectBoundingBox">
          <stop offset="0%" stopColor="#FFF9A0" />
          <stop offset="30%" stopColor="#FFD600" />
          <stop offset="70%" stopColor="#FFA800" />
          <stop offset="100%" stopColor="#E07300" />
        </radialGradient>

        {/* Inner rim shadow to give 3D depth */}
        <radialGradient id={sunRimId} cx="50%" cy="50%" r="50%">
          <stop offset="68%" stopColor="transparent" />
          <stop offset="100%" stopColor="#C85C00" stopOpacity="0.28" />
        </radialGradient>

        {/* Ray gradient */}
        <linearGradient id={rayGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFE033" />
          <stop offset="100%" stopColor="#FF9800" />
        </linearGradient>

        {/* Glossy black shades gradient */}
        <linearGradient id={shadesGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2a2a2a" />
          <stop offset="100%" stopColor="#050505" />
        </linearGradient>

        {/* Lens inner shine */}
        <linearGradient id={lensShineId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.04" />
        </linearGradient>

        {/* Drop shadow filter */}
        <filter id={sunShadowId} x="-20%" y="-20%" width="140%" height="150%">
          <feDropShadow dx="0" dy="6" stdDeviation="8" floodColor="#B85000" floodOpacity="0.22" />
        </filter>

        <filter id={glowFilterId} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Soft ambient shadow on ground */}
      <ellipse cx="128" cy="236" rx="52" ry="8" fill="#000000" fillOpacity="0.07" />

      {/* ── RAYS ── centered at 128,128 */}
      <g ref={raysRef}>
        {/* 8 long rounded rays */}
        {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
          <rect
            key={`lr-${angle}`}
            x="122"
            y="8"
            width="12"
            height="38"
            rx="6"
            fill={`url(#${rayGradId})`}
            transform={`rotate(${angle} 128 128)`}
          />
        ))}
        {/* 8 short accent rays between long ones */}
        {[22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5, 337.5].map((angle) => (
          <rect
            key={`sr-${angle}`}
            x="123"
            y="22"
            width="10"
            height="22"
            rx="5"
            fill={`url(#${rayGradId})`}
            fillOpacity="0.75"
            transform={`rotate(${angle} 128 128)`}
          />
        ))}
      </g>

      {/* ── SUN BODY ── */}
      <g ref={bodyRef} filter={`url(#${sunShadowId})`}>
        {/* Main orb */}
        <circle cx="128" cy="128" r="68" fill={`url(#${sunBodyId})`} />
        {/* Inner rim depth ring */}
        <circle cx="128" cy="128" r="68" fill={`url(#${sunRimId})`} />
        {/* Top-left specular highlight blob */}
        <ellipse
          cx="102"
          cy="93"
          rx="26"
          ry="13"
          transform="rotate(-32 102 93)"
          fill="#ffffff"
          fillOpacity="0.42"
        />
        {/* Secondary smaller highlight */}
        <ellipse
          cx="148"
          cy="82"
          rx="10"
          ry="6"
          transform="rotate(-18 148 82)"
          fill="#ffffff"
          fillOpacity="0.22"
        />
        {/* Bottom rim darkening for 2.5D pop */}
        <path
          d="M78 168 C94 192, 162 192, 178 168"
          stroke="#C86000"
          strokeOpacity="0.28"
          strokeWidth="5"
          strokeLinecap="round"
          fill="none"
        />
      </g>

      {/* ── SUNGLASSES ── big bold aviator style, tilted dynamically by mood */}
      <g transform={mood === 'alert' ? 'rotate(-7 128 118)' : mood === 'celebrate' ? 'rotate(2 128 118)' : 'rotate(-3 128 118)'}>
        {/* Frame bridge connector */}
        <rect x="120" y="107" width="16" height="5" rx="2.5" fill={`url(#${shadesGradId})`} />

        {/* Left lens outer shape */}
        <rect x="58" y="98" width="58" height="40" rx="14" fill={`url(#${shadesGradId})`} />
        {/* Left lens inner shine */}
        <rect x="62" y="101" width="50" height="34" rx="12" fill={`url(#${lensShineId})`} />
        {/* Left lens glint streak */}
        <path
          ref={glintRef}
          d="M68 103 L80 103 L70 128 L60 128 Z"
          fill="#ffffff"
          fillOpacity="0.6"
        />

        {/* Right lens outer shape */}
        <rect x="140" y="98" width="58" height="40" rx="14" fill={`url(#${shadesGradId})`} />
        {/* Right lens inner shine */}
        <rect x="144" y="101" width="50" height="34" rx="12" fill={`url(#${lensShineId})`} />
        {/* Right lens glint streak */}
        <path
          d="M148 103 L160 103 L150 128 L140 128 Z"
          fill="#ffffff"
          fillOpacity="0.45"
        />

        {/* Left temple arm */}
        <path
          d="M58 110 L38 108"
          stroke={`url(#${shadesGradId})`}
          strokeWidth="5"
          strokeLinecap="round"
        />
        {/* Right temple arm */}
        <path
          d="M198 110 L218 108"
          stroke={`url(#${shadesGradId})`}
          strokeWidth="5"
          strokeLinecap="round"
        />

        {/* Top frame ridge for 3D pop */}
        <path
          d="M60 100 Q87 94 116 98 M140 98 Q169 94 196 100"
          stroke="#444444"
          strokeWidth="2.5"
          strokeLinecap="round"
          fill="none"
          strokeOpacity="0.6"
        />
      </g>

      {/* ── MOUTH ── reacts to Sparkyyy's live coaching mood */}
      {mood === 'alert' ? (
        <>
          <path
            d="M112 162 Q126 154 142 160"
            stroke="#1a1a1a"
            strokeWidth="5.5"
            strokeLinecap="round"
            fill="none"
          />
          <circle cx="144" cy="159" r="3" fill="#1a1a1a" />
        </>
      ) : (
        <>
          <path
            d="M111 152 L145 152 C146 165, 140 174, 128 174 C116 174, 110 165, 111 152 Z"
            fill="#1a1a1a"
          />
          <rect x="115" y="152" width="26" height="8" rx="4" fill="#ffffff" fillOpacity="0.9" />
          <path
            d="M118 169 C122 164, 134 164, 138 169 C135 174, 121 174, 118 169 Z"
            fill="#F87171"
          />
        </>
      )}

      {/* Subtle cheek blush spots */}
      <ellipse cx="94" cy="148" rx="10" ry="6" fill="#FFB347" fillOpacity="0.28" />
      <ellipse cx="162" cy="148" rx="10" ry="6" fill="#FFB347" fillOpacity="0.28" />
    </svg>
  );
}
