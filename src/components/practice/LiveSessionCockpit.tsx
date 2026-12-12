'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Eye,
  LayoutGrid,
  Mic,
  Shield,
  StopCircle,
  UserCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useSpeechRecognition, type WordTimestamp } from '@/hooks/useSpeechRecognition';
import { useMediaPipeVision, type FaceTelemetryFrame } from '@/hooks/useMediaPipeVision';
import { useAudioAnalyzer, type AudioTelemetryFrame } from '@/hooks/useAudioAnalyzer';
import { useOrpheusPlayer } from '@/hooks/useOrpheusPlayer';
import SparkyyyMascot from '@/components/SparkyyyMascot';
import { buildInstantContextualNudge, fetchLiveAiNudge } from '@/lib/contextualPrompter';
import { getLanguageConfig } from '@/lib/languages';
import { groqApiHeaders } from '@/lib/groq-client';
import { sounds } from '@/lib/soundEffects';
import { PROBLEM_OPTIONS } from '@/lib/sparkyyy-data';

export type ChallengeMode = 'solo' | 'after_round' | 'live_interrupt';

export interface FollowUpExchangeData {
  quotedClaim: string;
  question: string;
  coachTip: string;
  defenseTranscript: string;
}

export interface LiveSessionOutput {
  transcript: string;
  wordsTimeline: WordTimestamp[];
  faceTelemetry: FaceTelemetryFrame[];
  audioTelemetry: AudioTelemetryFrame[];
  actualDuration: number;
  audioBlob: Blob | null;
  liveFillersCount: number;
  avgEyeContactPct: number | null;
  avgPosturePct: number | null;
  avgVolumeDb: number | null;
  followUpExchange?: FollowUpExchangeData | null;
}

interface LiveSessionCockpitProps {
  trackLabel: string;
  frameworkName: string;
  cues: string[];
  topicPrompt: string;
  targetSeconds: number;
  mediaStream: MediaStream | null;
  lang: string;
  stageMode: string;
  userProblems: string[];
  allowServerGroq: boolean;
  challengeMode?: ChallengeMode;
  onFinishSession: (output: LiveSessionOutput) => void;
}

interface CoachTip {
  text: string;
  suggestedWords?: string;
  type: 'positive' | 'corrective' | 'prompt';
}

export default function LiveSessionCockpit({
  trackLabel,
  frameworkName,
  cues,
  topicPrompt,
  targetSeconds,
  mediaStream,
  lang,
  stageMode,
  userProblems,
  allowServerGroq,
  challengeMode = 'solo',
  onFinishSession,
}: LiveSessionCockpitProps) {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isSplitScreen, setIsSplitScreen] = useState(false);
  const [showDebugVision, setShowDebugVision] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [hasMicStream, setHasMicStream] = useState(Boolean(mediaStream?.getAudioTracks().length));
  const [currentTip, setCurrentTip] = useState<CoachTip>({
    text: 'Deep breath — sunglasses on, own the first sentence!',
    type: 'positive',
  });
  const [sessionStage, setSessionStage] = useState<'speaking' | 'probing' | 'rebuttal'>('speaking');
  const [activeFollowUp, setActiveFollowUp] = useState<{
    quotedClaim: string;
    question: string;
    coachTip: string;
  } | null>(null);
  const [rebuttalRemaining, setRebuttalRemaining] = useState(20);

  const followUpTriggeredRef = useRef(false);
  const defenseSplitWordCountRef = useRef<number | null>(null);
  const rebuttalTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const triggerFollowUpRef = useRef<(type: 'after_round' | 'live_interruption') => Promise<boolean>>(
    async () => false
  );
  const finalizeAndSubmitRef = useRef<() => Promise<void>>(async () => {});
  const activeStreamRef = useRef<MediaStream | null>(mediaStream);

  const {
    isPlaying: ttsPlaying,
    playSegments: playFollowUpTts,
    stop: stopFollowUpTts,
  } = useOrpheusPlayer();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const transcriptBottomRef = useRef<HTMLDivElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const mimeRef = useRef('audio/webm');

  const lastTipTimeRef = useRef(0);
  const positiveCounterRef = useRef(0);
  const lowEyeStartRef = useRef<number | null>(null);
  const fastPaceStartRef = useRef<number | null>(null);
  const lowPostureStartRef = useRef<number | null>(null);
  const lastPositiveTimeRef = useRef(0);
  const lastPhysicalTipRef = useRef(0);
  const milestonesRef = useRef({ hook: false, mid: false, close: false });
  const prevFillersRef = useRef(0);
  const finishedRef = useRef(false);

  useEffect(() => {
    const now = Date.now();
    lastTipTimeRef.current = now;
    lastPositiveTimeRef.current = now;
    lastPhysicalTipRef.current = now;
  }, []);

  const {
    transcript,
    interimTranscript,
    currentWpm,
    liveFillersCount,
    secondsSinceLastWord,
    getTimeline,
    startListening,
    stopListening,
    isSupported: speechSupported,
    recognitionError,
  } = useSpeechRecognition(lang);

  const {
    isFaceDetected,
    eyeContactRatio,
    postureScore,
    distanceStatus,
    getTelemetry: getFaceTelemetry,
    startVisionTracking,
    stopVisionTracking,
  } = useMediaPipeVision(showDebugVision);

  const {
    currentVolumeDb,
    currentPitchHz,
    getTelemetry: getAudioTelemetry,
    startAudioAnalysis,
    stopAudioAnalysis,
  } = useAudioAnalyzer();

  useEffect(() => {
    let active = true;
    let internalMicStream: MediaStream | null = null;
    if (soundEnabled) sounds.playDrillStart();
    startListening();

    const attachAudioAndRecorder = (stream: MediaStream) => {
      activeStreamRef.current = stream;
      setHasMicStream(stream.getAudioTracks().length > 0);
      startAudioAnalysis(stream);

      try {
        const audioTracks = stream.getAudioTracks();
        if (audioTracks.length > 0 && typeof MediaRecorder !== 'undefined') {
          const audioStream = new MediaStream(audioTracks);
          const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
          const supported = candidates.find((c) => MediaRecorder.isTypeSupported(c)) || '';
          mimeRef.current = supported || 'audio/webm';
          let rec: MediaRecorder;
          try {
            rec = supported
              ? new MediaRecorder(audioStream, { mimeType: supported, audioBitsPerSecond: 32_000 })
              : new MediaRecorder(audioStream, { audioBitsPerSecond: 32_000 });
          } catch {
            rec = supported
              ? new MediaRecorder(audioStream, { mimeType: supported })
              : new MediaRecorder(audioStream);
          }
          chunksRef.current = [];
          rec.ondataavailable = (ev) => {
            if (ev.data?.size > 0) chunksRef.current.push(ev.data);
          };
          rec.start(1000);
          recorderRef.current = rec;
        }
      } catch {}
    };

    if (mediaStream) {
      const videoEl = videoRef.current;
      const hasVideo = mediaStream.getVideoTracks().some((t) => t.readyState === 'live');
      if (videoEl && hasVideo) {
        videoEl.muted = true;
        videoEl.volume = 0;
        videoEl.srcObject = mediaStream;
        const startVision = () => {
          if (videoEl.videoWidth > 0) startVisionTracking(videoEl, canvasRef.current);
        };
        videoEl.play().catch(() => {});
        if (videoEl.readyState >= 2 && videoEl.videoWidth > 0) startVision();
        else videoEl.addEventListener('loadeddata', startVision, { once: true });
      }
      attachAudioAndRecorder(mediaStream);
    } else if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
      navigator.mediaDevices
        .getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        })
        .then((micStream) => {
          if (!active) {
            micStream.getTracks().forEach((t) => t.stop());
            return;
          }
          internalMicStream = micStream;
          attachAudioAndRecorder(micStream);
        })
        .catch(() => {
          // Graceful fallback to pure timer mode if mic is unavailable
        });
    }

    const timer = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);

    return () => {
      active = false;
      clearInterval(timer);
      if (rebuttalTimerRef.current) clearInterval(rebuttalTimerRef.current);
      stopListening();
      stopVisionTracking();
      stopAudioAnalysis();
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        try {
          recorderRef.current.stop();
        } catch {}
      }
      internalMicStream?.getTracks().forEach((t) => t.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mediaStream]);

  useEffect(() => {
    if (transcriptBottomRef.current) {
      transcriptBottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [transcript, interimTranscript]);

  useEffect(() => {
    if (liveFillersCount > prevFillersRef.current && soundEnabled) {
      sounds.playFillerWarning();
    }
    prevFillersRef.current = liveFillersCount;
  }, [liveFillersCount, soundEnabled]);

  useEffect(() => {
    const now = Date.now();
    const sinceLastTip = (now - lastTipTimeRef.current) / 1000;
    const scheduleTip = (tip: CoachTip) => queueMicrotask(() => setCurrentTip(tip));

    if (isFaceDetected && eyeContactRatio < 0.55) {
      lowEyeStartRef.current ??= now;
    } else {
      lowEyeStartRef.current = null;
    }

    if (isFaceDetected && postureScore < 0.6) {
      lowPostureStartRef.current ??= now;
    } else {
      lowPostureStartRef.current = null;
    }

    if (currentWpm > 175) {
      fastPaceStartRef.current ??= now;
    } else {
      fastPaceStartRef.current = null;
    }

    const triggerNudge = (trigger: 'stall' | 'repetition' | 'milestone') => {
      const tipTs = Date.now();
      lastTipTimeRef.current = tipTs;
      const spoken = `${transcript} ${interimTranscript}`.trim();
      const instant = buildInstantContextualNudge(topicPrompt, elapsedSeconds, trigger);
      scheduleTip({
        text: instant.directive,
        suggestedWords: instant.suggestedWords,
        type: instant.type,
      });

      fetchLiveAiNudge(topicPrompt, spoken, elapsedSeconds, trigger, trackLabel, allowServerGroq).then((ai) => {
        if (ai && lastTipTimeRef.current === tipTs) {
          setCurrentTip({
            text: ai.directive,
            suggestedWords: ai.suggestedWords,
            type: ai.type,
          });
        }
      });
    };

    if (elapsedSeconds >= 10 && !milestonesRef.current.hook && sinceLastTip >= 6) {
      milestonesRef.current.hook = true;
      triggerNudge('milestone');
      return;
    }
    if (elapsedSeconds >= Math.round(targetSeconds * 0.45) && !milestonesRef.current.mid && sinceLastTip >= 6) {
      milestonesRef.current.mid = true;
      triggerNudge('milestone');
      return;
    }
    if (elapsedSeconds >= Math.max(25, targetSeconds - 15) && !milestonesRef.current.close && sinceLastTip >= 6) {
      milestonesRef.current.close = true;
      triggerNudge('milestone');
      return;
    }

    if (sinceLastTip < 7) return;

    if (
      challengeMode === 'live_interrupt' &&
      !followUpTriggeredRef.current &&
      sessionStage === 'speaking' &&
      elapsedSeconds >= 18 &&
      secondsSinceLastWord >= 1.3
    ) {
      const spokenWordsCount = `${transcript} ${interimTranscript}`.trim().split(/\s+/).filter(Boolean).length;
      if (spokenWordsCount >= 20) {
        queueMicrotask(() => {
          void triggerFollowUpRef.current('live_interruption');
        });
        return;
      }
    }

    if (secondsSinceLastWord >= 4.0 && elapsedSeconds > 6 && (mediaStream || hasMicStream) && sessionStage === 'speaking') {
      triggerNudge('stall');
      return;
    }

    if (fastPaceStartRef.current && (now - fastPaceStartRef.current) / 1000 >= 3) {
      lastTipTimeRef.current = now;
      fastPaceStartRef.current = null;
      scheduleTip({ text: 'Whoa Speed Racer (175+ WPM) — pause a beat so that point lands!', type: 'corrective' });
      return;
    }

    const sincePhysical = (now - lastPhysicalTipRef.current) / 1000;
    if (sincePhysical >= 11 && elapsedSeconds > 5 && isFaceDetected) {
      if (lowEyeStartRef.current && (now - lowEyeStartRef.current) / 1000 >= 3) {
        lastTipTimeRef.current = now;
        lastPhysicalTipRef.current = now;
        lowEyeStartRef.current = null;
        scheduleTip({ text: 'Hey, eyes up on the lens! Talk to me right here.', type: 'corrective' });
        return;
      }
      if (lowPostureStartRef.current && (now - lowPostureStartRef.current) / 1000 >= 3.5) {
        lastTipTimeRef.current = now;
        lastPhysicalTipRef.current = now;
        lowPostureStartRef.current = null;
        scheduleTip({ text: 'Shoulders back, chin up — show me that main-character posture!', type: 'corrective' });
        return;
      }
      if (distanceStatus === 'too_close') {
        lastTipTimeRef.current = now;
        lastPhysicalTipRef.current = now;
        scheduleTip({ text: 'Whoa, easy there — scoot back a few inches from the lens.', type: 'corrective' });
        return;
      }
    }

    if ((now - lastPositiveTimeRef.current) / 1000 >= 16 && (!isFaceDetected || eyeContactRatio >= 0.7)) {
      lastTipTimeRef.current = now;
      lastPositiveTimeRef.current = now;
      positiveCounterRef.current += 1;
      const positives = [
        'Locked in! Crisp gaze and super natural rhythm.',
        'Ooh, clean pacing pocket — keep riding this wave!',
        'Steady presence, zero panic — land your next example.',
      ];
      scheduleTip({
        text: positives[positiveCounterRef.current % positives.length],
        type: 'positive',
      });
    }
  }, [
    elapsedSeconds,
    targetSeconds,
    secondsSinceLastWord,
    currentWpm,
    isFaceDetected,
    eyeContactRatio,
    postureScore,
    distanceStatus,
    transcript,
    interimTranscript,
    topicPrompt,
    trackLabel,
    mediaStream,
    hasMicStream,
    allowServerGroq,
    challengeMode,
    sessionStage,
  ]);

  async function stopRecorder(): Promise<Blob | null> {
    const rec = recorderRef.current;
    if (!rec || rec.state === 'inactive') {
      return chunksRef.current.length ? new Blob(chunksRef.current, { type: mimeRef.current.split(';')[0] }) : null;
    }
    return new Promise((resolve) => {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        resolve(chunksRef.current.length ? new Blob(chunksRef.current, { type: mimeRef.current.split(';')[0] }) : null);
      };
      rec.onstop = done;
      try {
        rec.stop();
      } catch {
        done();
      }
      setTimeout(done, 1500);
    });
  }

  async function triggerFollowUpProbe(triggerType: 'after_round' | 'live_interruption'): Promise<boolean> {
    if (followUpTriggeredRef.current || finishedRef.current) return false;
    const spokenNow = `${transcript} ${interimTranscript}`.trim();
    const wordsNow = spokenNow.split(/\s+/).filter(Boolean);
    if (wordsNow.length < 8) return false;

    followUpTriggeredRef.current = true;
    defenseSplitWordCountRef.current = wordsNow.length;
    setSessionStage('probing');
    stopListening();

    try {
      const res = await fetch('/api/follow-up', {
        method: 'POST',
        credentials: 'same-origin',
        headers: await groqApiHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          topic: topicPrompt,
          spoken_text: spokenNow,
          track: trackLabel,
          trigger_type: triggerType,
        }),
      });

      const data = (await res.json()) as {
        skipped?: boolean;
        quoted_claim?: string;
        follow_up_question?: string;
        coach_tip?: string;
      };

      if (!res.ok || data?.skipped || !data?.follow_up_question) {
        if (triggerType === 'after_round') {
          await finalizeAndSubmit();
        } else {
          setSessionStage('speaking');
          startListening();
        }
        return false;
      }

      const nextProbe = {
        quotedClaim: data.quoted_claim || 'Your previous point',
        question: data.follow_up_question,
        coachTip: data.coach_tip || 'Answer the specific question directly in 15–20 seconds.',
      };
      setActiveFollowUp(nextProbe);
      setRebuttalRemaining(20);
      setSessionStage('rebuttal');

      if (soundEnabled) {
        await playFollowUpTts([nextProbe.question], { direction: 'curious', rate: 1 });
      }

      if (!finishedRef.current) {
        startListening();
        if (rebuttalTimerRef.current) clearInterval(rebuttalTimerRef.current);
        rebuttalTimerRef.current = setInterval(() => {
          setRebuttalRemaining((prev) => {
            if (prev <= 1) {
              if (rebuttalTimerRef.current) {
                clearInterval(rebuttalTimerRef.current);
                rebuttalTimerRef.current = null;
              }
              queueMicrotask(() => void finalizeAndSubmitRef.current());
              return 0;
            }
            return prev - 1;
          });
        }, 1000);
      }
      return true;
    } catch {
      if (triggerType === 'after_round') {
        await finalizeAndSubmit();
      } else {
        setSessionStage('speaking');
        startListening();
      }
      return false;
    }
  }

  useEffect(() => {
    triggerFollowUpRef.current = triggerFollowUpProbe;
    finalizeAndSubmitRef.current = finalizeAndSubmit;
  });

  async function finalizeAndSubmit() {
    if (finishedRef.current) return;
    finishedRef.current = true;

    if (rebuttalTimerRef.current) {
      clearInterval(rebuttalTimerRef.current);
      rebuttalTimerRef.current = null;
    }
    stopFollowUpTts();
    stopListening();
    stopVisionTracking();
    stopAudioAnalysis();
    const audioBlob = await stopRecorder();
    activeStreamRef.current?.getTracks().forEach((t) => t.stop());
    mediaStream?.getTracks().forEach((t) => t.stop());

    if (soundEnabled) sounds.playVictoryFanfare();

    const faceTelemetry = getFaceTelemetry();
    const audioTelemetry = getAudioTelemetry();

    const avgEyeContactPct = faceTelemetry.length
      ? Math.round((faceTelemetry.reduce((a, f) => a + f.eye_contact, 0) / faceTelemetry.length) * 100)
      : isFaceDetected
      ? Math.round(eyeContactRatio * 100)
      : null;

    const avgPosturePct = faceTelemetry.length
      ? Math.round((faceTelemetry.reduce((a, f) => a + f.posture_score, 0) / faceTelemetry.length) * 100)
      : isFaceDetected
      ? Math.round(postureScore * 100)
      : null;

    const avgVolumeDb = audioTelemetry.length
      ? Math.round(audioTelemetry.reduce((a, f) => a + f.volume_db, 0) / audioTelemetry.length)
      : currentVolumeDb;

    const combinedText = `${transcript} ${interimTranscript}`.trim();
    const allWords = combinedText.split(/\s+/).filter(Boolean);
    const splitIdx = defenseSplitWordCountRef.current;

    const initialTranscript =
      activeFollowUp && splitIdx !== null ? allWords.slice(0, splitIdx).join(' ') : combinedText;
    const defenseTranscript =
      activeFollowUp && splitIdx !== null ? allWords.slice(splitIdx).join(' ') : '';

    onFinishSession({
      transcript: initialTranscript,
      wordsTimeline: getTimeline(),
      faceTelemetry,
      audioTelemetry,
      actualDuration: Math.max(1, elapsedSeconds),
      audioBlob,
      liveFillersCount,
      avgEyeContactPct,
      avgPosturePct,
      avgVolumeDb,
      followUpExchange: activeFollowUp
        ? {
            quotedClaim: activeFollowUp.quotedClaim,
            question: activeFollowUp.question,
            coachTip: activeFollowUp.coachTip,
            defenseTranscript,
          }
        : null,
    });
  }

  async function handleFinish() {
    if (finishedRef.current || sessionStage === 'probing') return;

    if (
      challengeMode === 'after_round' &&
      !followUpTriggeredRef.current &&
      sessionStage === 'speaking'
    ) {
      const wordsCount = `${transcript} ${interimTranscript}`.trim().split(/\s+/).filter(Boolean).length;
      if (wordsCount >= 12) {
        await triggerFollowUpProbe('after_round');
        return;
      }
    }

    await finalizeAndSubmit();
  }

  const fmtTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const captionFadeClass =
    stageMode === 'polish'
      ? 'opacity-40 hover:opacity-100'
      : stageMode === 'nervous' && elapsedSeconds > targetSeconds * 0.45
      ? 'opacity-30 transition-opacity duration-700'
      : 'opacity-100';

  const hasVideoTrack = Boolean(mediaStream?.getVideoTracks().some((t) => t.readyState === 'live'));

  const activeProblemCue =
    PROBLEM_OPTIONS.find((p) => userProblems.includes(p.id))?.cue || 'Steady lens focus';

  return (
    <div className="max-w-[980px] mx-auto space-y-5">
      {/* Calm Control Header */}
      <div className="bg-white rounded-[24px] border border-[#1111110d] px-4 sm:px-5 py-3.5 sm:py-4 flex flex-wrap items-center justify-between gap-3 sm:gap-4">
        <div className="flex items-center gap-3 min-w-0 w-full sm:w-auto sm:flex-1">
          <span className="px-3 sm:px-3.5 py-1.5 rounded-full bg-[#111111] text-white font-mono text-[12.5px] sm:text-[13px] font-semibold shrink-0">
            {fmtTime(elapsedSeconds)} / {fmtTime(targetSeconds)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#2563eb] truncate">
              {trackLabel} · {frameworkName}
            </p>
            <p className="text-[13.5px] sm:text-[14px] font-medium text-[#111111] truncate max-w-full sm:max-w-[340px]">
              “{topicPrompt}”
            </p>
          </div>
        </div>

        {/* Measured Sensor Pills */}
        <div className="flex flex-wrap items-center gap-2 text-[12px] font-medium text-[#4b5563]">
          <span className="pill-taffy px-3 py-1.5 gap-1.5">
            <Activity className="w-3.5 h-3.5 text-[#2563eb]" />
            {currentWpm > 0 ? `${currentWpm} WPM` : 'Listening'}
          </span>
          {currentVolumeDb !== null && (
            <span className="pill-taffy px-3 py-1.5 gap-1.5">
              <Volume2 className="w-3.5 h-3.5 text-[#059669]" />
              {currentVolumeDb} dB{currentPitchHz > 0 ? ` · ${currentPitchHz} Hz` : ''}
            </span>
          )}
          <span className="pill-taffy px-3 py-1.5 gap-1.5">
            <Eye className="w-3.5 h-3.5 text-[#2563eb]" />
            {isFaceDetected ? `${Math.round(eyeContactRatio * 100)}% Gaze` : 'No cam'}
          </span>
          {isFaceDetected && (
            <span className="pill-taffy px-3 py-1.5 gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-[#059669]" />
              {Math.round(postureScore * 100)}% Posture
            </span>
          )}
        </div>

        {/* Studio Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsSplitScreen((s) => !s)}
            className={`pill-taffy px-3 py-1.5 text-[12px] font-medium cursor-pointer gap-1.5 ${
              isSplitScreen ? 'bg-[#111111] text-white' : 'text-[#111111]'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            {isSplitScreen ? 'Mirror' : 'Transcript'}
          </button>

          {hasVideoTrack && (
            <button
              type="button"
              onClick={() => setShowDebugVision((v) => !v)}
              className={`pill-taffy px-3 py-1.5 text-[12px] font-medium cursor-pointer ${
                showDebugVision ? 'border-[#2563eb] text-[#2563eb] bg-[#eff6ff]' : 'text-[#6f6f6f]'
              }`}
            >
              Mesh
            </button>
          )}

          <button
            type="button"
            onClick={() => setSoundEnabled((s) => !s)}
            aria-label={soundEnabled ? 'Mute cue sounds' : 'Unmute cue sounds'}
            className="w-8 h-8 rounded-full bg-[#f5f5f3] flex items-center justify-center text-[#111111] cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            disabled={sessionStage === 'probing'}
            onClick={() => void handleFinish()}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#ef4444] hover:bg-[#dc2626] disabled:opacity-60 text-white px-5 py-2 text-[13px] font-semibold cursor-pointer transition-colors"
          >
            <StopCircle className="w-4 h-4" />
            <span>
              {sessionStage === 'probing'
                ? 'Sparkyyy thinking...'
                : sessionStage === 'rebuttal'
                ? 'Finish & Score Both'
                : challengeMode === 'after_round' && !followUpTriggeredRef.current
                ? 'Done · Ask Follow-up →'
                : 'Finish & Analyze'}
            </span>
          </button>
        </div>
      </div>

      {/* Sparkyyy Follow-Up Challenge Card OR Live Coach Nudge */}
      {sessionStage === 'probing' ? (
        <div className="rounded-2xl bg-[#111111] text-white px-5 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <SparkyyyMascot size={38} mood="wave" />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#60a5fa]">
                Sparkyyy Follow-up
              </p>
              <p className="text-[14px] font-medium text-white">
                Listening closely to what you just claimed — crafting your follow-up...
              </p>
            </div>
          </div>
          <div className="w-5 h-5 rounded-full border-2 border-[#60a5fa] border-t-transparent animate-spin shrink-0" />
        </div>
      ) : sessionStage === 'rebuttal' && activeFollowUp ? (
        <div className="rounded-2xl bg-[#111111] text-white p-4 sm:p-5 space-y-3 border border-[#2563eb]/40 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0 flex-1">
              <SparkyyyMascot size={40} mood={ttsPlaying ? 'wave' : 'alert'} />
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#2563eb] text-[10.5px] font-bold uppercase tracking-wider text-white">
                    Heard: “{activeFollowUp.quotedClaim}”
                  </span>
                  <span className="text-[11.5px] font-mono text-[#60a5fa]">
                    {rebuttalRemaining}s defense
                  </span>
                </div>
                <p className="text-[15px] sm:text-[16px] font-semibold text-white leading-snug">
                  “{activeFollowUp.question}”
                </p>
                <p className="text-[12px] text-white/70">Cue: {activeFollowUp.coachTip}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void finalizeAndSubmit()}
              className="pill-taffy !bg-white/10 !border-white/15 !text-white px-3.5 py-1.5 text-[12px] font-semibold hover:!bg-white/20 cursor-pointer shrink-0"
            >
              Skip &amp; Get Report →
            </button>
          </div>
        </div>
      ) : (
        <div
          className={`rounded-2xl border px-4 sm:px-5 py-3 space-y-2 ${
            currentTip.type === 'positive'
              ? 'bg-[#e1f0e7]/80 border-[#10b981]/25 text-[#065f46]'
              : currentTip.type === 'prompt'
              ? 'bg-[#eff6ff] border-[#2563eb]/25 text-[#1e3a8a]'
              : 'bg-[#fef2f2] border-[#fecaca] text-[#991b1b]'
          }`}
        >
          <div className="flex items-center gap-3 text-[13.5px] font-semibold">
            <SparkyyyMascot
              size={34}
              mood={
                currentTip.type === 'corrective'
                  ? 'alert'
                  : currentTip.type === 'positive'
                  ? 'celebrate'
                  : 'wave'
              }
            />
            <div className="min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-wider opacity-70 block">
                Sparkyyy Live Cue
              </span>
              <span>{currentTip.text}</span>
            </div>
          </div>
          {currentTip.suggestedWords && (
            <p className="rounded-xl bg-white/90 px-3.5 py-2 text-[13px] font-medium text-[#111111]">
              {currentTip.suggestedWords}
            </p>
          )}
        </div>
      )}

      {/* Main Live Video & Guided Stage */}
      <div className={`grid grid-cols-1 gap-5 ${isSplitScreen ? 'lg:grid-cols-12' : ''}`}>
        <div
          className={`relative rounded-[28px] bg-[#121214] text-white overflow-hidden min-h-[380px] sm:min-h-[450px] flex flex-col justify-between p-5 sm:p-6 border border-[#111111] ${
            isSplitScreen ? 'lg:col-span-7' : ''
          }`}
        >
          {hasVideoTrack && (
            <>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="absolute inset-0 w-full h-full object-cover"
                style={{ transform: 'scaleX(-1)' }}
              />
              <canvas
                ref={canvasRef}
                className="absolute inset-0 w-full h-full pointer-events-none"
                style={{ transform: 'scaleX(-1)', display: showDebugVision ? 'block' : 'none' }}
              />
            </>
          )}

          <div className="relative z-10 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/70 backdrop-blur-md text-[12px] font-medium">
              <span className="w-2 h-2 rounded-full bg-[#ef4444] animate-pulse" />
              {getLanguageConfig(lang).nativeName}
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/70 backdrop-blur-md text-[12px] font-medium text-[#34d399]">
              <Shield className="w-3.5 h-3.5" /> Video processed locally
            </span>
          </div>

          <div className={`relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-3 my-4 ${captionFadeClass}`}>
            {cues.map((cue, idx) => (
              <div
                key={cue}
                className="rounded-2xl bg-black/55 backdrop-blur-md px-4 py-3 text-[13px] text-white/95 border border-white/10"
              >
                <span className="text-[#60a5fa] font-semibold mr-2">0{idx + 1}</span>
                {cue}
              </div>
            ))}
          </div>

          <div className="relative z-10 space-y-2.5">
            <div className="rounded-2xl bg-black/80 backdrop-blur-md border border-white/15 p-4 space-y-1.5">
              <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-white/65">
                <span className="inline-flex items-center gap-1.5 text-[#60a5fa] font-semibold">
                  <Mic className="w-3 h-3" /> Live Prompter
                </span>
                <span>
                  {transcript.split(/\s+/).filter(Boolean).length} words · {liveFillersCount} fillers
                </span>
              </div>
              <p className="text-[14.5px] leading-relaxed text-white min-h-[24px]">
                {transcript || interimTranscript ? (
                  <>
                    <span className="text-white/90">
                      {transcript.split(/\s+/).filter(Boolean).slice(-18).join(' ')}{' '}
                    </span>
                    {interimTranscript && (
                      <span className="bg-[#2563eb] text-white font-semibold px-2 py-0.5 rounded-md">
                        {interimTranscript}
                      </span>
                    )}
                  </>
                ) : (
                  <span className="text-white/55 italic">
                    {!speechSupported || recognitionError === 'network' || recognitionError === 'service-not-allowed'
                      ? 'Live browser captions unavailable here — recording your audio for Groq Whisper transcription on finish...'
                      : recognitionError === 'not-allowed' || recognitionError === 'audio-capture'
                      ? 'Microphone permission needed — enable mic access so Whisper can transcribe your answer.'
                      : 'Speak aloud — captions and filler telemetry appear in real time...'}
                  </span>
                )}
              </p>
            </div>

            <div className="flex items-center justify-between text-[12px] text-white/75 px-1">
              <span>Focus cue: {activeProblemCue}</span>
            </div>
          </div>
        </div>

        {isSplitScreen && (
          <div className="lg:col-span-5 bg-white rounded-[28px] border border-[#1111110d] p-6 flex flex-col justify-between max-h-[460px]">
            <div className="flex items-center justify-between pb-3 border-b border-[#1111110a]">
              <span className="text-[13.5px] font-semibold text-[#111111]">Full Live Transcript</span>
              <span className="text-[12px] font-medium text-[#2563eb]">{liveFillersCount} fillers</span>
            </div>
            <div className="flex-1 overflow-y-auto py-4 text-[14.5px] leading-[1.7] text-[#111111]">
              {transcript || interimTranscript ? (
                <>
                  <span>{transcript} </span>
                  {interimTranscript && (
                    <span className="bg-[#eff6ff] text-[#1d4ed8] font-medium px-1.5 py-0.5 rounded">
                      {interimTranscript}
                    </span>
                  )}
                </>
              ) : (
                <p className="text-[#9a9a9a] italic">Waiting for spoken words...</p>
              )}
              <div ref={transcriptBottomRef} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
