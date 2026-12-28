import type {
  BuiltInCategory,
  CategoryAmountType,
  CategoryColorKey,
  CustomCategory,
  DefaultCategoryMode,
  DiaryCategory,
  DiaryEntry,
  UiLang,
} from '../types';

export const DEFAULT_CURRENCY_CODE = 'IDR';
export const MAX_CUSTOM_CATEGORIES = 30;

export const CURRENCY_OPTIONS: Array<{
  code: string;
  symbol: string;
  idLabel: string;
  enLabel: string;
}> = [
  { code: 'IDR', symbol: 'Rp', idLabel: 'Rupiah Indonesia (IDR)', enLabel: 'Indonesian Rupiah (IDR)' },
  { code: 'USD', symbol: '$', idLabel: 'Dolar AS (USD)', enLabel: 'US Dollar (USD)' },
  { code: 'SGD', symbol: 'S$', idLabel: 'Dolar Singapura (SGD)', enLabel: 'Singapore Dollar (SGD)' },
  { code: 'MYR', symbol: 'RM', idLabel: 'Ringgit Malaysia (MYR)', enLabel: 'Malaysian Ringgit (MYR)' },
  { code: 'EUR', symbol: '€', idLabel: 'Euro (EUR)', enLabel: 'Euro (EUR)' },
  { code: 'GBP', symbol: '£', idLabel: 'Pound Sterling (GBP)', enLabel: 'British Pound (GBP)' },
  { code: 'JPY', symbol: '¥', idLabel: 'Yen Jepang (JPY)', enLabel: 'Japanese Yen (JPY)' },
  { code: 'AUD', symbol: 'A$', idLabel: 'Dolar Australia (AUD)', enLabel: 'Australian Dollar (AUD)' },
  { code: 'KRW', symbol: '₩', idLabel: 'Won Korea (KRW)', enLabel: 'South Korean Won (KRW)' },
  { code: 'CNY', symbol: '¥', idLabel: 'Yuan Tiongkok (CNY)', enLabel: 'Chinese Yuan (CNY)' },
  { code: 'THB', symbol: '฿', idLabel: 'Baht Thailand (THB)', enLabel: 'Thai Baht (THB)' },
  { code: 'SAR', symbol: 'SAR', idLabel: 'Riyal Arab Saudi (SAR)', enLabel: 'Saudi Riyal (SAR)' },
  { code: 'PHP', symbol: '₱', idLabel: 'Peso Filipina (PHP)', enLabel: 'Philippine Peso (PHP)' },
  { code: 'INR', symbol: '₹', idLabel: 'Rupee India (INR)', enLabel: 'Indian Rupee (INR)' },
  { code: 'HKD', symbol: 'HK$', idLabel: 'Dolar Hong Kong (HKD)', enLabel: 'Hong Kong Dollar (HKD)' },
  { code: 'TWD', symbol: 'NT$', idLabel: 'Dolar Taiwan (TWD)', enLabel: 'New Taiwan Dollar (TWD)' },
];

const ZERO_DECIMAL_CURRENCIES = new Set(['IDR', 'JPY', 'KRW', 'VND', 'CLP', 'ISK']);

export const CUSTOM_COLOR_KEYS: CategoryColorKey[] = [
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
];

export const CUSTOM_COLOR_PALETTE: Record<
  CategoryColorKey,
  { idLabel: string; enLabel: string; dot: string; text: string; bg: string; ring: string }
> = {
  emerald: { idLabel: 'Hijau Emerald', enLabel: 'Emerald', dot: 'bg-emerald-600', text: 'text-emerald-800', bg: 'bg-emerald-50', ring: 'ring-emerald-600' },
  teal: { idLabel: 'Teal', enLabel: 'Teal', dot: 'bg-teal-600', text: 'text-teal-800', bg: 'bg-teal-50', ring: 'ring-teal-600' },
  cyan: { idLabel: 'Cyan', enLabel: 'Cyan', dot: 'bg-cyan-600', text: 'text-cyan-800', bg: 'bg-cyan-50', ring: 'ring-cyan-600' },
  sky: { idLabel: 'Biru Langit', enLabel: 'Sky', dot: 'bg-sky-600', text: 'text-sky-800', bg: 'bg-sky-50', ring: 'ring-sky-600' },
  indigo: { idLabel: 'Indigo', enLabel: 'Indigo', dot: 'bg-indigo-600', text: 'text-indigo-800', bg: 'bg-indigo-50', ring: 'ring-indigo-600' },
  violet: { idLabel: 'Ungu Violet', enLabel: 'Violet', dot: 'bg-violet-600', text: 'text-violet-800', bg: 'bg-violet-50', ring: 'ring-violet-600' },
  pink: { idLabel: 'Merah Muda', enLabel: 'Pink', dot: 'bg-pink-600', text: 'text-pink-800', bg: 'bg-pink-50', ring: 'ring-pink-600' },
  rose: { idLabel: 'Rose', enLabel: 'Rose', dot: 'bg-rose-600', text: 'text-rose-800', bg: 'bg-rose-50', ring: 'ring-rose-600' },
  orange: { idLabel: 'Oranye', enLabel: 'Orange', dot: 'bg-orange-600', text: 'text-orange-800', bg: 'bg-orange-50', ring: 'ring-orange-600' },
  amber: { idLabel: 'Amber', enLabel: 'Amber', dot: 'bg-amber-600', text: 'text-amber-800', bg: 'bg-amber-50', ring: 'ring-amber-600' },
  lime: { idLabel: 'Lime', enLabel: 'Lime', dot: 'bg-lime-600', text: 'text-lime-800', bg: 'bg-lime-50', ring: 'ring-lime-600' },
  slate: { idLabel: 'Abu Slate', enLabel: 'Slate', dot: 'bg-slate-600', text: 'text-slate-800', bg: 'bg-slate-100', ring: 'ring-slate-600' },
};

export const DEFAULT_ENABLED_CATEGORIES: BuiltInCategory[] = [
  'makan',
  'minum',
  'belanja',
  'uang_masuk',
  'menstrual',
  'pekerjaan',
  'diary',
];

export const CAT_ORDER: BuiltInCategory[] = [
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
];

export const CAT_GROUPS: Array<{
  id: string;
  idLabel: string;
  enLabel: string;
  categories: BuiltInCategory[];
}> = [
  {
    id: 'core',
    idLabel: 'Dasar & Harian',
    enLabel: 'Core & Daily',
    categories: ['makan', 'minum', 'diary', 'pekerjaan', 'keluarga', 'hobi'],
  },
  {
    id: 'finance',
    idLabel: 'Keuangan & Rutin',
    enLabel: 'Finance & Bills',
    categories: ['belanja', 'uang_masuk', 'transport', 'tagihan', 'tabungan'],
  },
  {
    id: 'wellness',
    idLabel: 'Kesehatan & Gaya Hidup',
    enLabel: 'Health & Lifestyle',
    categories: ['menstrual', 'olahraga', 'tidur', 'kesehatan', 'ibadah', 'mood', 'belajar'],
  },
];

export const CAT_META: Record<
  BuiltInCategory,
  {
    idLabel: string;
    enLabel: string;
    dot: string;
    text: string;
    bg: string;
  }
> = {
  makan: {
    idLabel: 'Makan',
    enLabel: 'Meals',
    dot: 'bg-emerald-600',
    text: 'text-emerald-800',
    bg: 'bg-emerald-50',
  },
  minum: {
    idLabel: 'Minum',
    enLabel: 'Drinks',
    dot: 'bg-sky-600',
    text: 'text-sky-800',
    bg: 'bg-sky-50',
  },
  belanja: {
    idLabel: 'Belanja',
    enLabel: 'Spending',
    dot: 'bg-amber-600',
    text: 'text-amber-800',
    bg: 'bg-amber-50',
  },
  uang_masuk: {
    idLabel: 'Uang Masuk',
    enLabel: 'Income',
    dot: 'bg-green-600',
    text: 'text-green-800',
    bg: 'bg-green-50',
  },
  menstrual: {
    idLabel: 'Menstrual',
    enLabel: 'Menstrual',
    dot: 'bg-rose-600',
    text: 'text-rose-800',
    bg: 'bg-rose-50',
  },
  pekerjaan: {
    idLabel: 'Pekerjaan',
    enLabel: 'Work',
    dot: 'bg-indigo-600',
    text: 'text-indigo-800',
    bg: 'bg-indigo-50',
  },
  diary: {
    idLabel: 'Diary',
    enLabel: 'Diary',
    dot: 'bg-violet-600',
    text: 'text-violet-800',
    bg: 'bg-violet-50',
  },
  olahraga: {
    idLabel: 'Olahraga',
    enLabel: 'Workout',
    dot: 'bg-lime-600',
    text: 'text-lime-800',
    bg: 'bg-lime-50',
  },
  tidur: {
    idLabel: 'Tidur',
    enLabel: 'Sleep',
    dot: 'bg-slate-600',
    text: 'text-slate-800',
    bg: 'bg-slate-100',
  },
  kesehatan: {
    idLabel: 'Kesehatan & Obat',
    enLabel: 'Health & Meds',
    dot: 'bg-red-600',
    text: 'text-red-800',
    bg: 'bg-red-50',
  },
  ibadah: {
    idLabel: 'Ibadah',
    enLabel: 'Prayer / Faith',
    dot: 'bg-teal-600',
    text: 'text-teal-800',
    bg: 'bg-teal-50',
  },
  mood: {
    idLabel: 'Mood & Emosi',
    enLabel: 'Mood & Feeling',
    dot: 'bg-pink-600',
    text: 'text-pink-800',
    bg: 'bg-pink-50',
  },
  belajar: {
    idLabel: 'Belajar & Baca',
    enLabel: 'Study & Reading',
    dot: 'bg-blue-600',
    text: 'text-blue-800',
    bg: 'bg-blue-50',
  },
  transport: {
    idLabel: 'Transportasi',
    enLabel: 'Transport',
    dot: 'bg-cyan-600',
    text: 'text-cyan-800',
    bg: 'bg-cyan-50',
  },
  tagihan: {
    idLabel: 'Tagihan',
    enLabel: 'Bills',
    dot: 'bg-orange-600',
    text: 'text-orange-800',
    bg: 'bg-orange-50',
  },
  tabungan: {
    idLabel: 'Tabungan',
    enLabel: 'Savings',
    dot: 'bg-emerald-700',
    text: 'text-emerald-900',
    bg: 'bg-emerald-50',
  },
  hobi: {
    idLabel: 'Hobi & Hiburan',
    enLabel: 'Hobby & Leisure',
    dot: 'bg-fuchsia-600',
    text: 'text-fuchsia-800',
    bg: 'bg-fuchsia-50',
  },
  keluarga: {
    idLabel: 'Keluarga & Sosial',
    enLabel: 'Family & Social',
    dot: 'bg-yellow-600',
    text: 'text-yellow-800',
    bg: 'bg-yellow-50',
  },
};

export function isCustomCategoryId(raw: string): boolean {
  return /^custom_[a-z0-9_]{1,40}$/.test(String(raw || '').trim());
}

export function makeCustomCategoryId(label: string, existing: CustomCategory[] = []): string {
  const baseSlug = String(label || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 28);
  const root = `custom_${baseSlug || 'kategori'}`;
  const taken = new Set(existing.map((c) => c.id));
  if (!taken.has(root)) return root;
  let n = 2;
  while (taken.has(`${root}_${n}`) && n < 999) n += 1;
  return `${root}_${n}`;
}

export function isSafeHttpsAvatarUrl(raw: unknown): boolean {
  const s = String(raw || '').trim();
  if (!s || s.length > 300 || /[<>"'\s`]/.test(s)) return false;
  try {
    const parsed = new URL(s);
    if (parsed.protocol !== 'https:') return false;
    if (parsed.username || parsed.password) return false;
    if (/\.svg(?:$|\?)/i.test(parsed.pathname)) return false;
    return true;
  } catch {
    return false;
  }
}

export function sanitizeCustomCategories(input: unknown): CustomCategory[] {
  if (!Array.isArray(input)) return [];
  const colorSet = new Set<string>(CUSTOM_COLOR_KEYS);
  const amountTypes = new Set<string>(['expense', 'income', 'none']);
  const seen = new Set<string>();
  const out: CustomCategory[] = [];
  for (const item of input) {
    if (!item || typeof item !== 'object') continue;
    const raw = item as Record<string, unknown>;
    const id = String(raw.id || '').trim().toLowerCase();
    const label = String(raw.label || '')
      .replace(/[\x00-\x1f\x7f<>]/g, '')
      .trim()
      .slice(0, 32);
    if (!isCustomCategoryId(id) || !label || seen.has(id)) continue;
    const colorRaw = String(raw.color || 'emerald').trim();
    const color = (colorSet.has(colorRaw) ? colorRaw : 'emerald') as CategoryColorKey;
    const typeRaw = String(raw.amount_type || 'expense').trim();
    const amount_type = (amountTypes.has(typeRaw) ? typeRaw : 'expense') as CategoryAmountType;
    seen.add(id);
    out.push({ id, label, color, amount_type });
    if (out.length >= MAX_CUSTOM_CATEGORIES) break;
  }
  return out;
}

export function getAllOrderedCategories(customCategories?: CustomCategory[]): DiaryCategory[] {
  const customIds = (customCategories || []).map((c) => c.id);
  return [...CAT_ORDER, ...customIds];
}

export function getCategoryMeta(
  cat: string,
  customCategories?: CustomCategory[],
): {
  idLabel: string;
  enLabel: string;
  dot: string;
  text: string;
  bg: string;
  amount_type: CategoryAmountType;
  isCustom: boolean;
} {
  if (cat in CAT_META) {
    const builtIn = CAT_META[cat as BuiltInCategory];
    return {
      ...builtIn,
      amount_type: cat === 'uang_masuk' ? 'income' : 'expense',
      isCustom: false,
    };
  }
  const found = customCategories?.find((c) => c.id === cat);
  if (found) {
    const palette = CUSTOM_COLOR_PALETTE[found.color] || CUSTOM_COLOR_PALETTE.slate;
    return {
      idLabel: found.label,
      enLabel: found.label,
      dot: palette.dot,
      text: palette.text,
      bg: palette.bg,
      amount_type: found.amount_type,
      isCustom: true,
    };
  }
  const fallbackLabel = isCustomCategoryId(cat)
    ? cat
        .slice('custom_'.length)
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (m) => m.toUpperCase())
    : cat;
  return {
    idLabel: fallbackLabel || 'Diary',
    enLabel: fallbackLabel || 'Diary',
    dot: 'bg-slate-500',
    text: 'text-slate-700',
    bg: 'bg-slate-100',
    amount_type: 'expense',
    isCustom: isCustomCategoryId(cat),
  };
}

export function catLabel(
  cat: DiaryCategory,
  lang: UiLang,
  customCategories?: CustomCategory[],
): string {
  const meta = getCategoryMeta(cat, customCategories);
  return lang === 'en' ? meta.enLabel : meta.idLabel;
}

export function getCategoryAmountType(
  cat: DiaryCategory,
  customCategories?: CustomCategory[],
): CategoryAmountType {
  if (cat === 'uang_masuk') return 'income';
  if (cat in CAT_META) return 'expense';
  const found = customCategories?.find((c) => c.id === cat);
  return found ? found.amount_type : 'expense';
}

export function isIncomeCategory(cat: DiaryCategory, customCategories?: CustomCategory[]): boolean {
  return getCategoryAmountType(cat, customCategories) === 'income';
}

export function isAmountEnabledCategory(
  cat: DiaryCategory,
  customCategories?: CustomCategory[],
): boolean {
  return getCategoryAmountType(cat, customCategories) !== 'none';
}

export function sanitizeEnabledCategories(
  input: unknown,
  customCategories?: CustomCategory[],
): DiaryCategory[] {
  const allowed = new Set<string>(getAllOrderedCategories(customCategories));
  if (!Array.isArray(input)) return [...DEFAULT_ENABLED_CATEGORIES];
  const unique: DiaryCategory[] = [];
  for (const raw of input) {
    const c = String(raw || '').trim() as DiaryCategory;
    if (allowed.has(c) && !unique.includes(c)) unique.push(c);
  }
  return unique.length > 0 ? unique : [...DEFAULT_ENABLED_CATEGORIES];
}

export function resolveDefaultCategory(params: {
  enabledCategories: DiaryCategory[];
  mode: DefaultCategoryMode;
  fixedCategory: DiaryCategory;
  lastUsedCategory: DiaryCategory | null;
  entries: DiaryEntry[];
  lang: UiLang;
}): { category: DiaryCategory; reason: string } {
  const enabled =
    params.enabledCategories.length > 0 ? params.enabledCategories : DEFAULT_ENABLED_CATEGORIES;
  const enabledSet = new Set(enabled);
  const isEn = params.lang === 'en';

  if (params.mode === 'fixed') {
    const chosen = enabledSet.has(params.fixedCategory) ? params.fixedCategory : enabled[0];
    return {
      category: chosen,
      reason: isEn ? 'Fixed default' : 'Default manual',
    };
  }

  if (params.mode === 'most_used') {
    const counts = new Map<DiaryCategory, number>();
    for (const e of params.entries) {
      if (!enabledSet.has(e.category)) continue;
      counts.set(e.category, (counts.get(e.category) || 0) + 1);
    }
    let best: DiaryCategory | null = null;
    let bestCount = 0;
    for (const c of enabled) {
      const n = counts.get(c) || 0;
      if (n > bestCount || (n === bestCount && n > 0 && c === params.lastUsedCategory)) {
        best = c;
        bestCount = n;
      }
    }
    if (best) {
      return {
        category: best,
        reason: isEn
          ? `Most used (${bestCount}×)`
          : `Paling sering (${bestCount}×)`,
      };
    }
    const fallback =
      params.lastUsedCategory && enabledSet.has(params.lastUsedCategory)
        ? params.lastUsedCategory
        : enabled[0];
    return {
      category: fallback,
      reason: isEn ? 'Most used (fallback)' : 'Paling sering dipakai',
    };
  }

  // Default mode: 'last_used' (historically the last used category)
  if (params.lastUsedCategory && enabledSet.has(params.lastUsedCategory)) {
    return {
      category: params.lastUsedCategory,
      reason: isEn ? 'Last used' : 'Terakhir dipakai',
    };
  }

  const latestFromEntries = params.entries
    .filter((e) => enabledSet.has(e.category))
    .slice()
    .sort((a, b) => {
      const ca = a.created_at || 0;
      const cb = b.created_at || 0;
      if (ca !== cb) return cb - ca;
      const ka = `${a.entry_date} ${a.entry_time}`;
      const kb = `${b.entry_date} ${b.entry_time}`;
      return kb.localeCompare(ka);
    })[0];

  if (latestFromEntries) {
    return {
      category: latestFromEntries.category,
      reason: isEn ? 'Last used' : 'Terakhir dipakai',
    };
  }

  return {
    category: enabled[0],
    reason: isEn ? 'Last used (default)' : 'Terakhir dipakai',
  };
}

export function emailToAlias(email: string): string {
  return String(email || '')
    .trim()
    .toLowerCase()
    .replace('@', '_')
    .replace(/[^a-z0-9._-]/g, '')
    .slice(0, 64);
}

export const DEFAULT_PHONE_CC = '62';

export const PHONE_COUNTRY_CODES: Array<{
  cc: string;
  iso: string;
  idName: string;
  enName: string;
}> = [
  { cc: '62', iso: 'ID', idName: 'Indonesia', enName: 'Indonesia' },
  { cc: '65', iso: 'SG', idName: 'Singapura', enName: 'Singapore' },
  { cc: '60', iso: 'MY', idName: 'Malaysia', enName: 'Malaysia' },
  { cc: '1', iso: 'US', idName: 'AS / Kanada', enName: 'US / Canada' },
  { cc: '44', iso: 'GB', idName: 'Inggris', enName: 'UK' },
  { cc: '81', iso: 'JP', idName: 'Jepang', enName: 'Japan' },
  { cc: '61', iso: 'AU', idName: 'Australia', enName: 'Australia' },
  { cc: '82', iso: 'KR', idName: 'Korea Selatan', enName: 'South Korea' },
  { cc: '86', iso: 'CN', idName: 'Tiongkok', enName: 'China' },
  { cc: '66', iso: 'TH', idName: 'Thailand', enName: 'Thailand' },
  { cc: '966', iso: 'SA', idName: 'Arab Saudi', enName: 'Saudi Arabia' },
  { cc: '63', iso: 'PH', idName: 'Filipina', enName: 'Philippines' },
  { cc: '91', iso: 'IN', idName: 'India', enName: 'India' },
  { cc: '852', iso: 'HK', idName: 'Hong Kong', enName: 'Hong Kong' },
  { cc: '886', iso: 'TW', idName: 'Taiwan', enName: 'Taiwan' },
  { cc: '49', iso: 'DE', idName: 'Jerman', enName: 'Germany' },
  { cc: '33', iso: 'FR', idName: 'Prancis', enName: 'France' },
];

const SORTED_PHONE_CCS = PHONE_COUNTRY_CODES.slice().sort((a, b) => b.cc.length - a.cc.length);

export function detectPhoneCountryCode(raw: string, fallback: string = DEFAULT_PHONE_CC): string {
  const s = String(raw || '').trim();
  const digits = s.replace(/\D+/g, '');
  if (!digits) return fallback;
  const cleaned = digits.startsWith('00') ? digits.slice(2) : digits;
  if (cleaned.startsWith('0')) return fallback;
  for (const item of SORTED_PHONE_CCS) {
    if (cleaned.startsWith(item.cc) && cleaned.length >= item.cc.length + 7) {
      return item.cc;
    }
  }
  return fallback;
}

export function stripPhoneCountryCode(raw: string, cc: string): string {
  const digits = String(raw || '').replace(/\D+/g, '');
  if (!digits) return '';
  const cleaned = digits.startsWith('00') ? digits.slice(2) : digits;
  if (cleaned.startsWith('0')) return cleaned.replace(/^0+/, '');
  const cleanCc = String(cc || '').replace(/\D+/g, '');
  if (cleanCc && cleaned.startsWith(cleanCc) && cleaned.length >= cleanCc.length + 7) {
    return cleaned.slice(cleanCc.length);
  }
  return cleaned;
}

export function normalizePhoneAlias(raw: string, defaultCc: string = DEFAULT_PHONE_CC): string {
  const trimmed = String(raw || '').trim();
  const hadPlus = trimmed.startsWith('+');
  let digits = trimmed.replace(/\D+/g, '');
  if (!digits) return '';
  if (digits.startsWith('00') && digits.length > 4) {
    digits = digits.slice(2);
  }
  if (hadPlus) {
    return digits.slice(0, 16);
  }
  const cleanCc = String(defaultCc || DEFAULT_PHONE_CC).replace(/\D+/g, '') || DEFAULT_PHONE_CC;
  if (digits.startsWith('0')) {
    return `${cleanCc}${digits.replace(/^0+/, '')}`.slice(0, 16);
  }
  return digits.slice(0, 16);
}

export function normalizePhoneWithCC(cc: string, localInput: string): string {
  const trimmed = String(localInput || '').trim();
  if (!trimmed) return '';
  const hadPlus = trimmed.startsWith('+');
  let digits = trimmed.replace(/\D+/g, '');
  if (!digits) return '';
  if (digits.startsWith('00') && digits.length > 4) {
    return digits.slice(2).slice(0, 16);
  }
  if (hadPlus) {
    return digits.slice(0, 16);
  }
  const cleanCc = String(cc || DEFAULT_PHONE_CC).replace(/\D+/g, '') || DEFAULT_PHONE_CC;
  if (digits.startsWith('0')) {
    return `${cleanCc}${digits.replace(/^0+/, '')}`.slice(0, 16);
  }
  // Avoid double-prefixing if user already pasted full number starting with selected CC
  if (digits.startsWith(cleanCc) && digits.length >= cleanCc.length + 7) {
    return digits.slice(0, 16);
  }
  return `${cleanCc}${digits}`.slice(0, 16);
}

export function isValidPhoneAlias(raw: string, defaultCc: string = DEFAULT_PHONE_CC): boolean {
  const digits = normalizePhoneAlias(raw, defaultCc);
  return digits.length === 0 || (digits.length >= 8 && digits.length <= 16);
}

export function isValidPublicIdentifier(raw: string): boolean {
  const s = String(raw || '').trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9._-]{2,63}$/.test(s)) return false;
  if (s.includes('..') || s.endsWith('.')) return false;
  return true;
}

const MONTHS_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];
const MONTHS_EN = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const MONTHS_SHORT_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const MONTHS_SHORT_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const DAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

export function makeMonthKey(year: number, monthIdx: number): string {
  return `${year}-${pad2(monthIdx + 1)}`;
}

export function makeDateKey(year: number, monthIdx: number, day: number): string {
  return `${year}-${pad2(monthIdx + 1)}-${pad2(day)}`;
}

export function getMonthTitle(year: number, monthIdx: number, lang: UiLang): string {
  const list = lang === 'en' ? MONTHS_EN : MONTHS_ID;
  return `${list[monthIdx]} ${year}`;
}

export function getWeekdayHeaders(lang: UiLang): string[] {
  return lang === 'en'
    ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    : ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
}

export function formatLongDate(dateKey: string, lang: UiLang): string {
  const [ys, ms, ds] = dateKey.split('-');
  const y = Number(ys);
  const m = Number(ms) - 1;
  const d = Number(ds);
  const dt = new Date(y, m, d);
  const days = lang === 'en' ? DAYS_EN : DAYS_ID;
  const months = lang === 'en' ? MONTHS_SHORT_EN : MONTHS_SHORT_ID;
  return `${days[dt.getDay()]}, ${d} ${months[m]} ${y}`;
}

export function formatShortDate(dateKey: string, lang: UiLang): string {
  const [ys, ms, ds] = dateKey.split('-');
  const months = lang === 'en' ? MONTHS_SHORT_EN : MONTHS_SHORT_ID;
  return `${Number(ds)} ${months[Number(ms) - 1]} ${ys}`;
}

export function formatDayMonth(dateKey: string, lang: UiLang): string {
  const [, ms, ds] = dateKey.split('-');
  const months = lang === 'en' ? MONTHS_SHORT_EN : MONTHS_SHORT_ID;
  return `${Number(ds)} ${months[Number(ms) - 1]}`;
}

export function sanitizeCurrencyCode(raw: unknown): string {
  const code = String(raw || '').trim().toUpperCase().replace(/[^A-Z]/g, '');
  return /^[A-Z]{3}$/.test(code) ? code : DEFAULT_CURRENCY_CODE;
}

export function isZeroDecimalCurrency(code?: string): boolean {
  return ZERO_DECIMAL_CURRENCIES.has(sanitizeCurrencyCode(code));
}

export function getCurrencySymbol(code?: string): string {
  const c = sanitizeCurrencyCode(code);
  const preset = CURRENCY_OPTIONS.find((item) => item.code === c);
  return preset ? preset.symbol : c;
}

export function formatCurrency(n: number, currencyCode: string = DEFAULT_CURRENCY_CODE): string {
  const code = sanitizeCurrencyCode(currencyCode);
  const raw = Number(n) || 0;
  const zeroDec = ZERO_DECIMAL_CURRENCIES.has(code);
  const val = zeroDec ? Math.round(raw) : Math.round(raw * 100) / 100;
  if (code === 'IDR') {
    if (!val) return 'Rp0';
    return `Rp${Math.round(val).toLocaleString('id-ID')}`;
  }
  const hasFraction = !zeroDec && Math.abs(val % 1) > 0.001;
  try {
    return new Intl.NumberFormat(code === 'EUR' ? 'de-DE' : 'en-US', {
      style: 'currency',
      currency: code,
      minimumFractionDigits: hasFraction ? 2 : 0,
      maximumFractionDigits: zeroDec ? 0 : 2,
    }).format(val);
  } catch {
    return `${code} ${val.toLocaleString('en-US', {
      minimumFractionDigits: hasFraction ? 2 : 0,
      maximumFractionDigits: zeroDec ? 0 : 2,
    })}`;
  }
}

export function formatCurrencyCompact(
  n: number,
  currencyCode: string = DEFAULT_CURRENCY_CODE,
  lang: UiLang = 'id',
): string {
  const code = sanitizeCurrencyCode(currencyCode);
  const v = Number(n) || 0;
  if (!v) return '';
  if (code === 'IDR') {
    const r = Math.round(v);
    if (r >= 1_000_000) {
      const m = (r / 1_000_000).toFixed(1).replace(/\.0$/, '');
      return lang === 'en' ? `${m}M` : `${m.replace('.', ',')}jt`;
    }
    if (r >= 1_000) return `${Math.round(r / 1_000)}k`;
    return String(r);
  }
  const sym = getCurrencySymbol(code);
  const prefix = sym.length <= 2 ? sym : '';
  if (v >= 1_000_000) return `${prefix}${(v / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (v >= 1_000) return `${prefix}${(v / 1_000).toFixed(v >= 10_000 ? 0 : 1).replace(/\.0$/, '')}k`;
  const rounded = ZERO_DECIMAL_CURRENCIES.has(code) ? Math.round(v) : Math.round(v * 100) / 100;
  return `${prefix}${rounded}`;
}

export function formatRp(n: number): string {
  return formatCurrency(n, 'IDR');
}

export function formatRpCompact(n: number): string {
  return formatCurrencyCompact(n, 'IDR');
}

export function nowTimeHHMM(): string {
  const d = new Date();
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

export function buildEntryShareText(
  entry: DiaryEntry,
  lang: UiLang,
  hideAmount = false,
  options?: { currencyCode?: string; customCategories?: CustomCategory[] },
): string {
  const currencyCode = options?.currencyCode || DEFAULT_CURRENCY_CODE;
  const customCategories = options?.customCategories;
  const label = catLabel(entry.category, lang, customCategories);
  const amtType = getCategoryAmountType(entry.category, customCategories);
  const isPlus = amtType === 'income' || entry.category === 'tabungan';
  const amt =
    !hideAmount && amtType !== 'none' && entry.amount > 0
      ? isPlus
        ? ` (+${formatCurrency(entry.amount, currencyCode)})`
        : ` (${formatCurrency(entry.amount, currencyCode)})`
      : '';
  const atWord = lang === 'en' ? 'at' : 'pukul';
  const footer = lang === 'en' ? '— logged with logs.my.id' : '— dicatat di logs.my.id';
  return `[${label}] ${formatShortDate(entry.entry_date, lang)} ${atWord} ${entry.entry_time}${amt}\n${entry.note}\n${footer}`;
}

export function buildDayShareText(
  dateKey: string,
  entries: DiaryEntry[],
  lang: UiLang,
  hideAmount = false,
  options?: { currencyCode?: string; customCategories?: CustomCategory[] },
): string {
  const currencyCode = options?.currencyCode || DEFAULT_CURRENCY_CODE;
  const customCategories = options?.customCategories;
  const header =
    lang === 'en'
      ? `Logs for ${formatLongDate(dateKey, lang)}:`
      : `Catatan ${formatLongDate(dateKey, lang)}:`;
  const lines = [header];
  entries.slice(0, 8).forEach((it) => {
    const amtType = getCategoryAmountType(it.category, customCategories);
    const isPlus = amtType === 'income' || it.category === 'tabungan';
    const amt =
      !hideAmount && amtType !== 'none' && it.amount > 0
        ? isPlus
          ? ` [+${formatCurrency(it.amount, currencyCode)}]`
          : ` [${formatCurrency(it.amount, currencyCode)}]`
        : '';
    lines.push(`• ${it.entry_time} (${catLabel(it.category, lang, customCategories)})${amt} — ${it.note}`);
  });
  if (entries.length > 8) {
    lines.push(
      lang === 'en'
        ? `...and ${entries.length - 8} more entries.`
        : `...dan ${entries.length - 8} catatan lainnya.`,
    );
  }
  lines.push(lang === 'en' ? '— tracked on logs.my.id' : '— dibuat dengan logs.my.id');
  return lines.join('\n');
}

export function generateDemoMonthEntries(year: number, monthIdx: number, lang: UiLang): DiaryEntry[] {
  const isEn = lang === 'en';
  const meals = isEn
    ? [
        { t: '07:10', a: 16000, x: 'Whole wheat toast with boiled eggs and avocado.' },
        { t: '07:25', a: 12000, x: 'Warm chicken porridge without peanuts.' },
        { t: '08:00', a: 15000, x: 'Oatmeal bowl with banana and honey.' },
        { t: '12:15', a: 24000, x: 'Chicken noodle soup with lime and greens.' },
        { t: '12:30', a: 28000, x: 'Grilled chicken rice bowl with sambal.' },
        { t: '13:00', a: 32000, x: 'Beef rendang rice with jackfruit curry.' },
        { t: '19:15', a: 22000, x: 'Stir-fried noodles with mustard greens.' },
        { t: '19:40', a: 25000, x: 'Crispy catfish with fresh vegetables and rice.' },
        { t: '18:55', a: 19000, x: 'Warm vegetable soup with half portion of rice.' },
      ]
    : [
        { t: '07:10', a: 16000, x: 'Nasi uduk + telur balado + tempe orek.' },
        { t: '07:25', a: 12000, x: 'Bubur ayam tanpa kacang + kerupuk.' },
        { t: '08:00', a: 15000, x: 'Roti gandum panggang 2 lembar + telur rebus.' },
        { t: '12:15', a: 24000, x: 'Soto ayam lamongan + nasi putih + jeruk nipis.' },
        { t: '12:30', a: 28000, x: 'Ayam geprek sambal matah + tahu goreng.' },
        { t: '13:00', a: 32000, x: 'Nasi padang rendang + sayur nangka.' },
        { t: '19:15', a: 22000, x: 'Mie goreng jawa porsi sedang + sawi.' },
        { t: '19:40', a: 25000, x: 'Pecel lele + lalapan segar + nasi.' },
        { t: '18:55', a: 19000, x: 'Capcay kuah hangat + nasi setengah.' },
      ];

  const drinks = isEn
    ? [
        { t: '06:45', a: 0, x: 'Warm water 500 ml right after waking up.' },
        { t: '09:30', a: 18000, x: 'Iced palm sugar latte (less sugar).' },
        { t: '10:15', a: 10000, x: 'Unsweetened hot tea + tumbler refill 600 ml.' },
        { t: '15:20', a: 15000, x: 'Fresh orange juice without added sugar.' },
        { t: '16:00', a: 0, x: 'Mineral water 400 ml during afternoon break.' },
        { t: '20:30', a: 0, x: 'Warm chamomile tea before bed.' },
      ]
    : [
        { t: '06:45', a: 0, x: 'Air putih hangat 500 ml setelah bangun tidur.' },
        { t: '09:30', a: 18000, x: 'Kopi susu gula aren (less sugar).' },
        { t: '10:15', a: 10000, x: 'Teh tawar hangat + isi ulang tumbler 600 ml.' },
        { t: '15:20', a: 15000, x: 'Jus jeruk segar tanpa gula tambahan.' },
        { t: '16:00', a: 0, x: 'Air mineral 400 ml saat istirahat sore.' },
        { t: '20:30', a: 0, x: 'Teh chamomile hangat sebelum tidur.' },
      ];

  const shopping = isEn
    ? [
        { t: '17:10', a: 45000, x: 'Fresh greens, tomatoes, garlic, and eggs at the market.' },
        { t: '17:40', a: 32000, x: 'Dish soap and kitchen towels.' },
        { t: '11:20', a: 68000, x: 'Fuel refill and parking ticket.' },
        { t: '18:05', a: 55000, x: 'Bananas, apples, and plain yogurt for breakfast.' },
        { t: '14:15', a: 25000, x: 'Backup electricity token and light data pack.' },
        { t: '16:45', a: 89000, x: 'Rice 5 kg and cooking oil 1 L.' },
      ]
    : [
        { t: '17:10', a: 45000, x: 'Belanja sayur, tomat, bawang & telur 1/2 kg di pasar sore.' },
        { t: '17:40', a: 32000, x: 'Sabun cuci piring + tisu dapur di minimarket.' },
        { t: '11:20', a: 68000, x: 'Isi bensin Pertamax + parkir.' },
        { t: '18:05', a: 55000, x: 'Buah pisang, apel & yogurt plain untuk stok sarapan.' },
        { t: '14:15', a: 25000, x: 'Token listrik cadangan / pulsa paket data ringan.' },
        { t: '16:45', a: 89000, x: 'Beras 5 kg & minyak goreng kemasan 1 L.' },
      ];

  const works = isEn
    ? [
        { t: '09:05', x: 'Morning standup, finalized article draft and schedule.' },
        { t: '10:40', x: 'Client call 30 min — landing page revision approved.' },
        { t: '13:45', x: 'Weekly sales recap and replied to 6 emails.' },
        { t: '14:30', x: 'Reviewed promo banner designs with the creative team.' },
        { t: '16:15', x: 'Deployed light website update and checked mobile speed.' },
      ]
    : [
        { t: '09:05', x: 'Standup tim pagi, lanjut finalisasi draft artikel & jadwal tayang.' },
        { t: '10:40', x: 'Meeting klien 30 menit — revisi landing page sudah disetujui.' },
        { t: '13:45', x: 'Input rekap penjualan mingguan dan balas 6 email masuk.' },
        { t: '14:30', x: 'Review desain banner promo bulan depan bersama tim kreatif.' },
        { t: '16:15', x: 'Deploy update ringan website & cek performa di HP.' },
      ];

  const diaries = isEn
    ? [
        { t: '21:10', x: 'Productive day, wrapped up project notes before dusk.' },
        { t: '21:35', x: 'Slept well last night so energy feels steady all day.' },
        { t: '20:50', x: 'Walked 6,500 steps in the afternoon with a podcast.' },
        { t: '22:00', x: 'Weekly spending check: coffee outside is under control.' },
        { t: '21:20', x: 'Outlined next month reading list and tidied the desk.' },
      ]
    : [
        { t: '21:10', x: 'Hari ini produktif, selesai merapikan catatan proyek sebelum maghrib.' },
        { t: '21:35', x: 'Tidur cukup malam kemarin jadi badan terasa jauh lebih segar.' },
        { t: '20:50', x: 'Berhasil jalan kaki 6.500 langkah sore tadi sambil dengar podcast.' },
        { t: '22:00', x: 'Evaluasi pengeluaran minggu ini: kopi di luar sudah mulai terkendali.' },
        { t: '21:20', x: 'Menulis rencana bacaan bulan depan dan beres-beres meja kerja.' },
      ];

  const menstrualNotes: Record<number, { t: string; x: string }> = isEn
    ? {
        10: { t: '08:15', x: 'Cycle day 1 started this morning. Light-medium flow, mild cramps.' },
        11: { t: '07:50', x: 'Cycle day 2 (heavy flow). Warm compress and less caffeine today.' },
        12: { t: '09:00', x: 'Cycle day 3. Moderate flow, feeling much better than yesterday.' },
        13: { t: '10:20', x: 'Cycle day 4. Light flow, warm water and gentle walk.' },
        14: { t: '18:30', x: 'Cycle day 5. Nearly finished, energy back to normal.' },
      }
    : {
        10: { t: '08:15', x: 'Siklus hari ke-1 mulai pagi ini. Flow ringan-sedang, perut sedikit kram.' },
        11: { t: '07:50', x: 'Siklus hari ke-2 (flow deras). Kompres air hangat & kurangi kopi dulu.' },
        12: { t: '09:00', x: 'Siklus hari ke-3. Flow mulai sedang, badan jauh lebih nyaman dari kemarin.' },
        13: { t: '10:20', x: 'Siklus hari ke-4. Flow ringan, tetap minum air hangat & jalan santai.' },
        14: { t: '18:30', x: 'Siklus hari ke-5. Hampir selesai, energi sudah kembali normal.' },
      };

  const incomeNotes: Record<number, { t: string; a: number; x: string }> = isEn
    ? {
        1: { t: '09:12', a: 6500000, x: 'Monthly salary received in main account.' },
        15: { t: '14:25', a: 850000, x: 'Freelance design project payment (invoice #104).' },
        24: { t: '11:48', a: 125000, x: 'Monthly cashback and shipping refund.' },
        28: { t: '16:05', a: 420000, x: 'Digital template sales commission.' },
      }
    : {
        1: { t: '09:12', a: 6500000, x: 'Gaji bulanan masuk ke rekening utama.' },
        15: { t: '14:25', a: 850000, x: 'Pembayaran proyek desain lepas (invoice #104).' },
        24: { t: '11:48', a: 125000, x: 'Cashback belanja bulanan & refund ongkos kirim.' },
        28: { t: '16:05', a: 420000, x: 'Komisi penjualan template digital bulan ini.' },
      };

  const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
  const lastSeedDay = Math.min(30, daysInMonth - 1 > 0 ? Math.min(30, daysInMonth) : daysInMonth);
  const effectiveMax = daysInMonth === 31 ? 30 : lastSeedDay;

  const list: DiaryEntry[] = [];
  let seq = 1;
  const mHash = Math.abs(Math.sin((year * 12 + monthIdx + 1) * 1.73));
  const iHash = Math.abs(Math.cos((year * 12 + monthIdx + 1) * 1.19));
  const expenseFactor = 0.85 + mHash * 0.3;
  const roundExp = (n: number) =>
    n > 0 ? Math.max(1000, Math.round((n * expenseFactor) / 1000) * 1000) : 0;
  const roundInc = (n: number, isSalary: boolean) => {
    if (n <= 0) return 0;
    if (isSalary) return n;
    const f = 0.8 + iHash * 0.45;
    return Math.max(50000, Math.round((n * f) / 25000) * 25000);
  };

  for (let d = 1; d <= effectiveMax; d++) {
    const dk = makeDateKey(year, monthIdx, d);
    const weekday = new Date(year, monthIdx, d).getDay();

    const morning = meals[(d * 2) % 3];
    const lunch = meals[3 + (d % 3)];
    const drink = drinks[d % drinks.length];
    list.push({
      id: `demo-${seq++}`,
      entry_date: dk,
      entry_time: morning.t,
      category: 'makan',
      amount: roundExp(morning.a),
      note: morning.x,
      is_public: true,
      isSeed: true,
    });
    list.push({
      id: `demo-${seq++}`,
      entry_date: dk,
      entry_time: drink.t,
      category: 'minum',
      amount: roundExp(drink.a),
      note: drink.x,
      is_public: true,
      isSeed: true,
    });
    list.push({
      id: `demo-${seq++}`,
      entry_date: dk,
      entry_time: lunch.t,
      category: 'makan',
      amount: roundExp(lunch.a),
      note: lunch.x,
      is_public: true,
      isSeed: true,
    });

    if (incomeNotes[d]) {
      list.push({
        id: `demo-${seq++}`,
        entry_date: dk,
        entry_time: incomeNotes[d].t,
        category: 'uang_masuk',
        amount: roundInc(incomeNotes[d].a, d === 1),
        note: incomeNotes[d].x,
        is_public: true,
        isSeed: true,
      });
    }
    if (menstrualNotes[d]) {
      list.push({
        id: `demo-${seq++}`,
        entry_date: dk,
        entry_time: menstrualNotes[d].t,
        category: 'menstrual',
        amount: 0,
        note: menstrualNotes[d].x,
        is_public: false,
        isSeed: true,
      });
    }
    if (weekday >= 1 && weekday <= 5 && (d % 2 === 1 || d === 26 || d === 30)) {
      const wk = works[d % works.length];
      list.push({
        id: `demo-${seq++}`,
        entry_date: dk,
        entry_time: wk.t,
        category: 'pekerjaan',
        amount: 0,
        note: wk.x,
        is_public: true,
        isSeed: true,
      });
    }
    if (d % 2 === 0) {
      const shop = shopping[(d / 2) % shopping.length];
      list.push({
        id: `demo-${seq++}`,
        entry_date: dk,
        entry_time: shop.t,
        category: 'belanja',
        amount: roundExp(shop.a),
        note: shop.x,
        is_public: true,
        isSeed: true,
      });
    }
    if (d % 3 === 0 || d === 30) {
      const dinner = meals[6 + (d % 3)];
      list.push({
        id: `demo-${seq++}`,
        entry_date: dk,
        entry_time: dinner.t,
        category: 'makan',
        amount: roundExp(dinner.a),
        note: dinner.x,
        is_public: true,
        isSeed: true,
      });
    }
    if (d % 2 === 1 || d === 30) {
      const dy = diaries[d % diaries.length];
      list.push({
        id: `demo-${seq++}`,
        entry_date: dk,
        entry_time: dy.t,
        category: 'diary',
        amount: 0,
        note: dy.x,
        is_public: true,
        isSeed: true,
      });
    }
  }
  return list;
}
