import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Loader2,
  Lock,
  Search,
  X,
} from 'lucide-react';
import type { CustomCategory, DiaryCategory, DiaryEntry, UiLang } from '../types';
import {
  catLabel,
  DEFAULT_CURRENCY_CODE,
  formatCurrency,
  formatShortDate,
  getAllOrderedCategories,
  getCategoryAmountType,
  getCategoryMeta,
} from '../utils/diaryHelpers';
import {
  searchEntriesAcrossMonths,
  type ParsedAmountQuery,
  type SearchAmountTypeFilter,
  type SearchPeriodFilter,
} from '../utils/entrySearch';

interface SearchModalProps {
  open: boolean;
  lang: UiLang;
  entries: DiaryEntry[];
  loadingAll?: boolean;
  isDemoMode?: boolean;
  currentYear: number;
  currentMonthIdx: number;
  currencyCode?: string;
  customCategories?: CustomCategory[];
  onClose: () => void;
  onJumpToEntry: (entry: DiaryEntry) => void;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function HighlightText({ text, tokens }: { text: string; tokens: string[] }) {
  const validTokens = tokens.filter((t) => t.length >= 2);
  if (validTokens.length === 0) return <>{text}</>;
  const pattern = new RegExp(`(${validTokens.map(escapeRegExp).join('|')})`, 'gi');
  const parts = text.split(pattern);
  const lowerSet = new Set(validTokens.map((t) => t.toLowerCase()));
  return (
    <>
      {parts.map((part, idx) =>
        lowerSet.has(part.toLowerCase()) ? (
          <mark
            key={idx}
            className="bg-amber-200/80 text-slate-900 rounded px-0.5 font-semibold"
          >
            {part}
          </mark>
        ) : (
          <span key={idx}>{part}</span>
        ),
      )}
    </>
  );
}

function formatParsedAmountLabel(
  aq: ParsedAmountQuery,
  currencyCode: string,
  lang: UiLang,
): string {
  const isEn = lang === 'en';
  const v = formatCurrency(aq.value, currencyCode);
  switch (aq.kind) {
    case 'gt':
      return isEn ? `Amount > ${v}` : `Nominal > ${v}`;
    case 'gte':
      return isEn ? `Amount ≥ ${v}` : `Nominal ≥ ${v}`;
    case 'lt':
      return isEn ? `Amount < ${v}` : `Nominal < ${v}`;
    case 'lte':
      return isEn ? `Amount ≤ ${v}` : `Nominal ≤ ${v}`;
    case 'range':
      return isEn
        ? `Amount ${v} – ${formatCurrency(aq.maxValue ?? aq.value, currencyCode)}`
        : `Nominal ${v} – ${formatCurrency(aq.maxValue ?? aq.value, currencyCode)}`;
    case 'exact':
      return isEn ? `Amount = ${v}` : `Nominal = ${v}`;
  }
}

const MAX_RENDERED_ITEMS = 120;

export function SearchModal({
  open,
  lang,
  entries,
  loadingAll = false,
  isDemoMode = false,
  currentYear,
  currentMonthIdx,
  currencyCode = DEFAULT_CURRENCY_CODE,
  customCategories = [],
  onClose,
  onJumpToEntry,
}: SearchModalProps) {
  const isEn = lang === 'en';
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | DiaryCategory>('all');
  const [period, setPeriod] = useState<SearchPeriodFilter>('all');
  const [amountType, setAmountType] = useState<SearchAmountTypeFilter>('all');

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => inputRef.current?.focus(), 20);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  const orderedCats = useMemo(
    () => getAllOrderedCategories(customCategories),
    [customCategories],
  );

  const result = useMemo(
    () =>
      searchEntriesAcrossMonths(entries, {
        query,
        category,
        period,
        amountType,
        currentYear,
        currentMonthIdx,
        lang,
        customCategories,
        currencyCode,
      }),
    [entries, query, category, period, amountType, currentYear, currentMonthIdx, lang, customCategories, currencyCode],
  );

  if (!open) return null;

  const hasActiveFilter =
    query.trim().length > 0 || category !== 'all' || period !== 'all' || amountType !== 'all';

  const quickChips = isEn
    ? ['coffee', '50.000', 'Prayer', '>50k', 'Spending']
    : ['kopi', '50.000', 'Ibadah', '>50k', 'Belanja'];

  const resetFilters = () => {
    setQuery('');
    setCategory('all');
    setPeriod('all');
    setAmountType('all');
    inputRef.current?.focus();
  };

  let renderedCount = 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-start justify-center p-3 sm:p-6 pt-8 sm:pt-16"
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'Search logs across months' : 'Cari catatan lintas bulan'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-[700px] max-h-[84vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Search Input Header */}
        <div className="px-4 py-3.5 border-b border-slate-200 flex items-center gap-3">
          {loadingAll ? (
            <Loader2 className="h-4.5 w-4.5 text-emerald-600 animate-spin shrink-0" />
          ) : (
            <Search className="h-4.5 w-4.5 text-slate-400 shrink-0" />
          )}
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isEn
                ? 'Search “coffee”, “50.000”, “>50k”, “Prayer”, or date…'
                : 'Cari “kopi”, “50.000”, “>50k”, “Ibadah”, atau tanggal…'
            }
            className="flex-1 text-sm sm:text-[15px] text-slate-900 placeholder:text-slate-400 focus:outline-none bg-transparent min-w-0"
          />
          {hasActiveFilter ? (
            <button
              type="button"
              onClick={resetFilters}
              className="text-[11px] font-semibold text-slate-500 hover:text-slate-900 px-2 py-1 rounded-md hover:bg-slate-100 cursor-pointer shrink-0"
            >
              {isEn ? 'Clear' : 'Reset'}
            </button>
          ) : null}
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close search' : 'Tutup pencarian'}
            className="h-8 w-8 rounded-lg inline-flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Filters Row */}
        <div className="px-4 py-2.5 border-b border-slate-100 bg-slate-50/80 flex items-center gap-2 flex-wrap">
          <select
            aria-label={isEn ? 'Filter category' : 'Filter kategori'}
            value={category}
            onChange={(e) => setCategory(e.target.value as 'all' | DiaryCategory)}
            className="h-8 px-2.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-600/25 cursor-pointer"
          >
            <option value="all">{isEn ? 'All Categories' : 'Semua Kategori'}</option>
            {orderedCats.map((catId) => (
              <option key={catId} value={catId}>
                {catLabel(catId, lang, customCategories)}
              </option>
            ))}
          </select>

          <select
            aria-label={isEn ? 'Filter period' : 'Filter periode'}
            value={period}
            onChange={(e) => setPeriod(e.target.value as SearchPeriodFilter)}
            className="h-8 px-2.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-600/25 cursor-pointer"
          >
            <option value="all">{isEn ? 'All Months' : 'Semua Bulan'}</option>
            <option value="this_month">{isEn ? 'This Month' : 'Bulan Ini'}</option>
            <option value="last_3_months">{isEn ? 'Last 3 Months' : '3 Bulan Terakhir'}</option>
            <option value="this_year">{isEn ? 'This Year' : 'Tahun Ini'}</option>
          </select>

          <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-200/70 border border-slate-200">
            {(
              [
                ['all', isEn ? 'All' : 'Semua'],
                ['expense', isEn ? 'Expense' : 'Keluar'],
                ['income', isEn ? 'Income' : 'Masuk'],
              ] as Array<[SearchAmountTypeFilter, string]>
            ).map(([val, lbl]) => (
              <button
                key={val}
                type="button"
                onClick={() => setAmountType(val)}
                className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  amountType === val
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          {result.parsedAmount ? (
            <span className="text-[11px] font-semibold px-2 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 tabular-nums">
              {formatParsedAmountLabel(result.parsedAmount, currencyCode, lang)}
            </span>
          ) : null}
        </div>

        {/* Summary Totals Bar */}
        <div className="px-4 py-2 border-b border-slate-200/80 flex items-center justify-between gap-3 flex-wrap text-[11.5px] text-slate-600 bg-white">
          <div className="font-semibold tabular-nums">
            {result.totalMatches}{' '}
            {isEn ? 'logs' : 'catatan'}
            {result.monthCount > 0
              ? isEn
                ? ` across ${result.monthCount} mo`
                : ` di ${result.monthCount} bulan`
              : ''}
            {isDemoMode ? (
              <span className="ml-1.5 font-normal text-slate-400">
                {isEn ? '(demo: 4 months)' : '(demo: 4 bulan)'}
              </span>
            ) : null}
          </div>
          <div className="flex items-center gap-3 tabular-nums">
            {result.totalExpense > 0 ? (
              <span>
                {isEn ? 'Expense: ' : 'Keluar: '}
                <strong className="text-amber-800">
                  {formatCurrency(result.totalExpense, currencyCode)}
                </strong>
              </span>
            ) : null}
            {result.totalIncome > 0 ? (
              <span>
                {isEn ? 'Income: ' : 'Masuk: '}
                <strong className="text-green-700">
                  +{formatCurrency(result.totalIncome, currencyCode)}
                </strong>
              </span>
            ) : null}
          </div>
        </div>

        {/* Scrollable Results List */}
        <div className="flex-1 overflow-y-auto">
          {!hasActiveFilter ? (
            <div className="px-4 pt-3.5 pb-2 border-b border-slate-100">
              <p className="text-[11px] font-semibold text-slate-500 mb-2">
                {isEn ? 'Try quick searches:' : 'Coba pencarian cepat:'}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {quickChips.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => {
                      setQuery(chip);
                      inputRef.current?.focus();
                    }}
                    className="px-2.5 py-1 rounded-full text-xs font-medium border border-slate-200 bg-slate-50 text-slate-700 hover:bg-emerald-50 hover:border-emerald-200 hover:text-emerald-800 transition-colors cursor-pointer"
                  >
                    {chip}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-slate-400 mt-2.5">
                {isEn
                  ? 'Supports text, category names (built-in & custom), amounts (50.000, 50k, >50k, 20k-50k), and dates.'
                  : 'Mendukung teks, nama kategori (bawaan & custom), nominal (50.000, 50k, >50k, 20k-50k), serta tanggal.'}
              </p>
            </div>
          ) : null}

          {result.groups.length === 0 ? (
            <div className="px-4 py-12 text-center">
              <Calendar className="h-8 w-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-700">
                {isEn ? 'No matching logs found' : 'Tidak ada catatan yang cocok'}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {isEn
                  ? 'Try another keyword, shorthand amount (e.g. >20k), or switch to All Months.'
                  : 'Coba kata kunci lain, format nominal (mis. >20k), atau pilih Semua Bulan.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {result.groups.map((group) => {
                if (renderedCount >= MAX_RENDERED_ITEMS) return null;
                const remainingBudget = MAX_RENDERED_ITEMS - renderedCount;
                const slice = group.entries.slice(0, remainingBudget);
                renderedCount += slice.length;

                return (
                  <div key={group.monthKey}>
                    <div className="sticky top-0 z-10 px-4 py-1.5 bg-slate-50 border-b border-slate-100 flex items-center justify-between text-[11px] font-bold text-slate-600">
                      <span>{group.monthTitle}</span>
                      <span className="tabular-nums text-slate-400">
                        {group.entries.length} {isEn ? 'logs' : 'catatan'}
                      </span>
                    </div>
                    <ul className="divide-y divide-slate-100">
                      {slice.map((item) => {
                        const meta = getCategoryMeta(item.category, customCategories);
                        const label = catLabel(item.category, lang, customCategories);
                        const amtType = getCategoryAmountType(item.category, customCategories);
                        const showAmt = amtType !== 'none' && item.amount > 0;
                        const isPlus = amtType === 'income' || item.category === 'tabungan';

                        return (
                          <li key={`${item.entry_date}::${String(item.id)}`}>
                            <button
                              type="button"
                              onClick={() => onJumpToEntry(item)}
                              className="w-full text-left px-4 py-2.5 hover:bg-emerald-50/50 transition-colors flex items-start gap-3 cursor-pointer group"
                            >
                              <span
                                className={`mt-1.5 h-2.5 w-2.5 rounded-full shrink-0 ${meta.dot}`}
                              />
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span
                                    className={`text-[10.5px] font-bold px-1.5 py-0.5 rounded ${meta.bg} ${meta.text}`}
                                  >
                                    <HighlightText text={label} tokens={result.highlightTokens} />
                                  </span>
                                  <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                                    {formatShortDate(item.entry_date, lang)} · {item.entry_time}
                                  </span>
                                  {!item.is_public ? (
                                    <Lock
                                      className="h-3 w-3 text-slate-400 shrink-0"
                                      aria-label={isEn ? 'Private' : 'Privat'}
                                    />
                                  ) : null}
                                </div>
                                <p className="text-[13px] text-slate-800 mt-1 leading-snug line-clamp-2">
                                  <HighlightText text={item.note} tokens={result.highlightTokens} />
                                </p>
                              </div>
                              <div className="flex flex-col items-end gap-1 shrink-0 pl-2">
                                {showAmt ? (
                                  <span
                                    className={`text-xs font-bold tabular-nums whitespace-nowrap ${
                                      isPlus ? 'text-green-700' : 'text-amber-800'
                                    }`}
                                  >
                                    {isPlus ? '+' : ''}
                                    {formatCurrency(item.amount, currencyCode)}
                                  </span>
                                ) : null}
                                <ArrowRight className="h-3.5 w-3.5 text-slate-300 group-hover:text-emerald-600 transition-colors" />
                              </div>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })}

              {result.totalMatches > MAX_RENDERED_ITEMS ? (
                <div className="px-4 py-3 text-center text-[11.5px] text-slate-500 bg-slate-50">
                  {isEn
                    ? `Showing first ${MAX_RENDERED_ITEMS} of ${result.totalMatches} results. Refine your search to narrow down.`
                    : `Menampilkan ${MAX_RENDERED_ITEMS} pertama dari ${result.totalMatches} hasil. Persempit kata kunci untuk hasil lebih spesifik.`}
                </div>
              ) : null}
            </div>
          )}
        </div>

        {/* Footer Hints */}
        <div className="px-4 py-2 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-2 text-[11px] text-slate-500">
          <span>
            {isEn ? 'Click a result to open that date' : 'Klik hasil untuk membuka tanggal tersebut'}
          </span>
          <span className="hidden sm:inline font-mono text-slate-400">
            Ctrl/⌘ K · Esc
          </span>
        </div>
      </div>
    </div>
  );
}
