'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  BookText,
  Calendar,
  Film,
  Globe,
  Search,
  Sparkles,
  WifiOff,
} from 'lucide-react';
import type { InternetRecItem } from '@/app/api/recommendations/route';
import { MICRO_DRILLS } from '@/lib/sparkyyy-data';
import { PixlEmptyState } from '../ui/PixlControls';

interface RecommendationsSectionProps {
  userTracks: string[];
  userProblems: string[];
  savedRecIds: string[];
  onToggleSave: (id: string) => void;
  onPracticeTrack: (trackId: string, reviewPrompt?: string) => void;
}

type RecFilter = 'DAILY' | 'ALL' | 'MOVIE' | 'NOVEL' | 'BOOK' | '5-MIN DRILL' | 'SAVED';

const SAVED_META_STORAGE_KEY = 'sparkyyy_saved_rec_meta';

function getLocalDateKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export default function RecommendationsSection({
  userTracks,
  savedRecIds,
  onToggleSave,
  onPracticeTrack,
}: RecommendationsSectionProps) {
  const [filter, setFilter] = useState<RecFilter>('DAILY');
  const [searchInput, setSearchInput] = useState('');
  const [activeQuery, setActiveQuery] = useState('');
  const [items, setItems] = useState<InternetRecItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(false);
  const [retryTick, setRetryTick] = useState(0);
  const [failedCovers, setFailedCovers] = useState<Record<string, boolean>>({});
  const [savedMetaMap, setSavedMetaMap] = useState<Record<string, InternetRecItem>>({});

  const dateKey = useMemo(() => getLocalDateKey(), []);
  const defaultTrack = userTracks[0] || 'hr';

  const drillItems: InternetRecItem[] = useMemo(
    () =>
      MICRO_DRILLS.map((d) => ({
        id: `drill-${d.id}`,
        kind: '5-MIN DRILL',
        title: d.title,
        creator: 'sparkyyy Live Studio',
        coverUrl: '',
        takeaway: `${d.hint} Prompt: "${d.prompt}"`,
        durationOrLength: `${d.durationSeconds}s drill`,
        actionTrack: defaultTrack,
      })),
    [defaultTrack]
  );

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SAVED_META_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          queueMicrotask(() => setSavedMetaMap(parsed));
        }
      }
    } catch {
      // ignore storage read errors
    }
  }, []);

  useEffect(() => {
    if (filter === '5-MIN DRILL') {
      queueMicrotask(() => {
        setItems(drillItems);
        setFetchError(false);
        setLoading(false);
      });
      return;
    }

    if (filter === 'SAVED') {
      const savedItems = savedRecIds
        .map((id) => savedMetaMap[id] || drillItems.find((d) => d.id === id))
        .filter((x): x is InternetRecItem => Boolean(x));
      queueMicrotask(() => {
        setItems(savedItems);
        setFetchError(false);
        setLoading(false);
      });
      return;
    }

    let active = true;
    const controller = new AbortController();
    queueMicrotask(() => {
      setLoading(true);
      setFetchError(false);
    });

    const url =
      filter === 'DAILY' && !activeQuery
        ? `/api/recommendations?daily=${encodeURIComponent(dateKey)}&v=2`
        : `/api/recommendations?kind=${encodeURIComponent(
            filter === 'DAILY' ? 'ALL' : filter
          )}&q=${encodeURIComponent(activeQuery)}`;

    fetch(url, { signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw new Error('Recommendations unavailable');
        return r.json();
      })
      .then((data) => {
        if (!active) return;
        if (Array.isArray(data?.items)) {
          setItems(data.items);
        } else {
          setItems([]);
        }
      })
      .catch((err) => {
        if (active && err?.name !== 'AbortError') {
          setItems([]);
          setFetchError(true);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [filter, activeQuery, dateKey, drillItems, savedRecIds, savedMetaMap, retryTick]);

  const handleClearSearch = useCallback(() => {
    setSearchInput('');
    setActiveQuery('');
  }, []);

  function handleBookmark(rec: InternetRecItem) {
    const nextMap = { ...savedMetaMap, [rec.id]: rec };
    setSavedMetaMap(nextMap);
    try {
      localStorage.setItem(SAVED_META_STORAGE_KEY, JSON.stringify(nextMap));
    } catch {
      // ignore quota errors
    }
    onToggleSave(rec.id);
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = searchInput.trim();
    if (cleaned && filter === 'DAILY') {
      setFilter('ALL');
    }
    setActiveQuery(cleaned);
  }

  const filterOptions: { key: RecFilter; label: string }[] = [
    { key: 'DAILY', label: "Today's Picks" },
    { key: 'ALL', label: 'Explore Web' },
    { key: 'MOVIE', label: 'Movies' },
    { key: 'NOVEL', label: 'Novels' },
    { key: 'BOOK', label: 'Books' },
    { key: '5-MIN DRILL', label: 'Drills' },
    { key: 'SAVED', label: `Saved (${savedRecIds.length})` },
  ];

  const kindBadgeStyle: Record<string, string> = {
    MOVIE: 'bg-[#eff6ff] text-[#1082fe]',
    NOVEL: 'bg-[#f4f2fc] text-[#6d28d9]',
    BOOK: 'bg-[#edf7f1] text-[#047857]',
    '5-MIN DRILL': 'bg-[#fdf4eb] text-[#c2410c]',
  };

  const fallbackCoverGradient: Record<string, string> = {
    MOVIE: 'from-[#18181b] to-[#0a0a0c] text-white',
    NOVEL: 'from-[#3b0764] to-[#1e1b4b] text-white',
    BOOK: 'from-[#065f46] to-[#064e3b] text-white',
    '5-MIN DRILL': 'from-[#fdf4eb] to-[#fde6d2] text-[#9a3412]',
  };

  return (
    <div className="max-w-[1060px] mx-auto space-y-6">
      {/* Top Filter & Internet Search Bar */}
      <div className="surface-dualite p-3.5 sm:p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {filterOptions.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => {
                setFilter(opt.key);
                if (opt.key === 'DAILY') {
                  setSearchInput('');
                  setActiveQuery('');
                }
              }}
              className={`px-2.5 sm:px-3 py-1.5 rounded-full text-[12px] sm:text-[12.5px] font-medium cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                filter === opt.key
                  ? 'bg-[#0a0a0c] text-white'
                  : 'bg-[#fcfcfb] border border-[#e6e4df] text-[#4d5763] hover:text-[#000000] hover:border-[#d2cec5]'
              }`}
            >
              {opt.key === 'DAILY' && <Calendar className="w-3.5 h-3.5 shrink-0" />}
              {opt.key === 'ALL' && <Globe className="w-3.5 h-3.5 shrink-0" />}
              <span>{opt.label}</span>
            </button>
          ))}
        </div>

        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full xl:w-auto">
          <div className="relative flex-1 xl:w-[235px]">
            <Search className="w-4 h-4 text-[#7c8490] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              aria-label="Search recommendations"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search any movie, novel, or book..."
              className="w-full rounded-full bg-[#fcfcfb] border border-[#e8e6e1] pl-10 pr-4 py-2 text-[13px] text-[#000000] placeholder:text-[#7c8490] focus-visible:outline-none focus-visible:bg-white focus-visible:border-[#1082fe] focus-visible:ring-2 focus-visible:ring-[#1082fe]/20 transition-all"
            />
          </div>
          <button
            type="submit"
            className="pill-taffy px-4 py-2 text-[12.5px] font-semibold text-[#1082fe] hover:border-[#1082fe]/50 cursor-pointer shrink-0 justify-center"
          >
            Search web
          </button>
        </form>
      </div>

      {filter === 'DAILY' && !activeQuery && (
        <p className="text-[14px] text-[#4d5763] px-1">
          Daily internet picks for <strong className="text-[#000000]">{dateKey}</strong> — real movies, novels, books &amp; covers fetched fresh for today. Or switch to <strong className="text-[#000000]">Explore Web</strong> to search across titles.
        </p>
      )}

      {activeQuery && (
        <div className="flex items-center justify-between px-1 text-[13.5px] text-[#4d5763]">
          <span>
            Live results across the web for <strong className="text-[#000000]">“{activeQuery}”</strong>
          </span>
          <button
            type="button"
            onClick={handleClearSearch}
            className="text-[12.5px] font-medium text-[#1082fe] hover:underline cursor-pointer"
          >
            Clear search
          </button>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5" aria-busy="true">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="surface-dualite p-5 flex gap-4 animate-pulse"
            >
              <div className="w-[100px] sm:w-[112px] aspect-[2/3] rounded-[14px] bg-[#eceae4] shrink-0" />
              <div className="flex-1 space-y-3 py-1">
                <div className="h-4 w-24 rounded-full bg-[#eceae4]" />
                <div className="h-5 w-3/4 rounded-lg bg-[#eceae4]" />
                <div className="h-3.5 w-1/2 rounded-lg bg-[#f5f4f0]" />
                <div className="h-12 w-full rounded-lg bg-[#f5f4f0]" />
              </div>
            </div>
          ))}
        </div>
      ) : fetchError ? (
        <PixlEmptyState
          icon={<WifiOff className="w-5 h-5" />}
          title="Could not load picks right now"
          description="The recommendation catalog is temporarily unreachable. Try retrying in a moment."
          actionLabel="Retry request"
          onAction={() => setRetryTick((t) => t + 1)}
          actionVariant="cobalt"
        />
      ) : items.length === 0 ? (
        filter === 'SAVED' ? (
          <PixlEmptyState
            icon={<Bookmark className="w-5 h-5" />}
            title="No saved recommendations yet"
            description="Bookmark any movie, book, or drill pick to keep it ready for review sessions."
            actionLabel="Browse Today's Picks"
            onAction={() => setFilter('DAILY')}
            actionVariant="pill"
          />
        ) : (
          <PixlEmptyState
            icon={<Search className="w-5 h-5" />}
            title="No matches found"
            description="Try searching another title, author, genre, or clear your filter."
            actionLabel={activeQuery ? 'Clear search' : 'Reset filters'}
            onAction={() => {
              handleClearSearch();
              setFilter('DAILY');
            }}
            actionVariant="pill"
          />
        )
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {items.map((rec) => {
            const saved = savedRecIds.includes(rec.id);
            const showImage = Boolean(rec.coverUrl) && !failedCovers[rec.id];

            return (
              <div
                key={rec.id}
                className="surface-dualite card-interactive p-5 flex flex-col justify-between gap-4"
              >
                <div className="flex items-start gap-4">
                  {/* Real Movie Poster / Book Cover Artwork */}
                  <div className="relative w-[82px] sm:w-[112px] aspect-[2/3] rounded-[14px] overflow-hidden shrink-0 border border-[#e8e6e1] bg-[#fcfcfb] shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
                    {showImage ? (
                      <Image
                        src={rec.coverUrl}
                        alt={`${rec.title} cover`}
                        fill
                        unoptimized
                        sizes="120px"
                        className="object-cover"
                        onError={() =>
                          setFailedCovers((prev) => ({ ...prev, [rec.id]: true }))
                        }
                      />
                    ) : (
                      <div
                        className={`w-full h-full bg-gradient-to-br p-3 flex flex-col justify-between ${
                          fallbackCoverGradient[rec.kind] || fallbackCoverGradient.BOOK
                        }`}
                      >
                        <span className="text-[10px] font-bold uppercase tracking-wider opacity-75">
                          {rec.kind}
                        </span>
                        <p className="text-[12px] font-semibold leading-tight line-clamp-4">
                          {rec.title}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Metadata & Summary */}
                  <div className="min-w-0 flex-1 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                          kindBadgeStyle[rec.kind] || 'bg-[#eff6ff] text-[#1082fe]'
                        }`}
                      >
                        {rec.kind === 'MOVIE' ? (
                          <Film className="w-3 h-3" />
                        ) : rec.kind === 'NOVEL' ? (
                          <BookText className="w-3 h-3" />
                        ) : rec.kind === 'BOOK' ? (
                          <BookOpen className="w-3 h-3" />
                        ) : (
                          <Sparkles className="w-3 h-3" />
                        )}
                        {rec.kind}
                      </span>
                      <span className="text-[11.5px] text-[#7c8490] truncate tabular-nums">
                        {rec.durationOrLength}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-[16px] sm:text-[17.5px] font-semibold tracking-[-0.02em] text-[#000000] leading-snug break-words line-clamp-2">
                        {rec.title}
                      </h3>
                      <p className="text-[12.5px] text-[#4d5763] mt-0.5 line-clamp-1">
                        {rec.creator}
                      </p>
                    </div>

                    <p className="text-[13px] text-[#4d5763] leading-[1.55] line-clamp-3">
                      {rec.takeaway}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#eceae4]">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleBookmark(rec)}
                      className={`text-[12.5px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                        saved ? 'text-[#1082fe]' : 'text-[#4d5763] hover:text-[#000000]'
                      }`}
                    >
                      {saved ? (
                        <BookmarkCheck className="w-4 h-4" />
                      ) : (
                        <Bookmark className="w-4 h-4" />
                      )}
                      {saved ? 'Saved' : 'Save'}
                    </button>

                    {rec.externalUrl && (
                      <a
                        href={rec.externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[12px] font-medium text-[#4d5763] hover:text-[#000000] transition-colors inline-flex items-center gap-0.5"
                      >
                        Details <ArrowUpRight className="w-3 h-3" />
                      </a>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (rec.kind === 'MOVIE' || rec.kind === 'NOVEL' || rec.kind === 'BOOK') {
                        const medium = rec.kind === 'MOVIE' ? 'movie' : rec.kind === 'NOVEL' ? 'novel' : 'book';
                        const byLine = rec.creator ? ` (${rec.creator})` : '';
                        onPracticeTrack(
                          'reviews',
                          `Share your honest review of the ${medium} "${rec.title}"${byLine} — what stood out, one thing you'd critique, and who you'd recommend it to.`
                        );
                      } else {
                        onPracticeTrack(rec.actionTrack || defaultTrack);
                      }
                    }}
                    className="pill-taffy px-3.5 py-1.5 text-[12px] font-medium text-[#000000] cursor-pointer gap-1"
                  >
                    {rec.kind === '5-MIN DRILL' ? 'Practice' : 'Review & Speak'} <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
