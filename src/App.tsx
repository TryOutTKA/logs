import { useCallback, useEffect, useState } from 'react';
import { ExternalLink, LogOut, RotateCcw, Settings } from 'lucide-react';
import type { DiaryCategory, DiaryEntry, PublicConfig, UiLang, UserProfile } from './types';
import {
  buildDayShareText,
  buildEntryShareText,
  formatShortDate,
  generateDemoMonthEntries,
  makeDateKey,
  makeMonthKey,
} from './utils/diaryHelpers';
import { CalendarGrid } from './components/CalendarGrid';
import { DayDetailPanel } from './components/DayDetailPanel';
import { GoogleSignInButton } from './components/GoogleSignInButton';
import { PublicProfileView } from './components/PublicProfileView';
import { SettingsModal } from './components/SettingsModal';
import { SetupDeployPage } from './components/SetupDeployPage';
import { ShareModal } from './components/ShareModal';
import { SummaryStrip } from './components/SummaryStrip';

const DEMO_STORAGE_KEY = 'logs_my_id_demo_entries_v1';

type RouteState =
  | { view: 'home' }
  | { view: 'setup' }
  | { view: 'public'; username: string };

function parseRoute(pathname: string): RouteState {
  if (pathname.startsWith('/setup')) return { view: 'setup' };
  const pubMatch = pathname.match(/^\/@([a-z0-9_]{3,28})\/?$/i);
  if (pubMatch) return { view: 'public', username: pubMatch[1].toLowerCase() };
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

export default function App() {
  const now = new Date();
  const [route, setRoute] = useState<RouteState>(() => parseRoute(window.location.pathname));
  const [lang, setLang] = useState<UiLang>(readInitialLang);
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
  const [authLoading, setAuthLoading] = useState(true);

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
  const [formNotice, setFormNotice] = useState('');
  const [formError, setFormError] = useState('');

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [shareModal, setShareModal] = useState<{ open: boolean; title: string; text: string }>({
    open: false,
    title: '',
    text: '',
  });
  const [toast, setToast] = useState<{ msg: string; tone: 'ok' | 'err' } | null>(null);

  const showToast = useCallback((msg: string, tone: 'ok' | 'err' = 'ok') => {
    setToast({ msg, tone });
    setTimeout(() => {
      setToast((curr) => (curr?.msg === msg ? null : curr));
    }, 2800);
  }, []);

  const navigate = useCallback((path: string) => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    setRoute(parseRoute(path));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPop = () => setRoute(parseRoute(window.location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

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
      setAuthLoading(false);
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

  const toggleLang = () => {
    const next: UiLang = lang === 'id' ? 'en' : 'id';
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
      const data = (await res.json()) as { entry?: DiaryEntry; error?: string };
      if (!res.ok || !data.entry) {
        setFormError(data.error || (lang === 'en' ? 'Failed to save entry.' : 'Gagal menyimpan catatan.'));
        return false;
      }
      setEntries((prev) => [...prev, data.entry!]);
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

  const openShareEntry = (entry: DiaryEntry, hideAmount = false) => {
    setShareModal({
      open: true,
      title: lang === 'en' ? `Share Log (${entry.entry_time})` : `Bagikan Catatan (${entry.entry_time})`,
      text: buildEntryShareText(entry, lang, hideAmount),
    });
  };

  const openShareDay = (dk: string, dayEntries: DiaryEntry[], hideAmount = false) => {
    const title =
      lang === 'en'
        ? `Share ${formatShortDate(dk, lang)}`
        : `Bagikan Ringkasan ${formatShortDate(dk, lang)}`;
    const text = dayEntries.length
      ? buildDayShareText(dk, dayEntries, lang, hideAmount)
      : lang === 'en'
        ? `No logs yet on ${formatShortDate(dk, lang)} — tracked with logs.my.id`
        : `Belum ada catatan pada ${formatShortDate(dk, lang)} — dibuat dengan logs.my.id`;
    setShareModal({ open: true, title, text });
  };

  const monthPrefix = `${makeMonthKey(year, monthIdx)}-`;
  const monthEntries = entries.filter((e) => e.entry_date.startsWith(monthPrefix));

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Bar Contract: 3 clean zones separated by gap-8 */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-5 h-[56px] flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => navigate('/')}
            className="text-[17px] font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            logs.my.id
          </button>

          {/* Zone 2: Concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-6 text-[13.5px] font-semibold text-slate-600" aria-label="Navigasi">
            <button
              type="button"
              onClick={() => navigate('/')}
              className={`hover:text-emerald-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                route.view === 'home' ? 'text-emerald-700' : ''
              }`}
            >
              {lang === 'en' ? 'Calendar' : 'Kalender'}
            </button>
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
                  onClick={() => setSettingsOpen(true)}
                  className="hover:text-emerald-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {lang === 'en' ? 'Privacy' : 'Privasi'}
                </button>
              </>
            ) : null}
            <button
              type="button"
              onClick={() => navigate('/setup')}
              className={`hover:text-emerald-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                route.view === 'setup' ? 'text-emerald-700' : ''
              }`}
            >
              {lang === 'en' ? 'Setup' : 'Setup D1'}
            </button>
            <button
              type="button"
              onClick={toggleLang}
              className="hover:text-emerald-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {lang === 'en' ? 'ID' : 'EN'}
            </button>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleLang}
              className="md:hidden px-2.5 py-1.5 text-xs font-bold text-slate-700 border border-slate-200 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              {lang === 'en' ? 'ID' : 'EN'}
            </button>
            {user ? (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                {lang === 'en' ? 'Sign Out' : 'Keluar'}
              </button>
            ) : (
              <GoogleSignInButton
                clientId={config.googleClientId}
                lang={lang}
                onCredential={handleGoogleCredential}
                onMissingConfigClick={() => navigate('/setup')}
              />
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1">
        {route.view === 'setup' ? (
          <SetupDeployPage lang={lang} onBack={() => navigate('/')} />
        ) : route.view === 'public' ? (
          <PublicProfileView
            username={route.username}
            lang={lang}
            onBack={() => navigate('/')}
            onShareEntry={openShareEntry}
            onShareDay={openShareDay}
          />
        ) : (
          <main className="max-w-[1280px] mx-auto px-4 sm:px-5 py-6 pb-16">
            {/* Hero / Intro (tailored for frontpage sign-up vs signed-in personal workspace) */}
            <section className="flex items-end justify-between gap-4 sm:gap-6 flex-wrap mb-5">
              <div className="max-w-[740px]">
                <h1 className="text-[clamp(22px,3vw,32px)] font-extrabold tracking-tight leading-tight text-slate-900">
                  {user
                    ? lang === 'en'
                      ? `Daily Journal of ${user.display_name || user.username}`
                      : `Catatan Harian ${user.display_name || user.username}`
                    : lang === 'en'
                      ? 'Your Daily Logs in a 31-Day Calendar'
                      : 'Catatan Harian Pribadi dalam Kalender 31 Hari'}
                </h1>
                <p className="mt-2 text-sm sm:text-[15.5px] text-slate-600 leading-relaxed">
                  {user
                    ? lang === 'en'
                      ? `Track meals, drinks, spending, income, menstrual cycle, work, and diary entries with exact timestamps. Choose independently whether your calendar and timeline are public or private.`
                      : `Catat makan, minum, belanja, uang masuk, siklus menstrual, pekerjaan, dan diary dengan jam & menit akurat. Atur visibilitas publik atau privat untuk kalender dan timeline Anda.`
                    : lang === 'en'
                      ? `Sign in with your Google account to save personal daily logs across meals, drinks, spending, income, menstrual cycle, work, and reflections. Try the live calendar below before registering.`
                      : `Daftar dan masuk cukup dengan akun Google untuk menyimpan catatan harian makan, minum, belanja, uang masuk, siklus menstrual, pekerjaan, dan diary. Coba langsung kalender di bawah ini.`}
                </p>
                {user ? (
                  <p className="mt-2 text-xs text-slate-500">
                    {lang === 'en' ? 'Calendar: ' : 'Kalender: '}
                    <span className="font-semibold text-slate-700">
                      {user.calendar_public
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
                      {user.timeline_public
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
                      onClick={() => navigate(`/@${user.username}`)}
                      className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline cursor-pointer"
                    >
                      logs.my.id/@{user.username}
                      <ExternalLink className="h-3 w-3" />
                    </button>
                  </p>
                ) : !authLoading && !config.googleClientId ? (
                  <p className="mt-2 text-xs text-slate-500">
                    {lang === 'en'
                      ? 'Interactive preview mode active. Configure GOOGLE_CLIENT_ID in Setup to enable cloud sign-in.'
                      : 'Mode pratinjau interaktif aktif. Tambahkan GOOGLE_CLIENT_ID di halaman Setup untuk mengaktifkan login Google.'}
                  </p>
                ) : null}
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {user ? (
                  <button
                    type="button"
                    onClick={() => setSettingsOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Settings className="h-3.5 w-3.5" />
                    {lang === 'en' ? 'Privacy & Profile' : 'Privasi & Profil'}
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={handleResetDemo}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      {lang === 'en' ? 'Reset Demo Data' : 'Reset Data Demo'}
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('/setup')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {lang === 'en' ? 'Setup D1 & OAuth' : 'Panduan Setup D1'}
                    </button>
                  </>
                )}
              </div>
            </section>

            {/* 4-column Summary Strip */}
            <SummaryStrip
              year={year}
              monthIdx={monthIdx}
              selectedDate={selectedDate}
              lang={lang}
              entries={monthEntries}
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
                sourceNote={
                  user
                    ? lang === 'en'
                      ? 'Synced to your account'
                      : 'Tersimpan di akun Anda'
                    : lang === 'en'
                      ? 'Source: Interactive browser preview'
                      : 'Sumber: Pratinjau interaktif (tersimpan di browser)'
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
              />

              <DayDetailPanel
                selectedDate={selectedDate}
                entries={monthEntries}
                filterCat={filterCat}
                lang={lang}
                turnstileSiteKey={user ? config.turnstileSiteKey : ''}
                submitting={submitting}
                formNotice={formNotice}
                formError={formError}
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

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-5 py-5 flex items-center justify-between gap-3 flex-wrap text-xs text-slate-500">
          <span>
            logs.my.id · {lang === 'en' ? 'Personal Daily Calendar Diary' : 'Catatan Harian & Kalender 31 Hari'}
          </span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="font-semibold text-slate-600 hover:text-emerald-700 cursor-pointer"
            >
              {lang === 'en' ? 'Calendar' : 'Kalender'}
            </button>
            <button
              type="button"
              onClick={() => navigate('/setup')}
              className="font-semibold text-slate-600 hover:text-emerald-700 cursor-pointer"
            >
              {lang === 'en' ? 'Setup D1' : 'Setup D1'}
            </button>
            <button
              type="button"
              onClick={toggleLang}
              className="font-semibold text-slate-600 hover:text-emerald-700 cursor-pointer"
            >
              {lang === 'en' ? 'Bahasa Indonesia' : 'English'}
            </button>
          </div>
        </div>
      </footer>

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
          lang={lang}
          user={user}
          authToken={authToken}
          onClose={() => setSettingsOpen(false)}
          onSave={handleSaveSettings}
          onDeleteAccount={handleDeleteAccount}
          onOpenPublicProfile={(uname) => navigate(`/@${uname}`)}
        />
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
