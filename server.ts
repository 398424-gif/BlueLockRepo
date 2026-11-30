import express from 'express';
import { createServer } from 'node:http';
import crypto from 'node:crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { PLAYERS_SEED, INITIAL_SITE_CONFIG, INITIAL_PUBLIC_TIER_LISTS, INITIAL_USER_LINEUPS } from './src/data/seedData.ts';
import { Player, UserNote, UserLineup, UserTierList, SiteConfig, User, UserLike, MangaProgress } from './src/types.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const httpServer = createServer(app);
const port = parseInt(process.env.PORT || '5000', 10);
const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const QUICK_AUTH_SECRET = process.env.QUICK_AUTH_SECRET || 'bluelock-egoist-quick-auth-v1';

function computeQuickToken(user: User): string {
  const payload = `${user.id}:${user.username.toLowerCase()}:${user.password || ''}`;
  return crypto.createHmac('sha256', QUICK_AUTH_SECRET).update(payload).digest('hex');
}

function sanitizeUser(user: User) {
  const { password: _, ...safeUser } = user;
  return safeUser;
}

app.use(express.json());

// In-Memory Database State
interface DBState {
  players: Player[];
  notes: UserNote[];
  lineups: UserLineup[];
  tierLists: UserTierList[];
  config: SiteConfig;
  users: User[];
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
        (storedConfig.chapter_number || 0) < INITIAL_SITE_CONFIG.chapter_number;

      const hydratedState: DBState = {
        players: mergedPlayers.length ? mergedPlayers : PLAYERS_SEED,
        notes: parsed.notes || [],
        lineups: parsed.lineups || INITIAL_USER_LINEUPS,
        tierLists: parsed.tierLists || INITIAL_PUBLIC_TIER_LISTS,
        config: shouldUpgradeConfig ? INITIAL_SITE_CONFIG : storedConfig,
        users: parsed.users?.length
          ? parsed.users
          : [
              {
                id: 'user-demo-egoist',
                username: 'Isagi_Egoist',
                email: 'egoist@bluelock.jp',
                avatar: '',
                role: 'egoist',
                created_at: new Date().toISOString(),
              },
            ],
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
  const { player_id, note, user_id, username } = req.body;
  if (!player_id || !note?.trim()) {
    return res.status(400).json({ success: false, message: 'Player ID and note text are required' });
  }

  const newNote: UserNote = {
    id: `note-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    player_id,
    user_id: user_id || 'user-demo-egoist',
    username: username || 'Egoist',
    note: note.trim(),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  db.notes.unshift(newNote);
  saveDB();
  res.status(201).json({ success: true, data: newNote });
});

app.put('/api/notes/:id', (req, res) => {
  const { id } = req.params;
  const { note } = req.body;

  const targetNote = db.notes.find((n) => n.id === id);
  if (!targetNote) {
    return res.status(404).json({ success: false, message: 'Note not found' });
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
  const { id } = req.params;
  const index = db.notes.findIndex((n) => n.id === id);
  if (index === -1) {
    return res.status(404).json({ success: false, message: 'Note not found' });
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
  const { title, formation, player_ids, user_id, username, total_overall, chemistry_score } = req.body;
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
    user_id: user_id || 'user-demo-egoist',
    username: username || 'Egoist',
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
  const { id } = req.params;
  const index = db.lineups.findIndex((l) => l.id === id);
  if (index === -1) {
    return res.status(404).json({ success: false, message: 'Lineup not found' });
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
  const { title, tiers, tier_meta, user_id, username, is_public } = req.body;
  if (!title || !tiers) {
    return res.status(400).json({ success: false, message: 'Title and tiers mapping required' });
  }

  const newTierList: UserTierList = {
    id: `tierlist-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    user_id: user_id || 'user-demo-egoist',
    username: username || 'Anonymous Egoist',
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
  const { id } = req.params;
  const { userId } = req.body;
  const uid = userId || 'anonymous';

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
  const index = db.tierLists.findIndex((t) => t.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ success: false, message: 'Tier list not found' });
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
  const userId = (req.query.user_id as string) || (req.headers['x-user-id'] as string) || 'guest';
  const entry = (db.mangaProgress || []).find((m) => m.user_id === userId) || {
    user_id: userId,
    read_chapters: [],
    bookmarked_chapters: [369],
    last_read_chapter: 369,
    updated_at: new Date().toISOString(),
  };
  res.json({ success: true, data: entry });
});

app.post('/api/manga-progress', (req, res) => {
  const { user_id, read_chapters, bookmarked_chapters, last_read_chapter } = req.body;
  const uid = user_id || 'guest';
  if (!db.mangaProgress) db.mangaProgress = [];

  const idx = db.mangaProgress.findIndex((m) => m.user_id === uid);
  const updated: MangaProgress = {
    user_id: uid,
    read_chapters: Array.isArray(read_chapters) ? Array.from(new Set(read_chapters)).sort((a, b) => a - b) : [],
    bookmarked_chapters: Array.isArray(bookmarked_chapters)
      ? Array.from(new Set(bookmarked_chapters)).sort((a, b) => a - b)
      : [],
    last_read_chapter: Number(last_read_chapter) || 369,
    updated_at: new Date().toISOString(),
  };

  if (idx >= 0) db.mangaProgress[idx] = updated;
  else db.mangaProgress.push(updated);

  saveDB();
  res.json({ success: true, data: updated });
});

// 6. User Auth & Session
app.get('/api/auth/me', (req, res) => {
  const userId = req.headers['x-user-id'] as string;
  if (!userId) {
    return res.json({ success: true, user: null });
  }
  const user = db.users.find((u) => u.id === userId);
  res.json({ success: true, user: user ? sanitizeUser(user) : null });
});

app.post('/api/auth/register', (req, res) => {
  const { username, email, phone, password } = req.body;
  if (!username?.trim()) {
    return res.status(400).json({ success: false, message: 'Username is required' });
  }

  const cleanUser = username.trim();
  const cleanEmail = email?.trim() ? email.trim().toLowerCase() : '';
  const cleanPhone = phone?.trim() ? phone.trim().replace(/[^0-9+]/g, '') : '';
  const cleanPass = password?.trim() || '';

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

  const newUser: User = {
    id: `user-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    username: cleanUser,
    email: cleanEmail || '',
    phone: cleanPhone || undefined,
    password: cleanPass || undefined,
    avatar: `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(cleanUser)}`,
    role: 'egoist',
    created_at: new Date().toISOString(),
  };

  db.users.push(newUser);
  saveDB();

  res.status(201).json({
    success: true,
    user: sanitizeUser(newUser),
    quick_token: computeQuickToken(newUser),
  });
});

app.post('/api/auth/login', (req, res) => {
  const { identifier, email, username, phone, password } = req.body;
  const lookup = (identifier || email || username || phone || '').trim();
  const inputPass = (password || '').trim();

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

  // Check password if set on account
  if (user.password && (!inputPass || user.password !== inputPass)) {
    return res.status(401).json({ success: false, message: 'Incorrect password. Please try again.' });
  }

  res.json({
    success: true,
    user: sanitizeUser(user),
    quick_token: computeQuickToken(user),
  });
});

app.post('/api/auth/quick-login', (req, res) => {
  const { userId, username, quick_token, password } = req.body;
  const cleanUsername = (username || '').trim();
  const cleanPassword = (password || '').trim();

  let user: User | undefined;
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

  // If password is explicitly provided, verify username & password match directly
  if (cleanPassword) {
    if (user.password && user.password !== cleanPassword) {
      return res.status(401).json({
        success: false,
        message: 'Username and password do not line up. Please check your password.',
      });
    }
    if (!user.password) {
      return res.status(401).json({
        success: false,
        message: 'Password does not match this account.',
      });
    }
    return res.json({
      success: true,
      user: sanitizeUser(user),
      quick_token: computeQuickToken(user),
    });
  }

  // Otherwise verify server-issued quick_token tied to (user.id + username + password)
  if (!quick_token || typeof quick_token !== 'string') {
    return res.status(401).json({
      success: false,
      message: 'Quick Login verification requires a matching username and password.',
    });
  }

  const expectedToken = computeQuickToken(user);
  const providedBuf = Buffer.from(quick_token, 'utf8');
  const expectedBuf = Buffer.from(expectedToken, 'utf8');
  const matches =
    providedBuf.length === expectedBuf.length && crypto.timingSafeEqual(providedBuf, expectedBuf);

  if (!matches) {
    return res.status(401).json({
      success: false,
      message: 'Username and password do not line up anymore. Please log in with your password.',
    });
  }

  return res.json({
    success: true,
    user: sanitizeUser(user),
    quick_token: expectedToken,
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
