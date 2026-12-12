'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { getFillersForLanguage } from '@/lib/languages';

export interface WordTimestamp {
  word: string;
  start: number;
  end: number;
  confidence: number;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  lang: string;
  onstart: (() => void) | null;
  onresult: ((event: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string; confidence: number } }> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  abort: () => void;
}

export function useSpeechRecognition(lang: string = 'en-IN') {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [currentWpm, setCurrentWpm] = useState(0);
  const [liveFillersCount, setLiveFillersCount] = useState(0);
  const [secondsSinceLastWord, setSecondsSinceLastWord] = useState(0);
  const [isSupported, setIsSupported] = useState(true);
  const [recognitionError, setRecognitionError] = useState<string | null>(null);

  const transcriptRef = useRef('');
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const wordsTimelineRef = useRef<WordTimestamp[]>([]);
  const startTimeRef = useRef(0);
  const lastSpokenTimestampRef = useRef(0);
  const keepAliveRef = useRef(false);
  const networkRetriesRef = useRef(0);

  useEffect(() => {
    lastSpokenTimestampRef.current = Date.now();
    if (typeof window !== 'undefined') {
      const win = window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown };
      if (!win.SpeechRecognition && !win.webkitSpeechRecognition) {
        queueMicrotask(() => setIsSupported(false));
      }
    }
  }, []);

  useEffect(() => {
    if (!isListening) return;
    const interval = setInterval(() => {
      setSecondsSinceLastWord((Date.now() - lastSpokenTimestampRef.current) / 1000);
    }, 500);
    return () => clearInterval(interval);
  }, [isListening]);

  const initRecognition = useCallback((): SpeechRecognitionInstance | null => {
    if (typeof window === 'undefined') return null;
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) return null;

    const recognition = new SpeechRec();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognition.lang = lang || 'en-IN';

    recognition.onstart = () => {
      setIsListening(true);
      setRecognitionError(null);
      if (!startTimeRef.current) startTimeRef.current = Date.now();
      lastSpokenTimestampRef.current = Date.now();
    };

    recognition.onresult = (event) => {
      networkRetriesRef.current = 0;
      setRecognitionError(null);
      lastSpokenTimestampRef.current = Date.now();
      setSecondsSinceLastWord(0);

      let finalChunk = '';
      let interimChunk = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const item = event.results[i];
        const text = item[0]?.transcript || '';
        if (item.isFinal) {
          finalChunk += text + ' ';
          const words = text.trim().split(/\s+/).filter(Boolean);
          const nowSec = Math.max(0.1, (Date.now() - startTimeRef.current) / 1000);
          const lastEnd = wordsTimelineRef.current.length
            ? wordsTimelineRef.current[wordsTimelineRef.current.length - 1].end
            : 0;
          const chunkDuration = Math.max(0.35 * words.length, nowSec - lastEnd);
          const chunkStart = Math.max(lastEnd, nowSec - chunkDuration);
          const wordDur = chunkDuration / Math.max(words.length, 1);

          words.forEach((w, idx) => {
            wordsTimelineRef.current.push({
              word: w,
              start: parseFloat((chunkStart + idx * wordDur).toFixed(2)),
              end: parseFloat((chunkStart + (idx + 1) * wordDur).toFixed(2)),
              confidence: item[0]?.confidence || 0.95,
            });
          });
        } else {
          interimChunk += text;
        }
      }

      if (finalChunk) {
        const updated = (transcriptRef.current + ' ' + finalChunk).trim();
        transcriptRef.current = updated;
        setTranscript(updated);
        const totalWords = updated.split(/\s+/).filter(Boolean).length;
        const elapsedMin = Math.max(1, (Date.now() - startTimeRef.current) / 1000) / 60;
        setCurrentWpm(Math.round(totalWords / elapsedMin));
      }

      setInterimTranscript(interimChunk);

      const fullStream = `${transcriptRef.current} ${interimChunk}`.trim();
      const fillers = getFillersForLanguage(lang);
      const pattern = fillers.map((f) => f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
      const matches = fullStream.match(new RegExp(`\\b(${pattern})\\b`, 'gi'));
      setLiveFillersCount(matches ? matches.length : 0);
    };

    recognition.onerror = (event) => {
      if (
        event.error === 'not-allowed' ||
        event.error === 'service-not-allowed' ||
        event.error === 'audio-capture'
      ) {
        keepAliveRef.current = false;
        setRecognitionError(event.error);
      } else if (event.error === 'network') {
        networkRetriesRef.current += 1;
        setRecognitionError('network');
        if (networkRetriesRef.current >= 2) {
          keepAliveRef.current = false;
        }
      }
    };

    recognition.onend = () => {
      if (keepAliveRef.current) {
        setTimeout(() => {
          if (keepAliveRef.current && recognitionRef.current) {
            try {
              recognitionRef.current.start();
            } catch {}
          }
        }, 150);
      } else {
        setIsListening(false);
      }
    };

    return recognition;
  }, [lang]);

  const startListening = useCallback(() => {
    keepAliveRef.current = true;
    networkRetriesRef.current = 0;
    setRecognitionError(null);
    setInterimTranscript('');
    startTimeRef.current = Date.now();
    lastSpokenTimestampRef.current = Date.now();
    setSecondsSinceLastWord(0);

    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {}
      recognitionRef.current = null;
    }

    const recognition = initRecognition();
    if (recognition) {
      recognitionRef.current = recognition;
      try {
        recognition.start();
      } catch {}
    }
  }, [initRecognition]);

  const stopListening = useCallback(() => {
    keepAliveRef.current = false;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {}
      recognitionRef.current = null;
    }
    setIsListening(false);
  }, []);

  const resetTranscript = useCallback(() => {
    transcriptRef.current = '';
    setTranscript('');
    setInterimTranscript('');
    wordsTimelineRef.current = [];
    setCurrentWpm(0);
    setLiveFillersCount(0);
    setSecondsSinceLastWord(0);
    startTimeRef.current = 0;
  }, []);

  const getTimeline = useCallback(() => [...wordsTimelineRef.current], []);

  return {
    isListening,
    transcript,
    interimTranscript,
    currentWpm,
    liveFillersCount,
    secondsSinceLastWord,
    getTimeline,
    startListening,
    stopListening,
    resetTranscript,
    isSupported,
    recognitionError,
  };
}
