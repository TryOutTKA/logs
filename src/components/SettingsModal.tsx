import { useEffect, useState } from 'react';
import { Check, Copy, Download, ExternalLink, EyeOff, Trash2, X } from 'lucide-react';
import type {
  CustomCategory,
  DefaultCategoryMode,
  DiaryCategory,
  DiaryEntry,
  UiLang,
  UserProfile,
} from '../types';
import {
  CAT_GROUPS,
  CAT_META,
  catLabel,
  CURRENCY_OPTIONS,
  DEFAULT_CURRENCY_CODE,
  DEFAULT_ENABLED_CATEGORIES,
  DEFAULT_PHONE_CC,
  detectPhoneCountryCode,
  emailToAlias,
  getAllOrderedCategories,
  getCategoryMeta,
  normalizePhoneWithCC,
  PHONE_COUNTRY_CODES,
  sanitizeCurrencyCode,
  sanitizeCustomCategories,
  stripPhoneCountryCode,
} from '../utils/diaryHelpers';
import { CategoryPrefsEditor } from './CategoryPrefsEditor';

export type SettingsTab = 'profile' | 'categories' | 'privacy';

interface SettingsModalProps {
  open: boolean;
  initialTab?: SettingsTab;
  lang: UiLang;
  user: UserProfile;
  entries: DiaryEntry[];
  authToken: string;
  isDemoMode?: boolean;
  onClose: () => void;
  onSave: (patch: Partial<UserProfile>) => Promise<{ ok: boolean; error?: string }>;
  onDeleteAccount?: () => Promise<void>;
  onOpenPublicProfile: (identifier: string) => void;
}

export function SettingsModal({
  open,
  initialTab = 'profile',
  lang,
  user,
  entries,
  authToken,
  isDemoMode = false,
  onClose,
  onSave,
  onDeleteAccount,
  onOpenPublicProfile,
}: SettingsModalProps) {
  const isEn = lang === 'en';
  const [tab, setTab] = useState<SettingsTab>(initialTab);
  const [username, setUsername] = useState(user.username);
  const [phoneCc, setPhoneCc] = useState(() =>
    user.phone ? detectPhoneCountryCode(user.phone, DEFAULT_PHONE_CC) : DEFAULT_PHONE_CC,
  );
  const [phone, setPhone] = useState(() => {
    const initialCc = user.phone
      ? detectPhoneCountryCode(user.phone, DEFAULT_PHONE_CC)
      : DEFAULT_PHONE_CC;
    return user.phone ? stripPhoneCountryCode(user.phone, initialCc) : '';
  });
  const [aliasEmailPublic, setAliasEmailPublic] = useState(Boolean(user.alias_email_public));
  const [aliasPhonePublic, setAliasPhonePublic] = useState(Boolean(user.alias_phone_public));
  const [displayName, setDisplayName] = useState(user.display_name);
  const [bio, setBio] = useState(user.bio);
  const [calendarPublic, setCalendarPublic] = useState(user.calendar_public);
  const [timelinePublic, setTimelinePublic] = useState(user.timeline_public);
  const [hideAmounts, setHideAmounts] = useState(user.hide_amounts_public);
  const [hiddenCats, setHiddenCats] = useState<DiaryCategory[]>(
    Array.isArray(user.hidden_categories_public)
      ? user.hidden_categories_public
      : user.hide_menstrual_public
        ? ['menstrual']
        : [],
  );
  const [currencyCode, setCurrencyCode] = useState(
    sanitizeCurrencyCode(user.currency_code || DEFAULT_CURRENCY_CODE),
  );
  const [customCats, setCustomCats] = useState<CustomCategory[]>(
    sanitizeCustomCategories(user.custom_categories),
  );
  const [enabledCats, setEnabledCats] = useState<DiaryCategory[]>(
    user.enabled_categories?.length ? user.enabled_categories : [...DEFAULT_ENABLED_CATEGORIES],
  );
  const [defaultMode, setDefaultMode] = useState<DefaultCategoryMode>(
    user.default_category_mode || 'last_used',
  );
  const [defaultCat, setDefaultCat] = useState<DiaryCategory>(user.default_category || 'diary');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [copiedAlias, setCopiedAlias] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTab(initialTab);
    setUsername(user.username);
    const nextCc = user.phone
      ? detectPhoneCountryCode(user.phone, DEFAULT_PHONE_CC)
      : DEFAULT_PHONE_CC;
    setPhoneCc(nextCc);
    setPhone(user.phone ? stripPhoneCountryCode(user.phone, nextCc) : '');
    setAliasEmailPublic(Boolean(user.alias_email_public));
    setAliasPhonePublic(Boolean(user.alias_phone_public));
    setDisplayName(user.display_name);
    setBio(user.bio);
    setCurrencyCode(sanitizeCurrencyCode(user.currency_code || DEFAULT_CURRENCY_CODE));
    setCustomCats(sanitizeCustomCategories(user.custom_categories));
    setCalendarPublic(user.calendar_public);
    setTimelinePublic(user.timeline_public);
    setHideAmounts(user.hide_amounts_public);
    setHiddenCats(
      Array.isArray(user.hidden_categories_public)
        ? user.hidden_categories_public
        : user.hide_menstrual_public
          ? ['menstrual']
          : [],
    );
    setEnabledCats(
      user.enabled_categories?.length ? user.enabled_categories : [...DEFAULT_ENABLED_CATEGORIES],
    );
    setDefaultMode(user.default_category_mode || 'last_used');
    setDefaultCat(user.default_category || 'diary');
    setMsg('');
    setErr('');
    setCopiedAlias('');
    setConfirmDelete(false);
  }, [open, initialTab, user]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const emailAlias = emailToAlias(user.email);
  const normalizedPhone = normalizePhoneWithCC(phoneCc, phone);
  const canEnablePhoneAlias = normalizedPhone.length >= 8 && normalizedPhone.length <= 16;

  const handlePhoneInputChange = (rawValue: string) => {
    const filtered = rawValue.replace(/[^0-9+\-\s]/g, '');
    const trimmed = filtered.trim();
    if (trimmed.startsWith('+') || trimmed.startsWith('00')) {
      const detected = detectPhoneCountryCode(trimmed, '');
      if (detected) {
        setPhoneCc(detected);
        setPhone(stripPhoneCountryCode(trimmed, detected));
        return;
      }
    }
    setPhone(filtered);
  };

  const copyAliasUrl = async (alias: string) => {
    const fullUrl = `https://logs.my.id/@${alias}`;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopiedAlias(alias);
      setTimeout(() => setCopiedAlias((c) => (c === alias ? '' : c)), 1800);
    } catch {
      // ignore
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    setErr('');
    const result = await onSave({
      username: username.trim().toLowerCase(),
      phone: normalizedPhone,
      alias_email_public: aliasEmailPublic,
      alias_phone_public: canEnablePhoneAlias ? aliasPhonePublic : false,
      display_name: displayName.trim(),
      bio: bio.trim(),
      currency_code: sanitizeCurrencyCode(currencyCode),
      calendar_public: calendarPublic,
      timeline_public: timelinePublic,
      hide_amounts_public: hideAmounts,
      hide_menstrual_public: hiddenCats.includes('menstrual'),
      hidden_categories_public: hiddenCats,
      custom_categories: customCats,
      enabled_categories: enabledCats,
      default_category_mode: defaultMode,
      default_category: defaultCat,
    });
    setSaving(false);
    if (result.ok) {
      setMsg(isEn ? 'Settings saved.' : 'Pengaturan berhasil disimpan.');
    } else {
      setErr(result.error || (isEn ? 'Failed to save.' : 'Gagal menyimpan pengaturan.'));
    }
  };

  const handleExport = async (format: 'json' | 'csv') => {
    if (isDemoMode) return;
    const headers: Record<string, string> = {};
    if (authToken) headers.Authorization = `Bearer ${authToken}`;
    const res = await fetch(`/api/entries/export?format=${format}`, { headers });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `logs-my-id-backup.${format}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const visibilityLabel =
    calendarPublic && timelinePublic
      ? isEn
        ? 'Calendar & timeline visible publicly'
        : 'Kalender & timeline dapat dibuka umum'
      : calendarPublic
        ? isEn
          ? 'Calendar summary public only (notes stay private)'
          : 'Hanya ringkasan kalender yang publik (isi catatan tetap privat)'
        : timelinePublic
          ? isEn
            ? 'Timeline notes public only (calendar grid hidden)'
            : 'Hanya timeline yang publik (grid kalender disembunyikan)'
          : isEn
            ? 'Fully private (only you can read)'
            : 'Sepenuhnya privat (hanya Anda yang bisa membuka)';

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-[600px] bg-white border border-slate-200 rounded-t-2xl sm:rounded-2xl shadow-2xl p-5 sm:p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="min-w-0">
            <h2 id="settings-title" className="text-lg font-bold text-slate-900">
              {isEn ? 'Settings & Preferences' : 'Pengaturan Akun & Kategori'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 truncate">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close' : 'Tutup'}
            className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Modal Tabs */}
        <div
          className="flex items-center gap-1 border-b border-slate-200 mb-4 overflow-x-auto no-scrollbar"
          role="tablist"
        >
          {(
            [
              { id: 'profile', label: isEn ? 'Profile & Aliases' : 'Profil & Alias' },
              { id: 'categories', label: isEn ? 'Categories & Default' : 'Kategori & Default' },
              { id: 'privacy', label: isEn ? 'Public Privacy' : 'Privasi Publik' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`px-3 py-2 text-xs font-bold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === t.id
                  ? 'border-emerald-600 text-emerald-700'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {tab === 'profile' ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="prof-name" className="block text-xs font-semibold text-slate-700 mb-1">
                    {isEn ? 'Display Name' : 'Nama Tampilan'}
                  </label>
                  <input
                    id="prof-name"
                    type="text"
                    maxLength={60}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full h-10 px-3 text-sm rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600/30 focus:border-emerald-600"
                  />
                </div>

                <div>
                  <label htmlFor="prof-username" className="block text-xs font-semibold text-slate-700 mb-1">
                    {isEn ? 'Primary Handle' : 'Username Utama'}
                  </label>
                  <div className="flex items-center h-10 rounded-lg border border-slate-300 bg-white focus-within:ring-2 focus-within:ring-emerald-600/30 focus-within:border-emerald-600 overflow-hidden">
                    <span className="pl-3 pr-1 text-xs font-mono text-slate-500 shrink-0">@</span>
                    <input
                      id="prof-username"
                      type="text"
                      maxLength={28}
                      value={username}
                      onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                      className="w-full h-full pr-3 text-sm font-mono text-slate-900 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label htmlFor="prof-phone" className="block text-xs font-semibold text-slate-700 mb-1">
                  {isEn ? 'Phone Number for Alias (optional)' : 'Nomor HP untuk Alias (opsional)'}
                </label>
                <div className="flex items-center h-10 rounded-lg border border-slate-300 bg-white focus-within:ring-2 focus-within:ring-emerald-600/30 focus-within:border-emerald-600 overflow-hidden">
                  <select
                    aria-label={isEn ? 'Country code without plus' : 'Kode negara tanpa tanda plus'}
                    value={phoneCc}
                    onChange={(e) => setPhoneCc(e.target.value)}
                    className="h-full pl-2.5 pr-1.5 text-xs font-mono font-bold text-slate-800 bg-slate-50 border-r border-slate-200 focus:outline-none cursor-pointer shrink-0"
                  >
                    {PHONE_COUNTRY_CODES.map((opt) => (
                      <option key={opt.cc} value={opt.cc}>
                        {opt.cc} · {opt.iso}
                      </option>
                    ))}
                  </select>
                  <input
                    id="prof-phone"
                    type="tel"
                    maxLength={20}
                    value={phone}
                    onChange={(e) => handlePhoneInputChange(e.target.value)}
                    placeholder={phoneCc === '62' ? '8156677668' : '91234567'}
                    className="w-full h-full px-3 text-sm font-mono text-slate-900 focus:outline-none"
                  />
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  {isEn
                    ? 'Stored with country code (no +) so URLs stay clean & unique globally. Pasting 08... or +62... auto-converts.'
                    : 'Disimpan dengan kode negara tanpa + agar tautan rapi & unik global (mis. 628156677668). Tempel 08... atau +62... akan dikonversi otomatis.'}
                </p>
              </div>

              <div>
                <label htmlFor="prof-bio" className="block text-xs font-semibold text-slate-700 mb-1">
                  {isEn ? 'Short Bio (optional)' : 'Bio Singkat (opsional)'}
                </label>
                <input
                  id="prof-bio"
                  type="text"
                  maxLength={180}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder={
                    isEn
                      ? 'Daily notes, meals, work, and small reflections.'
                      : 'Catatan harian makan, kerja, keuangan, dan refleksi singkat.'
                  }
                  className="w-full h-10 px-3 text-sm rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600/30 focus:border-emerald-600"
                />
              </div>

              <div>
                <label htmlFor="prof-currency" className="block text-xs font-semibold text-slate-700 mb-1">
                  {isEn ? 'Currency Code' : 'Kode Mata Uang'}
                </label>
                <div className="flex items-center gap-2">
                  <select
                    id="prof-currency"
                    value={
                      CURRENCY_OPTIONS.some((c) => c.code === currencyCode)
                        ? currencyCode
                        : '__CUSTOM__'
                    }
                    onChange={(e) => {
                      if (e.target.value !== '__CUSTOM__') setCurrencyCode(e.target.value);
                    }}
                    className="flex-1 h-10 px-3 text-sm rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600/30 focus:border-emerald-600"
                  >
                    {CURRENCY_OPTIONS.map((opt) => (
                      <option key={opt.code} value={opt.code}>
                        {isEn ? opt.enLabel : opt.idLabel}
                      </option>
                    ))}
                    {!CURRENCY_OPTIONS.some((c) => c.code === currencyCode) ? (
                      <option value="__CUSTOM__">{currencyCode}</option>
                    ) : null}
                  </select>
                  <input
                    type="text"
                    maxLength={3}
                    value={currencyCode}
                    onChange={(e) => {
                      const next = e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3);
                      if (next.length <= 3) setCurrencyCode(next || 'IDR');
                    }}
                    aria-label={isEn ? 'Custom ISO currency code' : 'Kode ISO mata uang'}
                    className="w-20 h-10 px-2.5 text-sm font-mono font-bold uppercase text-center rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600/30 focus:border-emerald-600"
                  />
                </div>
              </div>

              {/* Public URL Aliases */}
              <div className="pt-3 border-t border-slate-200 space-y-2.5">
                <p className="text-xs font-bold text-slate-900">
                  {isEn ? 'Public Log URLs & Aliases' : 'Tautan Public Logs & Alias'}
                </p>

                {/* Primary username URL */}
                <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-slate-200 bg-slate-50">
                  <div className="min-w-0">
                    <span className="block text-[11px] font-semibold text-slate-500">
                      {isEn ? 'Primary URL' : 'URL Utama'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenPublicProfile(user.username);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-mono font-semibold text-emerald-700 hover:underline truncate cursor-pointer"
                    >
                      logs.my.id/@{username || user.username}
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyAliasUrl(username || user.username)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
                  >
                    {copiedAlias === (username || user.username) ? (
                      <Check className="h-3 w-3 text-emerald-600" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    {copiedAlias === (username || user.username)
                      ? isEn
                        ? 'Copied'
                        : 'Disalin'
                      : isEn
                        ? 'Copy'
                        : 'Salin'}
                  </button>
                </div>

                {/* Email alias URL */}
                <div className="p-2.5 rounded-lg border border-slate-200 bg-white space-y-2">
                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={aliasEmailPublic}
                      onChange={(e) => setAliasEmailPublic(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <span className="block text-xs font-semibold text-slate-800">
                        {isEn ? 'Enable email alias' : 'Aktifkan alias email'}
                      </span>
                      <span className="block text-xs font-mono text-slate-600 truncate">
                        logs.my.id/@{emailAlias}
                      </span>
                    </div>
                  </label>
                  {aliasEmailPublic ? (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => copyAliasUrl(emailAlias)}
                        className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded-md border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        {copiedAlias === emailAlias ? (
                          <Check className="h-3 w-3 text-emerald-600" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                        {copiedAlias === emailAlias
                          ? isEn
                            ? 'Copied'
                            : 'Disalin'
                          : isEn
                            ? 'Copy URL'
                            : 'Salin URL'}
                      </button>
                    </div>
                  ) : null}
                </div>

                {/* Phone alias URL */}
                <div className="p-2.5 rounded-lg border border-slate-200 bg-white space-y-2">
                  <label
                    className={`flex items-start gap-2.5 ${
                      canEnablePhoneAlias ? 'cursor-pointer' : 'opacity-60 cursor-not-allowed'
                    }`}
                  >
                    <input
                      type="checkbox"
                      disabled={!canEnablePhoneAlias}
                      checked={canEnablePhoneAlias && aliasPhonePublic}
                      onChange={(e) => setAliasPhonePublic(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <span className="block text-xs font-semibold text-slate-800">
                        {isEn ? 'Enable phone number alias' : 'Aktifkan alias nomor HP'}
                      </span>
                      <span className="block text-xs font-mono text-slate-600 truncate">
                        {canEnablePhoneAlias
                          ? `logs.my.id/@${normalizedPhone}`
                          : isEn
                            ? 'Enter a valid phone number above first (e.g. 628156677668)'
                            : 'Isi nomor HP valid di atas terlebih dulu (contoh: 628156677668)'}
                      </span>
                    </div>
                  </label>
                  {canEnablePhoneAlias && aliasPhonePublic ? (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => copyAliasUrl(normalizedPhone)}
                        className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded-md border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        {copiedAlias === normalizedPhone ? (
                          <Check className="h-3 w-3 text-emerald-600" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                        {copiedAlias === normalizedPhone
                          ? isEn
                            ? 'Copied'
                            : 'Disalin'
                          : isEn
                            ? 'Copy URL'
                            : 'Salin URL'}
                      </button>
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          ) : tab === 'categories' ? (
            <CategoryPrefsEditor
              lang={lang}
              enabledCategories={enabledCats}
              customCategories={customCats}
              currencyCode={currencyCode}
              defaultMode={defaultMode}
              fixedCategory={defaultCat}
              lastUsedCategory={user.last_used_category}
              entries={entries}
              onChangeEnabled={setEnabledCats}
              onChangeCustomCategories={(nextCustom, nextEnabled) => {
                setCustomCats(nextCustom);
                if (nextEnabled) setEnabledCats(nextEnabled);
                const validIds = new Set(getAllOrderedCategories(nextCustom));
                setHiddenCats((prev) => prev.filter((id) => validIds.has(id)));
              }}
              onChangeCurrencyCode={setCurrencyCode}
              onChangeMode={setDefaultMode}
              onChangeFixed={setDefaultCat}
            />
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-slate-500">{visibilityLabel}</p>

              <label className="flex items-start justify-between gap-4 py-2 cursor-pointer">
                <div>
                  <span className="block text-sm font-semibold text-slate-800">
                    {isEn ? 'Public Calendar (31-day grid)' : 'Kalender Publik (Grid 31 Hari)'}
                  </span>
                  <span className="block text-xs text-slate-500">
                    {isEn
                      ? 'Allow visitors to view your monthly calendar dots and daily log count.'
                      : 'Izinkan pengunjung melihat titik kategori dan jumlah catatan per tanggal.'}
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={calendarPublic}
                  onChange={(e) => setCalendarPublic(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600 shrink-0"
                />
              </label>

              <label className="flex items-start justify-between gap-4 py-2 cursor-pointer border-t border-slate-100">
                <div>
                  <span className="block text-sm font-semibold text-slate-800">
                    {isEn ? 'Public Timeline (HH:mm notes)' : 'Timeline Publik (Catatan Jam:Menit)'}
                  </span>
                  <span className="block text-xs text-slate-500">
                    {isEn
                      ? 'Allow visitors to read entries not marked as private.'
                      : 'Izinkan pengunjung membaca catatan yang tidak ditandai privat.'}
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={timelinePublic}
                  onChange={(e) => setTimelinePublic(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600 shrink-0"
                />
              </label>

              <label className="flex items-start justify-between gap-4 py-2 cursor-pointer border-t border-slate-100">
                <div>
                  <span className="block text-sm font-semibold text-slate-800">
                    {isEn
                      ? `Hide amounts (${sanitizeCurrencyCode(currencyCode)}) on public view`
                      : `Sembunyikan nominal (${sanitizeCurrencyCode(currencyCode)}) di halaman publik`}
                  </span>
                  <span className="block text-xs text-slate-500">
                    {isEn
                      ? 'Server strips all financial numbers before sending data to visitors.'
                      : 'Server menghapus angka nominal sebelum dikirim ke pengunjung.'}
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={hideAmounts}
                  onChange={(e) => setHideAmounts(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600 shrink-0"
                />
              </label>

              <div className="pt-3 border-t border-slate-100 space-y-3">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div>
                    <span className="block text-sm font-semibold text-slate-800">
                      {isEn
                        ? 'Hide specific categories on public view'
                        : 'Sembunyikan kategori tertentu di halaman publik'}
                    </span>
                    <span className="block text-xs text-slate-500 mt-0.5">
                      {isEn
                        ? 'Checked categories (e.g. Menstrual or Bills) stay visible only inside your signed-in account.'
                        : 'Kategori yang dicentang (mis. Menstrual atau Tagihan) tetap hanya terlihat di dalam akun Anda.'}
                    </span>
                  </div>
                  <div className="inline-flex items-center gap-2 text-xs shrink-0">
                    <button
                      type="button"
                      onClick={() => setHiddenCats(['menstrual'])}
                      className="font-semibold text-slate-600 hover:text-emerald-700 hover:underline cursor-pointer"
                    >
                      {isEn ? 'Menstrual only' : 'Hanya Menstrual'}
                    </button>
                    <span className="text-slate-300" aria-hidden="true">
                      |
                    </span>
                    <button
                      type="button"
                      onClick={() => setHiddenCats([])}
                      className="font-semibold text-slate-600 hover:text-emerald-700 hover:underline cursor-pointer"
                    >
                      {isEn ? 'Show all' : 'Tampilkan semua'}
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  {CAT_GROUPS.map((group) => (
                    <div key={group.id}>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                        {isEn ? group.enLabel : group.idLabel}
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                        {group.categories.map((cat) => {
                          const isHidden = hiddenCats.includes(cat);
                          const meta = CAT_META[cat];
                          return (
                            <label
                              key={cat}
                              className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer select-none ${
                                isHidden
                                  ? 'bg-rose-50/70 border-rose-300 text-rose-900'
                                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={isHidden}
                                onChange={() => {
                                  const orderedAll = getAllOrderedCategories(customCats);
                                  setHiddenCats((prev) =>
                                    prev.includes(cat)
                                      ? prev.filter((c) => c !== cat)
                                      : orderedAll.filter((c) => prev.includes(c) || c === cat),
                                  );
                                }}
                                className="sr-only"
                              />
                              <span
                                aria-hidden="true"
                                className={`h-4 w-4 rounded border inline-flex items-center justify-center shrink-0 transition-colors ${
                                  isHidden
                                    ? 'bg-rose-600 border-rose-600 text-white'
                                    : 'bg-white border-slate-300'
                                }`}
                              >
                                {isHidden ? <EyeOff className="h-2.5 w-2.5 stroke-[2.6]" /> : null}
                              </span>
                              <span aria-hidden="true" className={`h-2 w-2 rounded-full shrink-0 ${meta.dot}`} />
                              <span className="truncate">{catLabel(cat, lang, customCats)}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  ))}

                  {customCats.length > 0 ? (
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                        {isEn ? 'Custom Categories' : 'Kategori Kustom'}
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                        {customCats.map((cc) => {
                          const isHidden = hiddenCats.includes(cc.id);
                          const meta = getCategoryMeta(cc.id, customCats);
                          return (
                            <label
                              key={cc.id}
                              className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer select-none ${
                                isHidden
                                  ? 'bg-rose-50/70 border-rose-300 text-rose-900'
                                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={isHidden}
                                onChange={() => {
                                  const orderedAll = getAllOrderedCategories(customCats);
                                  setHiddenCats((prev) =>
                                    prev.includes(cc.id)
                                      ? prev.filter((c) => c !== cc.id)
                                      : orderedAll.filter((c) => prev.includes(c) || c === cc.id),
                                  );
                                }}
                                className="sr-only"
                              />
                              <span
                                aria-hidden="true"
                                className={`h-4 w-4 rounded border inline-flex items-center justify-center shrink-0 transition-colors ${
                                  isHidden
                                    ? 'bg-rose-600 border-rose-600 text-white'
                                    : 'bg-white border-slate-300'
                                }`}
                              >
                                {isHidden ? <EyeOff className="h-2.5 w-2.5 stroke-[2.6]" /> : null}
                              </span>
                              <span aria-hidden="true" className={`h-2 w-2 rounded-full shrink-0 ${meta.dot}`} />
                              <span className="truncate">{cc.label}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  ) : null}
                </div>

                <p className="text-[11.5px] text-slate-500">
                  {hiddenCats.length > 0 ? (
                    <>
                      {isEn
                        ? `Hidden from public (${hiddenCats.length}): `
                        : `Disembunyikan dari publik (${hiddenCats.length}): `}
                      <strong className="font-semibold text-slate-700">
                        {hiddenCats.map((c) => catLabel(c, lang, customCats)).join(', ')}
                      </strong>
                    </>
                  ) : isEn ? (
                    'All categories can appear on your public page (unless marked private per entry).'
                  ) : (
                    'Semua kategori dapat tampil di halaman publik (kecuali catatan yang ditandai privat satu per satu).'
                  )}
                </p>
              </div>

              {!isDemoMode ? (
                <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleExport('json')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" />
                      JSON
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExport('csv')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" />
                      CSV
                    </button>
                  </div>

                  {onDeleteAccount ? (
                    confirmDelete ? (
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={onDeleteAccount}
                          className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-rose-600 text-white hover:bg-rose-700 cursor-pointer"
                        >
                          {isEn ? 'Confirm Delete' : 'Ya, Hapus Akun'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(false)}
                          className="px-2 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                        >
                          {isEn ? 'Cancel' : 'Batal'}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(true)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg text-rose-700 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        {isEn ? 'Delete Account' : 'Hapus Akun'}
                      </button>
                    )
                  ) : null}
                </div>
              ) : null}
            </div>
          )}

          {err ? <p className="text-xs font-medium text-rose-700">{err}</p> : null}
          {msg ? <p className="text-xs font-medium text-emerald-700">{msg}</p> : null}

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              {isEn ? 'Close' : 'Tutup'}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
            >
              {saving
                ? isEn
                  ? 'Saving...'
                  : 'Menyimpan...'
                : isEn
                  ? 'Save Settings'
                  : 'Simpan Pengaturan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
