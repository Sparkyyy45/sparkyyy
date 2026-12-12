'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Calendar,
  Plus,
  Sparkles,
  Volume2,
} from 'lucide-react';
import SparkyyyMascot from '../SparkyyyMascot';
import { getDailyFiveWords, type DictionaryEntry } from '@/lib/dictionary-data';
import type { VocabItem } from '@/lib/appwrite/server';
import { PixlCheckbox, PixlSwitch } from '../ui/PixlControls';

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

  // Pronunciation playback & form confirmation state
  const [slowMode, setSlowMode] = useState(false);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [audioNotice, setAudioNotice] = useState('');
  const [customNotice, setCustomNotice] = useState('');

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
    setAudioNotice('');
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'en-US';
      utter.rate = slowMode ? 0.68 : 0.92;
      utter.onend = () => setPlayingId(null);
      utter.onerror = () => {
        setPlayingId(null);
        setAudioNotice('Pronunciation playback interrupted on this device.');
      };
      window.speechSynthesis.speak(utter);
    } else {
      setPlayingId(null);
      setAudioNotice('Speech synthesis is unavailable in this browser.');
    }
  }

  function handleAddCustom(e: React.FormEvent) {
    e.preventDefault();
    if (!newWeak.trim() || !newStrong.trim()) return;
    const phrase = newStrong.trim();
    onSaveEntry({
      id: createTimestampId('custom'),
      weak: newWeak.trim(),
      strong: phrase,
      track: activeTrackId,
      example: newExample.trim() || `Use "${phrase}" cleanly in your next rep.`,
      mastered: false,
      custom: true,
    });
    setNewWeak('');
    setNewStrong('');
    setNewExample('');
    setCustomNotice(`Saved “${phrase}” to your bank.`);
    setTimeout(() => setCustomNotice(''), 3000);
  }

  function renderWordCard(entry: DictionaryEntry) {
    const saved = savedById.get(entry.id);
    const isPracticed = Boolean(saved?.practicedDate === dateKey || saved?.mastered);
    const isPlaying = playingId === entry.id;

    return (
      <div
        key={entry.id}
        className="surface-dualite card-interactive p-5 sm:p-6 flex flex-col justify-between gap-4"
      >
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-serif-display text-[24px] leading-none text-[#000000] break-words">
                  {entry.word}
                </h3>
                {entry.phonetic && (
                  <span className="text-[12.5px] font-mono text-[#4d5763]">{entry.phonetic}</span>
                )}
                <span className="px-2 py-0.5 rounded-full bg-[#fcfcfb] border border-[#e6e4df] text-[11px] font-medium text-[#4d5763]">
                  {entry.partOfSpeech}
                </span>
              </div>
              <p className="text-[12px] text-[#7c8490] mt-1">
                Replaces: <span className="line-through">{entry.replaces}</span>
              </p>
            </div>

            <button
              type="button"
              onClick={() => onSaveEntry(toVocabItem(entry))}
              aria-label={saved ? 'Remove from saved' : 'Save word'}
              className={`p-2 rounded-full border transition-colors cursor-pointer shrink-0 ${
                saved
                  ? 'bg-[#eff6ff] border-[#bfdbfe] text-[#1082fe]'
                  : 'bg-[#fcfcfb] border-[#e6e4df] text-[#4d5763] hover:text-[#000000] hover:border-[#d2cec5]'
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
                isPlaying ? '!border-[#1082fe] text-[#1082fe] !bg-[#eff6ff]' : 'text-[#000000]'
              }`}
            >
              <Volume2 className="w-3.5 h-3.5 text-[#1082fe]" />
              {isPlaying ? 'Playing...' : slowMode ? 'Listen slow' : 'Listen'}
            </button>
          </div>

          <p className="text-[14px] text-[#000000] leading-relaxed">{entry.meaning}</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <div className="rounded-[12px] bg-[#fcfcfb] px-3 py-2.5 border border-[#eceae4]">
              <p className="text-[11px] font-semibold text-[#059669] mb-1">
                Synonyms
              </p>
              <p className="text-[12.5px] text-[#4d5763]">
                {entry.synonyms.length ? entry.synonyms.join(' · ') : '—'}
              </p>
            </div>
            <div className="rounded-[12px] bg-[#fcfcfb] px-3 py-2.5 border border-[#eceae4]">
              <p className="text-[11px] font-semibold text-[#d97706] mb-1">
                Antonyms
              </p>
              <p className="text-[12.5px] text-[#4d5763]">
                {entry.antonyms.length ? entry.antonyms.join(' · ') : '—'}
              </p>
            </div>
          </div>

          <p className="text-[13px] text-[#4d5763] italic leading-relaxed">“{entry.example}”</p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#eceae4]">
          <button
            type="button"
            onClick={() => handleMarkPracticed(entry)}
            aria-pressed={isPracticed}
            className={`group text-[12.5px] font-medium inline-flex items-center gap-2 cursor-pointer transition-colors ${
              isPracticed ? 'text-[#059669]' : 'text-[#4d5763] hover:text-[#000000]'
            }`}
          >
            <PixlCheckbox checked={isPracticed} decorative size="sm" accent="emerald" />
            <span>{isPracticed ? 'Practiced' : 'Mark practiced'}</span>
          </button>

          <button
            type="button"
            onClick={() => onPracticeWord(entry.track)}
            className="text-[12.5px] font-medium text-[#1082fe] hover:underline cursor-pointer inline-flex items-center gap-1"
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
        <div
          role="tablist"
          aria-label="Vocabulary view"
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-full bg-white border border-[#e8e6e1] shadow-[0_1px_2px_rgba(0,0,0,0.02)] max-w-full"
        >
          <button
            role="tab"
            aria-selected={subTab === 'daily'}
            type="button"
            onClick={() => setSubTab('daily')}
            className={`px-4 py-1.5 rounded-full text-[13px] font-medium cursor-pointer inline-flex items-center gap-1.5 transition-all ${
              subTab === 'daily'
                ? 'bg-[#0a0a0c] text-white'
                : 'text-[#4d5763] hover:text-[#000000]'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" /> Today’s 5
          </button>
          <button
            role="tab"
            aria-selected={subTab === 'saved'}
            type="button"
            onClick={() => setSubTab('saved')}
            className={`px-4 py-1.5 rounded-full text-[13px] font-medium cursor-pointer transition-all tabular-nums ${
              subTab === 'saved'
                ? 'bg-[#0a0a0c] text-white'
                : 'text-[#4d5763] hover:text-[#000000]'
            }`}
          >
            Saved ({savedVocab.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-full bg-white border border-[#e8e6e1] px-2.5 py-0.5 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
            <PixlSwitch
              checked={slowMode}
              onChange={setSlowMode}
              label="0.7× Slow Audio"
              size="sm"
            />
          </div>

          {subTab === 'daily' && (
            <span className="text-[13px] font-medium text-[#4d5763] tabular-nums">
              Today: <strong className="text-[#000000]">{practicedTodayCount} / 5</strong>
            </span>
          )}
        </div>
      </div>

      {audioNotice && (
        <div className="rounded-[12px] bg-[#fffbeb] border border-[#fde68a] px-4 py-2.5 text-[12.5px] text-[#92400e]">
          {audioNotice}
        </div>
      )}

      {subTab === 'daily' && (
        <div key="tab-daily" className="pixl-fade-slide space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <p className="text-[14px] text-[#4d5763]">
              Five fresh English words generated for <strong className="text-[#000000]">{dateKey}</strong> — listen to pronunciation and review meanings, synonyms, antonyms &amp; example sentences.
            </p>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-[#e6e4df] text-[11.5px] font-medium text-[#1082fe]">
              <Sparkles className="w-3 h-3" />
              {dailyLoading
                ? 'Loading today’s corpus...'
                : dailySource === 'live-corpus'
                ? 'Live English corpus'
                : 'Offline daily edition'}
            </span>
          </div>
          {dailyLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5" aria-busy="true" aria-label="Loading today's vocabulary">
              {[0, 1, 2, 3, 4].map((idx) => (
                <div
                  key={idx}
                  className="surface-dualite p-5 sm:p-6 space-y-4 animate-pulse"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-2 flex-1">
                      <div className="h-6 w-36 rounded-lg bg-[#eceae4]" />
                      <div className="h-3.5 w-28 rounded bg-[#f5f4f0]" />
                    </div>
                    <div className="w-8 h-8 rounded-full bg-[#f5f4f0]" />
                  </div>
                  <div className="h-7 w-24 rounded-full bg-[#eceae4]" />
                  <div className="space-y-1.5">
                    <div className="h-4 w-full rounded bg-[#f5f4f0]" />
                    <div className="h-4 w-4/5 rounded bg-[#f5f4f0]" />
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="h-14 rounded-xl bg-[#fcfcfb]" />
                    <div className="h-14 rounded-xl bg-[#fcfcfb]" />
                  </div>
                  <div className="h-4 w-3/4 rounded bg-[#f5f4f0]" />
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
        <div key="tab-saved" className="pixl-fade-slide grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {savedVocab.length === 0 ? (
              <div className="sm:col-span-2 surface-dualite p-10 flex flex-col items-center text-center space-y-3.5">
                <div className="w-16 h-16 rounded-[18px] bg-[#fcfcfb] border border-[#e8e6e1] flex items-center justify-center">
                  <SparkyyyMascot size={46} mood="idle" />
                </div>
                <div className="space-y-1 max-w-[340px]">
                  <h3 className="text-[16px] font-semibold text-[#000000]">
                    Your saved vault is empty
                  </h3>
                  <p className="text-[13.5px] text-[#4d5763] leading-relaxed">
                    Save words during practice or bookmark picks from <strong className="text-[#000000]">Today’s 5</strong> to build your personal collection.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSubTab('daily')}
                  className="btn-brilliant-primary !px-5 !py-2.5 !text-[13px] gap-1.5"
                >
                  <span>Explore Today’s 5</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              savedVocab.map((item) => (
                <div
                  key={item.id}
                  className="surface-dualite card-interactive p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#fcfcfb] border border-[#e6e4df] text-[11px] font-medium text-[#4d5763]">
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
                          className="p-1.5 rounded-full bg-[#fcfcfb] border border-[#e6e4df] text-[#000000] hover:border-[#1082fe] transition-colors cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5 text-[#1082fe]" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onSaveEntry(item)}
                          aria-label="Remove saved word"
                          className="p-1.5 rounded-full text-[#1082fe] bg-[#eff6ff] border border-[#bfdbfe] transition-colors cursor-pointer"
                        >
                          <BookmarkCheck className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <p className="text-[12px] text-[#7c8490] line-through">{item.weak}</p>
                    <p className="font-serif-display text-[22px] leading-tight text-[#000000] break-words">→ {item.strong}</p>
                    {item.meaning && <p className="text-[13px] text-[#4d5763]">{item.meaning}</p>}
                    {item.synonyms?.length ? (
                      <p className="text-[12px] text-[#059669]">
                        <strong>Synonyms:</strong> {item.synonyms.join(', ')}
                      </p>
                    ) : null}
                    {item.antonyms?.length ? (
                      <p className="text-[12px] text-[#d97706]">
                        <strong>Antonyms:</strong> {item.antonyms.join(', ')}
                      </p>
                    ) : null}
                    <p className="text-[12.5px] text-[#4d5763] italic">{item.example}</p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[#eceae4]">
                    <button
                      type="button"
                      onClick={() => onToggleMastered(item.id)}
                      aria-pressed={Boolean(item.mastered)}
                      className={`group text-[12px] font-medium inline-flex items-center gap-2 cursor-pointer transition-colors ${
                        item.mastered ? 'text-[#059669]' : 'text-[#4d5763] hover:text-[#000000]'
                      }`}
                    >
                      <PixlCheckbox checked={Boolean(item.mastered)} decorative size="sm" accent="emerald" />
                      <span>{item.mastered ? 'Mastered' : 'Mark mastered'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onPracticeWord(item.track)}
                      className="text-[12px] font-medium text-[#1082fe] hover:underline cursor-pointer inline-flex items-center gap-1"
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
            className="lg:col-span-4 lg:sticky lg:top-24 surface-dualite p-6 space-y-3.5"
          >
            <h3 className="text-[16px] font-semibold text-[#000000]">Add custom upgrade</h3>
            <div>
              <label htmlFor="vocab-weak" className="block text-[11.5px] font-medium text-[#4d5763] mb-1">
                Weak phrase
              </label>
              <input
                id="vocab-weak"
                type="text"
                required
                maxLength={120}
                value={newWeak}
                onChange={(e) => setNewWeak(e.target.value)}
                placeholder='Weak phrase (e.g. "very important")'
                className="w-full rounded-[12px] bg-[#fcfcfb] border border-[#e8e6e1] px-3.5 py-2.5 text-[13.5px] text-[#000000] placeholder:text-[#7c8490] focus-visible:outline-none focus-visible:bg-white focus-visible:border-[#1082fe] focus-visible:ring-2 focus-visible:ring-[#1082fe]/20 transition-all"
              />
            </div>
            <div>
              <label htmlFor="vocab-strong" className="block text-[11.5px] font-medium text-[#4d5763] mb-1">
                Sharp upgrade
              </label>
              <input
                id="vocab-strong"
                type="text"
                required
                maxLength={120}
                value={newStrong}
                onChange={(e) => setNewStrong(e.target.value)}
                placeholder='Sharp word (e.g. "pivotal")'
                className="w-full rounded-[12px] bg-[#fcfcfb] border border-[#e8e6e1] px-3.5 py-2.5 text-[13.5px] text-[#000000] placeholder:text-[#7c8490] focus-visible:outline-none focus-visible:bg-white focus-visible:border-[#1082fe] focus-visible:ring-2 focus-visible:ring-[#1082fe]/20 transition-all"
              />
            </div>
            <div>
              <label htmlFor="vocab-example" className="block text-[11.5px] font-medium text-[#4d5763] mb-1">
                Spoken example (optional)
              </label>
              <textarea
                id="vocab-example"
                rows={2}
                maxLength={280}
                value={newExample}
                onChange={(e) => setNewExample(e.target.value)}
                placeholder="Optional spoken sentence..."
                className="w-full rounded-[12px] bg-[#fcfcfb] border border-[#e8e6e1] px-3.5 py-2.5 text-[13.5px] text-[#000000] placeholder:text-[#7c8490] focus-visible:outline-none focus-visible:bg-white focus-visible:border-[#1082fe] focus-visible:ring-2 focus-visible:ring-[#1082fe]/20 transition-all"
              />
            </div>
            {customNotice && (
              <p className="pixl-fade-slide text-[12px] font-medium text-[#059669]">
                {customNotice}
              </p>
            )}
            <button type="submit" className="btn-taffy-dark w-full !py-2.5 !text-[13.5px]">
              <Plus className="w-4 h-4" /> Save custom phrase
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
