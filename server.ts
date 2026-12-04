import express from 'express';
import { createServer } from 'node:http';
import crypto from 'node:crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { PLAYERS_SEED, INITIAL_SITE_CONFIG, INITIAL_PUBLIC_TIER_LISTS, INITIAL_USER_LINEUPS } from './src/data/seedData.ts';
import { LATEST_MANGA_CHAPTER } from './src/data/mangaChapters.ts';
import {
  Player,
  UserNote,
  UserLineup,
  UserTierList,
  SiteConfig,
  User,
  UserLike,
  MangaProgress,
  MangaChapterRelease,
  MangaScanPage,
  MangaChapterPagesResponse,
} from './src/types.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set('trust proxy', 1);
const httpServer = createServer(app);
const port = parseInt(process.env.PORT || '5000', 10);
const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const SESSION_COOKIE_NAME = 'bl_session';
const QUICK_COOKIE_NAME = 'bl_quick_tokens';
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

interface ServerUser extends User {
  password?: string;
  quick_token_hashes?: string[];
}

interface StoredSession {
  tokenHash: string;
  userId: string;
  createdAt: string;
  expiresAt: number;
}

interface QuickCookieEntry {
  userId: string;
  token: string;
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function hashPassword(rawPassword: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(rawPassword, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

function verifyPassword(rawPassword: string, stored: string): boolean {
  if (!stored) return false;
  if (stored.startsWith('scrypt$')) {
    const parts = stored.split('$');
    if (parts.length !== 3) return false;
    const [, salt, expectedHex] = parts;
    const actualBuf = crypto.scryptSync(rawPassword, salt, 64);
    const expectedBuf = Buffer.from(expectedHex, 'hex');
    return actualBuf.length === expectedBuf.length && crypto.timingSafeEqual(actualBuf, expectedBuf);
  }
  const actualBuf = Buffer.from(rawPassword, 'utf8');
  const expectedBuf = Buffer.from(stored, 'utf8');
  return actualBuf.length === expectedBuf.length && crypto.timingSafeEqual(actualBuf, expectedBuf);
}

function sanitizeUser(user: ServerUser): User {
  const { password: _p, quick_token_hashes: _q, ...safeUser } = user;
  return safeUser;
}

function isHttpsRequest(req: express.Request): boolean {
  if (req.secure) return true;
  const proto = req.headers['x-forwarded-proto'];
  if (typeof proto === 'string') {
    return proto.split(',')[0].trim().toLowerCase() === 'https';
  }
  return false;
}

function parseCookies(req: express.Request): Record<string, string> {
  const header = req.headers.cookie;
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const rawVal = part.slice(idx + 1).trim();
    try {
      out[key] = decodeURIComponent(rawVal);
    } catch {
      out[key] = rawVal;
    }
  }
  return out;
}

function appendCookie(
  res: express.Response,
  req: express.Request,
  name: string,
  value: string,
  maxAgeSeconds: number
) {
  const secure = isHttpsRequest(req);
  const attrs = secure
    ? `Path=/; Max-Age=${maxAgeSeconds}; HttpOnly; Secure; SameSite=None; Partitioned`
    : `Path=/; Max-Age=${maxAgeSeconds}; HttpOnly; SameSite=Lax`;
  res.append('Set-Cookie', `${name}=${encodeURIComponent(value)}; ${attrs}`);
}

function clearCookie(res: express.Response, req: express.Request, name: string) {
  appendCookie(res, req, name, '', 0);
}

function verifyTrustedOrigin(req: express.Request): boolean {
  if (req.headers['x-requested-with'] === 'XMLHttpRequest') return true;
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) return true;
  const host = (req.headers['x-forwarded-host'] || req.headers.host || '').toString().split(',')[0].trim();
  const origin = req.headers.origin || req.headers.referer;
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

app.use(express.json());

// In-Memory Database State
interface DBState {
  players: Player[];
  notes: UserNote[];
  lineups: UserLineup[];
  tierLists: UserTierList[];
  config: SiteConfig;
  users: ServerUser[];
  sessions: StoredSession[];
  likes: UserLike[];
  mangaProgress: MangaProgress[];
}

function initDB(): DBState {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  if (fs.existsSync(DB_FILE)) {
    try {
      const content = fs.readFileSync(DB_FILE, 'utf-8');
      const parsed = JSON.parse(content) as Partial<DBState>;
      const existingMap = new Map((parsed.players || []).map((p) => [p.id, p]));
      const mergedPlayers = PLAYERS_SEED.map((seedPlayer) => {
        const existing = existingMap.get(seedPlayer.id);
        const portraitPath = seedPlayer.portrait || `/portraits/${seedPlayer.id}.png`;
        if (existing) {
          return {
            ...seedPlayer,
            portrait: portraitPath,
            like_count: Math.max(seedPlayer.like_count, existing.like_count || 0),
          };
        }
        return {
          ...seedPlayer,
          portrait: portraitPath,
        };
      });

      const storedConfig = parsed.config;
      const shouldUpgradeConfig =
        !storedConfig ||
        (storedConfig.chapter_number || 0) < INITIAL_SITE_CONFIG.chapter_number ||
        (storedConfig.current_chapter || 0) < (INITIAL_SITE_CONFIG.current_chapter || 0) ||
        Boolean(storedConfig.announcement?.includes('Part 2 drops Dec 1'));

      const rawUsers: ServerUser[] = parsed.users?.length
        ? (parsed.users as ServerUser[])
        : [
            {
              id: 'user-demo-egoist',
              username: 'Isagi_Egoist',
              email: 'egoist@bluelock.jp',
              avatar: '',
              role: 'egoist',
              created_at: new Date().toISOString(),
            },
          ];

      // Upgrade any legacy plaintext passwords to scrypt hashes on load
      const migratedUsers: ServerUser[] = rawUsers
        .filter((u) => !u.username.startsWith('test_'))
        .map((u) => {
          if (u.password && !u.password.startsWith('scrypt$')) {
            return { ...u, password: hashPassword(u.password) };
          }
          return u;
        });

      const now = Date.now();
      const validSessions = (parsed.sessions || []).filter((s) => s.expiresAt > now);

      const seededLineupsMap = new Map(INITIAL_USER_LINEUPS.map((l) => [l.id, l]));
      const existingLineups = parsed.lineups || INITIAL_USER_LINEUPS;
      const mergedLineups: UserLineup[] = existingLineups.map((l) => {
        const seeded = seededLineupsMap.get(l.id);
        return seeded ? { ...l, ...seeded } : l;
      });
      for (const seeded of INITIAL_USER_LINEUPS) {
        if (!mergedLineups.some((l) => l.id === seeded.id)) {
          mergedLineups.push(seeded);
        }
      }

      const seededTierListMap = new Map(INITIAL_PUBLIC_TIER_LISTS.map((t) => [t.id, t]));
      const existingTierLists = parsed.tierLists || INITIAL_PUBLIC_TIER_LISTS;
      const mergedTierLists: UserTierList[] = existingTierLists.map((t) => {
        const seeded = seededTierListMap.get(t.id);
        return seeded
          ? {
              ...seeded,
              view_count: Math.max(seeded.view_count, t.view_count || 0),
              like_count: Math.max(seeded.like_count, t.like_count || 0),
            }
          : t;
      });
      for (const seeded of INITIAL_PUBLIC_TIER_LISTS) {
        if (!mergedTierLists.some((t) => t.id === seeded.id)) {
          mergedTierLists.push(seeded);
        }
      }

      const hydratedState: DBState = {
        players: mergedPlayers.length ? mergedPlayers : PLAYERS_SEED,
        notes: parsed.notes || [],
        lineups: mergedLineups,
        tierLists: mergedTierLists,
        config: shouldUpgradeConfig ? INITIAL_SITE_CONFIG : storedConfig,
        users: migratedUsers,
        sessions: validSessions,
        likes: parsed.likes || [],
        mangaProgress: parsed.mangaProgress || [],
      };
      saveDB(hydratedState);
      return hydratedState;
    } catch (e) {
      console.error('Error loading db.json, falling back to seed data:', e);
    }
  }

  const initial: DBState = {
    players: PLAYERS_SEED,
    notes: [
      {
        id: 'note-sample-1',
        user_id: 'user-demo-egoist',
        username: 'Isagi_Egoist',
        player_id: 'michael-kaiser',
        note: 'Watch Kaiser’s off-ball positioning. When he tilts his hip, the Kaiser Impact fires in under 0.4s. Do not contest directly; cut off Ness’s passing lane first.',
        created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
        updated_at: new Date(Date.now() - 86400000 * 2).toISOString(),
      },
      {
        id: 'note-sample-2',
        user_id: 'user-demo-egoist',
        username: 'Isagi_Egoist',
        player_id: 'shoei-barou',
        note: 'Barou will always fake the chop dribble twice before cutting. Give him 1 meter of space to tempt the shot, then let the center-back slide in from the blind spot.',
        created_at: new Date(Date.now() - 86400000).toISOString(),
        updated_at: new Date(Date.now() - 86400000).toISOString(),
      },
    ],
    lineups: INITIAL_USER_LINEUPS,
    tierLists: INITIAL_PUBLIC_TIER_LISTS,
    config: INITIAL_SITE_CONFIG,
    users: [
      {
        id: 'user-demo-egoist',
        username: 'Isagi_Egoist',
        email: 'egoist@bluelock.jp',
        avatar: '',
        role: 'egoist',
        created_at: new Date().toISOString(),
      },
    ],
    sessions: [],
    likes: [
      { user_id: 'user-demo-egoist', target_id: 'isagi-yoichi', target_type: 'player' },
    ],
    mangaProgress: [],
  };

  saveDB(initial);
  return initial;
}

let db = initDB();

function saveDB(state: DBState = db) {
  try {
    const tempPath = `${DB_FILE}.tmp`;
    fs.writeFileSync(tempPath, JSON.stringify(state, null, 2), 'utf-8');
    fs.renameSync(tempPath, DB_FILE);
  } catch (err) {
    console.error('Failed to save db.json:', err);
  }
}

// REST API ROUTES

// 1. Players
app.get('/api/players', (_req, res) => {
  res.json({ success: true, data: db.players });
});

app.get('/api/players/:id', (req, res) => {
  const player = db.players.find((p) => p.id === req.params.id);
  if (!player) {
    return res.status(404).json({ success: false, message: 'Player not found' });
  }
  res.json({ success: true, data: player });
});

// Like player
app.post('/api/players/:id/like', (req, res) => {
  const { id } = req.params;
  const { userId } = req.body;
  const uid = userId || 'anonymous';

  const player = db.players.find((p) => p.id === id);
  if (!player) {
    return res.status(404).json({ success: false, message: 'Player not found' });
  }

  const existingIndex = db.likes.findIndex(
    (l) => l.target_id === id && l.target_type === 'player' && l.user_id === uid
  );

  let liked = false;
  if (existingIndex >= 0) {
    // unlike
    db.likes.splice(existingIndex, 1);
    player.like_count = Math.max(0, (player.like_count || 1) - 1);
    liked = false;
  } else {
    // like
    db.likes.push({ user_id: uid, target_id: id, target_type: 'player' });
    player.like_count = (player.like_count || 0) + 1;
    liked = true;
  }

  saveDB();
  res.json({ success: true, liked, like_count: player.like_count });
});

// Auth & Session Helpers
function getRequestSessionToken(req: express.Request): string | null {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return bearer;
  }
  const cookies = parseCookies(req);
  return cookies[SESSION_COOKIE_NAME] || null;
}

function getAuthenticatedUser(req: express.Request): ServerUser | null {
  const token = getRequestSessionToken(req);
  if (!token) return null;
  const tokenHash = sha256Hex(token);
  const now = Date.now();
  const session = db.sessions.find((s) => s.tokenHash === tokenHash && s.expiresAt > now);
  if (!session) return null;
  return db.users.find((u) => u.id === session.userId) || null;
}

function createSessionForUser(userId: string): string {
  const token = crypto.randomBytes(32).toString('hex');
  const now = Date.now();
  db.sessions = db.sessions.filter((s) => s.expiresAt > now).slice(-200);
  db.sessions.push({
    tokenHash: sha256Hex(token),
    userId,
    createdAt: new Date(now).toISOString(),
    expiresAt: now + SESSION_TTL_MS,
  });
  return token;
}

function issueQuickTokenForUser(user: ServerUser): string {
  const token = crypto.randomBytes(32).toString('hex');
  const hash = sha256Hex(token);
  const existing = Array.isArray(user.quick_token_hashes) ? user.quick_token_hashes : [];
  user.quick_token_hashes = [hash, ...existing].slice(0, 5);
  return token;
}

function readQuickCookieEntries(req: express.Request): QuickCookieEntry[] {
  const cookies = parseCookies(req);
  const raw = cookies[QUICK_COOKIE_NAME];
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is QuickCookieEntry =>
        Boolean(item && typeof item.userId === 'string' && typeof item.token === 'string')
    );
  } catch {
    return [];
  }
}

function saveQuickCookieEntry(
  res: express.Response,
  req: express.Request,
  userId: string,
  token: string
) {
  const existing = readQuickCookieEntries(req).filter((e) => e.userId !== userId);
  const next = [{ userId, token }, ...existing].slice(0, 6);
  appendCookie(res, req, QUICK_COOKIE_NAME, JSON.stringify(next), Math.floor(SESSION_TTL_MS / 1000));
}

function removeQuickCookieEntry(res: express.Response, req: express.Request, userId: string) {
  const existing = readQuickCookieEntries(req).filter((e) => e.userId !== userId);
  if (existing.length === 0) {
    clearCookie(res, req, QUICK_COOKIE_NAME);
  } else {
    appendCookie(res, req, QUICK_COOKIE_NAME, JSON.stringify(existing), Math.floor(SESSION_TTL_MS / 1000));
  }
}

function verifyQuickTokenMatch(user: ServerUser, token: string): boolean {
  if (!token || !Array.isArray(user.quick_token_hashes) || user.quick_token_hashes.length === 0) {
    return false;
  }
  const candidateHash = sha256Hex(token);
  const candidateBuf = Buffer.from(candidateHash, 'utf8');
  return user.quick_token_hashes.some((storedHash) => {
    const storedBuf = Buffer.from(storedHash, 'utf8');
    return storedBuf.length === candidateBuf.length && crypto.timingSafeEqual(storedBuf, candidateBuf);
  });
}

function getRememberedAccountsFromCookie(req: express.Request) {
  const entries = readQuickCookieEntries(req);
  const accounts: {
    id: string;
    username: string;
    email?: string;
    avatar: string;
    role: 'egoist' | 'coach' | 'scout';
    hasQuickCookie: boolean;
    lastUsedAt: string;
  }[] = [];

  for (const entry of entries) {
    const user = db.users.find((u) => u.id === entry.userId);
    if (!user) continue;
    if (!verifyQuickTokenMatch(user, entry.token)) continue;
    accounts.push({
      id: user.id,
      username: user.username,
      email: user.email || undefined,
      avatar: user.avatar,
      role: user.role,
      hasQuickCookie: true,
      lastUsedAt: new Date().toISOString(),
    });
  }
  return accounts;
}

// 2. User Notes (Full CRUD)
app.get('/api/notes', (req, res) => {
  const { player_id, user_id } = req.query;
  let filtered = db.notes;
  if (player_id) {
    filtered = filtered.filter((n) => n.player_id === player_id);
  }
  if (user_id) {
    filtered = filtered.filter((n) => n.user_id === user_id);
  }
  res.json({ success: true, data: filtered });
});

app.post('/api/notes', (req, res) => {
  if (!verifyTrustedOrigin(req)) {
    return res.status(403).json({ success: false, message: 'Forbidden origin' });
  }
  const authUser = getAuthenticatedUser(req);
  if (!authUser) {
    return res.status(401).json({ success: false, message: 'Please sign in to save tactical notes.' });
  }

  const { player_id, note } = req.body;
  if (!player_id || !note?.trim()) {
    return res.status(400).json({ success: false, message: 'Player ID and note text are required' });
  }

  const newNote: UserNote = {
    id: `note-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    player_id,
    user_id: authUser.id,
    username: authUser.username,
    note: note.trim(),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  db.notes.unshift(newNote);
  saveDB();
  res.status(201).json({ success: true, data: newNote });
});

app.put('/api/notes/:id', (req, res) => {
  if (!verifyTrustedOrigin(req)) {
    return res.status(403).json({ success: false, message: 'Forbidden origin' });
  }
  const authUser = getAuthenticatedUser(req);
  if (!authUser) {
    return res.status(401).json({ success: false, message: 'Authentication required' });
  }

  const { id } = req.params;
  const { note } = req.body;

  const targetNote = db.notes.find((n) => n.id === id);
  if (!targetNote) {
    return res.status(404).json({ success: false, message: 'Note not found' });
  }
  if (targetNote.user_id !== authUser.id) {
    return res.status(403).json({ success: false, message: 'You can only edit your own notes.' });
  }

  if (!note?.trim()) {
    return res.status(400).json({ success: false, message: 'Note text cannot be empty' });
  }

  targetNote.note = note.trim();
  targetNote.updated_at = new Date().toISOString();
  saveDB();

  res.json({ success: true, data: targetNote });
});

app.delete('/api/notes/:id', (req, res) => {
  if (!verifyTrustedOrigin(req)) {
    return res.status(403).json({ success: false, message: 'Forbidden origin' });
  }
  const authUser = getAuthenticatedUser(req);
  if (!authUser) {
    return res.status(401).json({ success: false, message: 'Authentication required' });
  }

  const { id } = req.params;
  const index = db.notes.findIndex((n) => n.id === id);
  if (index === -1) {
    return res.status(404).json({ success: false, message: 'Note not found' });
  }
  if (db.notes[index].user_id !== authUser.id) {
    return res.status(403).json({ success: false, message: 'You can only delete your own notes.' });
  }

  db.notes.splice(index, 1);
  saveDB();
  res.json({ success: true, message: 'Note deleted successfully' });
});

// 3. User Lineups (CRUD)
app.get('/api/lineups', (req, res) => {
  const { user_id } = req.query;
  let result = db.lineups;
  if (user_id) {
    result = result.filter((l) => l.user_id === user_id);
  }
  res.json({ success: true, data: result });
});

app.post('/api/lineups', (req, res) => {
  if (!verifyTrustedOrigin(req)) {
    return res.status(403).json({ success: false, message: 'Forbidden origin' });
  }
  const authUser = getAuthenticatedUser(req);
  if (!authUser) {
    return res.status(401).json({ success: false, message: 'Please sign in to save a squad lineup.' });
  }

  const { title, formation, player_ids, total_overall, chemistry_score } = req.body;
  if (!title || !formation || !Array.isArray(player_ids) || player_ids.length !== 11) {
    return res.status(400).json({
      success: false,
      message: 'Lineup must contain a title, formation, and exactly 11 unique players.',
    });
  }

  // Check unique players
  const uniqueCount = new Set(player_ids).size;
  if (uniqueCount !== 11) {
    return res.status(400).json({
      success: false,
      message: 'All 11 positions must be filled by unique players (no duplicates allowed).',
    });
  }

  const newLineup: UserLineup = {
    id: `lineup-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    user_id: authUser.id,
    username: authUser.username,
    title: title.trim(),
    formation,
    player_ids,
    total_overall: Number(total_overall) || 90,
    chemistry_score: Number(chemistry_score) || 80,
    created_at: new Date().toISOString(),
  };

  db.lineups.unshift(newLineup);
  saveDB();
  res.status(201).json({ success: true, data: newLineup });
});

app.delete('/api/lineups/:id', (req, res) => {
  if (!verifyTrustedOrigin(req)) {
    return res.status(403).json({ success: false, message: 'Forbidden origin' });
  }
  const authUser = getAuthenticatedUser(req);
  if (!authUser) {
    return res.status(401).json({ success: false, message: 'Authentication required' });
  }

  const { id } = req.params;
  const index = db.lineups.findIndex((l) => l.id === id);
  if (index === -1) {
    return res.status(404).json({ success: false, message: 'Lineup not found' });
  }
  if (db.lineups[index].user_id !== authUser.id) {
    return res.status(403).json({ success: false, message: 'You can only delete your own lineups.' });
  }
  db.lineups.splice(index, 1);
  saveDB();
  res.json({ success: true, message: 'Lineup deleted' });
});

// 4. Tier Lists (CRUD & Public views)
app.get('/api/tier-lists', (_req, res) => {
  res.json({ success: true, data: db.tierLists });
});

app.get('/api/tier-lists/:id', (req, res) => {
  const item = db.tierLists.find((t) => t.id === req.params.id);
  if (!item) {
    return res.status(404).json({ success: false, message: 'Tier list not found' });
  }
  res.json({ success: true, data: item });
});

app.post('/api/tier-lists', (req, res) => {
  if (!verifyTrustedOrigin(req)) {
    return res.status(403).json({ success: false, message: 'Forbidden origin' });
  }
  const authUser = getAuthenticatedUser(req);
  if (!authUser) {
    return res.status(401).json({ success: false, message: 'Please sign in to save a tier list.' });
  }

  const { title, tiers, tier_meta, is_public } = req.body;
  if (!title || !tiers) {
    return res.status(400).json({ success: false, message: 'Title and tiers mapping required' });
  }

  const newTierList: UserTierList = {
    id: `tierlist-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    user_id: authUser.id,
    username: authUser.username,
    title: title.trim(),
    tiers,
    ...(Array.isArray(tier_meta) ? { tier_meta } : {}),
    is_public: is_public !== false,
    view_count: 1,
    like_count: 0,
    created_at: new Date().toISOString(),
  };

  db.tierLists.unshift(newTierList);
  saveDB();
  res.status(201).json({ success: true, data: newTierList });
});

app.post('/api/tier-lists/:id/view', (req, res) => {
  const item = db.tierLists.find((t) => t.id === req.params.id);
  if (!item) {
    return res.status(404).json({ success: false, message: 'Tier list not found' });
  }
  item.view_count = (item.view_count || 0) + 1;
  saveDB();
  res.json({ success: true, view_count: item.view_count });
});

app.post('/api/tier-lists/:id/like', (req, res) => {
  const authUser = getAuthenticatedUser(req);
  const { id } = req.params;
  const { userId } = req.body;
  const uid = authUser?.id || userId || 'anonymous';

  const item = db.tierLists.find((t) => t.id === id);
  if (!item) {
    return res.status(404).json({ success: false, message: 'Tier list not found' });
  }

  const existingIndex = db.likes.findIndex(
    (l) => l.target_id === id && l.target_type === 'tier_list' && l.user_id === uid
  );

  let liked = false;
  if (existingIndex >= 0) {
    db.likes.splice(existingIndex, 1);
    item.like_count = Math.max(0, (item.like_count || 1) - 1);
    liked = false;
  } else {
    db.likes.push({ user_id: uid, target_id: id, target_type: 'tier_list' });
    item.like_count = (item.like_count || 0) + 1;
    liked = true;
  }

  saveDB();
  res.json({ success: true, liked, like_count: item.like_count });
});

app.delete('/api/tier-lists/:id', (req, res) => {
  if (!verifyTrustedOrigin(req)) {
    return res.status(403).json({ success: false, message: 'Forbidden origin' });
  }
  const authUser = getAuthenticatedUser(req);
  if (!authUser) {
    return res.status(401).json({ success: false, message: 'Authentication required' });
  }

  const index = db.tierLists.findIndex((t) => t.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ success: false, message: 'Tier list not found' });
  }
  if (db.tierLists[index].user_id !== authUser.id) {
    return res.status(403).json({ success: false, message: 'You can only delete your own tier lists.' });
  }
  db.tierLists.splice(index, 1);
  saveDB();
  res.json({ success: true, message: 'Tier list deleted' });
});

// 5. Site Config
app.get('/api/config', (_req, res) => {
  res.json({ success: true, data: db.config });
});

app.put('/api/config', (req, res) => {
  const { next_chapter_release, chapter_number, current_chapter, arc_name, announcement } = req.body;
  if (next_chapter_release) db.config.next_chapter_release = next_chapter_release;
  if (chapter_number) db.config.chapter_number = Number(chapter_number);
  if (current_chapter) db.config.current_chapter = Number(current_chapter);
  if (arc_name) db.config.arc_name = arc_name;
  if (announcement !== undefined) db.config.announcement = announcement;

  saveDB();
  res.json({ success: true, data: db.config });
});

// 5b. Manga Reading Progress
app.get('/api/manga-progress', (req, res) => {
  const authUser = getAuthenticatedUser(req);
  const userId = authUser?.id || (req.query.user_id as string) || 'guest';
  const existing = (db.mangaProgress || []).find((m) => m.user_id === userId);
  const entry: MangaProgress = existing
    ? {
        ...existing,
        last_read_page: typeof existing.last_read_page === 'number' ? existing.last_read_page : 0,
        reader_mode: existing.reader_mode === 'scroll' ? 'scroll' : 'page',
        has_saved_session: existing.has_saved_session ?? true,
        active_series: existing.active_series || 'main',
        series_progress: existing.series_progress || {},
      }
    : {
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
      };
  res.json({ success: true, data: entry });
});

app.post('/api/manga-progress', (req, res) => {
  const authUser = getAuthenticatedUser(req);
  const {
    user_id,
    read_chapters,
    bookmarked_chapters,
    last_read_chapter,
    last_read_page,
    reader_mode,
    has_saved_session,
    active_series,
    series_progress,
  } = req.body;
  const uid = authUser?.id || (typeof user_id === 'string' && !user_id.startsWith('user-') ? user_id : 'guest');
  if (!db.mangaProgress) db.mangaProgress = [];

  const idx = db.mangaProgress.findIndex((m) => m.user_id === uid);
  const prev = idx >= 0 ? db.mangaProgress[idx] : undefined;
  const clampedChapter = Math.max(
    1,
    Math.min(LATEST_MANGA_CHAPTER, Number(last_read_chapter) || prev?.last_read_chapter || LATEST_MANGA_CHAPTER)
  );
  const cleanPage =
    typeof last_read_page === 'number' && !Number.isNaN(last_read_page)
      ? Math.max(0, Math.floor(last_read_page))
      : prev?.last_read_page ?? 0;

  const allowedSeriesIds = new Set([
    'main',
    'episode-nagi',
    'light-novels',
    'full-color',
    'exhibitions',
    'mcdonalds-collab',
  ]);
  const cleanActiveSeries =
    typeof active_series === 'string' && allowedSeriesIds.has(active_series)
      ? (active_series as MangaProgress['active_series'])
      : prev?.active_series || 'main';

  const mergedSeriesProgress: NonNullable<MangaProgress['series_progress']> = {
    ...(prev?.series_progress || {}),
  };
  if (series_progress && typeof series_progress === 'object') {
    for (const [sid, val] of Object.entries(series_progress)) {
      if (!allowedSeriesIds.has(sid) || !val || typeof val !== 'object') continue;
      const v = val as {
        read_chapters?: unknown[];
        bookmarked_chapters?: unknown[];
        last_read_chapter?: unknown;
        last_read_page?: unknown;
      };
      mergedSeriesProgress[sid as keyof typeof mergedSeriesProgress] = {
        read_chapters: Array.isArray(v.read_chapters)
          ? Array.from(new Set(v.read_chapters.map((x) => String(x))))
          : [],
        bookmarked_chapters: Array.isArray(v.bookmarked_chapters)
          ? Array.from(new Set(v.bookmarked_chapters.map((x) => String(x))))
          : [],
        last_read_chapter: typeof v.last_read_chapter === 'string' ? v.last_read_chapter : '1',
        last_read_page:
          typeof v.last_read_page === 'number' && !Number.isNaN(v.last_read_page)
            ? Math.max(0, Math.floor(v.last_read_page))
            : 0,
      };
    }
  }

  const updated: MangaProgress = {
    user_id: uid,
    read_chapters: Array.isArray(read_chapters)
      ? Array.from(new Set(read_chapters)).sort((a, b) => a - b)
      : prev?.read_chapters || [],
    bookmarked_chapters: Array.isArray(bookmarked_chapters)
      ? Array.from(new Set(bookmarked_chapters)).sort((a, b) => a - b)
      : prev?.bookmarked_chapters || [],
    last_read_chapter: clampedChapter,
    last_read_page: cleanPage,
    reader_mode: reader_mode === 'scroll' || reader_mode === 'page' ? reader_mode : prev?.reader_mode || 'page',
    has_saved_session: has_saved_session !== undefined ? Boolean(has_saved_session) : true,
    active_series: cleanActiveSeries,
    series_progress: mergedSeriesProgress,
    updated_at: new Date().toISOString(),
  };

  if (idx >= 0) db.mangaProgress[idx] = updated;
  else db.mangaProgress.push(updated);

  saveDB();
  res.json({ success: true, data: updated });
});

// 5c. Multi-Series Real Manga Panel Resolver & Safe Image Proxy
interface SeriesSourceConfig {
  id: string;
  mangapillId?: string;
  mangapillSlug?: string;
  mangadexId?: string;
  officialUrl: string;
}

const MANGA_SERIES_SOURCES: Record<string, SeriesSourceConfig> = {
  main: {
    id: 'main',
    mangapillId: '580',
    mangapillSlug: 'blue-lock',
    mangadexId: '4141c5dc-c525-4df5-afd7-cc7d192a832f',
    officialUrl: 'https://kmanga.kodansha.com/title/10008/episode',
  },
  'episode-nagi': {
    id: 'episode-nagi',
    mangapillId: '6749',
    mangapillSlug: 'blue-lock-episode-nagi',
    mangadexId: 'b4668276-4b3e-49e0-98e7-fcc6841f7680',
    officialUrl: 'https://kmanga.kodansha.com/title/10008/episode',
  },
  'light-novels': {
    id: 'light-novels',
    mangapillId: '7652',
    mangapillSlug: 'shousetsu-blue-lock-tatakai-no-mae-bokura-wa',
    officialUrl: 'https://blue-lock.fandom.com/wiki/Blue_Lock:_Before_the_Battle',
  },
  omotesando: {
    id: 'omotesando',
    mangapillId: '8078',
    mangapillSlug: 'another-blue-lock-episode-omotesando',
    mangadexId: 'bc42b9f9-a502-4678-8278-70c2fcebdba5',
    officialUrl: 'https://mangadex.org/title/bc42b9f9-a502-4678-8278-70c2fcebdba5/another-blue-lock-episode-omotesando',
  },
  harajuku: {
    id: 'harajuku',
    mangapillId: '9298',
    mangapillSlug: 'another-blue-lock-episode-harajuku',
    mangadexId: '3ce9d095-ab42-4d7c-ad9e-3c6972de31b9',
    officialUrl: 'https://mangadex.org/title/3ce9d095-ab42-4d7c-ad9e-3c6972de31b9/another-blue-lock-episode-harajuku',
  },
  'full-color': {
    id: 'full-color',
    mangapillId: '10378',
    mangapillSlug: 'blue-lock-full-color-selection',
    mangadexId: 'c8b55f34-21a4-4ca7-8e5d-d58d38fe3203',
    officialUrl: 'https://mangadex.org/title/c8b55f34-21a4-4ca7-8e5d-d58d38fe3203/blue-lock-fan-colored',
  },
  'mcdonalds-collab': {
    id: 'mcdonalds-collab',
    officialUrl: 'https://www.mcdonalds.fr/',
  },
};

const MANGADEX_LANG_PRIORITY = ['en', 'es-la', 'es', 'pt-br', 'fr', 'vi', 'id', 'ru'];
const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36';
const LOCAL_ENGLISH_PANEL_MAP: Record<number, string> = {
  369: '/assets/aistudio/Screenshot_2026-11-30_at_11.06.48_AM_fa870b00.png',
};

interface MangapillPartEntry {
  partLabel: string;
  sortKey: number;
  urlPath: string;
}

interface CachedMangapillSeriesIndex {
  expiresAt: number;
  byKey: Map<string, MangapillPartEntry[]>;
}

interface CachedMangapillPages {
  expiresAt: number;
  urls: string[];
}

interface CachedFeedEntry {
  expiresAt: number;
  releases: MangaChapterRelease[];
  officialExternalUrl: string | null;
}

interface CachedAtHomeEntry {
  expiresAt: number;
  baseUrl: string;
  hash: string;
  data: string[];
  dataSaver: string[];
}

const mangapillSeriesIndexCache = new Map<string, CachedMangapillSeriesIndex>();
const mangapillChapterPagesCache = new Map<string, CachedMangapillPages>();
const mangadexFeedCache = new Map<string, CachedFeedEntry>();
const mangadexPagesCache = new Map<string, CachedAtHomeEntry>();

function isAllowedMangaImageUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    if (parsed.username || parsed.password) return false;
    const host = parsed.hostname.toLowerCase();
    return (
      host === 'cdn.readdetectiveconan.com' ||
      host === 'imgsrv5.com' ||
      host === 'uploads.mangadex.org' ||
      /^[a-z0-9-]+\.mangadex\.network$/.test(host)
    );
  } catch {
    return false;
  }
}

function getUpstreamRefererForHost(host: string): string | undefined {
  const lower = host.toLowerCase();
  if (lower === 'cdn.readdetectiveconan.com') return 'https://mangapill.com/';
  if (lower === 'imgsrv5.com') return 'https://www.mgeko.cc/';
  return undefined;
}

async function fetchMangapillIndexForSeries(cfg: SeriesSourceConfig): Promise<Map<string, MangapillPartEntry[]>> {
  const byKey = new Map<string, MangapillPartEntry[]>();
  if (!cfg.mangapillId || !cfg.mangapillSlug) return byKey;

  const now = Date.now();
  const cached = mangapillSeriesIndexCache.get(cfg.id);
  if (cached && cached.expiresAt > now) {
    return cached.byKey;
  }

  try {
    const seriesUrl = `https://mangapill.com/manga/${cfg.mangapillId}/${cfg.mangapillSlug}`;
    const res = await fetch(seriesUrl, {
      headers: { 'User-Agent': BROWSER_UA },
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) {
      throw new Error(`Mangapill index HTTP ${res.status}`);
    }
    const html = await res.text();
    const linkRegex = new RegExp(
      `href="(\\/chapters\\/${cfg.mangapillId}-[^"]*chapter-([0-9]+(?:\\.[0-9]+)?))"`,
      'gi'
    );
    const seen = new Set<string>();
    let match: RegExpExecArray | null;
    while ((match = linkRegex.exec(html)) !== null) {
      const urlPath = match[1];
      const partLabel = match[2];
      if (seen.has(urlPath)) continue;
      seen.add(urlPath);

      // Register exact key (e.g., "22.5", "0", "370.2")
      const exactList = byKey.get(partLabel) || [];
      exactList.push({
        partLabel,
        sortKey: parseFloat(partLabel) || 0,
        urlPath,
      });
      byKey.set(partLabel, exactList);

      // For main series or base-integer grouping (excluding special Episode Nagi 22.5 decimal standalone chapter),
      // also index sub-parts like 370.2 or 25.2 under integer chapter "370" if not already distinct.
      const baseKey = partLabel.split('.')[0];
      if (baseKey !== partLabel && !(cfg.id === 'episode-nagi' && (partLabel === '22.5' || partLabel === '25.2'))) {
        const groupedList = byKey.get(baseKey) || [];
        if (!groupedList.some((e) => e.urlPath === urlPath)) {
          groupedList.push({
            partLabel,
            sortKey: parseFloat(partLabel) || 0,
            urlPath,
          });
          byKey.set(baseKey, groupedList);
        }
      }
    }

    for (const [, parts] of byKey) {
      parts.sort((a, b) => a.sortKey - b.sortKey);
    }

    if (byKey.size > 0) {
      mangapillSeriesIndexCache.set(cfg.id, {
        expiresAt: now + 15 * 60 * 1000,
        byKey,
      });
    }
  } catch (err) {
    console.warn(`Mangapill index fetch failed for ${cfg.id}:`, err);
  }
  return byKey;
}

async function fetchMangapillPartImages(urlPath: string): Promise<string[]> {
  const now = Date.now();
  const cached = mangapillChapterPagesCache.get(urlPath);
  if (cached && cached.expiresAt > now) {
    return cached.urls;
  }

  const res = await fetch(`https://mangapill.com${urlPath}`, {
    headers: { 'User-Agent': BROWSER_UA, Referer: 'https://mangapill.com/' },
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) {
    throw new Error(`Mangapill chapter HTTP ${res.status}`);
  }
  const html = await res.text();
  const picRegex = /<picture>[\s\S]*?data-src="([^"]+)"[\s\S]*?<\/picture>/gi;
  const urls: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = picRegex.exec(html)) !== null) {
    const imgUrl = m[1]?.trim();
    if (imgUrl && isAllowedMangaImageUrl(imgUrl) && !urls.includes(imgUrl)) {
      urls.push(imgUrl);
    }
  }

  if (urls.length > 0) {
    mangapillChapterPagesCache.set(urlPath, {
      expiresAt: now + 30 * 60 * 1000,
      urls,
    });
  }
  return urls;
}

async function fetchMgekoEnglishBackup(chapterNum: number): Promise<string[]> {
  const candidateUrls =
    chapterNum === 1
      ? ['https://www.mgeko.cc/reader/en/blue-lock-chapter-1-eng-li/']
      : [
          `https://www.mgeko.cc/reader/en/6lgt-blue-lock-chapter-${chapterNum}-eng-li/`,
          `https://www.mgeko.cc/reader/en/6lgt-blue-lock-chapter-${chapterNum}-2-eng-li/`,
        ];

  const allImgs: string[] = [];
  for (const url of candidateUrls) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': BROWSER_UA, Referer: 'https://www.mgeko.cc/' },
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) continue;
      const html = await res.text();
      const imgRegex = /(?:data-src|src)="(https:\/\/imgsrv5\.com\/[^"]+\.(?:jpg|jpeg|png|webp)[^"]*)"/gi;
      let m: RegExpExecArray | null;
      while ((m = imgRegex.exec(html)) !== null) {
        const u = m[1]?.trim();
        if (u && isAllowedMangaImageUrl(u) && !allImgs.includes(u)) {
          allImgs.push(u);
        }
      }
    } catch {
      // ignore backup single-part miss
    }
  }
  return allImgs;
}

const LIGHT_NOVEL_MANGAPILL_MAP: Record<string, string[]> = {
  '1': ['3', '4'],   // Yoichi Isagi: The Creature Known as a "Striker"
  '2': ['5', '6'],   // Seishiro Nagi: Until We Met
  '3': ['1', '2'],   // Meguru Bachira: Meguru's Summer Vacation
  '4': ['7', '8'],   // Hyoma Chigiri: Black Cat
  '5': ['11', '12'], // Reo Mikage: Treasure
  '6': ['9', '10'],  // Rin Itoshi: BROTHER
};

async function resolveEnglishChapterParts(
  cfg: SeriesSourceConfig,
  chKey: string
): Promise<{
  parts: { partLabel: string; urls: string[] }[];
}> {
  if (!cfg.mangapillId || !cfg.mangapillSlug) {
    return { parts: [] };
  }

  // Fan-Colored Ch. 1 uses MangaDex ('md-1') so Official Vol. 1 ('1') stays separated
  if (cfg.id === 'full-color' && chKey === 'md-1') {
    return { parts: [] };
  }

  const indexMap = await fetchMangapillIndexForSeries(cfg);

  let targetParts: MangapillPartEntry[] = [];
  if (cfg.id === 'light-novels') {
    const mappedKeys = LIGHT_NOVEL_MANGAPILL_MAP[chKey];
    if (!mappedKeys) {
      return { parts: [] };
    }
    targetParts = mappedKeys
      .map((mpKey) => indexMap.get(mpKey)?.[0])
      .filter((entry): entry is MangapillPartEntry => Boolean(entry));
    if (targetParts.length === 0) {
      return { parts: [] };
    }
  } else {
    const indexedParts = indexMap.get(chKey);
    const numVal = parseFloat(chKey);

    const fallbackPartCode = chKey.includes('.')
      ? String(10000000 + Math.round(numVal * 1000))
      : String(10000000 + (parseInt(chKey, 10) || 0) * 1000);

    targetParts =
      indexedParts && indexedParts.length > 0
        ? indexedParts
        : [
            {
              partLabel: chKey,
              sortKey: Number.isNaN(numVal) ? 0 : numVal,
              urlPath: `/chapters/${cfg.mangapillId}-${fallbackPartCode}/${cfg.mangapillSlug}-chapter-${chKey}`,
            },
          ];
  }

  const partResults = await Promise.allSettled(
    targetParts.map(async (part) => ({
      partLabel: part.partLabel,
      urls: await fetchMangapillPartImages(part.urlPath),
    }))
  );

  const validParts = partResults
    .filter((r): r is PromiseFulfilledResult<{ partLabel: string; urls: string[] }> => r.status === 'fulfilled')
    .map((r) => r.value)
    .filter((p) => p.urls.length > 0);

  if (validParts.length > 0) {
    return { parts: validParts };
  }

  if (cfg.id === 'main' && /^\d+$/.test(chKey)) {
    const mgekoUrls = await fetchMgekoEnglishBackup(parseInt(chKey, 10));
    if (mgekoUrls.length > 0) {
      return {
        parts: [{ partLabel: chKey, urls: mgekoUrls }],
      };
    }
  }

  return { parts: [] };
}

async function fetchMangaDexFeedForChapter(
  cfg: SeriesSourceConfig,
  chKey: string
): Promise<CachedFeedEntry> {
  if (!cfg.mangadexId) {
    return { expiresAt: Date.now() + 60000, releases: [], officialExternalUrl: cfg.officialUrl };
  }

  // Official Full Color Vol. 1 ('1') & Vol. 2 ('2') are dedicated to Mangapill 10378
  if (cfg.id === 'full-color' && (chKey === '1' || chKey === '2')) {
    return { expiresAt: Date.now() + 60000, releases: [], officialExternalUrl: cfg.officialUrl };
  }

  const cacheKey = `${cfg.id}:${chKey}`;
  const now = Date.now();
  const cached = mangadexFeedCache.get(cacheKey);
  if (cached && cached.expiresAt > now) {
    return cached;
  }

  const mdChapterKey = cfg.id === 'full-color' && chKey === 'md-1' ? '1' : chKey;

  const params = new URLSearchParams();
  params.append('manga', cfg.mangadexId);
  // For one-shots like harajuku / omotesando (chapterKey "0"), fetch full feed without strict chapter filter
  if (cfg.id !== 'harajuku' && cfg.id !== 'omotesando') {
    params.append('chapter[]', mdChapterKey);
    if (!mdChapterKey.includes('.')) {
      params.append('chapter[]', `${mdChapterKey}.1`);
      params.append('chapter[]', `${mdChapterKey}.2`);
    }
  }
  params.append('limit', '40');
  params.append('includes[]', 'scanlation_group');
  params.append('order[chapter]', 'asc');

  const res = await fetch(`https://api.mangadex.org/chapter?${params.toString()}`, {
    headers: { 'User-Agent': 'BlueLockTacticalDB/1.0' },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) {
    throw new Error(`MangaDex feed returned ${res.status}`);
  }
  const json = (await res.json()) as {
    data?: Array<{
      id: string;
      attributes?: {
        chapter?: string | null;
        translatedLanguage?: string;
        title?: string;
        pages?: number;
        externalUrl?: string | null;
        publishAt?: string;
      };
      relationships?: Array<{
        type?: string;
        attributes?: { name?: string };
      }>;
    }>;
  };

  let officialExternalUrl: string | null = cfg.officialUrl;
  const releases: MangaChapterRelease[] = [];

  for (const item of json.data || []) {
    const attr = item.attributes || {};
    if (attr.externalUrl) {
      if (attr.externalUrl.includes('kmanga.kodansha.com')) {
        officialExternalUrl = attr.externalUrl;
      }
      continue;
    }
    const pageCount = Number(attr.pages || 0);
    if (pageCount <= 0) continue;

    const groupRel = (item.relationships || []).find((r) => r.type === 'scanlation_group');
    releases.push({
      id: item.id,
      chapter: attr.chapter || chKey,
      language: attr.translatedLanguage || 'unknown',
      title: attr.title || undefined,
      pages: pageCount,
      groupName: groupRel?.attributes?.name,
      publishedAt: attr.publishAt,
    });
  }

  releases.sort((a, b) => {
    const langA = MANGADEX_LANG_PRIORITY.indexOf(a.language);
    const langB = MANGADEX_LANG_PRIORITY.indexOf(b.language);
    const rankA = langA === -1 ? 999 : langA;
    const rankB = langB === -1 ? 999 : langB;
    if (rankA !== rankB) return rankA - rankB;
    const chA = parseFloat(a.chapter) || 0;
    const chB = parseFloat(b.chapter) || 0;
    if (chA !== chB) return chA - chB;
    return b.pages - a.pages;
  });

  const entry: CachedFeedEntry = {
    expiresAt: now + 10 * 60 * 1000,
    releases,
    officialExternalUrl,
  };
  mangadexFeedCache.set(cacheKey, entry);
  return entry;
}

async function fetchMangaDexAtHome(releaseId: string): Promise<CachedAtHomeEntry> {
  const now = Date.now();
  const cached = mangadexPagesCache.get(releaseId);
  if (cached && cached.expiresAt > now) {
    return cached;
  }

  const res = await fetch(`https://api.mangadex.org/at-home/server/${encodeURIComponent(releaseId)}`, {
    headers: { 'User-Agent': 'BlueLockTacticalDB/1.0' },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) {
    throw new Error(`MangaDex at-home returned ${res.status}`);
  }
  const json = (await res.json()) as {
    baseUrl?: string;
    chapter?: {
      hash?: string;
      data?: string[];
      dataSaver?: string[];
    };
  };

  const entry: CachedAtHomeEntry = {
    expiresAt: now + 8 * 60 * 1000,
    baseUrl: json.baseUrl || '',
    hash: json.chapter?.hash || '',
    data: Array.isArray(json.chapter?.data) ? json.chapter.data : [],
    dataSaver: Array.isArray(json.chapter?.dataSaver) ? json.chapter.dataSaver : [],
  };
  mangadexPagesCache.set(releaseId, entry);
  return entry;
}

async function handleSeriesChapterPagesRequest(
  rawSeriesId: string,
  rawChKey: string,
  requestedReleaseId: string
): Promise<MangaChapterPagesResponse> {
  // Normalize exhibition combined slug or exhibition chapter keys
  let seriesKey = rawSeriesId;
  let chKey = rawChKey.trim();
  if (seriesKey === 'exhibitions') {
    if (chKey.includes('harajuku')) {
      seriesKey = 'harajuku';
      chKey = '0';
    } else if (chKey.includes('omotesando')) {
      seriesKey = 'omotesando';
      chKey = '0';
    }
  }

  const cfg = MANGA_SERIES_SOURCES[seriesKey] || MANGA_SERIES_SOURCES.main;
  const chapterNum = parseFloat(chKey) || 0;
  const localEnglishPreviewUrl =
    cfg.id === 'main' ? LOCAL_ENGLISH_PANEL_MAP[Math.floor(chapterNum)] || null : null;

  const [enRes, mdRes] = await Promise.allSettled([
    resolveEnglishChapterParts(cfg, chKey),
    fetchMangaDexFeedForChapter(cfg, chKey),
  ]);

  const enParts = enRes.status === 'fulfilled' ? enRes.value.parts : [];
  const mdFeed = mdRes.status === 'fulfilled' ? mdRes.value : null;

  const availableReleases: MangaChapterRelease[] = [];
  const totalEnPages = enParts.reduce((acc, p) => acc + p.urls.length, 0);

  if (totalEnPages > 0) {
    availableReleases.push({
      id: `en-full-${cfg.id}-${chKey}`,
      chapter: chKey,
      language: 'en',
      title: enParts.length > 1 ? `Full Chapter (${enParts.length} Parts)` : 'English Translation',
      pages: totalEnPages,
      groupName: 'English Full Translation',
    });

    if (enParts.length > 1) {
      for (let i = 0; i < enParts.length; i++) {
        const part = enParts[i];
        availableReleases.push({
          id: `en-part-${part.partLabel}`,
          chapter: part.partLabel,
          language: 'en',
          title: `Part ${i + 1}`,
          pages: part.urls.length,
          groupName: 'English Translation',
        });
      }
    }
  }

  if (mdFeed?.releases.length) {
    for (const rel of mdFeed.releases) {
      availableReleases.push(rel);
    }
  }

  const selectedRelease =
    (requestedReleaseId && availableReleases.find((r) => r.id === requestedReleaseId)) ||
    availableReleases[0] ||
    null;

  const scanPages: MangaScanPage[] = [];

  try {
    if (selectedRelease && selectedRelease.id.startsWith('en-full-')) {
      for (let pIdx = 0; pIdx < enParts.length; pIdx++) {
        const part = enParts[pIdx];
        const partSuffix = enParts.length > 1 ? ` · Part ${pIdx + 1}` : '';
        for (const rawImgUrl of part.urls) {
          const proxied = `/api/manga/image?url=${encodeURIComponent(rawImgUrl)}`;
          scanPages.push({
            pageNumber: scanPages.length + 1,
            url: proxied,
            highResUrl: proxied,
            sourceLabel: `English${partSuffix}`,
          });
        }
      }
    } else if (selectedRelease && selectedRelease.id.startsWith('en-part-')) {
      const targetPartLabel = selectedRelease.id.replace('en-part-', '');
      const matchedPart = enParts.find((p) => p.partLabel === targetPartLabel);
      for (const rawImgUrl of matchedPart?.urls || []) {
        const proxied = `/api/manga/image?url=${encodeURIComponent(rawImgUrl)}`;
        scanPages.push({
          pageNumber: scanPages.length + 1,
          url: proxied,
          highResUrl: proxied,
          sourceLabel: `English (Ch. ${targetPartLabel})`,
        });
      }
    } else if (selectedRelease) {
      if (localEnglishPreviewUrl && selectedRelease.language !== 'en') {
        scanPages.push({
          pageNumber: 1,
          url: localEnglishPreviewUrl,
          highResUrl: localEnglishPreviewUrl,
          sourceLabel: 'English Opening Page',
        });
      }
      const atHome = await fetchMangaDexAtHome(selectedRelease.id);
      const count = Math.max(atHome.data.length, atHome.dataSaver.length);
      for (let i = 0; i < count; i++) {
        const saverFile = atHome.dataSaver[i] || atHome.data[i];
        const fullFile = atHome.data[i] || atHome.dataSaver[i];
        if (!saverFile && !fullFile) continue;

        const saverFolder = atHome.dataSaver[i] ? 'data-saver' : 'data';
        const fullFolder = atHome.data[i] ? 'data' : 'data-saver';
        const rawSaverUrl = `${atHome.baseUrl}/${saverFolder}/${atHome.hash}/${saverFile}`;
        const rawFullUrl = `${atHome.baseUrl}/${fullFolder}/${atHome.hash}/${fullFile}`;

        scanPages.push({
          pageNumber: scanPages.length + 1,
          url: `/api/manga/image?url=${encodeURIComponent(rawSaverUrl)}&alt=${encodeURIComponent(rawFullUrl)}`,
          highResUrl: `/api/manga/image?url=${encodeURIComponent(rawFullUrl)}&alt=${encodeURIComponent(rawSaverUrl)}`,
          sourceLabel: `MangaDex (${selectedRelease.language.toUpperCase()})`,
        });
      }
    }
  } catch (err) {
    console.warn(`Failed loading pages for ${cfg.id} chapter ${chKey}:`, err);
  }

  if (scanPages.length === 0 && localEnglishPreviewUrl) {
    scanPages.push({
      pageNumber: 1,
      url: localEnglishPreviewUrl,
      highResUrl: localEnglishPreviewUrl,
      sourceLabel: 'English Opening Page',
    });
  }

  return {
    seriesId: rawSeriesId,
    chapterKey: rawChKey,
    chapterNumber: chapterNum,
    hasRealPanels: scanPages.length > 0,
    selectedRelease,
    availableReleases,
    officialExternalUrl: mdFeed?.officialExternalUrl || cfg.officialUrl,
    pages: scanPages,
    localEnglishPreviewUrl,
  };
}

app.get('/api/manga/series/:seriesId/chapter/:chKey/pages', async (req, res) => {
  const { seriesId, chKey } = req.params;
  const requestedReleaseId = typeof req.query.releaseId === 'string' ? req.query.releaseId : '';
  if (!seriesId || !chKey) {
    return res.status(400).json({ success: false, message: 'Series and chapter are required' });
  }
  const payload = await handleSeriesChapterPagesRequest(seriesId, chKey, requestedReleaseId);
  return res.json({ success: true, data: payload });
});

app.get('/api/manga/chapter/:num/pages', async (req, res) => {
  const chapterNum = parseInt(req.params.num, 10);
  if (Number.isNaN(chapterNum) || chapterNum < 1 || chapterNum > LATEST_MANGA_CHAPTER) {
    return res.status(400).json({ success: false, message: 'Invalid chapter number' });
  }
  const requestedReleaseId = typeof req.query.releaseId === 'string' ? req.query.releaseId : '';
  const payload = await handleSeriesChapterPagesRequest('main', String(chapterNum), requestedReleaseId);
  return res.json({ success: true, data: payload });
});

app.get('/api/manga/image', async (req, res) => {
  const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
  const altUrl = typeof req.query.alt === 'string' ? req.query.alt : '';
  if (!rawUrl || !isAllowedMangaImageUrl(rawUrl)) {
    return res.status(400).json({ success: false, message: 'Invalid manga image URL' });
  }

  const candidateUrls: string[] = [];
  const pushWithMangaDexUploadFallback = (candidate: string) => {
    if (!candidate || !isAllowedMangaImageUrl(candidate)) return;
    if (!candidateUrls.includes(candidate)) candidateUrls.push(candidate);
    try {
      const p = new URL(candidate);
      if (/^[a-z0-9-]+\.mangadex\.network$/i.test(p.hostname)) {
        const direct = `https://uploads.mangadex.org${p.pathname}`;
        if (!candidateUrls.includes(direct)) candidateUrls.push(direct);
      }
    } catch {
      // ignore invalid URL
    }
  };

  pushWithMangaDexUploadFallback(rawUrl);
  if (altUrl && altUrl !== rawUrl) {
    pushWithMangaDexUploadFallback(altUrl);
  }

  try {
    let upstream: Response | null = null;
    for (const candidate of candidateUrls) {
      try {
        const parsed = new URL(candidate);
        const headers: Record<string, string> = {
          'User-Agent': BROWSER_UA,
          Accept: 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8',
        };
        const referer = getUpstreamRefererForHost(parsed.hostname);
        if (referer) headers.Referer = referer;

        const attempt = await fetch(candidate, {
          headers,
          signal: AbortSignal.timeout(12000),
        });
        if (attempt.ok) {
          upstream = attempt;
          break;
        }
        upstream = attempt;
      } catch {
        // try next candidate
      }
    }

    if (!upstream || !upstream.ok) {
      return res.status(upstream?.status || 502).send('Failed to fetch manga page image');
    }
    const contentType = upstream.headers.get('content-type') || 'image/jpeg';
    const buf = Buffer.from(await upstream.arrayBuffer());
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    return res.send(buf);
  } catch {
    return res.status(502).send('Upstream manga image gateway error');
  }
});

// 6. User Auth & Session
app.get('/api/auth/me', (req, res) => {
  const user = getAuthenticatedUser(req);
  const rememberedAccounts = getRememberedAccountsFromCookie(req);
  res.json({
    success: true,
    user: user ? sanitizeUser(user) : null,
    rememberedAccounts,
  });
});

app.get('/api/auth/quick-accounts', (req, res) => {
  res.json({
    success: true,
    accounts: getRememberedAccountsFromCookie(req),
  });
});

app.post('/api/auth/quick-accounts/remove', (req, res) => {
  if (!verifyTrustedOrigin(req)) {
    return res.status(403).json({ success: false, message: 'Forbidden origin' });
  }
  const { userId } = req.body;
  if (typeof userId === 'string' && userId) {
    removeQuickCookieEntry(res, req, userId);
  }
  res.json({ success: true, accounts: getRememberedAccountsFromCookie(req) });
});

app.post('/api/auth/logout', (req, res) => {
  if (!verifyTrustedOrigin(req)) {
    return res.status(403).json({ success: false, message: 'Forbidden origin' });
  }
  const token = getRequestSessionToken(req);
  if (token) {
    const tokenHash = sha256Hex(token);
    db.sessions = db.sessions.filter((s) => s.tokenHash !== tokenHash);
    saveDB();
  }
  clearCookie(res, req, SESSION_COOKIE_NAME);
  res.json({ success: true });
});

app.post('/api/auth/register', (req, res) => {
  const { username, email, phone, password, auto_login } = req.body;
  const cleanUser = typeof username === 'string' ? username.trim() : '';
  if (!cleanUser) {
    return res.status(400).json({ success: false, message: 'Username is required' });
  }

  const rawPass = typeof password === 'string' ? password : '';
  if (!rawPass.trim() || rawPass.trim().length < 4) {
    return res.status(400).json({ success: false, message: 'Password must be at least 4 characters long.' });
  }

  const cleanEmail = typeof email === 'string' && email.trim() ? email.trim().toLowerCase() : '';
  const cleanPhone = typeof phone === 'string' && phone.trim() ? phone.trim().replace(/[^0-9+]/g, '') : '';

  // Check unique username
  const existingUser = db.users.find((u) => u.username.toLowerCase() === cleanUser.toLowerCase());
  if (existingUser) {
    return res.status(409).json({ success: false, message: 'This username is already taken. Please pick another.' });
  }

  // Check unique email if provided
  if (cleanEmail) {
    const existingEmail = db.users.find((u) => u.email && u.email.toLowerCase() === cleanEmail);
    if (existingEmail) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists' });
    }
  }

  // Check unique phone if provided
  if (cleanPhone) {
    const existingPhone = db.users.find((u) => u.phone && u.phone === cleanPhone);
    if (existingPhone) {
      return res.status(409).json({ success: false, message: 'An account with this phone number already exists' });
    }
  }

  const newUser: ServerUser = {
    id: `user-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    username: cleanUser,
    email: cleanEmail || '',
    phone: cleanPhone || undefined,
    password: hashPassword(rawPass.trim()),
    avatar: `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(cleanUser)}`,
    role: 'egoist',
    created_at: new Date().toISOString(),
    quick_token_hashes: [],
  };

  const quickToken = issueQuickTokenForUser(newUser);
  db.users.push(newUser);

  const shouldAutoLogin = auto_login !== false;
  let sessionToken: string | undefined;
  if (shouldAutoLogin) {
    sessionToken = createSessionForUser(newUser.id);
    appendCookie(res, req, SESSION_COOKIE_NAME, sessionToken, Math.floor(SESSION_TTL_MS / 1000));
  }

  saveQuickCookieEntry(res, req, newUser.id, quickToken);
  saveDB();

  res.status(201).json({
    success: true,
    user: sanitizeUser(newUser),
    logged_in: shouldAutoLogin,
    ...(sessionToken ? { session_token: sessionToken } : {}),
  });
});

app.post('/api/auth/login', (req, res) => {
  const { identifier, email, username, phone, password } = req.body;
  const lookup = (identifier || email || username || phone || '').trim();
  const inputPass = typeof password === 'string' ? password.trim() : '';

  if (!lookup) {
    return res.status(400).json({ success: false, message: 'Please enter your username, email, or phone number' });
  }

  const lookupLower = lookup.toLowerCase();
  const cleanPhoneLookup = lookup.replace(/[^0-9+]/g, '');

  const user = db.users.find((u) => {
    if (u.username.toLowerCase() === lookupLower) return true;
    if (u.email && u.email.toLowerCase() === lookupLower) return true;
    if (u.phone && cleanPhoneLookup && u.phone === cleanPhoneLookup) return true;
    return false;
  });

  if (!user) {
    return res.status(401).json({
      success: false,
      message: 'Account not found. You must create an account first before logging in.',
    });
  }

  // Verify password (demo account Isagi_Egoist has no password set for 1-click demo)
  if (user.password) {
    if (!inputPass || !verifyPassword(inputPass, user.password)) {
      return res.status(401).json({ success: false, message: 'Incorrect password. Please try again.' });
    }
  } else if (user.id !== 'user-demo-egoist') {
    return res.status(401).json({ success: false, message: 'Please set or enter a valid password for this account.' });
  }

  const sessionToken = createSessionForUser(user.id);
  const quickToken = issueQuickTokenForUser(user);
  saveDB();

  appendCookie(res, req, SESSION_COOKIE_NAME, sessionToken, Math.floor(SESSION_TTL_MS / 1000));
  saveQuickCookieEntry(res, req, user.id, quickToken);

  res.json({
    success: true,
    user: sanitizeUser(user),
    session_token: sessionToken,
  });
});

app.post('/api/auth/quick-login', (req, res) => {
  const { userId, username, password } = req.body;
  const cleanUsername = typeof username === 'string' ? username.trim() : '';
  const cleanPassword = typeof password === 'string' ? password.trim() : '';

  let user: ServerUser | undefined;
  if (userId) {
    user = db.users.find((u) => u.id === userId);
  } else if (cleanUsername) {
    const lower = cleanUsername.toLowerCase();
    user = db.users.find((u) => u.username.toLowerCase() === lower);
  }

  if (!user) {
    return res.status(401).json({
      success: false,
      message: 'Account not found. Please create an account first.',
    });
  }

  if (cleanUsername && user.username.toLowerCase() !== cleanUsername.toLowerCase()) {
    return res.status(401).json({
      success: false,
      message: 'Username and password do not line up for Quick Login.',
    });
  }

  // 1. Direct password verification when password is supplied
  if (cleanPassword) {
    if (!user.password || !verifyPassword(cleanPassword, user.password)) {
      return res.status(401).json({
        success: false,
        message: 'Username and password do not line up. Please check your password.',
      });
    }
    const sessionToken = createSessionForUser(user.id);
    const quickToken = issueQuickTokenForUser(user);
    saveDB();
    appendCookie(res, req, SESSION_COOKIE_NAME, sessionToken, Math.floor(SESSION_TTL_MS / 1000));
    saveQuickCookieEntry(res, req, user.id, quickToken);
    return res.json({
      success: true,
      user: sanitizeUser(user),
      session_token: sessionToken,
    });
  }

  // 2. HttpOnly quick-token cookie verification
  const quickEntries = readQuickCookieEntries(req);
  const matchingEntry = quickEntries.find((e) => e.userId === user!.id);
  if (!matchingEntry || !verifyQuickTokenMatch(user, matchingEntry.token)) {
    return res.status(401).json({
      success: false,
      requiresPassword: true,
      message: `Enter your password for ${user.username} to sign in and re-enable 1-tap Quick Login.`,
    });
  }

  const sessionToken = createSessionForUser(user.id);
  saveDB();
  appendCookie(res, req, SESSION_COOKIE_NAME, sessionToken, Math.floor(SESSION_TTL_MS / 1000));

  return res.json({
    success: true,
    user: sanitizeUser(user),
    session_token: sessionToken,
  });
});

// User likes status
app.get('/api/likes', (req, res) => {
  const userId = (req.query.user_id as string) || (req.headers['x-user-id'] as string) || 'anonymous';
  const userLikes = db.likes.filter((l) => l.user_id === userId);
  res.json({ success: true, data: userLikes });
});

// Start dev or production server
async function startServer() {
  app.use(
    '/portraits',
    express.static(path.join(__dirname, 'public', 'portraits'), {
      setHeaders: (res) => {
        res.setHeader('Cache-Control', 'no-cache, must-revalidate');
      },
    })
  );

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, ws: { server: httpServer } },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`🚀 Blue Lock Egoist Server running on port ${port}`);
  });
}

startServer();
