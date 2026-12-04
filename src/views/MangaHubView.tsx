import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  Player,
  MangaProgress,
  MangaChapterPagesResponse,
  MangaScanPage,
  MangaSeriesId,
  MangaSeriesProgress,
} from '../types.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { CharacterPanel } from '../components/CharacterPanel.tsx';
import { api } from '../services/api.ts';
import {
  MANGA_ARCS,
  LATEST_MANGA_CHAPTER,
  MangaChapterEntry,
  MangaArcId,
  MANGA_SERIES_CATALOG,
  getChaptersForSeries,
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
  BookText,
  Expand,
  Shrink,
} from 'lucide-react';

interface MangaHubViewProps {
  players: Player[];
  initialChapter?: number;
  initialSeries?: MangaSeriesId;
  onSelectPlayer: (player: Player) => void;
}

function getChapterKey(ch: MangaChapterEntry): string {
  return ch.chapterKey || String(ch.number);
}

export const MangaHubView: React.FC<MangaHubViewProps> = ({
  players,
  initialChapter,
  initialSeries,
  onSelectPlayer,
}) => {
  const { user } = useAuth();
  const userId = user?.id || 'guest';

  const cachedInitial = useMemo(() => api.getCachedMangaProgress(userId), [userId]);

  const initialSeriesId: MangaSeriesId =
    initialSeries || (initialChapter ? 'main' : cachedInitial?.active_series || 'main');

  const initialChapterValidKey: string | null =
    initialChapter && initialChapter >= 1 && initialChapter <= LATEST_MANGA_CHAPTER
      ? String(initialChapter)
      : null;

  const getSavedSeriesProgress = (prog: MangaProgress | null, sid: MangaSeriesId): MangaSeriesProgress => {
    const existing = prog?.series_progress?.[sid];
    if (existing) return existing;
    if (sid === 'main' && prog) {
      return {
        read_chapters: prog.read_chapters.map(String),
        bookmarked_chapters: prog.bookmarked_chapters.map(String),
        last_read_chapter: String(prog.last_read_chapter || LATEST_MANGA_CHAPTER),
        last_read_page: prog.last_read_page || 0,
      };
    }
    const list = getChaptersForSeries(sid);
    const defaultKey = list.length > 0 ? getChapterKey(list[list.length - 1]) : '1';
    return {
      read_chapters: [],
      bookmarked_chapters: [],
      last_read_chapter: defaultKey,
      last_read_page: 0,
    };
  };

  const shouldAutoResumeCached =
    initialChapterValidKey === null &&
    !initialSeries &&
    Boolean(cachedInitial?.has_saved_session);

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
      active_series: 'main',
      series_progress: {},
      updated_at: new Date().toISOString(),
    }
  );
  const progressRef = useRef<MangaProgress>(progress);
  progressRef.current = progress;

  const userExitedToCatalogRef = useRef<boolean>(false);

  // Active series & active chapter key
  const [activeSeries, setActiveSeries] = useState<MangaSeriesId>(initialSeriesId);
  const [activeChapterKey, setActiveChapterKey] = useState<string | null>(() => {
    if (initialChapterValidKey) return initialChapterValidKey;
    if (shouldAutoResumeCached) {
      const sp = getSavedSeriesProgress(cachedInitial, initialSeriesId);
      return sp.last_read_chapter;
    }
    return null;
  });

  const [readerViewMode, setReaderViewMode] = useState<'page' | 'scroll'>(
    () => cachedInitial?.reader_mode || 'page'
  );
  const [currentPageIdx, setCurrentPageIdx] = useState<number>(() => {
    if (!shouldAutoResumeCached) return 0;
    const sp = getSavedSeriesProgress(cachedInitial, initialSeriesId);
    return Math.max(0, sp.last_read_page || 0);
  });
  const [resumedNotice, setResumedNotice] = useState<string | null>(() => {
    if (!shouldAutoResumeCached) return null;
    const sp = getSavedSeriesProgress(cachedInitial, initialSeriesId);
    return `Resumed Ch. ${sp.last_read_chapter} • Page ${(sp.last_read_page || 0) + 1}`;
  });

  // Real manga panel fetching & viewer controls
  const [scanData, setScanData] = useState<MangaChapterPagesResponse | null>(null);
  const [scanLoading, setScanLoading] = useState<boolean>(false);
  const [selectedReleaseId, setSelectedReleaseId] = useState<string | undefined>(undefined);
  const [readerTab, setReaderTab] = useState<'scans' | 'novel' | 'storyboard'>('scans');
  const [highResMode, setHighResMode] = useState<boolean>(false);
  const [fitMode, setFitMode] = useState<'screen' | 'width'>('screen');
  const [spreadPairMode, setSpreadPairMode] = useState<boolean>(false);
  const [manualPairedStarts, setManualPairedStarts] = useState<Record<number, boolean>>({});
  const [spreadPanoramaZoom, setSpreadPanoramaZoom] = useState<boolean>(false);
  const [imageDims, setImageDims] = useState<Record<string, { w: number; h: number }>>({});
  const [localUploadedPages, setLocalUploadedPages] = useState<Record<string, MangaScanPage[]>>({});
  const [failedImageUrls, setFailedImageUrls] = useState<Record<string, boolean>>({});
  const localFileInputRef = useRef<HTMLInputElement>(null);

  // Catalog filter state
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedArc, setSelectedArc] = useState<'all' | MangaArcId>('all');
  const [selectedNovelVolume, setSelectedNovelVolume] = useState<'all' | number>('all');
  const [quickFilter, setQuickFilter] = useState<'all' | 'milestones' | 'bookmarked' | 'unread'>('all');
  const [jumpInput, setJumpInput] = useState<string>('');
  const [currentCatalogPage, setCurrentCatalogPage] = useState<number>(1);
  const itemsPerPage = 18;

  const seriesChapters = useMemo(() => getChaptersForSeries(activeSeries), [activeSeries]);
  const activeSeriesMeta = useMemo(
    () => MANGA_SERIES_CATALOG.find((s) => s.id === activeSeries) || MANGA_SERIES_CATALOG[0],
    [activeSeries]
  );

  // Active series progress snapshot
  const currentSeriesProgress = useMemo(
    () => getSavedSeriesProgress(progress, activeSeries),
    [progress, activeSeries]
  );
  const readSet = useMemo(() => new Set(currentSeriesProgress.read_chapters), [currentSeriesProgress]);
  const bookmarkSet = useMemo(
    () => new Set(currentSeriesProgress.bookmarked_chapters),
    [currentSeriesProgress]
  );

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

  // Handle explicit chapter/series deep link (?view=manga&series=...&ch=...)
  useEffect(() => {
    if (initialSeries) {
      setActiveSeries(initialSeries);
      if (!initialChapter) {
        userExitedToCatalogRef.current = true;
        setActiveChapterKey(null);
      }
    }
    if (initialChapter && initialChapter >= 1 && initialChapter <= LATEST_MANGA_CHAPTER) {
      const targetSeries: MangaSeriesId = initialSeries || 'main';
      const targetKey = String(initialChapter);
      userExitedToCatalogRef.current = false;
      setActiveSeries(targetSeries);
      const sp = getSavedSeriesProgress(progressRef.current, targetSeries);
      const isSameAsSaved = sp.last_read_chapter === targetKey;
      const startPage = isSameAsSaved ? Math.max(0, sp.last_read_page || 0) : 0;
      setActiveChapterKey(targetKey);
      setCurrentPageIdx(startPage);
      setResumedNotice(
        isSameAsSaved && startPage > 0
          ? `Resumed Ch. ${targetKey} • Page ${startPage + 1}`
          : null
      );
      persistProgress((prev) => ({
        user_id: userId,
        read_chapters: prev.read_chapters,
        bookmarked_chapters: prev.bookmarked_chapters,
        last_read_chapter: targetSeries === 'main' ? initialChapter : prev.last_read_chapter,
        last_read_page: targetSeries === 'main' ? startPage : prev.last_read_page ?? 0,
        reader_mode: prev.reader_mode || 'page',
        has_saved_session: true,
        active_series: targetSeries,
        series_progress: {
          ...(prev.series_progress || {}),
          [targetSeries]: {
            ...getSavedSeriesProgress(prev, targetSeries),
            last_read_chapter: targetKey,
            last_read_page: startPage,
          },
        },
      }));
    }
  }, [initialChapter, initialSeries, userId, persistProgress]);

  // Load persisted manga reading progress from server
  useEffect(() => {
    let mounted = true;
    api.getMangaProgress(userId).then((data) => {
      if (!mounted || !data) return;
      progressRef.current = data;
      setProgress(data);

      if (!initialChapter && !initialSeries && !userExitedToCatalogRef.current && data.has_saved_session) {
        const sid = data.active_series || 'main';
        const sp = getSavedSeriesProgress(data, sid);
        const list = getChaptersForSeries(sid);
        const validChapter = list.find((c) => getChapterKey(c) === sp.last_read_chapter);
        if (validChapter) {
          const restoredPage = Math.max(0, sp.last_read_page || 0);
          setActiveSeries(sid);
          setActiveChapterKey(getChapterKey(validChapter));
          setCurrentPageIdx(restoredPage);
          if (data.reader_mode) {
            setReaderViewMode(data.reader_mode);
          }
          setResumedNotice(`Resumed ${validChapter.displayNumber || `Ch. ${sp.last_read_chapter}`} • Page ${restoredPage + 1}`);
        }
      }
    });
    return () => {
      mounted = false;
    };
  }, [userId, initialChapter, initialSeries]);

  const activeChapter: MangaChapterEntry | null = useMemo(() => {
    if (!activeChapterKey) return null;
    return seriesChapters.find((c) => getChapterKey(c) === activeChapterKey) || null;
  }, [activeChapterKey, seriesChapters]);

  const uploadStorageKey = `${activeSeries}:${activeChapterKey || ''}`;

  // Fetch real scans for current chapter + series
  useEffect(() => {
    if (!activeChapter || !activeChapterKey) {
      setScanData(null);
      return;
    }

    const seriesSlugForBackend = activeChapter.scanSeriesSlug || activeSeries;
    // McDonald's collab (print-only booklet) & Light Novels Vol. 3-4 (prose-only) have no external scan feed
    if (
      activeSeries === 'mcdonalds-collab' ||
      (activeSeries === 'light-novels' && !activeChapter.scanSeriesSlug)
    ) {
      setScanData(null);
      setScanLoading(false);
      const hasLocal = (localUploadedPages[uploadStorageKey]?.length || 0) > 0;
      setReaderTab(
        hasLocal ? 'scans' : activeChapter.novelSections?.length ? 'novel' : 'storyboard'
      );
      return;
    }

    let cancelled = false;
    setScanLoading(true);
    setFailedImageUrls({});
    setManualPairedStarts({});
    setSpreadPanoramaZoom(false);

    api
      .getMangaSeriesChapterPages(seriesSlugForBackend, activeChapterKey, selectedReleaseId)
      .then((res) => {
        if (cancelled) return;
        setScanData(res);
        setScanLoading(false);
        const hasLocal = (localUploadedPages[uploadStorageKey]?.length || 0) > 0;
        if (res.pages.length > 0 || hasLocal) {
          setReaderTab((prev) => (prev === 'novel' && activeChapter.novelSections?.length ? 'novel' : 'scans'));
        } else if (activeChapter.novelSections?.length) {
          setReaderTab('novel');
        } else {
          setReaderTab('storyboard');
        }
      })
      .catch(() => {
        if (cancelled) return;
        setScanData(null);
        setScanLoading(false);
        const hasLocal = (localUploadedPages[uploadStorageKey]?.length || 0) > 0;
        setReaderTab(
          hasLocal ? 'scans' : activeChapter.novelSections?.length ? 'novel' : 'storyboard'
        );
      });

    return () => {
      cancelled = true;
    };
  }, [activeChapter, activeChapterKey, activeSeries, selectedReleaseId, localUploadedPages, uploadStorageKey]);

  const activeScanPages: MangaScanPage[] = useMemo(() => {
    if (!activeChapterKey) return [];
    const uploaded = localUploadedPages[uploadStorageKey];
    if (uploaded && uploaded.length > 0) return uploaded;
    if (scanData && scanData.chapterKey === activeChapterKey) {
      return scanData.pages || [];
    }
    return [];
  }, [activeChapterKey, localUploadedPages, uploadStorageKey, scanData]);

  const showingRealScans = readerTab === 'scans' && activeScanPages.length > 0;
  const showingNovel = readerTab === 'novel' && Boolean(activeChapter?.novelSections?.length);
  const totalReaderPages = showingRealScans
    ? activeScanPages.length
    : activeChapter?.pages.length || 1;
  const clampedPageIdx = Math.max(0, Math.min(totalReaderPages - 1, currentPageIdx));

  // Detect whether a scan page is naturally a wide 2-page Double Spread
  const isNaturalSpread = useCallback(
    (scan: MangaScanPage | undefined) => {
      if (!scan) return false;
      const src = highResMode ? scan.highResUrl : scan.url;
      const dims = imageDims[src] || imageDims[scan.url] || imageDims[scan.highResUrl];
      if (!dims || !dims.w || !dims.h) return false;
      return dims.w / dims.h >= 1.12;
    },
    [highResMode, imageDims]
  );

  const handleImageMeasured = useCallback((url: string, img: HTMLImageElement) => {
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    if (!w || !h) return;
    setImageDims((prev) => {
      const existing = prev[url];
      if (existing && existing.w === w && existing.h === h) return prev;
      return { ...prev, [url]: { w, h } };
    });
  }, []);

  const openChapter = useCallback(
    (chKey: string, startPage: number = 0, targetSeries: MangaSeriesId = activeSeries) => {
      userExitedToCatalogRef.current = false;
      const safePage = Math.max(0, startPage);
      const targetList = getChaptersForSeries(targetSeries);
      const found = targetList.find((c) => getChapterKey(c) === chKey);

      setSelectedReleaseId(undefined);
      setActiveSeries(targetSeries);
      setActiveChapterKey(chKey);
      setCurrentPageIdx(safePage);
      setManualPairedStarts({});
      setSpreadPanoramaZoom(false);
      setResumedNotice(
        safePage > 0
          ? `Resumed ${found?.displayNumber || `Ch. ${chKey}`} • Page ${safePage + 1}`
          : null
      );

      persistProgress((prev) => {
        const sp = getSavedSeriesProgress(prev, targetSeries);
        return {
          user_id: userId,
          read_chapters: prev.read_chapters,
          bookmarked_chapters: prev.bookmarked_chapters,
          last_read_chapter:
            targetSeries === 'main' ? parseInt(chKey, 10) || prev.last_read_chapter : prev.last_read_chapter,
          last_read_page: targetSeries === 'main' ? safePage : prev.last_read_page ?? 0,
          reader_mode: prev.reader_mode || readerViewMode,
          has_saved_session: true,
          active_series: targetSeries,
          series_progress: {
            ...(prev.series_progress || {}),
            [targetSeries]: {
              ...sp,
              last_read_chapter: chKey,
              last_read_page: safePage,
            },
          },
        };
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [activeSeries, userId, readerViewMode, persistProgress]
  );

  const goToPage = useCallback(
    (pageIdx: number) => {
      if (!activeChapter || !activeChapterKey) return;
      const safeIdx = Math.max(0, Math.min(totalReaderPages - 1, pageIdx));
      setCurrentPageIdx(safeIdx);
      setResumedNotice(null);
      persistProgress((prev) => {
        const sp = getSavedSeriesProgress(prev, activeSeries);
        return {
          user_id: userId,
          read_chapters: prev.read_chapters,
          bookmarked_chapters: prev.bookmarked_chapters,
          last_read_chapter:
            activeSeries === 'main' ? activeChapter.number : prev.last_read_chapter,
          last_read_page: activeSeries === 'main' ? safeIdx : prev.last_read_page ?? 0,
          reader_mode: prev.reader_mode || readerViewMode,
          has_saved_session: true,
          active_series: activeSeries,
          series_progress: {
            ...(prev.series_progress || {}),
            [activeSeries]: {
              ...sp,
              last_read_chapter: activeChapterKey,
              last_read_page: safeIdx,
            },
          },
        };
      });
    },
    [activeChapter, activeChapterKey, activeSeries, totalReaderPages, userId, readerViewMode, persistProgress]
  );

  const handleUploadLocalPages = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!activeChapterKey || !e.target.files?.length) return;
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
      [uploadStorageKey]: created,
    }));
    setReaderTab('scans');
    setCurrentPageIdx(0);
    e.target.value = '';
  };

  const changeReaderMode = useCallback(
    (mode: 'page' | 'scroll') => {
      setReaderViewMode(mode);
      if (!activeChapter || !activeChapterKey) return;
      persistProgress((prev) => {
        const sp = getSavedSeriesProgress(prev, activeSeries);
        return {
          user_id: userId,
          read_chapters: prev.read_chapters,
          bookmarked_chapters: prev.bookmarked_chapters,
          last_read_chapter:
            activeSeries === 'main' ? activeChapter.number : prev.last_read_chapter,
          last_read_page: activeSeries === 'main' ? currentPageIdx : prev.last_read_page ?? 0,
          reader_mode: mode,
          has_saved_session: true,
          active_series: activeSeries,
          series_progress: {
            ...(prev.series_progress || {}),
            [activeSeries]: {
              ...sp,
              last_read_chapter: activeChapterKey,
              last_read_page: currentPageIdx,
            },
          },
        };
      });
    },
    [activeChapter, activeChapterKey, activeSeries, currentPageIdx, userId, persistProgress]
  );

  const exitToCatalog = useCallback(() => {
    userExitedToCatalogRef.current = true;
    setActiveChapterKey(null);
    setResumedNotice(null);
  }, []);

  const toggleRead = useCallback(
    (chKey: string) => {
      persistProgress((prev) => {
        const sp = getSavedSeriesProgress(prev, activeSeries);
        const exists = sp.read_chapters.includes(chKey);
        const nextSeriesRead = exists
          ? sp.read_chapters.filter((k) => k !== chKey)
          : [...sp.read_chapters, chKey];
        const numericKey = parseInt(chKey, 10);
        const nextMainRead =
          activeSeries === 'main' && !Number.isNaN(numericKey)
            ? exists
              ? prev.read_chapters.filter((n) => n !== numericKey)
              : [...prev.read_chapters, numericKey]
            : prev.read_chapters;

        return {
          user_id: userId,
          read_chapters: nextMainRead,
          bookmarked_chapters: prev.bookmarked_chapters,
          last_read_chapter:
            activeSeries === 'main' && !Number.isNaN(numericKey)
              ? numericKey
              : prev.last_read_chapter,
          last_read_page:
            activeSeries === 'main'
              ? sp.last_read_chapter === chKey
                ? sp.last_read_page
                : 0
              : prev.last_read_page ?? 0,
          reader_mode: prev.reader_mode || readerViewMode,
          has_saved_session: true,
          active_series: activeSeries,
          series_progress: {
            ...(prev.series_progress || {}),
            [activeSeries]: {
              ...sp,
              read_chapters: nextSeriesRead,
              last_read_chapter: chKey,
              last_read_page: sp.last_read_chapter === chKey ? sp.last_read_page : 0,
            },
          },
        };
      });
    },
    [activeSeries, userId, readerViewMode, persistProgress]
  );

  const toggleBookmark = useCallback(
    (chKey: string) => {
      persistProgress((prev) => {
        const sp = getSavedSeriesProgress(prev, activeSeries);
        const exists = sp.bookmarked_chapters.includes(chKey);
        const nextSeriesBm = exists
          ? sp.bookmarked_chapters.filter((k) => k !== chKey)
          : [...sp.bookmarked_chapters, chKey];
        const numericKey = parseInt(chKey, 10);
        const nextMainBm =
          activeSeries === 'main' && !Number.isNaN(numericKey)
            ? exists
              ? prev.bookmarked_chapters.filter((n) => n !== numericKey)
              : [...prev.bookmarked_chapters, numericKey]
            : prev.bookmarked_chapters;

        return {
          user_id: userId,
          read_chapters: prev.read_chapters,
          bookmarked_chapters: nextMainBm,
          last_read_chapter: prev.last_read_chapter,
          last_read_page: prev.last_read_page ?? 0,
          reader_mode: prev.reader_mode || readerViewMode,
          has_saved_session: prev.has_saved_session,
          active_series: activeSeries,
          series_progress: {
            ...(prev.series_progress || {}),
            [activeSeries]: {
              ...sp,
              bookmarked_chapters: nextSeriesBm,
            },
          },
        };
      });
    },
    [activeSeries, userId, readerViewMode, persistProgress]
  );

  const markAllCaughtUp = () => {
    const allKeys = seriesChapters.map(getChapterKey);
    const newestKey = seriesChapters[0] ? getChapterKey(seriesChapters[0]) : '1';
    persistProgress((prev) => {
      const sp = getSavedSeriesProgress(prev, activeSeries);
      return {
        user_id: userId,
        read_chapters:
          activeSeries === 'main'
            ? Array.from({ length: LATEST_MANGA_CHAPTER }, (_, i) => i + 1)
            : prev.read_chapters,
        bookmarked_chapters: prev.bookmarked_chapters,
        last_read_chapter: activeSeries === 'main' ? LATEST_MANGA_CHAPTER : prev.last_read_chapter,
        last_read_page: 0,
        reader_mode: prev.reader_mode || readerViewMode,
        has_saved_session: true,
        active_series: activeSeries,
        series_progress: {
          ...(prev.series_progress || {}),
          [activeSeries]: {
            ...sp,
            read_chapters: allKeys,
            last_read_chapter: newestKey,
            last_read_page: 0,
          },
        },
      };
    });
  };

  // Previous & Next chapters in chronological order (note: seriesChapters is newest-first)
  const activeSeriesIndex = useMemo(() => {
    if (!activeChapterKey) return -1;
    return seriesChapters.findIndex((c) => getChapterKey(c) === activeChapterKey);
  }, [activeChapterKey, seriesChapters]);

  const prevChapterObj =
    activeSeriesIndex >= 0 && activeSeriesIndex < seriesChapters.length - 1
      ? seriesChapters[activeSeriesIndex + 1]
      : null;
  const nextChapterObj = activeSeriesIndex > 0 ? seriesChapters[activeSeriesIndex - 1] : null;

  // Determine how many scan pages are visible in Page mode (1 vs 2-Page Double Spread)
  const currentScan = showingRealScans ? activeScanPages[clampedPageIdx] : undefined;
  const currentIsNaturalSpread = isNaturalSpread(currentScan);
  const nextScan =
    showingRealScans && clampedPageIdx + 1 < activeScanPages.length
      ? activeScanPages[clampedPageIdx + 1]
      : undefined;
  const nextIsNaturalSpread = isNaturalSpread(nextScan);

  const isCombiningWithNext =
    showingRealScans &&
    readerViewMode === 'page' &&
    Boolean(nextScan) &&
    !currentIsNaturalSpread &&
    !nextIsNaturalSpread &&
    (spreadPairMode || Boolean(manualPairedStarts[clampedPageIdx]));

  const pageStep = isCombiningWithNext ? 2 : 1;

  // Keyboard navigation inside Manga Reader
  useEffect(() => {
    if (!activeChapter || readerViewMode !== 'page') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        if (clampedPageIdx + pageStep < totalReaderPages) {
          goToPage(clampedPageIdx + pageStep);
        } else if (nextChapterObj) {
          openChapter(getChapterKey(nextChapterObj), 0);
        }
      } else if (e.key === 'ArrowLeft') {
        if (clampedPageIdx > 0) {
          goToPage(Math.max(0, clampedPageIdx - (spreadPairMode ? 2 : 1)));
        } else if (prevChapterObj) {
          openChapter(getChapterKey(prevChapterObj), 0);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    activeChapter,
    readerViewMode,
    clampedPageIdx,
    pageStep,
    spreadPairMode,
    totalReaderPages,
    nextChapterObj,
    prevChapterObj,
    goToPage,
    openChapter,
  ]);

  // Reset pagination/filters when switching series
  useEffect(() => {
    setCurrentCatalogPage(1);
    setSearchTerm('');
    setSelectedArc('all');
    setSelectedNovelVolume('all');
    setQuickFilter('all');
  }, [activeSeries]);

  useEffect(() => {
    setCurrentCatalogPage(1);
  }, [searchTerm, selectedArc, selectedNovelVolume, quickFilter]);

  const filteredChapters = useMemo(() => {
    return seriesChapters.filter((ch) => {
      const chKey = getChapterKey(ch);
      if (activeSeries === 'main' && selectedArc !== 'all' && ch.arcId !== selectedArc) return false;
      if (activeSeries === 'light-novels' && selectedNovelVolume !== 'all' && ch.volume !== selectedNovelVolume)
        return false;
      if (quickFilter === 'milestones' && !ch.isMilestone) return false;
      if (quickFilter === 'bookmarked' && !bookmarkSet.has(chKey)) return false;
      if (quickFilter === 'unread' && readSet.has(chKey)) return false;

      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const matchNum =
          String(ch.number).includes(q) ||
          chKey.toLowerCase().includes(q) ||
          (ch.displayNumber || '').toLowerCase().includes(q);
        const matchTitle = ch.title.toLowerCase().includes(q);
        const matchArc = ch.arcName.toLowerCase().includes(q);
        const matchSummary = ch.summary.toLowerCase().includes(q) || ch.keyMoment.toLowerCase().includes(q);
        if (!matchNum && !matchTitle && !matchArc && !matchSummary) return false;
      }
      return true;
    });
  }, [seriesChapters, activeSeries, selectedArc, selectedNovelVolume, quickFilter, searchTerm, bookmarkSet, readSet]);

  const totalPages = Math.max(1, Math.ceil(filteredChapters.length / itemsPerPage));
  const paginatedChapters = filteredChapters.slice(
    (currentCatalogPage - 1) * itemsPerPage,
    currentCatalogPage * itemsPerPage
  );

  const handleJumpChapter = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = jumpInput.trim().toLowerCase();
    if (!cleaned) return;
    const match = seriesChapters.find(
      (c) => getChapterKey(c).toLowerCase() === cleaned || String(c.number) === cleaned
    );
    if (match) {
      openChapter(getChapterKey(match), 0);
      setJumpInput('');
    }
  };

  const completionPct =
    seriesChapters.length > 0
      ? Math.round((currentSeriesProgress.read_chapters.length / seriesChapters.length) * 100)
      : 0;

  // =========================================================================
  // READER MODE
  // =========================================================================
  if (activeChapter && activeChapterKey) {
    const urls = getChapterReaderUrls(activeChapter.number);
    const featuredPlayers = activeChapter.featuredPlayerIds
      .map((id) => players.find((p) => p.id === id))
      .filter((p): p is Player => Boolean(p));
    const isRead = readSet.has(activeChapterKey);
    const isBookmarked = bookmarkSet.has(activeChapterKey);
    const hasDoubleSpreadActive = currentIsNaturalSpread || isCombiningWithNext;

    return (
      <div className="space-y-6 animate-fade-in pb-12">
        {/* Auto-Resume Banner */}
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
              Browse All Works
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
              <ArrowLeft className="w-3.5 h-3.5 text-cyan-400" /> Manga Library
            </button>
            <div className="hidden sm:block">
              <span className="text-[10px] font-mono uppercase text-cyan-400 block">
                {activeSeriesMeta.shortLabel} • {activeChapter.arcName} • {activeChapter.releaseTag}
              </span>
              <h2 className="text-sm md:text-base font-black font-heading text-slate-100">
                {activeChapter.displayNumber || `CHAPTER ${activeChapter.number}`}: {activeChapter.title}
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => toggleRead(activeChapterKey)}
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
              onClick={() => toggleBookmark(activeChapterKey)}
              className={`p-2 rounded-xl border transition-all cursor-pointer ${
                isBookmarked
                  ? 'bg-amber-400/20 border-amber-400/50 text-amber-300'
                  : 'bg-slate-950 border-slate-700 text-slate-400 hover:text-amber-300'
              }`}
              title="Bookmark Entry"
            >
              <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-amber-400' : ''}`} />
            </button>

            {readerTab !== 'novel' && (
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
                  title="Vertical Scroll Mode"
                >
                  <ScrollText className="w-3.5 h-3.5" /> Vertical
                </button>
              </div>
            )}

            <div className="flex items-center gap-1">
              <button
                onClick={() => prevChapterObj && openChapter(getChapterKey(prevChapterObj))}
                disabled={!prevChapterObj}
                className="p-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-300 disabled:opacity-30 hover:border-cyan-500/40 cursor-pointer"
                title={prevChapterObj ? `Previous: ${prevChapterObj.displayNumber || prevChapterObj.number}` : 'No previous chapter'}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => nextChapterObj && openChapter(getChapterKey(nextChapterObj))}
                disabled={!nextChapterObj}
                className="p-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-300 disabled:opacity-30 hover:border-cyan-500/40 cursor-pointer"
                title={nextChapterObj ? `Next: ${nextChapterObj.displayNumber || nextChapterObj.number}` : 'No next chapter'}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Direct Online Portals, Format Switcher & Double-Spread Controls */}
        <div className="rounded-2xl bg-slate-900/95 border border-slate-800 p-4 space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="text-[11px] font-mono font-bold uppercase text-cyan-400 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                {activeScanPages.length > 0
                  ? `REAL MANGA PANELS LIVE • ${activeScanPages.length} PAGES`
                  : activeChapter.novelSections?.length
                  ? `${activeSeriesMeta.shortLabel.toUpperCase()} • LIGHT NOVEL & ILLUSTRATED ARCHIVE`
                  : `${activeSeriesMeta.shortLabel.toUpperCase()} • ENGLISH STORYBOARD & SOURCES`}
              </div>
              <p className="text-xs text-slate-300">
                {activeScanPages.length > 0
                  ? `Streaming real manga pages in ${
                      scanData?.selectedRelease?.language.toUpperCase() || 'EN'
                    }. Wide double-page spreads automatically expand into an extra-big widescreen canvas.`
                  : activeSeries === 'mcdonalds-collab'
                  ? 'France-exclusive Pika Édition × Episode Nagi × Ligue 1 McDonald’s mini-manga (print release; English panel adaptation below or attach local scans).'
                  : 'Inspect the Light Novel prose text, English storyboard panels, or attach local image scans.'}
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
                href={activeChapter.externalReaderUrl || scanData?.officialExternalUrl || urls.kmanga}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-heading font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 transition-all"
              >
                Source / Official <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          {/* Scan Release / Light Novel / Double Spread Controls */}
          <div className="pt-2.5 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              {activeScanPages.length > 0 && (
                <button
                  type="button"
                  onClick={() => setReaderTab('scans')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                    showingRealScans
                      ? 'bg-cyan-500 text-slate-950'
                      : 'bg-slate-950 text-slate-300 border border-slate-800 hover:border-slate-600'
                  }`}
                >
                  Real Manga Pages ({activeScanPages.length})
                </button>
              )}

              {activeChapter.novelSections && activeChapter.novelSections.length > 0 && (
                <button
                  type="button"
                  onClick={() => setReaderTab('novel')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                    showingNovel
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-slate-950 text-amber-300 border border-amber-500/30 hover:border-amber-400'
                  }`}
                >
                  <BookText className="w-3.5 h-3.5" /> Light Novel Prose ({activeChapter.novelSections.length})
                </button>
              )}

              <button
                type="button"
                onClick={() => setReaderTab('storyboard')}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                  readerTab === 'storyboard'
                    ? 'bg-slate-100 text-slate-950'
                    : 'bg-slate-950 text-slate-300 border border-slate-800 hover:border-slate-600'
                }`}
              >
                English Script ({activeChapter.pages.length})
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
                        {rel.language.toUpperCase()} · {rel.title || `Ch. ${rel.chapter}`} ({rel.pages} pgs)
                      </option>
                    ))}
                  </select>
                </label>
              )}

              {showingRealScans && (
                <>
                  {readerViewMode === 'page' && (
                    <button
                      type="button"
                      onClick={() => setSpreadPairMode((prev) => !prev)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold border flex items-center gap-1 transition-all cursor-pointer ${
                        spreadPairMode
                          ? 'bg-purple-500/25 border-purple-400 text-purple-200'
                          : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-purple-400/50'
                      }`}
                      title="Display facing pages side-by-side in Right-to-Left manga spread layout (wide double spreads still expand automatically)"
                    >
                      <Expand className="w-3 h-3" />
                      {spreadPairMode ? '2-Page Spread (RTL): ON' : '2-Page Spread'}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setHighResMode((prev) => !prev)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold border transition-all cursor-pointer ${
                      highResMode
                        ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {highResMode ? 'HD Original' : 'Fast Load'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setFitMode((prev) => (prev === 'screen' ? 'width' : 'screen'))}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-mono bg-slate-950 border border-slate-800 text-slate-300 hover:border-cyan-500/40 flex items-center gap-1 cursor-pointer"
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

        {/* Loading State */}
        {scanLoading && (
          <div className="rounded-2xl bg-slate-950 border border-slate-800 p-10 flex flex-col items-center justify-center gap-3 text-slate-300">
            <Loader2 className="w-7 h-7 text-cyan-400 animate-spin" />
            <span className="text-xs font-mono uppercase tracking-wider">
              Loading {activeChapter.displayNumber || `Chapter ${activeChapter.number}`} real manga panels...
            </span>
          </div>
        )}

        {/* LIGHT NOVEL PROSE READER */}
        {!scanLoading && showingNovel && activeChapter.novelSections && (
          <div className="rounded-2xl bg-[#0b101b] border border-amber-500/40 p-6 sm:p-10 shadow-2xl max-w-4xl mx-auto space-y-6">
            <div className="border-b border-amber-500/20 pb-4">
              <div className="text-[11px] font-mono uppercase tracking-widest text-amber-400">
                BLUE LOCK: BEFORE THE BATTLE (TATAKAI NO MAE, BOKURA WA) • VOL. {activeChapter.volume}
              </div>
              <h3 className="text-2xl sm:text-3xl font-black font-heading text-slate-100 mt-1">
                {activeChapter.title}
              </h3>
            </div>

            <div className="space-y-8">
              {activeChapter.novelSections.map((sec, sIdx) => (
                <section key={sIdx} className="space-y-4">
                  <h4 className="text-base sm:text-lg font-bold font-heading text-cyan-300 flex items-center gap-2">
                    <span className="w-6 h-6 rounded-md bg-cyan-500/15 border border-cyan-500/40 text-xs font-mono flex items-center justify-center">
                      {sIdx + 1}
                    </span>
                    {sec.heading}
                  </h4>
                  <div className="space-y-4 text-slate-200 text-base leading-relaxed font-serif">
                    {sec.paragraphs.map((p, pIdx) => (
                      <p key={pIdx}>{p}</p>
                    ))}
                  </div>
                  {sec.quote && (
                    <blockquote className="p-4 rounded-xl bg-slate-900/90 border-l-4 border-amber-400 text-amber-200 font-heading italic text-base">
                      “{sec.quote}”
                    </blockquote>
                  )}
                </section>
              ))}
            </div>
          </div>
        )}

        {/* REAL MANGA PANEL READER WITH EXTRA-BIG DOUBLE SPREAD SUPPORT */}
        {!scanLoading && showingRealScans ? (
          readerViewMode === 'page' ? (
            <div className="space-y-4">
              {(() => {
                const scan = activeScanPages[clampedPageIdx] || activeScanPages[0];
                const imgSrc = highResMode ? scan.highResUrl : scan.url;
                const imgFailed = Boolean(failedImageUrls[imgSrc]);
                const nextImgSrc = nextScan ? (highResMode ? nextScan.highResUrl : nextScan.url) : '';
                const nextFailed = nextImgSrc ? Boolean(failedImageUrls[nextImgSrc]) : false;

                return (
                  <div
                    className={`rounded-2xl bg-[#05070c] border transition-all flex flex-col items-center ${
                      hasDoubleSpreadActive
                        ? 'border-cyan-500/50 p-2 sm:p-4 lg:-mx-8 shadow-[0_0_50px_rgba(0,240,255,0.12)]'
                        : 'border-slate-800 p-2 sm:p-4'
                    }`}
                  >
                    {/* Page Header + Double Spread Badge & Split-Merge Control */}
                    <div className="w-full flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-slate-400 px-2 pb-2.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span>
                          {isCombiningWithNext && nextScan ? (
                            <>
                              Pages <strong className="text-slate-100">{scan.pageNumber} & {nextScan.pageNumber}</strong> /{' '}
                              {activeScanPages.length}
                            </>
                          ) : (
                            <>
                              Page <strong className="text-slate-100">{scan.pageNumber}</strong> /{' '}
                              {activeScanPages.length}
                            </>
                          )}
                          {scan.sourceLabel ? ` · ${scan.sourceLabel}` : ''}
                        </span>

                        {hasDoubleSpreadActive && (
                          <span className="px-2 py-0.5 rounded bg-gradient-to-r from-cyan-500/25 to-purple-500/25 border border-cyan-400/60 text-cyan-200 text-[10px] font-bold uppercase tracking-wider flex items-center gap-1">
                            <Sparkles className="w-3 h-3 text-cyan-300" />
                            2-Page Double Spread • Extra Big View
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {currentIsNaturalSpread && (
                          <button
                            type="button"
                            onClick={() => setSpreadPanoramaZoom((prev) => !prev)}
                            className="px-2.5 py-1 rounded-lg bg-slate-900 border border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/15 text-[11px] flex items-center gap-1 cursor-pointer"
                          >
                            {spreadPanoramaZoom ? (
                              <>
                                <Shrink className="w-3 h-3" /> Fit Spread Width
                              </>
                            ) : (
                              <>
                                <Expand className="w-3 h-3" /> 100% Super-Size Spread
                              </>
                            )}
                          </button>
                        )}

                        {!currentIsNaturalSpread && nextScan && !nextIsNaturalSpread && !spreadPairMode && (
                          <button
                            type="button"
                            onClick={() =>
                              setManualPairedStarts((prev) => ({
                                ...prev,
                                [clampedPageIdx]: !prev[clampedPageIdx],
                              }))
                            }
                            className={`px-2.5 py-1 rounded-lg border text-[11px] flex items-center gap-1 cursor-pointer transition-all ${
                              manualPairedStarts[clampedPageIdx]
                                ? 'bg-purple-500/25 border-purple-400 text-purple-200'
                                : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-purple-400/50'
                            }`}
                            title="Combine current page and next page side-by-side into one extra-big double spread"
                          >
                            <Expand className="w-3 h-3" />
                            {manualPairedStarts[clampedPageIdx]
                              ? 'Unmerge Double Spread'
                              : `Merge P.${scan.pageNumber}+${nextScan.pageNumber} as Spread`}
                          </button>
                        )}
                      </div>
                    </div>

                    {imgFailed ? (
                      <div className="w-full max-w-2xl py-16 px-6 rounded-xl bg-slate-900 border border-slate-800 text-center space-y-3">
                        <p className="text-sm font-mono text-slate-300">
                          Scan node timed out for page {scan.pageNumber}.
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
                    ) : isCombiningWithNext && nextScan && !nextFailed ? (
                      /* SIDE-BY-SIDE EXTRA BIG 2-PAGE RTL SPREAD ([Next Page (Left)] [Current Page (Right)]) */
                      <div
                        className="relative cursor-pointer select-none flex justify-center w-full overflow-x-auto"
                        onClick={(e) => {
                          const rect = e.currentTarget.getBoundingClientRect();
                          const clickX = e.clientX - rect.left;
                          if (clickX < rect.width * 0.3) {
                            if (clampedPageIdx > 0) goToPage(Math.max(0, clampedPageIdx - pageStep));
                          } else if (clampedPageIdx + pageStep < activeScanPages.length) {
                            goToPage(clampedPageIdx + pageStep);
                          }
                        }}
                      >
                        <div className="flex flex-row items-stretch justify-center gap-0 bg-white rounded-md shadow-[0_0_40px_rgba(0,0,0,0.9)] border-2 border-cyan-500/40 overflow-hidden w-full max-w-[1440px]">
                          <img
                            src={nextImgSrc}
                            alt={`Blue Lock Page ${nextScan.pageNumber}`}
                            referrerPolicy="no-referrer"
                            onLoad={(e) => handleImageMeasured(nextImgSrc, e.currentTarget)}
                            onError={() =>
                              setFailedImageUrls((prev) => ({
                                ...prev,
                                [nextImgSrc]: true,
                              }))
                            }
                            className="w-1/2 max-h-[90vh] object-contain bg-white"
                          />
                          <img
                            src={imgSrc}
                            alt={`Blue Lock Page ${scan.pageNumber}`}
                            referrerPolicy="no-referrer"
                            onLoad={(e) => handleImageMeasured(imgSrc, e.currentTarget)}
                            onError={() =>
                              setFailedImageUrls((prev) => ({
                                ...prev,
                                [imgSrc]: true,
                              }))
                            }
                            className="w-1/2 max-h-[90vh] object-contain bg-white"
                          />
                        </div>
                      </div>
                    ) : (
                      /* SINGLE SCAN — AUTO-EXPANDED TO EXTRA-BIG SPREAD WHEN WIDE DOUBLE SPREAD */
                      <div
                        className={`relative group cursor-pointer select-none flex justify-center w-full ${
                          spreadPanoramaZoom ? 'overflow-x-auto justify-start' : ''
                        }`}
                        onClick={(e) => {
                          if (spreadPanoramaZoom) return;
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
                          alt={`Blue Lock ${activeChapter.displayNumber || `Chapter ${activeChapter.number}`} Page ${scan.pageNumber}`}
                          referrerPolicy="no-referrer"
                          onLoad={(e) => handleImageMeasured(imgSrc, e.currentTarget)}
                          onError={() =>
                            setFailedImageUrls((prev) => ({
                              ...prev,
                              [imgSrc]: true,
                            }))
                          }
                          className={`rounded-md bg-white shadow-2xl border object-contain transition-all ${
                            currentIsNaturalSpread
                              ? spreadPanoramaZoom
                                ? 'w-auto max-w-none max-h-[95vh] border-2 border-cyan-400/70'
                                : 'w-full max-w-[96vw] xl:max-w-[1440px] max-h-[92vh] h-auto border-2 border-cyan-400/60 shadow-[0_0_45px_rgba(0,240,255,0.18)]'
                              : fitMode === 'screen'
                              ? 'max-h-[82vh] w-auto border-slate-800'
                              : 'w-full max-w-4xl h-auto border-slate-800'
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
                    if (clampedPageIdx > 0) goToPage(Math.max(0, clampedPageIdx - (spreadPairMode ? 2 : 1)));
                    else if (prevChapterObj) openChapter(getChapterKey(prevChapterObj), 0);
                  }}
                  disabled={clampedPageIdx === 0 && !prevChapterObj}
                  className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-heading font-bold uppercase disabled:opacity-30 flex items-center gap-1.5 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  {clampedPageIdx === 0 && prevChapterObj
                    ? `Prev: ${prevChapterObj.displayNumber || prevChapterObj.number}`
                    : 'Previous Page'}
                </button>

                <div className="flex flex-wrap items-center justify-center gap-1 max-w-full">
                  {activeScanPages.map((pg, idx) => {
                    const spreadMarked = isNaturalSpread(pg);
                    const isActiveRange =
                      idx === clampedPageIdx || (isCombiningWithNext && idx === clampedPageIdx + 1);
                    return (
                      <button
                        key={pg.pageNumber}
                        onClick={() => goToPage(idx)}
                        className={`min-w-[32px] h-8 px-2 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer flex items-center justify-center gap-1 ${
                          isActiveRange
                            ? 'bg-cyan-500 text-slate-950'
                            : spreadMarked
                            ? 'bg-purple-950/60 text-purple-200 border border-purple-500/50 hover:border-cyan-400'
                            : 'bg-slate-900 text-slate-400 border border-slate-800 hover:border-slate-600'
                        }`}
                        title={spreadMarked ? `Page ${pg.pageNumber} (Double Spread)` : `Page ${pg.pageNumber}`}
                      >
                        {pg.pageNumber}
                        {spreadMarked && <span className="text-[9px] opacity-80">2P</span>}
                      </button>
                    );
                  })}
                </div>

                <button
                  onClick={() => {
                    if (clampedPageIdx + pageStep < activeScanPages.length) {
                      goToPage(clampedPageIdx + pageStep);
                    } else if (nextChapterObj) {
                      if (!isRead) toggleRead(activeChapterKey);
                      openChapter(getChapterKey(nextChapterObj), 0);
                    } else if (!isRead) {
                      toggleRead(activeChapterKey);
                    }
                  }}
                  className="px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-heading font-bold uppercase flex items-center gap-1.5 cursor-pointer"
                >
                  {clampedPageIdx + pageStep < activeScanPages.length ? (
                    <>
                      Next Page <ChevronRight className="w-4 h-4" />
                    </>
                  ) : nextChapterObj ? (
                    <>
                      Next: {nextChapterObj.displayNumber || nextChapterObj.number} <ChevronRight className="w-4 h-4" />
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" /> Caught Up
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : (
            /* Vertical Scroll Mode with Auto Extra-Big Double Spread Expansion */
            <div className="space-y-4 bg-[#05070c] rounded-2xl border border-slate-800 p-3 sm:p-5 flex flex-col items-center">
              {activeScanPages.map((scan, idx) => {
                const imgSrc = highResMode ? scan.highResUrl : scan.url;
                const spreadDetected = isNaturalSpread(scan);
                return (
                  <div key={scan.pageNumber} className="w-full flex flex-col items-center space-y-1.5">
                    {spreadDetected && (
                      <div className="px-3 py-1 rounded-full bg-cyan-950/70 border border-cyan-400/50 text-cyan-200 text-[10px] font-mono font-bold uppercase tracking-wider flex items-center gap-1.5">
                        <Sparkles className="w-3 h-3 text-cyan-300" /> Double Spread — Page {scan.pageNumber} (Expanded)
                      </div>
                    )}
                    <img
                      src={imgSrc}
                      alt={`Blue Lock Page ${scan.pageNumber}`}
                      loading={idx < 3 ? 'eager' : 'lazy'}
                      referrerPolicy="no-referrer"
                      onLoad={(e) => handleImageMeasured(imgSrc, e.currentTarget)}
                      onClick={() => goToPage(idx)}
                      className={`h-auto bg-white rounded-sm shadow-2xl transition-all ${
                        spreadDetected
                          ? 'w-full max-w-[1400px] border-2 border-cyan-400/60 shadow-[0_0_40px_rgba(0,240,255,0.16)]'
                          : 'w-full max-w-3xl border border-slate-800'
                      }`}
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
        ) : !scanLoading && !showingNovel ? (
          /* Monochrome Ink Manga Storyboard Mode (McDonald's Collab / Fallback Script) */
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
                            SCENE NARRATION (ENGLISH ADAPTATION)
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
                    else if (prevChapterObj) openChapter(getChapterKey(prevChapterObj), 0);
                  }}
                  disabled={clampedPageIdx === 0 && !prevChapterObj}
                  className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-heading font-bold uppercase disabled:opacity-30 flex items-center gap-1.5 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  {clampedPageIdx === 0 && prevChapterObj
                    ? `Prev: ${prevChapterObj.displayNumber || prevChapterObj.number}`
                    : 'Previous Panel'}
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
                    } else if (nextChapterObj) {
                      if (!isRead) toggleRead(activeChapterKey);
                      openChapter(getChapterKey(nextChapterObj), 0);
                    } else if (!isRead) {
                      toggleRead(activeChapterKey);
                    }
                  }}
                  className="px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-heading font-bold uppercase flex items-center gap-1.5 cursor-pointer"
                >
                  {clampedPageIdx < activeChapter.pages.length - 1 ? (
                    <>
                      Next Panel <ChevronRight className="w-4 h-4" />
                    </>
                  ) : nextChapterObj ? (
                    <>
                      Next: {nextChapterObj.displayNumber || nextChapterObj.number} <ChevronRight className="w-4 h-4" />
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" /> Complete
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : (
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
              <Zap className="w-4 h-4" /> SYNOPSIS & STORY RECAP
            </h3>
            <p className="text-sm text-slate-200 leading-relaxed">{activeChapter.summary}</p>
            <div className="p-3 rounded-xl bg-slate-950 border border-amber-500/30 text-xs text-amber-200">
              <strong className="text-amber-400 font-mono uppercase">KEY HIGHLIGHT: </strong>
              {activeChapter.keyMoment}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl bg-slate-900/90 border border-slate-800 p-5 space-y-3">
            <h3 className="text-xs font-bold font-heading uppercase text-cyan-400 flex items-center gap-1.5">
              <Layers className="w-4 h-4" /> FEATURED CHARACTERS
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

  // =========================================================================
  // MANGA LIBRARY & SERIES HUB VIEW
  // =========================================================================
  return (
    <div className="space-y-6 animate-fade-in pb-12">
      {/* Series Collection Selector */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {MANGA_SERIES_CATALOG.map((series) => {
          const isSelected = activeSeries === series.id;
          return (
            <button
              key={series.id}
              onClick={() => setActiveSeries(series.id)}
              className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-1.5 ${
                isSelected
                  ? 'bg-gradient-to-br from-cyan-950/70 via-slate-900 to-slate-950 border-cyan-400 shadow-lg glow-cyan-sm'
                  : 'bg-slate-900/90 border-slate-800 hover:border-slate-600'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span
                  className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold uppercase"
                  style={{
                    backgroundColor: `${series.accent}22`,
                    color: series.accent,
                    border: `1px solid ${series.accent}55`,
                  }}
                >
                  {series.badge}
                </span>
                {series.hasLiveScans && (
                  <span className="text-[9px] font-mono text-emerald-400 uppercase">SCANS</span>
                )}
              </div>
              <div className="text-xs sm:text-sm font-black font-heading text-slate-100 leading-tight">
                {series.shortLabel}
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Series Hero Banner */}
      <div className="rounded-3xl bg-gradient-to-br from-slate-950 via-[#070f1d] to-slate-900 border border-cyan-500/40 p-6 md:p-8 shadow-2xl relative overflow-hidden">
        <div className="absolute -top-12 right-0 w-72 h-72 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-950 border border-cyan-500/40 text-cyan-300 text-xs font-mono font-bold uppercase">
              <Flame className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
              {activeSeriesMeta.badge} • {activeSeriesMeta.subtitle}
            </div>
            <h1 className="text-2xl sm:text-4xl font-black font-heading text-slate-100">
              {activeSeriesMeta.label} <span className="text-cyan-400 text-glow-cyan">VAULT</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {activeSeriesMeta.description}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3 shrink-0">
            <div className="flex flex-wrap items-center gap-2">
              {progress.has_saved_session && currentSeriesProgress.last_read_chapter && (
                <button
                  onClick={() =>
                    openChapter(
                      currentSeriesProgress.last_read_chapter,
                      currentSeriesProgress.last_read_page || 0
                    )
                  }
                  className="px-5 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 font-heading font-black text-xs uppercase tracking-wider flex items-center gap-2 glow-cyan cursor-pointer"
                >
                  <BookOpen className="w-4 h-4" />
                  Resume {currentSeriesProgress.last_read_chapter} • Page{' '}
                  {(currentSeriesProgress.last_read_page || 0) + 1}
                </button>
              )}
              {seriesChapters[0] && (
                <button
                  onClick={() => openChapter(getChapterKey(seriesChapters[0]), 0)}
                  className="px-5 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-heading font-black text-xs uppercase tracking-wider flex items-center gap-2 glow-cyan cursor-pointer"
                >
                  <BookOpen className="w-4 h-4" />
                  Read {seriesChapters[0].displayNumber || `Ch. ${seriesChapters[0].number}`}
                </button>
              )}
            </div>

            <div className="w-full sm:w-64 bg-slate-950/90 border border-slate-800 rounded-xl p-3">
              <div className="flex items-center justify-between text-[11px] font-mono mb-1.5">
                <span className="text-slate-400">
                  Progress:{' '}
                  <strong className="text-cyan-300">
                    {currentSeriesProgress.read_chapters.length}/{seriesChapters.length}
                  </strong>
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

      {/* Search, Jump to Chapter & Quick Filter */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-6 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={`Search ${activeSeriesMeta.shortLabel} chapter, character, or moment...`}
            className="w-full bg-slate-900 border border-slate-800 focus:border-cyan-400 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none"
          />
        </div>

        <form onSubmit={handleJumpChapter} className="md:col-span-3 flex gap-2">
          <input
            type="text"
            value={jumpInput}
            onChange={(e) => setJumpInput(e.target.value)}
            placeholder={
              activeSeries === 'episode-nagi'
                ? 'Jump (e.g. 22.5, 36)'
                : `Jump (1-${seriesChapters.length})`
            }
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

      {/* Main Series Arc Filter Tabs */}
      {activeSeries === 'main' && (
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
      )}

      {/* Light Novels Volume Filter Tabs */}
      {activeSeries === 'light-novels' && (
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setSelectedNovelVolume('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-all cursor-pointer ${
              selectedNovelVolume === 'all'
                ? 'bg-amber-400 text-slate-950 font-bold'
                : 'bg-slate-900 text-slate-400 border border-slate-800 hover:border-slate-700'
            }`}
          >
            All 4 Volumes (12 Chapters)
          </button>
          {[
            { v: 1, label: 'Vol. 1: Isagi, Nagi & Bachira' },
            { v: 2, label: 'Vol. 2: Chigiri, Reo & Rin' },
            { v: 3, label: 'Vol. 3: Niko, Kunigami & Hiori' },
            { v: 4, label: 'Vol. 4: Aryu, Barou & Yukimiya' },
          ].map((vol) => (
            <button
              key={vol.v}
              onClick={() => setSelectedNovelVolume(vol.v)}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-all cursor-pointer ${
                selectedNovelVolume === vol.v
                  ? 'bg-amber-400 text-slate-950 font-bold'
                  : 'bg-slate-900 text-slate-400 border border-slate-800 hover:border-slate-700'
              }`}
            >
              {vol.label}
            </button>
          ))}
        </div>
      )}

      {/* Chapters Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {paginatedChapters.map((ch) => {
          const chKey = getChapterKey(ch);
          const isRead = readSet.has(chKey);
          const isBookmarked = bookmarkSet.has(chKey);
          const isLatest = ch === seriesChapters[0];
          const isLastRead =
            Boolean(progress.has_saved_session) && currentSeriesProgress.last_read_chapter === chKey;
          const urls = getChapterReaderUrls(ch.number);

          return (
            <div
              key={`${activeSeries}-${chKey}`}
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
                      {ch.displayNumber || `CH. ${ch.number}`}
                    </span>
                    {isLastRead && (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-[9px] font-mono font-bold uppercase">
                        LAST READ • P{(currentSeriesProgress.last_read_page || 0) + 1}
                      </span>
                    )}
                    <span className="text-[10px] font-mono text-slate-400 uppercase truncate max-w-[140px]">
                      {ch.releaseTag}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => toggleRead(chKey)}
                      className={`p-1 rounded transition-colors cursor-pointer ${
                        isRead ? 'text-emerald-400' : 'text-slate-600 hover:text-emerald-400'
                      }`}
                      title={isRead ? 'Marked as Read' : 'Mark as Read'}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => toggleBookmark(chKey)}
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
                  onClick={() => openChapter(chKey, isLastRead ? currentSeriesProgress.last_read_page || 0 : 0)}
                  className="flex-1 py-2 px-3 rounded-xl bg-cyan-500/15 hover:bg-cyan-500 text-cyan-300 hover:text-slate-950 border border-cyan-500/40 font-heading font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  {isLastRead
                    ? 'Resume'
                    : ch.novelSections?.length
                    ? 'Read Novel / Manga'
                    : 'Read In-App'}
                </button>
                <a
                  href={ch.externalReaderUrl || activeSeriesMeta.externalUrl || urls.onlineSearch}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2 px-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-cyan-300 text-xs font-mono flex items-center gap-1 transition-colors"
                  title="Open source info"
                >
                  Source <ExternalLink className="w-3 h-3" />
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
            Page <strong className="text-cyan-400">{currentCatalogPage}</strong> of {totalPages} (
            {filteredChapters.length} entries)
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
