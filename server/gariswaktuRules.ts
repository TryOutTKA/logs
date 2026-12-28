import crypto from 'node:crypto';
import { detectDangerousHtmlOrJs, stripUnsafeControlChars } from './inputSecurity.ts';

export const TENANT_KINDS = ['company', 'group', 'team'] as const;
export type TenantKind = (typeof TENANT_KINDS)[number];
export const TENANT_KIND_SET = new Set<string>(TENANT_KINDS);

export const GROUP_TYPES = ['tim', 'grup', 'kantor', 'komunitas', 'perusahaan'] as const;
export type GroupType = (typeof GROUP_TYPES)[number];
export const GROUP_TYPE_SET = new Set<string>(GROUP_TYPES);

export const GROUP_TYPE_LABELS: Record<GroupType, string> = {
  tim: 'Tim',
  grup: 'Grup / Tongkrongan',
  kantor: 'Kantor',
  komunitas: 'Komunitas',
  perusahaan: 'Perusahaan',
};

export function mapGroupTypeToKind(groupType: GroupType): TenantKind {
  if (groupType === 'kantor' || groupType === 'perusahaan') return 'company';
  if (groupType === 'grup' || groupType === 'komunitas') return 'group';
  return 'team';
}

export function inferGroupTypeFromKind(kind: unknown, rawGroupType?: unknown): GroupType {
  const g = String(rawGroupType || '').trim().toLowerCase();
  if (GROUP_TYPE_SET.has(g)) return g as GroupType;
  const k = String(kind || '').trim().toLowerCase();
  if (k === 'company') return 'perusahaan';
  if (k === 'group') return 'grup';
  return 'tim';
}

export const TENANT_VISIBILITIES = ['tenant', 'friends', 'public'] as const;
export type TenantVisibility = (typeof TENANT_VISIBILITIES)[number];
export const TENANT_VISIBILITY_SET = new Set<string>(TENANT_VISIBILITIES);

export const TENANT_ROLES = ['owner', 'admin', 'member'] as const;
export type TenantMemberRole = (typeof TENANT_ROLES)[number];
export const TENANT_ROLE_SET = new Set<string>(TENANT_ROLES);

export const TENANT_MEMBER_STATUSES = ['active', 'invited', 'removed'] as const;
export type TenantMemberStatus = (typeof TENANT_MEMBER_STATUSES)[number];

export const GARISWAKTU_ROLES = [
  'Karyawan',
  'Mahasiswa',
  'Ibu Rumah Tangga',
  'Pedagang / Usaha Kecil',
  'Pekerja Lepas',
  'Lainnya',
] as const;
export type GarisWaktuRole = (typeof GARISWAKTU_ROLES)[number];

export const GARISWAKTU_ALLOWED_CATEGORIES = new Set<string>([
  'makan',
  'minum',
  'pekerjaan',
  'olahraga',
  'belajar',
  'ibadah',
  'diary',
  'hobi',
]);

export const GARISWAKTU_CATEGORY_LABELS_ID: Record<string, string> = {
  makan: 'Makan',
  minum: 'Minum',
  pekerjaan: 'Pekerjaan',
  olahraga: 'Olahraga',
  belajar: 'Belajar & Baca',
  ibadah: 'Ibadah',
  diary: 'Diary',
  hobi: 'Hobi',
};

export const GARISWAKTU_REPORT_REASONS = new Set<string>(['spam', 'pribadi', 'tidak_pantas']);

export const COMMENT_ADMIN_STATUSES = ['pending', 'approved', 'rejected', 'hidden'] as const;
export type CommentAdminStatus = (typeof COMMENT_ADMIN_STATUSES)[number];
export const COMMENT_ADMIN_STATUS_SET = new Set<string>(COMMENT_ADMIN_STATUSES);

export const COMMENT_OWNER_STATUSES = ['pending', 'published', 'deleted'] as const;
export type CommentOwnerStatus = (typeof COMMENT_OWNER_STATUSES)[number];

export const ADMIN_MODERATION_ACTIONS = new Set<string>(['approve', 'reject', 'hide']);
export const OWNER_MODERATION_ACTIONS = new Set<string>(['publish', 'delete']);

export type ModerationActorScope = 'founder_admin' | 'tenant_admin' | 'entry_owner';

export const GARISWAKTU_RULES = {
  MIN_ENTRIES_PER_CARD: 1,
  MAX_ENTRIES_PER_CARD: 4,
  MAX_ENTRY_TEXT_LENGTH: 140,
  MAX_COMMENT_LENGTH: 300,
  MAX_PUBLIC_CARDS: 30,
  AUTO_HIDE_REPORTS: 2,
  PUBLIC_COOLDOWN_SEC: 7 * 24 * 60 * 60,
} as const;

const RESERVED_TENANT_SLUGS = new Set<string>([
  'admin',
  'api',
  'app',
  'auth',
  'create',
  'gariswaktu',
  'group',
  'groups',
  'grup',
  'grups',
  'jejak-harian',
  'login',
  'logout',
  'new',
  'privacy',
  'privasi',
  'public',
  'root',
  'settings',
  'setup',
  'support',
  'tenant',
  'tenants',
  'tentang',
  'kontak',
  'ketentuan',
  'disclaimer',
  'faq',
  'panduan',
  'sitemap',
  'robots',
]);

const WEEKDAYS_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const SHORT_MONTHS_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

const BLOCKED_WORDS_REGEX = new RegExp(
  [
    '\\b(judi|judol|slot|gacor|maxwin|togel|scatter|casino|sbobet|taruhan|zeus\\s*slot)\\b',
    '\\b(pinjol|pinjaman\\s+online|dana\\s+cepat|kredit\\s+tanpa\\s+agunan|paylater\\s+cair)\\b',
    '\\b(promo|diskon|cashback\\s+kode|order\\s+sekarang|beli\\s+sekarang|hubungi\\s+wa|chat\\s+wa|dm\\s+untuk|open\\s+po|ready\\s+stock|klik\\s+link|cek\\s+bio|jualan|reseller|affiliat)\\b',
    '\\b(anjing|bangsat|kontol|memek|ngentot|goblok|tolol|bego|asu|jancok|bajingan|pelacur|babi\\s+lu)\\b',
    '\\b(kafir\\s+bunuh|usir\\s+etnis|rasis|pribumi\\s+vs)\\b',
  ].join('|'),
  'i',
);

const LINK_OR_DOMAIN_REGEX =
  /(https?:\/\/|www\.|t\.me\/|wa\.me\/|bit\.ly\/|tinyurl\.com\/|s\.id\/|linktr\.ee|@[a-z0-9_]{3,}|[a-z0-9-]+\.(com|id|net|org|co|me|xyz|io|app|info|biz|gg|ly|shop|store|online|site)\b)/i;

const EMAIL_REGEX = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i;
const REPEATED_CHAR_REGEX = /(.)\1{4,}/i;

export interface RawDiaryCandidate {
  id: number;
  entry_date: string;
  entry_time: string;
  category: string;
  note: string;
}

export interface SafeTimelineEntry {
  time: string;
  category: string;
  category_label: string;
  text: string;
}

export interface SkippedTimelineEntry {
  time: string;
  category: string;
  reason: string;
}

export function sanitizeTenantSlug(raw: unknown): string {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
}

export function isValidTenantSlug(slug: string): boolean {
  return /^[a-z0-9][a-z0-9-]{1,46}[a-z0-9]$/.test(slug) && !RESERVED_TENANT_SLUGS.has(slug);
}

export function isValidGarisWaktuRole(raw: unknown): raw is GarisWaktuRole {
  return typeof raw === 'string' && (GARISWAKTU_ROLES as readonly string[]).includes(raw);
}

export function generateAnonymousAlias(role: GarisWaktuRole): string {
  const num = crypto.randomInt(10, 1000);
  return `${role} · #${num}`;
}

export function formatCoarseDateLabel(dateKey: string): string {
  const parts = String(dateKey || '').split('-');
  if (parts.length !== 3) return 'Baru saja';
  const y = Number(parts[0]);
  const m = Number(parts[1]) - 1;
  const d = Number(parts[2]);
  if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d)) return 'Baru saja';
  const dt = new Date(y, m, d);
  const weekday = WEEKDAYS_ID[dt.getDay()] || '';
  const monthName = SHORT_MONTHS_ID[m] || '';
  if (!weekday || !monthName) return 'Baru saja';
  return `${weekday}, ${d} ${monthName}`;
}

function hasLongDigitSequence(text: string): boolean {
  const collapsed = text.replace(/[\s\-./()+]/g, '');
  return /\d{7,}/.test(collapsed);
}

function hasExcessiveUppercase(text: string): boolean {
  const letters = text.replace(/[^a-zA-Z]/g, '');
  if (letters.length < 10) return false;
  const uppers = letters.replace(/[^A-Z]/g, '').length;
  return uppers / letters.length > 0.65;
}

export function checkSafeText(
  rawText: unknown,
  maxLen: number,
  allowNewlines = false,
): { ok: true; text: string } | { ok: false; reason: string } {
  const base = stripUnsafeControlChars(rawText, allowNewlines);
  const cleaned = allowNewlines
    ? base.replace(/\n{3,}/g, '\n\n').replace(/[ \t]+/g, ' ').trim()
    : base.replace(/\s+/g, ' ').trim();

  if (!cleaned) return { ok: false, reason: 'Teks tidak boleh kosong.' };
  if (cleaned.length > maxLen) return { ok: false, reason: `Melebihi batas ${maxLen} karakter.` };
  const danger = detectDangerousHtmlOrJs(cleaned, {
    strictNoAngleBrackets: true,
    blockAllDataUris: true,
  });
  if (!danger.safe) {
    return { ok: false, reason: danger.reason };
  }
  if (EMAIL_REGEX.test(cleaned)) return { ok: false, reason: 'Mengandung alamat email.' };
  if (LINK_OR_DOMAIN_REGEX.test(cleaned)) {
    return { ok: false, reason: 'Mengandung tautan, domain, atau penyebutan akun.' };
  }
  if (hasLongDigitSequence(cleaned)) {
    return { ok: false, reason: 'Mengandung deretan angka 7 digit atau lebih.' };
  }
  if (BLOCKED_WORDS_REGEX.test(cleaned)) {
    return { ok: false, reason: 'Mengandung kata yang tidak diizinkan (promosi/judi/pinjol/kasar).' };
  }
  if (hasExcessiveUppercase(cleaned)) {
    return { ok: false, reason: 'Terlalu banyak huruf kapital.' };
  }
  if (REPEATED_CHAR_REGEX.test(cleaned)) {
    return { ok: false, reason: 'Mengandung karakter berulang berlebihan.' };
  }
  return { ok: true, text: cleaned };
}

export function filterDayEntriesForTimeline(dayEntries: RawDiaryCandidate[]): {
  passed: SafeTimelineEntry[];
  skipped: SkippedTimelineEntry[];
} {
  const sorted = dayEntries
    .slice()
    .sort((a, b) => a.entry_time.localeCompare(b.entry_time) || a.id - b.id);

  const passed: SafeTimelineEntry[] = [];
  const skipped: SkippedTimelineEntry[] = [];

  for (const item of sorted) {
    if (!GARISWAKTU_ALLOWED_CATEGORIES.has(item.category)) {
      const catDesc = item.category.startsWith('custom_')
        ? 'Kategori custom diblokir dari timeline.'
        : 'Kategori sensitif atau terkait uang diblokir.';
      skipped.push({ time: item.entry_time, category: item.category, reason: catDesc });
      continue;
    }

    const safety = checkSafeText(item.note, GARISWAKTU_RULES.MAX_ENTRY_TEXT_LENGTH, false);
    if (!safety.ok) {
      skipped.push({ time: item.entry_time, category: item.category, reason: safety.reason });
      continue;
    }

    if (passed.length >= GARISWAKTU_RULES.MAX_ENTRIES_PER_CARD) {
      skipped.push({
        time: item.entry_time,
        category: item.category,
        reason: `Batas maksimal ${GARISWAKTU_RULES.MAX_ENTRIES_PER_CARD} entri per kartu.`,
      });
      continue;
    }

    passed.push({
      time: String(item.entry_time || '').slice(0, 5),
      category: item.category,
      category_label: GARISWAKTU_CATEGORY_LABELS_ID[item.category] || item.category,
      text: safety.text,
    });
  }

  return { passed, skipped };
}

export function isCommentVisiblePublicly(
  adminStatus: CommentAdminStatus,
  ownerStatus: CommentOwnerStatus,
): boolean {
  if (adminStatus !== 'approved') return false;
  return ownerStatus === 'published';
}

export function parseAdminEmailSet(raw: string | undefined): Set<string> {
  const out = new Set<string>();
  for (const part of String(raw || '').split(',')) {
    const cleaned = part.trim().toLowerCase();
    if (cleaned) out.add(cleaned);
  }
  return out;
}

export function isEmailAdmin(email: string | undefined, rawAdminEmails: string | undefined): boolean {
  const cleaned = String(email || '').trim().toLowerCase();
  if (!cleaned) return false;
  return parseAdminEmailSet(rawAdminEmails).has(cleaned);
}

export async function sendAutoHideAlert(params: {
  cardId: number;
  alias: string;
  dateLabel: string;
  reportCount: number;
  reason: string;
}): Promise<void> {
  const botToken = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  const chatId = (process.env.TELEGRAM_CHAT_ID || '').trim();
  const summary = `[logs.my.id] Garis Waktu #${params.cardId} (${params.alias}, ${params.dateLabel}) otomatis disembunyikan setelah ${params.reportCount} laporan (${params.reason}).`;

  if (!botToken || !chatId) {
    console.info(summary);
    return;
  }

  try {
    await fetch(`https://api.telegram.org/bot${encodeURIComponent(botToken)}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: summary,
        disable_web_page_preview: true,
      }),
    });
  } catch (err) {
    console.error('Telegram alert failed:', err instanceof Error ? err.message : 'unknown error');
  }
}
