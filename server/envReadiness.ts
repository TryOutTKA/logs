export type ReadinessStatus = 'ready' | 'degraded' | 'blocked';
export type KeyCheckStatus = 'ok' | 'missing' | 'warning' | 'invalid';
export type KeyRequirement = 'required_prod' | 'recommended' | 'optional';

export type WorkflowStageId =
  | 'bootstrap'
  | 'auth'
  | 'anti_spam'
  | 'diary_tenant'
  | 'gariswaktu_moderation'
  | 'email_notifications';

export const TRACKED_ENV_KEYS = [
  'ADMIN_EMAILS',
  'ADMIN_SECRET',
  'GOOGLE_CLIENT_ID',
  'GOOGLE_CLIENT_SECRET',
  'NETWORK_SALT',
  'RESEND_API_KEY',
  'RESEND_FROM_EMAIL',
  'SESSION_SECRET',
  'TELEGRAM_BOT_TOKEN',
  'TELEGRAM_CHAT_ID',
  'TURNSTILE_SITE_KEY',
  'TURNSTILE_SECRET_KEY',
  'DEMO_LOGIN_ENABLED',
] as const;

export type TrackedEnvKey = (typeof TRACKED_ENV_KEYS)[number];

export interface KeyCheckResult {
  key: TrackedEnvKey;
  status: KeyCheckStatus;
  requirement: KeyRequirement;
  configured: boolean;
  stages: WorkflowStageId[];
  message_id: string;
  message_en: string;
}

export interface StageReadinessSummary {
  id: WorkflowStageId;
  order: number;
  label_id: string;
  label_en: string;
  flow_id: string;
  flow_en: string;
  status: ReadinessStatus;
  required_ok: boolean;
  ok_count: number;
  warning_count: number;
  missing_or_invalid_count: number;
  hint_id: string;
  hint_en: string;
  keys: TrackedEnvKey[];
}

export interface ReadinessReport {
  overall: ReadinessStatus;
  ready_for_production: boolean;
  mode: 'production' | 'development';
  checked_at: string;
  summary: {
    stages_ready: number;
    stages_degraded: number;
    stages_blocked: number;
    keys_ok: number;
    keys_warning: number;
    keys_missing: number;
    keys_invalid: number;
  };
  stages: StageReadinessSummary[];
  /** Included only for founder_admin requests or non-production local checks. Never contains raw values. */
  keys?: KeyCheckResult[];
}

export type EnvLike = Record<string, string | undefined>;

const PLACEHOLDER_REGEX = /(contoh|placeholder|ganti_dengan|changeme|your[_-]?key|dummy|xxx+)/i;
const EMAIL_REGEX = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i;
const TELEGRAM_TOKEN_REGEX = /^\d{6,}:[A-Za-z0-9_-]{20,}$/;
const TELEGRAM_CHAT_ID_REGEX = /^-?\d{5,}$/;

function getVal(env: EnvLike, key: TrackedEnvKey): string {
  return String(env[key] ?? '').trim();
}

function isPlaceholder(val: string): boolean {
  return PLACEHOLDER_REGEX.test(val);
}

function hasWhitespace(val: string): boolean {
  return /\s/.test(val);
}

function hasMinEntropy(val: string, minLen: number): boolean {
  return val.length >= minLen && !isPlaceholder(val) && !hasWhitespace(val);
}

export function evaluateEnvReadiness(
  env: EnvLike,
  options?: { isProd?: boolean; includeKeyDetails?: boolean },
): ReadinessReport {
  const isProd = Boolean(options?.isProd ?? env.NODE_ENV === 'production');
  const includeKeyDetails = Boolean(options?.includeKeyDetails);

  const vals: Record<TrackedEnvKey, string> = {
    ADMIN_EMAILS: getVal(env, 'ADMIN_EMAILS'),
    ADMIN_SECRET: getVal(env, 'ADMIN_SECRET'),
    GOOGLE_CLIENT_ID: getVal(env, 'GOOGLE_CLIENT_ID'),
    GOOGLE_CLIENT_SECRET: getVal(env, 'GOOGLE_CLIENT_SECRET'),
    NETWORK_SALT: getVal(env, 'NETWORK_SALT'),
    RESEND_API_KEY: getVal(env, 'RESEND_API_KEY'),
    RESEND_FROM_EMAIL: getVal(env, 'RESEND_FROM_EMAIL'),
    SESSION_SECRET: getVal(env, 'SESSION_SECRET'),
    TELEGRAM_BOT_TOKEN: getVal(env, 'TELEGRAM_BOT_TOKEN'),
    TELEGRAM_CHAT_ID: getVal(env, 'TELEGRAM_CHAT_ID'),
    TURNSTILE_SITE_KEY: getVal(env, 'TURNSTILE_SITE_KEY'),
    TURNSTILE_SECRET_KEY: getVal(env, 'TURNSTILE_SECRET_KEY'),
    DEMO_LOGIN_ENABLED: getVal(env, 'DEMO_LOGIN_ENABLED'),
  };

  // Reused secret detection via boolean equality only (never exposes values)
  const adminEqualsNetwork = Boolean(vals.ADMIN_SECRET && vals.NETWORK_SALT && vals.ADMIN_SECRET === vals.NETWORK_SALT);
  const adminEqualsSession = Boolean(vals.ADMIN_SECRET && vals.SESSION_SECRET && vals.ADMIN_SECRET === vals.SESSION_SECRET);
  const networkEqualsSession = Boolean(vals.NETWORK_SALT && vals.SESSION_SECRET && vals.NETWORK_SALT === vals.SESSION_SECRET);

  const checks: Record<TrackedEnvKey, KeyCheckResult> = {
    ADMIN_EMAILS: (() => {
      const v = vals.ADMIN_EMAILS;
      if (!v) {
        return {
          key: 'ADMIN_EMAILS',
          status: 'missing',
          requirement: 'recommended',
          configured: false,
          stages: ['gariswaktu_moderation'],
          message_id: 'Belum diisi; moderasi founder_admin via email belum aktif (gunakan ADMIN_SECRET atau isi email admin).',
          message_en: 'Not set; email-based founder_admin moderation is disabled (use ADMIN_SECRET or set admin emails).',
        };
      }
      const parts = v.split(',').map((s) => s.trim()).filter(Boolean);
      const invalidPart = parts.find((p) => !EMAIL_REGEX.test(p));
      if (parts.length === 0 || invalidPart) {
        return {
          key: 'ADMIN_EMAILS',
          status: 'invalid',
          requirement: 'recommended',
          configured: true,
          stages: ['gariswaktu_moderation'],
          message_id: 'Format tidak valid; gunakan daftar email valid dipisah koma.',
          message_en: 'Invalid format; provide valid comma-separated emails.',
        };
      }
      if (isPlaceholder(v)) {
        return {
          key: 'ADMIN_EMAILS',
          status: 'warning',
          requirement: 'recommended',
          configured: true,
          stages: ['gariswaktu_moderation'],
          message_id: 'Terdeteksi nilai placeholder; ganti dengan email admin asli.',
          message_en: 'Placeholder detected; replace with real admin email(s).',
        };
      }
      if (v !== v.toLowerCase() || v.includes(' ')) {
        return {
          key: 'ADMIN_EMAILS',
          status: 'warning',
          requirement: 'recommended',
          configured: true,
          stages: ['gariswaktu_moderation'],
          message_id: 'Aktif, namun disarankan huruf kecil semua tanpa spasi di sekitar koma.',
          message_en: 'Active, but lowercase without spaces around commas is recommended.',
        };
      }
      return {
        key: 'ADMIN_EMAILS',
        status: 'ok',
        requirement: 'recommended',
        configured: true,
        stages: ['gariswaktu_moderation'],
        message_id: 'Format valid dan siap untuk akses founder_admin.',
        message_en: 'Valid format and ready for founder_admin access.',
      };
    })(),

    ADMIN_SECRET: (() => {
      const v = vals.ADMIN_SECRET;
      if (!v) {
        return {
          key: 'ADMIN_SECRET',
          status: 'missing',
          requirement: 'recommended',
          configured: false,
          stages: ['gariswaktu_moderation'],
          message_id: 'Belum diisi; akses moderasi founder_admin via Bearer token tidak aktif.',
          message_en: 'Not set; Bearer-token founder_admin access is inactive.',
        };
      }
      if (isPlaceholder(v) || hasWhitespace(v) || v.length < 24) {
        return {
          key: 'ADMIN_SECRET',
          status: 'invalid',
          requirement: 'recommended',
          configured: true,
          stages: ['gariswaktu_moderation'],
          message_id: 'Terlalu lemah/placeholder; gunakan minimal 32 byte acak (openssl rand -hex 32).',
          message_en: 'Too weak or placeholder; generate at least 32 random bytes (openssl rand -hex 32).',
        };
      }
      if (adminEqualsNetwork || adminEqualsSession) {
        return {
          key: 'ADMIN_SECRET',
          status: 'warning',
          requirement: 'recommended',
          configured: true,
          stages: ['gariswaktu_moderation'],
          message_id: 'Nilai sama dengan secret lain; gunakan nilai acak yang unik.',
          message_en: 'Matches another secret; use a unique random value.',
        };
      }
      if (!hasMinEntropy(v, 32)) {
        return {
          key: 'ADMIN_SECRET',
          status: 'warning',
          requirement: 'recommended',
          configured: true,
          stages: ['gariswaktu_moderation'],
          message_id: 'Aktif, namun disarankan minimal 32 karakter acak kuat (64 hex).',
          message_en: 'Active, but at least 32 strong random characters (64 hex) are recommended.',
        };
      }
      return {
        key: 'ADMIN_SECRET',
        status: 'ok',
        requirement: 'recommended',
        configured: true,
        stages: ['gariswaktu_moderation'],
        message_id: 'Siap untuk autentikasi cadangan founder_admin.',
        message_en: 'Ready for founder_admin fallback authentication.',
      };
    })(),

    GOOGLE_CLIENT_ID: (() => {
      const v = vals.GOOGLE_CLIENT_ID;
      if (!v) {
        return {
          key: 'GOOGLE_CLIENT_ID',
          status: 'missing',
          requirement: 'required_prod',
          configured: false,
          stages: ['auth'],
          message_id: 'Belum diisi; Login Google akan mengembalikan error 503 hingga Client ID dipasang.',
          message_en: 'Not set; Google Sign-In will return HTTP 503 until configured.',
        };
      }
      if (isPlaceholder(v) || hasWhitespace(v) || !v.endsWith('.apps.googleusercontent.com')) {
        return {
          key: 'GOOGLE_CLIENT_ID',
          status: 'invalid',
          requirement: 'required_prod',
          configured: true,
          stages: ['auth'],
          message_id: 'Format tidak valid; harus berakhiran .apps.googleusercontent.com tanpa spasi.',
          message_en: 'Invalid format; must end with .apps.googleusercontent.com without whitespace.',
        };
      }
      return {
        key: 'GOOGLE_CLIENT_ID',
        status: 'ok',
        requirement: 'required_prod',
        configured: true,
        stages: ['auth'],
        message_id: 'Format valid dan siap untuk verifikasi token Login Google.',
        message_en: 'Valid format and ready for Google Sign-In verification.',
      };
    })(),

    GOOGLE_CLIENT_SECRET: (() => {
      const v = vals.GOOGLE_CLIENT_SECRET;
      if (!v) {
        return {
          key: 'GOOGLE_CLIENT_SECRET',
          status: 'missing',
          requirement: 'optional',
          configured: false,
          stages: ['auth'],
          message_id: 'Opsional untuk alur GIS ID token saat ini; wajib bila mengaktifkan server-side OAuth code flow.',
          message_en: 'Optional for current GIS ID-token flow; required if enabling server-side OAuth code flow.',
        };
      }
      if (isPlaceholder(v) || hasWhitespace(v) || v.length < 16) {
        return {
          key: 'GOOGLE_CLIENT_SECRET',
          status: 'invalid',
          requirement: 'optional',
          configured: true,
          stages: ['auth'],
          message_id: 'Format tidak valid atau terdeteksi placeholder.',
          message_en: 'Invalid format or placeholder detected.',
        };
      }
      return {
        key: 'GOOGLE_CLIENT_SECRET',
        status: 'ok',
        requirement: 'optional',
        configured: true,
        stages: ['auth'],
        message_id: 'Tersedia untuk alur OAuth kode otorisasi di sisi server.',
        message_en: 'Configured for server-side OAuth authorization code flow.',
      };
    })(),

    NETWORK_SALT: (() => {
      const v = vals.NETWORK_SALT;
      if (!v) {
        return {
          key: 'NETWORK_SALT',
          status: 'missing',
          requirement: 'required_prod',
          configured: false,
          stages: ['anti_spam', 'diary_tenant', 'gariswaktu_moderation'],
          message_id: 'Belum diisi; hash jaringan/IP jatuh ke mode sementara sehingga deduplikasi tidak konsisten saat restart.',
          message_en: 'Not set; IP network hashing falls back to ephemeral/disabled mode across restarts.',
        };
      }
      if (isPlaceholder(v) || hasWhitespace(v) || v.length < 24) {
        return {
          key: 'NETWORK_SALT',
          status: 'invalid',
          requirement: 'required_prod',
          configured: true,
          stages: ['anti_spam', 'diary_tenant', 'gariswaktu_moderation'],
          message_id: 'Terlalu pendek atau placeholder; gunakan 64 karakter hex acak.',
          message_en: 'Too short or placeholder; use 64 random hex characters.',
        };
      }
      if (adminEqualsNetwork || networkEqualsSession) {
        return {
          key: 'NETWORK_SALT',
          status: 'warning',
          requirement: 'required_prod',
          configured: true,
          stages: ['anti_spam', 'diary_tenant', 'gariswaktu_moderation'],
          message_id: 'Nilai sama dengan secret lain; pisahkan agar rotasi aman.',
          message_en: 'Matches another secret; keep unique for safe rotation.',
        };
      }
      return {
        key: 'NETWORK_SALT',
        status: 'ok',
        requirement: 'required_prod',
        configured: true,
        stages: ['anti_spam', 'diary_tenant', 'gariswaktu_moderation'],
        message_id: 'Siap untuk HMAC-SHA256 rate limit dan deduplikasi laporan tanpa menyimpan IP mentah.',
        message_en: 'Ready for HMAC-SHA256 rate limiting and report deduplication without raw IPs.',
      };
    })(),

    RESEND_API_KEY: (() => {
      const v = vals.RESEND_API_KEY;
      const from = vals.RESEND_FROM_EMAIL;
      if (!v && !from) {
        return {
          key: 'RESEND_API_KEY',
          status: 'missing',
          requirement: 'optional',
          configured: false,
          stages: ['email_notifications'],
          message_id: 'Opsional; email transaksional belum diaktifkan.',
          message_en: 'Optional; transactional email is not enabled yet.',
        };
      }
      if (!v && from) {
        return {
          key: 'RESEND_API_KEY',
          status: 'invalid',
          requirement: 'optional',
          configured: false,
          stages: ['email_notifications'],
          message_id: 'RESEND_FROM_EMAIL sudah diisi tetapi RESEND_API_KEY belum tersedia.',
          message_en: 'RESEND_FROM_EMAIL is set but RESEND_API_KEY is missing.',
        };
      }
      if (isPlaceholder(v) || hasWhitespace(v) || !v.startsWith('re_')) {
        return {
          key: 'RESEND_API_KEY',
          status: 'invalid',
          requirement: 'optional',
          configured: true,
          stages: ['email_notifications'],
          message_id: 'Format tidak valid; API key Resend umumnya diawali re_ tanpa spasi.',
          message_en: 'Invalid format; Resend API keys start with re_ without spaces.',
        };
      }
      return {
        key: 'RESEND_API_KEY',
        status: 'ok',
        requirement: 'optional',
        configured: true,
        stages: ['email_notifications'],
        message_id: 'Format API key Resend valid.',
        message_en: 'Resend API key format is valid.',
      };
    })(),

    RESEND_FROM_EMAIL: (() => {
      const v = vals.RESEND_FROM_EMAIL;
      const key = vals.RESEND_API_KEY;
      if (!v && !key) {
        return {
          key: 'RESEND_FROM_EMAIL',
          status: 'missing',
          requirement: 'optional',
          configured: false,
          stages: ['email_notifications'],
          message_id: 'Opsional; isi bersamaan dengan RESEND_API_KEY saat email diaktifkan.',
          message_en: 'Optional; set together with RESEND_API_KEY when enabling email.',
        };
      }
      if (!v && key) {
        return {
          key: 'RESEND_FROM_EMAIL',
          status: 'invalid',
          requirement: 'optional',
          configured: false,
          stages: ['email_notifications'],
          message_id: 'RESEND_API_KEY sudah diisi tetapi RESEND_FROM_EMAIL belum disetel.',
          message_en: 'RESEND_API_KEY is set but RESEND_FROM_EMAIL is missing.',
        };
      }
      if (isPlaceholder(v) || !EMAIL_REGEX.test(v)) {
        return {
          key: 'RESEND_FROM_EMAIL',
          status: 'invalid',
          requirement: 'optional',
          configured: true,
          stages: ['email_notifications'],
          message_id: 'Format alamat pengirim tidak valid; gunakan email domain terverifikasi.',
          message_en: 'Invalid sender email; use a verified domain address.',
        };
      }
      return {
        key: 'RESEND_FROM_EMAIL',
        status: 'ok',
        requirement: 'optional',
        configured: true,
        stages: ['email_notifications'],
        message_id: 'Alamat pengirim siap digunakan (pastikan domain terverifikasi di Resend).',
        message_en: 'Sender email looks valid (ensure domain is verified in Resend).',
      };
    })(),

    SESSION_SECRET: (() => {
      const v = vals.SESSION_SECRET;
      if (!v) {
        return {
          key: 'SESSION_SECRET',
          status: 'missing',
          requirement: 'recommended',
          configured: false,
          stages: ['auth'],
          message_id: 'Belum diisi; sesi saat ini aman memakai token acak SHA-256, namun disarankan diisi untuk kesiapan signing lanjutan.',
          message_en: 'Not set; sessions currently use random SHA-256 tokens, recommended for future signing.',
        };
      }
      if (isPlaceholder(v) || hasWhitespace(v) || v.length < 24) {
        return {
          key: 'SESSION_SECRET',
          status: 'invalid',
          requirement: 'recommended',
          configured: true,
          stages: ['auth'],
          message_id: 'Terlalu lemah atau placeholder; gunakan 64 karakter hex acak.',
          message_en: 'Too weak or placeholder; use 64 random hex characters.',
        };
      }
      if (adminEqualsSession || networkEqualsSession) {
        return {
          key: 'SESSION_SECRET',
          status: 'warning',
          requirement: 'recommended',
          configured: true,
          stages: ['auth'],
          message_id: 'Nilai sama dengan secret lain; gunakan kunci unik terpisah.',
          message_en: 'Matches another secret; use a separate unique key.',
        };
      }
      return {
        key: 'SESSION_SECRET',
        status: 'ok',
        requirement: 'recommended',
        configured: true,
        stages: ['auth'],
        message_id: 'Siap digunakan untuk penandatanganan sesi.',
        message_en: 'Ready for session signing.',
      };
    })(),

    TELEGRAM_BOT_TOKEN: (() => {
      const v = vals.TELEGRAM_BOT_TOKEN;
      const cid = vals.TELEGRAM_CHAT_ID;
      if (!v && !cid) {
        return {
          key: 'TELEGRAM_BOT_TOKEN',
          status: 'missing',
          requirement: 'optional',
          configured: false,
          stages: ['gariswaktu_moderation'],
          message_id: 'Opsional; peringatan auto-hide /gariswaktu hanya tercatat di log server.',
          message_en: 'Optional; /gariswaktu auto-hide alerts are logged to server console only.',
        };
      }
      if (!v && cid) {
        return {
          key: 'TELEGRAM_BOT_TOKEN',
          status: 'invalid',
          requirement: 'optional',
          configured: false,
          stages: ['gariswaktu_moderation'],
          message_id: 'TELEGRAM_CHAT_ID sudah diisi tetapi TELEGRAM_BOT_TOKEN belum ada.',
          message_en: 'TELEGRAM_CHAT_ID is set but TELEGRAM_BOT_TOKEN is missing.',
        };
      }
      if (isPlaceholder(v) || !TELEGRAM_TOKEN_REGEX.test(v)) {
        return {
          key: 'TELEGRAM_BOT_TOKEN',
          status: 'invalid',
          requirement: 'optional',
          configured: true,
          stages: ['gariswaktu_moderation'],
          message_id: 'Format token bot tidak valid; salin ulang dari @BotFather.',
          message_en: 'Invalid bot token format; copy again from @BotFather.',
        };
      }
      return {
        key: 'TELEGRAM_BOT_TOKEN',
        status: 'ok',
        requirement: 'optional',
        configured: true,
        stages: ['gariswaktu_moderation'],
        message_id: 'Format token bot Telegram valid.',
        message_en: 'Telegram bot token format is valid.',
      };
    })(),

    TELEGRAM_CHAT_ID: (() => {
      const v = vals.TELEGRAM_CHAT_ID;
      const tok = vals.TELEGRAM_BOT_TOKEN;
      if (!v && !tok) {
        return {
          key: 'TELEGRAM_CHAT_ID',
          status: 'missing',
          requirement: 'optional',
          configured: false,
          stages: ['gariswaktu_moderation'],
          message_id: 'Opsional; isi bersamaan dengan TELEGRAM_BOT_TOKEN untuk alert moderasi.',
          message_en: 'Optional; set together with TELEGRAM_BOT_TOKEN for moderation alerts.',
        };
      }
      if (!v && tok) {
        return {
          key: 'TELEGRAM_CHAT_ID',
          status: 'invalid',
          requirement: 'optional',
          configured: false,
          stages: ['gariswaktu_moderation'],
          message_id: 'TELEGRAM_BOT_TOKEN sudah diisi tetapi TELEGRAM_CHAT_ID belum disetel.',
          message_en: 'TELEGRAM_BOT_TOKEN is set but TELEGRAM_CHAT_ID is missing.',
        };
      }
      if (isPlaceholder(v) || !TELEGRAM_CHAT_ID_REGEX.test(v)) {
        return {
          key: 'TELEGRAM_CHAT_ID',
          status: 'invalid',
          requirement: 'optional',
          configured: true,
          stages: ['gariswaktu_moderation'],
          message_id: 'Format chat ID harus angka (grup biasanya diawali -100).',
          message_en: 'Chat ID must be numeric (groups usually start with -100).',
        };
      }
      return {
        key: 'TELEGRAM_CHAT_ID',
        status: 'ok',
        requirement: 'optional',
        configured: true,
        stages: ['gariswaktu_moderation'],
        message_id: 'Chat ID tujuan alert Telegram valid.',
        message_en: 'Telegram alert chat ID format is valid.',
      };
    })(),

    TURNSTILE_SITE_KEY: (() => {
      const v = vals.TURNSTILE_SITE_KEY;
      const sec = vals.TURNSTILE_SECRET_KEY;
      if (!v && sec) {
        return {
          key: 'TURNSTILE_SITE_KEY',
          status: 'invalid',
          requirement: 'required_prod',
          configured: false,
          stages: ['anti_spam'],
          message_id: 'Pasangan tidak lengkap: TURNSTILE_SECRET_KEY aktif tetapi TURNSTILE_SITE_KEY kosong sehingga form dapat macet.',
          message_en: 'Mismatched pair: TURNSTILE_SECRET_KEY is set without TURNSTILE_SITE_KEY, which can block submissions.',
        };
      }
      if (!v) {
        return {
          key: 'TURNSTILE_SITE_KEY',
          status: 'missing',
          requirement: 'required_prod',
          configured: false,
          stages: ['anti_spam'],
          message_id: 'Belum diisi; proteksi captcha Turnstile belum aktif di klien.',
          message_en: 'Not set; client-side Turnstile challenge is inactive.',
        };
      }
      if (isPlaceholder(v) || hasWhitespace(v) || v.length < 12) {
        return {
          key: 'TURNSTILE_SITE_KEY',
          status: 'invalid',
          requirement: 'required_prod',
          configured: true,
          stages: ['anti_spam'],
          message_id: 'Format Site Key Turnstile tidak valid atau placeholder.',
          message_en: 'Invalid or placeholder Turnstile site key.',
        };
      }
      return {
        key: 'TURNSTILE_SITE_KEY',
        status: 'ok',
        requirement: 'required_prod',
        configured: true,
        stages: ['anti_spam'],
        message_id: 'Site Key Turnstile siap ditampilkan di frontend.',
        message_en: 'Turnstile site key ready for frontend rendering.',
      };
    })(),

    TURNSTILE_SECRET_KEY: (() => {
      const v = vals.TURNSTILE_SECRET_KEY;
      const site = vals.TURNSTILE_SITE_KEY;
      if (!v && site) {
        return {
          key: 'TURNSTILE_SECRET_KEY',
          status: 'invalid',
          requirement: 'required_prod',
          configured: false,
          stages: ['anti_spam'],
          message_id: 'Pasangan tidak lengkap: TURNSTILE_SITE_KEY aktif tetapi TURNSTILE_SECRET_KEY kosong sehingga verifikasi server tidak berjalan.',
          message_en: 'Mismatched pair: TURNSTILE_SITE_KEY is set without TURNSTILE_SECRET_KEY, disabling server verification.',
        };
      }
      if (!v) {
        return {
          key: 'TURNSTILE_SECRET_KEY',
          status: 'missing',
          requirement: 'required_prod',
          configured: false,
          stages: ['anti_spam'],
          message_id: 'Belum diisi; verifikasi anti-bot Turnstile di server belum aktif.',
          message_en: 'Not set; server-side Turnstile verification is inactive.',
        };
      }
      if (isPlaceholder(v) || hasWhitespace(v) || v.length < 12) {
        return {
          key: 'TURNSTILE_SECRET_KEY',
          status: 'invalid',
          requirement: 'required_prod',
          configured: true,
          stages: ['anti_spam'],
          message_id: 'Format Secret Key Turnstile tidak valid atau placeholder.',
          message_en: 'Invalid or placeholder Turnstile secret key.',
        };
      }
      return {
        key: 'TURNSTILE_SECRET_KEY',
        status: 'ok',
        requirement: 'required_prod',
        configured: true,
        stages: ['anti_spam'],
        message_id: 'Secret Key Turnstile siap memverifikasi request di server.',
        message_en: 'Turnstile secret key ready for server-side verification.',
      };
    })(),

    DEMO_LOGIN_ENABLED: (() => {
      const v = vals.DEMO_LOGIN_ENABLED.toLowerCase();
      if (v && v !== 'true' && v !== 'false') {
        return {
          key: 'DEMO_LOGIN_ENABLED',
          status: 'invalid',
          requirement: 'required_prod',
          configured: true,
          stages: ['bootstrap', 'auth'],
          message_id: 'Nilai harus berupa true atau false.',
          message_en: 'Value must be true or false.',
        };
      }
      const effectiveEnabled = v !== 'false';
      if (isProd && effectiveEnabled) {
        return {
          key: 'DEMO_LOGIN_ENABLED',
          status: 'warning',
          requirement: 'required_prod',
          configured: Boolean(v),
          stages: ['bootstrap', 'auth'],
          message_id: 'Mode produksi terdeteksi tetapi login demo masih aktif; setel DEMO_LOGIN_ENABLED=false sebelum rilis publik.',
          message_en: 'Production mode detected with demo login enabled; set DEMO_LOGIN_ENABLED=false before launch.',
        };
      }
      if (!v) {
        return {
          key: 'DEMO_LOGIN_ENABLED',
          status: 'warning',
          requirement: 'required_prod',
          configured: false,
          stages: ['bootstrap', 'auth'],
          message_id: 'Belum disetel eksplisit (default dev: true); wajib setel false di produksi.',
          message_en: 'Not explicitly set (dev default: true); explicitly set false in production.',
        };
      }
      return {
        key: 'DEMO_LOGIN_ENABLED',
        status: 'ok',
        requirement: 'required_prod',
        configured: true,
        stages: ['bootstrap', 'auth'],
        message_id: effectiveEnabled
          ? 'Login demo aktif untuk pengujian lokal/preview.'
          : 'Login demo dinonaktifkan dengan aman.',
        message_en: effectiveEnabled
          ? 'Demo login enabled for local/preview testing.'
          : 'Demo login safely disabled.',
      };
    })(),
  };

  const stageDefs: Array<{
    id: WorkflowStageId;
    order: number;
    label_id: string;
    label_en: string;
    flow_id: string;
    flow_en: string;
    keys: TrackedEnvKey[];
    hint_id: string;
    hint_en: string;
    blockingKeys: TrackedEnvKey[];
  }> = [
    {
      id: 'bootstrap',
      order: 1,
      label_id: 'Bootstrapping & Mode Server',
      label_en: 'Bootstrap & Runtime Mode',
      flow_id: 'Inisialisasi aplikasi, keamanan default, dan saklar akun demo.',
      flow_en: 'App startup, default safeguards, and demo login switch.',
      keys: ['DEMO_LOGIN_ENABLED'],
      blockingKeys: [],
      hint_id: 'Pastikan DEMO_LOGIN_ENABLED=false sebelum publikasi agar tidak ada login demo terbuka.',
      hint_en: 'Set DEMO_LOGIN_ENABLED=false before public launch.',
    },
    {
      id: 'auth',
      order: 2,
      label_id: 'Login & Sesi Pengguna',
      label_en: 'User Sign-In & Sessions',
      flow_id: 'Tombol Login Google, verifikasi token ID, dan pembuatan sesi pengguna.',
      flow_en: 'Google Sign-In button, ID token verification, and user sessions.',
      keys: ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'SESSION_SECRET', 'DEMO_LOGIN_ENABLED'],
      blockingKeys: ['GOOGLE_CLIENT_ID'],
      hint_id: 'Isi GOOGLE_CLIENT_ID dari Google Cloud Console agar login tidak berhenti di error 503.',
      hint_en: 'Configure GOOGLE_CLIENT_ID from Google Cloud Console so sign-in does not return 503.',
    },
    {
      id: 'anti_spam',
      order: 3,
      label_id: 'Form, Komentar & Anti-Spam',
      label_en: 'Forms, Comments & Anti-Spam',
      flow_id: 'Validasi Turnstile, rate limiting IP ter-hash, dan proteksi submit catatan/komentar.',
      flow_en: 'Turnstile challenge, hashed-IP rate limiting, and submission protection.',
      keys: ['TURNSTILE_SITE_KEY', 'TURNSTILE_SECRET_KEY', 'NETWORK_SALT'],
      blockingKeys: ['TURNSTILE_SITE_KEY', 'TURNSTILE_SECRET_KEY', 'NETWORK_SALT'],
      hint_id: 'Pasang TURNSTILE_SITE_KEY + TURNSTILE_SECRET_KEY berpasangan serta NETWORK_SALT unik.',
      hint_en: 'Set both Turnstile keys as a pair plus a unique NETWORK_SALT.',
    },
    {
      id: 'diary_tenant',
      order: 4,
      label_id: 'Catatan Harian & Multi-Tenant',
      label_en: 'Daily Logs & Multi-Tenant',
      flow_id: 'Kalender 31 hari, pencarian lintas bulan, Money Insights, dan manajemen tenant/anggota.',
      flow_en: '31-day calendar, cross-month search, Money Insights, and tenant membership.',
      keys: ['NETWORK_SALT'],
      blockingKeys: [],
      hint_id: 'Fitur inti berjalan tanpa API eksternal; NETWORK_SALT menjaga rate limit tetap konsisten.',
      hint_en: 'Core features run without external APIs; NETWORK_SALT keeps rate limiting consistent.',
    },
    {
      id: 'gariswaktu_moderation',
      order: 5,
      label_id: 'Timeline /gariswaktu & Moderasi',
      label_en: '/gariswaktu Timeline & Moderation',
      flow_id: 'Timeline anonim, laporan auto-hide, moderasi founder_admin, dan alert Telegram.',
      flow_en: 'Anonymous timeline, auto-hide reports, founder_admin moderation, and Telegram alerts.',
      keys: ['ADMIN_EMAILS', 'ADMIN_SECRET', 'NETWORK_SALT', 'TELEGRAM_BOT_TOKEN', 'TELEGRAM_CHAT_ID'],
      blockingKeys: [],
      hint_id: 'Isi minimal ADMIN_EMAILS atau ADMIN_SECRET untuk akses founder_admin lintas tenant.',
      hint_en: 'Set at least ADMIN_EMAILS or ADMIN_SECRET for cross-tenant founder_admin access.',
    },
    {
      id: 'email_notifications',
      order: 6,
      label_id: 'Email Transaksional & Undangan',
      label_en: 'Transactional Email & Invites',
      flow_id: 'Pengiriman email otomatis melalui Resend saat fitur email diaktifkan.',
      flow_en: 'Automated email delivery via Resend when email notifications are enabled.',
      keys: ['RESEND_API_KEY', 'RESEND_FROM_EMAIL'],
      blockingKeys: [],
      hint_id: 'Isi RESEND_API_KEY dan RESEND_FROM_EMAIL (domain terverifikasi) bersamaan.',
      hint_en: 'Set RESEND_API_KEY and a verified RESEND_FROM_EMAIL together.',
    },
  ];

  const stages: StageReadinessSummary[] = stageDefs.map((def) => {
    let okCount = 0;
    let warnCount = 0;
    let missInvCount = 0;

    for (const k of def.keys) {
      const c = checks[k];
      if (c.status === 'ok') okCount += 1;
      else if (c.status === 'warning') warnCount += 1;
      else missInvCount += 1;
    }

    // Check mismatched pairs & explicit invalid values
    const hasInvalid = def.keys.some((k) => checks[k].status === 'invalid');
    const hasBlockingMissingInProd =
      isProd && def.blockingKeys.some((k) => checks[k].status === 'missing' || checks[k].status === 'invalid');
    const hasTurnstileMismatch =
      def.id === 'anti_spam' &&
      (checks.TURNSTILE_SITE_KEY.configured !== checks.TURNSTILE_SECRET_KEY.configured);
    const hasTelegramMismatch =
      def.id === 'gariswaktu_moderation' &&
      (checks.TELEGRAM_BOT_TOKEN.configured !== checks.TELEGRAM_CHAT_ID.configured);
    const hasResendMismatch =
      def.id === 'email_notifications' &&
      (checks.RESEND_API_KEY.configured !== checks.RESEND_FROM_EMAIL.configured);
    const missingBothAdmins =
      def.id === 'gariswaktu_moderation' &&
      !checks.ADMIN_EMAILS.configured &&
      !checks.ADMIN_SECRET.configured;

    let status: ReadinessStatus = 'ready';
    if (hasInvalid || hasBlockingMissingInProd || hasTurnstileMismatch || hasResendMismatch) {
      status = 'blocked';
    } else if (
      warnCount > 0 ||
      hasTelegramMismatch ||
      missingBothAdmins ||
      (def.id === 'auth' && checks.GOOGLE_CLIENT_ID.status !== 'ok') ||
      (def.id === 'anti_spam' && (checks.TURNSTILE_SITE_KEY.status !== 'ok' || checks.NETWORK_SALT.status !== 'ok')) ||
      (def.id === 'diary_tenant' && checks.NETWORK_SALT.status !== 'ok')
    ) {
      status = 'degraded';
    }

    const requiredOk = status !== 'blocked';

    return {
      id: def.id,
      order: def.order,
      label_id: def.label_id,
      label_en: def.label_en,
      flow_id: def.flow_id,
      flow_en: def.flow_en,
      status,
      required_ok: requiredOk,
      ok_count: okCount,
      warning_count: warnCount,
      missing_or_invalid_count: missInvCount,
      hint_id: def.hint_id,
      hint_en: def.hint_en,
      keys: def.keys,
    };
  });

  const allKeys = TRACKED_ENV_KEYS.map((k) => checks[k]);
  const stagesReady = stages.filter((s) => s.status === 'ready').length;
  const stagesDegraded = stages.filter((s) => s.status === 'degraded').length;
  const stagesBlocked = stages.filter((s) => s.status === 'blocked').length;

  const overall: ReadinessStatus =
    stagesBlocked > 0 ? 'blocked' : stagesDegraded > 0 ? 'degraded' : 'ready';

  const readyForProduction =
    stagesBlocked === 0 &&
    checks.GOOGLE_CLIENT_ID.status === 'ok' &&
    checks.NETWORK_SALT.status === 'ok' &&
    checks.TURNSTILE_SITE_KEY.status === 'ok' &&
    checks.TURNSTILE_SECRET_KEY.status === 'ok' &&
    vals.DEMO_LOGIN_ENABLED.toLowerCase() === 'false';

  const report: ReadinessReport = {
    overall,
    ready_for_production: readyForProduction,
    mode: isProd ? 'production' : 'development',
    checked_at: new Date().toISOString(),
    summary: {
      stages_ready: stagesReady,
      stages_degraded: stagesDegraded,
      stages_blocked: stagesBlocked,
      keys_ok: allKeys.filter((k) => k.status === 'ok').length,
      keys_warning: allKeys.filter((k) => k.status === 'warning').length,
      keys_missing: allKeys.filter((k) => k.status === 'missing').length,
      keys_invalid: allKeys.filter((k) => k.status === 'invalid').length,
    },
    stages,
  };

  if (includeKeyDetails) {
    report.keys = allKeys;
  }

  return report;
}

export function formatReadinessLogLines(report: ReadinessReport): string[] {
  const lines: string[] = [
    `[env-readiness] mode=${report.mode} overall=${report.overall} prod_ready=${report.ready_for_production}`,
  ];
  for (const s of report.stages) {
    lines.push(
      `[env-readiness] stage ${s.order}. ${s.id}: ${s.status.toUpperCase()} (ok=${s.ok_count}, warn=${s.warning_count}, miss/inv=${s.missing_or_invalid_count})`,
    );
  }
  return lines;
}
