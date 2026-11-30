'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Calendar,
  Check,
  Gauge,
  Plus,
  Sparkles,
  Volume2,
} from 'lucide-react';
import SparkyyyMascot from '../SparkyyyMascot';
import { getDailyFiveWords, type DictionaryEntry } from '@/lib/dictionary-data';
import type { VocabItem } from '@/lib/appwrite/server';

interface VocabBankSectionProps {
  savedVocab: VocabItem[];
  activeTrackId: string;
  onSaveEntry: (item: VocabItem) => void;
  onToggleMastered: (id: string) => void;
  onPracticeWord: (trackId: string) => void;
}

function getLocalDateKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function createTimestampId(prefix: string) {
  return `${prefix}-${Date.now()}`;
}

export default function VocabBankSection({
  savedVocab,
  activeTrackId,
  onSaveEntry,
  onToggleMastered,
  onPracticeWord,
}: VocabBankSectionProps) {
  const [subTab, setSubTab] = useState<'daily' | 'saved'>('daily');
  const [newWeak, setNewWeak] = useState('');
  const [newStrong, setNewStrong] = useState('');
  const [newExample, setNewExample] = useState('');

  // Pronunciation playback state
  const [slowMode, setSlowMode] = useState(false);
  const [playingId, setPlayingId] = useState<string | null>(null);

  const initialFallback = useMemo(() => getDailyFiveWords(), []);
  const dateKey = useMemo(() => getLocalDateKey(), []);
  const [dailyEntries, setDailyEntries] = useState<DictionaryEntry[]>(initialFallback.entries);
  const [dailyLoading, setDailyLoading] = useState(true);
  const [dailySource, setDailySource] = useState<'loading' | 'live-corpus' | 'fallback'>('loading');

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const savedById = useMemo(() => new Map(savedVocab.map((v) => [v.id, v])), [savedVocab]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    fetch(`/api/dictionary?daily=${encodeURIComponent(dateKey)}`, {
      signal: controller.signal,
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active) return;
        if (Array.isArray(data?.items) && data.items.length > 0) {
          setDailyEntries(data.items);
          setDailySource('live-corpus');
        } else {
          setDailySource('fallback');
        }
      })
      .catch(() => {
        if (active) setDailySource('fallback');
      })
      .finally(() => {
        if (active) setDailyLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [dateKey]);

  const practicedTodayCount = useMemo(
    () =>
      dailyEntries.filter((entry) => {
        const saved = savedById.get(entry.id);
        return saved?.practicedDate === dateKey || saved?.mastered;
      }).length,
    [dailyEntries, savedById, dateKey]
  );

  function toVocabItem(entry: DictionaryEntry, practicedToday = false): VocabItem {
    return {
      id: entry.id,
      weak: entry.replaces,
      strong: entry.word,
      track: entry.track,
      example: entry.example,
      phonetic: entry.phonetic,
      meaning: entry.meaning,
      synonyms: entry.synonyms,
      antonyms: entry.antonyms,
      mastered: false,
      ...(practicedToday ? { practicedDate: dateKey } : {}),
    };
  }

  function handleMarkPracticed(entry: DictionaryEntry) {
    const existing = savedById.get(entry.id);
    if (!existing) {
      onSaveEntry(toVocabItem(entry, true));
    } else if (!existing.mastered) {
      onToggleMastered(entry.id);
    }
  }

  async function handleListenPronunciation(entry: DictionaryEntry) {
    setPlayingId(entry.id);
    const url = entry.audioUrl || '';

    if (url && !slowMode) {
      try {
        if (audioRef.current) audioRef.current.pause();
        const audio = new Audio(url);
        audioRef.current = audio;
        audio.onended = () => setPlayingId(null);
        audio.onerror = () => speakWithWebSpeech(entry.word);
        await audio.play();
        return;
      } catch {
        // fallback cleanly
      }
    }

    speakWithWebSpeech(entry.word);
  }

  function speakWithWebSpeech(text: string) {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'en-US';
      utter.rate = slowMode ? 0.68 : 0.92;
      utter.onend = () => setPlayingId(null);
      utter.onerror = () => setPlayingId(null);
      window.speechSynthesis.speak(utter);
    } else {
      setPlayingId(null);
    }
  }

  function handleAddCustom(e: React.FormEvent) {
    e.preventDefault();
    if (!newWeak.trim() || !newStrong.trim()) return;
    onSaveEntry({
      id: createTimestampId('custom'),
      weak: newWeak.trim(),
      strong: newStrong.trim(),
      track: activeTrackId,
      example: newExample.trim() || `Use "${newStrong.trim()}" cleanly in your next rep.`,
      mastered: false,
      custom: true,
    });
    setNewWeak('');
    setNewStrong('');
    setNewExample('');
  }

  function renderWordCard(entry: DictionaryEntry) {
    const saved = savedById.get(entry.id);
    const isPracticed = Boolean(saved?.practicedDate === dateKey || saved?.mastered);
    const isPlaying = playingId === entry.id;

    return (
      <div
        key={entry.id}
        className="card-taffy bg-white p-5 sm:p-6 flex flex-col justify-between gap-4"
      >
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-[20px] font-semibold tracking-[-0.02em] text-[#111111] break-words">
                  {entry.word}
                </h3>
                {entry.phonetic && (
                  <span className="text-[12.5px] font-mono text-[#6f6f6f]">{entry.phonetic}</span>
                )}
                <span className="px-2 py-0.5 rounded-full bg-[#f5f5f3] text-[11px] font-medium text-[#6f6f6f]">
                  {entry.partOfSpeech}
                </span>
              </div>
              <p className="text-[12px] text-[#9a9a9a] mt-0.5">
                Replaces: <span className="line-through">{entry.replaces}</span>
              </p>
            </div>

            <button
              type="button"
              onClick={() => onSaveEntry(toVocabItem(entry))}
              aria-label={saved ? 'Remove from saved' : 'Save word'}
              className={`p-2 rounded-full cursor-pointer shrink-0 ${
                saved ? 'bg-[#eff6ff] text-[#2563eb]' : 'bg-[#f5f5f3] text-[#6f6f6f] hover:text-[#111111]'
              }`}
            >
              {saved ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleListenPronunciation(entry)}
              className={`pill-taffy px-3 py-1.5 text-[12px] font-medium cursor-pointer gap-1.5 ${
                isPlaying ? 'border-[#2563eb] text-[#2563eb] bg-[#eff6ff]' : 'text-[#111111]'
              }`}
            >
              <Volume2 className="w-3.5 h-3.5 text-[#2563eb]" />
              {isPlaying ? 'Playing...' : slowMode ? 'Listen slow' : 'Listen'}
            </button>
          </div>

          <p className="text-[14px] text-[#111111] leading-relaxed">{entry.meaning}</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <div className="rounded-xl bg-[#fafaf8] px-3 py-2 border border-[#11111108]">
              <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[#059669] mb-1">
                Synonyms
              </p>
              <p className="text-[12.5px] text-[#4b5563]">
                {entry.synonyms.length ? entry.synonyms.join(' · ') : '—'}
              </p>
            </div>
            <div className="rounded-xl bg-[#fafaf8] px-3 py-2 border border-[#11111108]">
              <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[#ea580c] mb-1">
                Antonyms
              </p>
              <p className="text-[12.5px] text-[#4b5563]">
                {entry.antonyms.length ? entry.antonyms.join(' · ') : '—'}
              </p>
            </div>
          </div>

          <p className="text-[13px] text-[#6f6f6f] italic leading-relaxed">“{entry.example}”</p>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-[#11111108]">
          <button
            type="button"
            onClick={() => handleMarkPracticed(entry)}
            className={`text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
              isPracticed ? 'text-[#059669]' : 'text-[#2563eb] hover:underline'
            }`}
          >
            <Check className="w-3.5 h-3.5" />
            {isPracticed ? 'Practiced' : 'Mark practiced'}
          </button>

          <button
            type="button"
            onClick={() => onPracticeWord(entry.track)}
            className="text-[12.5px] font-medium text-[#111111] hover:underline cursor-pointer inline-flex items-center gap-1"
          >
            Speak in studio <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[960px] mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1.5 rounded-2xl sm:rounded-full bg-white border border-[#1111110d] max-w-full">
          <button
            type="button"
            onClick={() => setSubTab('daily')}
            className={`px-4 py-1.5 rounded-full text-[13px] font-medium cursor-pointer inline-flex items-center gap-1.5 ${
              subTab === 'daily' ? 'bg-[#111111] text-white' : 'text-[#6f6f6f] hover:text-[#111111]'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" /> Today’s 5
          </button>
          <button
            type="button"
            onClick={() => setSubTab('saved')}
            className={`px-4 py-1.5 rounded-full text-[13px] font-medium cursor-pointer ${
              subTab === 'saved' ? 'bg-[#111111] text-white' : 'text-[#6f6f6f] hover:text-[#111111]'
            }`}
          >
            Saved ({savedVocab.length})
          </button>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-pressed={slowMode}
            onClick={() => setSlowMode((s) => !s)}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold border transition-colors cursor-pointer ${
              slowMode
                ? 'bg-[#111111] text-white border-[#111111]'
                : 'bg-white text-[#111111] border-[#1111111a] hover:border-[#2563eb] hover:text-[#2563eb]'
            }`}
          >
            <Gauge className="w-3.5 h-3.5" />
            0.7× Slow Audio {slowMode ? '· On' : ''}
          </button>

          {subTab === 'daily' && (
            <span className="text-[13px] font-medium text-[#6f6f6f]">
              Today: <strong className="text-[#111111]">{practicedTodayCount} / 5</strong>
            </span>
          )}
        </div>
      </div>

      {subTab === 'daily' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <p className="text-[14px] text-[#6f6f6f]">
              Five fresh English words generated for <strong>{dateKey}</strong> — listen to pronunciation and review meanings, synonyms, antonyms & example sentences.
            </p>
            <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#2563eb]">
              <Sparkles className="w-3 h-3" />
              {dailyLoading
                ? 'Loading today’s corpus...'
                : dailySource === 'live-corpus'
                ? 'Live English corpus'
                : 'Daily edition'}
            </span>
          </div>
          {dailyLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5" aria-busy="true" aria-label="Loading today's vocabulary">
              {[0, 1, 2, 3, 4].map((idx) => (
                <div
                  key={idx}
                  className="card-taffy bg-white p-5 sm:p-6 space-y-4 animate-pulse"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-2 flex-1">
                      <div className="h-6 w-36 rounded-lg bg-[#f0f0ec]" />
                      <div className="h-3.5 w-28 rounded bg-[#f5f5f2]" />
                    </div>
                    <div className="w-8 h-8 rounded-full bg-[#f5f5f2]" />
                  </div>
                  <div className="h-7 w-24 rounded-full bg-[#f0f0ec]" />
                  <div className="space-y-1.5">
                    <div className="h-4 w-full rounded bg-[#f5f5f2]" />
                    <div className="h-4 w-4/5 rounded bg-[#f5f5f2]" />
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="h-14 rounded-xl bg-[#fafaf8]" />
                    <div className="h-14 rounded-xl bg-[#fafaf8]" />
                  </div>
                  <div className="h-4 w-3/4 rounded bg-[#f5f5f2]" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {dailyEntries.map((entry) => renderWordCard(entry))}
            </div>
          )}
        </div>
      )}

      {subTab === 'saved' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {savedVocab.length === 0 ? (
              <div className="sm:col-span-2 bg-white rounded-[26px] border border-[#1111110c] p-10 flex flex-col items-center text-center space-y-3">
                <div className="w-16 h-16 rounded-2xl bg-[#fafaf8] border border-[#11111108] flex items-center justify-center">
                  <SparkyyyMascot size={46} mood="idle" />
                </div>
                <div className="space-y-1 max-w-[340px]">
                  <h3 className="text-[16px] font-semibold text-[#111111]">
                    Your saved vault is empty
                  </h3>
                  <p className="text-[13.5px] text-[#6f6f6f] leading-relaxed">
                    Save words during practice or bookmark picks from <strong>Today’s 5</strong> to build your personal collection.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSubTab('daily')}
                  className="btn-taffy-dark !px-5 !py-2 !text-[13px]"
                >
                  Explore Today’s 5 <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              savedVocab.map((item) => (
                <div
                  key={item.id}
                  className="card-taffy bg-white p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#f5f5f3] text-[11px] font-semibold uppercase text-[#6f6f6f]">
                        {item.track}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setPlayingId(item.id);
                            speakWithWebSpeech(item.strong);
                          }}
                          aria-label={`Listen to ${item.strong}`}
                          className="p-1.5 rounded-full bg-[#f5f5f3] text-[#111111] hover:bg-[#eff6ff] cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5 text-[#2563eb]" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onSaveEntry(item)}
                          aria-label="Remove saved word"
                          className="p-1.5 rounded-full text-[#2563eb] bg-[#eff6ff] cursor-pointer"
                        >
                          <BookmarkCheck className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <p className="text-[12px] text-[#9a9a9a] line-through">{item.weak}</p>
                    <p className="text-[18px] font-semibold text-[#111111] break-words">→ {item.strong}</p>
                    {item.meaning && <p className="text-[13px] text-[#4b5563]">{item.meaning}</p>}
                    {item.synonyms?.length ? (
                      <p className="text-[12px] text-[#059669]">
                        <strong>Synonyms:</strong> {item.synonyms.join(', ')}
                      </p>
                    ) : null}
                    {item.antonyms?.length ? (
                      <p className="text-[12px] text-[#ea580c]">
                        <strong>Antonyms:</strong> {item.antonyms.join(', ')}
                      </p>
                    ) : null}
                    <p className="text-[12.5px] text-[#6f6f6f] italic">{item.example}</p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-[#11111108]">
                    <button
                      type="button"
                      onClick={() => onToggleMastered(item.id)}
                      className={`text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                        item.mastered ? 'text-[#059669]' : 'text-[#6f6f6f] hover:text-[#111111]'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      {item.mastered ? 'Mastered' : 'Mark mastered'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onPracticeWord(item.track)}
                      className="text-[12px] font-medium text-[#111111] hover:underline cursor-pointer inline-flex items-center gap-1"
                    >
                      Drill <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={handleAddCustom}
            className="lg:col-span-4 bg-white rounded-[24px] border border-[#1111110d] p-6 space-y-3.5"
          >
            <h3 className="text-[16px] font-semibold text-[#111111]">Add custom upgrade</h3>
            <input
              type="text"
              required
              maxLength={120}
              value={newWeak}
              onChange={(e) => setNewWeak(e.target.value)}
              placeholder='Weak phrase (e.g. "very important")'
              className="w-full rounded-xl bg-[#fafaf8] border border-[#11111114] px-3.5 py-2.5 text-[13.5px] focus-visible:outline-none focus-visible:border-[#2563eb] focus-visible:ring-2 focus-visible:ring-[#2563eb]/20"
            />
            <input
              type="text"
              required
              maxLength={120}
              value={newStrong}
              onChange={(e) => setNewStrong(e.target.value)}
              placeholder='Sharp word (e.g. "pivotal")'
              className="w-full rounded-xl bg-[#fafaf8] border border-[#11111114] px-3.5 py-2.5 text-[13.5px] focus-visible:outline-none focus-visible:border-[#2563eb] focus-visible:ring-2 focus-visible:ring-[#2563eb]/20"
            />
            <textarea
              rows={2}
              maxLength={280}
              value={newExample}
              onChange={(e) => setNewExample(e.target.value)}
              placeholder="Optional spoken sentence..."
              className="w-full rounded-xl bg-[#fafaf8] border border-[#11111114] px-3.5 py-2.5 text-[13.5px] focus-visible:outline-none focus-visible:border-[#2563eb] focus-visible:ring-2 focus-visible:ring-[#2563eb]/20"
            />
            <button type="submit" className="btn-taffy-dark w-full !py-2.5 !text-[13.5px]">
              <Plus className="w-4 h-4" /> Save custom phrase
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
