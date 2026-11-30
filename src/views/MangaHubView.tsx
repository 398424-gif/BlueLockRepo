import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Player, MangaProgress } from '../types.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { CharacterPanel } from '../components/CharacterPanel.tsx';
import { api } from '../services/api.ts';
import {
  ALL_MANGA_CHAPTERS,
  MANGA_ARCS,
  LATEST_MANGA_CHAPTER,
  MangaChapterEntry,
  MangaArcId,
  getChapterReaderUrls,
} from '../data/mangaChapters.ts';
import {
  BookOpen,
  ExternalLink,
  Search,
  CheckCircle2,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Flame,
  ArrowLeft,
  Layers,
  ScrollText,
  Columns2,
  Zap,
  Check,
} from 'lucide-react';

interface MangaHubViewProps {
  players: Player[];
  initialChapter?: number;
  onSelectPlayer: (player: Player) => void;
}

export const MangaHubView: React.FC<MangaHubViewProps> = ({
  players,
  initialChapter,
  onSelectPlayer,
}) => {
  const { user } = useAuth();
  const userId = user?.id || 'guest';

  // Read instant cached progress so returning users resume immediately without flash
  const cachedInitial = useMemo(() => api.getCachedMangaProgress(userId), [userId]);

  const initialChapterValid =
    initialChapter && initialChapter >= 1 && initialChapter <= LATEST_MANGA_CHAPTER
      ? initialChapter
      : null;

  const shouldAutoResumeCached =
    initialChapterValid === null &&
    Boolean(cachedInitial?.has_saved_session) &&
    typeof cachedInitial?.last_read_chapter === 'number';

  // Progress state
  const [progress, setProgress] = useState<MangaProgress>(() =>
    cachedInitial || {
      user_id: userId,
      read_chapters: [],
      bookmarked_chapters: [LATEST_MANGA_CHAPTER],
      last_read_chapter: LATEST_MANGA_CHAPTER,
      last_read_page: 0,
      reader_mode: 'page',
      has_saved_session: false,
      updated_at: new Date().toISOString(),
    }
  );
  const progressRef = React.useRef<MangaProgress>(progress);
  progressRef.current = progress;

  // Track if user intentionally clicked "All Chapters" to browse the catalog in this session
  const userExitedToCatalogRef = React.useRef<boolean>(false);

  // Active reader state
  const [activeChapterNum, setActiveChapterNum] = useState<number | null>(() =>
    initialChapterValid ?? (shouldAutoResumeCached ? cachedInitial!.last_read_chapter : null)
  );
  const [readerViewMode, setReaderViewMode] = useState<'page' | 'scroll'>(
    () => cachedInitial?.reader_mode || 'page'
  );
  const [currentPageIdx, setCurrentPageIdx] = useState<number>(() =>
    shouldAutoResumeCached ? Math.max(0, cachedInitial?.last_read_page || 0) : 0
  );
  const [resumedNotice, setResumedNotice] = useState<string | null>(() =>
    shouldAutoResumeCached
      ? `Resumed Ch. ${cachedInitial!.last_read_chapter} • Panel ${(cachedInitial?.last_read_page || 0) + 1}`
      : null
  );

  // Catalog filter state
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedArc, setSelectedArc] = useState<'all' | MangaArcId>('all');
  const [quickFilter, setQuickFilter] = useState<'all' | 'milestones' | 'bookmarked' | 'unread'>('all');
  const [jumpInput, setJumpInput] = useState<string>('');
  const [currentCatalogPage, setCurrentCatalogPage] = useState<number>(1);
  const itemsPerPage = 18;

  const persistProgress = useCallback(
    async (
      updater:
        | Omit<MangaProgress, 'updated_at'>
        | ((prev: MangaProgress) => Omit<MangaProgress, 'updated_at'>)
    ) => {
      const prev = progressRef.current;
      const nextBase = typeof updater === 'function' ? updater(prev) : updater;
      const nextFull: MangaProgress = {
        ...nextBase,
        has_saved_session: nextBase.has_saved_session ?? true,
        updated_at: new Date().toISOString(),
      };
      progressRef.current = nextFull;
      setProgress(nextFull);
      try {
        await api.saveMangaProgress(nextBase);
      } catch {
        // local state & localStorage cache preserved
      }
    },
    []
  );

  // Handle explicit chapter deep link (?view=manga&ch=...)
  useEffect(() => {
    if (initialChapter && initialChapter >= 1 && initialChapter <= LATEST_MANGA_CHAPTER) {
      userExitedToCatalogRef.current = false;
      const isSameAsSaved = progressRef.current.last_read_chapter === initialChapter;
      const startPage = isSameAsSaved ? Math.max(0, progressRef.current.last_read_page || 0) : 0;
      setActiveChapterNum(initialChapter);
      setCurrentPageIdx(startPage);
      setResumedNotice(
        isSameAsSaved && startPage > 0
          ? `Resumed Ch. ${initialChapter} • Panel ${startPage + 1}`
          : null
      );
      persistProgress((prev) => ({
        user_id: userId,
        read_chapters: prev.read_chapters,
        bookmarked_chapters: prev.bookmarked_chapters,
        last_read_chapter: initialChapter,
        last_read_page: startPage,
        reader_mode: prev.reader_mode || 'page',
        has_saved_session: true,
      }));
    }
  }, [initialChapter, userId, persistProgress]);

  // Load persisted manga reading progress from server and auto-resume where the user left off
  useEffect(() => {
    let mounted = true;
    api.getMangaProgress(userId).then((data) => {
      if (!mounted || !data) return;
      progressRef.current = data;
      setProgress(data);

      if (
        !initialChapter &&
        !userExitedToCatalogRef.current &&
        data.has_saved_session &&
        data.last_read_chapter >= 1 &&
        data.last_read_chapter <= LATEST_MANGA_CHAPTER
      ) {
        const chapterEntry = ALL_MANGA_CHAPTERS.find((c) => c.number === data.last_read_chapter);
        const maxPage = chapterEntry ? Math.max(0, chapterEntry.pages.length - 1) : 0;
        const restoredPage = Math.max(0, Math.min(maxPage, data.last_read_page || 0));
        setActiveChapterNum(data.last_read_chapter);
        setCurrentPageIdx(restoredPage);
        if (data.reader_mode) {
          setReaderViewMode(data.reader_mode);
        }
        setResumedNotice(`Resumed Ch. ${data.last_read_chapter} • Panel ${restoredPage + 1}`);
      }
    });
    return () => {
      mounted = false;
    };
  }, [userId, initialChapter]);

  const activeChapter: MangaChapterEntry | null = useMemo(() => {
    if (!activeChapterNum) return null;
    return ALL_MANGA_CHAPTERS.find((c) => c.number === activeChapterNum) || null;
  }, [activeChapterNum]);

  const readSet = useMemo(() => new Set(progress.read_chapters), [progress.read_chapters]);
  const bookmarkSet = useMemo(() => new Set(progress.bookmarked_chapters), [progress.bookmarked_chapters]);

  const openChapter = useCallback(
    (num: number, startPage: number = 0) => {
      userExitedToCatalogRef.current = false;
      const chapterEntry = ALL_MANGA_CHAPTERS.find((c) => c.number === num);
      const maxPage = chapterEntry ? Math.max(0, chapterEntry.pages.length - 1) : 0;
      const safePage = Math.max(0, Math.min(maxPage, startPage));

      setActiveChapterNum(num);
      setCurrentPageIdx(safePage);
      setResumedNotice(safePage > 0 ? `Resumed Ch. ${num} • Panel ${safePage + 1}` : null);
      persistProgress((prev) => ({
        user_id: userId,
        read_chapters: prev.read_chapters,
        bookmarked_chapters: prev.bookmarked_chapters,
        last_read_chapter: num,
        last_read_page: safePage,
        reader_mode: prev.reader_mode || readerViewMode,
        has_saved_session: true,
      }));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [userId, readerViewMode, persistProgress]
  );

  const goToPage = useCallback(
    (pageIdx: number) => {
      if (!activeChapter) return;
      const safeIdx = Math.max(0, Math.min(activeChapter.pages.length - 1, pageIdx));
      setCurrentPageIdx(safeIdx);
      setResumedNotice(null);
      persistProgress((prev) => ({
        user_id: userId,
        read_chapters: prev.read_chapters,
        bookmarked_chapters: prev.bookmarked_chapters,
        last_read_chapter: activeChapter.number,
        last_read_page: safeIdx,
        reader_mode: prev.reader_mode || readerViewMode,
        has_saved_session: true,
      }));
    },
    [activeChapter, userId, readerViewMode, persistProgress]
  );

  const changeReaderMode = useCallback(
    (mode: 'page' | 'scroll') => {
      setReaderViewMode(mode);
      if (!activeChapter) return;
      persistProgress((prev) => ({
        user_id: userId,
        read_chapters: prev.read_chapters,
        bookmarked_chapters: prev.bookmarked_chapters,
        last_read_chapter: activeChapter.number,
        last_read_page: currentPageIdx,
        reader_mode: mode,
        has_saved_session: true,
      }));
    },
    [activeChapter, currentPageIdx, userId, persistProgress]
  );

  const exitToCatalog = useCallback(() => {
    userExitedToCatalogRef.current = true;
    setActiveChapterNum(null);
    setResumedNotice(null);
  }, []);

  const toggleRead = useCallback(
    (num: number) => {
      persistProgress((prev) => {
        const exists = prev.read_chapters.includes(num);
        const nextRead = exists
          ? prev.read_chapters.filter((n) => n !== num)
          : [...prev.read_chapters, num];
        return {
          user_id: userId,
          read_chapters: nextRead,
          bookmarked_chapters: prev.bookmarked_chapters,
          last_read_chapter: num,
          last_read_page: prev.last_read_chapter === num ? prev.last_read_page ?? 0 : 0,
          reader_mode: prev.reader_mode || readerViewMode,
          has_saved_session: true,
        };
      });
    },
    [userId, readerViewMode, persistProgress]
  );

  const toggleBookmark = useCallback(
    (num: number) => {
      persistProgress((prev) => {
        const exists = prev.bookmarked_chapters.includes(num);
        const nextBookmarks = exists
          ? prev.bookmarked_chapters.filter((n) => n !== num)
          : [...prev.bookmarked_chapters, num];
        return {
          user_id: userId,
          read_chapters: prev.read_chapters,
          bookmarked_chapters: nextBookmarks,
          last_read_chapter: prev.last_read_chapter,
          last_read_page: prev.last_read_page ?? 0,
          reader_mode: prev.reader_mode || readerViewMode,
          has_saved_session: prev.has_saved_session,
        };
      });
    },
    [userId, readerViewMode, persistProgress]
  );

  const markAllCaughtUp = () => {
    const allNums = Array.from({ length: LATEST_MANGA_CHAPTER }, (_, i) => i + 1);
    persistProgress((prev) => ({
      user_id: userId,
      read_chapters: allNums,
      bookmarked_chapters: prev.bookmarked_chapters,
      last_read_chapter: LATEST_MANGA_CHAPTER,
      last_read_page: 0,
      reader_mode: prev.reader_mode || readerViewMode,
      has_saved_session: true,
    }));
  };

  // Keyboard navigation inside Storyboard Reader
  useEffect(() => {
    if (!activeChapter || readerViewMode !== 'page') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        if (currentPageIdx < activeChapter.pages.length - 1) {
          goToPage(currentPageIdx + 1);
        } else if (activeChapter.number < LATEST_MANGA_CHAPTER) {
          openChapter(activeChapter.number + 1, 0);
        }
      } else if (e.key === 'ArrowLeft') {
        if (currentPageIdx > 0) {
          goToPage(currentPageIdx - 1);
        } else if (activeChapter.number > 1) {
          openChapter(activeChapter.number - 1, 0);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeChapter, readerViewMode, currentPageIdx, goToPage, openChapter]);

  // Reset pagination when filters change
  useEffect(() => {
    setCurrentCatalogPage(1);
  }, [searchTerm, selectedArc, quickFilter]);

  const filteredChapters = useMemo(() => {
    return ALL_MANGA_CHAPTERS.filter((ch) => {
      if (selectedArc !== 'all' && ch.arcId !== selectedArc) return false;
      if (quickFilter === 'milestones' && !ch.isMilestone) return false;
      if (quickFilter === 'bookmarked' && !bookmarkSet.has(ch.number)) return false;
      if (quickFilter === 'unread' && readSet.has(ch.number)) return false;

      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const matchNum = String(ch.number).includes(q) || `ch ${ch.number}`.includes(q) || `chapter ${ch.number}`.includes(q);
        const matchTitle = ch.title.toLowerCase().includes(q);
        const matchArc = ch.arcName.toLowerCase().includes(q);
        const matchSummary = ch.summary.toLowerCase().includes(q) || ch.keyMoment.toLowerCase().includes(q);
        if (!matchNum && !matchTitle && !matchArc && !matchSummary) return false;
      }
      return true;
    });
  }, [selectedArc, quickFilter, searchTerm, bookmarkSet, readSet]);

  const totalPages = Math.max(1, Math.ceil(filteredChapters.length / itemsPerPage));
  const paginatedChapters = filteredChapters.slice(
    (currentCatalogPage - 1) * itemsPerPage,
    currentCatalogPage * itemsPerPage
  );

  const handleJumpChapter = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseInt(jumpInput, 10);
    if (!Number.isNaN(num) && num >= 1 && num <= LATEST_MANGA_CHAPTER) {
      openChapter(num, 0);
      setJumpInput('');
    }
  };

  const completionPct = Math.round((progress.read_chapters.length / LATEST_MANGA_CHAPTER) * 100);

  const getToneColors = (tone: MangaChapterEntry['pages'][number]['visualTone']) => {
    switch (tone) {
      case 'crimson':
        return 'border-rose-500/60 from-rose-950/50 via-slate-950 to-slate-900 text-rose-400';
      case 'gold':
        return 'border-amber-400/60 from-amber-950/40 via-slate-950 to-slate-900 text-amber-400';
      case 'emerald':
        return 'border-emerald-500/60 from-emerald-950/40 via-slate-950 to-slate-900 text-emerald-400';
      case 'purple':
        return 'border-purple-500/60 from-purple-950/50 via-slate-950 to-slate-900 text-purple-400';
      case 'cyan':
      default:
        return 'border-cyan-500/60 from-cyan-950/40 via-slate-950 to-slate-900 text-cyan-400';
    }
  };

  // RENDER READER MODE IF CHAPTER SELECTED
  if (activeChapter) {
    const urls = getChapterReaderUrls(activeChapter.number);
    const featuredPlayers = activeChapter.featuredPlayerIds
      .map((id) => players.find((p) => p.id === id))
      .filter((p): p is Player => Boolean(p));
    const isRead = readSet.has(activeChapter.number);
    const isBookmarked = bookmarkSet.has(activeChapter.number);

    return (
      <div className="space-y-6 animate-fade-in pb-12">
        {/* Auto-Resume Banner if restored directly from saved progress */}
        {resumedNotice && (
          <div className="px-4 py-2.5 rounded-xl bg-cyan-950/50 border border-cyan-500/40 text-xs font-mono text-cyan-300 flex items-center justify-between gap-2 animate-fade-in">
            <span className="flex items-center gap-2">
              <Bookmark className="w-3.5 h-3.5 text-cyan-400 fill-cyan-400 shrink-0" />
              <strong>Auto-Resumed:</strong> {resumedNotice} — automatically saved for your account.
            </span>
            <button
              onClick={exitToCatalog}
              className="text-[11px] text-slate-300 hover:text-cyan-300 underline cursor-pointer shrink-0"
            >
              Browse All Chapters
            </button>
          </div>
        )}

        {/* Top Reader Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5">
          <div className="flex items-center gap-2">
            <button
              onClick={exitToCatalog}
              className="px-3 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-mono flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-cyan-400" /> All Chapters
            </button>
            <div className="hidden sm:block">
              <span className="text-[10px] font-mono uppercase text-cyan-400 block">
                {activeChapter.arcName} • {activeChapter.releaseTag}
              </span>
              <h2 className="text-sm md:text-base font-black font-heading text-slate-100">
                CHAPTER {activeChapter.number}: {activeChapter.title}
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => toggleRead(activeChapter.number)}
              className={`px-3 py-1.5 rounded-xl border text-xs font-mono flex items-center gap-1.5 transition-all cursor-pointer ${
                isRead
                  ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                  : 'bg-slate-950 border-slate-700 text-slate-300 hover:border-emerald-500/40'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              {isRead ? 'Read' : 'Mark Read'}
            </button>

            <button
              onClick={() => toggleBookmark(activeChapter.number)}
              className={`p-2 rounded-xl border transition-all cursor-pointer ${
                isBookmarked
                  ? 'bg-amber-400/20 border-amber-400/50 text-amber-300'
                  : 'bg-slate-950 border-slate-700 text-slate-400 hover:text-amber-300'
              }`}
              title="Bookmark Chapter"
            >
              <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-amber-400' : ''}`} />
            </button>

            <div className="flex items-center rounded-xl bg-slate-950 border border-slate-800 p-0.5">
              <button
                onClick={() => changeReaderMode('page')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-mono flex items-center gap-1 cursor-pointer ${
                  readerViewMode === 'page' ? 'bg-cyan-500 text-slate-950 font-bold' : 'text-slate-400'
                }`}
                title="Page-by-Page Mode"
              >
                <Columns2 className="w-3.5 h-3.5" /> Pages
              </button>
              <button
                onClick={() => changeReaderMode('scroll')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-mono flex items-center gap-1 cursor-pointer ${
                  readerViewMode === 'scroll' ? 'bg-cyan-500 text-slate-950 font-bold' : 'text-slate-400'
                }`}
                title="Vertical Webtoon Scroll Mode"
              >
                <ScrollText className="w-3.5 h-3.5" /> Vertical
              </button>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={() => activeChapter.number > 1 && openChapter(activeChapter.number - 1)}
                disabled={activeChapter.number <= 1}
                className="p-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-300 disabled:opacity-30 hover:border-cyan-500/40 cursor-pointer"
                title="Previous Chapter"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() =>
                  activeChapter.number < LATEST_MANGA_CHAPTER && openChapter(activeChapter.number + 1)
                }
                disabled={activeChapter.number >= LATEST_MANGA_CHAPTER}
                className="p-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-300 disabled:opacity-30 hover:border-cyan-500/40 cursor-pointer"
                title="Next Chapter"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Direct Online Full-Chapter Portals Bar */}
        <div className="rounded-2xl bg-gradient-to-r from-cyan-950/50 via-slate-900 to-slate-950 border border-cyan-500/40 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-mono font-bold uppercase text-cyan-400 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> ONLINE CHAPTER {activeChapter.number} READING PORTALS
            </div>
            <p className="text-xs text-slate-300 mt-0.5">
              Read the in-app tactical manga storyboard below, or launch full high-res scans on official & web portals:
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={urls.kmanga}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-heading font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 glow-cyan-sm transition-all"
            >
              Read Official (K MANGA) <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <a
              href={urls.mangadex}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-amber-400/50 text-amber-300 font-mono font-bold text-xs flex items-center gap-1.5 transition-all"
            >
              MangaDex Hub <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <a
              href={urls.onlineSearch}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-mono text-xs flex items-center gap-1.5 transition-all"
            >
              Ch. {activeChapter.number} Web Reader <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* Interactive Manga Storyboard Panels */}
        {readerViewMode === 'page' ? (
          <div className="space-y-4">
            {(() => {
              const page = activeChapter.pages[currentPageIdx] || activeChapter.pages[0];
              const speaker = page.speakerId
                ? players.find((p) => p.id === page.speakerId)
                : featuredPlayers[0];
              const toneClass = getToneColors(page.visualTone);

              return (
                <div
                  className={`relative rounded-3xl border-2 bg-gradient-to-br p-6 sm:p-8 shadow-2xl overflow-hidden ${toneClass}`}
                >
                  <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-5">
                    <span className="text-xs font-mono uppercase font-bold tracking-wider">
                      PANEL {page.pageNumber} / {activeChapter.pages.length} — {page.title}
                    </span>
                    {page.sfx && (
                      <span className="px-2.5 py-0.5 rounded bg-slate-950/90 border border-white/20 font-heading font-black italic text-sm tracking-widest text-white">
                        {page.sfx}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                    {speaker && (
                      <div className="md:col-span-4 flex flex-col items-center">
                        <div className="transform -rotate-1 hover:rotate-0 transition-transform">
                          <CharacterPanel player={speaker} size="xl" />
                        </div>
                        <button
                          onClick={() => onSelectPlayer(speaker)}
                          className="mt-3 text-xs font-mono text-slate-300 hover:text-cyan-300 underline underline-offset-4 cursor-pointer"
                        >
                          Scout {speaker.name} ({speaker.overall_rating} OVR)
                        </button>
                      </div>
                    )}

                    <div className={`${speaker ? 'md:col-span-8' : 'md:col-span-12'} space-y-4`}>
                      {/* Manga Speech Bubble */}
                      <div className="relative p-5 rounded-2xl bg-white text-slate-950 border-4 border-slate-950 shadow-xl">
                        <div className="text-[11px] font-mono uppercase font-black tracking-wider text-slate-600 mb-1">
                          {page.speakerName || speaker?.name || 'EGOIST VOICE'}
                        </div>
                        <p className="text-base sm:text-xl font-heading font-black leading-snug">
                          “{page.dialogue}”
                        </p>
                      </div>

                      {/* Narration Caption Box */}
                      <div className="p-4 rounded-xl bg-slate-950/90 border border-slate-700 text-slate-200 text-sm leading-relaxed">
                        <span className="text-[10px] font-mono uppercase text-slate-400 block mb-1">
                          TACTICAL SCENE NARRATION
                        </span>
                        {page.narration}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Page Controls */}
            <div className="flex items-center justify-between gap-4">
              <button
                onClick={() => {
                  if (currentPageIdx > 0) goToPage(currentPageIdx - 1);
                  else if (activeChapter.number > 1) openChapter(activeChapter.number - 1, 0);
                }}
                disabled={currentPageIdx === 0 && activeChapter.number <= 1}
                className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-heading font-bold uppercase disabled:opacity-30 flex items-center gap-1.5 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                {currentPageIdx === 0 ? `Prev: Ch. ${activeChapter.number - 1}` : 'Previous Panel'}
              </button>

              <div className="flex items-center gap-1.5">
                {activeChapter.pages.map((pg, idx) => (
                  <button
                    key={pg.pageNumber}
                    onClick={() => goToPage(idx)}
                    className={`w-8 h-8 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                      idx === currentPageIdx
                        ? 'bg-cyan-500 text-slate-950 glow-cyan-sm'
                        : 'bg-slate-900 text-slate-400 border border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    {pg.pageNumber}
                  </button>
                ))}
              </div>

              <button
                onClick={() => {
                  if (currentPageIdx < activeChapter.pages.length - 1) {
                    goToPage(currentPageIdx + 1);
                  } else if (activeChapter.number < LATEST_MANGA_CHAPTER) {
                    if (!isRead) toggleRead(activeChapter.number);
                    openChapter(activeChapter.number + 1, 0);
                  } else if (!isRead) {
                    toggleRead(activeChapter.number);
                  }
                }}
                className="px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-heading font-bold uppercase flex items-center gap-1.5 glow-cyan-sm cursor-pointer"
              >
                {currentPageIdx < activeChapter.pages.length - 1 ? (
                  <>
                    Next Panel <ChevronRight className="w-4 h-4" />
                  </>
                ) : activeChapter.number < LATEST_MANGA_CHAPTER ? (
                  <>
                    Next: Ch. {activeChapter.number + 1} <ChevronRight className="w-4 h-4" />
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4" /> Caught Up (Ch. 369)
                  </>
                )}
              </button>
            </div>
          </div>
        ) : (
          /* Vertical Scroll Mode */
          <div className="space-y-4">
            {activeChapter.pages.map((page) => {
              const speaker = page.speakerId
                ? players.find((p) => p.id === page.speakerId)
                : featuredPlayers[0];
              const toneClass = getToneColors(page.visualTone);
              return (
                <div
                  key={page.pageNumber}
                  className={`rounded-2xl border-2 bg-gradient-to-br p-5 shadow-xl ${toneClass}`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-mono font-bold uppercase">
                      #{page.pageNumber} • {page.title}
                    </span>
                    {page.sfx && (
                      <span className="px-2 py-0.5 rounded bg-slate-950 text-white font-heading font-black italic text-xs">
                        {page.sfx}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-col sm:flex-row items-center gap-4">
                    {speaker && (
                      <div className="shrink-0">
                        <CharacterPanel player={speaker} size="md" />
                      </div>
                    )}
                    <div className="flex-1 space-y-2.5">
                      <div className="p-3.5 rounded-xl bg-white text-slate-950 border-2 border-slate-950">
                        <span className="text-[10px] font-mono font-black uppercase text-slate-600 block">
                          {page.speakerName || speaker?.name || 'EGOIST VOICE'}
                        </span>
                        <p className="font-heading font-bold text-sm sm:text-base">“{page.dialogue}”</p>
                      </div>
                      <p className="text-xs text-slate-200 bg-slate-950/80 p-3 rounded-xl border border-slate-800">
                        {page.narration}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Chapter Tactical Summary & Featured Cast */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-2xl bg-slate-900/90 border border-slate-800 p-5 space-y-3">
            <h3 className="text-xs font-bold font-heading uppercase text-cyan-400 flex items-center gap-1.5">
              <Zap className="w-4 h-4" /> CHAPTER {activeChapter.number} TACTICAL RECAP
            </h3>
            <p className="text-sm text-slate-200 leading-relaxed">{activeChapter.summary}</p>
            <div className="p-3 rounded-xl bg-slate-950 border border-amber-500/30 text-xs text-amber-200">
              <strong className="text-amber-400 font-mono uppercase">KEY TURNING POINT: </strong>
              {activeChapter.keyMoment}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl bg-slate-900/90 border border-slate-800 p-5 space-y-3">
            <h3 className="text-xs font-bold font-heading uppercase text-cyan-400 flex items-center gap-1.5">
              <Layers className="w-4 h-4" /> FEATURED EGOISTS IN CH. {activeChapter.number}
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              {featuredPlayers.map((fp) => (
                <button
                  key={fp.id}
                  onClick={() => onSelectPlayer(fp)}
                  className="p-2 rounded-xl bg-slate-950/80 border border-slate-800 hover:border-cyan-400/60 flex items-center gap-2.5 text-left transition-all cursor-pointer group"
                >
                  <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 border border-slate-700">
                    <CharacterPanel player={fp} size="sm" showBadge={false} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-100 group-hover:text-cyan-300 truncate">
                      {fp.name}
                    </div>
                    <div className="text-[10px] font-mono text-slate-400">
                      {fp.overall_rating} OVR • {fp.position}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // CATALOG VIEW
  return (
    <div className="space-y-6 animate-fade-in pb-12">
      {/* Header & Latest Chapter 369 Spotlight */}
      <div className="rounded-3xl bg-gradient-to-br from-slate-950 via-[#070f1d] to-slate-900 border border-cyan-500/40 p-6 md:p-8 shadow-2xl relative overflow-hidden">
        <div className="absolute -top-12 right-0 w-72 h-72 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-950 border border-cyan-500/40 text-cyan-300 text-xs font-mono font-bold uppercase">
              <Flame className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
              ONLINE MANGA VAULT • CHAPTER 1 – {LATEST_MANGA_CHAPTER}
            </div>
            <h1 className="text-2xl sm:text-4xl font-black font-heading text-slate-100">
              BLUE LOCK CHAPTER <span className="text-cyan-400 text-glow-cyan">READER & ARCHIVE</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Current Weekly Release: <strong className="text-cyan-300">Chapter {LATEST_MANGA_CHAPTER}</strong>. Open interactive chapter storyboards, launch direct online readers, and track your reading progression across all 7 arcs.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3 shrink-0">
            <div className="flex flex-wrap items-center gap-2">
              {progress.has_saved_session && (
                <button
                  onClick={() =>
                    openChapter(progress.last_read_chapter, progress.last_read_page || 0)
                  }
                  className="px-5 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 font-heading font-black text-xs uppercase tracking-wider flex items-center gap-2 glow-cyan cursor-pointer"
                >
                  <BookOpen className="w-4 h-4" />
                  Resume Ch. {progress.last_read_chapter} • Panel {(progress.last_read_page || 0) + 1}
                </button>
              )}
              <button
                onClick={() => openChapter(LATEST_MANGA_CHAPTER, 0)}
                className={`px-5 py-3 rounded-xl font-heading font-black text-xs uppercase tracking-wider flex items-center gap-2 cursor-pointer ${
                  progress.has_saved_session
                    ? 'bg-slate-900 hover:bg-slate-800 border border-cyan-500/40 text-cyan-300'
                    : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 glow-cyan'
                }`}
              >
                <BookOpen className="w-4 h-4" />
                Read Latest Ch. {LATEST_MANGA_CHAPTER}
              </button>
            </div>

            <div className="w-full sm:w-64 bg-slate-950/90 border border-slate-800 rounded-xl p-3">
              <div className="flex items-center justify-between text-[11px] font-mono mb-1.5">
                <span className="text-slate-400">
                  Progress: <strong className="text-cyan-300">{progress.read_chapters.length}/{LATEST_MANGA_CHAPTER}</strong>
                </span>
                <button
                  onClick={markAllCaughtUp}
                  className="text-emerald-400 hover:text-emerald-300 underline cursor-pointer"
                >
                  Mark Caught Up
                </button>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-cyan-500 to-emerald-400 transition-all duration-300"
                  style={{ width: `${completionPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Controls: Search, Jump to Chapter, Filter Tabs */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-6 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search chapter #, title, or moment (e.g. 369, Metavision, Two-Gun)..."
            className="w-full bg-slate-900 border border-slate-800 focus:border-cyan-400 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none"
          />
        </div>

        <form onSubmit={handleJumpChapter} className="md:col-span-3 flex gap-2">
          <input
            type="number"
            min={1}
            max={LATEST_MANGA_CHAPTER}
            value={jumpInput}
            onChange={(e) => setJumpInput(e.target.value)}
            placeholder={`Jump Ch. (1-${LATEST_MANGA_CHAPTER})`}
            className="flex-1 bg-slate-900 border border-slate-800 focus:border-cyan-400 rounded-xl px-3 py-2 text-xs font-mono text-slate-100 focus:outline-none"
          />
          <button
            type="submit"
            className="px-3.5 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500 text-cyan-300 hover:text-slate-950 border border-cyan-500/40 text-xs font-heading font-bold uppercase transition-colors cursor-pointer"
          >
            Go
          </button>
        </form>

        <div className="md:col-span-3 flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-xl p-1">
          {(['all', 'milestones', 'bookmarked', 'unread'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setQuickFilter(tab)}
              className={`flex-1 py-1.5 rounded-lg text-[10px] font-mono font-bold uppercase transition-all cursor-pointer ${
                quickFilter === tab
                  ? 'bg-cyan-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab === 'all' ? 'All' : tab === 'milestones' ? 'Key' : tab === 'bookmarked' ? 'Saved' : 'Unread'}
            </button>
          ))}
        </div>
      </div>

      {/* Arc Tabs */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          onClick={() => setSelectedArc('all')}
          className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-all cursor-pointer ${
            selectedArc === 'all'
              ? 'bg-cyan-500 text-slate-950 font-bold glow-cyan-sm'
              : 'bg-slate-900 text-slate-400 border border-slate-800 hover:border-slate-700'
          }`}
        >
          All Arcs (Ch. 1–{LATEST_MANGA_CHAPTER})
        </button>
        {MANGA_ARCS.map((arc) => (
          <button
            key={arc.id}
            onClick={() => setSelectedArc(arc.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-all cursor-pointer ${
              selectedArc === arc.id
                ? 'bg-cyan-500 text-slate-950 font-bold glow-cyan-sm'
                : 'bg-slate-900 text-slate-400 border border-slate-800 hover:border-slate-700'
            }`}
          >
            {arc.label} ({arc.range[0]}–{arc.range[1]})
          </button>
        ))}
      </div>

      {/* Chapters Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {paginatedChapters.map((ch) => {
          const isRead = readSet.has(ch.number);
          const isBookmarked = bookmarkSet.has(ch.number);
          const isLatest = ch.number === LATEST_MANGA_CHAPTER;
          const isLastRead = Boolean(progress.has_saved_session) && progress.last_read_chapter === ch.number;
          const urls = getChapterReaderUrls(ch.number);

          return (
            <div
              key={ch.number}
              className={`rounded-2xl p-4 border transition-all flex flex-col justify-between gap-3 ${
                isLastRead
                  ? 'bg-gradient-to-br from-emerald-950/40 via-slate-900 to-slate-950 border-emerald-400/70 shadow-lg'
                  : isLatest
                  ? 'bg-gradient-to-br from-cyan-950/50 via-slate-900 to-slate-950 border-cyan-400/60 shadow-lg'
                  : 'bg-slate-900/90 border-slate-800 hover:border-cyan-500/40'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-heading font-black ${
                        isLatest
                          ? 'bg-cyan-500 text-slate-950'
                          : ch.isMilestone
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-slate-800 text-cyan-300'
                      }`}
                    >
                      CH. {ch.number}
                    </span>
                    {isLastRead && (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-[9px] font-mono font-bold uppercase">
                        LAST READ • P{(progress.last_read_page || 0) + 1}
                      </span>
                    )}
                    <span className="text-[10px] font-mono text-slate-400 uppercase truncate max-w-[140px]">
                      {ch.releaseTag}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => toggleRead(ch.number)}
                      className={`p-1 rounded transition-colors cursor-pointer ${
                        isRead ? 'text-emerald-400' : 'text-slate-600 hover:text-emerald-400'
                      }`}
                      title={isRead ? 'Marked as Read' : 'Mark as Read'}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => toggleBookmark(ch.number)}
                      className={`p-1 rounded transition-colors cursor-pointer ${
                        isBookmarked ? 'text-amber-400' : 'text-slate-600 hover:text-amber-400'
                      }`}
                      title="Bookmark Chapter"
                    >
                      <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-amber-400' : ''}`} />
                    </button>
                  </div>
                </div>

                <h3 className="text-base font-bold font-heading text-slate-100 line-clamp-1">
                  {ch.title}
                </h3>
                <p className="text-[11px] font-mono text-cyan-400/90 mb-1.5">{ch.arcName}</p>
                <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">{ch.summary}</p>
              </div>

              <div className="pt-2 border-t border-slate-800/80 flex items-center gap-2">
                <button
                  onClick={() => openChapter(ch.number, isLastRead ? progress.last_read_page || 0 : 0)}
                  className="flex-1 py-2 px-3 rounded-xl bg-cyan-500/15 hover:bg-cyan-500 text-cyan-300 hover:text-slate-950 border border-cyan-500/40 font-heading font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" /> {isLastRead ? 'Resume In-App' : 'Read In-App'}
                </button>
                <a
                  href={urls.onlineSearch}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2 px-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-cyan-300 text-xs font-mono flex items-center gap-1 transition-colors"
                  title={`Open Ch. ${ch.number} online reader options`}
                >
                  Online <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          );
        })}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-800">
          <span className="text-xs font-mono text-slate-400">
            Page <strong className="text-cyan-400">{currentCatalogPage}</strong> of {totalPages} ({filteredChapters.length} chapters)
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentCatalogPage((p) => Math.max(1, p - 1))}
              disabled={currentCatalogPage === 1}
              className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 text-xs font-mono disabled:opacity-30 cursor-pointer flex items-center gap-1"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Prev
            </button>
            <button
              onClick={() => setCurrentCatalogPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentCatalogPage === totalPages}
              className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 text-xs font-mono disabled:opacity-30 cursor-pointer flex items-center gap-1"
            >
              Next <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
