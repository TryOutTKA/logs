import { ChevronLeft, ChevronRight, SlidersHorizontal } from 'lucide-react';
import type {
  CustomCategory,
  DiaryCategory,
  DiaryEntry,
  PublicDaySummary,
  UiLang,
} from '../types';
import {
  catLabel,
  DEFAULT_CURRENCY_CODE,
  DEFAULT_ENABLED_CATEGORIES,
  formatCurrencyCompact,
  formatLongDate,
  getAllOrderedCategories,
  getCategoryAmountType,
  getCategoryMeta,
  getMonthTitle,
  getWeekdayHeaders,
  makeDateKey,
} from '../utils/diaryHelpers';

interface CalendarGridProps {
  year: number;
  monthIdx: number;
  selectedDate: string;
  filterCat: 'all' | DiaryCategory;
  lang: UiLang;
  entries?: DiaryEntry[];
  summaries?: PublicDaySummary[];
  enabledCategories?: DiaryCategory[];
  customCategories?: CustomCategory[];
  currencyCode?: string;
  hideAmounts?: boolean;
  hideMenstrual?: boolean;
  hiddenCategories?: DiaryCategory[];
  sourceNote?: string;
  onSelectDate: (dk: string) => void;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onToday: () => void;
  onFilterChange: (cat: 'all' | DiaryCategory) => void;
  onManageCategories?: () => void;
}

export function CalendarGrid({
  year,
  monthIdx,
  selectedDate,
  filterCat,
  lang,
  entries = [],
  summaries,
  enabledCategories,
  customCategories = [],
  currencyCode = DEFAULT_CURRENCY_CODE,
  hideAmounts = false,
  hideMenstrual = false,
  hiddenCategories,
  sourceNote,
  onSelectDate,
  onPrevMonth,
  onNextMonth,
  onToday,
  onFilterChange,
  onManageCategories,
}: CalendarGridProps) {
  const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
  const firstWeekday = new Date(year, monthIdx, 1).getDay();
  const leadBlanks = firstWeekday === 0 ? 6 : firstWeekday - 1;
  const totalCells = leadBlanks + daysInMonth;
  const trailBlanks = (7 - (totalCells % 7)) % 7;

  const presentCats = new Set<DiaryCategory>();
  if (summaries) {
    for (const s of summaries) {
      for (const c of s.categories) presentCats.add(c);
    }
  } else {
    for (const e of entries) presentCats.add(e.category);
  }
  const hiddenSet = new Set<DiaryCategory>(hiddenCategories || []);
  if (hideMenstrual) hiddenSet.add('menstrual');

  const baseCats = enabledCategories?.length ? enabledCategories : DEFAULT_ENABLED_CATEGORIES;
  const baseSet = new Set(baseCats);
  const orderedKnown = getAllOrderedCategories(customCategories);
  const unknownPresent = Array.from(presentCats).filter((c) => !orderedKnown.includes(c));
  const combinedCats = [...orderedKnown, ...unknownPresent].filter(
    (c) => baseSet.has(c) || presentCats.has(c),
  );
  const visibleCats = hiddenSet.size > 0 ? combinedCats.filter((c) => !hiddenSet.has(c)) : combinedCats;

  const summaryMap = new Map<string, PublicDaySummary>();
  if (summaries) {
    for (const s of summaries) {
      summaryMap.set(s.date, s);
    }
  } else {
    for (const it of entries) {
      if (hiddenSet.has(it.category)) continue;
      if (filterCat !== 'all' && it.category !== filterCat) continue;
      let agg = summaryMap.get(it.entry_date);
      if (!agg) {
        agg = {
          date: it.entry_date,
          count: 0,
          categories: [],
          spend: 0,
          income: 0,
          first_time: it.entry_time,
          last_time: it.entry_time,
        };
        summaryMap.set(it.entry_date, agg);
      }
      agg.count += 1;
      if (!agg.categories.includes(it.category)) agg.categories.push(it.category);
      if (!hideAmounts) {
        const amtType = getCategoryAmountType(it.category, customCategories);
        if (amtType === 'income') agg.income += it.amount || 0;
        else if (amtType === 'expense') agg.spend += it.amount || 0;
      }
      if (it.entry_time < agg.first_time) agg.first_time = it.entry_time;
      if (it.entry_time > agg.last_time) agg.last_time = it.entry_time;
    }
  }

  const todayKey = (() => {
    const now = new Date();
    return makeDateKey(now.getFullYear(), now.getMonth(), now.getDate());
  })();

  const weekdays = getWeekdayHeaders(lang);

  return (
    <div
      className="bg-white border border-slate-200 rounded-[14px] overflow-hidden min-w-0"
      aria-label={lang === 'en' ? '31-day calendar' : 'Kalender 31 hari'}
    >
      {/* Header & Filter Bar */}
      <div className="p-3.5 sm:p-4 border-b border-slate-200 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2.5 flex-wrap">
          <div className="inline-flex items-center gap-2">
            <button
              type="button"
              onClick={onPrevMonth}
              aria-label={lang === 'en' ? 'Previous month' : 'Bulan sebelumnya'}
              className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <h2 className="text-[16px] sm:text-[17px] font-bold tracking-tight text-slate-900 min-w-[144px] text-center whitespace-nowrap">
              {getMonthTitle(year, monthIdx, lang)}
            </h2>
            <button
              type="button"
              onClick={onNextMonth}
              aria-label={lang === 'en' ? 'Next month' : 'Bulan berikutnya'}
              className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onToday}
              className="ml-1 px-2.5 h-8 text-xs font-semibold rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {lang === 'en' ? 'Today' : 'Hari Ini'}
            </button>
          </div>
          <span className="hidden sm:inline text-xs font-medium text-slate-500">
            {lang === 'en'
              ? 'Click any date to open logs & timestamps'
              : 'Klik tanggal untuk membuka catatan & jam:menit'}
          </span>
        </div>

        {/* Category Filter Buttons */}
        <div
          className="flex gap-1.5 flex-nowrap overflow-x-auto sm:flex-wrap no-scrollbar pb-0.5"
          role="group"
          aria-label={lang === 'en' ? 'Category filters' : 'Filter kategori'}
        >
          <button
            type="button"
            onClick={() => onFilterChange('all')}
            className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              filterCat === 'all'
                ? 'bg-slate-900 border-slate-900 text-white'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {lang === 'en' ? 'All' : 'Semua'}
          </button>
          {visibleCats.map((cat) => {
            const active = filterCat === cat;
            const meta = getCategoryMeta(cat, customCategories);
            return (
              <button
                key={cat}
                type="button"
                onClick={() => onFilterChange(cat)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-slate-900 border-slate-900 text-white'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`h-1.5 w-1.5 rounded-full shrink-0 ${meta.dot} ${
                    active ? 'ring-1 ring-white/70' : ''
                  }`}
                />
                {catLabel(cat, lang, customCategories)}
              </button>
            );
          })}
          {onManageCategories ? (
            <button
              type="button"
              onClick={onManageCategories}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-dashed border-slate-300 bg-slate-50 text-slate-700 hover:bg-emerald-50 hover:border-emerald-300 hover:text-emerald-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <SlidersHorizontal className="h-3 w-3" />
              {lang === 'en' ? 'Categories' : 'Atur'}
            </button>
          ) : null}
        </div>
      </div>

      {/* Weekday Row */}
      <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50" aria-hidden="true">
        {weekdays.map((wd) => (
          <div
            key={wd}
            className="text-center text-[11px] font-semibold text-slate-500 py-2 px-1 tracking-wide"
          >
            {wd}
          </div>
        ))}
      </div>

      {/* Calendar Cells */}
      <div className="grid grid-cols-7">
        {Array.from({ length: leadBlanks }).map((_, i) => (
          <div
            key={`lead-${i}`}
            aria-hidden="true"
            className="min-h-[54px] sm:min-h-[92px] bg-slate-50/60 border-r border-b border-slate-200"
          />
        ))}

        {Array.from({ length: daysInMonth }).map((_, idx) => {
          const d = idx + 1;
          const dk = makeDateKey(year, monthIdx, d);
          const rawAgg = summaryMap.get(dk);
          const agg =
            rawAgg && summaries && filterCat !== 'all'
              ? rawAgg.categories.includes(filterCat)
                ? rawAgg
                : undefined
              : rawAgg;
          const isSelected = dk === selectedDate;
          const isToday = dk === todayKey;
          const hasMenstrual = Boolean(agg?.categories.includes('menstrual'));
          const isDimmed = filterCat !== 'all' && !agg;
          const timeRange =
            agg && agg.count > 0 ? `${agg.first_time}–${agg.last_time}` : '';

          const orderedDots = agg
            ? visibleCats.filter((c) => agg.categories.includes(c))
            : [];

          return (
            <button
              key={dk}
              type="button"
              onClick={() => onSelectDate(dk)}
              aria-label={`${formatLongDate(dk, lang)}, ${agg?.count || 0} ${
                lang === 'en' ? 'entries' : 'catatan'
              }`}
              className={`group text-left min-h-[54px] sm:min-h-[92px] p-1.5 sm:p-2 border-r border-b border-slate-200 flex flex-col justify-between gap-1 min-w-0 transition-colors cursor-pointer relative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-600 ${
                isSelected
                  ? 'bg-emerald-50 ring-2 ring-inset ring-emerald-600 z-10'
                  : hasMenstrual
                    ? 'bg-rose-50/50 hover:bg-rose-50/80'
                    : 'bg-white hover:bg-slate-50'
              } ${isDimmed ? 'opacity-40' : ''}`}
            >
              <div className="flex items-center justify-between gap-1 w-full">
                <span
                  className={`text-xs sm:text-[13.5px] font-bold tabular-nums leading-none ${
                    isSelected
                      ? 'text-emerald-800'
                      : isToday
                        ? 'text-emerald-700 underline decoration-2 underline-offset-2'
                        : 'text-slate-900'
                  }`}
                >
                  {d}
                </span>
                {agg && agg.count > 0 ? (
                  <span
                    className={`hidden sm:inline text-[10.5px] font-semibold tabular-nums ${
                      isSelected ? 'text-emerald-800' : 'text-slate-500'
                    }`}
                  >
                    {agg.count}
                  </span>
                ) : null}
              </div>

              <div className="hidden sm:block text-[10px] font-mono text-slate-500 tabular-nums truncate w-full min-h-[14px]">
                {timeRange || '\u00A0'}
              </div>

              <div className="flex flex-col gap-0.5 w-full min-w-0">
                <div className="flex items-center gap-0.5 sm:gap-1 flex-wrap min-h-[8px]">
                  {orderedDots.map((c) => (
                    <span
                      key={c}
                      title={catLabel(c, lang, customCategories)}
                      className={`h-[5.5px] w-[5.5px] sm:h-[6.5px] sm:w-[6.5px] rounded-full shrink-0 ${getCategoryMeta(c, customCategories).dot}`}
                    />
                  ))}
                </div>
                {!hideAmounts && agg && (agg.spend > 0 || agg.income > 0) ? (
                  <div className="hidden sm:flex items-center justify-between gap-1 font-mono text-[10px] font-semibold tabular-nums">
                    <span className="text-amber-800 truncate">
                      {agg.spend > 0 ? `-${formatCurrencyCompact(agg.spend, currencyCode, lang)}` : ''}
                    </span>
                    <span className="text-green-700 truncate">
                      {agg.income > 0 ? `+${formatCurrencyCompact(agg.income, currencyCode, lang)}` : ''}
                    </span>
                  </div>
                ) : null}
              </div>
            </button>
          );
        })}

        {Array.from({ length: trailBlanks }).map((_, i) => (
          <div
            key={`trail-${i}`}
            aria-hidden="true"
            className="min-h-[54px] sm:min-h-[92px] bg-slate-50/60 border-r border-b border-slate-200"
          />
        ))}
      </div>

      {/* Footer Legend */}
      <div className="px-3.5 sm:px-4 py-2.5 bg-slate-50 flex items-center justify-between gap-2 flex-wrap text-xs text-slate-500">
        <div className="flex items-center gap-x-3 gap-y-1 flex-wrap">
          {visibleCats.map((cat) => (
            <span key={cat} className="inline-flex items-center gap-1.5 font-medium text-slate-600">
              <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${getCategoryMeta(cat, customCategories).dot}`} />
              {catLabel(cat, lang, customCategories)}
            </span>
          ))}
        </div>
        {sourceNote ? <span className="text-[11.5px] text-slate-500">{sourceNote}</span> : null}
      </div>
    </div>
  );
}
