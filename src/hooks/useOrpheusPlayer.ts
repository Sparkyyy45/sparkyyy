'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { groqApiHeaders } from '@/lib/groq-client';

interface TtsChunk {
  segmentIndex?: number;
  text: string;
  audioBase64: string;
}

function base64ToBlobUrl(base64: string, mimeType: string): string {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType });
  return URL.createObjectURL(blob);
}

export function useOrpheusPlayer() {
  const [isLoading, setIsLoading] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [engineUsed, setEngineUsed] = useState<'orpheus' | 'webspeech' | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const blobUrlsRef = useRef<string[]>([]);
  const cancelledRef = useRef(false);

  const cleanupUrls = useCallback(() => {
    for (const url of blobUrlsRef.current) {
      URL.revokeObjectURL(url);
    }
    blobUrlsRef.current = [];
  }, []);

  const stop = useCallback(() => {
    cancelledRef.current = true;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    cleanupUrls();
    setIsLoading(false);
    setIsPlaying(false);
    setActiveIndex(null);
  }, [cleanupUrls]);

  useEffect(() => {
    return () => {
      stop();
    };
  }, [stop]);

  const playWebSpeechSequence = useCallback(
    async (segments: string[], rate: number): Promise<void> => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        setIsPlaying(false);
        setActiveIndex(null);
        return;
      }

      window.speechSynthesis.cancel();
      setEngineUsed('webspeech');
      setIsPlaying(true);

      for (let i = 0; i < segments.length; i++) {
        if (cancelledRef.current) break;
        setActiveIndex(i);
        await new Promise<void>((resolve) => {
          const utter = new SpeechSynthesisUtterance(segments[i]);
          utter.lang = 'en-US';
          utter.rate = rate;
          utter.onend = () => resolve();
          utter.onerror = () => resolve();
          window.speechSynthesis.speak(utter);
        });
      }

      if (!cancelledRef.current) {
        setIsPlaying(false);
        setActiveIndex(null);
      }
    },
    []
  );

  const playSegments = useCallback(
    async (
      segments: string[],
      options?: { rate?: number; direction?: 'warm' | 'cheerful' | 'curious'; voice?: string }
    ) => {
      const cleanSegments = segments.map((s) => s.trim()).filter(Boolean);
      if (cleanSegments.length === 0) return;

      stop();
      cancelledRef.current = false;
      const rate = options?.rate ?? 1;

      setIsLoading(true);
      try {
        const res = await fetch('/api/tts', {
          method: 'POST',
          credentials: 'same-origin',
          headers: await groqApiHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({
            segments: cleanSegments,
            voice: options?.voice || 'troy',
            direction: options?.direction || 'warm',
          }),
        });

        if (cancelledRef.current) return;

        const data = (await res.json()) as {
          fallback?: string | null;
          mimeType?: string;
          chunks?: TtsChunk[];
        };

        setIsLoading(false);

        if (!res.ok || data?.fallback === 'webspeech' || !Array.isArray(data?.chunks) || data.chunks.length === 0) {
          await playWebSpeechSequence(cleanSegments, rate);
          return;
        }

        const mimeType = data.mimeType || 'audio/wav';
        setEngineUsed('orpheus');
        setIsPlaying(true);

        const urls = data.chunks.map((c) => base64ToBlobUrl(c.audioBase64, mimeType));
        blobUrlsRef.current = urls;

        for (let i = 0; i < urls.length; i++) {
          if (cancelledRef.current) break;
          const segIdx = data.chunks[i]?.segmentIndex;
          setActiveIndex(
            typeof segIdx === 'number' ? segIdx : Math.min(i, cleanSegments.length - 1)
          );
          await new Promise<void>((resolve) => {
            const audio = new Audio(urls[i]);
            audio.playbackRate = rate;
            audioRef.current = audio;
            audio.onended = () => resolve();
            audio.onerror = () => resolve();
            audio.play().catch(() => resolve());
          });
        }

        if (!cancelledRef.current) {
          cleanupUrls();
          setIsPlaying(false);
          setActiveIndex(null);
        }
      } catch {
        setIsLoading(false);
        if (!cancelledRef.current) {
          await playWebSpeechSequence(cleanSegments, rate);
        }
      }
    },
    [cleanupUrls, playWebSpeechSequence, stop]
  );

  return {
    isLoading,
    isPlaying,
    activeIndex,
    engineUsed,
    playSegments,
    stop,
  };
}
