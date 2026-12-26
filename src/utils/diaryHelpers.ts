import type { DefaultCategoryMode, DiaryCategory, DiaryEntry, UiLang } from '../types';

export const DEFAULT_ENABLED_CATEGORIES: DiaryCategory[] = [
  'makan',
  'minum',
  'belanja',
  'uang_masuk',
  'menstrual',
  'pekerjaan',
  'diary',
];

export const CAT_ORDER: DiaryCategory[] = [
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
  categories: DiaryCategory[];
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
  DiaryCategory,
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

export function catLabel(cat: DiaryCategory, lang: UiLang): string {
  const meta = CAT_META[cat] || CAT_META.diary;
  return lang === 'en' ? meta.enLabel : meta.idLabel;
}

export function sanitizeEnabledCategories(input: unknown): DiaryCategory[] {
  const allowed = new Set<string>(CAT_ORDER);
  if (!Array.isArray(input)) return [...DEFAULT_ENABLED_CATEGORIES];
  const unique: DiaryCategory[] = [];
  for (const raw of input) {
    const c = String(raw || '') as DiaryCategory;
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

export function normalizePhoneAlias(raw: string): string {
  const digits = String(raw || '').replace(/\D+/g, '');
  if (!digits) return '';
  if (digits.startsWith('62') && digits.length >= 10) {
    return `0${digits.slice(2)}`.slice(0, 16);
  }
  return digits.slice(0, 16);
}

export function isValidPhoneAlias(raw: string): boolean {
  const digits = normalizePhoneAlias(raw);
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

export function formatRp(n: number): string {
  const v = Math.round(Number(n) || 0);
  if (!v) return 'Rp0';
  return `Rp${v.toLocaleString('id-ID')}`;
}

export function formatRpCompact(n: number): string {
  const v = Math.round(Number(n) || 0);
  if (!v) return '';
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1).replace(/\.0$/, '').replace('.', ',')}jt`;
  if (v >= 1_000) return `${Math.round(v / 1_000)}k`;
  return String(v);
}

export function nowTimeHHMM(): string {
  const d = new Date();
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

export function buildEntryShareText(entry: DiaryEntry, lang: UiLang, hideAmount = false): string {
  const label = catLabel(entry.category, lang);
  const amt =
    !hideAmount && entry.amount > 0
      ? entry.category === 'uang_masuk' || entry.category === 'tabungan'
        ? ` (+${formatRp(entry.amount)})`
        : ` (${formatRp(entry.amount)})`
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
): string {
  const header =
    lang === 'en'
      ? `Logs for ${formatLongDate(dateKey, lang)}:`
      : `Catatan ${formatLongDate(dateKey, lang)}:`;
  const lines = [header];
  entries.slice(0, 8).forEach((it) => {
    const amt =
      !hideAmount && it.amount > 0
        ? it.category === 'uang_masuk' || it.category === 'tabungan'
          ? ` [+${formatRp(it.amount)}]`
          : ` [${formatRp(it.amount)}]`
        : '';
    lines.push(`• ${it.entry_time} (${catLabel(it.category, lang)})${amt} — ${it.note}`);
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
      amount: morning.a,
      note: morning.x,
      is_public: true,
      isSeed: true,
    });
    list.push({
      id: `demo-${seq++}`,
      entry_date: dk,
      entry_time: drink.t,
      category: 'minum',
      amount: drink.a,
      note: drink.x,
      is_public: true,
      isSeed: true,
    });
    list.push({
      id: `demo-${seq++}`,
      entry_date: dk,
      entry_time: lunch.t,
      category: 'makan',
      amount: lunch.a,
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
        amount: incomeNotes[d].a,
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
        amount: shop.a,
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
        amount: dinner.a,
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
