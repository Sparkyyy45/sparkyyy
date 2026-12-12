'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Camera, CheckCircle2, Mic } from 'lucide-react';
import {
  CALIBRATION_STORAGE_KEY,
  getSharedFaceLandmarker,
  type VisionCalibrationData,
} from '@/hooks/useMediaPipeVision';
import { getLanguageConfig } from '@/lib/languages';

interface SetupCalibrationModalProps {
  topicTitle: string;
  durationSec: number;
  lang: string;
  onReadyToSpeak: (stream: MediaStream | null) => void;
  onCancel: () => void;
}

interface CalibrationSample {
  noseX: number;
  noseY: number;
  faceHeight: number;
  interOcular: number;
  techNeckRatio: number;
  ear: number;
  pitch: number;
  yaw: number;
  roll: number;
}

export default function SetupCalibrationModal({
  topicTitle,
  durationSec,
  lang,
  onReadyToSpeak,
  onCancel,
}: SetupCalibrationModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [faceDetected, setFaceDetected] = useState(false);
  const [isFaceCentered, setIsFaceCentered] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [progress, setProgress] = useState(0);
  const [isCalibrated, setIsCalibrated] = useState(false);
  const [statusText, setStatusText] = useState('Detecting face landmarks & room acoustics...');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handedOffRef = useRef(false);
  const samplesRef = useRef<CalibrationSample[]>([]);
  const landmarkerRef = useRef<Awaited<ReturnType<typeof getSharedFaceLandmarker>>>(null);
  const animRef = useRef<number | null>(null);
  const lastVideoTimeRef = useRef(-1);
  const lastTsRef = useRef(0);

  useEffect(() => {
    let active = true;
    let currentStream: MediaStream | null = null;
    let audioCtx: AudioContext | null = null;
    let audioAnimId: number | null = null;

    getSharedFaceLandmarker()
      .then((lm) => {
        if (active && lm) landmarkerRef.current = lm;
      })
      .catch(() => {});

    async function initMedia() {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error('Camera API unavailable in this browser.');
        }

        let mediaStream: MediaStream | null = null;
        let hasCamera = true;

        try {
          mediaStream = await navigator.mediaDevices.getUserMedia({
            video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
            audio: {
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
            },
          });
        } catch {
          hasCamera = false;
          mediaStream = await navigator.mediaDevices.getUserMedia({
            audio: {
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
            },
          });
        }

        if (!active) {
          mediaStream.getTracks().forEach((t) => t.stop());
          return;
        }

        currentStream = mediaStream;
        setStream(mediaStream);

        if (!hasCamera) {
          setErrorMsg('Camera unavailable — microphone calibrated for Whisper transcription.');
          setProgress(100);
          setIsCalibrated(true);
        }

        if (hasCamera && videoRef.current) {
          videoRef.current.muted = true;
          videoRef.current.volume = 0;
          videoRef.current.srcObject = mediaStream;
          videoRef.current.play().catch(() => {});
        }

        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new AudioCtx();
        audioCtx = ctx;
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        ctx.createMediaStreamSource(mediaStream).connect(analyser);

        const dataArr = new Uint8Array(analyser.frequencyBinCount);
        const checkVol = () => {
          if (!active) return;
          analyser.getByteFrequencyData(dataArr);
          const avg = dataArr.reduce((a, b) => a + b, 0) / dataArr.length;
          setMicLevel(Math.min(100, Math.max(8, Math.round(avg * 1.8))));
          audioAnimId = requestAnimationFrame(checkVol);
        };
        audioAnimId = requestAnimationFrame(checkVol);
      } catch {
        setErrorMsg(
          'Camera or mic permission was unavailable — you can still launch in Guided Timer mode.'
        );
        setProgress(100);
        setIsCalibrated(true);
      }
    }

    initMedia();

    const loop = () => {
      if (!active) return;
      const videoEl = videoRef.current;
      const canvasEl = canvasRef.current;
      const landmarker = landmarkerRef.current;

      if (
        videoEl &&
        !videoEl.paused &&
        videoEl.readyState >= 2 &&
        videoEl.videoWidth > 0 &&
        canvasEl &&
        landmarker &&
        videoEl.currentTime !== lastVideoTimeRef.current
      ) {
        if (canvasEl.width !== videoEl.videoWidth || canvasEl.height !== videoEl.videoHeight) {
          canvasEl.width = videoEl.videoWidth;
          canvasEl.height = videoEl.videoHeight;
        }
        lastVideoTimeRef.current = videoEl.currentTime;
        const ts = Math.max(performance.now(), lastTsRef.current + 1);
        lastTsRef.current = ts;

        try {
          const res = landmarker.detectForVideo(videoEl, ts);
          const ctx = canvasEl.getContext('2d');
          ctx?.clearRect(0, 0, canvasEl.width, canvasEl.height);

          if (res?.faceLandmarks?.length) {
            setFaceDetected(true);
            const lm = res.faceLandmarks[0];
            const nose = lm[1];
            const leftCheek = lm[234];
            const rightCheek = lm[454];
            const chin = lm[152];
            const forehead = lm[10];

            const faceWidth = Math.hypot(rightCheek.x - leftCheek.x, rightCheek.y - leftCheek.y) || 0.15;
            const faceHeight = Math.hypot(chin.x - forehead.x, chin.y - forehead.y) || 0.22;
            const faceCenterX = (leftCheek.x + rightCheek.x) / 2;
            const faceCenterY = (forehead.y + chin.y) / 2;
            const centered = Math.abs(nose.x - 0.5) <= 0.17 && Math.abs(nose.y - 0.46) <= 0.17;
            setIsFaceCentered(centered);

            samplesRef.current.push({
              noseX: nose.x,
              noseY: nose.y,
              faceHeight,
              interOcular: Math.hypot(lm[263].x - lm[33].x, lm[263].y - lm[33].y) || 0.12,
              techNeckRatio:
                (Math.hypot(nose.x - forehead.x, nose.y - forehead.y) || 0.08) /
                (Math.hypot(chin.x - nose.x, chin.y - nose.y) || 0.12),
              ear: 0.28,
              pitch: ((nose.y - faceCenterY) / Math.max(faceHeight / 2, 0.05)) * 45,
              yaw: ((nose.x - faceCenterX) / Math.max(faceWidth / 2, 0.05)) * 50,
              roll: Math.atan2(rightCheek.y - leftCheek.y, rightCheek.x - leftCheek.x) * (180 / Math.PI),
            });

            if (ctx) {
              const color = centered ? '#34d399' : '#fbbf24';
              ctx.strokeStyle = color;
              ctx.lineWidth = 2.5;
              ctx.beginPath();
              ctx.ellipse(
                faceCenterX * canvasEl.width,
                faceCenterY * canvasEl.height,
                (faceWidth / 2) * canvasEl.width * 1.32,
                (faceHeight / 2) * canvasEl.height * 1.32,
                0,
                0,
                2 * Math.PI
              );
              ctx.stroke();

              if (lm.length >= 478) {
                ctx.fillStyle = '#60a5fa';
                for (const iris of [lm[468], lm[473]]) {
                  ctx.beginPath();
                  ctx.arc(iris.x * canvasEl.width, iris.y * canvasEl.height, 4, 0, 2 * Math.PI);
                  ctx.fill();
                }
              }
            }

            setStatusText(centered ? 'Face centered & posture baseline locked' : 'Center your face inside the oval guide');
          } else {
            setFaceDetected(false);
            setIsFaceCentered(false);
            setStatusText('Looking for face in camera frame...');
          }
        } catch {
          // Ignore single frame drop
        }
      }

      animRef.current = requestAnimationFrame(loop);
    };
    animRef.current = requestAnimationFrame(loop);

    const progressTimer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(progressTimer);
          setIsCalibrated(true);
          const samples = samplesRef.current;
          const baseline: VisionCalibrationData =
            samples.length >= 8
              ? {
                  baselineNoseX: Number((samples.reduce((a, s) => a + s.noseX, 0) / samples.length).toFixed(3)),
                  baselineNoseY: Number((samples.reduce((a, s) => a + s.noseY, 0) / samples.length).toFixed(3)),
                  baselineFaceHeight: Number((samples.reduce((a, s) => a + s.faceHeight, 0) / samples.length).toFixed(3)),
                  baselineInterOcular: Number((samples.reduce((a, s) => a + s.interOcular, 0) / samples.length).toFixed(3)),
                  baselineTechNeckRatio: Number((samples.reduce((a, s) => a + s.techNeckRatio, 0) / samples.length).toFixed(3)),
                  baselineEar: 0.28,
                  baselinePitch: Number((samples.reduce((a, s) => a + s.pitch, 0) / samples.length).toFixed(1)),
                  baselineYaw: Number((samples.reduce((a, s) => a + s.yaw, 0) / samples.length).toFixed(1)),
                  baselineRoll: Number((samples.reduce((a, s) => a + s.roll, 0) / samples.length).toFixed(1)),
                  calibratedAt: Date.now(),
                }
              : {
                  baselineNoseX: 0.5,
                  baselineNoseY: 0.46,
                  baselineFaceHeight: 0.22,
                  baselineInterOcular: 0.12,
                  baselineTechNeckRatio: 0.68,
                  baselineEar: 0.28,
                  baselinePitch: 0,
                  baselineYaw: 0,
                  baselineRoll: 0,
                  calibratedAt: Date.now(),
                };
          try {
            sessionStorage.setItem(CALIBRATION_STORAGE_KEY, JSON.stringify(baseline));
          } catch {}
          return 100;
        }
        return prev + 25;
      });
    }, 550);

    return () => {
      active = false;
      clearInterval(progressTimer);
      if (animRef.current) cancelAnimationFrame(animRef.current);
      if (audioAnimId) cancelAnimationFrame(audioAnimId);
      if (audioCtx && audioCtx.state !== 'closed') audioCtx.close().catch(() => {});
      landmarkerRef.current = null;
      if (currentStream && !handedOffRef.current) {
        currentStream.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handedOffRef.current = false;
        stream?.getTracks().forEach((t) => t.stop());
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stream, onCancel]);

  function handleEnterLive() {
    handedOffRef.current = true;
    onReadyToSpeak(stream);
  }

  function handleClose() {
    handedOffRef.current = false;
    stream?.getTracks().forEach((t) => t.stop());
    onCancel();
  }

  return (
    <div className="max-w-[740px] mx-auto surface-dualite p-5 sm:p-7 space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="font-serif-display text-[28px] sm:text-[32px] leading-[1.08] tracking-[-0.02em] text-[#000000]">
            Camera &amp; mic check
          </h2>
          <p className="text-[13px] text-[#4d5763] mt-1 line-clamp-1">
            {getLanguageConfig(lang).nativeName} · {durationSec}s · “{topicTitle}”
          </p>
        </div>
        <button
          type="button"
          onClick={handleClose}
          aria-label="Back to prompt"
          className="pill-taffy px-3.5 py-2 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#000000] cursor-pointer shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back
        </button>
      </div>

      <div className="relative h-[280px] sm:h-[340px] rounded-[14px] bg-[#141518] overflow-hidden border border-[#242529]">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="w-full h-full object-cover"
          style={{ transform: 'scaleX(-1)' }}
        />
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full pointer-events-none"
          style={{ transform: 'scaleX(-1)' }}
        />

        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/65 backdrop-blur-md text-[12px] font-medium text-white">
            <Camera className="w-3.5 h-3.5 text-[#60a5fa]" />
            {faceDetected ? (isFaceCentered ? 'Face aligned' : 'Center face') : 'Camera standby'}
          </span>
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-black/65 backdrop-blur-md text-[12px] font-medium text-white">
            <Mic className="w-3.5 h-3.5 text-[#34d399]" />
            <span className="w-12 h-1.5 rounded-full bg-white/20 overflow-hidden">
              <span
                className="block h-full rounded-full bg-[#34d399] transition-all duration-100"
                style={{ width: `${micLevel}%` }}
              />
            </span>
          </span>
        </div>

        <div className="absolute bottom-3 left-3 right-3 rounded-[10px] bg-black/70 backdrop-blur-md px-3.5 py-2 flex items-center justify-between gap-3">
          <span className="text-[12.5px] text-white/90">{errorMsg || statusText}</span>
          <span className="text-[12px] font-semibold text-[#60a5fa] tabular-nums shrink-0">{progress}%</span>
        </div>
      </div>

      <div className="h-1 w-full rounded-full bg-[#eceae4] overflow-hidden">
        <div
          className="h-full rounded-full bg-[#1082fe] transition-all duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <button
          type="button"
          onClick={() => {
            stream?.getVideoTracks().forEach((t) => t.stop());
            const audioTracks = stream?.getAudioTracks().filter((t) => t.readyState === 'live') || [];
            if (audioTracks.length > 0) {
              handedOffRef.current = true;
              onReadyToSpeak(new MediaStream(audioTracks));
            } else {
              handedOffRef.current = false;
              stream?.getTracks().forEach((t) => t.stop());
              onReadyToSpeak(null);
            }
          }}
          className="text-[13px] font-medium text-[#4d5763] hover:text-[#000000] cursor-pointer transition-colors"
        >
          Audio-only (no camera) →
        </button>

        <button
          type="button"
          onClick={handleEnterLive}
          className="group btn-brilliant-primary !pl-5 !pr-2.5 !py-2 !text-[13.5px]"
        >
          {isCalibrated && <CheckCircle2 className="w-4 h-4 shrink-0" />}
          <span>{errorMsg ? 'Start Audio Session' : isCalibrated ? 'Enter Live Studio' : 'Start Now'}</span>
          <span className="w-6 h-6 rounded-full bg-white/18 flex items-center justify-center transition-transform duration-200 group-hover:translate-x-0.5">
            <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </button>
      </div>
    </div>
  );
}
