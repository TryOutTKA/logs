-- Cloudflare D1 Schema for logs.my.id
-- Database: logsmyid-db (ID: 3d154727-2bfe-4f7a-b653-f0dd236d3dce)
-- Direct end-user architecture (no multi-tenant domains, no public comment threads).
-- Run via: wrangler d1 execute logsmyid-db --remote --file=./schema.sql
-- Or let the Worker auto-bootstrap on first request via ensureSchema().

-- 1. Users (authenticated exclusively via Google Account)
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    google_sub TEXT NOT NULL UNIQUE,
    email TEXT NOT NULL UNIQUE,
    username TEXT NOT NULL UNIQUE,
    phone TEXT NOT NULL DEFAULT '',                 -- optional normalized digits (8-16), e.g. 08156677668
    alias_email_public INTEGER NOT NULL DEFAULT 0,  -- 1=allow /@username_gmail.com alias
    alias_phone_public INTEGER NOT NULL DEFAULT 0,  -- 1=allow /@08156677668 alias
    display_name TEXT NOT NULL DEFAULT '',
    bio TEXT NOT NULL DEFAULT '',
    avatar_url TEXT NOT NULL DEFAULT '',
    lang TEXT NOT NULL DEFAULT 'id',                -- 'id' | 'en'
    currency_code TEXT NOT NULL DEFAULT 'IDR',      -- ISO 4217 3-letter currency code (e.g. IDR, USD, SGD, EUR)
    calendar_public INTEGER NOT NULL DEFAULT 0,     -- 0=private, 1=public
    timeline_public INTEGER NOT NULL DEFAULT 0,     -- 0=private, 1=public
    hide_amounts_public INTEGER NOT NULL DEFAULT 1, -- 1=strip financial amounts on public view
    hide_menstrual_public INTEGER NOT NULL DEFAULT 1, -- 1=hide menstrual entries on public view (synced)
    hidden_categories_public TEXT NOT NULL DEFAULT '["menstrual"]', -- JSON array of categories hidden on public view
    enabled_categories TEXT NOT NULL DEFAULT '["makan","minum","belanja","uang_masuk","menstrual","pekerjaan","diary"]',
    custom_categories TEXT NOT NULL DEFAULT '[]',   -- JSON array of user-defined {id,label,color,amount_type}
    default_category_mode TEXT NOT NULL DEFAULT 'last_used', -- 'last_used' | 'most_used' | 'fixed'
    default_category TEXT NOT NULL DEFAULT 'diary',
    last_used_category TEXT NOT NULL DEFAULT '',
    created_at INTEGER NOT NULL,                    -- unix epoch seconds
    updated_at INTEGER NOT NULL                     -- unix epoch seconds
);

CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_phone_unique ON users(phone) WHERE phone != '';

-- 2. Daily log entries (18 built-in + user-defined custom categories)
CREATE TABLE IF NOT EXISTS entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    entry_date TEXT NOT NULL,                       -- YYYY-MM-DD
    entry_time TEXT NOT NULL,                       -- HH:mm (24h)
    category TEXT NOT NULL DEFAULT 'diary',         -- built-in category or custom_* id
    amount REAL NOT NULL DEFAULT 0,                 -- numeric amount in user's currency_code (non-negative)
    note TEXT NOT NULL,                             -- entry text (max 500 chars)
    is_public INTEGER NOT NULL DEFAULT 1,           -- per-entry override when user profile allows public view
    network_hash BLOB DEFAULT NULL,                 -- 8-byte HMAC-SHA256(NETWORK_SALT, IP prefix) for anti-spam only
    created_at INTEGER NOT NULL,                    -- unix epoch seconds
    updated_at INTEGER NOT NULL,                    -- unix epoch seconds
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_entries_user_date ON entries(user_id, entry_date, entry_time);
CREATE INDEX IF NOT EXISTS idx_entries_user_cat ON entries(user_id, category, entry_date);
CREATE INDEX IF NOT EXISTS idx_entries_net_created ON entries(network_hash, created_at) WHERE network_hash IS NOT NULL;

-- 3. Server-side user sessions (stores SHA-256 hash of bearer/cookie token only)
CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL,
    expires_at INTEGER NOT NULL,                    -- unix epoch seconds
    created_at INTEGER NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);

-- 4. Anti-spam & rate limiting buckets (no raw IP stored)
CREATE TABLE IF NOT EXISTS rate_limits (
    bucket_key TEXT PRIMARY KEY,
    hits INTEGER NOT NULL DEFAULT 0,
    reset_at INTEGER NOT NULL                       -- unix epoch seconds
);

CREATE INDEX IF NOT EXISTS idx_rate_limits_reset ON rate_limits(reset_at);

-- 5. Key-value app settings
CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
);

INSERT OR IGNORE INTO settings (key, value) VALUES ('schema_version', '1');
INSERT OR IGNORE INTO settings (key, value) VALUES ('site_domain', 'logs.my.id');
