import { useState } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import type {
  CategoryAmountType,
  CategoryColorKey,
  CustomCategory,
  DefaultCategoryMode,
  DiaryCategory,
  DiaryEntry,
  UiLang,
} from '../types';
import {
  CAT_GROUPS,
  CAT_META,
  CAT_ORDER,
  catLabel,
  CURRENCY_OPTIONS,
  CUSTOM_COLOR_KEYS,
  CUSTOM_COLOR_PALETTE,
  DEFAULT_CURRENCY_CODE,
  DEFAULT_ENABLED_CATEGORIES,
  formatCurrency,
  getAllOrderedCategories,
  getCategoryMeta,
  makeCustomCategoryId,
  MAX_CUSTOM_CATEGORIES,
  resolveDefaultCategory,
  sanitizeCurrencyCode,
} from '../utils/diaryHelpers';

interface CategoryPrefsEditorProps {
  lang: UiLang;
  enabledCategories: DiaryCategory[];
  customCategories?: CustomCategory[];
  currencyCode?: string;
  defaultMode: DefaultCategoryMode;
  fixedCategory: DiaryCategory;
  lastUsedCategory: DiaryCategory | null;
  entries: DiaryEntry[];
  onChangeEnabled: (next: DiaryCategory[]) => void;
  onChangeCustomCategories?: (next: CustomCategory[], nextEnabled?: DiaryCategory[]) => void;
  onChangeCurrencyCode?: (next: string) => void;
  onChangeMode: (next: DefaultCategoryMode) => void;
  onChangeFixed: (next: DiaryCategory) => void;
}

export function CategoryPrefsEditor({
  lang,
  enabledCategories,
  customCategories = [],
  currencyCode = DEFAULT_CURRENCY_CODE,
  defaultMode,
  fixedCategory,
  lastUsedCategory,
  entries,
  onChangeEnabled,
  onChangeCustomCategories,
  onChangeCurrencyCode,
  onChangeMode,
  onChangeFixed,
}: CategoryPrefsEditorProps) {
  const isEn = lang === 'en';
  const enabledSet = new Set(enabledCategories);
  const allOrdered = getAllOrderedCategories(customCategories);

  const [newLabel, setNewLabel] = useState('');
  const [newColor, setNewColor] = useState<CategoryColorKey>('emerald');
  const [newAmountType, setNewAmountType] = useState<CategoryAmountType>('expense');
  const [customErr, setCustomErr] = useState('');

  const normalizedCurrency = sanitizeCurrencyCode(currencyCode);
  const isPresetCurrency = CURRENCY_OPTIONS.some((c) => c.code === normalizedCurrency);
  const [customCodeMode, setCustomCodeMode] = useState(!isPresetCurrency);
  const [customCodeInput, setCustomCodeInput] = useState(
    !isPresetCurrency ? normalizedCurrency : '',
  );

  const toggleCategory = (cat: DiaryCategory) => {
    if (enabledSet.has(cat)) {
      if (enabledCategories.length <= 1) return; // keep at least 1 active
      const next = enabledCategories.filter((c) => c !== cat);
      onChangeEnabled(next);
      if (fixedCategory === cat) onChangeFixed(next[0]);
    } else {
      const next = allOrdered.filter((c) => enabledSet.has(c) || c === cat);
      onChangeEnabled(next);
    }
  };

  const handleAddCustom = () => {
    if (!onChangeCustomCategories) return;
    const trimmed = newLabel.trim();
    if (!trimmed) {
      setCustomErr(isEn ? 'Enter a category name.' : 'Masukkan nama kategori.');
      return;
    }
    if (customCategories.length >= MAX_CUSTOM_CATEGORIES) {
      setCustomErr(
        isEn
          ? `Maximum ${MAX_CUSTOM_CATEGORIES} custom categories reached.`
          : `Maksimal ${MAX_CUSTOM_CATEGORIES} kategori kustom tercapai.`,
      );
      return;
    }
    const duplicate = customCategories.some(
      (c) => c.label.toLowerCase() === trimmed.toLowerCase(),
    );
    if (duplicate) {
      setCustomErr(
        isEn ? 'A custom category with that name already exists.' : 'Nama kategori kustom sudah ada.',
      );
      return;
    }
    const id = makeCustomCategoryId(trimmed, customCategories);
    const created: CustomCategory = {
      id,
      label: trimmed.slice(0, 32),
      color: newColor,
      amount_type: newAmountType,
    };
    const nextCustom = [...customCategories, created];
    const nextEnabled = enabledSet.has(id) ? enabledCategories : [...enabledCategories, id];
    onChangeCustomCategories(nextCustom, nextEnabled);
    setNewLabel('');
    setCustomErr('');
  };

  const handleDeleteCustom = (id: string) => {
    if (!onChangeCustomCategories) return;
    const nextCustom = customCategories.filter((c) => c.id !== id);
    let nextEnabled = enabledCategories.filter((c) => c !== id);
    if (nextEnabled.length === 0) nextEnabled = [CAT_ORDER[0]];
    onChangeCustomCategories(nextCustom, nextEnabled);
    if (fixedCategory === id) onChangeFixed(nextEnabled[0]);
  };

  const resolved = resolveDefaultCategory({
    enabledCategories,
    mode: defaultMode,
    fixedCategory,
    lastUsedCategory,
    entries,
    lang,
  });

  const amountTypeBadge = (t: CategoryAmountType) => {
    if (t === 'income') {
      return {
        text: isEn ? 'Income' : 'Pemasukan',
        cls: 'text-green-700 bg-green-50 border-green-200',
      };
    }
    if (t === 'none') {
      return {
        text: isEn ? 'No amount' : 'Tanpa nominal',
        cls: 'text-slate-600 bg-slate-100 border-slate-200',
      };
    }
    return {
      text: isEn ? 'Expense' : 'Pengeluaran',
      cls: 'text-amber-800 bg-amber-50 border-amber-200',
    };
  };

  const resolvedMeta = getCategoryMeta(resolved.category, customCategories);

  return (
    <div className="space-y-5">
      {/* Currency Code Setting */}
      {onChangeCurrencyCode ? (
        <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2.5">
          <div className="flex items-start justify-between gap-2 flex-wrap">
            <div>
              <p className="text-xs font-bold text-slate-900">
                {isEn ? 'Currency Code' : 'Kode Mata Uang'}
              </p>
              <p className="text-[11.5px] text-slate-500 mt-0.5">
                {isEn
                  ? 'Used across calendar summaries, timeline entries, and shared notes.'
                  : 'Dipakai di ringkasan kalender, nominal timeline, dan teks bagikan.'}
              </p>
            </div>
            <span className="text-[11.5px] font-mono font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md tabular-nums">
              {isEn ? 'Preview:' : 'Contoh:'}{' '}
              {formatCurrency(normalizedCurrency === 'IDR' ? 125000 : 125.5, normalizedCurrency)}
            </span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <select
              aria-label={isEn ? 'Select currency code' : 'Pilih kode mata uang'}
              value={customCodeMode ? '__CUSTOM__' : normalizedCurrency}
              onChange={(e) => {
                const v = e.target.value;
                if (v === '__CUSTOM__') {
                  setCustomCodeMode(true);
                  if (!customCodeInput) setCustomCodeInput(normalizedCurrency);
                } else {
                  setCustomCodeMode(false);
                  onChangeCurrencyCode(v);
                }
              }}
              className="flex-1 min-w-[200px] h-9 px-2.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600/30 focus:border-emerald-600"
            >
              {CURRENCY_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {isEn ? opt.enLabel : opt.idLabel}
                </option>
              ))}
              <option value="__CUSTOM__">
                {isEn ? 'Other ISO 3-letter code…' : 'Kode ISO 3 huruf lainnya…'}
              </option>
            </select>

            {customCodeMode ? (
              <input
                type="text"
                maxLength={3}
                value={customCodeInput}
                onChange={(e) => {
                  const cleaned = e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3);
                  setCustomCodeInput(cleaned);
                  if (cleaned.length === 3) {
                    onChangeCurrencyCode(cleaned);
                  }
                }}
                placeholder="BND"
                aria-label={isEn ? 'Custom 3-letter currency code' : 'Kode mata uang 3 huruf'}
                className="w-24 h-9 px-2.5 text-xs font-mono font-bold uppercase rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600/30 focus:border-emerald-600"
              />
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Header & Quick Presets */}
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <p className="text-xs font-bold text-slate-900">
            {isEn ? 'Choose Active Categories' : 'Pilih Kategori Catatan Aktif'}
          </p>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {isEn
              ? `${enabledCategories.length} of ${allOrdered.length} selected (min. 1)`
              : `${enabledCategories.length} dari ${allOrdered.length} dipilih (min. 1)`}
          </p>
        </div>
        <div className="inline-flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => onChangeEnabled([...DEFAULT_ENABLED_CATEGORIES])}
            className="font-semibold text-slate-600 hover:text-emerald-700 hover:underline cursor-pointer"
          >
            {isEn ? '7 Basic' : '7 Dasar'}
          </button>
          <span className="text-slate-300" aria-hidden="true">
            |
          </span>
          <button
            type="button"
            onClick={() => onChangeEnabled([...allOrdered])}
            className="font-semibold text-slate-600 hover:text-emerald-700 hover:underline cursor-pointer"
          >
            {isEn ? 'Select All' : 'Pilih Semua'}
          </button>
        </div>
      </div>

      {/* Grouped Checkboxes */}
      <div className="space-y-4">
        {CAT_GROUPS.map((group) => (
          <div key={group.id}>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
              {isEn ? group.enLabel : group.idLabel}
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {group.categories.map((cat) => {
                const checked = enabledSet.has(cat);
                const meta = CAT_META[cat];
                const isLastRemaining = checked && enabledCategories.length <= 1;
                return (
                  <label
                    key={cat}
                    className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border text-xs font-semibold transition-colors select-none ${
                      checked
                        ? 'bg-emerald-50/70 border-emerald-300 text-slate-900'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    } ${isLastRemaining ? 'opacity-75 cursor-not-allowed' : 'cursor-pointer'}`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={isLastRemaining}
                      onChange={() => toggleCategory(cat)}
                      className="sr-only"
                    />
                    <span
                      aria-hidden="true"
                      className={`h-4 w-4 rounded border inline-flex items-center justify-center shrink-0 transition-colors ${
                        checked
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'bg-white border-slate-300'
                      }`}
                    >
                      {checked ? <Check className="h-3 w-3 stroke-[3]" /> : null}
                    </span>
                    <span aria-hidden="true" className={`h-2 w-2 rounded-full shrink-0 ${meta.dot}`} />
                    <span className="truncate">{catLabel(cat, lang, customCategories)}</span>
                  </label>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Custom Categories Manager */}
      {onChangeCustomCategories ? (
        <div className="pt-4 border-t border-slate-200 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <p className="text-xs font-bold text-slate-900">
                {isEn ? 'Custom Categories' : 'Kategori Kustom Anda'}
              </p>
              <p className="text-[11.5px] text-slate-500 mt-0.5 tabular-nums">
                {isEn
                  ? `${customCategories.length} / ${MAX_CUSTOM_CATEGORIES} created · Choose color & whether amounts count as income or expense`
                  : `${customCategories.length} / ${MAX_CUSTOM_CATEGORIES} dibuat · Pilih warna & hitungan pemasukan / pengeluaran`}
              </p>
            </div>
          </div>

          {/* Existing custom category rows */}
          {customCategories.length > 0 ? (
            <div className="space-y-1.5">
              {customCategories.map((cc) => {
                const checked = enabledSet.has(cc.id);
                const isLastRemaining = checked && enabledCategories.length <= 1;
                const palette = CUSTOM_COLOR_PALETTE[cc.color] || CUSTOM_COLOR_PALETTE.slate;
                const badge = amountTypeBadge(cc.amount_type);
                return (
                  <div
                    key={cc.id}
                    className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border transition-colors ${
                      checked
                        ? 'bg-emerald-50/50 border-emerald-300'
                        : 'bg-white border-slate-200'
                    }`}
                  >
                    <label
                      className={`flex items-center gap-2 min-w-0 flex-1 select-none ${
                        isLastRemaining ? 'opacity-75 cursor-not-allowed' : 'cursor-pointer'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={isLastRemaining}
                        onChange={() => toggleCategory(cc.id)}
                        className="sr-only"
                      />
                      <span
                        aria-hidden="true"
                        className={`h-4 w-4 rounded border inline-flex items-center justify-center shrink-0 transition-colors ${
                          checked
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'bg-white border-slate-300'
                        }`}
                      >
                        {checked ? <Check className="h-3 w-3 stroke-[3]" /> : null}
                      </span>
                      <span
                        aria-hidden="true"
                        className={`h-2.5 w-2.5 rounded-full shrink-0 ${palette.dot}`}
                      />
                      <span className="text-xs font-semibold text-slate-900 truncate">
                        {cc.label}
                      </span>
                    </label>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className={`px-1.5 py-0.5 text-[10.5px] font-semibold rounded border ${badge.cls}`}
                      >
                        {badge.text}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteCustom(cc.id)}
                        aria-label={
                          isEn ? `Delete ${cc.label}` : `Hapus kategori ${cc.label}`
                        }
                        className="h-7 w-7 inline-flex items-center justify-center rounded-md text-slate-400 hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-[11.5px] text-slate-500 italic">
              {isEn
                ? 'No custom categories yet. Create one below (e.g. Fuel, Bonus, Charity).'
                : 'Belum ada kategori kustom. Tambahkan di bawah (contoh: Bensin, Bonus, Sedekah).'}
            </p>
          )}

          {/* Add new custom category box */}
          <div className="p-3 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 space-y-2.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
              {isEn ? 'Add Custom Category' : 'Tambah Kategori Baru'}
            </p>
            <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
              <input
                type="text"
                maxLength={32}
                value={newLabel}
                onChange={(e) => {
                  setNewLabel(e.target.value);
                  if (customErr) setCustomErr('');
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCustom();
                  }
                }}
                placeholder={
                  isEn ? 'Category name (e.g. Side Income)' : 'Nama kategori (mis. Bensin / Bonus)'
                }
                aria-label={isEn ? 'New category name' : 'Nama kategori baru'}
                className="flex-1 min-w-[160px] h-9 px-2.5 text-xs rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600/30 focus:border-emerald-600"
              />
              <button
                type="button"
                onClick={handleAddCustom}
                className="inline-flex items-center gap-1 h-9 px-3 text-xs font-bold rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                {isEn ? 'Add' : 'Tambah'}
              </button>
            </div>

            {/* Color picker */}
            <div className="space-y-1">
              <span className="block text-[11px] font-semibold text-slate-600">
                {isEn ? 'Color' : 'Warna'}
              </span>
              <div className="flex items-center gap-1.5 flex-wrap" role="radiogroup" aria-label={isEn ? 'Category color' : 'Warna kategori'}>
                {CUSTOM_COLOR_KEYS.map((ck) => {
                  const p = CUSTOM_COLOR_PALETTE[ck];
                  const active = newColor === ck;
                  return (
                    <button
                      key={ck}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      aria-label={isEn ? p.enLabel : p.idLabel}
                      title={isEn ? p.enLabel : p.idLabel}
                      onClick={() => setNewColor(ck)}
                      className={`h-6 w-6 rounded-full ${p.dot} transition-transform cursor-pointer ${
                        active
                          ? `ring-2 ring-offset-2 ${p.ring} scale-110`
                          : 'opacity-80 hover:opacity-100'
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            {/* Amount calculation type */}
            <div className="space-y-1">
              <span className="block text-[11px] font-semibold text-slate-600">
                {isEn ? 'Amount calculation' : 'Perhitungan nominal mata uang'}
              </span>
              <div className="grid grid-cols-3 gap-1.5" role="radiogroup" aria-label={isEn ? 'Amount type' : 'Jenis perhitungan nominal'}>
                {(
                  [
                    {
                      id: 'expense' as const,
                      label: isEn ? 'Expense (−)' : 'Pengeluaran (−)',
                      activeCls: 'bg-amber-50 border-amber-400 text-amber-900',
                    },
                    {
                      id: 'income' as const,
                      label: isEn ? 'Income (+)' : 'Pemasukan (+)',
                      activeCls: 'bg-green-50 border-green-400 text-green-900',
                    },
                    {
                      id: 'none' as const,
                      label: isEn ? 'No amount' : 'Tanpa nominal',
                      activeCls: 'bg-slate-200/80 border-slate-400 text-slate-900',
                    },
                  ]
                ).map((opt) => {
                  const active = newAmountType === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setNewAmountType(opt.id)}
                      className={`px-2 py-1.5 text-[11px] font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap truncate ${
                        active
                          ? opt.activeCls
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {customErr ? (
              <p className="text-[11.5px] font-medium text-rose-700">{customErr}</p>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Default Category Logic */}
      <div className="pt-4 border-t border-slate-200 space-y-2.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <p className="text-xs font-bold text-slate-900">
            {isEn ? 'Default Category Logic' : 'Logika Kategori Default'}
          </p>
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-600">
            <span
              aria-hidden="true"
              className={`h-2 w-2 rounded-full ${resolvedMeta.dot}`}
            />
            {isEn ? 'Active now:' : 'Saat ini:'}{' '}
            <strong className="text-slate-900">
              {catLabel(resolved.category, lang, customCategories)}
            </strong>
          </span>
        </div>

        <div className="space-y-2">
          <label
            className={`flex items-start gap-2.5 p-3 rounded-lg border cursor-pointer transition-colors ${
              defaultMode === 'last_used'
                ? 'bg-emerald-50/60 border-emerald-300'
                : 'bg-white border-slate-200 hover:bg-slate-50'
            }`}
          >
            <input
              type="radio"
              name="default-cat-mode"
              checked={defaultMode === 'last_used'}
              onChange={() => onChangeMode('last_used')}
              className="mt-0.5 text-emerald-600 focus:ring-emerald-600"
            />
            <div className="min-w-0">
              <span className="block text-xs font-bold text-slate-900">
                {isEn ? 'Last used category (Recommended)' : 'Terakhir dipakai (Rekomendasi)'}
              </span>
              <span className="block text-[11.5px] text-slate-500 mt-0.5">
                {isEn
                  ? 'Automatically pre-selects the category from your most recently saved log.'
                  : 'Otomatis memilih kategori dari catatan terakhir yang Anda simpan.'}
              </span>
            </div>
          </label>

          <label
            className={`flex items-start gap-2.5 p-3 rounded-lg border cursor-pointer transition-colors ${
              defaultMode === 'most_used'
                ? 'bg-emerald-50/60 border-emerald-300'
                : 'bg-white border-slate-200 hover:bg-slate-50'
            }`}
          >
            <input
              type="radio"
              name="default-cat-mode"
              checked={defaultMode === 'most_used'}
              onChange={() => onChangeMode('most_used')}
              className="mt-0.5 text-emerald-600 focus:ring-emerald-600"
            />
            <div className="min-w-0">
              <span className="block text-xs font-bold text-slate-900">
                {isEn ? 'Most frequently used' : 'Paling sering dipakai'}
              </span>
              <span className="block text-[11.5px] text-slate-500 mt-0.5">
                {isEn
                  ? 'Automatically selects whichever enabled category has the most entries.'
                  : 'Otomatis memilih kategori aktif dengan jumlah catatan terbanyak.'}
              </span>
            </div>
          </label>

          <div
            className={`p-3 rounded-lg border transition-colors ${
              defaultMode === 'fixed'
                ? 'bg-emerald-50/60 border-emerald-300'
                : 'bg-white border-slate-200 hover:bg-slate-50'
            }`}
          >
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="radio"
                name="default-cat-mode"
                checked={defaultMode === 'fixed'}
                onChange={() => onChangeMode('fixed')}
                className="mt-0.5 text-emerald-600 focus:ring-emerald-600"
              />
              <div className="min-w-0">
                <span className="block text-xs font-bold text-slate-900">
                  {isEn ? 'Always use a fixed category' : 'Pilih kategori tetap (manual)'}
                </span>
                <span className="block text-[11.5px] text-slate-500 mt-0.5">
                  {isEn
                    ? 'Always start new entries with the specific category you pick below.'
                    : 'Form catatan baru selalu dimulai dari kategori pilihan Anda di bawah.'}
                </span>
              </div>
            </label>

            {defaultMode === 'fixed' ? (
              <div className="mt-2.5 pl-6">
                <select
                  aria-label={isEn ? 'Select fixed default category' : 'Pilih kategori default manual'}
                  value={enabledSet.has(fixedCategory) ? fixedCategory : enabledCategories[0]}
                  onChange={(e) => onChangeFixed(e.target.value as DiaryCategory)}
                  className="w-full sm:w-auto min-w-[200px] h-9 px-2.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600/30 focus:border-emerald-600"
                >
                  {enabledCategories.map((c) => (
                    <option key={c} value={c}>
                      {catLabel(c, lang, customCategories)}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
