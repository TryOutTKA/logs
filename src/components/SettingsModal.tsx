import { useEffect, useState } from 'react';
import { Download, ExternalLink, Trash2, X } from 'lucide-react';
import type { UiLang, UserProfile } from '../types';

interface SettingsModalProps {
  open: boolean;
  lang: UiLang;
  user: UserProfile;
  authToken: string;
  isDemoMode?: boolean;
  onClose: () => void;
  onSave: (patch: Partial<UserProfile>) => Promise<{ ok: boolean; error?: string }>;
  onDeleteAccount?: () => Promise<void>;
  onOpenPublicProfile: (username: string) => void;
}

export function SettingsModal({
  open,
  lang,
  user,
  authToken,
  isDemoMode = false,
  onClose,
  onSave,
  onDeleteAccount,
  onOpenPublicProfile,
}: SettingsModalProps) {
  const [username, setUsername] = useState(user.username);
  const [displayName, setDisplayName] = useState(user.display_name);
  const [bio, setBio] = useState(user.bio);
  const [calendarPublic, setCalendarPublic] = useState(user.calendar_public);
  const [timelinePublic, setTimelinePublic] = useState(user.timeline_public);
  const [hideAmounts, setHideAmounts] = useState(user.hide_amounts_public);
  const [hideMenstrual, setHideMenstrual] = useState(user.hide_menstrual_public);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!open) return;
    setUsername(user.username);
    setDisplayName(user.display_name);
    setBio(user.bio);
    setCalendarPublic(user.calendar_public);
    setTimelinePublic(user.timeline_public);
    setHideAmounts(user.hide_amounts_public);
    setHideMenstrual(user.hide_menstrual_public);
    setMsg('');
    setErr('');
    setConfirmDelete(false);
  }, [open, user]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    setErr('');
    const result = await onSave({
      username: username.trim().toLowerCase(),
      display_name: displayName.trim(),
      bio: bio.trim(),
      calendar_public: calendarPublic,
      timeline_public: timelinePublic,
      hide_amounts_public: hideAmounts,
      hide_menstrual_public: hideMenstrual,
    });
    setSaving(false);
    if (result.ok) {
      setMsg(lang === 'en' ? 'Settings saved.' : 'Pengaturan berhasil disimpan.');
    } else {
      setErr(result.error || (lang === 'en' ? 'Failed to save.' : 'Gagal menyimpan pengaturan.'));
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
      ? lang === 'en'
        ? 'Calendar & timeline visible publicly'
        : 'Kalender & timeline dapat dibuka umum'
      : calendarPublic
        ? lang === 'en'
          ? 'Calendar summary public only (notes stay private)'
          : 'Hanya ringkasan kalender yang publik (isi catatan tetap privat)'
        : timelinePublic
          ? lang === 'en'
            ? 'Timeline notes public only (calendar grid hidden)'
            : 'Hanya timeline yang publik (grid kalender disembunyikan)'
          : lang === 'en'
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
      <div className="w-full sm:max-w-[540px] bg-white border border-slate-200 rounded-t-2xl sm:rounded-2xl shadow-2xl p-5 sm:p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h2 id="settings-title" className="text-lg font-bold text-slate-900">
              {lang === 'en' ? 'Profile & Privacy Settings' : 'Profil & Pengaturan Privasi'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {user.email}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={lang === 'en' ? 'Close' : 'Tutup'}
            className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="prof-name" className="block text-xs font-semibold text-slate-700 mb-1">
                {lang === 'en' ? 'Display Name' : 'Nama Tampilan'}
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
                {lang === 'en' ? 'Public Handle' : 'Username Publik'}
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
            <label htmlFor="prof-bio" className="block text-xs font-semibold text-slate-700 mb-1">
              {lang === 'en' ? 'Short Bio (optional)' : 'Bio Singkat (opsional)'}
            </label>
            <input
              id="prof-bio"
              type="text"
              maxLength={180}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder={
                lang === 'en'
                  ? 'Daily notes, meals, work, and small reflections.'
                  : 'Catatan harian makan, kerja, keuangan, dan refleksi singkat.'
              }
              className="w-full h-10 px-3 text-sm rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600/30 focus:border-emerald-600"
            />
          </div>

          {/* Privacy Controls */}
          <div className="pt-3 border-t border-slate-200 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <p className="text-xs font-bold text-slate-900">
                {lang === 'en' ? 'Public Access Controls' : 'Kontrol Akses Publik'}
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenPublicProfile(user.username);
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline cursor-pointer"
              >
                logs.my.id/@{user.username}
                <ExternalLink className="h-3 w-3" />
              </button>
            </div>
            <p className="text-xs text-slate-500">{visibilityLabel}</p>

            <label className="flex items-start justify-between gap-4 py-2 cursor-pointer">
              <div>
                <span className="block text-sm font-semibold text-slate-800">
                  {lang === 'en' ? 'Public Calendar (31-day grid)' : 'Kalender Publik (Grid 31 Hari)'}
                </span>
                <span className="block text-xs text-slate-500">
                  {lang === 'en'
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
                  {lang === 'en' ? 'Public Timeline (HH:mm notes)' : 'Timeline Publik (Catatan Jam:Menit)'}
                </span>
                <span className="block text-xs text-slate-500">
                  {lang === 'en'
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
                  {lang === 'en' ? 'Hide Rupiah amounts on public view' : 'Sembunyikan nominal Rp di halaman publik'}
                </span>
                <span className="block text-xs text-slate-500">
                  {lang === 'en'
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

            <label className="flex items-start justify-between gap-4 py-2 cursor-pointer border-t border-slate-100">
              <div>
                <span className="block text-sm font-semibold text-slate-800">
                  {lang === 'en' ? 'Hide Menstrual logs on public view' : 'Sembunyikan kategori Menstrual di halaman publik'}
                </span>
                <span className="block text-xs text-slate-500">
                  {lang === 'en'
                    ? 'Cycle notes stay visible only inside your signed-in account.'
                    : 'Catatan siklus tetap hanya terlihat di dalam akun Anda.'}
                </span>
              </div>
              <input
                type="checkbox"
                checked={hideMenstrual}
                onChange={(e) => setHideMenstrual(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600 shrink-0"
              />
            </label>
          </div>

          {err ? <p className="text-xs font-medium text-rose-700">{err}</p> : null}
          {msg ? <p className="text-xs font-medium text-emerald-700">{msg}</p> : null}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              {lang === 'en' ? 'Close' : 'Tutup'}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
            >
              {saving
                ? lang === 'en'
                  ? 'Saving...'
                  : 'Menyimpan...'
                : lang === 'en'
                  ? 'Save Settings'
                  : 'Simpan Pengaturan'}
            </button>
          </div>
        </form>

        {/* Export & Delete Account */}
        {!isDemoMode ? (
          <div className="mt-5 pt-4 border-t border-slate-200 flex items-center justify-between gap-3 flex-wrap">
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
                    {lang === 'en' ? 'Confirm Delete' : 'Ya, Hapus Akun'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="px-2 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    {lang === 'en' ? 'Cancel' : 'Batal'}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg text-rose-700 hover:bg-rose-50 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {lang === 'en' ? 'Delete Account' : 'Hapus Akun'}
                </button>
              )
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
