'use client';

import { useState, useRef, useCallback, useEffect } from 'react';

export interface FaceTelemetryFrame {
  timestamp: number;
  eye_contact: number;
  smile_score: number;
  head_pitch: number;
  head_yaw: number;
  head_roll: number;
  posture_score: number;
}

export interface VisionCalibrationData {
  baselineNoseX: number;
  baselineNoseY: number;
  baselineFaceHeight: number;
  baselineInterOcular?: number;
  baselineTechNeckRatio?: number;
  baselineEar?: number;
  baselinePitch: number;
  baselineYaw: number;
  baselineRoll: number;
  calibratedAt: number;
}

interface LandmarkPoint {
  x: number;
  y: number;
  z?: number;
}

interface LandmarkerHandle {
  detectForVideo: (
    video: HTMLVideoElement,
    timestampMs: number
  ) => {
    faceLandmarks?: LandmarkPoint[][];
    faceBlendshapes?: { categories: { categoryName: string; score: number }[] }[];
  };
}

export const CALIBRATION_STORAGE_KEY = 'sparkyyy_vision_calibration';

function computeEar(
  pOuter: LandmarkPoint,
  pInner: LandmarkPoint,
  pTop1: LandmarkPoint,
  pTop2: LandmarkPoint,
  pBot1: LandmarkPoint,
  pBot2: LandmarkPoint
): number {
  const horizontal = Math.hypot(pInner.x - pOuter.x, pInner.y - pOuter.y) || 0.01;
  const vert1 = Math.hypot(pTop1.x - pBot1.x, pTop1.y - pBot1.y);
  const vert2 = Math.hypot(pTop2.x - pBot2.x, pTop2.y - pBot2.y);
  return (vert1 + vert2) / (2.0 * horizontal);
}

let globalLandmarkerPromise: Promise<LandmarkerHandle | null> | null = null;
let globalLandmarkerInstance: LandmarkerHandle | null = null;

export async function getSharedFaceLandmarker(): Promise<LandmarkerHandle | null> {
  if (globalLandmarkerInstance) return globalLandmarkerInstance;
  if (globalLandmarkerPromise) return globalLandmarkerPromise;

  if (typeof window !== 'undefined' && !(window as unknown as { __sparkyyyTfliteSilenced?: boolean }).__sparkyyyTfliteSilenced) {
    (window as unknown as { __sparkyyyTfliteSilenced?: boolean }).__sparkyyyTfliteSilenced = true;
    const origInfo = console.info;
    const origWarn = console.warn;
    const origError = console.error;
    const isTfliteNoise = (...args: unknown[]) =>
      args.some((a) => {
        const s = typeof a === 'string' ? a : (a as { message?: string })?.message || '';
        return (
          s.includes('TensorFlow Lite') ||
          s.includes('XNNPACK delegate') ||
          s.includes('INFO: Created')
        );
      });

    console.info = (...args: unknown[]) => {
      if (!isTfliteNoise(...args)) origInfo.apply(console, args);
    };
    console.warn = (...args: unknown[]) => {
      if (!isTfliteNoise(...args)) origWarn.apply(console, args);
    };
    console.error = (...args: unknown[]) => {
      if (!isTfliteNoise(...args)) origError.apply(console, args);
    };
  }

  globalLandmarkerPromise = (async () => {
    try {
      const { FaceLandmarker, FilesetResolver } = await import('@mediapipe/tasks-vision');
      const fileset = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
      );

      for (const delegate of ['GPU', 'CPU'] as const) {
        try {
          const landmarker = (await FaceLandmarker.createFromOptions(fileset, {
            baseOptions: {
              modelAssetPath:
                'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
              delegate,
            },
            runningMode: 'VIDEO',
            numFaces: 1,
            outputFaceBlendshapes: true,
            outputFacialTransformationMatrixes: true,
          })) as unknown as LandmarkerHandle;
          globalLandmarkerInstance = landmarker;
          return landmarker;
        } catch {
          // Try CPU fallback
        }
      }
      return null;
    } catch {
      globalLandmarkerPromise = null;
      return null;
    }
  })();

  return globalLandmarkerPromise;
}

export function useMediaPipeVision(debug: boolean = false) {
  const [isFaceDetected, setIsFaceDetected] = useState(false);
  const [eyeContactRatio, setEyeContactRatio] = useState(0);
  const [smileScore, setSmileScore] = useState(0);
  const [postureScore, setPostureScore] = useState(0);
  const [distanceStatus, setDistanceStatus] = useState<'optimal' | 'too_close' | 'too_far'>('optimal');
  const [headOrientation, setHeadOrientation] = useState({ pitch: 0, yaw: 0, roll: 0 });
  const [isReady, setIsReady] = useState(false);

  const faceLandmarkerRef = useRef<LandmarkerHandle | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const telemetryRef = useRef<FaceTelemetryFrame[]>([]);
  const startTimestampRef = useRef<number>(0);
  const lastSampleSecRef = useRef<number>(0);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const smoothEyeContactRef = useRef<number>(0.85);
  const smoothPostureRef = useRef<number>(0.85);
  const smoothSmileRef = useRef<number>(0.2);

  const isBlinkingRef = useRef<boolean>(false);
  const blinkStartMsRef = useRef<number>(0);
  const lastValidGazeScoreRef = useRef<number>(0.85);

  const calibrationRef = useRef<VisionCalibrationData>({
    baselineNoseX: 0.5,
    baselineNoseY: 0.46,
    baselineFaceHeight: 0.22,
    baselineInterOcular: 0.12,
    baselineTechNeckRatio: 0.68,
    baselineEar: 0.28,
    baselinePitch: 0,
    baselineYaw: 0,
    baselineRoll: 0,
    calibratedAt: 0,
  });
  const autoCalibFramesRef = useRef<number>(0);
  const debugRef = useRef(debug);
  useEffect(() => {
    debugRef.current = debug;
  }, [debug]);

  const lastProcessedTimestampMsRef = useRef<number>(0);
  const lastVideoTimeRef = useRef<number>(-1);

  useEffect(() => {
    let active = true;

    try {
      const stored = sessionStorage.getItem(CALIBRATION_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.baselineNoseY && parsed.baselineFaceHeight) {
          calibrationRef.current = { ...calibrationRef.current, ...parsed };
        }
      }
    } catch {
      // Auto-calibration fallback
    }

    getSharedFaceLandmarker()
      .then((landmarker) => {
        if (active && landmarker) {
          faceLandmarkerRef.current = landmarker;
          setIsReady(true);
        }
      })
      .catch(() => {
        if (active) setIsReady(true);
      });

    return () => {
      active = false;
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
        animFrameRef.current = null;
      }
      faceLandmarkerRef.current = null;
    };
  }, []);

  const recalibratePosture = useCallback(() => {
    autoCalibFramesRef.current = 0;
  }, []);

  const getTelemetry = useCallback(() => [...telemetryRef.current], []);

  const startVisionTracking = useCallback(
    (videoEl: HTMLVideoElement, debugCanvasEl?: HTMLCanvasElement | null) => {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
        animFrameRef.current = null;
      }

      videoRef.current = videoEl;
      if (debugCanvasEl) canvasRef.current = debugCanvasEl;
      startTimestampRef.current = Date.now();
      telemetryRef.current = [];
      lastSampleSecRef.current = 0;
      autoCalibFramesRef.current = 0;
      lastVideoTimeRef.current = -1;
      lastProcessedTimestampMsRef.current = 0;

      const processFrame = () => {
        if (
          !videoEl ||
          videoEl.paused ||
          videoEl.ended ||
          videoEl.seeking ||
          videoEl.readyState < 2 ||
          videoEl.videoWidth === 0 ||
          videoEl.videoHeight === 0
        ) {
          animFrameRef.current = requestAnimationFrame(processFrame);
          return;
        }

        const landmarker = faceLandmarkerRef.current;
        if (!landmarker) {
          animFrameRef.current = requestAnimationFrame(processFrame);
          return;
        }

        const now = performance.now();
        const timestampMs = Math.max(now, lastProcessedTimestampMsRef.current + 1);

        if (videoEl.currentTime !== lastVideoTimeRef.current && videoEl.currentTime > 0) {
          lastVideoTimeRef.current = videoEl.currentTime;
          lastProcessedTimestampMsRef.current = timestampMs;
          try {
            const results = landmarker.detectForVideo(videoEl, timestampMs);
            if (results?.faceLandmarks?.length) {
              setIsFaceDetected(true);
              const landmarks = results.faceLandmarks[0];
              const nose = landmarks[1];
              const leftCheek = landmarks[234];
              const rightCheek = landmarks[454];
              const chin = landmarks[152];
              const forehead = landmarks[10];

              const faceWidth = Math.hypot(rightCheek.x - leftCheek.x, rightCheek.y - leftCheek.y) || 0.15;
              const faceHeight = Math.hypot(chin.x - forehead.x, chin.y - forehead.y) || 0.22;
              const faceCenterX = (leftCheek.x + rightCheek.x) / 2;
              const faceCenterY = (forehead.y + chin.y) / 2;

              const rawYaw = Math.max(-60, Math.min(60, ((nose.x - faceCenterX) / Math.max(faceWidth / 2, 0.05)) * 50));
              const rawPitch = Math.max(-60, Math.min(60, ((nose.y - faceCenterY) / Math.max(faceHeight / 2, 0.05)) * 45));
              const rawRoll = Math.atan2(rightCheek.y - leftCheek.y, rightCheek.x - leftCheek.x) * (180 / Math.PI);

              const earL = computeEar(landmarks[33], landmarks[133], landmarks[160], landmarks[158], landmarks[144], landmarks[153]);
              const earR = computeEar(landmarks[263], landmarks[362], landmarks[385], landmarks[387], landmarks[380], landmarks[373]);
              const avgEar = (earL + earR) / 2;

              const dUpper = Math.hypot(nose.x - forehead.x, nose.y - forehead.y) || 0.08;
              const dLower = Math.hypot(chin.x - nose.x, chin.y - nose.y) || 0.12;
              const techNeckRatio = dUpper / dLower;
              const interOcular = Math.hypot(landmarks[263].x - landmarks[33].x, landmarks[263].y - landmarks[33].y) || 0.12;

              if (autoCalibFramesRef.current < 45) {
                autoCalibFramesRef.current += 1;
                const cal = calibrationRef.current;
                cal.baselineNoseX = cal.baselineNoseX * 0.9 + nose.x * 0.1;
                cal.baselineNoseY = cal.baselineNoseY * 0.9 + nose.y * 0.1;
                cal.baselineFaceHeight = cal.baselineFaceHeight * 0.9 + faceHeight * 0.1;
                cal.baselinePitch = cal.baselinePitch * 0.9 + rawPitch * 0.1;
                cal.baselineYaw = cal.baselineYaw * 0.9 + rawYaw * 0.1;
                cal.baselineRoll = cal.baselineRoll * 0.9 + rawRoll * 0.1;
                cal.baselineInterOcular = (cal.baselineInterOcular || interOcular) * 0.9 + interOcular * 0.1;
                cal.baselineTechNeckRatio = (cal.baselineTechNeckRatio || techNeckRatio) * 0.9 + techNeckRatio * 0.1;
              }

              const cal = calibrationRef.current;
              const yaw = rawYaw - cal.baselineYaw;
              const pitch = rawPitch - cal.baselinePitch;
              const roll = rawRoll - cal.baselineRoll;
              setHeadOrientation({ pitch: Math.round(rawPitch), yaw: Math.round(rawYaw), roll: Math.round(rawRoll) });

              let isBlinkNow = avgEar < 0.17;
              let blendDeflectX = 0;
              let blendDeflectY = 0;
              let rawSmile = 0;
              let hasBlendshapes = false;

              if (results.faceBlendshapes?.length) {
                hasBlendshapes = true;
                const bMap = new Map<string, number>();
                for (const cat of results.faceBlendshapes[0].categories) {
                  bMap.set(cat.categoryName, cat.score);
                }
                if ((bMap.get('eyeBlinkLeft') || 0) > 0.42 && (bMap.get('eyeBlinkRight') || 0) > 0.42) {
                  isBlinkNow = true;
                }
                blendDeflectX = (((bMap.get('eyeLookInLeft') || 0) - (bMap.get('eyeLookOutLeft') || 0)) + ((bMap.get('eyeLookOutRight') || 0) - (bMap.get('eyeLookInRight') || 0))) / 2;
                blendDeflectY = (((bMap.get('eyeLookUpLeft') || 0) - (bMap.get('eyeLookDownLeft') || 0)) + ((bMap.get('eyeLookUpRight') || 0) - (bMap.get('eyeLookDownRight') || 0))) / 2;
                rawSmile = ((bMap.get('mouthSmileLeft') || 0) + (bMap.get('mouthSmileRight') || 0)) / 2;
              }

              let irisDeflectX = 0;
              let irisDeflectY = 0;
              if (landmarks.length >= 478) {
                const irisL = landmarks[468];
                const irisR = landmarks[473];
                const hgrL = (irisL.x - landmarks[33].x) / (landmarks[133].x - landmarks[33].x || 0.01);
                const hgrR = (irisR.x - landmarks[362].x) / (landmarks[263].x - landmarks[362].x || 0.01);
                const vgrL = (irisL.y - (landmarks[160].y + landmarks[144].y) / 2) / (Math.abs(landmarks[144].y - landmarks[160].y) || 0.01);
                const vgrR = (irisR.y - (landmarks[385].y + landmarks[380].y) / 2) / (Math.abs(landmarks[380].y - landmarks[385].y) || 0.01);
                irisDeflectX = (hgrL - 0.5 + (0.5 - hgrR)) * 2.3;
                irisDeflectY = ((vgrL + vgrR) / 2) * 2.1;
              }

              const eyeDeflectX = hasBlendshapes ? blendDeflectX * 0.6 + irisDeflectX * 0.4 : irisDeflectX;
              const eyeDeflectY = hasBlendshapes ? blendDeflectY * 0.6 + irisDeflectY * 0.4 : irisDeflectY;

              let currentRawGaze = lastValidGazeScoreRef.current;
              const nowTime = Date.now();
              if (isBlinkNow) {
                if (!isBlinkingRef.current) {
                  isBlinkingRef.current = true;
                  blinkStartMsRef.current = nowTime;
                }
                currentRawGaze =
                  nowTime - blinkStartMsRef.current <= 350
                    ? lastValidGazeScoreRef.current
                    : Math.max(0.1, lastValidGazeScoreRef.current * 0.7);
              } else {
                isBlinkingRef.current = false;
                const gazeDevDeg = Math.hypot(yaw + eyeDeflectX * 30, pitch + eyeDeflectY * 25);
                currentRawGaze =
                  gazeDevDeg <= 9
                    ? 1.0
                    : Math.max(0, Math.min(1, 1 - Math.pow((gazeDevDeg - 9) / 23, 1.4)));
                lastValidGazeScoreRef.current = currentRawGaze;
              }

              const deltaY = (nose.y - cal.baselineNoseY) / Math.max(cal.baselineFaceHeight, 0.15);
              const slouchPenalty = deltaY <= 0.04 ? 0 : Math.min(1, (deltaY - 0.04) / 0.2);
              const pitchDropPenalty = Math.min(1, Math.max(0, (pitch - 8) / 18));
              const rollPenalty = Math.min(1, Math.max(0, (Math.abs(roll) - 6) / 16));
              const techNeckPenalty = Math.min(1, Math.max(0, (techNeckRatio - (cal.baselineTechNeckRatio || 0.68)) / 0.32));

              const distScale = interOcular / (cal.baselineInterOcular || 0.12);
              let currentDistStatus: 'optimal' | 'too_close' | 'too_far' = 'optimal';
              let distPenalty = 0;
              if (distScale > 1.35) {
                currentDistStatus = 'too_close';
                distPenalty = Math.min(1, (distScale - 1.35) / 0.3);
              } else if (distScale < 0.7) {
                currentDistStatus = 'too_far';
                distPenalty = Math.min(1, (0.7 - distScale) / 0.25);
              }
              setDistanceStatus(currentDistStatus);

              const centerPenalty = Math.min(1, Math.max(0, (Math.abs(nose.x - cal.baselineNoseX) - 0.08) / 0.2));
              const totalPenalty =
                slouchPenalty * 0.34 +
                pitchDropPenalty * 0.22 +
                techNeckPenalty * 0.18 +
                rollPenalty * 0.14 +
                centerPenalty * 0.07 +
                distPenalty * 0.05;
              const currentRawPosture = Math.max(0, Math.min(1, 1 - totalPenalty));

              smoothEyeContactRef.current =
                smoothEyeContactRef.current * (1 - (isBlinkNow ? 0.1 : 0.28)) +
                currentRawGaze * (isBlinkNow ? 0.1 : 0.28);
              smoothPostureRef.current = smoothPostureRef.current * 0.82 + currentRawPosture * 0.18;
              smoothSmileRef.current = smoothSmileRef.current * 0.7 + rawSmile * 0.3;

              const finalEye = parseFloat(smoothEyeContactRef.current.toFixed(2));
              const finalPosture = parseFloat(smoothPostureRef.current.toFixed(2));
              const finalSmile = parseFloat(smoothSmileRef.current.toFixed(2));

              setEyeContactRatio(finalEye);
              setPostureScore(finalPosture);
              setSmileScore(finalSmile);

              const nowSec = Math.floor((Date.now() - startTimestampRef.current) / 1000);
              if (nowSec > lastSampleSecRef.current) {
                lastSampleSecRef.current = nowSec;
                telemetryRef.current.push({
                  timestamp: nowSec,
                  eye_contact: finalEye,
                  smile_score: finalSmile,
                  head_pitch: Math.round(rawPitch),
                  head_yaw: Math.round(rawYaw),
                  head_roll: Math.round(rawRoll),
                  posture_score: finalPosture,
                });
              }

              if (canvasRef.current && debugRef.current) {
                const ctx = canvasRef.current.getContext('2d');
                if (ctx) {
                  const W = canvasRef.current.width;
                  const H = canvasRef.current.height;
                  ctx.clearRect(0, 0, W, H);
                  const isGoodGaze = finalEye >= 0.7;
                  const isGoodPosture = finalPosture >= 0.7;
                  const primaryColor = isGoodGaze ? '#34d399' : '#fbbf24';

                  ctx.lineWidth = 2;
                  ctx.strokeStyle = primaryColor;
                  for (const contour of [
                    [33, 160, 158, 133, 153, 144],
                    [362, 385, 387, 263, 380, 373],
                  ]) {
                    ctx.beginPath();
                    contour.forEach((idx, i) => {
                      const pt = landmarks[idx];
                      if (i === 0) ctx.moveTo(pt.x * W, pt.y * H);
                      else ctx.lineTo(pt.x * W, pt.y * H);
                    });
                    ctx.closePath();
                    ctx.stroke();
                  }

                  if (landmarks.length >= 478) {
                    for (const iris of [landmarks[468], landmarks[473]]) {
                      const ix = iris.x * W;
                      const iy = iris.y * H;
                      ctx.beginPath();
                      ctx.arc(ix, iy, 4, 0, 2 * Math.PI);
                      ctx.fillStyle = '#60a5fa';
                      ctx.fill();

                      ctx.beginPath();
                      ctx.moveTo(ix, iy);
                      ctx.lineTo(ix - eyeDeflectX * 24, iy + eyeDeflectY * 24);
                      ctx.strokeStyle = '#60a5fa';
                      ctx.lineWidth = 2;
                      ctx.stroke();
                    }
                  }

                  ctx.setLineDash([4, 4]);
                  ctx.strokeStyle = isGoodPosture ? 'rgba(52, 211, 153, 0.75)' : 'rgba(251, 191, 36, 0.75)';
                  ctx.beginPath();
                  ctx.moveTo(forehead.x * W, forehead.y * H);
                  ctx.lineTo(nose.x * W, nose.y * H);
                  ctx.lineTo(chin.x * W, chin.y * H);
                  ctx.stroke();
                  ctx.setLineDash([]);
                }
              }
            } else {
              setIsFaceDetected(false);
              setEyeContactRatio(0);
              setPostureScore(0);
            }
          } catch {
            setIsFaceDetected(false);
          }
        }

        animFrameRef.current = requestAnimationFrame(processFrame);
      };

      animFrameRef.current = requestAnimationFrame(processFrame);
    },
    []
  );

  const stopVisionTracking = useCallback(() => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    setIsFaceDetected(false);
  }, []);

  return {
    isFaceDetected,
    eyeContactRatio,
    smileScore,
    postureScore,
    distanceStatus,
    headOrientation,
    getTelemetry,
    startVisionTracking,
    stopVisionTracking,
    recalibratePosture,
    isReady,
  };
}
