import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Player, MangaProgress, MangaChapterPagesResponse, MangaScanPage } from '../types.ts';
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
  Upload,
  Maximize2,
  Minimize2,
  Loader2,
  Globe,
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
      ? `Resumed Ch. ${cachedInitial!.last_read_chapter} • Page ${(cachedInitial?.last_read_page || 0) + 1}`
      : null
  );

  // Real manga panel fetching & viewer controls
  const [scanData, setScanData] = useState<MangaChapterPagesResponse | null>(null);
  const [scanLoading, setScanLoading] = useState<boolean>(false);
  const [selectedReleaseId, setSelectedReleaseId] = useState<string | undefined>(undefined);
  const [readerTab, setReaderTab] = useState<'scans' | 'storyboard'>('scans');
  const [highResMode, setHighResMode] = useState<boolean>(false);
  const [fitMode, setFitMode] = useState<'screen' | 'width'>('screen');
  const [localUploadedPages, setLocalUploadedPages] = useState<Record<number, MangaScanPage[]>>({});
  const [failedImageUrls, setFailedImageUrls] = useState<Record<string, boolean>>({});
  const localFileInputRef = useRef<HTMLInputElement>(null);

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
        const restoredPage = Math.max(0, data.last_read_page || 0);
        setActiveChapterNum(data.last_read_chapter);
        setCurrentPageIdx(restoredPage);
        if (data.reader_mode) {
          setReaderViewMode(data.reader_mode);
        }
        setResumedNotice(`Resumed Ch. ${data.last_read_chapter} • Page ${restoredPage + 1}`);
      }
    });
    return () => {
      mounted = false;
    };
  }, [userId, initialChapter]);

  // Load real manga panels from MangaDex API / local English assets whenever chapter or release changes
  useEffect(() => {
    if (!activeChapterNum) {
      setScanData(null);
      return;
    }
    let cancelled = false;
    setScanLoading(true);
    setFailedImageUrls({});
    api
      .getMangaChapterPages(activeChapterNum, selectedReleaseId)
      .then((res) => {
        if (cancelled) return;
        setScanData(res);
        setScanLoading(false);
        const hasLocal = (localUploadedPages[activeChapterNum]?.length || 0) > 0;
        setReaderTab(res.pages.length > 0 || hasLocal ? 'scans' : 'storyboard');
      })
      .catch(() => {
        if (cancelled) return;
        setScanData(null);
        setScanLoading(false);
        const hasLocal = (localUploadedPages[activeChapterNum]?.length || 0) > 0;
        setReaderTab(hasLocal ? 'scans' : 'storyboard');
      });
    return () => {
      cancelled = true;
    };
  }, [activeChapterNum, selectedReleaseId, localUploadedPages]);

  const activeChapter: MangaChapterEntry | null = useMemo(() => {
    if (!activeChapterNum) return null;
    return ALL_MANGA_CHAPTERS.find((c) => c.number === activeChapterNum) || null;
  }, [activeChapterNum]);

  const activeScanPages: MangaScanPage[] = useMemo(() => {
    if (!activeChapterNum) return [];
    const uploaded = localUploadedPages[activeChapterNum];
    if (uploaded && uploaded.length > 0) return uploaded;
    if (scanData && scanData.chapterNumber === activeChapterNum) {
      return scanData.pages || [];
    }
    return [];
  }, [activeChapterNum, localUploadedPages, scanData]);

  const showingRealScans = readerTab === 'scans' && activeScanPages.length > 0;
  const totalReaderPages = showingRealScans
    ? activeScanPages.length
    : activeChapter?.pages.length || 1;
  const clampedPageIdx = Math.max(0, Math.min(totalReaderPages - 1, currentPageIdx));

  const readSet = useMemo(() => new Set(progress.read_chapters), [progress.read_chapters]);
  const bookmarkSet = useMemo(() => new Set(progress.bookmarked_chapters), [progress.bookmarked_chapters]);

  const openChapter = useCallback(
    (num: number, startPage: number = 0) => {
      userExitedToCatalogRef.current = false;
      const safePage = Math.max(0, startPage);

      setSelectedReleaseId(undefined);
      setActiveChapterNum(num);
      setCurrentPageIdx(safePage);
      setResumedNotice(safePage > 0 ? `Resumed Ch. ${num} • Page ${safePage + 1}` : null);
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
      const safeIdx = Math.max(0, Math.min(totalReaderPages - 1, pageIdx));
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
    [activeChapter, totalReaderPages, userId, readerViewMode, persistProgress]
  );

  const handleUploadLocalPages = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!activeChapterNum || !e.target.files?.length) return;
    const files = Array.from(e.target.files).sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' })
    );
    const created: MangaScanPage[] = files.map((file, idx) => {
      const objUrl = URL.createObjectURL(file);
      return {
        pageNumber: idx + 1,
        url: objUrl,
        highResUrl: objUrl,
        sourceLabel: `Local File (${file.name})`,
      };
    });
    setLocalUploadedPages((prev) => ({
      ...prev,
      [activeChapterNum]: created,
    }));
    setReaderTab('scans');
    setCurrentPageIdx(0);
    e.target.value = '';
  };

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

  // Keyboard navigation inside Manga Reader
  useEffect(() => {
    if (!activeChapter || readerViewMode !== 'page') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        if (clampedPageIdx < totalReaderPages - 1) {
          goToPage(clampedPageIdx + 1);
        } else if (activeChapter.number < LATEST_MANGA_CHAPTER) {
          openChapter(activeChapter.number + 1, 0);
        }
      } else if (e.key === 'ArrowLeft') {
        if (clampedPageIdx > 0) {
          goToPage(clampedPageIdx - 1);
        } else if (activeChapter.number > 1) {
          openChapter(activeChapter.number - 1, 0);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeChapter, readerViewMode, clampedPageIdx, totalReaderPages, goToPage, openChapter]);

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

        {/* Direct Online Portals & Real Manga Controls Bar */}
        <div className="rounded-2xl bg-slate-900/95 border border-slate-800 p-4 space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="text-[11px] font-mono font-bold uppercase text-cyan-400 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                {activeScanPages.length > 0
                  ? `REAL MANGA PANELS LIVE • ${activeScanPages.length} PAGES`
                  : `CHAPTER ${activeChapter.number} OFFICIAL & SCAN SOURCES`}
              </div>
              <p className="text-xs text-slate-300">
                {activeScanPages.length > 0
                  ? scanData?.selectedRelease
                    ? `Streaming real manga artwork via MangaDex (${scanData.selectedRelease.language.toUpperCase()}${scanData.selectedRelease.groupName ? ` · ${scanData.selectedRelease.groupName}` : ''}). Switch to English Storyboard anytime for beat-by-beat translation.`
                    : 'Displaying loaded real manga scan pages in-app.'
                  : 'Full English chapter scans for this chapter are licensed exclusively on K MANGA. Launch Official K MANGA, attach local image scans, or read the monochrome ink storyboard below.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <input
                ref={localFileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleUploadLocalPages}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => localFileInputRef.current?.click()}
                className="px-3 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-200 hover:text-cyan-300 font-mono text-xs flex items-center gap-1.5 transition-all cursor-pointer"
                title="Load downloaded manga page images from your device"
              >
                <Upload className="w-3.5 h-3.5" /> Load Local Pages
              </button>
              <a
                href={scanData?.officialExternalUrl || urls.kmanga}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-heading font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 transition-all"
              >
                Read Official (K MANGA) <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <a
                href={urls.mangadex}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-amber-400/50 text-amber-300 font-mono font-bold text-xs flex items-center gap-1.5 transition-all"
              >
                MangaDex <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          {/* Scan Release / Quality / Mode Controls */}
          <div className="pt-2.5 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setReaderTab('scans')}
                disabled={activeScanPages.length === 0}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                  showingRealScans
                    ? 'bg-cyan-500 text-slate-950'
                    : 'bg-slate-950 text-slate-300 border border-slate-800 hover:border-slate-600'
                }`}
              >
                Real Manga Pages ({activeScanPages.length})
              </button>
              <button
                type="button"
                onClick={() => setReaderTab('storyboard')}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                  !showingRealScans
                    ? 'bg-slate-100 text-slate-950'
                    : 'bg-slate-950 text-slate-300 border border-slate-800 hover:border-slate-600'
                }`}
              >
                English Storyboard ({activeChapter.pages.length})
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {scanData && scanData.availableReleases.length > 0 && (
                <label className="flex items-center gap-1.5 text-xs font-mono text-slate-300 bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1">
                  <Globe className="w-3.5 h-3.5 text-cyan-400" />
                  <select
                    value={scanData.selectedRelease?.id || ''}
                    onChange={(e) => {
                      setSelectedReleaseId(e.target.value || undefined);
                      setCurrentPageIdx(0);
                    }}
                    className="bg-transparent text-xs font-mono text-slate-100 focus:outline-none cursor-pointer"
                  >
                    {scanData.availableReleases.map((rel) => (
                      <option key={rel.id} value={rel.id} className="bg-slate-950 text-slate-100">
                        Ch. {rel.chapter} · {rel.language.toUpperCase()} ({rel.pages} pgs)
                      </option>
                    ))}
                  </select>
                </label>
              )}

              {showingRealScans && (
                <>
                  <button
                    type="button"
                    onClick={() => setHighResMode((prev) => !prev)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold border transition-all cursor-pointer ${
                      highResMode
                        ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                    title="Toggle between fast loading and full original scan resolution"
                  >
                    {highResMode ? 'HD Original' : 'Fast Load'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setFitMode((prev) => (prev === 'screen' ? 'width' : 'screen'))}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-mono bg-slate-950 border border-slate-800 text-slate-300 hover:border-cyan-500/40 flex items-center gap-1 cursor-pointer"
                    title="Toggle page fit mode"
                  >
                    {fitMode === 'screen' ? (
                      <>
                        <Maximize2 className="w-3 h-3" /> Fit Screen
                      </>
                    ) : (
                      <>
                        <Minimize2 className="w-3 h-3" /> Full Width
                      </>
                    )}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Loading State for Real Scans */}
        {scanLoading && (
          <div className="rounded-2xl bg-slate-950 border border-slate-800 p-10 flex flex-col items-center justify-center gap-3 text-slate-300">
            <Loader2 className="w-7 h-7 text-cyan-400 animate-spin" />
            <span className="text-xs font-mono uppercase tracking-wider">
              Loading Chapter {activeChapter.number} real manga panels...
            </span>
          </div>
        )}

        {/* REAL MANGA PANEL READER */}
        {!scanLoading && showingRealScans ? (
          readerViewMode === 'page' ? (
            <div className="space-y-4">
              {(() => {
                const scan = activeScanPages[clampedPageIdx] || activeScanPages[0];
                const imgSrc = highResMode ? scan.highResUrl : scan.url;
                const imgFailed = Boolean(failedImageUrls[imgSrc]);

                return (
                  <div className="rounded-2xl bg-[#05070c] border border-slate-800 p-2 sm:p-4 flex flex-col items-center">
                    <div className="w-full flex items-center justify-between text-xs font-mono text-slate-400 px-2 pb-2">
                      <span>
                        Page <strong className="text-slate-100">{scan.pageNumber}</strong> / {activeScanPages.length}
                        {scan.sourceLabel ? ` · ${scan.sourceLabel}` : ''}
                      </span>
                      <span className="hidden sm:inline text-slate-500">
                        Click panel or press ← / → arrow keys to turn pages
                      </span>
                    </div>

                    {imgFailed ? (
                      <div className="w-full max-w-2xl py-16 px-6 rounded-xl bg-slate-900 border border-slate-800 text-center space-y-3">
                        <p className="text-sm font-mono text-slate-300">
                          MangaDex image node timed out for page {scan.pageNumber}.
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            setFailedImageUrls((prev) => {
                              const next = { ...prev };
                              delete next[imgSrc];
                              return next;
                            })
                          }
                          className="px-4 py-2 rounded-lg bg-cyan-500 text-slate-950 font-mono font-bold text-xs cursor-pointer"
                        >
                          Retry Page {scan.pageNumber}
                        </button>
                      </div>
                    ) : (
                      <div
                        className="relative group cursor-pointer select-none flex justify-center w-full"
                        onClick={(e) => {
                          const rect = e.currentTarget.getBoundingClientRect();
                          const clickX = e.clientX - rect.left;
                          if (clickX < rect.width * 0.3) {
                            if (clampedPageIdx > 0) goToPage(clampedPageIdx - 1);
                          } else if (clampedPageIdx < activeScanPages.length - 1) {
                            goToPage(clampedPageIdx + 1);
                          }
                        }}
                      >
                        <img
                          src={imgSrc}
                          alt={`Blue Lock Chapter ${activeChapter.number} Page ${scan.pageNumber}`}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedImageUrls((prev) => ({
                              ...prev,
                              [imgSrc]: true,
                            }))
                          }
                          className={`rounded-md bg-white shadow-2xl border border-slate-800 object-contain ${
                            fitMode === 'screen' ? 'max-h-[82vh] w-auto' : 'w-full max-w-4xl h-auto'
                          }`}
                        />
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Page Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  onClick={() => {
                    if (clampedPageIdx > 0) goToPage(clampedPageIdx - 1);
                    else if (activeChapter.number > 1) openChapter(activeChapter.number - 1, 0);
                  }}
                  disabled={clampedPageIdx === 0 && activeChapter.number <= 1}
                  className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-heading font-bold uppercase disabled:opacity-30 flex items-center gap-1.5 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  {clampedPageIdx === 0 ? `Prev: Ch. ${activeChapter.number - 1}` : 'Previous Page'}
                </button>

                <div className="flex flex-wrap items-center justify-center gap-1 max-w-full">
                  {activeScanPages.map((pg, idx) => (
                    <button
                      key={pg.pageNumber}
                      onClick={() => goToPage(idx)}
                      className={`min-w-[32px] h-8 px-2 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                        idx === clampedPageIdx
                          ? 'bg-cyan-500 text-slate-950'
                          : 'bg-slate-900 text-slate-400 border border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      {pg.pageNumber}
                    </button>
                  ))}
                </div>

                <button
                  onClick={() => {
                    if (clampedPageIdx < activeScanPages.length - 1) {
                      goToPage(clampedPageIdx + 1);
                    } else if (activeChapter.number < LATEST_MANGA_CHAPTER) {
                      if (!isRead) toggleRead(activeChapter.number);
                      openChapter(activeChapter.number + 1, 0);
                    } else if (!isRead) {
                      toggleRead(activeChapter.number);
                    }
                  }}
                  className="px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-heading font-bold uppercase flex items-center gap-1.5 cursor-pointer"
                >
                  {clampedPageIdx < activeScanPages.length - 1 ? (
                    <>
                      Next Page <ChevronRight className="w-4 h-4" />
                    </>
                  ) : activeChapter.number < LATEST_MANGA_CHAPTER ? (
                    <>
                      Next: Ch. {activeChapter.number + 1} <ChevronRight className="w-4 h-4" />
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" /> Caught Up (Ch. {LATEST_MANGA_CHAPTER})
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : (
            /* Vertical Scroll Mode for Real Manga Pages */
            <div className="space-y-3 bg-[#05070c] rounded-2xl border border-slate-800 p-3 sm:p-5 flex flex-col items-center">
              {activeScanPages.map((scan, idx) => {
                const imgSrc = highResMode ? scan.highResUrl : scan.url;
                return (
                  <div key={scan.pageNumber} className="w-full flex flex-col items-center space-y-1">
                    <img
                      src={imgSrc}
                      alt={`Blue Lock Chapter ${activeChapter.number} Page ${scan.pageNumber}`}
                      loading={idx < 3 ? 'eager' : 'lazy'}
                      referrerPolicy="no-referrer"
                      onClick={() => goToPage(idx)}
                      className="w-full max-w-3xl h-auto bg-white rounded-sm shadow-2xl border border-slate-800"
                    />
                    <span className="text-[10px] font-mono text-slate-500 pb-2">
                      Page {scan.pageNumber} / {activeScanPages.length}
                      {scan.sourceLabel ? ` · ${scan.sourceLabel}` : ''}
                    </span>
                  </div>
                );
              })}
            </div>
          )
        ) : !scanLoading ? (
          /* Monochrome Ink Manga Storyboard Mode (K MANGA-only chapters or English Companion) */
          readerViewMode === 'page' ? (
            <div className="space-y-4">
              {(() => {
                const page = activeChapter.pages[clampedPageIdx] || activeChapter.pages[0];
                const speaker = page.speakerId
                  ? players.find((p) => p.id === page.speakerId)
                  : featuredPlayers[0];

                return (
                  <div className="relative rounded-xl border-4 border-slate-950 bg-zinc-100 text-slate-950 p-5 sm:p-8 shadow-2xl overflow-hidden">
                    <div className="flex items-center justify-between border-b-2 border-slate-950 pb-3 mb-5">
                      <span className="text-xs font-mono uppercase font-black tracking-wider text-slate-800">
                        PANEL {page.pageNumber} / {activeChapter.pages.length} — {page.title}
                      </span>
                      {page.sfx && (
                        <span className="px-2.5 py-0.5 bg-slate-950 text-white font-heading font-black italic text-sm tracking-widest uppercase">
                          {page.sfx}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                      {speaker && (
                        <div className="md:col-span-4 flex flex-col items-center">
                          <div className="border-4 border-slate-950 bg-white p-1.5 shadow-lg grayscale contrast-125">
                            <CharacterPanel player={speaker} size="xl" />
                          </div>
                          <button
                            onClick={() => onSelectPlayer(speaker)}
                            className="mt-3 text-xs font-mono font-bold text-slate-800 hover:text-cyan-700 underline underline-offset-4 cursor-pointer"
                          >
                            Scout {speaker.name} ({speaker.overall_rating} OVR)
                          </button>
                        </div>
                      )}

                      <div className={`${speaker ? 'md:col-span-8' : 'md:col-span-12'} space-y-4`}>
                        <div className="relative p-5 rounded-2xl bg-white text-slate-950 border-4 border-slate-950 shadow-md">
                          <div className="text-[11px] font-mono uppercase font-black tracking-wider text-slate-600 mb-1">
                            {page.speakerName || speaker?.name || 'EGOIST VOICE'}
                          </div>
                          <p className="text-base sm:text-xl font-heading font-black leading-snug">
                            “{page.dialogue}”
                          </p>
                        </div>

                        <div className="p-4 bg-white border-2 border-slate-950 text-slate-800 text-sm leading-relaxed">
                          <span className="text-[10px] font-mono font-bold uppercase text-slate-500 block mb-1">
                            SCENE NARRATION (ENGLISH SCRIPT)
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
                    if (clampedPageIdx > 0) goToPage(clampedPageIdx - 1);
                    else if (activeChapter.number > 1) openChapter(activeChapter.number - 1, 0);
                  }}
                  disabled={clampedPageIdx === 0 && activeChapter.number <= 1}
                  className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-heading font-bold uppercase disabled:opacity-30 flex items-center gap-1.5 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  {clampedPageIdx === 0 ? `Prev: Ch. ${activeChapter.number - 1}` : 'Previous Panel'}
                </button>

                <div className="flex items-center gap-1.5">
                  {activeChapter.pages.map((pg, idx) => (
                    <button
                      key={pg.pageNumber}
                      onClick={() => goToPage(idx)}
                      className={`w-8 h-8 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                        idx === clampedPageIdx
                          ? 'bg-cyan-500 text-slate-950'
                          : 'bg-slate-900 text-slate-400 border border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      {pg.pageNumber}
                    </button>
                  ))}
                </div>

                <button
                  onClick={() => {
                    if (clampedPageIdx < activeChapter.pages.length - 1) {
                      goToPage(clampedPageIdx + 1);
                    } else if (activeChapter.number < LATEST_MANGA_CHAPTER) {
                      if (!isRead) toggleRead(activeChapter.number);
                      openChapter(activeChapter.number + 1, 0);
                    } else if (!isRead) {
                      toggleRead(activeChapter.number);
                    }
                  }}
                  className="px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-heading font-bold uppercase flex items-center gap-1.5 cursor-pointer"
                >
                  {clampedPageIdx < activeChapter.pages.length - 1 ? (
                    <>
                      Next Panel <ChevronRight className="w-4 h-4" />
                    </>
                  ) : activeChapter.number < LATEST_MANGA_CHAPTER ? (
                    <>
                      Next: Ch. {activeChapter.number + 1} <ChevronRight className="w-4 h-4" />
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" /> Caught Up (Ch. {LATEST_MANGA_CHAPTER})
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : (
            /* Vertical Scroll Mode for English Storyboard */
            <div className="space-y-4">
              {activeChapter.pages.map((page) => {
                const speaker = page.speakerId
                  ? players.find((p) => p.id === page.speakerId)
                  : featuredPlayers[0];
                return (
                  <div
                    key={page.pageNumber}
                    className="rounded-xl border-4 border-slate-950 bg-zinc-100 text-slate-950 p-5 shadow-xl"
                  >
                    <div className="flex items-center justify-between mb-3 border-b-2 border-slate-950 pb-2">
                      <span className="text-xs font-mono font-black uppercase">
                        #{page.pageNumber} • {page.title}
                      </span>
                      {page.sfx && (
                        <span className="px-2 py-0.5 bg-slate-950 text-white font-heading font-black italic text-xs">
                          {page.sfx}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-col sm:flex-row items-center gap-4">
                      {speaker && (
                        <div className="shrink-0 border-2 border-slate-950 bg-white p-1 grayscale contrast-125">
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
                        <p className="text-xs text-slate-800 bg-white p-3 border-2 border-slate-950">
                          {page.narration}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : null}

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
      {/* Header & Latest Chapter Spotlight */}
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
              Current Weekly Release: <strong className="text-cyan-300">Chapter {LATEST_MANGA_CHAPTER}</strong>. Read real manga pages streamed directly inside the reader, load local chapter scans, or inspect English storyboards across all 7 arcs.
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
                  Resume Ch. {progress.last_read_chapter} • Page {(progress.last_read_page || 0) + 1}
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
            placeholder="Search chapter #, title, or moment (e.g. 370, Concord, Tyrant, Metavision)..."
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
