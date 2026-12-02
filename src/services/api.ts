import { Player, UserNote, UserLineup, UserTierList, SiteConfig, UserLike, MangaProgress, MangaChapterPagesResponse } from '../types.ts';
import { PLAYERS_SEED, INITIAL_SITE_CONFIG, INITIAL_PUBLIC_TIER_LISTS, INITIAL_USER_LINEUPS } from '../data/seedData.ts';
import { LATEST_MANGA_CHAPTER } from '../data/mangaChapters.ts';

const API_BASE = '/api';

let inMemoryAuthToken: string | null = null;

export function setInMemoryAuthToken(token: string | null) {
  inMemoryAuthToken = token;
}

export function apiFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set('X-Requested-With', 'XMLHttpRequest');
  if (inMemoryAuthToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${inMemoryAuthToken}`);
  }
  return fetch(url, {
    ...init,
    credentials: 'include',
    headers,
  });
}

export const api = {
  // Players
  async getPlayers(): Promise<Player[]> {
    try {
      const res = await fetch(`${API_BASE}/players`);
      if (!res.ok) throw new Error('Failed to fetch players');
      const data = await res.json();
      return data.data;
    } catch (e) {
      console.warn('API error fetching players, using seed fallback:', e);
      return PLAYERS_SEED;
    }
  },

  async getPlayerById(id: string): Promise<Player | null> {
    try {
      const res = await fetch(`${API_BASE}/players/${id}`);
      if (!res.ok) throw new Error('Player not found');
      const data = await res.json();
      return data.data;
    } catch {
      return PLAYERS_SEED.find((p) => p.id === id) || null;
    }
  },

  async togglePlayerLike(id: string, userId?: string): Promise<{ liked: boolean; like_count: number }> {
    try {
      const res = await fetch(`${API_BASE}/players/${id}/like`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId }),
      });
      const data = await res.json();
      return { liked: data.liked, like_count: data.like_count };
    } catch {
      return { liked: true, like_count: 999 };
    }
  },

  // Notes
  async getNotes(playerId?: string, userId?: string): Promise<UserNote[]> {
    try {
      const params = new URLSearchParams();
      if (playerId) params.append('player_id', playerId);
      if (userId) params.append('user_id', userId);
      const res = await fetch(`${API_BASE}/notes?${params.toString()}`);
      const data = await res.json();
      return data.data || [];
    } catch {
      return [];
    }
  },

  async createNote(data: { player_id: string; note: string; user_id: string; username: string }): Promise<UserNote> {
    const res = await apiFetch(`${API_BASE}/notes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const result = await res.json();
    if (!result.success) throw new Error(result.message || 'Failed to create note');
    return result.data;
  },

  async updateNote(id: string, noteText: string): Promise<UserNote> {
    const res = await apiFetch(`${API_BASE}/notes/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ note: noteText }),
    });
    const result = await res.json();
    if (!result.success) throw new Error(result.message || 'Failed to update note');
    return result.data;
  },

  async deleteNote(id: string): Promise<boolean> {
    const res = await apiFetch(`${API_BASE}/notes/${id}`, {
      method: 'DELETE',
    });
    const result = await res.json();
    return result.success;
  },

  // Lineups
  async getLineups(userId?: string): Promise<UserLineup[]> {
    try {
      const params = new URLSearchParams();
      if (userId) params.append('user_id', userId);
      const res = await apiFetch(`${API_BASE}/lineups?${params.toString()}`);
      const data = await res.json();
      return data.data || [];
    } catch {
      return INITIAL_USER_LINEUPS;
    }
  },

  async saveLineup(lineupData: {
    title: string;
    formation: string;
    player_ids: string[];
    user_id: string;
    username: string;
    total_overall: number;
    chemistry_score: number;
  }): Promise<UserLineup> {
    const res = await apiFetch(`${API_BASE}/lineups`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(lineupData),
    });
    const result = await res.json();
    if (!result.success) throw new Error(result.message || 'Failed to save lineup');
    return result.data;
  },

  async deleteLineup(id: string): Promise<boolean> {
    const res = await apiFetch(`${API_BASE}/lineups/${id}`, { method: 'DELETE' });
    const result = await res.json();
    return result.success;
  },

  // Tier Lists
  async getTierLists(): Promise<UserTierList[]> {
    try {
      const res = await fetch(`${API_BASE}/tier-lists`);
      const data = await res.json();
      return data.data || [];
    } catch {
      return INITIAL_PUBLIC_TIER_LISTS;
    }
  },

  async getTierListById(id: string): Promise<UserTierList | null> {
    try {
      const res = await fetch(`${API_BASE}/tier-lists/${id}`);
      const data = await res.json();
      return data.data || null;
    } catch {
      return INITIAL_PUBLIC_TIER_LISTS.find((t) => t.id === id) || null;
    }
  },

  async saveTierList(tierListData: {
    title: string;
    tiers: Record<string, string[]>;
    tier_meta?: { label: string; color: string }[];
    user_id: string;
    username: string;
    is_public: boolean;
  }): Promise<UserTierList> {
    const res = await apiFetch(`${API_BASE}/tier-lists`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(tierListData),
    });
    const result = await res.json();
    if (!result.success) throw new Error(result.message || 'Failed to save tier list');
    return result.data;
  },

  async incrementTierListView(id: string): Promise<number> {
    try {
      const res = await apiFetch(`${API_BASE}/tier-lists/${id}/view`, { method: 'POST' });
      const data = await res.json();
      return data.view_count;
    } catch {
      return 0;
    }
  },

  async toggleTierListLike(id: string, userId?: string): Promise<{ liked: boolean; like_count: number }> {
    try {
      const res = await apiFetch(`${API_BASE}/tier-lists/${id}/like`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId }),
      });
      const data = await res.json();
      return { liked: data.liked, like_count: data.like_count };
    } catch {
      return { liked: true, like_count: 1 };
    }
  },

  async deleteTierList(id: string): Promise<boolean> {
    const res = await apiFetch(`${API_BASE}/tier-lists/${id}`, { method: 'DELETE' });
    const result = await res.json();
    return result.success;
  },

  // Site Config
  async getSiteConfig(): Promise<SiteConfig> {
    try {
      const res = await fetch(`${API_BASE}/config`);
      const data = await res.json();
      return data.data || INITIAL_SITE_CONFIG;
    } catch {
      return INITIAL_SITE_CONFIG;
    }
  },

  async updateSiteConfig(data: Partial<SiteConfig>): Promise<SiteConfig> {
    const res = await fetch(`${API_BASE}/config`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const result = await res.json();
    return result.data;
  },

  // Likes
  async getUserLikes(userId?: string): Promise<UserLike[]> {
    try {
      const params = userId ? `?user_id=${userId}` : '';
      const res = await fetch(`${API_BASE}/likes${params}`);
      const data = await res.json();
      return data.data || [];
    } catch {
      return [];
    }
  },

  // Manga Reading Progress
  getCachedMangaProgress(userId: string = 'guest'): MangaProgress | null {
    try {
      const raw = localStorage.getItem(`bl_manga_progress_${userId}`);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as MangaProgress;
      if (parsed && typeof parsed.last_read_chapter === 'number') {
        return parsed;
      }
    } catch {
      // ignore invalid cache
    }
    return null;
  },

  async getMangaProgress(userId?: string): Promise<MangaProgress> {
    const uid = userId || 'guest';
    const localCached = this.getCachedMangaProgress(uid);
    try {
      const params = `?user_id=${encodeURIComponent(uid)}`;
      const res = await apiFetch(`${API_BASE}/manga-progress${params}`);
      const data = await res.json();
      if (data.success && data.data) {
        const serverProgress = data.data as MangaProgress;
        if (serverProgress.has_saved_session) {
          try {
            localStorage.setItem(`bl_manga_progress_${uid}`, JSON.stringify(serverProgress));
          } catch {
            // ignore quota errors
          }
          return serverProgress;
        }
        if (localCached?.has_saved_session) {
          return localCached;
        }
        return serverProgress;
      }
    } catch {
      // fallback below
    }
    return (
      localCached || {
        user_id: uid,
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
  },

  async saveMangaProgress(progress: Omit<MangaProgress, 'updated_at'>): Promise<MangaProgress> {
    const uid = progress.user_id || 'guest';
    const optimistic: MangaProgress = {
      ...progress,
      has_saved_session: progress.has_saved_session ?? true,
      updated_at: new Date().toISOString(),
    };
    try {
      localStorage.setItem(`bl_manga_progress_${uid}`, JSON.stringify(optimistic));
    } catch {
      // ignore quota errors
    }
    const res = await apiFetch(`${API_BASE}/manga-progress`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(optimistic),
    });
    const result = await res.json();
    if (result.success && result.data) {
      try {
        localStorage.setItem(`bl_manga_progress_${uid}`, JSON.stringify(result.data));
      } catch {
        // ignore quota errors
      }
      return result.data;
    }
    return optimistic;
  },

  async getMangaSeriesChapterPages(
    seriesId: string,
    chKey: string,
    releaseId?: string
  ): Promise<MangaChapterPagesResponse> {
    const params = releaseId ? `?releaseId=${encodeURIComponent(releaseId)}` : '';
    const res = await fetch(
      `${API_BASE}/manga/series/${encodeURIComponent(seriesId)}/chapter/${encodeURIComponent(chKey)}/pages${params}`
    );
    const result = await res.json();
    if (!result.success || !result.data) {
      throw new Error(result.message || 'Failed to load manga pages');
    }
    return result.data as MangaChapterPagesResponse;
  },

  async getMangaChapterPages(
    chapterNumber: number,
    releaseId?: string
  ): Promise<MangaChapterPagesResponse> {
    return this.getMangaSeriesChapterPages('main', String(chapterNumber), releaseId);
  },
};

