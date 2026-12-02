export type EyeType = 'Metavision' | 'Predator Eye' | 'Destroyer Eye' | 'None';
export type RankTier = 'S+' | 'S' | 'A' | 'B' | 'C';
export type PlayerPosition = 'ST' | 'RW' | 'LW' | 'CAM' | 'CM' | 'CDM' | 'CB' | 'RB' | 'LB' | 'GK';

export interface PlayerStats {
  offense: number;
  shoot: number;
  dribble: number;
  pass: number;
  defense: number;
  speed: number;
  adaptability: number;
}

export interface PlayerPsychology {
  ego_type: string;
  flow_trigger: string;
  core_philosophy: string;
  analysis: string;
}

export interface Player {
  id: string;
  name: string;
  japanese_name: string;
  team: string;
  position: PlayerPosition;
  rank_tier: RankTier;
  overall_rating: number;
  primary_eye_type: EyeType;
  primary_weapon: string;
  weapon_description: string;
  stats: PlayerStats;
  stats_awakened: PlayerStats | null;
  zero_state_description: string;
  portrait: string;
  portrait_color: string;
  quote: string;
  psychology_profile: PlayerPsychology;
  is_spoiler: boolean;
  like_count: number;
  jersey_number?: number;
  height_cm?: number;
  age?: number;
}

export interface User {
  id: string;
  username: string;
  email: string;
  phone?: string;
  avatar: string;
  role: 'egoist' | 'coach' | 'scout';
  created_at: string;
}

export interface QuickLoginAccount {
  id: string;
  username: string;
  email?: string;
  avatar: string;
  role: 'egoist' | 'coach' | 'scout';
  hasQuickCookie?: boolean;
  lastUsedAt: string;
}

export interface UserNote {
  id: string;
  user_id: string;
  username: string;
  player_id: string;
  note: string;
  created_at: string;
  updated_at: string;
}

export interface UserLineup {
  id: string;
  user_id: string;
  username: string;
  title: string;
  formation: '4-3-3' | '4-4-2' | '3-5-2' | '4-2-3-1';
  player_ids: string[];
  total_overall: number;
  chemistry_score: number;
  created_at: string;
}

export interface TierMetaItem {
  label: string;
  color: string;
}

export interface UserTierList {
  id: string;
  user_id: string;
  username: string;
  title: string;
  tiers: Record<string, string[]>;
  tier_meta?: TierMetaItem[];
  is_public: boolean;
  view_count: number;
  like_count: number;
  created_at: string;
}

export interface SiteConfig {
  next_chapter_release: string;
  chapter_number: number;
  current_chapter?: number;
  arc_name: string;
  announcement?: string;
}

export type MangaSeriesId =
  | 'main'
  | 'episode-nagi'
  | 'light-novels'
  | 'full-color'
  | 'exhibitions'
  | 'mcdonalds-collab';

export interface MangaSeriesProgress {
  read_chapters: string[];
  bookmarked_chapters: string[];
  last_read_chapter: string;
  last_read_page: number;
}

export interface MangaProgress {
  user_id: string;
  read_chapters: number[];
  bookmarked_chapters: number[];
  last_read_chapter: number;
  last_read_page?: number;
  reader_mode?: 'page' | 'scroll';
  has_saved_session?: boolean;
  active_series?: MangaSeriesId;
  series_progress?: Partial<Record<MangaSeriesId, MangaSeriesProgress>>;
  updated_at: string;
}

export interface UserLike {
  user_id: string;
  target_id: string;
  target_type: 'player' | 'tier_list';
}

export interface MangaChapterRelease {
  id: string;
  chapter: string;
  language: string;
  title?: string;
  pages: number;
  groupName?: string;
  publishedAt?: string;
}

export interface MangaScanPage {
  pageNumber: number;
  url: string;
  highResUrl: string;
  sourceLabel?: string;
}

export interface MangaChapterPagesResponse {
  seriesId?: string;
  chapterKey?: string;
  chapterNumber: number;
  hasRealPanels: boolean;
  selectedRelease: MangaChapterRelease | null;
  availableReleases: MangaChapterRelease[];
  officialExternalUrl: string | null;
  pages: MangaScanPage[];
  localEnglishPreviewUrl?: string | null;
}

