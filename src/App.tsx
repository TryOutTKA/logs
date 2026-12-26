import { useCallback, useEffect, useState } from 'react';
import {
  ExternalLink,
  LogOut,
  RotateCcw,
  Settings,
  SlidersHorizontal,
  UserCheck,
  X,
} from 'lucide-react';
import type {
  CategoryPrefs,
  CustomCategory,
  DiaryCategory,
  DiaryEntry,
  PublicConfig,
  UiLang,
  UserProfile,
} from './types';
import {
  buildDayShareText,
  buildEntryShareText,
  DEFAULT_CURRENCY_CODE,
  DEFAULT_ENABLED_CATEGORIES,
  formatShortDate,
  generateDemoMonthEntries,
  getAllOrderedCategories,
  isValidPublicIdentifier,
  makeDateKey,
  makeMonthKey,
  resolveDefaultCategory,
  sanitizeCurrencyCode,
  sanitizeCustomCategories,
  sanitizeEnabledCategories,
} from './utils/diaryHelpers';
import { BrandLogo, FlagLangToggle } from './components/BrandLogo';
import { CalendarGrid } from './components/CalendarGrid';
import { CategoryPrefsEditor } from './components/CategoryPrefsEditor';
import { DayDetailPanel } from './components/DayDetailPanel';
import { FrontpageHero, LOGS_HERO_THEMES } from './components/FrontpageHero';
import { FrontpageBenefits, FrontpageSections } from './components/FrontpageSections';
import { GoogleSignInButton } from './components/GoogleSignInButton';
import { PublicProfileView } from './components/PublicProfileView';
import { SettingsModal, type SettingsTab } from './components/SettingsModal';
import { SetupDeployPage } from './components/SetupDeployPage';
import { ShareModal } from './components/ShareModal';
import { SiteFooter } from './components/SiteFooter';
import { SummaryStrip } from './components/SummaryStrip';
import { TRUST_SLUGS, TrustPageView, type TrustSlug } from './components/TrustPageView';

const DEMO_STORAGE_KEY = 'logs_my_id_demo_entries_v1';
const DEMO_CAT_PREFS_KEY = 'logs_my_id_demo_cat_prefs_v1';
const DEMO_USER_EMAIL = 'nadiademo@gmail.com';

type RouteState =
  | { view: 'home' }
  | { view: 'setup' }
  | { view: 'trust'; slug: TrustSlug }
  | { view: 'public'; username: string };

function parseRoute(pathname: string): RouteState {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean.startsWith('/setup')) return { view: 'setup' };
  const slugCandidate = clean.slice(1).toLowerCase() as TrustSlug;
  if (TRUST_SLUGS.includes(slugCandidate)) {
    return { view: 'trust', slug: slugCandidate };
  }
  const pubMatch = clean.match(/^\/@([a-z0-9][a-z0-9._-]{2,63})$/i);
  if (pubMatch && isValidPublicIdentifier(pubMatch[1])) {
    return { view: 'public', username: pubMatch[1].toLowerCase() };
  }
  return { view: 'home' };
}

function readInitialLang(): UiLang {
  try {
    const q = new URLSearchParams(window.location.search).get('lang');
    if (q === 'en' || q === 'id') return q;
    const saved = localStorage.getItem('logs_ui_lang');
    if (saved === 'en' || saved === 'id') return saved;
  } catch {
    // ignore
  }
  return 'id';
}

function loadDemoEntries(year: number, monthIdx: number, lang: UiLang): DiaryEntry[] {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DiaryEntry[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }
  const seeded = generateDemoMonthEntries(year, monthIdx, lang);
  try {
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(seeded));
  } catch {
    // ignore
  }
  return seeded;
}

function defaultDemoCatPrefs(): CategoryPrefs {
  return {
    enabled_categories: [...DEFAULT_ENABLED_CATEGORIES],
    custom_categories: [],
    currency_code: DEFAULT_CURRENCY_CODE,
    default_category_mode: 'last_used',
    default_category: 'diary',
    last_used_category: null,
  };
}

function loadDemoCatPrefs(): CategoryPrefs {
  const fallback = defaultDemoCatPrefs();
  try {
    const raw = localStorage.getItem(DEMO_CAT_PREFS_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<CategoryPrefs>;
    const customCategories = sanitizeCustomCategories(parsed.custom_categories);
    const currencyCode = sanitizeCurrencyCode(parsed.currency_code || DEFAULT_CURRENCY_CODE);
    const enabled = sanitizeEnabledCategories(parsed.enabled_categories, customCategories);
    const mode =
      parsed.default_category_mode === 'most_used' ||
      parsed.default_category_mode === 'fixed' ||
      parsed.default_category_mode === 'last_used'
        ? parsed.default_category_mode
        : 'last_used';
    const fixed =
      parsed.default_category && enabled.includes(parsed.default_category)
        ? parsed.default_category
        : enabled[0];
    const lastUsed =
      parsed.last_used_category && enabled.includes(parsed.last_used_category)
        ? parsed.last_used_category
        : null;
    return {
      enabled_categories: enabled,
      custom_categories: customCategories,
      currency_code: currencyCode,
      default_category_mode: mode,
      default_category: fixed,
      last_used_category: lastUsed,
    };
  } catch {
    return fallback;
  }
}

export default function App() {
  const now = new Date();
  const [route, setRoute] = useState<RouteState>(() => parseRoute(window.location.pathname));
  const [lang, setLang] = useState<UiLang>(readInitialLang);
  const [heroThemeIdx, setHeroThemeIdx] = useState(() =>
    Math.floor(Math.random() * LOGS_HERO_THEMES.length),
  );
  const heroTheme = LOGS_HERO_THEMES[heroThemeIdx % LOGS_HERO_THEMES.length];
  const [config, setConfig] = useState<PublicConfig>({
    domain: 'logs.my.id',
    databaseName: 'logsmyid-db',
    databaseId: '3d154727-2bfe-4f7a-b653-f0dd236d3dce',
    googleClientId: '',
    turnstileSiteKey: '',
    antiSpam: { turnstile: false, rateLimit: true, honeypot: true, linkGuard: true },
  });

  // Auth session token kept strictly in JS/React memory (never localStorage)
  const [authToken, setAuthToken] = useState('');
  const [user, setUser] = useState<UserProfile | null>(null);

  // Calendar state
  const [year, setYear] = useState(now.getFullYear());
  const [monthIdx, setMonthIdx] = useState(now.getMonth());
  const [selectedDate, setSelectedDate] = useState(
    makeDateKey(now.getFullYear(), now.getMonth(), now.getDate()),
  );
  const [filterCat, setFilterCat] = useState<'all' | DiaryCategory>('all');

  // Entries: real server entries when signed in, local demo entries when signed out
  const [entries, setEntries] = useState<DiaryEntry[]>(() =>
    loadDemoEntries(now.getFullYear(), now.getMonth(), readInitialLang()),
  );
  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [formNotice, setFormNotice] = useState('');
  const [formError, setFormError] = useState('');

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('profile');
  const [demoCatPrefs, setDemoCatPrefs] = useState<CategoryPrefs>(() => loadDemoCatPrefs());
  const [demoCatModalOpen, setDemoCatModalOpen] = useState(false);
  const [shareModal, setShareModal] = useState<{ open: boolean; title: string; text: string }>({
    open: false,
    title: '',
    text: '',
  });

  const openSettings = useCallback((tab: SettingsTab = 'profile') => {
    setSettingsTab(tab);
    setSettingsOpen(true);
  }, []);

  const updateDemoCatPrefs = useCallback((patch: Partial<CategoryPrefs>) => {
    setDemoCatPrefs((prev) => {
      const next: CategoryPrefs = { ...prev, ...patch };
      try {
        localStorage.setItem(DEMO_CAT_PREFS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);
  const [toast, setToast] = useState<{ msg: string; tone: 'ok' | 'err' } | null>(null);

  const showToast = useCallback((msg: string, tone: 'ok' | 'err' = 'ok') => {
    setToast({ msg, tone });
    setTimeout(() => {
      setToast((curr) => (curr?.msg === msg ? null : curr));
    }, 2800);
  }, []);

  const navigate = useCallback((rawPath: string) => {
    const hashIdx = rawPath.indexOf('#');
    const pathPart = hashIdx >= 0 ? rawPath.slice(0, hashIdx) || '/' : rawPath;
    const hashPart = hashIdx >= 0 ? rawPath.slice(hashIdx + 1) : '';
    const fullTarget = hashPart ? `${pathPart}#${hashPart}` : pathPart;
    if (window.location.pathname + window.location.hash !== fullTarget) {
      window.history.pushState({}, '', fullTarget);
    }
    setRoute(parseRoute(pathPart));
    if (hashPart) {
      setTimeout(() => {
        const el = document.getElementById(hashPart);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        else window.scrollTo({ top: 0, behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  useEffect(() => {
    const onPop = () => setRoute(parseRoute(window.location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Sync <html lang> and page title with route & language
  useEffect(() => {
    document.documentElement.lang = lang;
    const isEn = lang === 'en';
    const titles: Record<TrustSlug, string> = {
      tentang: isEn ? 'About logs.my.id — Daily Calendar Diary' : 'Tentang logs.my.id — Catatan Harian & Diary Kalender',
      kontak: isEn ? 'Contact — logs.my.id' : 'Kontak Resmi — logs.my.id',
      privasi: isEn ? 'Privacy Policy — logs.my.id' : 'Kebijakan Privasi — logs.my.id',
      ketentuan: isEn ? 'Terms of Service — logs.my.id' : 'Syarat & Ketentuan — logs.my.id',
      disclaimer: isEn ? 'Disclaimer — logs.my.id' : 'Disclaimer — logs.my.id',
    };
    if (route.view === 'trust') {
      document.title = titles[route.slug];
    } else if (route.view === 'setup') {
      document.title = isEn ? 'Setup D1 — logs.my.id' : 'Panduan Setup D1 — logs.my.id';
    } else if (route.view === 'public') {
      document.title = `@${route.username} — logs.my.id`;
    } else {
      document.title = isEn
        ? 'logs.my.id — Daily Journal & 31-Day Calendar Diary'
        : 'logs.my.id — Catatan Harian & Diary Kalender 31 Hari';
    }
  }, [lang, route]);

  // Load config + existing HttpOnly session
  useEffect(() => {
    Promise.all([
      fetch('/api/public-config')
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
      fetch('/api/me')
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
    ]).then(([cfg, me]) => {
      if (cfg) setConfig(cfg as PublicConfig);
      if (me && (me as { user?: UserProfile }).user) {
        setUser((me as { user: UserProfile }).user);
      }
    });
  }, []);

  const authHeaders = useCallback((): Record<string, string> => {
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    if (authToken) h.Authorization = `Bearer ${authToken}`;
    return h;
  }, [authToken]);

  // Fetch user's entries from server when signed in
  const loadUserEntries = useCallback(
    async (y: number, mIdx: number) => {
      if (!user) return;
      const monthKey = makeMonthKey(y, mIdx);
      const res = await fetch(`/api/entries?month=${encodeURIComponent(monthKey)}`, {
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
      });
      if (res.ok) {
        const data = (await res.json()) as { entries: DiaryEntry[] };
        setEntries(data.entries || []);
      }
    },
    [user, authToken],
  );

  useEffect(() => {
    if (user) {
      void loadUserEntries(year, monthIdx);
    }
  }, [user, year, monthIdx, loadUserEntries]);

  const selectLang = (next: UiLang) => {
    if (next === lang) return;
    setLang(next);
    try {
      localStorage.setItem('logs_ui_lang', next);
    } catch {
      // ignore
    }
    if (user) {
      void fetch('/api/me', {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify({ lang: next }),
      });
    }
  };

  const toggleLang = () => selectLang(lang === 'id' ? 'en' : 'id');

  const handleGoogleCredential = async (credential: string) => {
    try {
      const res = await fetch('/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credential }),
      });
      const data = (await res.json()) as { token?: string; user?: UserProfile; error?: string };
      if (!res.ok || !data.user) {
        showToast(
          data.error || (lang === 'en' ? 'Google sign-in failed.' : 'Login Google gagal.'),
          'err',
        );
        return;
      }
      if (data.token) setAuthToken(data.token);
      setUser(data.user);
      setLang(data.user.lang || lang);
      navigate('/');
      showToast(
        lang === 'en'
          ? `Welcome, ${data.user.display_name || data.user.username}!`
          : `Selamat datang, ${data.user.display_name || data.user.username}!`,
      );
    } catch {
      showToast(lang === 'en' ? 'Unable to reach server.' : 'Gagal terhubung ke server.', 'err');
    }
  };

  const handleDemoLogin = async () => {
    setDemoLoading(true);
    try {
      const res = await fetch('/api/auth/demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = (await res.json()) as { token?: string; user?: UserProfile; error?: string };
      if (!res.ok || !data.user) {
        showToast(
          data.error || (lang === 'en' ? 'Demo sign-in unavailable.' : 'Login akun demo gagal.'),
          'err',
        );
        return;
      }
      if (data.token) setAuthToken(data.token);
      setUser(data.user);
      navigate('/');
      showToast(
        lang === 'en'
          ? `Signed in as ${data.user.display_name || data.user.username}`
          : `Masuk sebagai ${data.user.display_name || data.user.username}`,
      );
    } catch {
      showToast(lang === 'en' ? 'Unable to reach server.' : 'Gagal terhubung ke server.', 'err');
    } finally {
      setDemoLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', {
      method: 'POST',
      headers: authHeaders(),
    }).catch(() => undefined);
    setAuthToken('');
    setUser(null);
    setEntries(loadDemoEntries(year, monthIdx, lang));
    showToast(lang === 'en' ? 'Signed out.' : 'Berhasil keluar.');
  };

  const handleSaveSettings = async (
    patch: Partial<UserProfile>,
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!user) return { ok: false };
    const res = await fetch('/api/me', {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify(patch),
    });
    const data = (await res.json()) as { user?: UserProfile; error?: string };
    if (!res.ok || !data.user) {
      return { ok: false, error: data.error };
    }
    setUser(data.user);
    return { ok: true };
  };

  const handleDeleteAccount = async () => {
    const res = await fetch('/api/me', {
      method: 'DELETE',
      headers: authHeaders(),
    });
    if (res.ok) {
      setAuthToken('');
      setUser(null);
      setSettingsOpen(false);
      setEntries(loadDemoEntries(year, monthIdx, lang));
      showToast(lang === 'en' ? 'Account deleted.' : 'Akun berhasil dihapus.');
    }
  };

  const handleAddEntry = async (payload: {
    entry_date: string;
    entry_time: string;
    category: DiaryCategory;
    amount: number;
    note: string;
    is_public: boolean;
    website: string;
    turnstileToken: string;
  }): Promise<boolean> => {
    setFormError('');
    setFormNotice('');

    if (!user) {
      const next: DiaryEntry = {
        id: `demo-${Date.now()}`,
        entry_date: payload.entry_date,
        entry_time: payload.entry_time,
        category: payload.category,
        amount: payload.amount,
        note: payload.note,
        is_public: payload.is_public,
      };
      setEntries((prev) => {
        const updated = [...prev, next];
        try {
          localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(updated));
        } catch {
          // ignore
        }
        return updated;
      });
      updateDemoCatPrefs({ last_used_category: payload.category });
      setFormNotice(
        lang === 'en'
          ? `Saved locally on ${formatShortDate(payload.entry_date, lang)}, ${payload.entry_time}`
          : `Tersimpan lokal di ${formatShortDate(payload.entry_date, lang)}, ${payload.entry_time}`,
      );
      return true;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/entries', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        entry?: DiaryEntry;
        last_used_category?: DiaryCategory;
        error?: string;
      };
      if (!res.ok || !data.entry) {
        setFormError(data.error || (lang === 'en' ? 'Failed to save entry.' : 'Gagal menyimpan catatan.'));
        return false;
      }
      setEntries((prev) => [...prev, data.entry!]);
      const nextLastUsed = data.last_used_category || payload.category;
      setUser((prev) => (prev ? { ...prev, last_used_category: nextLastUsed } : prev));
      setFormNotice(
        lang === 'en'
          ? `Saved on ${formatShortDate(payload.entry_date, lang)}, ${payload.entry_time}`
          : `Tersimpan di ${formatShortDate(payload.entry_date, lang)}, ${payload.entry_time}`,
      );
      return true;
    } catch {
      setFormError(lang === 'en' ? 'Network error.' : 'Gagal terhubung ke server.');
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateEntry = async (
    id: number | string,
    payload: {
      entry_time: string;
      category: DiaryCategory;
      amount: number;
      note: string;
      is_public: boolean;
    },
  ): Promise<boolean> => {
    setFormError('');
    setFormNotice('');

    if (!user) {
      setEntries((prev) => {
        const updated = prev.map((it) => (it.id === id ? { ...it, ...payload } : it));
        try {
          localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(updated));
        } catch {
          // ignore
        }
        return updated;
      });
      setFormNotice(lang === 'en' ? 'Demo entry updated.' : 'Catatan demo diperbarui.');
      return true;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/entries/${encodeURIComponent(String(id))}`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { entry?: DiaryEntry; error?: string };
      if (!res.ok || !data.entry) {
        setFormError(data.error || (lang === 'en' ? 'Failed to update.' : 'Gagal memperbarui catatan.'));
        return false;
      }
      setEntries((prev) => prev.map((it) => (it.id === id ? data.entry! : it)));
      setFormNotice(lang === 'en' ? 'Entry updated.' : 'Catatan diperbarui.');
      return true;
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteEntry = async (id: number | string) => {
    if (!user) {
      setEntries((prev) => {
        const updated = prev.filter((it) => it.id !== id);
        try {
          localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(updated));
        } catch {
          // ignore
        }
        return updated;
      });
      return;
    }
    const res = await fetch(`/api/entries/${encodeURIComponent(String(id))}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    if (res.ok) {
      setEntries((prev) => prev.filter((it) => it.id !== id));
    }
  };

  const handleResetDemo = () => {
    const seeded = generateDemoMonthEntries(year, monthIdx, lang);
    setEntries(seeded);
    try {
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(seeded));
    } catch {
      // ignore
    }
    showToast(lang === 'en' ? 'Demo data reset.' : 'Data demo direset.');
  };

  const handlePrevMonth = () => {
    const nm = monthIdx - 1 < 0 ? 11 : monthIdx - 1;
    const ny = monthIdx - 1 < 0 ? year - 1 : year;
    setYear(ny);
    setMonthIdx(nm);
    setSelectedDate(makeDateKey(ny, nm, 1));
    if (!user) {
      setEntries((prev) => {
        const prefix = `${makeMonthKey(ny, nm)}-`;
        if (prev.some((e) => e.entry_date.startsWith(prefix))) return prev;
        return generateDemoMonthEntries(ny, nm, lang);
      });
    }
  };

  const handleNextMonth = () => {
    const nm = monthIdx + 1 > 11 ? 0 : monthIdx + 1;
    const ny = monthIdx + 1 > 11 ? year + 1 : year;
    setYear(ny);
    setMonthIdx(nm);
    setSelectedDate(makeDateKey(ny, nm, 1));
    if (!user) {
      setEntries((prev) => {
        const prefix = `${makeMonthKey(ny, nm)}-`;
        if (prev.some((e) => e.entry_date.startsWith(prefix))) return prev;
        return generateDemoMonthEntries(ny, nm, lang);
      });
    }
  };

  const handleToday = () => {
    const t = new Date();
    setYear(t.getFullYear());
    setMonthIdx(t.getMonth());
    setSelectedDate(makeDateKey(t.getFullYear(), t.getMonth(), t.getDate()));
  };

  const monthPrefix = `${makeMonthKey(year, monthIdx)}-`;
  const monthEntries = entries.filter((e) => e.entry_date.startsWith(monthPrefix));
  const showFrontpage = route.view === 'home' && !user;

  const activeCustomCategories = user
    ? sanitizeCustomCategories(user.custom_categories)
    : sanitizeCustomCategories(demoCatPrefs.custom_categories);
  const activeCurrencyCode = user
    ? sanitizeCurrencyCode(user.currency_code || DEFAULT_CURRENCY_CODE)
    : sanitizeCurrencyCode(demoCatPrefs.currency_code || DEFAULT_CURRENCY_CODE);
  const activeEnabledCategories = user
    ? sanitizeEnabledCategories(user.enabled_categories, activeCustomCategories)
    : sanitizeEnabledCategories(demoCatPrefs.enabled_categories, activeCustomCategories);
  const activeDefaultMode = user
    ? user.default_category_mode || 'last_used'
    : demoCatPrefs.default_category_mode;
  const activeFixedCategory = user
    ? user.default_category || activeEnabledCategories[0]
    : demoCatPrefs.default_category;
  const activeLastUsedCategory = user
    ? user.last_used_category
    : demoCatPrefs.last_used_category;
  const defaultCatInfo = resolveDefaultCategory({
    enabledCategories: activeEnabledCategories,
    mode: activeDefaultMode,
    fixedCategory: activeFixedCategory,
    lastUsedCategory: activeLastUsedCategory,
    entries: monthEntries,
    lang,
  });

  const openShareEntry = (
    entry: DiaryEntry,
    hideAmount = false,
    options?: { currencyCode?: string; customCategories?: CustomCategory[] },
  ) => {
    const shareOpts = options || {
      currencyCode: activeCurrencyCode,
      customCategories: activeCustomCategories,
    };
    setShareModal({
      open: true,
      title: lang === 'en' ? `Share Log (${entry.entry_time})` : `Bagikan Catatan (${entry.entry_time})`,
      text: buildEntryShareText(entry, lang, hideAmount, shareOpts),
    });
  };

  const openShareDay = (
    dk: string,
    dayEntries: DiaryEntry[],
    hideAmount = false,
    options?: { currencyCode?: string; customCategories?: CustomCategory[] },
  ) => {
    const shareOpts = options || {
      currencyCode: activeCurrencyCode,
      customCategories: activeCustomCategories,
    };
    const title =
      lang === 'en'
        ? `Share ${formatShortDate(dk, lang)}`
        : `Bagikan Ringkasan ${formatShortDate(dk, lang)}`;
    const text = dayEntries.length
      ? buildDayShareText(dk, dayEntries, lang, hideAmount, shareOpts)
      : lang === 'en'
        ? `No logs yet on ${formatShortDate(dk, lang)} — tracked with logs.my.id`
        : `Belum ada catatan pada ${formatShortDate(dk, lang)} — dibuat dengan logs.my.id`;
    setShareModal({ open: true, title, text });
  };

  const handleManageCategories = () => {
    if (user) openSettings('categories');
    else setDemoCatModalOpen(true);
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Header bar aligned with komen.web.id concept: stacked brand lockup, concise nav, flag toggle & primary action */}
      <header
        role="banner"
        className={`sticky top-0 z-40 border-b backdrop-blur-md transition-colors duration-300 ${
          showFrontpage
            ? 'bg-slate-950/90 border-white/10 text-white'
            : 'bg-white/95 border-slate-200 text-slate-900'
        }`}
      >
        <div className="max-w-[1280px] mx-auto px-4 sm:px-5 min-h-[56px] sm:min-h-[80px] py-2 sm:py-3 flex items-center justify-between gap-3 sm:gap-6">
          {/* Left: Stacked brand lockup (LOGS / logs.my.id) */}
          <BrandLogo
            variant={showFrontpage ? 'dark' : 'light'}
            size="header"
            href="/"
            onNavigate={navigate}
          />

          {/* Right: Concise nav links + primary action + SVG flag toggle */}
          <div className="flex items-center gap-2.5 sm:gap-4 shrink-0">
            <nav
              className={`hidden md:flex items-center gap-5 text-[14px] font-semibold ${
                showFrontpage ? 'text-slate-200' : 'text-slate-600'
              }`}
              aria-label="Navigasi"
            >
              {showFrontpage ? (
                <>
                  <button
                    type="button"
                    onClick={() => scrollToSection('live-demo')}
                    className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {lang === 'en' ? 'Demo' : 'Demo Kalender'}
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection('cara-mulai')}
                    className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {lang === 'en' ? 'How It Works' : 'Cara Mulai'}
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection('gratis-privasi')}
                    className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {lang === 'en' ? 'Privacy' : 'Gratis & Privasi'}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate('/')}
                  className={`hover:text-emerald-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    route.view === 'home' ? 'text-emerald-700' : ''
                  }`}
                >
                  {lang === 'en' ? 'Calendar' : 'Kalender'}
                </button>
              )}
              {user ? (
                <>
                  <button
                    type="button"
                    onClick={() => navigate(`/@${user.username}`)}
                    className={`hover:text-emerald-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      route.view === 'public' && route.username === user.username ? 'text-emerald-700' : ''
                    }`}
                  >
                    {lang === 'en' ? 'Public Page' : 'Halaman Publik'}
                  </button>
                  <button
                    type="button"
                    onClick={() => openSettings('profile')}
                    className="hover:text-emerald-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {lang === 'en' ? 'Privacy' : 'Privasi'}
                  </button>
                </>
              ) : null}
              <button
                type="button"
                onClick={() => navigate('/setup')}
                className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  showFrontpage
                    ? 'hover:text-white'
                    : route.view === 'setup'
                      ? 'text-emerald-700'
                      : 'hover:text-emerald-700'
                }`}
              >
                {lang === 'en' ? 'Setup D1' : 'Setup D1'}
              </button>
            </nav>

            {user ? (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 min-h-[34px] sm:min-h-[42px] px-2.5 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-[14px] font-semibold rounded-[9px] sm:rounded-[11px] border border-slate-300 bg-white text-slate-900 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                {lang === 'en' ? 'Sign Out' : 'Keluar'}
              </button>
            ) : (
              <div className="flex items-center gap-2 shrink-0">
                {config.demoLoginEnabled ? (
                  <button
                    type="button"
                    onClick={handleDemoLogin}
                    disabled={demoLoading}
                    className={`inline-flex items-center gap-1.5 min-h-[34px] sm:min-h-[40px] px-2.5 sm:px-3.5 py-1.5 text-xs font-semibold rounded-[9px] sm:rounded-[10px] border transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 ${
                      showFrontpage
                        ? 'border-white/25 bg-white/10 text-white hover:bg-white/20'
                        : 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                    }`}
                  >
                    <UserCheck className="h-3.5 w-3.5 shrink-0" />
                    <span className="hidden sm:inline">
                      {demoLoading
                        ? lang === 'en'
                          ? 'Loading…'
                          : 'Memuat…'
                        : lang === 'en'
                          ? 'Demo Account'
                          : 'Akun Demo'}
                    </span>
                    <span className="sm:hidden">Demo</span>
                  </button>
                ) : null}
                <GoogleSignInButton
                  clientId={config.googleClientId}
                  lang={lang}
                  onCredential={handleGoogleCredential}
                  onMissingConfigClick={() => navigate('/setup')}
                />
              </div>
            )}

            <FlagLangToggle
              lang={lang}
              onSelect={selectLang}
              variant={showFrontpage ? 'dark' : 'light'}
            />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1">
        {route.view === 'setup' ? (
          <SetupDeployPage lang={lang} onBack={() => navigate('/')} />
        ) : route.view === 'trust' ? (
          <TrustPageView slug={route.slug} lang={lang} onNavigate={navigate} />
        ) : route.view === 'public' ? (
          <PublicProfileView
            username={route.username}
            lang={lang}
            onBack={() => navigate('/')}
            onShareEntry={openShareEntry}
            onShareDay={openShareDay}
          />
        ) : showFrontpage ? (
          <>
            {/* Band 1: komen.web.id-style Rotating Dark Glass Hero */}
            <FrontpageHero
              lang={lang}
              theme={heroTheme}
              googleClientId={config.googleClientId}
              demoLoginEnabled={config.demoLoginEnabled}
              demoLoading={demoLoading}
              onNextTheme={() => setHeroThemeIdx((i) => (i + 1) % LOGS_HERO_THEMES.length)}
              onGoogleCredential={handleGoogleCredential}
              onDemoLogin={handleDemoLogin}
              onSetupClick={() => navigate('/setup')}
              onJumpToDemo={() => scrollToSection('live-demo')}
            />

            {/* Band 2: Soft Slate-Blue Live Interactive Diary Calendar Demo */}
            <section
              id="live-demo"
              className="bg-gradient-to-b from-white via-[#f4f7fc] to-[#eaf0f9] border-b border-slate-200/90 py-12 sm:py-16 scroll-mt-14"
            >
              <div className="max-w-[1280px] mx-auto px-4 sm:px-5">
                <div className="flex items-end justify-between gap-4 flex-wrap mb-6">
                  <div className="max-w-[720px]">
                    <h2 className="text-[clamp(24px,2.8vw,34px)] font-extrabold tracking-tight text-slate-900 leading-tight">
                      {lang === 'en'
                        ? 'Try the 31-Day Diary Calendar Live'
                        : 'Coba Kalender Diary 31 Hari Secara Langsung'}
                    </h2>
                    <p className="mt-2 text-sm sm:text-[15.5px] text-slate-600 leading-relaxed">
                      {lang === 'en'
                        ? 'Click any date to inspect hour-by-minute notes, pick from 18 categories, test automatic default selection, or share entries. No login needed to test.'
                        : 'Klik tanggal untuk melihat catatan jam:menit, pilih dari 18 kategori, coba default kategori otomatis, atau bagikan entri. Bisa dicoba langsung tanpa login.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleResetDemo}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    {lang === 'en' ? 'Reset Demo Data' : 'Reset Data Demo'}
                  </button>
                </div>

                <SummaryStrip
                  year={year}
                  monthIdx={monthIdx}
                  selectedDate={selectedDate}
                  lang={lang}
                  entries={monthEntries}
                  currencyCode={activeCurrencyCode}
                  customCategories={activeCustomCategories}
                />

                <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.42fr)_minmax(340px,0.98fr)] gap-5 items-start">
                  <CalendarGrid
                    year={year}
                    monthIdx={monthIdx}
                    selectedDate={selectedDate}
                    filterCat={filterCat}
                    lang={lang}
                    entries={monthEntries}
                    enabledCategories={activeEnabledCategories}
                    customCategories={activeCustomCategories}
                    currencyCode={activeCurrencyCode}
                    sourceNote={
                      lang === 'en'
                        ? 'Interactive preview · Saved locally in your browser'
                        : 'Pratinjau interaktif · Tersimpan lokal di browser'
                    }
                    onSelectDate={(dk) => {
                      setSelectedDate(dk);
                      setFormNotice('');
                      setFormError('');
                    }}
                    onPrevMonth={handlePrevMonth}
                    onNextMonth={handleNextMonth}
                    onToday={handleToday}
                    onFilterChange={setFilterCat}
                    onManageCategories={handleManageCategories}
                  />

                  <DayDetailPanel
                    selectedDate={selectedDate}
                    entries={monthEntries}
                    filterCat={filterCat}
                    lang={lang}
                    enabledCategories={activeEnabledCategories}
                    customCategories={activeCustomCategories}
                    currencyCode={activeCurrencyCode}
                    defaultCategory={defaultCatInfo.category}
                    defaultCategoryReason={defaultCatInfo.reason}
                    turnstileSiteKey=""
                    submitting={submitting}
                    formNotice={formNotice}
                    formError={formError}
                    onManageCategories={handleManageCategories}
                    onAddEntry={handleAddEntry}
                    onUpdateEntry={handleUpdateEntry}
                    onDeleteEntry={handleDeleteEntry}
                    onShareEntry={(e) => openShareEntry(e, false)}
                    onShareDay={(dk, list) => openShareDay(dk, list, false)}
                  />
                </div>

                <FrontpageBenefits lang={lang} />
              </div>
            </section>

            {/* Band 3 & 4: 3-Step Guide + Free & Privacy Trust Cards */}
            <FrontpageSections
              lang={lang}
              onStartClick={() =>
                config.googleClientId ? scrollToSection('hero-top') : navigate('/setup')
              }
            />
          </>
        ) : (
          <main className="max-w-[1280px] mx-auto px-4 sm:px-5 py-6 pb-16">
            {user?.email === DEMO_USER_EMAIL ? (
              <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50/80 px-4 py-3 flex items-center justify-between gap-3 flex-wrap text-xs text-emerald-950">
                <div className="flex items-center gap-2 min-w-0">
                  <UserCheck className="h-4 w-4 text-emerald-700 shrink-0" />
                  <p className="leading-snug">
                    <strong className="font-bold">
                      {lang === 'en' ? 'Demo Account Active:' : 'Mode Akun Demo:'}
                    </strong>{' '}
                    {lang === 'en'
                      ? 'Explore the full user panel, 18 categories, privacy toggles, and public aliases:'
                      : 'Coba panel pengguna lengkap, 18 kategori, kontrol privasi, dan alias publik:'}{' '}
                    <button
                      type="button"
                      onClick={() => navigate(`/@${user.username}`)}
                      className="font-mono font-semibold text-emerald-800 hover:underline cursor-pointer"
                    >
                      @{user.username}
                    </button>
                    {user.alias_email_public ? (
                      <>
                        {' · '}
                        <button
                          type="button"
                          onClick={() => navigate(`/@${user.email.replace('@', '_')}`)}
                          className="font-mono font-semibold text-emerald-800 hover:underline cursor-pointer"
                        >
                          @{user.email.replace('@', '_')}
                        </button>
                      </>
                    ) : null}
                    {user.alias_phone_public && user.phone ? (
                      <>
                        {' · '}
                        <button
                          type="button"
                          onClick={() => navigate(`/@${user.phone}`)}
                          className="font-mono font-semibold text-emerald-800 hover:underline cursor-pointer"
                        >
                          @{user.phone}
                        </button>
                      </>
                    ) : null}
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => openSettings('profile')}
                    className="font-bold text-emerald-800 hover:underline cursor-pointer whitespace-nowrap"
                  >
                    {lang === 'en' ? 'Open User Panel' : 'Buka Panel Pengguna'}
                  </button>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="font-semibold text-slate-600 hover:text-slate-900 hover:underline cursor-pointer whitespace-nowrap"
                  >
                    {lang === 'en' ? 'Exit Demo' : 'Keluar Demo'}
                  </button>
                </div>
              </div>
            ) : null}

            {/* Signed-in Personal Workspace */}
            <section className="flex items-end justify-between gap-4 sm:gap-6 flex-wrap mb-5">
              <div className="max-w-[740px]">
                <h1 className="text-[clamp(22px,3vw,32px)] font-extrabold tracking-tight leading-tight text-slate-900">
                  {lang === 'en'
                    ? `Daily Journal of ${user!.display_name || user!.username}`
                    : `Catatan Harian ${user!.display_name || user!.username}`}
                </h1>
                <p className="mt-2 text-sm sm:text-[15.5px] text-slate-600 leading-relaxed">
                  {lang === 'en'
                    ? 'Track meals, drinks, spending, income, menstrual cycle, work, and diary entries with exact timestamps. Choose independently whether your calendar and timeline are public or private.'
                    : 'Catat makan, minum, belanja, uang masuk, siklus menstrual, pekerjaan, dan diary dengan jam & menit akurat. Atur visibilitas publik atau privat untuk kalender dan timeline Anda.'}
                </p>
                <p className="mt-2 text-xs text-slate-500">
                  {lang === 'en' ? 'Calendar: ' : 'Kalender: '}
                  <span className="font-semibold text-slate-700">
                    {user!.calendar_public
                      ? lang === 'en'
                        ? 'Public'
                        : 'Publik'
                      : lang === 'en'
                        ? 'Private'
                        : 'Privat'}
                  </span>
                  {' · '}
                  {lang === 'en' ? 'Timeline: ' : 'Timeline: '}
                  <span className="font-semibold text-slate-700">
                    {user!.timeline_public
                      ? lang === 'en'
                        ? 'Public'
                        : 'Publik'
                      : lang === 'en'
                        ? 'Private'
                        : 'Privat'}
                  </span>
                  {' · '}
                  <button
                    type="button"
                    onClick={() => navigate(`/@${user!.username}`)}
                    className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline cursor-pointer"
                  >
                    logs.my.id/@{user!.username}
                    <ExternalLink className="h-3 w-3" />
                  </button>
                </p>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => openSettings('categories')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  {lang === 'en' ? 'Categories' : 'Kategori'}
                </button>
                <button
                  type="button"
                  onClick={() => openSettings('profile')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Settings className="h-3.5 w-3.5" />
                  {lang === 'en' ? 'Profile & Privacy' : 'Profil & Privasi'}
                </button>
              </div>
            </section>

            {/* 4-column Summary Strip */}
            <SummaryStrip
              year={year}
              monthIdx={monthIdx}
              selectedDate={selectedDate}
              lang={lang}
              entries={monthEntries}
              currencyCode={activeCurrencyCode}
              customCategories={activeCustomCategories}
            />

            {/* Main 2-column Calendar + Sticky Day Detail Workspace */}
            <section className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.42fr)_minmax(340px,0.98fr)] gap-5 items-start">
              <CalendarGrid
                year={year}
                monthIdx={monthIdx}
                selectedDate={selectedDate}
                filterCat={filterCat}
                lang={lang}
                entries={monthEntries}
                enabledCategories={activeEnabledCategories}
                customCategories={activeCustomCategories}
                currencyCode={activeCurrencyCode}
                sourceNote={lang === 'en' ? 'Synced to your account' : 'Tersimpan di akun Anda'}
                onSelectDate={(dk) => {
                  setSelectedDate(dk);
                  setFormNotice('');
                  setFormError('');
                }}
                onPrevMonth={handlePrevMonth}
                onNextMonth={handleNextMonth}
                onToday={handleToday}
                onFilterChange={setFilterCat}
                onManageCategories={handleManageCategories}
              />

              <DayDetailPanel
                selectedDate={selectedDate}
                entries={monthEntries}
                filterCat={filterCat}
                lang={lang}
                enabledCategories={activeEnabledCategories}
                customCategories={activeCustomCategories}
                currencyCode={activeCurrencyCode}
                defaultCategory={defaultCatInfo.category}
                defaultCategoryReason={defaultCatInfo.reason}
                turnstileSiteKey={config.turnstileSiteKey}
                submitting={submitting}
                formNotice={formNotice}
                formError={formError}
                onManageCategories={handleManageCategories}
                onAddEntry={handleAddEntry}
                onUpdateEntry={handleUpdateEntry}
                onDeleteEntry={handleDeleteEntry}
                onShareEntry={(e) => openShareEntry(e, false)}
                onShareDay={(dk, list) => openShareDay(dk, list, false)}
              />
            </section>
          </main>
        )}
      </div>

      {/* 4-column dark footer aligned with komen.web.id concept */}
      <SiteFooter
        lang={lang}
        user={user}
        onNavigate={navigate}
        onToggleLang={toggleLang}
        onOpenSettings={() => openSettings('profile')}
      />

      {/* Modals & Toast */}
      <ShareModal
        open={shareModal.open}
        title={shareModal.title}
        text={shareModal.text}
        url={window.location.href}
        lang={lang}
        onClose={() => setShareModal((prev) => ({ ...prev, open: false }))}
      />

      {user ? (
        <SettingsModal
          open={settingsOpen}
          initialTab={settingsTab}
          lang={lang}
          user={user}
          entries={monthEntries}
          authToken={authToken}
          onClose={() => setSettingsOpen(false)}
          onSave={handleSaveSettings}
          onDeleteAccount={handleDeleteAccount}
          onOpenPublicProfile={(uname) => navigate(`/@${uname}`)}
        />
      ) : null}

      {!user && demoCatModalOpen ? (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={lang === 'en' ? 'Demo Category Settings' : 'Pengaturan Kategori Demo'}
        >
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-[600px] max-h-[90vh] flex flex-col overflow-hidden shadow-xl">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-[15px] font-bold text-slate-900">
                  {lang === 'en' ? 'Categories & Default Logic' : 'Kategori & Default Otomatis'}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {lang === 'en'
                    ? 'Preview mode · Saved locally in this browser'
                    : 'Mode pratinjau · Tersimpan lokal di browser ini'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDemoCatModalOpen(false)}
                aria-label={lang === 'en' ? 'Close' : 'Tutup'}
                className="h-8 w-8 rounded-lg inline-flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto">
              <CategoryPrefsEditor
                lang={lang}
                enabledCategories={activeEnabledCategories}
                customCategories={activeCustomCategories}
                currencyCode={activeCurrencyCode}
                defaultMode={activeDefaultMode}
                fixedCategory={activeFixedCategory}
                lastUsedCategory={activeLastUsedCategory}
                entries={monthEntries}
                onChangeEnabled={(next) => {
                  updateDemoCatPrefs({
                    enabled_categories: next,
                    default_category: next.includes(activeFixedCategory)
                      ? activeFixedCategory
                      : next[0],
                  });
                }}
                onChangeCustomCategories={(nextCustom, nextEnabled) => {
                  const enabledList = nextEnabled || activeEnabledCategories;
                  const validSet = new Set(getAllOrderedCategories(nextCustom));
                  updateDemoCatPrefs({
                    custom_categories: nextCustom,
                    enabled_categories: enabledList,
                    default_category: enabledList.includes(activeFixedCategory)
                      ? activeFixedCategory
                      : enabledList[0],
                    last_used_category:
                      activeLastUsedCategory && validSet.has(activeLastUsedCategory)
                        ? activeLastUsedCategory
                        : null,
                  });
                  if (filterCat !== 'all' && !validSet.has(filterCat)) {
                    setFilterCat('all');
                  }
                }}
                onChangeCurrencyCode={(next) => updateDemoCatPrefs({ currency_code: next })}
                onChangeMode={(next) => updateDemoCatPrefs({ default_category_mode: next })}
                onChangeFixed={(next) => updateDemoCatPrefs({ default_category: next })}
              />
            </div>
            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-end">
              <button
                type="button"
                onClick={() => setDemoCatModalOpen(false)}
                className="px-4 py-2 text-xs font-bold rounded-lg bg-emerald-700 text-white hover:bg-emerald-800 transition-colors cursor-pointer"
              >
                {lang === 'en' ? 'Done' : 'Selesai'}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {toast ? (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl text-xs font-semibold shadow-lg border ${
            toast.tone === 'err'
              ? 'bg-rose-600 border-rose-700 text-white'
              : 'bg-slate-900 border-slate-800 text-white'
          }`}
        >
          {toast.msg}
        </div>
      ) : null}
    </div>
  );
}
