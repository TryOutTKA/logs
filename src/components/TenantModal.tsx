import { useState } from 'react';
import { Loader2, X } from 'lucide-react';
import type { UiLang } from '../types';
import {
  GROUP_TYPES,
  TENANT_VISIBILITIES,
  getGroupTypeLabel,
  getTenantVisibilityLabel,
  type GroupType,
  type TenantSummary,
  type TenantVisibility,
} from '../utils/gariswaktu';
import { localizeServerMessage } from '../utils/localizeServerMessage';

interface TenantModalProps {
  open: boolean;
  authToken: string;
  lang?: UiLang;
  onClose: () => void;
  onCreated: (tenant: TenantSummary) => void;
}

function suggestSlug(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
}

export function TenantModal({ open, authToken, lang = 'id', onClose, onCreated }: TenantModalProps) {
  const isEn = lang === 'en';
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [groupType, setGroupType] = useState<GroupType>('tim');
  const [visibilityDefault, setVisibilityDefault] = useState<TenantVisibility>('tenant');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const handleNameChange = (value: string) => {
    setName(value);
    if (!slugTouched) setSlug(suggestSlug(value));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      };
      const res = await fetch('/api/tenants', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          name: name.trim(),
          slug: slug.trim(),
          group_type: groupType,
          visibility_default: visibilityDefault,
          description: description.trim(),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        tenant?: TenantSummary;
        error?: string;
      };
      if (!res.ok || !data.tenant) {
        setError(
          localizeServerMessage(data.error, lang) ||
            (isEn ? 'Failed to create group.' : 'Gagal membuat grup.'),
        );
        return;
      }
      setName('');
      setSlug('');
      setSlugTouched(false);
      setGroupType('tim');
      setVisibilityDefault('tenant');
      setDescription('');
      onCreated(data.tenant);
      onClose();
    } catch {
      setError(isEn ? 'Unable to reach server.' : 'Gagal menghubungi server.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-grup-title"
    >
      <div className="w-full max-w-[480px] rounded-2xl bg-white border border-slate-200 shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <h2 id="create-grup-title" className="text-base font-bold text-slate-900">
            {isEn ? 'Create New Group' : 'Buat Grup Baru'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close' : 'Tutup'}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-5 space-y-4">
          <div>
            <label htmlFor="grup-name" className="block text-xs font-semibold text-slate-700 mb-1">
              {isEn ? 'Group Name' : 'Nama Grup'}
            </label>
            <input
              id="grup-name"
              type="text"
              required
              maxLength={80}
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder={isEn ? 'Example: Bandung Product Team' : 'Contoh: Tim Produk Bandung'}
              className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-emerald-600"
            />
          </div>

          <div>
            <label htmlFor="grup-slug" className="block text-xs font-semibold text-slate-700 mb-1">
              {isEn ? 'Unique Link' : 'Tautan Unik'}
            </label>
            <div className="flex items-center rounded-lg border border-slate-300 overflow-hidden focus-within:border-emerald-600">
              <span className="px-2.5 py-2 bg-slate-50 text-xs text-slate-500 border-r border-slate-200">
                /grup/
              </span>
              <input
                id="grup-slug"
                type="text"
                required
                maxLength={48}
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'));
                }}
                placeholder={isEn ? 'product-team-bandung' : 'tim-produk-bandung'}
                className="flex-1 min-w-0 h-9 px-2.5 text-sm font-mono focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="grup-type" className="block text-xs font-semibold text-slate-700 mb-1">
                {isEn ? 'Group Type' : 'Tipe Grup'}
              </label>
              <select
                id="grup-type"
                value={groupType}
                onChange={(e) => setGroupType(e.target.value as GroupType)}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs bg-white focus:outline-none focus:border-emerald-600"
              >
                {GROUP_TYPES.map((gt) => (
                  <option key={gt} value={gt}>
                    {getGroupTypeLabel(gt, lang)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="grup-vis" className="block text-xs font-semibold text-slate-700 mb-1">
                {isEn ? 'Default Visibility' : 'Visibilitas Default'}
              </label>
              <select
                id="grup-vis"
                value={visibilityDefault}
                onChange={(e) => setVisibilityDefault(e.target.value as TenantVisibility)}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs bg-white focus:outline-none focus:border-emerald-600"
              >
                {TENANT_VISIBILITIES.map((v) => (
                  <option key={v} value={v}>
                    {getTenantVisibilityLabel(v, lang)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="grup-desc" className="block text-xs font-semibold text-slate-700 mb-1">
              {isEn ? 'Short Description' : 'Deskripsi Singkat'}
            </label>
            <textarea
              id="grup-desc"
              rows={2}
              maxLength={240}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={isEn ? 'Brief purpose of this group note space…' : 'Tujuan singkat ruang catatan grup ini…'}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:border-emerald-600 resize-none"
            />
          </div>

          {error ? (
            <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
              {error}
            </p>
          ) : null}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-3.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              {isEn ? 'Cancel' : 'Batal'}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer disabled:opacity-50"
            >
              {submitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              {isEn ? 'Create Group' : 'Buat Grup'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
