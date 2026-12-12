'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import gsap from 'gsap';

export type SpeakerVariant = 'mun' | 'hr' | 'vocab' | 'pitch' | 'studio';

const variantPhotos: Record<SpeakerVariant, { src: string; alt: string; position: string }> = {
  mun: {
    src: '/images/speaker-mun.jpg',
    alt: 'Speaker talking calmly into a studio condenser microphone',
    position: 'object-[50%_20%]',
  },
  hr: {
    src: '/images/speaker-hr.jpg',
    alt: 'Candidate smiling calmly during a behavioral interview video call',
    position: 'object-[50%_22%]',
  },
  vocab: {
    src: '/images/speaker-vocab.jpg',
    alt: 'Student speaker with studio headphones practicing clarity',
    position: 'object-[50%_20%]',
  },
  pitch: {
    src: '/images/speaker-pitch.jpg',
    alt: 'Founder pitching with a clip-on microphone in sunlit workspace',
    position: 'object-[50%_18%]',
  },
  studio: {
    src: '/images/speaker-studio.jpg',
    alt: 'Speaker on laptop webcam with broadcast microphone in sunlit room',
    position: 'object-[55%_22%]',
  },
};

export function DoodleSpeakerScene({
  variant,
  className = '',
  priority = false,
}: {
  variant: SpeakerVariant;
  className?: string;
  priority?: boolean;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [imgError, setImgError] = useState(false);
  const photo = variantPhotos[variant];

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || imgError) return;

    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.to('.photo-ken-burns', {
        scale: 1.04,
        duration: 7,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });
    }, wrapRef);

    return () => mm.revert();
  }, [variant, imgError]);

  return (
    <div
      ref={wrapRef}
      className={`relative w-full h-full overflow-hidden select-none pointer-events-none bg-gradient-to-br from-[#f5f4f0] to-[#eae6de] ${className}`}
    >
      {!imgError && (
        <Image
          src={photo.src}
          alt={photo.alt}
          fill
          sizes="(max-width: 640px) 220px, (max-width: 1024px) 320px, 440px"
          quality={78}
          priority={priority}
          loading={priority ? undefined : 'lazy'}
          onError={() => setImgError(true)}
          className={`photo-ken-burns object-cover ${photo.position}`}
        />
      )}
    </div>
  );
}
