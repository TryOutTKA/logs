import express from 'express';
import crypto from 'node:crypto';
import path from 'node:path';
import {
  getLogsWorkerSource,
  LOGS_DB_ID,
  LOGS_DB_NAME,
  SCHEMA_SQL_CONTENT,
  WRANGLER_TOML_CONTENT,
} from './server/logsWorker.ts';

type DiaryCategory =
  | 'makan'
  | 'minum'
  | 'belanja'
  | 'uang_masuk'
  | 'menstrual'
  | 'pekerjaan'
  | 'diary';

interface UserRow {
  id: number;
  google_sub: string;
  email: string;
  username: string;
  display_name: string;
  bio: string;
  avatar_url: string;
  lang: 'id' | 'en';
  calendar_public: boolean;
  timeline_public: boolean;
  hide_amounts_public: boolean;
  hide_menstrual_public: boolean;
  created_at: number;
  updated_at: number;
}

interface EntryRow {
  id: number;
  user_id: number;
  entry_date: string;
  entry_time: string;
  category: DiaryCategory;
  amount: number;
  note: string;
  is_public: boolean;
  created_at: number;
  updated_at: number;
}

interface SessionRow {
  token_hash: string;
  user_id: number;
  expires_at: number;
  created_at: number;
}

const PORT = 3000;
const HOST = '0.0.0.0';

const GOOGLE_CLIENT_ID = (process.env.GOOGLE_CLIENT_ID || '').trim();
const TURNSTILE_SITE_KEY = (process.env.TURNSTILE_SITE_KEY || '').trim();
const TURNSTILE_SECRET_KEY = (process.env.TURNSTILE_SECRET_KEY || '').trim();
const NETWORK_SALT = (process.env.NETWORK_SALT || '').trim();
const EPHEMERAL_SALT = crypto.randomBytes(32).toString('hex');

const ALLOWED_CATEGORIES = new Set<DiaryCategory>([
  'makan',
  'minum',
  'belanja',
  'uang_masuk',
  'menstrual',
  'pekerjaan',
  'diary',
]);

const RESERVED_USERNAMES = new Set([
  'admin',
  'api',
  'app',
  'auth',
  'blog',
  'diary',
  'help',
  'home',
  'login',
  'logout',
  'logs',
  'privacy',
  'public',
  'root',
  'settings',
  'setup',
  'signin',
  'signup',
  'support',
  'terms',
]);

const SESSION_TTL_SEC = 60 * 60 * 24 * 30;

// In-memory Node.js store mirroring the D1 schema (logsmyid-db) for local preview
let nextUserId = 1;
let nextEntryId = 1;
const usersStore = new Map<number, UserRow>();
const entriesStore = new Map<number, EntryRow>();
const sessionsStore = new Map<string, SessionRow>();
const rateLimitsStore = new Map<string, { hits: number; reset_at: number }>();

function nowSec(): number {
  return Math.floor(Date.now() / 1000);
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function getIpPrefix(ip: string): string {
  const raw = String(ip || '').split(',')[0].trim().toLowerCase();
  if (!raw) return '';
  if (raw.includes(':')) {
    const parts = raw.split(':');
    const out: string[] = [];
    for (let i = 0; i < 4; i++) out.push((parts[i] || '0').padStart(4, '0'));
    return `${out.join(':')}::/64`;
  }
  const oct = raw.split('.');
  if (oct.length >= 3) return `${oct.slice(0, 3).join('.')}.0/24`;
  return '';
}

function hashNetwork(req: express.Request): string {
  const ip = String(req.get('cf-connecting-ip') || req.get('x-forwarded-for') || req.ip || '');
  const prefix = getIpPrefix(ip);
  if (!prefix) return '';
  return crypto
    .createHmac('sha256', NETWORK_SALT || EPHEMERAL_SALT)
    .update(prefix)
    .digest()
    .subarray(0, 8)
    .toString('hex');
}

function checkRateLimit(bucketKey: string, maxHits: number, windowSec: number): boolean {
  const t = nowSec();
  const existing = rateLimitsStore.get(bucketKey);
  if (!existing || existing.reset_at <= t) {
    rateLimitsStore.set(bucketKey, { hits: 1, reset_at: t + windowSec });
    return true;
  }
  if (existing.hits + 1 > maxHits) return false;
  existing.hits += 1;
  return true;
}

function getCookie(req: express.Request, name: string): string {
  const header = req.get('Cookie') || '';
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    if (part.slice(0, idx).trim() === name) {
      try {
        return decodeURIComponent(part.slice(idx + 1).trim());
      } catch {
        return '';
      }
    }
  }
  return '';
}

function getBearerToken(req: express.Request): string {
  const auth = req.get('Authorization') || '';
  const m = auth.match(/^Bearer\s+([A-Za-z0-9_-]{32,128})$/);
  return m ? m[1] : '';
}

function getSessionUser(req: express.Request): { user: UserRow; tokenHash: string } | null {
  const token = getBearerToken(req) || getCookie(req, 'logs_session');
  if (!token) return null;
  const hash = sha256Hex(token);
  const sess = sessionsStore.get(hash);
  if (!sess || sess.expires_at <= nowSec()) {
    sessionsStore.delete(hash);
    return null;
  }
  const user = usersStore.get(sess.user_id);
  if (!user) return null;
  return { user, tokenHash: hash };
}

function isSameOriginMutation(req: express.Request): boolean {
  if (getBearerToken(req)) return true;
  const origin = req.get('Origin');
  if (!origin) return false;
  try {
    const originHost = new URL(origin).host;
    const reqHost = (req.get('X-Forwarded-Host') || req.get('Host') || '').split(',')[0].trim();
    return Boolean(reqHost && originHost === reqHost);
  } catch {
    return false;
  }
}

function sanitizeUsername(raw: string): string {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 28);
}

function isValidUsername(u: string): boolean {
  return /^[a-z0-9][a-z0-9_]{2,27}$/.test(u) && !RESERVED_USERNAMES.has(u);
}

function isValidDateStr(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function isValidTimeStr(s: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
}

function hasSpamLinks(text: string): boolean {
  const lower = String(text || '').toLowerCase();
  if (/javascript:|data:|vbscript:/i.test(lower)) return true;
  const urls = lower.match(/https?:\/\/[^\s]+/g) || [];
  return urls.length > 2;
}

function csvSafeCell(val: unknown): string {
  let s = String(val ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

function formatPublicUser(u: UserRow) {
  return {
    id: u.id,
    email: u.email,
    username: u.username,
    display_name: u.display_name,
    bio: u.bio,
    avatar_url: u.avatar_url,
    lang: u.lang,
    calendar_public: u.calendar_public,
    timeline_public: u.timeline_public,
    hide_amounts_public: u.hide_amounts_public,
    hide_menstrual_public: u.hide_menstrual_public,
    created_at: u.created_at,
  };
}

function findUserByUsername(uname: string): UserRow | undefined {
  for (const u of usersStore.values()) {
    if (u.username === uname) return u;
  }
  return undefined;
}

function findUserByGoogleSub(sub: string): UserRow | undefined {
  for (const u of usersStore.values()) {
    if (u.google_sub === sub) return u;
  }
  return undefined;
}

async function verifyTurnstile(token: unknown, req: express.Request): Promise<boolean> {
  if (!TURNSTILE_SECRET_KEY) return true;
  if (typeof token !== 'string' || !token) return false;
  try {
    const body = new URLSearchParams({
      secret: TURNSTILE_SECRET_KEY,
      response: token,
      remoteip: String(req.get('cf-connecting-ip') || req.ip || ''),
    });
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    });
    const data = (await res.json()) as { success?: boolean };
    return Boolean(data?.success);
  } catch {
    return false;
  }
}

async function verifyGoogleIdToken(idToken: unknown): Promise<{
  sub: string;
  email: string;
  name: string;
  picture: string;
} | null> {
  if (!GOOGLE_CLIENT_ID) {
    throw new Error('GOOGLE_CLIENT_ID belum dikonfigurasi di server.');
  }
  if (typeof idToken !== 'string' || !idToken || idToken.length > 4096) return null;
  const res = await fetch(
    `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`,
  );
  if (!res.ok) return null;
  const payload = (await res.json()) as Record<string, unknown>;
  const issOk =
    payload.iss === 'https://accounts.google.com' || payload.iss === 'accounts.google.com';
  const audOk = payload.aud === GOOGLE_CLIENT_ID;
  const verified = payload.email_verified === true || payload.email_verified === 'true';
  const expOk = Number(payload.exp || 0) > nowSec();
  if (!issOk || !audOk || !verified || !expOk || !payload.sub || !payload.email) {
    return null;
  }
  const rawPic = String(payload.picture || '');
  const safeAvatar = /^https:\/\//.test(rawPic) ? rawPic.slice(0, 300) : '';
  return {
    sub: String(payload.sub),
    email: String(payload.email).toLowerCase(),
    name: String(payload.name || String(payload.email).split('@')[0]).slice(0, 60),
    picture: safeAvatar,
  };
}

function setSessionCookie(res: express.Response, token: string, maxAgeSec: number): void {
  res.setHeader(
    'Set-Cookie',
    `logs_session=${encodeURIComponent(token)}; HttpOnly; Secure; SameSite=None; Partitioned; Path=/; Max-Age=${maxAgeSec}`,
  );
}

async function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'logs.my.id', database: LOGS_DB_NAME, databaseId: LOGS_DB_ID });
  });

  app.get('/api/public-config', (_req, res) => {
    res.json({
      domain: 'logs.my.id',
      databaseName: LOGS_DB_NAME,
      databaseId: LOGS_DB_ID,
      googleClientId: GOOGLE_CLIENT_ID,
      turnstileSiteKey: TURNSTILE_SITE_KEY,
      antiSpam: {
        turnstile: Boolean(TURNSTILE_SECRET_KEY),
        rateLimit: true,
        honeypot: true,
        linkGuard: true,
      },
    });
  });

  app.get('/api/deploy-bundle', (_req, res) => {
    res.json({
      databaseName: LOGS_DB_NAME,
      databaseId: LOGS_DB_ID,
      wranglerToml: WRANGLER_TOML_CONTENT,
      schemaSql: SCHEMA_SQL_CONTENT,
      workerJs: getLogsWorkerSource(),
    });
  });

  app.post('/api/auth/google', async (req, res) => {
    const netKey = `auth:${hashNetwork(req) || 'local'}`;
    if (!checkRateLimit(netKey, 20, 300)) {
      res.status(429).json({ error: 'Terlalu banyak percobaan login. Coba lagi dalam 5 menit.' });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    if (body.website) {
      res.status(400).json({ error: 'Permintaan ditolak.' });
      return;
    }
    if (!(await verifyTurnstile(body.turnstileToken, req))) {
      res.status(403).json({ error: 'Verifikasi anti-spam gagal.' });
      return;
    }

    let gUser: Awaited<ReturnType<typeof verifyGoogleIdToken>>;
    try {
      gUser = await verifyGoogleIdToken(body.credential);
    } catch (err) {
      res.status(503).json({ error: err instanceof Error ? err.message : 'OAuth belum dikonfigurasi.' });
      return;
    }
    if (!gUser) {
      res.status(401).json({ error: 'Token Google tidak valid atau kedaluwarsa.' });
      return;
    }

    const ts = nowSec();
    let user = findUserByGoogleSub(gUser.sub);
    if (!user) {
      const base = sanitizeUsername(gUser.email.split('@')[0]) || 'pengguna';
      let candidate = base.length >= 3 ? base : `${base}log`;
      if (RESERVED_USERNAMES.has(candidate)) candidate = `${candidate}_id`;
      if (findUserByUsername(candidate)) {
        candidate = `${candidate.slice(0, 22)}_${crypto.randomInt(1000, 9999)}`;
      }
      user = {
        id: nextUserId++,
        google_sub: gUser.sub,
        email: gUser.email,
        username: candidate,
        display_name: gUser.name,
        bio: '',
        avatar_url: gUser.picture,
        lang: 'id',
        calendar_public: false,
        timeline_public: false,
        hide_amounts_public: true,
        hide_menstrual_public: true,
        created_at: ts,
        updated_at: ts,
      };
      usersStore.set(user.id, user);
    } else {
      user.email = gUser.email;
      user.avatar_url = gUser.picture || user.avatar_url;
      user.updated_at = ts;
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = sha256Hex(rawToken);
    sessionsStore.set(tokenHash, {
      token_hash: tokenHash,
      user_id: user.id,
      expires_at: ts + SESSION_TTL_SEC,
      created_at: ts,
    });
    setSessionCookie(res, rawToken, SESSION_TTL_SEC);
    res.json({ token: rawToken, user: formatPublicUser(user) });
  });

  app.post('/api/auth/logout', (req, res) => {
    if (!isSameOriginMutation(req)) {
      res.status(403).json({ error: 'Permintaan lintas origin ditolak.' });
      return;
    }
    const sess = getSessionUser(req);
    if (sess) sessionsStore.delete(sess.tokenHash);
    setSessionCookie(res, '', 0);
    res.json({ ok: true });
  });

  app.get('/api/me', (req, res) => {
    const sess = getSessionUser(req);
    if (!sess) {
      res.status(401).json({ error: 'Belum login.' });
      return;
    }
    res.json({ user: formatPublicUser(sess.user) });
  });

  app.patch('/api/me', (req, res) => {
    if (!isSameOriginMutation(req)) {
      res.status(403).json({ error: 'Permintaan lintas origin ditolak.' });
      return;
    }
    const sess = getSessionUser(req);
    if (!sess) {
      res.status(401).json({ error: 'Belum login.' });
      return;
    }
    const body = (req.body || {}) as Record<string, unknown>;
    if (body.website) {
      res.status(400).json({ error: 'Permintaan ditolak.' });
      return;
    }
    const user = sess.user;
    if (typeof body.username === 'string') {
      const cleaned = sanitizeUsername(body.username);
      if (!isValidUsername(cleaned)) {
        res.status(400).json({
          error: 'Username harus 3–28 karakter (huruf kecil, angka, garis bawah) dan bukan kata terlarang.',
        });
        return;
      }
      const existing = findUserByUsername(cleaned);
      if (existing && existing.id !== user.id) {
        res.status(409).json({ error: 'Username tersebut sudah dipakai.' });
        return;
      }
      user.username = cleaned;
    }
    if (typeof body.display_name === 'string') {
      user.display_name = body.display_name.trim().slice(0, 60);
    }
    if (typeof body.bio === 'string') {
      user.bio = body.bio.trim().slice(0, 180);
    }
    if (body.lang === 'en' || body.lang === 'id') {
      user.lang = body.lang;
    }
    if (typeof body.calendar_public === 'boolean') user.calendar_public = body.calendar_public;
    if (typeof body.timeline_public === 'boolean') user.timeline_public = body.timeline_public;
    if (typeof body.hide_amounts_public === 'boolean') user.hide_amounts_public = body.hide_amounts_public;
    if (typeof body.hide_menstrual_public === 'boolean') user.hide_menstrual_public = body.hide_menstrual_public;
    user.updated_at = nowSec();
    res.json({ user: formatPublicUser(user) });
  });

  app.delete('/api/me', (req, res) => {
    if (!isSameOriginMutation(req)) {
      res.status(403).json({ error: 'Permintaan lintas origin ditolak.' });
      return;
    }
    const sess = getSessionUser(req);
    if (!sess) {
      res.status(401).json({ error: 'Belum login.' });
      return;
    }
    for (const [id, entry] of entriesStore.entries()) {
      if (entry.user_id === sess.user.id) entriesStore.delete(id);
    }
    for (const [hash, s] of sessionsStore.entries()) {
      if (s.user_id === sess.user.id) sessionsStore.delete(hash);
    }
    usersStore.delete(sess.user.id);
    setSessionCookie(res, '', 0);
    res.json({ ok: true });
  });

  app.get('/api/entries', (req, res) => {
    const sess = getSessionUser(req);
    if (!sess) {
      res.status(401).json({ error: 'Belum login.' });
      return;
    }
    const month = String(req.query.month || '').trim();
    const hasMonth = /^\d{4}-\d{2}$/.test(month);
    const items = Array.from(entriesStore.values())
      .filter((e) => e.user_id === sess.user.id && (!hasMonth || e.entry_date.startsWith(`${month}-`)))
      .sort((a, b) =>
        a.entry_date === b.entry_date
          ? a.entry_time.localeCompare(b.entry_time) || a.id - b.id
          : a.entry_date.localeCompare(b.entry_date),
      );
    res.json({ entries: items });
  });

  app.post('/api/entries', async (req, res) => {
    if (!isSameOriginMutation(req)) {
      res.status(403).json({ error: 'Permintaan lintas origin ditolak.' });
      return;
    }
    const sess = getSessionUser(req);
    if (!sess) {
      res.status(401).json({ error: 'Belum login.' });
      return;
    }
    const body = (req.body || {}) as Record<string, unknown>;
    if (body.website) {
      res.status(400).json({ error: 'Permintaan ditolak.' });
      return;
    }
    if (!checkRateLimit(`entry_u:${sess.user.id}`, 30, 300)) {
      res.status(429).json({ error: 'Batas kecepatan tercapai. Tunggu sebentar sebelum menambah catatan.' });
      return;
    }
    const netHash = hashNetwork(req);
    if (netHash && !checkRateLimit(`entry_n:${netHash}`, 60, 300)) {
      res.status(429).json({ error: 'Terlalu banyak aktivitas dari jaringan ini.' });
      return;
    }
    if (!(await verifyTurnstile(body.turnstileToken, req))) {
      res.status(403).json({ error: 'Verifikasi anti-spam Turnstile gagal.' });
      return;
    }

    const entryDate = String(body.entry_date || '').trim();
    const entryTime = String(body.entry_time || '').trim();
    const category = String(body.category || 'diary').trim() as DiaryCategory;
    const amount = Math.max(0, Math.min(1_000_000_000, Math.round(Number(body.amount) || 0)));
    const note = String(body.note || '').trim();
    const isPublic = body.is_public === false ? false : true;

    if (!isValidDateStr(entryDate)) {
      res.status(400).json({ error: 'Format tanggal tidak valid.' });
      return;
    }
    if (!isValidTimeStr(entryTime)) {
      res.status(400).json({ error: 'Format jam tidak valid.' });
      return;
    }
    if (!ALLOWED_CATEGORIES.has(category)) {
      res.status(400).json({ error: 'Kategori tidak valid.' });
      return;
    }
    if (note.length < 1 || note.length > 500) {
      res.status(400).json({ error: 'Catatan wajib diisi (maks 500 karakter).' });
      return;
    }
    if (hasSpamLinks(note)) {
      res.status(400).json({ error: 'Maksimal 2 tautan aman per catatan.' });
      return;
    }

    const ts = nowSec();
    for (const existing of entriesStore.values()) {
      if (
        existing.user_id === sess.user.id &&
        existing.entry_date === entryDate &&
        existing.entry_time === entryTime &&
        existing.note === note &&
        existing.created_at > ts - 20
      ) {
        res.status(409).json({ error: 'Catatan duplikat terdeteksi.' });
        return;
      }
    }

    const entry: EntryRow = {
      id: nextEntryId++,
      user_id: sess.user.id,
      entry_date: entryDate,
      entry_time: entryTime,
      category,
      amount,
      note,
      is_public: isPublic,
      created_at: ts,
      updated_at: ts,
    };
    entriesStore.set(entry.id, entry);
    res.status(201).json({ entry });
  });

  app.get('/api/entries/export', (req, res) => {
    const sess = getSessionUser(req);
    if (!sess) {
      res.status(401).json({ error: 'Belum login.' });
      return;
    }
    const items = Array.from(entriesStore.values())
      .filter((e) => e.user_id === sess.user.id)
      .sort((a, b) =>
        a.entry_date === b.entry_date
          ? a.entry_time.localeCompare(b.entry_time)
          : a.entry_date.localeCompare(b.entry_date),
      );
    if (req.query.format === 'csv') {
      const lines = ['date,time,category,amount,is_public,note'];
      for (const r of items) {
        lines.push(
          [r.entry_date, r.entry_time, r.category, r.amount, r.is_public ? 1 : 0, r.note]
            .map(csvSafeCell)
            .join(','),
        );
      }
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="logs-my-id-backup.csv"');
      res.setHeader('Cache-Control', 'no-store');
      res.send(lines.join('\n'));
      return;
    }
    res.setHeader('Content-Disposition', 'attachment; filename="logs-my-id-backup.json"');
    res.setHeader('Cache-Control', 'no-store');
    res.json({ exported_at: new Date().toISOString(), username: sess.user.username, entries: items });
  });

  app.patch('/api/entries/:id', (req, res) => {
    if (!isSameOriginMutation(req)) {
      res.status(403).json({ error: 'Permintaan lintas origin ditolak.' });
      return;
    }
    const sess = getSessionUser(req);
    if (!sess) {
      res.status(401).json({ error: 'Belum login.' });
      return;
    }
    const id = Number(req.params.id);
    const existing = entriesStore.get(id);
    if (!existing || existing.user_id !== sess.user.id) {
      res.status(404).json({ error: 'Catatan tidak ditemukan.' });
      return;
    }
    const body = (req.body || {}) as Record<string, unknown>;
    const entryDate = typeof body.entry_date === 'string' ? body.entry_date.trim() : existing.entry_date;
    const entryTime = typeof body.entry_time === 'string' ? body.entry_time.trim() : existing.entry_time;
    const category = (typeof body.category === 'string' ? body.category.trim() : existing.category) as DiaryCategory;
    const amount =
      body.amount !== undefined
        ? Math.max(0, Math.min(1_000_000_000, Math.round(Number(body.amount) || 0)))
        : existing.amount;
    const note = typeof body.note === 'string' ? body.note.trim() : existing.note;
    const isPublic = typeof body.is_public === 'boolean' ? body.is_public : existing.is_public;

    if (!isValidDateStr(entryDate)) {
      res.status(400).json({ error: 'Format tanggal tidak valid.' });
      return;
    }
    if (!isValidTimeStr(entryTime)) {
      res.status(400).json({ error: 'Format jam tidak valid.' });
      return;
    }
    if (!ALLOWED_CATEGORIES.has(category)) {
      res.status(400).json({ error: 'Kategori tidak valid.' });
      return;
    }
    if (note.length < 1 || note.length > 500) {
      res.status(400).json({ error: 'Catatan wajib diisi (maks 500 karakter).' });
      return;
    }
    if (hasSpamLinks(note)) {
      res.status(400).json({ error: 'Maksimal 2 tautan aman per catatan.' });
      return;
    }

    existing.entry_date = entryDate;
    existing.entry_time = entryTime;
    existing.category = category;
    existing.amount = amount;
    existing.note = note;
    existing.is_public = isPublic;
    existing.updated_at = nowSec();
    res.json({ entry: existing });
  });

  app.delete('/api/entries/:id', (req, res) => {
    if (!isSameOriginMutation(req)) {
      res.status(403).json({ error: 'Permintaan lintas origin ditolak.' });
      return;
    }
    const sess = getSessionUser(req);
    if (!sess) {
      res.status(401).json({ error: 'Belum login.' });
      return;
    }
    const id = Number(req.params.id);
    const existing = entriesStore.get(id);
    if (!existing || existing.user_id !== sess.user.id) {
      res.status(404).json({ error: 'Catatan tidak ditemukan.' });
      return;
    }
    entriesStore.delete(id);
    res.json({ ok: true });
  });

  app.get('/api/public/:username', (req, res) => {
    const uname = sanitizeUsername(req.params.username);
    const monthParam = String(req.query.month || '').trim();
    const now = new Date();
    const month = /^\d{4}-\d{2}$/.test(monthParam)
      ? monthParam
      : `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;

    const user = findUserByUsername(uname);
    if (!user) {
      res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
      return;
    }
    const profilePublic = {
      username: user.username,
      display_name: user.display_name,
      bio: user.bio,
      avatar_url: user.avatar_url,
      lang: user.lang,
      calendar_public: user.calendar_public,
      timeline_public: user.timeline_public,
      hide_amounts_public: user.hide_amounts_public,
      hide_menstrual_public: user.hide_menstrual_public,
    };

    if (!user.calendar_public && !user.timeline_public) {
      res.json({ profile: profilePublic, access: 'private', month });
      return;
    }

    const filtered = Array.from(entriesStore.values())
      .filter(
        (e) =>
          e.user_id === user.id &&
          e.is_public &&
          e.entry_date.startsWith(`${month}-`) &&
          !(user.hide_menstrual_public && e.category === 'menstrual'),
      )
      .sort((a, b) =>
        a.entry_date === b.entry_date
          ? a.entry_time.localeCompare(b.entry_time)
          : a.entry_date.localeCompare(b.entry_date),
      );

    const byDay = new Map<
      string,
      {
        date: string;
        count: number;
        categories: DiaryCategory[];
        spend: number;
        income: number;
        first_time: string;
        last_time: string;
      }
    >();
    for (const r of filtered) {
      let agg = byDay.get(r.entry_date);
      if (!agg) {
        agg = {
          date: r.entry_date,
          count: 0,
          categories: [],
          spend: 0,
          income: 0,
          first_time: r.entry_time,
          last_time: r.entry_time,
        };
        byDay.set(r.entry_date, agg);
      }
      agg.count += 1;
      if (!agg.categories.includes(r.category)) agg.categories.push(r.category);
      if (!user.hide_amounts_public) {
        if (r.category === 'uang_masuk') agg.income += r.amount;
        else agg.spend += r.amount;
      }
      if (r.entry_time < agg.first_time) agg.first_time = r.entry_time;
      if (r.entry_time > agg.last_time) agg.last_time = r.entry_time;
    }

    if (user.calendar_public && !user.timeline_public) {
      res.json({
        profile: profilePublic,
        access: 'calendar_only',
        month,
        calendar_days: Array.from(byDay.values()),
      });
      return;
    }

    const sanitizedEntries = filtered.map((r) => ({
      ...r,
      amount: user.hide_amounts_public ? 0 : r.amount,
    }));

    if (!user.calendar_public && user.timeline_public) {
      res.json({
        profile: profilePublic,
        access: 'timeline_only',
        month,
        entries: sanitizedEntries,
      });
      return;
    }

    res.json({
      profile: profilePublic,
      access: 'full',
      month,
      calendar_days: Array.from(byDay.values()),
      entries: sanitizedEntries,
    });
  });

  // Frontend serving (Vite middleware in dev, dist/ in production)
  const isProd = process.env.NODE_ENV === 'production';
  let viteClose: (() => Promise<void>) | null = null;
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, host: HOST, port: PORT, allowedHosts: true, hmr: false },
      appType: 'spa',
    });
    viteClose = () => vite.close();
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const server = app.listen(PORT, HOST, () => {
    console.log(`logs.my.id server running on http://${HOST}:${PORT}`);
  });

  const shutdown = async () => {
    server.close();
    if (viteClose) await viteClose().catch(() => undefined);
    process.exit(0);
  };
  process.on('SIGTERM', () => {
    void shutdown();
  });
  process.on('SIGINT', () => {
    void shutdown();
  });
}

createApp().catch((err) => {
  console.error('Failed to start logs.my.id server:', err);
  process.exit(1);
});
