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

type BuiltInCategory =
  | 'makan'
  | 'minum'
  | 'belanja'
  | 'uang_masuk'
  | 'menstrual'
  | 'pekerjaan'
  | 'diary'
  | 'olahraga'
  | 'tidur'
  | 'kesehatan'
  | 'ibadah'
  | 'mood'
  | 'belajar'
  | 'transport'
  | 'tagihan'
  | 'tabungan'
  | 'hobi'
  | 'keluarga';

type CategoryColorKey =
  | 'emerald'
  | 'sky'
  | 'indigo'
  | 'violet'
  | 'pink'
  | 'rose'
  | 'orange'
  | 'amber'
  | 'teal'
  | 'cyan'
  | 'lime'
  | 'slate';

type CategoryAmountType = 'expense' | 'income' | 'none';

interface CustomCategory {
  id: string;
  label: string;
  color: CategoryColorKey;
  amount_type: CategoryAmountType;
}

type DiaryCategory = BuiltInCategory | string;

type DefaultCategoryMode = 'last_used' | 'most_used' | 'fixed';

interface UserRow {
  id: number;
  google_sub: string;
  email: string;
  username: string;
  phone: string;
  alias_email_public: boolean;
  alias_phone_public: boolean;
  display_name: string;
  bio: string;
  avatar_url: string;
  lang: 'id' | 'en';
  currency_code: string;
  calendar_public: boolean;
  timeline_public: boolean;
  hide_amounts_public: boolean;
  hide_menstrual_public: boolean;
  hidden_categories_public: DiaryCategory[];
  enabled_categories: DiaryCategory[];
  custom_categories: CustomCategory[];
  default_category_mode: DefaultCategoryMode;
  default_category: DiaryCategory;
  last_used_category: DiaryCategory | null;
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
const DEMO_LOGIN_ENABLED = process.env.DEMO_LOGIN_ENABLED !== 'false';
const DEMO_GOOGLE_SUB = '__demo_user_logs_my_id__';
const DEMO_USER_EMAIL = 'nadiademo@gmail.com';
const EPHEMERAL_SALT = crypto.randomBytes(32).toString('hex');

const DEFAULT_ENABLED_CATEGORIES: DiaryCategory[] = [
  'makan',
  'minum',
  'belanja',
  'uang_masuk',
  'menstrual',
  'pekerjaan',
  'diary',
];

const ALLOWED_CATEGORIES = new Set<string>([
  'makan',
  'minum',
  'belanja',
  'uang_masuk',
  'menstrual',
  'pekerjaan',
  'diary',
  'olahraga',
  'tidur',
  'kesehatan',
  'ibadah',
  'mood',
  'belajar',
  'transport',
  'tagihan',
  'tabungan',
  'hobi',
  'keluarga',
]);

const ALLOWED_CUSTOM_COLORS = new Set<CategoryColorKey>([
  'emerald',
  'teal',
  'cyan',
  'sky',
  'indigo',
  'violet',
  'pink',
  'rose',
  'orange',
  'amber',
  'lime',
  'slate',
]);

const ALLOWED_AMOUNT_TYPES = new Set<CategoryAmountType>(['expense', 'income', 'none']);
const MAX_CUSTOM_CATEGORIES = 30;
const ALLOWED_DEFAULT_MODES = new Set<DefaultCategoryMode>(['last_used', 'most_used', 'fixed']);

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
  'tentang',
  'kontak',
  'privasi',
  'ketentuan',
  'disclaimer',
  'sitemap',
  'robots',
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

function emailToAlias(email: string): string {
  return String(email || '')
    .trim()
    .toLowerCase()
    .replace('@', '_')
    .replace(/[^a-z0-9._-]/g, '')
    .slice(0, 64);
}

function normalizePhoneDigits(raw: string): string {
  const digits = String(raw || '').replace(/\D+/g, '');
  if (!digits) return '';
  if (digits.startsWith('62') && digits.length >= 10) {
    return `0${digits.slice(2)}`.slice(0, 16);
  }
  return digits.slice(0, 16);
}

function isValidPhoneAlias(raw: string): boolean {
  const digits = normalizePhoneDigits(raw);
  return digits.length === 0 || (digits.length >= 8 && digits.length <= 16);
}

function sanitizeCurrencyCode(raw: unknown): string {
  const code = String(raw || '').trim().toUpperCase().replace(/[^A-Z]/g, '');
  return /^[A-Z]{3}$/.test(code) ? code : 'IDR';
}

function sanitizeCustomCategories(raw: unknown): CustomCategory[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: CustomCategory[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const id = String(obj.id || '').trim().toLowerCase();
    const label = String(obj.label || '').trim().slice(0, 32);
    if (!/^custom_[a-z0-9_]{1,40}$/.test(id) || !label || seen.has(id)) continue;
    const colorRaw = String(obj.color || 'emerald').trim() as CategoryColorKey;
    const color = ALLOWED_CUSTOM_COLORS.has(colorRaw) ? colorRaw : 'emerald';
    const typeRaw = String(obj.amount_type || 'expense').trim() as CategoryAmountType;
    const amount_type = ALLOWED_AMOUNT_TYPES.has(typeRaw) ? typeRaw : 'expense';
    seen.add(id);
    out.push({ id, label, color, amount_type });
    if (out.length >= MAX_CUSTOM_CATEGORIES) break;
  }
  return out;
}

function isAllowedCategoryForUser(category: string, user: UserRow): boolean {
  if (ALLOWED_CATEGORIES.has(category)) return true;
  return user.custom_categories.some((c) => c.id === category);
}

function getCategoryAmountTypeForUser(category: string, user: UserRow): CategoryAmountType {
  if (category === 'uang_masuk') return 'income';
  if (ALLOWED_CATEGORIES.has(category)) return 'expense';
  const custom = user.custom_categories.find((c) => c.id === category);
  return custom ? custom.amount_type : 'expense';
}

function sanitizeAmount(raw: unknown): number {
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.min(1_000_000_000, Math.round(n * 100) / 100);
}

function sanitizeEnabledCategories(raw: unknown, customCats: CustomCategory[] = []): DiaryCategory[] {
  if (!Array.isArray(raw)) return [...DEFAULT_ENABLED_CATEGORIES];
  const customSet = new Set(customCats.map((c) => c.id));
  const out: DiaryCategory[] = [];
  for (const item of raw) {
    const c = String(item || '').trim() as DiaryCategory;
    if ((ALLOWED_CATEGORIES.has(c) || customSet.has(c)) && !out.includes(c)) out.push(c);
  }
  return out.length > 0 ? out : [...DEFAULT_ENABLED_CATEGORIES];
}

function sanitizeHiddenCategories(raw: unknown, customCats: CustomCategory[] = []): DiaryCategory[] {
  if (!Array.isArray(raw)) return ['menstrual'];
  const customSet = new Set(customCats.map((c) => c.id));
  const out: DiaryCategory[] = [];
  for (const item of raw) {
    const c = String(item || '').trim() as DiaryCategory;
    if ((ALLOWED_CATEGORIES.has(c) || customSet.has(c)) && !out.includes(c)) out.push(c);
  }
  return out;
}

function sanitizePublicIdentifier(raw: string): string {
  const s = String(raw || '').trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9._-]{2,63}$/.test(s)) return '';
  if (s.includes('..') || s.endsWith('.')) return '';
  return s;
}

function buildPublicAliases(u: UserRow): string[] {
  const list = [u.username];
  if (u.alias_email_public && u.email) {
    const ea = emailToAlias(u.email);
    if (ea && !list.includes(ea)) list.push(ea);
  }
  if (u.alias_phone_public && u.phone && !list.includes(u.phone)) {
    list.push(u.phone);
  }
  return list;
}

function formatPublicUser(u: UserRow) {
  return {
    id: u.id,
    email: u.email,
    username: u.username,
    phone: u.phone,
    alias_email_public: u.alias_email_public,
    alias_phone_public: u.alias_phone_public,
    display_name: u.display_name,
    bio: u.bio,
    avatar_url: u.avatar_url,
    lang: u.lang,
    currency_code: u.currency_code,
    calendar_public: u.calendar_public,
    timeline_public: u.timeline_public,
    hide_amounts_public: u.hide_amounts_public,
    hide_menstrual_public: u.hidden_categories_public.includes('menstrual'),
    hidden_categories_public: u.hidden_categories_public,
    enabled_categories: u.enabled_categories,
    custom_categories: u.custom_categories,
    default_category_mode: u.default_category_mode,
    default_category: u.default_category,
    last_used_category: u.last_used_category,
    created_at: u.created_at,
  };
}

function findUserByUsername(uname: string): UserRow | undefined {
  for (const u of usersStore.values()) {
    if (u.username === uname) return u;
  }
  return undefined;
}

function findUserByPhone(phone: string, excludeUserId?: number): UserRow | undefined {
  if (!phone) return undefined;
  for (const u of usersStore.values()) {
    if (u.id === excludeUserId) continue;
    if (u.phone && u.phone === phone) return u;
  }
  return undefined;
}

function resolveUserByPublicIdentifier(rawIdentifier: string): UserRow | undefined {
  const id = sanitizePublicIdentifier(rawIdentifier);
  if (!id) return undefined;

  // 1. Primary @username
  const byUsername = findUserByUsername(id);
  if (byUsername) return byUsername;

  // 2. Opt-in email alias (@username_gmail.com)
  for (const u of usersStore.values()) {
    if (u.alias_email_public && emailToAlias(u.email) === id) {
      return u;
    }
  }

  // 3. Opt-in phone alias (@08156677668 or @628156677668)
  if (/^\d{8,16}$/.test(id)) {
    const normalizedPhone = normalizePhoneDigits(id);
    for (const u of usersStore.values()) {
      if (u.alias_phone_public && u.phone && u.phone === normalizedPhone) {
        return u;
      }
    }
  }

  return undefined;
}

function findUserByGoogleSub(sub: string): UserRow | undefined {
  for (const u of usersStore.values()) {
    if (u.google_sub === sub) return u;
  }
  return undefined;
}

function seedDemoUserEntries(userId: number, ts: number): void {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth() + 1;
  const maxDay = Math.max(1, Math.min(now.getDate(), 28));
  const mm = String(m).padStart(2, '0');
  const dk = (offsetFromToday: number) => {
    const day = Math.max(1, Math.min(maxDay - offsetFromToday, 28));
    return `${y}-${mm}-${String(day).padStart(2, '0')}`;
  };

  const samples: Array<{
    date: string;
    time: string;
    category: DiaryCategory;
    amount: number;
    note: string;
    is_public: boolean;
  }> = [
    { date: dk(0), time: '06:30', category: 'ibadah', amount: 0, note: 'Salat subuh & doa pagi sebelum mulai aktivitas.', is_public: true },
    { date: dk(0), time: '07:15', category: 'olahraga', amount: 0, note: 'Jogging ringan 3 km di taman kompleks.', is_public: true },
    { date: dk(0), time: '08:20', category: 'makan', amount: 22000, note: 'Sarapan nasi uduk telur balado.', is_public: true },
    { date: dk(0), time: '09:40', category: 'minum', amount: 18000, note: 'Es kopi susu gula aren less sugar.', is_public: true },
    { date: dk(0), time: '11:00', category: 'pekerjaan', amount: 0, note: 'Review jadwal mingguan & kirim laporan klien.', is_public: true },
    { date: dk(0), time: '20:30', category: 'diary', amount: 0, note: 'Hari cukup produktif, badan terasa lebih segar setelah olahraga pagi.', is_public: false },
    { date: dk(1), time: '12:30', category: 'makan', amount: 35000, note: 'Makan siang ayam bakar + es teh tawar.', is_public: true },
    { date: dk(1), time: '15:10', category: 'belajar', amount: 0, note: 'Membaca 25 halaman buku catatan kebiasaan harian.', is_public: true },
    { date: dk(1), time: '18:45', category: 'belanja', amount: 128000, note: 'Belanja buah, sayur, dan kebutuhan dapur.', is_public: true },
    { date: dk(2), time: '09:00', category: 'uang_masuk', amount: 1500000, note: 'Pembayaran proyek desain kalender digital.', is_public: true },
    { date: dk(2), time: '09:30', category: 'tabungan', amount: 500000, note: 'Sisihkan ke rekening tabungan darurat.', is_public: true },
    { date: dk(2), time: '16:20', category: 'pekerjaan', amount: 0, note: 'Rapat koordinasi tim & rapikan catatan revisi.', is_public: true },
    { date: dk(3), time: '08:10', category: 'menstrual', amount: 0, note: 'Hari ke-1, istirahat cukup & minum air hangat.', is_public: true },
    { date: dk(3), time: '13:00', category: 'makan', amount: 28000, note: 'Soto ayam bening hangat untuk makan siang.', is_public: true },
    { date: dk(3), time: '17:45', category: 'tagihan', amount: 420000, note: 'Bayar tagihan listrik & internet bulanan.', is_public: true },
    { date: dk(4), time: '19:30', category: 'belanja', amount: 85000, note: 'Beli buku catatan saku & pulpen gel.', is_public: true },
    { date: dk(4), time: '21:15', category: 'diary', amount: 0, note: 'Mencatat ide rencana liburan singkat akhir bulan.', is_public: true },
    { date: dk(5), time: '07:00', category: 'olahraga', amount: 0, note: 'Peregangan & yoga 20 menit di rumah.', is_public: true },
    { date: dk(5), time: '10:15', category: 'minum', amount: 22000, note: 'Matcha latte hangat saat bekerja dari meja.', is_public: true },
  ];

  for (const s of samples) {
    const entry: EntryRow = {
      id: nextEntryId++,
      user_id: userId,
      entry_date: s.date,
      entry_time: s.time,
      category: s.category,
      amount: s.amount,
      note: s.note,
      is_public: s.is_public,
      created_at: ts,
      updated_at: ts,
    };
    entriesStore.set(entry.id, entry);
  }
}

function ensureDemoUser(): UserRow {
  const existing = findUserByGoogleSub(DEMO_GOOGLE_SUB);
  if (existing) return existing;

  const ts = nowSec();
  let username = 'nadiademo';
  if (findUserByUsername(username)) {
    username = `nadiademo_${crypto.randomInt(100, 999)}`;
  }
  const demoPhone = findUserByPhone('08156677668') ? '' : '08156677668';
  const user: UserRow = {
    id: nextUserId++,
    google_sub: DEMO_GOOGLE_SUB,
    email: DEMO_USER_EMAIL,
    username,
    phone: demoPhone,
    alias_email_public: true,
    alias_phone_public: Boolean(demoPhone),
    display_name: 'Nadia Pratama (Demo)',
    bio: 'Akun contoh logs.my.id untuk mencoba panel pengguna, 18 kategori, alias publik, dan kontrol privasi.',
    avatar_url: '',
    lang: 'id',
    currency_code: 'IDR',
    calendar_public: true,
    timeline_public: true,
    hide_amounts_public: false,
    hide_menstrual_public: true,
    hidden_categories_public: ['menstrual', 'tagihan'],
    enabled_categories: [
      'makan',
      'minum',
      'belanja',
      'uang_masuk',
      'menstrual',
      'pekerjaan',
      'diary',
      'olahraga',
      'ibadah',
      'belajar',
      'tagihan',
      'tabungan',
    ],
    custom_categories: [],
    default_category_mode: 'last_used',
    default_category: 'makan',
    last_used_category: 'minum',
    created_at: ts,
    updated_at: ts,
  };
  usersStore.set(user.id, user);
  seedDemoUserEntries(user.id, ts);
  return user;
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

  if (DEMO_LOGIN_ENABLED) {
    ensureDemoUser();
  }

  app.get('/api/public-config', (_req, res) => {
    res.json({
      domain: 'logs.my.id',
      databaseName: LOGS_DB_NAME,
      databaseId: LOGS_DB_ID,
      googleClientId: GOOGLE_CLIENT_ID,
      turnstileSiteKey: TURNSTILE_SITE_KEY,
      demoLoginEnabled: DEMO_LOGIN_ENABLED,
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
        phone: '',
        alias_email_public: false,
        alias_phone_public: false,
        display_name: gUser.name,
        bio: '',
        avatar_url: gUser.picture,
        lang: 'id',
        currency_code: 'IDR',
        calendar_public: false,
        timeline_public: false,
        hide_amounts_public: true,
        hide_menstrual_public: true,
        hidden_categories_public: ['menstrual'],
        enabled_categories: [...DEFAULT_ENABLED_CATEGORIES],
        custom_categories: [],
        default_category_mode: 'last_used',
        default_category: 'diary',
        last_used_category: null,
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

  app.post('/api/auth/demo', (req, res) => {
    if (!DEMO_LOGIN_ENABLED) {
      res.status(403).json({ error: 'Akun demo tidak diaktifkan.' });
      return;
    }
    if (!isSameOriginMutation(req)) {
      res.status(403).json({ error: 'Permintaan lintas origin ditolak.' });
      return;
    }
    const netKey = `demo:${hashNetwork(req) || 'local'}`;
    if (!checkRateLimit(netKey, 30, 300)) {
      res.status(429).json({ error: 'Terlalu banyak percobaan. Coba lagi sebentar lagi.' });
      return;
    }
    const ts = nowSec();
    const user = ensureDemoUser();
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = sha256Hex(rawToken);
    sessionsStore.set(tokenHash, {
      token_hash: tokenHash,
      user_id: user.id,
      expires_at: ts + SESSION_TTL_SEC,
      created_at: ts,
    });
    setSessionCookie(res, rawToken, SESSION_TTL_SEC);
    res.json({ token: rawToken, user: formatPublicUser(user), isDemo: true });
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
    if (typeof body.phone === 'string') {
      const cleanedPhone = normalizePhoneDigits(body.phone);
      if (!isValidPhoneAlias(cleanedPhone)) {
        res.status(400).json({ error: 'Nomor telepon harus terdiri dari 8–16 digit.' });
        return;
      }
      if (cleanedPhone && findUserByPhone(cleanedPhone, user.id)) {
        res.status(409).json({ error: 'Nomor telepon tersebut sudah digunakan akun lain.' });
        return;
      }
      user.phone = cleanedPhone;
      if (!cleanedPhone) user.alias_phone_public = false;
    }
    if (typeof body.alias_email_public === 'boolean') {
      user.alias_email_public = body.alias_email_public;
    }
    if (typeof body.alias_phone_public === 'boolean') {
      user.alias_phone_public = Boolean(user.phone && body.alias_phone_public);
    }
    if (Array.isArray(body.custom_categories)) {
      user.custom_categories = sanitizeCustomCategories(body.custom_categories);
      // Clean up references to deleted custom categories
      user.enabled_categories = sanitizeEnabledCategories(user.enabled_categories, user.custom_categories);
      user.hidden_categories_public = sanitizeHiddenCategories(
        user.hidden_categories_public,
        user.custom_categories,
      );
      if (!isAllowedCategoryForUser(user.default_category, user)) {
        user.default_category = user.enabled_categories[0] || 'diary';
      }
      if (user.last_used_category && !isAllowedCategoryForUser(user.last_used_category, user)) {
        user.last_used_category = null;
      }
    }
    if (Array.isArray(body.enabled_categories)) {
      user.enabled_categories = sanitizeEnabledCategories(
        body.enabled_categories,
        user.custom_categories,
      );
    }
    if (
      typeof body.default_category_mode === 'string' &&
      ALLOWED_DEFAULT_MODES.has(body.default_category_mode as DefaultCategoryMode)
    ) {
      user.default_category_mode = body.default_category_mode as DefaultCategoryMode;
    }
    if (
      typeof body.default_category === 'string' &&
      isAllowedCategoryForUser(body.default_category, user)
    ) {
      user.default_category = body.default_category as DiaryCategory;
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
    if (typeof body.currency_code === 'string') {
      user.currency_code = sanitizeCurrencyCode(body.currency_code);
    }
    if (typeof body.calendar_public === 'boolean') user.calendar_public = body.calendar_public;
    if (typeof body.timeline_public === 'boolean') user.timeline_public = body.timeline_public;
    if (typeof body.hide_amounts_public === 'boolean') user.hide_amounts_public = body.hide_amounts_public;
    if (Array.isArray(body.hidden_categories_public)) {
      user.hidden_categories_public = sanitizeHiddenCategories(
        body.hidden_categories_public,
        user.custom_categories,
      );
      user.hide_menstrual_public = user.hidden_categories_public.includes('menstrual');
    } else if (typeof body.hide_menstrual_public === 'boolean') {
      user.hide_menstrual_public = body.hide_menstrual_public;
      const set = new Set<DiaryCategory>(user.hidden_categories_public);
      if (body.hide_menstrual_public) set.add('menstrual');
      else set.delete('menstrual');
      user.hidden_categories_public = Array.from(set);
    }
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
    const rawAmount = sanitizeAmount(body.amount);
    const amount = getCategoryAmountTypeForUser(category, sess.user) === 'none' ? 0 : rawAmount;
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
    if (!isAllowedCategoryForUser(category, sess.user)) {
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
    sess.user.last_used_category = category;
    sess.user.updated_at = ts;
    res.status(201).json({ entry, last_used_category: category });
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
    const rawAmount = body.amount !== undefined ? sanitizeAmount(body.amount) : existing.amount;
    const amount = getCategoryAmountTypeForUser(category, sess.user) === 'none' ? 0 : rawAmount;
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
    if (!isAllowedCategoryForUser(category, sess.user)) {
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
    const identifier = sanitizePublicIdentifier(req.params.username);
    const monthParam = String(req.query.month || '').trim();
    const now = new Date();
    const month = /^\d{4}-\d{2}$/.test(monthParam)
      ? monthParam
      : `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;

    const user = identifier ? resolveUserByPublicIdentifier(identifier) : undefined;
    if (!user) {
      res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
      return;
    }
    const hiddenSet = new Set<DiaryCategory>(user.hidden_categories_public);
    const profilePublic = {
      username: user.username,
      display_name: user.display_name,
      bio: user.bio,
      avatar_url: user.avatar_url,
      lang: user.lang,
      currency_code: user.currency_code,
      custom_categories: user.custom_categories.filter((c) => !hiddenSet.has(c.id)),
      calendar_public: user.calendar_public,
      timeline_public: user.timeline_public,
      hide_amounts_public: user.hide_amounts_public,
      hide_menstrual_public: hiddenSet.has('menstrual'),
      hidden_categories_public: user.hidden_categories_public,
      aliases: buildPublicAliases(user),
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
          !hiddenSet.has(e.category),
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
        const amtType = getCategoryAmountTypeForUser(r.category, user);
        if (amtType === 'income') agg.income += r.amount;
        else if (amtType === 'expense') agg.spend += r.amount;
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

  // SEO & AdSense crawler routes tailored strictly to logs.my.id
  app.get('/robots.txt', (_req, res) => {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.send(
      [
        'User-agent: *',
        'Allow: /',
        'Disallow: /api/',
        'Sitemap: https://logs.my.id/sitemap.xml',
      ].join('\n') + '\n',
    );
  });

  app.get('/sitemap.xml', (_req, res) => {
    const urls = [
      { loc: 'https://logs.my.id/', priority: '1.0', changefreq: 'weekly' },
      { loc: 'https://logs.my.id/setup', priority: '0.6', changefreq: 'monthly' },
      { loc: 'https://logs.my.id/tentang', priority: '0.7', changefreq: 'monthly' },
      { loc: 'https://logs.my.id/kontak', priority: '0.6', changefreq: 'monthly' },
      { loc: 'https://logs.my.id/privasi', priority: '0.5', changefreq: 'monthly' },
      { loc: 'https://logs.my.id/ketentuan', priority: '0.5', changefreq: 'monthly' },
      { loc: 'https://logs.my.id/disclaimer', priority: '0.5', changefreq: 'monthly' },
    ];
    const xml =
      '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
      urls
        .map(
          (u) =>
            `  <url>\n    <loc>${u.loc}</loc>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`,
        )
        .join('\n') +
      '\n</urlset>\n';
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.send(xml);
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
