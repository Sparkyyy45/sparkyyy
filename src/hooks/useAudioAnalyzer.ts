'use client';

import { useState, useRef, useCallback } from 'react';

export interface AudioTelemetryFrame {
  timestamp: number;
  volume_db: number;
  pitch_hz: number;
  is_speaking: boolean;
}

function detectPitch(buffer: Float32Array, sampleRate: number): number {
  const SIZE = buffer.length;
  let rms = 0;
  for (let i = 0; i < SIZE; i++) rms += buffer[i] * buffer[i];
  rms = Math.sqrt(rms / SIZE);
  if (rms < 0.01) return 0;

  let r1 = 0;
  let r2 = SIZE - 1;
  const thres = 0.2;
  for (let i = 0; i < SIZE / 2; i++) {
    if (Math.abs(buffer[i]) < thres) {
      r1 = i;
      break;
    }
  }
  for (let i = 1; i < SIZE / 2; i++) {
    if (Math.abs(buffer[SIZE - i]) < thres) {
      r2 = SIZE - i;
      break;
    }
  }

  const buf2 = buffer.slice(r1, r2);
  if (buf2.length < 4) return 0;
  const c = new Array<number>(buf2.length).fill(0);
  for (let i = 0; i < buf2.length; i++) {
    for (let j = 0; j < buf2.length - i; j++) {
      c[i] += buf2[j] * buf2[j + i];
    }
  }

  let d = 0;
  while (d + 1 < c.length && c[d] > c[d + 1]) d++;
  let maxval = -1;
  let maxpos = -1;
  for (let i = d; i < buf2.length; i++) {
    if (c[i] > maxval) {
      maxval = c[i];
      maxpos = i;
    }
  }

  if (maxpos <= 0) return 0;
  return Math.round(sampleRate / maxpos);
}

export function useAudioAnalyzer() {
  const [currentVolumeDb, setCurrentVolumeDb] = useState<number | null>(null);
  const [currentPitchHz, setCurrentPitchHz] = useState<number>(0);
  const [baselineNoiseDb, setBaselineNoiseDb] = useState(-45);

  const baselineNoiseDbRef = useRef(-45);
  const currentPitchHzRef = useRef(0);
  const currentVolumeDbRef = useRef(-50);

  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const telemetryRef = useRef<AudioTelemetryFrame[]>([]);
  const lastSampleSecRef = useRef(0);
  const startTimestampRef = useRef(0);

  const stopAudioAnalysis = useCallback(() => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (sourceRef.current) {
      try {
        sourceRef.current.disconnect();
      } catch {}
      sourceRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
  }, []);

  const startAudioAnalysis = useCallback(
    (stream: MediaStream) => {
      try {
        stopAudioAnalysis();
        const audioTracks = stream.getAudioTracks();
        if (!audioTracks.length) return;

        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new AudioCtx();
        audioContextRef.current = ctx;

        const analyser = ctx.createAnalyser();
        analyser.fftSize = 2048;

        const source = ctx.createMediaStreamSource(stream);
        source.connect(analyser);
        sourceRef.current = source;

        startTimestampRef.current = Date.now();
        telemetryRef.current = [];
        lastSampleSecRef.current = 0;

        const buffer = new Float32Array(analyser.fftSize);
        const loop = () => {
          analyser.getFloatTimeDomainData(buffer);
          let sumSquares = 0;
          for (let i = 0; i < buffer.length; i++) sumSquares += buffer[i] * buffer[i];
          const rms = Math.sqrt(sumSquares / buffer.length);
          const db = rms > 0 ? Math.max(-60, Math.round(20 * Math.log10(rms))) : -60;
          setCurrentVolumeDb(db);
          currentVolumeDbRef.current = db;

          const pitch = detectPitch(buffer, ctx.sampleRate);
          if (pitch >= 70 && pitch <= 350) {
            setCurrentPitchHz(pitch);
            currentPitchHzRef.current = pitch;
          }

          const nowSec = Math.floor((Date.now() - startTimestampRef.current) / 1000);
          if (nowSec > lastSampleSecRef.current) {
            lastSampleSecRef.current = nowSec;
            telemetryRef.current.push({
              timestamp: nowSec,
              volume_db: db,
              pitch_hz: pitch || currentPitchHzRef.current,
              is_speaking: db > baselineNoiseDbRef.current + 6,
            });
          }

          animationFrameRef.current = requestAnimationFrame(loop);
        };

        animationFrameRef.current = requestAnimationFrame(loop);
      } catch {
        // Non-blocking fallback
      }
    },
    [stopAudioAnalysis]
  );

  const calibrateBaseline = useCallback(async (durationMs: number = 2500): Promise<number> => {
    return new Promise((resolve) => {
      const samples: number[] = [];
      const interval = setInterval(() => samples.push(currentVolumeDbRef.current), 100);
      setTimeout(() => {
        clearInterval(interval);
        const avg = samples.length ? Math.round(samples.reduce((a, b) => a + b, 0) / samples.length) : -45;
        setBaselineNoiseDb(avg);
        baselineNoiseDbRef.current = avg;
        resolve(avg);
      }, durationMs);
    });
  }, []);

  const getTelemetry = useCallback(() => [...telemetryRef.current], []);

  return {
    currentVolumeDb,
    currentPitchHz,
    baselineNoiseDb,
    getTelemetry,
    startAudioAnalysis,
    stopAudioAnalysis,
    calibrateBaseline,
  };
}
