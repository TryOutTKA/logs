import { useCallback, useEffect, useState } from 'react';
import { Loader2, ShieldCheck, X } from 'lucide-react';
import type { BuiltInCategory, UiLang } from '../types';
import { CAT_META } from '../utils/diaryHelpers';
import {
  localizeCoarseDateLabel,
  type GarisWaktuPreviewResponse,
  type TenantSummary,
  type TimelineScope,
} from '../utils/gariswaktu';
import { localizeServerMessage } from '../utils/localizeServerMessage';

interface GarisWaktuShareModalProps {
  open: boolean;
  entryDate: string;
  authToken: string;
  tenants: TenantSummary[];
  lang?: UiLang;
  onClose: () => void;
  onShared: (scope: TimelineScope, tenantSlug: string | null) => void;
}

export function GarisWaktuShareModal({
  open,
  entryDate,
  authToken,
  tenants,
  lang = 'id',
  onClose,
  onShared,
}: GarisWaktuShareModalProps) {
  const isEn = lang === 'en';
  const [scope, setScope] = useState<TimelineScope>('public');
  const [tenantSlug, setTenantSlug] = useState('');
  const [selectedIndices, setSelectedIndices] = useState<number[]>([]);
  const [consent, setConsent] = useState(false);
  const [preview, setPreview] = useState<GarisWaktuPreviewResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!tenantSlug && tenants.length > 0) setTenantSlug(tenants[0].slug);
  }, [tenants, tenantSlug]);

  const fetchPreview = useCallback(async () => {
    if (!open || !entryDate) return;
    setLoading(true);
    setError('');
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      };
      const res = await fetch('/api/gariswaktu/preview', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          entry_date: entryDate,
          visibility_scope: scope,
          tenant_slug: scope === 'tenant' ? tenantSlug : null,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as GarisWaktuPreviewResponse & {
        error?: string;
      };
      if (!res.ok) {
        setPreview(null);
        setSelectedIndices([]);
        setError(
          localizeServerMessage(data.error, lang) ||
            (isEn ? 'Failed to load preview.' : 'Gagal memuat pratinjau.'),
        );
        return;
      }
      setPreview(data);
      setSelectedIndices((data.passed_entries || []).map((_, idx) => idx));
    } catch {
      setError(isEn ? 'Unable to reach server.' : 'Gagal menghubungi server.');
    } finally {
      setLoading(false);
    }
  }, [open, entryDate, scope, tenantSlug, authToken, isEn]);

  useEffect(() => {
    if (open) {
      setConsent(false);
      void fetchPreview();
    }
  }, [open, fetchPreview]);

  if (!open) return null;

  const toggleIndex = (idx: number) => {
    setSelectedIndices((prev) =>
      prev.includes(idx) ? prev.filter((item) => item !== idx) : [...prev, idx].sort((a, b) => a - b),
    );
  };

  const handleSubmit = async () => {
    if (!consent || selectedIndices.length === 0) return;
    setSubmitting(true);
    setError('');
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      };
      const res = await fetch('/api/gariswaktu', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          entry_date: entryDate,
          visibility_scope: scope,
          tenant_slug: scope === 'tenant' ? tenantSlug : null,
          entry_indices: selectedIndices,
          consent: true,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(
          localizeServerMessage(data.error, lang) ||
            (isEn
              ? 'Failed to share entries to Timeline.'
              : 'Gagal membagikan entri ke Garis Waktu.'),
        );
        return;
      }
      onShared(scope, scope === 'tenant' ? tenantSlug : null);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-[540px] max-h-[90vh] overflow-y-auto rounded-2xl bg-white border border-slate-200 shadow-xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <h2 className="text-base font-bold text-slate-900">
            {isEn
              ? `Share to /gariswaktu (${entryDate})`
              : `Bagikan ke /gariswaktu (${entryDate})`}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close' : 'Tutup'}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {isEn ? 'Scope' : 'Cakupan'}
              </label>
              <select
                value={scope}
                onChange={(e) => setScope(e.target.value as TimelineScope)}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs bg-white"
              >
                <option value="public">{isEn ? 'Public' : 'Publik'}</option>
                <option value="friends">{isEn ? 'Friends' : 'Teman'}</option>
                {tenants.length > 0 ? (
                  <option value="tenant">{isEn ? 'Active Group' : 'Grup Aktif'}</option>
                ) : null}
              </select>
            </div>
            {scope === 'tenant' && tenants.length > 0 ? (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isEn ? 'Select Group' : 'Pilih Grup'}
                </label>
                <select
                  value={tenantSlug}
                  onChange={(e) => setTenantSlug(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs bg-white"
                >
                  {tenants.map((t) => (
                    <option key={t.id} value={t.slug}>
                      {t.name} (/grup/{t.slug})
                    </option>
                  ))}
                </select>
              </div>
            ) : null}
          </div>

          <p className="inline-flex items-start gap-1.5 text-[11.5px] text-slate-600">
            <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>
              {isEn
                ? 'Each entry is posted as an individual card (1 entry = 1 comment thread). Author identity, monetary amounts, menstrual, health, family, and custom categories are always hidden.'
                : 'Setiap entri dikirim sebagai 1 kartu tersendiri (1 entri = 1 target komentar). Identitas penulis, nominal, menstrual, kesehatan, keluarga, dan kategori custom selalu disembunyikan.'}
            </span>
          </p>

          {loading ? (
            <div className="py-6 flex items-center justify-center gap-2 text-xs text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
              {isEn ? 'Running safety filters…' : 'Memeriksa filter otomatis…'}
            </div>
          ) : preview ? (
            <div className="space-y-3">
              {preview.passed_entries.length === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-500">
                  {isEn
                    ? 'No entries passed category and text safety filters.'
                    : 'Tidak ada entri yang lolos filter kategori & keamanan teks.'}
                </div>
              ) : (
                <ul className="space-y-2">
                  {preview.passed_entries.map((item, idx) => {
                    const checked = selectedIndices.includes(idx);
                    const catDisplay = isEn
                      ? CAT_META[item.category as BuiltInCategory]?.enLabel || item.category_label
                      : item.category_label;
                    return (
                      <li key={idx}>
                        <label
                          className={`flex items-start gap-2.5 rounded-xl border p-3 cursor-pointer transition-colors ${
                            checked
                              ? 'border-emerald-300 bg-emerald-50/40'
                              : 'border-slate-200 bg-white'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleIndex(idx)}
                            className="mt-1 accent-emerald-600 shrink-0"
                          />
                          <div className="min-w-0 text-xs space-y-1">
                            <div className="flex items-center gap-1.5 flex-wrap text-[11px]">
                              <span className="font-bold text-emerald-800">{catDisplay}</span>
                              <span className="text-slate-300">·</span>
                              <span className="font-mono text-slate-600">{item.time}</span>
                              <span className="text-slate-300">·</span>
                              <span className="text-slate-500">
                                {localizeCoarseDateLabel(preview.date_label, lang)}
                              </span>
                            </div>
                            <p className="text-slate-800 leading-snug break-words">{item.text}</p>
                          </div>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              )}

              {preview.skipped_entries.length > 0 ? (
                <div className="text-[11px] text-slate-500">
                  <span className="font-semibold">
                    {isEn
                      ? `${preview.skipped_entries.length} entries auto-skipped:`
                      : `${preview.skipped_entries.length} entri dilewati otomatis:`}
                  </span>{' '}
                  {preview.skipped_entries
                    .map((s) => `${s.time} (${localizeServerMessage(s.reason, lang)})`)
                    .join('; ')}
                </div>
              ) : null}

              {!preview.can_submit && preview.reason ? (
                <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                  {localizeServerMessage(preview.reason, lang)}
                </p>
              ) : null}
            </div>
          ) : null}

          {error ? (
            <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
              {error}
            </p>
          ) : null}

          <label className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5 accent-emerald-600"
            />
            <span>
              {isEn
                ? `I agree to publish ${selectedIndices.length} selected ${selectedIndices.length === 1 ? 'entry' : 'entries'} anonymously without author identity.`
                : `Saya setuju menampilkan ${selectedIndices.length} entri terpilih sebagai kartu anonim tanpa identitas penulis.`}
            </span>
          </label>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-3.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              {isEn ? 'Cancel' : 'Batal'}
            </button>
            <button
              type="button"
              disabled={!consent || selectedIndices.length === 0 || submitting}
              onClick={() => void handleSubmit()}
              className="h-9 px-4 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 cursor-pointer disabled:opacity-50"
            >
              {submitting
                ? isEn
                  ? 'Sending…'
                  : 'Mengirim…'
                : isEn
                  ? `Share ${selectedIndices.length} ${selectedIndices.length === 1 ? 'Entry' : 'Entries'}`
                  : `Bagikan ${selectedIndices.length} Entri`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
