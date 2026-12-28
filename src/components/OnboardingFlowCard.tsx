import { useState } from 'react';
import { ArrowRight, CheckCircle2, Lock, Users, X } from 'lucide-react';
import type { CustomCategory, DiaryCategory, DiaryEntry, UiLang } from '../types';
import {
  catLabel,
  DEFAULT_CURRENCY_CODE,
  DEFAULT_ENABLED_CATEGORIES,
  formatCurrency,
  getCategoryAmountType,
  getCurrencySymbol,
  isZeroDecimalCurrency,
  nowTimeHHMM,
  sanitizeCurrencyCode,
} from '../utils/diaryHelpers';
import type { TenantSummary } from '../utils/gariswaktu';

interface OnboardingFlowCardProps {
  lang: UiLang;
  todayDate: string;
  entriesCount: number;
  enabledCategories?: DiaryCategory[];
  customCategories?: CustomCategory[];
  currencyCode?: string;
  defaultCategory?: DiaryCategory;
  tenants: TenantSummary[];
  submitting?: boolean;
  formError?: string;
  onSaveFirstEntry: (payload: {
    entry_date: string;
    entry_time: string;
    category: DiaryCategory;
    amount: number;
    note: string;
    is_public: boolean;
    website: string;
    turnstileToken: string;
  }) => Promise<boolean>;
  onOpenCreateGroup: () => void;
  onOpenGroupDirectory: () => void;
  onOpenGarisWaktu: (groupSlug?: string) => void;
  onDismiss: () => void;
  createdGroup?: TenantSummary | null;
}

type OnboardingStep = 'entry' | 'group_optin' | 'confirm';

export function OnboardingFlowCard({
  lang,
  todayDate,
  entriesCount,
  enabledCategories,
  customCategories = [],
  currencyCode = DEFAULT_CURRENCY_CODE,
  defaultCategory,
  tenants,
  submitting = false,
  formError = '',
  onSaveFirstEntry,
  onOpenCreateGroup,
  onOpenGroupDirectory,
  onOpenGarisWaktu,
  onDismiss,
  createdGroup = null,
}: OnboardingFlowCardProps) {
  const isEn = lang === 'en';
  const activeCategories = enabledCategories?.length
    ? enabledCategories
    : DEFAULT_ENABLED_CATEGORIES;
  const initialCat: DiaryCategory =
    defaultCategory && activeCategories.includes(defaultCategory)
      ? defaultCategory
      : activeCategories[0];

  const [step, setStep] = useState<OnboardingStep>('entry');
  const [category, setCategory] = useState<DiaryCategory>(initialCat);
  const [entryTime, setEntryTime] = useState(nowTimeHHMM);
  const [amountStr, setAmountStr] = useState('');
  const [note, setNote] = useState('');
  const [savedSummary, setSavedSummary] = useState<{
    categoryLabel: string;
    time: string;
    amountText: string;
  } | null>(null);
  const [groupChoiceLabel, setGroupChoiceLabel] = useState<string>('');

  const normCurrency = sanitizeCurrencyCode(currencyCode);
  const currencySym = getCurrencySymbol(normCurrency);
  const zeroDec = isZeroDecimalCurrency(normCurrency);
  const amtType = getCategoryAmountType(category, customCategories);

  const handleSubmitEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = note.trim();
    if (!trimmed) return;
    const rawNum = Number(amountStr);
    const parsedAmount =
      amtType === 'none' || !Number.isFinite(rawNum) || rawNum <= 0
        ? 0
        : zeroDec
          ? Math.round(rawNum)
          : Math.round(rawNum * 100) / 100;

    const chosenTime = entryTime || nowTimeHHMM();
    const ok = await onSaveFirstEntry({
      entry_date: todayDate,
      entry_time: chosenTime,
      category,
      amount: parsedAmount,
      note: trimmed,
      is_public: false,
      website: '',
      turnstileToken: '',
    });
    if (!ok) return;

    setSavedSummary({
      categoryLabel: catLabel(category, lang, customCategories),
      time: chosenTime,
      amountText: parsedAmount > 0 ? formatCurrency(parsedAmount, normCurrency) : '',
    });
    setNote('');
    setAmountStr('');
    setStep('group_optin');
  };

  const activeGroup = createdGroup || (tenants.length > 0 ? tenants[0] : null);

  return (
    <>
      {/* Step 2 (10-30s) or Step 4 (45-60s): Single-Elevation Workspace Onboarding Card */}
      <section
        aria-label={isEn ? '60-second quick start' : 'Mulai cepat 60 detik'}
        className="mb-5 rounded-[14px] border border-slate-200 bg-white p-4 sm:p-5"
      >
        <div className="flex items-start justify-between gap-3 mb-3 flex-wrap">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-slate-500 flex-wrap">
              <span className="font-semibold text-emerald-700">
                {step === 'entry'
                  ? isEn
                    ? 'Step 1 of 3 · First Log (Private)'
                    : 'Langkah 1 dari 3 · Catatan Pertama'
                  : step === 'group_optin'
                    ? isEn
                      ? 'Step 2 of 3 · Group Choice (Opt-in)'
                      : 'Langkah 2 dari 3 · Pilihan Grup (Opsional)'
                    : isEn
                      ? 'Step 3 of 3 · Ready'
                      : 'Langkah 3 dari 3 · Siap Digunakan'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                <Lock className="h-3 w-3 text-slate-500" />
                {isEn ? 'Private' : 'Privat'}
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-bold tracking-tight text-slate-900">
              {step === 'confirm'
                ? isEn
                  ? 'Your first log is saved cleanly'
                  : 'Catatan pertamamu sudah tersimpan rapi'
                : isEn
                  ? 'Write 1 quick note for today'
                  : 'Tulis 1 catatan singkat hari ini'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onDismiss}
            aria-label={isEn ? 'Dismiss guide' : 'Tutup panduan'}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
            {isEn ? 'Skip' : 'Lewati'}
          </button>
        </div>

        {step === 'entry' || step === 'group_optin' ? (
          <form onSubmit={(e) => void handleSubmitEntry(e)} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_120px_160px] gap-2.5">
              <div>
                <label htmlFor="onb-cat" className="block text-[11px] font-semibold text-slate-600 mb-1">
                  {isEn ? 'Category' : 'Kategori'}
                </label>
                <select
                  id="onb-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as DiaryCategory)}
                  className="w-full h-10 px-2.5 text-[13px] rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600/30 focus:border-emerald-600"
                >
                  {activeCategories.map((c) => (
                    <option key={c} value={c}>
                      {catLabel(c, lang, customCategories)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="onb-time" className="block text-[11px] font-semibold text-slate-600 mb-1">
                  {isEn ? 'Time' : 'Jam:Menit'}
                </label>
                <input
                  id="onb-time"
                  type="time"
                  required
                  value={entryTime}
                  onChange={(e) => setEntryTime(e.target.value)}
                  className="w-full h-10 px-2.5 text-[13px] font-mono tabular-nums rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600/30 focus:border-emerald-600"
                />
              </div>

              <div>
                <label htmlFor="onb-amt" className="block text-[11px] font-semibold text-slate-600 mb-1 truncate">
                  {amtType === 'none'
                    ? isEn
                      ? 'Amount (Optional · Off)'
                      : 'Nominal (Nonaktif)'
                    : isEn
                      ? `Amount (${currencySym}, opt.)`
                      : `Nominal (${currencySym}, ops.)`}
                </label>
                <input
                  id="onb-amt"
                  type="number"
                  min={0}
                  step={zeroDec ? 100 : '0.01'}
                  disabled={amtType === 'none'}
                  placeholder={amtType === 'none' ? '—' : normCurrency === 'IDR' ? '15000' : '12.50'}
                  value={amtType === 'none' ? '' : amountStr}
                  onChange={(e) => setAmountStr(e.target.value)}
                  className="w-full h-10 px-2.5 text-[13px] font-mono tabular-nums rounded-lg border border-slate-300 bg-white text-slate-900 disabled:bg-slate-100 disabled:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600/30 focus:border-emerald-600"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label htmlFor="onb-note" className="text-[11px] font-semibold text-slate-600">
                  {isEn ? 'Short note (private by default)' : 'Catatan singkat (tersimpan privat)'}
                </label>
                <span className="text-[11px] font-mono tabular-nums text-slate-400">
                  {note.length}/300
                </span>
              </div>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  id="onb-note"
                  type="text"
                  required
                  maxLength={300}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={
                    isEn
                      ? 'Example: Morning coffee & finished weekly review'
                      : 'Contoh: Kopi pagi & bereskan catatan kerja hari ini'
                  }
                  className="flex-1 min-w-0 h-10 px-3 text-[13.5px] rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600/30 focus:border-emerald-600"
                />
                <button
                  type="submit"
                  disabled={submitting || !note.trim()}
                  className="h-10 px-5 rounded-lg bg-emerald-600 text-white text-xs sm:text-[13px] font-semibold hover:bg-emerald-700 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {submitting
                    ? isEn
                      ? 'Saving…'
                      : 'Menyimpan…'
                    : isEn
                      ? 'Save Private Log'
                      : 'Simpan Catatan Privat'}
                </button>
              </div>
            </div>

            {formError ? (
              <p className="text-xs font-medium text-rose-700">{formError}</p>
            ) : null}
          </form>
        ) : (
          <div className="space-y-4">
            <div className="text-sm text-slate-700 flex items-center gap-2 flex-wrap">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>
                {savedSummary ? (
                  <>
                    <strong>{savedSummary.categoryLabel}</strong> ·{' '}
                    <span className="font-mono tabular-nums">{savedSummary.time}</span>
                    {savedSummary.amountText ? ` · ${savedSummary.amountText}` : ''}
                    {' — '}
                  </>
                ) : null}
                {groupChoiceLabel ||
                  (createdGroup
                    ? isEn
                      ? `Connected to group "${createdGroup.name}"`
                      : `Terhubung ke grup "${createdGroup.name}"`
                    : isEn
                      ? 'Privacy stays private · Calendar & Money Insights updated'
                      : `Status privat · Kalender (${entriesCount} catatan) & ringkasan langsung terbarui`)}
              </span>
            </div>

            <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-3 flex-wrap">
              <p className="text-xs text-slate-600 max-w-[540px]">
                {isEn
                  ? 'Entry owner identity stays hidden on the timeline. Comments require login and review by admin then entry owner before appearing.'
                  : 'Identitas pemilik catatan disembunyikan di timeline. Komentar wajib login dan ditinjau admin lalu pemilik catatan sebelum tampil.'}
              </p>

              <div className="flex items-center gap-2 flex-wrap shrink-0">
                <button
                  type="button"
                  onClick={onDismiss}
                  className="h-10 px-4 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isEn ? 'Continue to Calendar' : 'Lanjut ke Kalender'}
                </button>
                <button
                  type="button"
                  onClick={() => onOpenGarisWaktu(activeGroup?.slug)}
                  className="inline-flex items-center gap-1.5 h-10 px-4 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isEn ? 'Open /gariswaktu' : 'Buka /gariswaktu'}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Step 3 (30-45s): Contextual Opt-In Sheet / Modal ONLY after first log saved */}
      {step === 'group_optin' ? (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="onb-group-title"
        >
          <div className="w-full sm:max-w-[480px] rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200 shadow-xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {isEn ? 'Saved as Private' : 'Tersimpan sebagai Privat'}
                </p>
                <h3 id="onb-group-title" className="text-base font-bold text-slate-900 mt-1">
                  {isEn
                    ? 'Want to connect a Group (optional)?'
                    : 'Ingin membuat atau membuka Grup?'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setGroupChoiceLabel(
                    isEn ? 'Kept private for now' : 'Tetap pribadi dulu (dapat diubah kapan saja)',
                  );
                  setStep('confirm');
                }}
                aria-label={isEn ? 'Close' : 'Tutup'}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {savedSummary ? (
              <div className="rounded-lg bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-xs text-slate-700">
                <span className="font-semibold text-slate-900">{savedSummary.categoryLabel}</span>
                {' · '}
                <span className="font-mono tabular-nums">{savedSummary.time}</span>
                {savedSummary.amountText ? ` · ${savedSummary.amountText}` : ''}
                {' · '}
                <span>{isEn ? 'Money Insights updated below' : 'Money Insights langsung ter-update'}</span>
              </div>
            ) : null}

            <p className="text-xs text-slate-600 leading-relaxed">
              {isEn
                ? 'Choose a Group for Team, Hangout, Office, Community, or Company logs — or stay completely private.'
                : 'Pilih Grup jika ingin berbagi catatan dengan Tim, Tongkrongan, Kantor, Komunitas, atau Perusahaan — atau tetap pribadi sepenuhnya.'}
            </p>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  setGroupChoiceLabel(
                    isEn ? 'Creating a new group' : 'Membuka pembuatan grup baru (/grup)',
                  );
                  setStep('confirm');
                  onOpenCreateGroup();
                }}
                className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-slate-900 text-white text-left hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold">
                    {isEn ? 'Create New Group' : 'Buat Grup Baru'}
                  </div>
                  <div className="text-[11px] text-slate-300 truncate">
                    {isEn
                      ? 'Team · Group · Office · Community · Company'
                      : 'Tim · Grup / Tongkrongan · Kantor · Komunitas · Perusahaan'}
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => {
                  onOpenGroupDirectory();
                }}
                className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl border border-slate-300 bg-white text-slate-900 text-left hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <div className="min-w-0 flex items-center gap-2.5">
                  <Users className="h-4 w-4 text-emerald-700 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold">
                      {tenants.length > 0
                        ? isEn
                          ? `View Group Info (${tenants.length})`
                          : `Lihat Info Grup (${tenants.length})`
                        : isEn
                          ? 'Open /grup Directory'
                          : 'Buka Halaman /grup'}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {tenants.length > 0
                        ? `${tenants[0].name} (/grup/${tenants[0].slug})`
                        : isEn
                          ? 'Manage members, roles, and group visibility'
                          : 'Cek anggota aktif, peran, dan undang anggota'}
                    </div>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setGroupChoiceLabel(
                    isEn ? 'Kept private for now' : 'Tetap pribadi dulu (hanya untukmu)',
                  );
                  setStep('confirm');
                }}
                className="w-full h-10 px-4 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                {isEn ? 'Keep Private for Now' : 'Tetap Pribadi Dulu'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
