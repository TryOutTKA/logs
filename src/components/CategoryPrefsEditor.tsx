import { Check } from 'lucide-react';
import type { DefaultCategoryMode, DiaryCategory, DiaryEntry, UiLang } from '../types';
import {
  CAT_GROUPS,
  CAT_META,
  CAT_ORDER,
  catLabel,
  DEFAULT_ENABLED_CATEGORIES,
  resolveDefaultCategory,
} from '../utils/diaryHelpers';

interface CategoryPrefsEditorProps {
  lang: UiLang;
  enabledCategories: DiaryCategory[];
  defaultMode: DefaultCategoryMode;
  fixedCategory: DiaryCategory;
  lastUsedCategory: DiaryCategory | null;
  entries: DiaryEntry[];
  onChangeEnabled: (next: DiaryCategory[]) => void;
  onChangeMode: (next: DefaultCategoryMode) => void;
  onChangeFixed: (next: DiaryCategory) => void;
}

export function CategoryPrefsEditor({
  lang,
  enabledCategories,
  defaultMode,
  fixedCategory,
  lastUsedCategory,
  entries,
  onChangeEnabled,
  onChangeMode,
  onChangeFixed,
}: CategoryPrefsEditorProps) {
  const isEn = lang === 'en';
  const enabledSet = new Set(enabledCategories);

  const toggleCategory = (cat: DiaryCategory) => {
    if (enabledSet.has(cat)) {
      if (enabledCategories.length <= 1) return; // keep at least 1 active
      const next = enabledCategories.filter((c) => c !== cat);
      onChangeEnabled(next);
      if (fixedCategory === cat) onChangeFixed(next[0]);
    } else {
      const next = CAT_ORDER.filter((c) => enabledSet.has(c) || c === cat);
      onChangeEnabled(next);
    }
  };

  const resolved = resolveDefaultCategory({
    enabledCategories,
    mode: defaultMode,
    fixedCategory,
    lastUsedCategory,
    entries,
    lang,
  });

  return (
    <div className="space-y-5">
      {/* Header & Quick Presets */}
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <p className="text-xs font-bold text-slate-900">
            {isEn ? 'Choose Active Categories' : 'Pilih Kategori Catatan Aktif'}
          </p>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {isEn
              ? `${enabledCategories.length} of ${CAT_ORDER.length} selected (min. 1)`
              : `${enabledCategories.length} dari ${CAT_ORDER.length} dipilih (min. 1)`}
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
            onClick={() => onChangeEnabled([...CAT_ORDER])}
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
                    <span className="truncate">{catLabel(cat, lang)}</span>
                  </label>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Default Category Logic */}
      <div className="pt-4 border-t border-slate-200 space-y-2.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <p className="text-xs font-bold text-slate-900">
            {isEn ? 'Default Category Logic' : 'Logika Kategori Default'}
          </p>
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-600">
            <span
              aria-hidden="true"
              className={`h-2 w-2 rounded-full ${CAT_META[resolved.category].dot}`}
            />
            {isEn ? 'Active now:' : 'Saat ini:'}{' '}
            <strong className="text-slate-900">{catLabel(resolved.category, lang)}</strong>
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
                      {catLabel(c, lang)}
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
