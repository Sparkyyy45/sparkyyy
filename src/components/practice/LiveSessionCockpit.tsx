'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  ArrowLeft,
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
import { PixlDotMatrixLoader } from '@/components/ui/PixlControls';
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
  onExitSession?: () => void;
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
  onExitSession,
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

  const wordCount = `${transcript} ${interimTranscript}`.trim().split(/\s+/).filter(Boolean).length;
  const micBarPct =
    currentVolumeDb !== null ? Math.max(8, Math.min(100, Math.round(((currentVolumeDb + 60) / 55) * 100))) : 0;
  const progressRatio = targetSeconds > 0 ? Math.min(0.999, elapsedSeconds / targetSeconds) : 0;
  const activeCueIndex = cues.length > 0 ? Math.min(cues.length - 1, Math.floor(progressRatio * cues.length)) : 0;

  return (
    <div className="max-w-[980px] mx-auto space-y-4">
      {/* Minimal Top Studio Bar */}
      <div className="surface-dualite !rounded-[16px] px-3.5 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          {onExitSession && (
            <button
              type="button"
              onClick={onExitSession}
              aria-label="Exit practice session"
              className="pill-taffy w-8 h-8 justify-center text-[#000000] cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#000000] text-white font-mono text-[12px] font-semibold tabular-nums shrink-0">
            <span className="w-2 h-2 rounded-full bg-[#ef4444] animate-pulse" />
            {fmtTime(elapsedSeconds)} / {fmtTime(targetSeconds)}
          </span>
          <span className="hidden sm:inline text-[12.5px] font-medium text-[#4d5763] truncate">
            {trackLabel} · {frameworkName}
          </span>
        </div>

        {/* Quiet Inline Telemetry Readout */}
        <div className="hidden md:flex items-center gap-3 text-[12px] font-medium text-[#4d5763] tabular-nums">
          <span className="inline-flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-[#1082fe]" />
            {currentWpm > 0 ? `${currentWpm} WPM` : 'Listening'}
          </span>
          {currentVolumeDb !== null && (
            <>
              <span className="text-[#e2e0da]">|</span>
              <span className="inline-flex items-center gap-1.5">
                <Volume2 className="w-3.5 h-3.5 text-[#059669]" />
                {currentVolumeDb} dB{currentPitchHz > 0 ? ` · ${currentPitchHz} Hz` : ''}
              </span>
            </>
          )}
          {isFaceDetected && (
            <>
              <span className="text-[#e2e0da]">|</span>
              <span className="inline-flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5 text-[#1082fe]" />
                {Math.round(eyeContactRatio * 100)}% Gaze
              </span>
              <span className="text-[#e2e0da]">|</span>
              <span className="inline-flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-[#059669]" />
                {Math.round(postureScore * 100)}% Posture
              </span>
            </>
          )}
        </div>

        {/* Studio Actions */}
        <div className="flex items-center gap-2 ml-auto sm:ml-0">
          <button
            type="button"
            onClick={() => setIsSplitScreen((s) => !s)}
            className={`px-3 py-1.5 rounded-full text-[12px] font-medium cursor-pointer inline-flex items-center gap-1.5 border transition-colors ${
              isSplitScreen
                ? 'bg-[#000000] text-white border-[#000000]'
                : 'pill-taffy text-[#000000]'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{isSplitScreen ? 'Hide Transcript' : 'Transcript'}</span>
          </button>

          {hasVideoTrack && (
            <button
              type="button"
              onClick={() => setShowDebugVision((v) => !v)}
              className={`px-3 py-1.5 rounded-full text-[12px] font-medium cursor-pointer border transition-colors ${
                showDebugVision
                  ? 'border-[#1082fe]/40 text-[#1082fe] bg-[#eff6ff]'
                  : 'pill-taffy text-[#4d5763]'
              }`}
            >
              Mesh
            </button>
          )}

          <button
            type="button"
            onClick={() => setSoundEnabled((s) => !s)}
            aria-label={soundEnabled ? 'Mute cue sounds' : 'Unmute cue sounds'}
            className="pill-taffy w-8 h-8 justify-center text-[#000000] cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            disabled={sessionStage === 'probing'}
            onClick={() => void handleFinish()}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#dc2626] hover:bg-[#b91c1c] disabled:opacity-60 text-white px-4 sm:px-5 py-2 text-[12.5px] font-semibold cursor-pointer transition-colors whitespace-nowrap"
          >
            <StopCircle className="w-3.5 h-3.5 shrink-0" />
            <span>
              {sessionStage === 'probing'
                ? 'Thinking...'
                : sessionStage === 'rebuttal'
                ? 'Finish & Score'
                : challengeMode === 'after_round' && !followUpTriggeredRef.current
                ? 'Done · Follow-up →'
                : 'Finish & Analyze'}
            </span>
          </button>
        </div>
      </div>

        {/* Editorial Prompt Header + Progressive Pacing Cues */}
      <div className="surface-dualite !rounded-[18px] px-5 sm:px-7 py-4 sm:py-5 space-y-3">
        <p className="font-serif-display text-[22px] sm:text-[26px] leading-[1.2] tracking-[-0.02em] text-[#000000]">
          “{topicPrompt}”
        </p>
        <div className={`flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] ${captionFadeClass}`}>
          {cues.map((cue, idx) => {
            const isCurrentStep = idx === activeCueIndex;
            return (
              <span
                key={cue}
                className={`inline-flex items-center gap-1.5 transition-colors duration-300 ${
                  isCurrentStep ? 'text-[#000000] font-medium' : 'text-[#4d5763]'
                }`}
              >
                <span
                  className={`w-4 h-4 rounded-full text-[10.5px] font-bold flex items-center justify-center shrink-0 transition-colors duration-300 tabular-nums ${
                    isCurrentStep
                      ? 'bg-[#1082fe] text-white'
                      : 'bg-[#f2f1ed] text-[#4d5763]'
                  }`}
                >
                  {idx + 1}
                </span>
                <span>{cue}</span>
              </span>
            );
          })}
        </div>

        {/* Mobile Live Telemetry Strip (visible below md where top bar stays clean) */}
        <div className="flex md:hidden flex-wrap items-center gap-3 pt-2 border-t border-[#eceae4] text-[11.5px] font-medium text-[#4d5763] tabular-nums">
          <span className="inline-flex items-center gap-1">
            <Activity className="w-3.5 h-3.5 text-[#1082fe]" />
            {currentWpm > 0 ? `${currentWpm} WPM` : 'Listening'}
          </span>
          {currentVolumeDb !== null && (
            <span className="inline-flex items-center gap-1">
              <Volume2 className="w-3.5 h-3.5 text-[#059669]" />
              {currentVolumeDb} dB
            </span>
          )}
          {isFaceDetected && (
            <>
              <span className="inline-flex items-center gap-1">
                <Eye className="w-3.5 h-3.5 text-[#1082fe]" />
                {Math.round(eyeContactRatio * 100)}% Gaze
              </span>
              <span className="inline-flex items-center gap-1">
                <UserCheck className="w-3.5 h-3.5 text-[#059669]" />
                {Math.round(postureScore * 100)}% Posture
              </span>
            </>
          )}
        </div>
      </div>

      {/* Sparkyyy Follow-Up Challenge Card OR Sleek Live Cue */}
      {sessionStage === 'probing' ? (
        <div className="pixl-fade-slide rounded-[16px] bg-[#0a0a0c] text-white px-5 py-3.5 flex items-center justify-between gap-4 border border-white/10">
          <div className="flex items-center gap-3">
            <SparkyyyMascot size={36} mood="wave" />
            <p className="text-[13.5px] font-medium text-white">
              Listening closely to your claim — crafting your follow-up...
            </p>
          </div>
          <PixlDotMatrixLoader tone="light" size="sm" />
        </div>
      ) : sessionStage === 'rebuttal' && activeFollowUp ? (
        <div className="pixl-fade-slide rounded-[18px] bg-[#0a0a0c] text-white p-4 sm:p-5 space-y-3 border border-[#1082fe]/40">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0 flex-1">
              <SparkyyyMascot size={38} mood={ttsPlaying ? 'wave' : 'alert'} />
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#1082fe] text-[10.5px] font-semibold text-white">
                    Heard: “{activeFollowUp.quotedClaim}”
                  </span>
                  <span className="text-[11.5px] font-mono text-[#60a5fa] tabular-nums">
                    {rebuttalRemaining}s defense
                  </span>
                </div>
                <p className="font-serif-display text-[20px] sm:text-[22px] text-white leading-snug">
                  “{activeFollowUp.question}”
                </p>
                <p className="text-[12px] text-white/70">Cue: {activeFollowUp.coachTip}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void finalizeAndSubmit()}
              className="px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-white text-[12px] font-semibold hover:bg-white/20 transition-colors cursor-pointer shrink-0"
            >
              Skip &amp; Get Report →
            </button>
          </div>
        </div>
      ) : (
        <div
          className={`rounded-[14px] border px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5 transition-colors duration-200 ${
            currentTip.type === 'positive'
              ? 'bg-[#edf7f1] border-[#10b981]/30 text-[#065f46]'
              : currentTip.type === 'prompt'
              ? 'bg-[#eff6ff] border-[#1082fe]/25 text-[#096fe0]'
              : 'bg-[#fef2f2] border-[#fecaca] text-[#991b1b]'
          }`}
        >
          <div className="flex items-center gap-2.5 text-[13px] font-medium min-w-0 flex-1">
            <SparkyyyMascot
              size={30}
              mood={
                currentTip.type === 'corrective'
                  ? 'alert'
                  : currentTip.type === 'positive'
                  ? 'celebrate'
                  : 'wave'
              }
            />
            <span className="leading-snug">{currentTip.text}</span>
          </div>
          {currentTip.suggestedWords && (
            <span className="rounded-[10px] bg-white/95 border border-[#e8e6e1] px-3 py-1 text-[12.5px] font-medium text-[#000000]">
              {currentTip.suggestedWords}
            </span>
          )}
        </div>
      )}

      {/* Main Live Stage (Camera Mirror OR Architectural Audio Studio) */}
      <div className={`grid grid-cols-1 gap-4 ${isSplitScreen ? 'lg:grid-cols-12' : ''}`}>
        {hasVideoTrack ? (
          <div
            className={`relative rounded-[18px] bg-[#0a0a0c] text-white overflow-hidden min-h-[290px] sm:min-h-[420px] lg:min-h-[480px] flex flex-col justify-between p-4 sm:p-5 border border-[#1d1d22] ${
              isSplitScreen ? 'lg:col-span-7' : ''
            }`}
          >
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

            <div className="relative z-10 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-black/65 backdrop-blur-md text-[12px] font-medium">
                {getLanguageConfig(lang).nativeName}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/65 backdrop-blur-md text-[12px] font-medium text-[#6ee7b7]">
                <Shield className="w-3.5 h-3.5" /> Local vision
              </span>
            </div>

            <div className="relative z-10 rounded-[14px] bg-black/75 backdrop-blur-md border border-white/15 px-4 py-3 space-y-1">
              <div className="flex items-center justify-between text-[11px] font-medium text-white/65">
                <span className="inline-flex items-center gap-1.5 text-[#93c5fd]">
                  <Mic className="w-3 h-3" /> Live Captions
                </span>
                <span className="tabular-nums">
                  {wordCount} words · {liveFillersCount} fillers · {activeProblemCue}
                </span>
              </div>
              <p className="text-[14.5px] leading-relaxed text-white min-h-[22px]">
                {transcript || interimTranscript ? (
                  <>
                    <span className="text-white/90">
                      {transcript.split(/\s+/).filter(Boolean).slice(-18).join(' ')}{' '}
                    </span>
                    {interimTranscript && (
                      <span className="bg-[#1082fe] text-white font-semibold px-1.5 py-0.5 rounded">
                        {interimTranscript}
                      </span>
                    )}
                  </>
                ) : (
                  <span className="text-white/60 italic">
                    {!speechSupported || recognitionError === 'network' || recognitionError === 'service-not-allowed'
                      ? 'Live browser captions unavailable here — recording audio for Groq Whisper on finish...'
                      : recognitionError === 'not-allowed' || recognitionError === 'audio-capture'
                      ? 'Enable microphone access so Whisper can transcribe your answer.'
                      : 'Speak aloud — live captions and pace appear here...'}
                  </span>
                )}
              </p>
            </div>
          </div>
        ) : (
          /* Architectural Audio-Only Studio Stage */
          <div
            className={`surface-dualite overflow-hidden flex flex-col justify-between min-h-[340px] ${
              isSplitScreen ? 'lg:col-span-7' : ''
            }`}
          >
            <div className="px-5 sm:px-7 py-3.5 border-b border-[#eceae4] bg-[#fcfcfb] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-[12px] font-medium text-[#4d5763]">
                <span className="px-2.5 py-1 rounded-full bg-white border border-[#e8e6e1] text-[#000000]">
                  {getLanguageConfig(lang).nativeName}
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#047857]">
                  <Mic className="w-3.5 h-3.5" />
                  {hasMicStream ? 'Audio recording · Whisper ready' : 'Guided timer mode'}
                </span>
              </div>

              {hasMicStream && (
                <div className="flex items-center gap-2 text-[12px] text-[#4d5763]">
                  <div className="flex items-end gap-0.5 h-3.5">
                    {[0.35, 0.7, 1, 0.6, 0.4].map((scale, i) => (
                      <span
                        key={i}
                        className="w-1 rounded-full bg-[#1082fe] transition-all duration-100"
                        style={{ height: `${Math.max(20, Math.round(micBarPct * scale))}%` }}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex-1 bg-grid-hairline px-5 sm:px-8 py-8 flex flex-col justify-center">
              <p className="text-[17px] sm:text-[19px] leading-[1.65] text-[#000000]">
                {transcript || interimTranscript ? (
                  <>
                    <span>{transcript} </span>
                    {interimTranscript && (
                      <span className="bg-[#eff6ff] text-[#1082fe] font-medium px-1.5 py-0.5 rounded">
                        {interimTranscript}
                      </span>
                    )}
                  </>
                ) : (
                  <span className="text-[#4d5763] italic text-[15px]">
                    {!speechSupported || recognitionError === 'network' || recognitionError === 'service-not-allowed'
                      ? 'Live browser captions unavailable here — recording your audio for Groq Whisper transcription on finish.'
                      : recognitionError === 'not-allowed' || recognitionError === 'audio-capture'
                      ? 'Microphone permission needed — enable mic access so Whisper can transcribe your answer.'
                      : 'Speak naturally — your words, pacing, and filler count update in real time.'}
                  </span>
                )}
              </p>
            </div>

            <div className="px-5 sm:px-7 py-3 border-t border-[#eceae4] bg-white flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#4d5763] tabular-nums">
              <span>Focus: {activeProblemCue}</span>
              <span>
                {wordCount} words · {liveFillersCount} fillers
                {currentWpm > 0 ? ` · ${currentWpm} WPM` : ''}
              </span>
            </div>
          </div>
        )}

        {isSplitScreen && (
          <div className="pixl-fade-slide lg:col-span-5 surface-dualite p-5 sm:p-6 flex flex-col justify-between max-h-[490px]">
            <div className="flex items-center justify-between pb-3 border-b border-[#eceae4]">
              <span className="text-[13.5px] font-semibold text-[#000000]">Full Live Transcript</span>
              <span className="text-[12px] font-medium text-[#1082fe] tabular-nums">
                {wordCount}w · {liveFillersCount} fillers
              </span>
            </div>
            <div className="flex-1 overflow-y-auto py-4 text-[14.5px] leading-[1.7] text-[#000000]">
              {transcript || interimTranscript ? (
                <>
                  <span>{transcript} </span>
                  {interimTranscript && (
                    <span className="bg-[#eff6ff] text-[#1082fe] font-medium px-1.5 py-0.5 rounded">
                      {interimTranscript}
                    </span>
                  )}
                </>
              ) : (
                <p className="text-[#4d5763] italic">Waiting for spoken words...</p>
              )}
              <div ref={transcriptBottomRef} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
