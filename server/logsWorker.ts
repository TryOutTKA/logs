export const LOGS_WORKER_VERSION = '2026.12.26-logs-v1';
export const LOGS_DB_NAME = 'logsmyid-db';
export const LOGS_DB_ID = '3d154727-2bfe-4f7a-b653-f0dd236d3dce';

export const WRANGLER_TOML_CONTENT = `name = "logs-my-id"
main = "worker.js"
compatibility_date = "2026-12-01"
compatibility_flags = ["nodejs_compat"]

routes = [
  { pattern = "logs.my.id", custom_domain = true }
]

[[d1_databases]]
binding = "DB"
database_name = "${LOGS_DB_NAME}"
database_id = "${LOGS_DB_ID}"

[vars]
APP_ORIGIN = "https://logs.my.id"
`;

export const SCHEMA_SQL_CONTENT = `-- Cloudflare D1 Schema for logs.my.id
-- Database: ${LOGS_DB_NAME} (ID: ${LOGS_DB_ID})
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    google_sub TEXT NOT NULL UNIQUE,
    email TEXT NOT NULL UNIQUE,
    username TEXT NOT NULL UNIQUE,
    phone TEXT NOT NULL DEFAULT '',
    alias_email_public INTEGER NOT NULL DEFAULT 0,
    alias_phone_public INTEGER NOT NULL DEFAULT 0,
    display_name TEXT NOT NULL DEFAULT '',
    bio TEXT NOT NULL DEFAULT '',
    avatar_url TEXT NOT NULL DEFAULT '',
    lang TEXT NOT NULL DEFAULT 'id',
    currency_code TEXT NOT NULL DEFAULT 'IDR',
    calendar_public INTEGER NOT NULL DEFAULT 0,
    timeline_public INTEGER NOT NULL DEFAULT 0,
    hide_amounts_public INTEGER NOT NULL DEFAULT 1,
    hide_menstrual_public INTEGER NOT NULL DEFAULT 1,
    hidden_categories_public TEXT NOT NULL DEFAULT '["menstrual"]',
    enabled_categories TEXT NOT NULL DEFAULT '["makan","minum","belanja","uang_masuk","menstrual","pekerjaan","diary"]',
    custom_categories TEXT NOT NULL DEFAULT '[]',
    default_category_mode TEXT NOT NULL DEFAULT 'last_used',
    default_category TEXT NOT NULL DEFAULT 'diary',
    last_used_category TEXT NOT NULL DEFAULT '',
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_phone_unique ON users(phone) WHERE phone != '';

CREATE TABLE IF NOT EXISTS entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    entry_date TEXT NOT NULL,
    entry_time TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'diary',
    amount REAL NOT NULL DEFAULT 0,
    note TEXT NOT NULL,
    is_public INTEGER NOT NULL DEFAULT 1,
    network_hash BLOB DEFAULT NULL,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_entries_user_date ON entries(user_id, entry_date, entry_time);
CREATE INDEX IF NOT EXISTS idx_entries_user_cat ON entries(user_id, category, entry_date);
CREATE INDEX IF NOT EXISTS idx_entries_net_created ON entries(network_hash, created_at) WHERE network_hash IS NOT NULL;

CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL,
    expires_at INTEGER NOT NULL,
    created_at INTEGER NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);

CREATE TABLE IF NOT EXISTS rate_limits (
    bucket_key TEXT PRIMARY KEY,
    hits INTEGER NOT NULL DEFAULT 0,
    reset_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_rate_limits_reset ON rate_limits(reset_at);

CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
);
`;

export function getLogsWorkerSource(): string {
  return `// logs.my.id — Production Cloudflare Worker + D1
// Version: ${LOGS_WORKER_VERSION}
// Database: ${LOGS_DB_NAME} (ID: ${LOGS_DB_ID})
// Auth: Google Identity Services (ID token verified server-side)
// Anti-Spam: Cloudflare Turnstile + HMAC-hashed IP-prefix rate limits + Honeypot + Link guard

const DEFAULT_ENABLED_CATEGORIES = [
  "makan",
  "minum",
  "belanja",
  "uang_masuk",
  "menstrual",
  "pekerjaan",
  "diary",
];

const ALLOWED_CATEGORIES = new Set([
  "makan",
  "minum",
  "belanja",
  "uang_masuk",
  "menstrual",
  "pekerjaan",
  "diary",
  "olahraga",
  "tidur",
  "kesehatan",
  "ibadah",
  "mood",
  "belajar",
  "transport",
  "tagihan",
  "tabungan",
  "hobi",
  "keluarga",
]);

const ALLOWED_CUSTOM_COLORS = new Set([
  "emerald", "teal", "cyan", "sky", "indigo", "violet",
  "pink", "rose", "orange", "amber", "lime", "slate",
]);
const ALLOWED_AMOUNT_TYPES = new Set(["expense", "income", "none"]);
const MAX_CUSTOM_CATEGORIES = 30;
const ALLOWED_DEFAULT_MODES = new Set(["last_used", "most_used", "fixed"]);

const RESERVED_USERNAMES = new Set([
  "admin",
  "api",
  "app",
  "auth",
  "blog",
  "diary",
  "help",
  "home",
  "login",
  "logout",
  "logs",
  "privacy",
  "public",
  "root",
  "settings",
  "setup",
  "signin",
  "signup",
  "support",
  "terms",
  "tentang",
  "kontak",
  "privasi",
  "ketentuan",
  "disclaimer",
  "sitemap",
  "robots",
]);

const SESSION_TTL_SEC = 60 * 60 * 24 * 30; // 30 days
let schemaBootstrapped = false;

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      ...extraHeaders,
    },
  });
}

function nowSec() {
  return Math.floor(Date.now() / 1000);
}

function getCookie(request, name) {
  const cookieHeader = request.headers.get("Cookie") || "";
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    if (part.slice(0, idx).trim() === name) {
      try {
        return decodeURIComponent(part.slice(idx + 1).trim());
      } catch (_e) {
        return "";
      }
    }
  }
  return "";
}

function getBearerToken(request) {
  const auth = request.headers.get("Authorization") || "";
  const m = auth.match(/^Bearer\\s+([A-Za-z0-9_-]{32,128})$/);
  return m ? m[1] : "";
}

function randomTokenHex(bytes = 32) {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("");
}

async function sha256Hex(input) {
  const data = new TextEncoder().encode(String(input || ""));
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

function getIpPrefix(ip) {
  const raw = String(ip || "").split(",")[0].trim().toLowerCase();
  if (!raw) return "";
  if (raw.includes(":")) {
    const parts = raw.split(":");
    const out = [];
    for (let i = 0; i < 4; i++) out.push((parts[i] || "0").padStart(4, "0"));
    return out.join(":") + "::/64";
  }
  const oct = raw.split(".");
  if (oct.length >= 3) return oct.slice(0, 3).join(".") + ".0/24";
  return "";
}

async function computeNetworkHashBytes(env, ip) {
  const salt = String(env.NETWORK_SALT || "").trim();
  if (!salt) return null;
  const prefix = getIpPrefix(ip);
  if (!prefix) return null;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(salt),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(prefix));
  return new Uint8Array(sig).slice(0, 8);
}

async function ensureSchema(env) {
  if (schemaBootstrapped) return;
  await env.DB.batch([
    env.DB.prepare(\`CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      google_sub TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL UNIQUE,
      username TEXT NOT NULL UNIQUE,
      phone TEXT NOT NULL DEFAULT '',
      alias_email_public INTEGER NOT NULL DEFAULT 0,
      alias_phone_public INTEGER NOT NULL DEFAULT 0,
      display_name TEXT NOT NULL DEFAULT '',
      bio TEXT NOT NULL DEFAULT '',
      avatar_url TEXT NOT NULL DEFAULT '',
      lang TEXT NOT NULL DEFAULT 'id',
      currency_code TEXT NOT NULL DEFAULT 'IDR',
      calendar_public INTEGER NOT NULL DEFAULT 0,
      timeline_public INTEGER NOT NULL DEFAULT 0,
      hide_amounts_public INTEGER NOT NULL DEFAULT 1,
      hide_menstrual_public INTEGER NOT NULL DEFAULT 1,
      hidden_categories_public TEXT NOT NULL DEFAULT '["menstrual"]',
      enabled_categories TEXT NOT NULL DEFAULT '["makan","minum","belanja","uang_masuk","menstrual","pekerjaan","diary"]',
      custom_categories TEXT NOT NULL DEFAULT '[]',
      default_category_mode TEXT NOT NULL DEFAULT 'last_used',
      default_category TEXT NOT NULL DEFAULT 'diary',
      last_used_category TEXT NOT NULL DEFAULT '',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    )\`),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_users_username ON users(username)"),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_users_email ON users(email)"),
    env.DB.prepare(\`CREATE TABLE IF NOT EXISTS entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      entry_date TEXT NOT NULL,
      entry_time TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'diary',
      amount REAL NOT NULL DEFAULT 0,
      note TEXT NOT NULL,
      is_public INTEGER NOT NULL DEFAULT 1,
      network_hash BLOB DEFAULT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )\`),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_entries_user_date ON entries(user_id, entry_date, entry_time)"),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_entries_user_cat ON entries(user_id, category, entry_date)"),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_entries_net_created ON entries(network_hash, created_at) WHERE network_hash IS NOT NULL"),
    env.DB.prepare(\`CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      expires_at INTEGER NOT NULL,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )\`),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id)"),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at)"),
    env.DB.prepare(\`CREATE TABLE IF NOT EXISTS rate_limits (
      bucket_key TEXT PRIMARY KEY,
      hits INTEGER NOT NULL DEFAULT 0,
      reset_at INTEGER NOT NULL
    )\`),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)"),
  ]);
  // Idempotent column migrations for existing logsmyid-db tables
  const alters = [
    "ALTER TABLE users ADD COLUMN phone TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE users ADD COLUMN alias_email_public INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE users ADD COLUMN alias_phone_public INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE users ADD COLUMN hidden_categories_public TEXT NOT NULL DEFAULT '[\\\"menstrual\\\"]'",
    "ALTER TABLE users ADD COLUMN enabled_categories TEXT NOT NULL DEFAULT '[\\\"makan\\\",\\\"minum\\\",\\\"belanja\\\",\\\"uang_masuk\\\",\\\"menstrual\\\",\\\"pekerjaan\\\",\\\"diary\\\"]'",
    "ALTER TABLE users ADD COLUMN default_category_mode TEXT NOT NULL DEFAULT 'last_used'",
    "ALTER TABLE users ADD COLUMN default_category TEXT NOT NULL DEFAULT 'diary'",
    "ALTER TABLE users ADD COLUMN last_used_category TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE users ADD COLUMN currency_code TEXT NOT NULL DEFAULT 'IDR'",
    "ALTER TABLE users ADD COLUMN custom_categories TEXT NOT NULL DEFAULT '[]'",
  ];
  for (const sql of alters) {
    try {
      await env.DB.prepare(sql).run();
    } catch (_e) {
      // Column already exists
    }
  }
  try {
    await env.DB.prepare("CREATE UNIQUE INDEX IF NOT EXISTS idx_users_phone_unique ON users(phone) WHERE phone != ''").run();
  } catch (_e) {
    // Index already exists
  }
  schemaBootstrapped = true;
}

function isSameOriginMutation(request, url) {
  if (getBearerToken(request)) return true;
  const origin = request.headers.get("Origin");
  if (!origin) return false;
  try {
    const o = new URL(origin);
    return o.host === url.host;
  } catch (_e) {
    return false;
  }
}

async function checkRateLimit(env, bucketKey, maxHits, windowSec) {
  const t = nowSec();
  const row = await env.DB.prepare(
    "SELECT hits, reset_at FROM rate_limits WHERE bucket_key = ?"
  ).bind(bucketKey).first();

  if (!row || Number(row.reset_at) <= t) {
    await env.DB.prepare(
      "INSERT OR REPLACE INTO rate_limits (bucket_key, hits, reset_at) VALUES (?, 1, ?)"
    ).bind(bucketKey, t + windowSec).run();
    return true;
  }
  const hits = Number(row.hits) + 1;
  if (hits > maxHits) return false;
  await env.DB.prepare(
    "UPDATE rate_limits SET hits = ? WHERE bucket_key = ?"
  ).bind(hits, bucketKey).run();
  return true;
}

async function verifyTurnstile(env, token, ip) {
  const secret = String(env.TURNSTILE_SECRET_KEY || "").trim();
  if (!secret) return true;
  if (!token || typeof token !== "string") return false;
  const body = new FormData();
  body.append("secret", secret);
  body.append("response", token);
  if (ip) body.append("remoteip", ip);
  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body,
  });
  const data = await res.json();
  return Boolean(data && data.success);
}

async function verifyGoogleIdToken(env, idToken) {
  const clientId = String(env.GOOGLE_CLIENT_ID || "").trim();
  if (!clientId) {
    throw new Error("GOOGLE_CLIENT_ID belum dikonfigurasi pada Cloudflare Worker.");
  }
  if (!idToken || typeof idToken !== "string" || idToken.length > 4096) {
    return null;
  }
  const res = await fetch(
    "https://oauth2.googleapis.com/tokeninfo?id_token=" + encodeURIComponent(idToken)
  );
  if (!res.ok) return null;
  const payload = await res.json();
  const issOk =
    payload.iss === "https://accounts.google.com" || payload.iss === "accounts.google.com";
  const audOk = payload.aud === clientId;
  const verified = payload.email_verified === true || payload.email_verified === "true";
  const expOk = Number(payload.exp || 0) > nowSec();
  if (!issOk || !audOk || !verified || !expOk || !payload.sub || !payload.email) {
    return null;
  }
  const rawPic = String(payload.picture || "");
  const safeAvatar = /^https:\\/\\//.test(rawPic) ? rawPic.slice(0, 300) : "";
  return {
    sub: String(payload.sub),
    email: String(payload.email).toLowerCase(),
    name: String(payload.name || payload.email.split("@")[0]).slice(0, 60),
    picture: safeAvatar,
  };
}

function sanitizeUsername(raw) {
  return String(raw || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, "")
    .slice(0, 28);
}

function isValidUsername(u) {
  return /^[a-z0-9][a-z0-9_]{2,27}$/.test(u) && !RESERVED_USERNAMES.has(u);
}

function isValidDateStr(s) {
  if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

function isValidTimeStr(s) {
  return /^([01]\\d|2[0-3]):[0-5]\\d$/.test(s);
}

function hasSpamLinks(text) {
  const lower = String(text || "").toLowerCase();
  if (/javascript:|data:|vbscript:/i.test(lower)) return true;
  const urls = lower.match(/https?:\\/\\/[^\\s]+/g) || [];
  return urls.length > 2;
}

function emailToAlias(email) {
  return String(email || "")
    .trim()
    .toLowerCase()
    .replace("@", "_")
    .replace(/[^a-z0-9._-]/g, "")
    .slice(0, 64);
}

function normalizePhoneDigits(raw) {
  const digits = String(raw || "").replace(/\\D+/g, "");
  if (!digits) return "";
  if (digits.startsWith("62") && digits.length >= 10) {
    return ("0" + digits.slice(2)).slice(0, 16);
  }
  return digits.slice(0, 16);
}

function isValidPhoneAlias(raw) {
  const digits = normalizePhoneDigits(raw);
  return digits.length === 0 || (digits.length >= 8 && digits.length <= 16);
}

function sanitizePublicIdentifier(raw) {
  const s = String(raw || "").trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9._-]{2,63}$/.test(s)) return "";
  if (s.includes("..") || s.endsWith(".")) return "";
  return s;
}

function sanitizeCurrencyCode(raw) {
  const code = String(raw || "").trim().toUpperCase().replace(/[^A-Z]/g, "");
  return /^[A-Z]{3}$/.test(code) ? code : "IDR";
}

function sanitizeCustomCategories(input) {
  let list = input;
  if (typeof input === "string") {
    try {
      list = JSON.parse(input);
    } catch (_e) {
      return [];
    }
  }
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const out = [];
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const id = String(item.id || "").trim().toLowerCase();
    const label = String(item.label || "").trim().slice(0, 32);
    if (!/^custom_[a-z0-9_]{1,40}$/.test(id) || !label || seen.has(id)) continue;
    const color = ALLOWED_CUSTOM_COLORS.has(item.color) ? item.color : "emerald";
    const amount_type = ALLOWED_AMOUNT_TYPES.has(item.amount_type) ? item.amount_type : "expense";
    seen.add(id);
    out.push({ id, label, color, amount_type });
    if (out.length >= MAX_CUSTOM_CATEGORIES) break;
  }
  return out;
}

function isAllowedCategoryForUser(category, customCats) {
  if (ALLOWED_CATEGORIES.has(category)) return true;
  return (customCats || []).some((c) => c.id === category);
}

function getCategoryAmountTypeForUser(category, customCats) {
  if (category === "uang_masuk") return "income";
  if (ALLOWED_CATEGORIES.has(category)) return "expense";
  const found = (customCats || []).find((c) => c.id === category);
  return found ? found.amount_type : "expense";
}

function sanitizeAmount(raw) {
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.min(1000000000, Math.round(n * 100) / 100);
}

function sanitizeEnabledCategories(input, customCats = []) {
  let list = input;
  if (typeof input === "string") {
    try {
      list = JSON.parse(input);
    } catch (_e) {
      return [...DEFAULT_ENABLED_CATEGORIES];
    }
  }
  if (!Array.isArray(list)) return [...DEFAULT_ENABLED_CATEGORIES];
  const customSet = new Set((customCats || []).map((c) => c.id));
  const out = [];
  for (const raw of list) {
    const c = String(raw || "").trim();
    if ((ALLOWED_CATEGORIES.has(c) || customSet.has(c)) && !out.includes(c)) out.push(c);
  }
  return out.length > 0 ? out : [...DEFAULT_ENABLED_CATEGORIES];
}

function sanitizeHiddenCategories(input, legacyHideMenstrual = true, customCats = []) {
  let list = input;
  if (typeof input === "string") {
    try {
      list = JSON.parse(input);
    } catch (_e) {
      return legacyHideMenstrual ? ["menstrual"] : [];
    }
  }
  if (!Array.isArray(list)) return legacyHideMenstrual ? ["menstrual"] : [];
  const customSet = new Set((customCats || []).map((c) => c.id));
  const out = [];
  for (const raw of list) {
    const c = String(raw || "").trim();
    if ((ALLOWED_CATEGORIES.has(c) || customSet.has(c)) && !out.includes(c)) out.push(c);
  }
  return out;
}

function buildPublicAliases(u) {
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

function mapUserRow(row) {
  const customCats = sanitizeCustomCategories(row.custom_categories);
  const mode = ALLOWED_DEFAULT_MODES.has(row.default_category_mode)
    ? row.default_category_mode
    : "last_used";
  const defCat = isAllowedCategoryForUser(row.default_category, customCats) ? row.default_category : "diary";
  const lastCat = row.last_used_category && isAllowedCategoryForUser(row.last_used_category, customCats)
    ? row.last_used_category
    : null;
  const hiddenCats = sanitizeHiddenCategories(
    row.hidden_categories_public,
    Boolean(Number(row.hide_menstrual_public)),
    customCats
  );
  return {
    id: Number(row.id),
    email: String(row.email),
    username: String(row.username),
    phone: String(row.phone || ""),
    alias_email_public: Boolean(Number(row.alias_email_public)),
    alias_phone_public: Boolean(Number(row.alias_phone_public)),
    display_name: String(row.display_name || ""),
    bio: String(row.bio || ""),
    avatar_url: String(row.avatar_url || ""),
    lang: row.lang === "en" ? "en" : "id",
    currency_code: sanitizeCurrencyCode(row.currency_code),
    calendar_public: Boolean(Number(row.calendar_public)),
    timeline_public: Boolean(Number(row.timeline_public)),
    hide_amounts_public: Boolean(Number(row.hide_amounts_public)),
    hide_menstrual_public: hiddenCats.includes("menstrual"),
    hidden_categories_public: hiddenCats,
    enabled_categories: sanitizeEnabledCategories(row.enabled_categories, customCats),
    custom_categories: customCats,
    default_category_mode: mode,
    default_category: defCat,
    last_used_category: lastCat,
    created_at: Number(row.created_at),
  };
}

function mapEntryRow(row, hideAmount = false) {
  return {
    id: Number(row.id),
    user_id: Number(row.user_id),
    entry_date: String(row.entry_date),
    entry_time: String(row.entry_time),
    category: String(row.category || "diary"),
    amount: hideAmount ? 0 : sanitizeAmount(row.amount),
    note: String(row.note || ""),
    is_public: Boolean(Number(row.is_public)),
    created_at: Number(row.created_at),
    updated_at: Number(row.updated_at),
  };
}

function csvSafeCell(val) {
  let s = String(val ?? "");
  if (/^[=+\\-@\\t\\r]/.test(s)) s = "'" + s;
  return '"' + s.replace(/"/g, '""') + '"';
}

async function getSessionUser(request, env) {
  const token = getBearerToken(request) || getCookie(request, "logs_session");
  if (!token) return null;
  const hash = await sha256Hex(token);
  const row = await env.DB.prepare(
    "SELECT u.* FROM sessions s INNER JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?"
  ).bind(hash, nowSec()).first();
  return row ? { user: mapUserRow(row), tokenHash: hash } : null;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method.toUpperCase();
    const ip = request.headers.get("CF-Connecting-IP") || "";

    await ensureSchema(env);

    // 1. Public Config
    if (path === "/api/public-config" && method === "GET") {
      return json({
        domain: "logs.my.id",
        databaseName: "${LOGS_DB_NAME}",
        databaseId: "${LOGS_DB_ID}",
        googleClientId: String(env.GOOGLE_CLIENT_ID || "").trim(),
        turnstileSiteKey: String(env.TURNSTILE_SITE_KEY || "").trim(),
        antiSpam: {
          turnstile: Boolean(String(env.TURNSTILE_SECRET_KEY || "").trim()),
          rateLimit: true,
          honeypot: true,
          linkGuard: true,
        },
      });
    }

    // 2. Google Sign-In
    if (path === "/api/auth/google" && method === "POST") {
      const netBytes = await computeNetworkHashBytes(env, ip);
      const netKey = netBytes
        ? "auth:" + Array.from(netBytes, (b) => b.toString(16).padStart(2, "0")).join("")
        : "auth:global";
      if (!(await checkRateLimit(env, netKey, 20, 300))) {
        return json({ error: "Terlalu banyak percobaan login. Coba lagi dalam 5 menit." }, 429);
      }

      const body = await request.json().catch(() => ({}));
      if (body.website) return json({ error: "Permintaan ditolak." }, 400);
      if (!(await verifyTurnstile(env, body.turnstileToken, ip))) {
        return json({ error: "Verifikasi anti-spam gagal." }, 403);
      }

      let gUser;
      try {
        gUser = await verifyGoogleIdToken(env, body.credential);
      } catch (err) {
        return json({ error: err.message }, 503);
      }
      if (!gUser) {
        return json({ error: "Token Google tidak valid atau kedaluwarsa." }, 401);
      }

      const ts = nowSec();
      let row = await env.DB.prepare("SELECT * FROM users WHERE google_sub = ?").bind(gUser.sub).first();
      if (!row) {
        const base = sanitizeUsername(gUser.email.split("@")[0]) || "pengguna";
        let candidate = base.length >= 3 ? base : base + "log";
        if (RESERVED_USERNAMES.has(candidate)) candidate = candidate + "_id";
        const exists = await env.DB.prepare("SELECT id FROM users WHERE username = ?").bind(candidate).first();
        if (exists) candidate = candidate.slice(0, 22) + "_" + Math.floor(1000 + Math.random() * 8999);

        await env.DB.prepare(
          \`INSERT INTO users (google_sub, email, username, display_name, avatar_url, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)\`
        ).bind(gUser.sub, gUser.email, candidate, gUser.name, gUser.picture, ts, ts).run();
        row = await env.DB.prepare("SELECT * FROM users WHERE google_sub = ?").bind(gUser.sub).first();
      } else {
        await env.DB.prepare(
          "UPDATE users SET email = ?, avatar_url = ?, updated_at = ? WHERE id = ?"
        ).bind(gUser.email, gUser.picture || row.avatar_url, ts, row.id).run();
        row = await env.DB.prepare("SELECT * FROM users WHERE id = ?").bind(row.id).first();
      }

      const rawToken = randomTokenHex(32);
      const tokenHash = await sha256Hex(rawToken);
      await env.DB.prepare(
        "INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)"
      ).bind(tokenHash, row.id, ts + SESSION_TTL_SEC, ts).run();

      const cookie =
        "logs_session=" + rawToken +
        "; HttpOnly; Secure; SameSite=None; Partitioned; Path=/; Max-Age=" + SESSION_TTL_SEC;
      return json({ token: rawToken, user: mapUserRow(row) }, 200, { "Set-Cookie": cookie });
    }

    // 3. Logout
    if (path === "/api/auth/logout" && method === "POST") {
      if (!isSameOriginMutation(request, url)) return json({ error: "CSRF check failed." }, 403);
      const sess = await getSessionUser(request, env);
      if (sess) {
        await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(sess.tokenHash).run();
      }
      return json(
        { ok: true },
        200,
        { "Set-Cookie": "logs_session=; HttpOnly; Secure; SameSite=None; Partitioned; Path=/; Max-Age=0" }
      );
    }

    // 4. Current User Profile
    if (path === "/api/me" && method === "GET") {
      const sess = await getSessionUser(request, env);
      if (!sess) return json({ error: "Belum login." }, 401);
      return json({ user: sess.user });
    }

    if (path === "/api/me" && method === "PATCH") {
      if (!isSameOriginMutation(request, url)) return json({ error: "CSRF check failed." }, 403);
      const sess = await getSessionUser(request, env);
      if (!sess) return json({ error: "Belum login." }, 401);
      const body = await request.json().catch(() => ({}));
      if (body.website) return json({ error: "Permintaan ditolak." }, 400);

      let nextUsername = sess.user.username;
      if (typeof body.username === "string") {
        const cleaned = sanitizeUsername(body.username);
        if (!isValidUsername(cleaned)) {
          return json({ error: "Username harus 3–28 karakter (huruf kecil, angka, garis bawah) dan bukan kata terlarang." }, 400);
        }
        if (cleaned !== sess.user.username) {
          const taken = await env.DB.prepare(
            "SELECT id FROM users WHERE username = ? AND id != ?"
          ).bind(cleaned, sess.user.id).first();
          if (taken) return json({ error: "Username tersebut sudah dipakai." }, 409);
          nextUsername = cleaned;
        }
      }

      let nextPhone = sess.user.phone;
      if (typeof body.phone === "string") {
        const cleanedPhone = normalizePhoneDigits(body.phone);
        if (!isValidPhoneAlias(cleanedPhone)) {
          return json({ error: "Nomor telepon harus terdiri dari 8–16 digit." }, 400);
        }
        if (cleanedPhone && cleanedPhone !== sess.user.phone) {
          const takenPhone = await env.DB.prepare(
            "SELECT id FROM users WHERE phone = ? AND id != ?"
          ).bind(cleanedPhone, sess.user.id).first();
          if (takenPhone) return json({ error: "Nomor telepon tersebut sudah digunakan akun lain." }, 409);
        }
        nextPhone = cleanedPhone;
      }

      const aliasEmailPublic = typeof body.alias_email_public === "boolean"
        ? (body.alias_email_public ? 1 : 0)
        : (sess.user.alias_email_public ? 1 : 0);
      const aliasPhonePublic = nextPhone
        ? (typeof body.alias_phone_public === "boolean" ? (body.alias_phone_public ? 1 : 0) : (sess.user.alias_phone_public ? 1 : 0))
        : 0;
      const customCats = Array.isArray(body.custom_categories)
        ? sanitizeCustomCategories(body.custom_categories)
        : sess.user.custom_categories;
      const enabledCats = Array.isArray(body.enabled_categories)
        ? sanitizeEnabledCategories(body.enabled_categories, customCats)
        : sanitizeEnabledCategories(sess.user.enabled_categories, customCats);
      const defaultMode = typeof body.default_category_mode === "string" && ALLOWED_DEFAULT_MODES.has(body.default_category_mode)
        ? body.default_category_mode
        : sess.user.default_category_mode;
      const defaultCategoryCandidate = typeof body.default_category === "string" && isAllowedCategoryForUser(body.default_category, customCats)
        ? body.default_category
        : sess.user.default_category;
      const defaultCategory = isAllowedCategoryForUser(defaultCategoryCandidate, customCats)
        ? defaultCategoryCandidate
        : (enabledCats[0] || "diary");

      const displayName = typeof body.display_name === "string"
        ? body.display_name.trim().slice(0, 60)
        : sess.user.display_name;
      const bio = typeof body.bio === "string"
        ? body.bio.trim().slice(0, 180)
        : sess.user.bio;
      const lang = body.lang === "en" ? "en" : body.lang === "id" ? "id" : sess.user.lang;
      const currencyCode = typeof body.currency_code === "string"
        ? sanitizeCurrencyCode(body.currency_code)
        : sess.user.currency_code;
      const calendarPublic = typeof body.calendar_public === "boolean" ? (body.calendar_public ? 1 : 0) : (sess.user.calendar_public ? 1 : 0);
      const timelinePublic = typeof body.timeline_public === "boolean" ? (body.timeline_public ? 1 : 0) : (sess.user.timeline_public ? 1 : 0);
      const hideAmounts = typeof body.hide_amounts_public === "boolean" ? (body.hide_amounts_public ? 1 : 0) : (sess.user.hide_amounts_public ? 1 : 0);
      let hiddenCats = Array.isArray(body.hidden_categories_public)
        ? sanitizeHiddenCategories(body.hidden_categories_public, true, customCats)
        : sanitizeHiddenCategories(sess.user.hidden_categories_public, true, customCats);
      if (!Array.isArray(body.hidden_categories_public) && typeof body.hide_menstrual_public === "boolean") {
        const set = new Set(hiddenCats);
        if (body.hide_menstrual_public) set.add("menstrual");
        else set.delete("menstrual");
        hiddenCats = Array.from(set);
      }
      const hideMenstrual = hiddenCats.includes("menstrual") ? 1 : 0;

      await env.DB.prepare(
        \`UPDATE users
         SET username = ?, phone = ?, alias_email_public = ?, alias_phone_public = ?,
             display_name = ?, bio = ?, lang = ?, currency_code = ?,
             calendar_public = ?, timeline_public = ?, hide_amounts_public = ?,
             hide_menstrual_public = ?, hidden_categories_public = ?, enabled_categories = ?,
             custom_categories = ?, default_category_mode = ?, default_category = ?, updated_at = ?
         WHERE id = ?\`
      ).bind(
        nextUsername,
        nextPhone,
        aliasEmailPublic,
        aliasPhonePublic,
        displayName,
        bio,
        lang,
        currencyCode,
        calendarPublic,
        timelinePublic,
        hideAmounts,
        hideMenstrual,
        JSON.stringify(hiddenCats),
        JSON.stringify(enabledCats),
        JSON.stringify(customCats),
        defaultMode,
        defaultCategory,
        nowSec(),
        sess.user.id
      ).run();

      const updated = await env.DB.prepare("SELECT * FROM users WHERE id = ?").bind(sess.user.id).first();
      return json({ user: mapUserRow(updated) });
    }

    if (path === "/api/me" && method === "DELETE") {
      if (!isSameOriginMutation(request, url)) return json({ error: "CSRF check failed." }, 403);
      const sess = await getSessionUser(request, env);
      if (!sess) return json({ error: "Belum login." }, 401);
      await env.DB.prepare("DELETE FROM users WHERE id = ?").bind(sess.user.id).run();
      return json(
        { ok: true },
        200,
        { "Set-Cookie": "logs_session=; HttpOnly; Secure; SameSite=None; Partitioned; Path=/; Max-Age=0" }
      );
    }

    // 5. Private Entries CRUD
    if (path === "/api/entries" && method === "GET") {
      const sess = await getSessionUser(request, env);
      if (!sess) return json({ error: "Belum login." }, 401);
      const month = String(url.searchParams.get("month") || "").trim();
      const hasMonth = /^\\d{4}-\\d{2}$/.test(month);
      const stmt = hasMonth
        ? env.DB.prepare(
            "SELECT * FROM entries WHERE user_id = ? AND entry_date LIKE ? ORDER BY entry_date ASC, entry_time ASC, id ASC"
          ).bind(sess.user.id, month + "-%")
        : env.DB.prepare(
            "SELECT * FROM entries WHERE user_id = ? ORDER BY entry_date DESC, entry_time DESC, id DESC LIMIT 500"
          ).bind(sess.user.id);
      const { results } = await stmt.all();
      return json({ entries: (results || []).map((r) => mapEntryRow(r, false)) });
    }

    if (path === "/api/entries" && method === "POST") {
      if (!isSameOriginMutation(request, url)) return json({ error: "CSRF check failed." }, 403);
      const sess = await getSessionUser(request, env);
      if (!sess) return json({ error: "Belum login." }, 401);
      const body = await request.json().catch(() => ({}));
      if (body.website) return json({ error: "Permintaan ditolak." }, 400);

      if (!(await checkRateLimit(env, "entry_u:" + sess.user.id, 30, 300))) {
        return json({ error: "Batas kecepatan tercapai. Tunggu sebentar sebelum menambah catatan." }, 429);
      }
      const netBytes = await computeNetworkHashBytes(env, ip);
      if (netBytes) {
        const nk = "entry_n:" + Array.from(netBytes, (b) => b.toString(16).padStart(2, "0")).join("");
        if (!(await checkRateLimit(env, nk, 60, 300))) {
          return json({ error: "Terlalu banyak aktivitas dari jaringan ini." }, 429);
        }
      }
      if (!(await verifyTurnstile(env, body.turnstileToken, ip))) {
        return json({ error: "Verifikasi anti-spam Turnstile gagal." }, 403);
      }

      const entryDate = String(body.entry_date || "").trim();
      const entryTime = String(body.entry_time || "").trim();
      const category = String(body.category || "diary").trim();
      const rawAmount = sanitizeAmount(body.amount);
      const amount = getCategoryAmountTypeForUser(category, sess.user.custom_categories) === "none" ? 0 : rawAmount;
      const note = String(body.note || "").trim();
      const isPublic = body.is_public === false ? 0 : 1;

      if (!isValidDateStr(entryDate)) return json({ error: "Format tanggal tidak valid." }, 400);
      if (!isValidTimeStr(entryTime)) return json({ error: "Format jam tidak valid." }, 400);
      if (!isAllowedCategoryForUser(category, sess.user.custom_categories)) return json({ error: "Kategori tidak valid." }, 400);
      if (note.length < 1 || note.length > 500) return json({ error: "Catatan wajib diisi (maks 500 karakter)." }, 400);
      if (hasSpamLinks(note)) return json({ error: "Maksimal 2 tautan aman per catatan." }, 400);

      const ts = nowSec();
      const dup = await env.DB.prepare(
        "SELECT id FROM entries WHERE user_id = ? AND entry_date = ? AND entry_time = ? AND note = ? AND created_at > ?"
      ).bind(sess.user.id, entryDate, entryTime, note, ts - 20).first();
      if (dup) return json({ error: "Catatan duplikat terdeteksi." }, 409);

      const info = await env.DB.prepare(
        \`INSERT INTO entries (user_id, entry_date, entry_time, category, amount, note, is_public, network_hash, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)\`
      ).bind(sess.user.id, entryDate, entryTime, category, amount, note, isPublic, netBytes, ts, ts).run();

      await env.DB.prepare(
        "UPDATE users SET last_used_category = ?, updated_at = ? WHERE id = ?"
      ).bind(category, ts, sess.user.id).run();

      const inserted = await env.DB.prepare(
        "SELECT * FROM entries WHERE id = ? AND user_id = ?"
      ).bind(info.meta.last_row_id, sess.user.id).first();
      return json({ entry: mapEntryRow(inserted, false), last_used_category: category }, 201);
    }

    if (path === "/api/entries/export" && method === "GET") {
      const sess = await getSessionUser(request, env);
      if (!sess) return json({ error: "Belum login." }, 401);
      const format = url.searchParams.get("format") === "csv" ? "csv" : "json";
      const { results } = await env.DB.prepare(
        "SELECT * FROM entries WHERE user_id = ? ORDER BY entry_date ASC, entry_time ASC"
      ).bind(sess.user.id).all();
      const rows = (results || []).map((r) => mapEntryRow(r, false));
      if (format === "csv") {
        const lines = ["date,time,category,amount,is_public,note"];
        for (const r of rows) {
          lines.push(
            [r.entry_date, r.entry_time, r.category, r.amount, r.is_public ? 1 : 0, r.note]
              .map(csvSafeCell)
              .join(",")
          );
        }
        return new Response(lines.join("\\n"), {
          headers: {
            "Content-Type": "text/csv; charset=utf-8",
            "Content-Disposition": 'attachment; filename="logs-my-id-backup.csv"',
            "Cache-Control": "no-store",
          },
        });
      }
      return json(
        { exported_at: new Date().toISOString(), username: sess.user.username, entries: rows },
        200,
        { "Content-Disposition": 'attachment; filename="logs-my-id-backup.json"' }
      );
    }

    const entryIdMatch = path.match(/^\\/api\\/entries\\/(\\d+)$/);
    if (entryIdMatch && (method === "PATCH" || method === "DELETE")) {
      if (!isSameOriginMutation(request, url)) return json({ error: "CSRF check failed." }, 403);
      const sess = await getSessionUser(request, env);
      if (!sess) return json({ error: "Belum login." }, 401);
      const entryId = Number(entryIdMatch[1]);
      const existing = await env.DB.prepare(
        "SELECT * FROM entries WHERE id = ? AND user_id = ?"
      ).bind(entryId, sess.user.id).first();
      if (!existing) return json({ error: "Catatan tidak ditemukan." }, 404);

      if (method === "DELETE") {
        await env.DB.prepare("DELETE FROM entries WHERE id = ? AND user_id = ?").bind(entryId, sess.user.id).run();
        return json({ ok: true });
      }

      const body = await request.json().catch(() => ({}));
      const entryDate = typeof body.entry_date === "string" ? body.entry_date.trim() : existing.entry_date;
      const entryTime = typeof body.entry_time === "string" ? body.entry_time.trim() : existing.entry_time;
      const category = typeof body.category === "string" ? body.category.trim() : existing.category;
      const rawAmount = body.amount !== undefined ? sanitizeAmount(body.amount) : sanitizeAmount(existing.amount);
      const amount = getCategoryAmountTypeForUser(category, sess.user.custom_categories) === "none" ? 0 : rawAmount;
      const note = typeof body.note === "string" ? body.note.trim() : existing.note;
      const isPublic = typeof body.is_public === "boolean" ? (body.is_public ? 1 : 0) : Number(existing.is_public);

      if (!isValidDateStr(entryDate)) return json({ error: "Format tanggal tidak valid." }, 400);
      if (!isValidTimeStr(entryTime)) return json({ error: "Format jam tidak valid." }, 400);
      if (!isAllowedCategoryForUser(category, sess.user.custom_categories)) return json({ error: "Kategori tidak valid." }, 400);
      if (note.length < 1 || note.length > 500) return json({ error: "Catatan wajib diisi (maks 500 karakter)." }, 400);
      if (hasSpamLinks(note)) return json({ error: "Maksimal 2 tautan aman per catatan." }, 400);

      await env.DB.prepare(
        \`UPDATE entries
         SET entry_date = ?, entry_time = ?, category = ?, amount = ?, note = ?, is_public = ?, updated_at = ?
         WHERE id = ? AND user_id = ?\`
      ).bind(entryDate, entryTime, category, amount, note, isPublic, nowSec(), entryId, sess.user.id).run();
      const updated = await env.DB.prepare("SELECT * FROM entries WHERE id = ? AND user_id = ?").bind(entryId, sess.user.id).first();
      return json({ entry: mapEntryRow(updated, false) });
    }

    // 6. Public Profile Endpoint (supports @username, opt-in @username_gmail.com, opt-in @08156677668)
    const pubMatch = path.match(/^\\/api\\/public\\/([a-z0-9][a-z0-9._-]{2,63})$/i);
    if (pubMatch && method === "GET") {
      const identifier = sanitizePublicIdentifier(pubMatch[1]);
      if (!identifier) return json({ error: "Pengguna tidak ditemukan." }, 404);
      const monthParam = String(url.searchParams.get("month") || "").trim();
      const now = new Date();
      const month = /^\\d{4}-\\d{2}$/.test(monthParam)
        ? monthParam
        : now.getUTCFullYear() + "-" + String(now.getUTCMonth() + 1).padStart(2, "0");

      let uRow = await env.DB.prepare("SELECT * FROM users WHERE username = ?").bind(identifier).first();
      if (!uRow && /^\\d{8,16}$/.test(identifier)) {
        const phoneNorm = normalizePhoneDigits(identifier);
        uRow = await env.DB.prepare(
          "SELECT * FROM users WHERE phone = ? AND alias_phone_public = 1"
        ).bind(phoneNorm).first();
      }
      if (!uRow && identifier.includes("_")) {
        uRow = await env.DB.prepare(
          "SELECT * FROM users WHERE REPLACE(LOWER(email), '@', '_') = ? AND alias_email_public = 1"
        ).bind(identifier).first();
      }
      if (!uRow) return json({ error: "Pengguna tidak ditemukan." }, 404);
      const u = mapUserRow(uRow);
      const hiddenSet = new Set(u.hidden_categories_public || []);
      const profilePublic = {
        username: u.username,
        display_name: u.display_name,
        bio: u.bio,
        avatar_url: u.avatar_url,
        lang: u.lang,
        currency_code: u.currency_code,
        custom_categories: (u.custom_categories || []).filter((c) => !hiddenSet.has(c.id)),
        calendar_public: u.calendar_public,
        timeline_public: u.timeline_public,
        hide_amounts_public: u.hide_amounts_public,
        hide_menstrual_public: hiddenSet.has("menstrual"),
        hidden_categories_public: u.hidden_categories_public || [],
        aliases: buildPublicAliases(u),
      };

      if (!u.calendar_public && !u.timeline_public) {
        return json({ profile: profilePublic, access: "private", month });
      }

      const { results } = await env.DB.prepare(
        "SELECT * FROM entries WHERE user_id = ? AND is_public = 1 AND entry_date LIKE ? ORDER BY entry_date ASC, entry_time ASC"
      ).bind(u.id, month + "-%").all();
      const filteredRows = (results || []).filter(
        (r) => !hiddenSet.has(String(r.category))
      );

      const byDay = new Map();
      for (const r of filteredRows) {
        const dk = String(r.entry_date);
        let agg = byDay.get(dk);
        if (!agg) {
          agg = {
            date: dk,
            count: 0,
            categories: [],
            spend: 0,
            income: 0,
            first_time: r.entry_time,
            last_time: r.entry_time,
          };
          byDay.set(dk, agg);
        }
        agg.count += 1;
        if (!agg.categories.includes(r.category)) agg.categories.push(r.category);
        if (!u.hide_amounts_public) {
          const amt = sanitizeAmount(r.amount);
          const amtType = getCategoryAmountTypeForUser(r.category, u.custom_categories);
          if (amtType === "income") agg.income += amt;
          else if (amtType === "expense") agg.spend += amt;
        }
        if (r.entry_time < agg.first_time) agg.first_time = r.entry_time;
        if (r.entry_time > agg.last_time) agg.last_time = r.entry_time;
      }

      if (u.calendar_public && !u.timeline_public) {
        return json({
          profile: profilePublic,
          access: "calendar_only",
          month,
          calendar_days: Array.from(byDay.values()),
        });
      }

      const mappedEntries = filteredRows.map((r) => mapEntryRow(r, u.hide_amounts_public));
      if (!u.calendar_public && u.timeline_public) {
        return json({
          profile: profilePublic,
          access: "timeline_only",
          month,
          entries: mappedEntries,
        });
      }

      return json({
        profile: profilePublic,
        access: "full",
        month,
        calendar_days: Array.from(byDay.values()),
        entries: mappedEntries,
      });
    }

    // SEO & AdSense crawler routes tailored strictly to logs.my.id
    if (path === "/robots.txt" && method === "GET") {
      return new Response(
        "User-agent: *\\nAllow: /\\nDisallow: /api/\\nSitemap: https://logs.my.id/sitemap.xml\\n",
        { status: 200, headers: { "Content-Type": "text/plain; charset=utf-8" } }
      );
    }

    if (path === "/sitemap.xml" && method === "GET") {
      const urls = [
        ["https://logs.my.id/", "weekly", "1.0"],
        ["https://logs.my.id/setup", "monthly", "0.6"],
        ["https://logs.my.id/tentang", "monthly", "0.7"],
        ["https://logs.my.id/kontak", "monthly", "0.6"],
        ["https://logs.my.id/privasi", "monthly", "0.5"],
        ["https://logs.my.id/ketentuan", "monthly", "0.5"],
        ["https://logs.my.id/disclaimer", "monthly", "0.5"],
      ];
      const xml =
        '<?xml version="1.0" encoding="UTF-8"?>\\n' +
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\\n' +
        urls
          .map(
            ([loc, freq, prio]) =>
              "  <url>\\n    <loc>" + loc + "</loc>\\n    <changefreq>" + freq + "</changefreq>\\n    <priority>" + prio + "</priority>\\n  </url>"
          )
          .join("\\n") +
        "\\n</urlset>\\n";
      return new Response(xml, {
        status: 200,
        headers: { "Content-Type": "application/xml; charset=utf-8" },
      });
    }

    // Serve SPA assets via Workers Static Assets binding if attached
    if (env.ASSETS && typeof env.ASSETS.fetch === "function") {
      return env.ASSETS.fetch(request);
    }

    return json({ status: "ok", service: "logs.my.id", database: "${LOGS_DB_NAME}", version: "${LOGS_WORKER_VERSION}" });
  },
};
`;
}
