import { useMemo, useState } from 'react';
import {
  Calendar,
  ChevronDown,
  ChevronUp,
  Minus,
  PieChart,
  Share2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import type { CustomCategory, DiaryEntry, UiLang } from '../types';
import { DEFAULT_CURRENCY_CODE, formatCurrency } from '../utils/diaryHelpers';
import {
  buildInsightShareText,
  computeMoneyInsight,
  formatDeltaSentence,
  formatTopCategorySentence,
  formatTopDaySentence,
  isEndOfMonthDate,
  isEndOfWeekDate,
  type InsightPeriod,
  type MetricDelta,
  type PeriodMoneyInsight,
} from '../utils/moneyInsights';

interface MoneyInsightsMiniProps {
  year: number;
  monthIdx: number;
  selectedDate: string;
  lang: UiLang;
  entries: DiaryEntry[];
  prevMonthEntries: DiaryEntry[];
  currencyCode?: string;
  customCategories?: CustomCategory[];
  collapsible?: boolean;
  defaultCollapsed?: boolean;
  className?: string;
  onSelectDate?: (dateKey: string) => void;
  onShareInsight?: (title: string, text: string) => void;
}

function DeltaIcon({ delta }: { delta: MetricDelta }) {
  if (delta.direction === 'up' || delta.direction === 'new') {
    return <TrendingUp className="h-3.5 w-3.5 shrink-0" />;
  }
  if (delta.direction === 'down') {
    return <TrendingDown className="h-3.5 w-3.5 shrink-0" />;
  }
  return <Minus className="h-3.5 w-3.5 shrink-0" />;
}

function deltaToneClass(metric: 'expense' | 'income', delta: MetricDelta): string {
  if (delta.direction === 'empty' || delta.direction === 'flat') {
    return 'text-slate-600 bg-slate-100';
  }
  if (metric === 'expense') {
    if (delta.direction === 'down') return 'text-emerald-700 bg-emerald-50';
    if (delta.direction === 'up') return 'text-rose-700 bg-rose-50';
    return 'text-amber-800 bg-amber-50';
  }
  // income
  if (delta.direction === 'up' || delta.direction === 'new') return 'text-emerald-700 bg-emerald-50';
  return 'text-amber-800 bg-amber-50';
}

function deltaBadgeText(delta: MetricDelta, lang: UiLang): string {
  if (delta.direction === 'empty') return '—';
  if (delta.direction === 'flat') return '0%';
  if (delta.direction === 'new') return lang === 'en' ? 'New' : 'Baru';
  return `${delta.direction === 'up' ? '+' : '-'}${delta.percent}%`;
}

export function MoneyInsightsMini({
  year,
  monthIdx,
  selectedDate,
  lang,
  entries,
  prevMonthEntries,
  currencyCode = DEFAULT_CURRENCY_CODE,
  customCategories = [],
  collapsible = false,
  defaultCollapsed = false,
  className = 'mb-5',
  onSelectDate,
  onShareInsight,
}: MoneyInsightsMiniProps) {
  const isEn = lang === 'en';
  const [expanded, setExpanded] = useState(!defaultCollapsed);
  const [period, setPeriod] = useState<InsightPeriod>(() => {
    const today = new Date();
    const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    if (isEndOfMonthDate(todayKey)) return 'month';
    if (isEndOfWeekDate(todayKey)) return 'week';
    return 'week';
  });

  const weekInsight: PeriodMoneyInsight = useMemo(
    () =>
      computeMoneyInsight({
        period: 'week',
        year,
        monthIdx,
        selectedDate,
        entries,
        prevMonthEntries,
        lang,
        customCategories,
      }),
    [year, monthIdx, selectedDate, entries, prevMonthEntries, lang, customCategories],
  );

  const monthInsight: PeriodMoneyInsight = useMemo(
    () =>
      computeMoneyInsight({
        period: 'month',
        year,
        monthIdx,
        selectedDate,
        entries,
        prevMonthEntries,
        lang,
        customCategories,
      }),
    [year, monthIdx, selectedDate, entries, prevMonthEntries, lang, customCategories],
  );

  const hasWeekAmounts = weekInsight.expenseEntryCount > 0 || weekInsight.incomeEntryCount > 0;
  const hasMonthAmounts = monthInsight.expenseEntryCount > 0 || monthInsight.incomeEntryCount > 0;
  const insight = period === 'week' ? weekInsight : monthInsight;
  const hasActiveAmounts = period === 'week' ? hasWeekAmounts : hasMonthAmounts;

  if (!hasWeekAmounts && !hasMonthAmounts) {
    return null;
  }

  const compactSummaryText = [
    formatDeltaSentence('expense', insight.expense, period, lang, currencyCode).replace(/\.$/, ''),
    insight.topSpendDay
      ? isEn
        ? `Peak: ${insight.topSpendDay.weekdayLabel}, ${insight.topSpendDay.shortDateLabel}`
        : `Puncak: ${insight.topSpendDay.weekdayLabel}, ${insight.topSpendDay.shortDateLabel}`
      : '',
  ]
    .filter(Boolean)
    .join(' · ');

  const handleShare = () => {
    if (!onShareInsight) return;
    const title =
      period === 'week'
        ? isEn
          ? `Share Weekly Insights (${insight.rangeLabel})`
          : `Bagikan Insight Mingguan (${insight.rangeLabel})`
        : isEn
          ? `Share Monthly Insights (${insight.rangeLabel})`
          : `Bagikan Insight Bulanan (${insight.rangeLabel})`;
    onShareInsight(title, buildInsightShareText(insight, lang, currencyCode));
  };

  return (
    <section
      className={`bg-white border border-slate-200 rounded-[14px] overflow-hidden ${className}`}
      aria-label="Money Insights Mini"
    >
      {/* Header Bar */}
      <div
        className={`px-4 py-3 flex items-center justify-between gap-3 flex-wrap bg-slate-50/60 ${
          !collapsible || expanded ? 'border-b border-slate-200/80' : ''
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div className="h-7 w-7 rounded-lg bg-emerald-50 border border-emerald-200/80 text-emerald-700 inline-flex items-center justify-center shrink-0">
            <TrendingUp className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-[13.5px] font-bold text-slate-900 leading-none">
                Money Insights Mini
              </h2>
              {insight.isPeriodEnd && insight.periodEndLabel ? (
                <span className="text-[11px] font-semibold text-emerald-700">
                  · {isEn ? `${insight.periodEndLabel} Recap` : `Rekap ${insight.periodEndLabel}`}
                </span>
              ) : null}
            </div>
            {collapsible && !expanded ? (
              <p className="text-[11.5px] text-slate-600 mt-1 truncate tabular-nums">
                {compactSummaryText}
              </p>
            ) : (
              <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
                {insight.rangeLabel} ·{' '}
                {isEn ? `vs ${insight.prevRangeLabel}` : `dibanding ${insight.prevRangeLabel}`}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!collapsible || expanded ? (
            <>
              <div
                className="inline-flex items-center p-0.5 rounded-lg bg-slate-200/70 border border-slate-200"
                role="tablist"
                aria-label={isEn ? 'Insight period' : 'Periode insight'}
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={period === 'week'}
                  onClick={() => setPeriod('week')}
                  className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    period === 'week'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {isEn ? 'Weekly' : 'Mingguan'}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={period === 'month'}
                  onClick={() => setPeriod('month')}
                  className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    period === 'month'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {isEn ? 'Monthly' : 'Bulanan'}
                </button>
              </div>

              {onShareInsight && hasActiveAmounts ? (
                <button
                  type="button"
                  onClick={handleShare}
                  title={isEn ? 'Share insights' : 'Bagikan insight'}
                  aria-label={isEn ? 'Share insights' : 'Bagikan insight'}
                  className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg border border-slate-300 bg-white text-[11px] font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Share2 className="h-3 w-3 shrink-0" />
                  <span className="hidden sm:inline">{isEn ? 'Share' : 'Bagikan'}</span>
                </button>
              ) : null}
            </>
          ) : null}

          {collapsible ? (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              aria-expanded={expanded}
              className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg border border-slate-300 bg-white text-[11px] font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>
                {expanded
                  ? isEn
                    ? 'Hide details'
                    : 'Tutup rincian'
                  : isEn
                    ? 'View details'
                    : 'Lihat rincian'}
              </span>
              {expanded ? (
                <ChevronUp className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5 shrink-0" />
              )}
            </button>
          ) : null}
        </div>
      </div>

      {/* 3 Compact Insight Columns (rendered when expanded and active period has >=1 monetary entry) */}
      {collapsible && !expanded ? null : !hasActiveAmounts ? (
        <div className="px-4 py-2.5 text-xs text-slate-500">
          {period === 'week'
            ? isEn
              ? 'No entries with amounts this week yet — switch to Monthly to view your summary.'
              : 'Belum ada entri bernominal pada minggu ini — buka Bulanan untuk melihat ringkasan.'
            : isEn
              ? 'No entries with amounts this month yet — switch to Weekly to view your summary.'
              : 'Belum ada entri bernominal pada bulan ini — buka Mingguan untuk melihat ringkasan.'}
        </div>
      ) : (
      <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200/80">
        {/* Column 1: Expense & Income % vs previous week/month */}
        <div className="p-3.5 sm:px-4 space-y-2.5 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-slate-500">
                {isEn ? 'Expense Trend' : 'Tren Pengeluaran'}
              </div>
              <p className="text-[12.5px] font-semibold text-slate-900 leading-snug mt-0.5">
                {formatDeltaSentence('expense', insight.expense, period, lang, currencyCode)}
              </p>
              <div className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                {formatCurrency(insight.expense.current, currencyCode)}
                {' · '}
                {isEn ? 'prev ' : 'lalu '}
                {formatCurrency(insight.expense.previous, currencyCode)}
              </div>
            </div>
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold tabular-nums shrink-0 ${deltaToneClass('expense', insight.expense)}`}
            >
              <DeltaIcon delta={insight.expense} />
              {deltaBadgeText(insight.expense, lang)}
            </span>
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-slate-500">
                {isEn ? 'Income Trend' : 'Tren Pemasukan'}
              </div>
              <p className="text-[12.5px] font-semibold text-slate-900 leading-snug mt-0.5">
                {formatDeltaSentence('income', insight.income, period, lang, currencyCode)}
              </p>
              <div className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                {formatCurrency(insight.income.current, currencyCode)}
                {' · '}
                {isEn ? 'prev ' : 'lalu '}
                {formatCurrency(insight.income.previous, currencyCode)}
              </div>
            </div>
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold tabular-nums shrink-0 ${deltaToneClass('income', insight.income)}`}
            >
              <DeltaIcon delta={insight.income} />
              {deltaBadgeText(insight.income, lang)}
            </span>
          </div>
        </div>

        {/* Column 2: Highest Spending Day */}
        <div className="p-3.5 sm:px-4 flex flex-col justify-between gap-2 min-w-0">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 mb-1">
              <Calendar className="h-3.5 w-3.5 text-amber-600 shrink-0" />
              <span>{isEn ? 'Peak Spending Day' : 'Hari Paling Boros'}</span>
            </div>
            <p className="text-[13.5px] font-bold text-slate-900 leading-snug">
              {formatTopDaySentence(insight.topSpendDay, period, lang)}
            </p>
            {insight.topSpendDay ? (
              <div className="mt-1.5 flex items-baseline gap-2 flex-wrap">
                <span className="text-[18px] font-extrabold tracking-tight text-amber-800 tabular-nums">
                  {formatCurrency(insight.topSpendDay.amount, currencyCode)}
                </span>
                {insight.expense.current > 0 ? (
                  <span className="text-[11px] font-medium text-slate-500 tabular-nums">
                    ({Math.round((insight.topSpendDay.amount / insight.expense.current) * 100)}%{' '}
                    {isEn ? 'of period' : 'dari total'})
                  </span>
                ) : null}
              </div>
            ) : null}
          </div>

          {insight.topSpendDay && onSelectDate ? (
            <button
              type="button"
              onClick={() => onSelectDate(insight.topSpendDay!.dateKey)}
              className="self-start text-[11.5px] font-semibold text-emerald-700 hover:text-emerald-800 hover:underline cursor-pointer"
            >
              {isEn
                ? `Inspect ${insight.topSpendDay.shortDateLabel} →`
                : `Lihat catatan ${insight.topSpendDay.shortDateLabel} →`}
            </button>
          ) : (
            <p className="text-[11px] text-slate-400">
              {isEn
                ? `${insight.expenseEntryCount} expense logs in this period`
                : `${insight.expenseEntryCount} catatan pengeluaran pada periode ini`}
            </p>
          )}
        </div>

        {/* Column 3: Top Expense Category */}
        <div className="p-3.5 sm:px-4 flex flex-col justify-between gap-2.5 min-w-0">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 mb-1">
              <PieChart className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
              <span>{isEn ? 'Largest Expense' : 'Pengeluaran Terbesar'}</span>
            </div>
            <p className="text-[13.5px] font-bold text-slate-900 leading-snug">
              {formatTopCategorySentence(insight.topCategory, lang)}
            </p>
            {insight.topCategory ? (
              <div className="mt-1 text-[12px] font-semibold text-slate-600 tabular-nums">
                {formatCurrency(insight.topCategory.amount, currencyCode)}
                {' · '}
                {insight.topCategory.percent}%
              </div>
            ) : null}
          </div>

          {insight.topCategories.length > 0 ? (
            <div className="space-y-1.5">
              {/* Proportional mini bar */}
              <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden flex gap-0.5">
                {insight.topCategories.map((cat) => (
                  <div
                    key={cat.category}
                    className={`h-full ${cat.dot} first:rounded-l-full last:rounded-r-full`}
                    style={{ width: `${Math.max(cat.percent, 4)}%` }}
                    title={`${cat.label}: ${formatCurrency(cat.amount, currencyCode)} (${cat.percent}%)`}
                  />
                ))}
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-1">
                {insight.topCategories.slice(0, 3).map((cat) => (
                  <span
                    key={cat.category}
                    className="inline-flex items-center gap-1 text-[11px] text-slate-600 tabular-nums"
                  >
                    <span className={`h-2 w-2 rounded-full shrink-0 ${cat.dot}`} />
                    <span className="truncate max-w-[96px]">{cat.label}</span>
                    <span className="font-semibold text-slate-800">{cat.percent}%</span>
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-[11px] text-slate-400">
              {isEn
                ? 'Log expenses with amounts to see category breakdown.'
                : 'Tambahkan nominal pengeluaran untuk melihat komposisi kategori.'}
            </p>
          )}
        </div>
      </div>
      )}
    </section>
  );
}
