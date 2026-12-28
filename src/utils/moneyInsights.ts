import type { CustomCategory, DiaryCategory, DiaryEntry, UiLang } from '../types';
import {
  catLabel,
  formatCurrency,
  formatDayMonth,
  getCategoryAmountType,
  getCategoryMeta,
  getMonthTitle,
  pad2,
} from './diaryHelpers';

export type InsightPeriod = 'week' | 'month';

export interface MetricDelta {
  current: number;
  previous: number;
  diff: number;
  /** Percentage change vs previous period, or null when previous === 0 and current > 0 */
  percent: number | null;
  direction: 'up' | 'down' | 'flat' | 'new' | 'empty';
}

export interface CategoryBreakdownItem {
  category: DiaryCategory;
  label: string;
  amount: number;
  percent: number;
  dot: string;
  text: string;
  bg: string;
}

export interface TopSpendDay {
  dateKey: string;
  weekdayLabel: string;
  shortDateLabel: string;
  amount: number;
}

export interface PeriodMoneyInsight {
  period: InsightPeriod;
  rangeLabel: string;
  prevRangeLabel: string;
  expense: MetricDelta;
  income: MetricDelta;
  topSpendDay: TopSpendDay | null;
  topCategory: CategoryBreakdownItem | null;
  topCategories: CategoryBreakdownItem[];
  expenseEntryCount: number;
  incomeEntryCount: number;
  isPeriodEnd: boolean;
  periodEndLabel: string | null;
}

const WEEKDAYS_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const WEEKDAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function getPrevMonthYear(year: number, monthIdx: number): { year: number; monthIdx: number } {
  if (monthIdx === 0) return { year: year - 1, monthIdx: 11 };
  return { year, monthIdx: monthIdx - 1 };
}

function parseDateKey(dateKey: string): Date {
  const [ys, ms, ds] = dateKey.split('-');
  return new Date(Number(ys), Number(ms) - 1, Number(ds));
}

function toDateKey(dt: Date): string {
  return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`;
}

function addDays(dt: Date, days: number): Date {
  const next = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate() + days);
  return next;
}

/** Returns Monday-to-Sunday bounds containing dateKey */
function getWeekBounds(dateKey: string): { startKey: string; endKey: string; prevStartKey: string; prevEndKey: string } {
  const dt = parseDateKey(dateKey);
  const dow = dt.getDay(); // 0=Sun, 1=Mon...6=Sat
  const offsetFromMon = dow === 0 ? -6 : 1 - dow;
  const mon = addDays(dt, offsetFromMon);
  const sun = addDays(mon, 6);
  const prevMon = addDays(mon, -7);
  const prevSun = addDays(mon, -1);
  return {
    startKey: toDateKey(mon),
    endKey: toDateKey(sun),
    prevStartKey: toDateKey(prevMon),
    prevEndKey: toDateKey(prevSun),
  };
}

function computeDelta(current: number, previous: number): MetricDelta {
  const cur = Math.max(0, Number(current) || 0);
  const prev = Math.max(0, Number(previous) || 0);
  const diff = cur - prev;

  if (cur === 0 && prev === 0) {
    return { current: 0, previous: 0, diff: 0, percent: 0, direction: 'empty' };
  }
  if (prev === 0 && cur > 0) {
    return { current: cur, previous: 0, diff, percent: null, direction: 'new' };
  }
  const pct = Math.round(((cur - prev) / prev) * 100);
  if (pct === 0) {
    return { current: cur, previous: prev, diff, percent: 0, direction: 'flat' };
  }
  return {
    current: cur,
    previous: prev,
    diff,
    percent: Math.abs(pct),
    direction: pct > 0 ? 'up' : 'down',
  };
}

export function dedupeEntries(lists: DiaryEntry[][]): DiaryEntry[] {
  const seen = new Set<string>();
  const out: DiaryEntry[] = [];
  for (const list of lists) {
    for (const item of list) {
      const key = `${item.entry_date}::${String(item.id)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(item);
    }
  }
  return out;
}

export function isEndOfWeekDate(dateKey: string): boolean {
  const dow = parseDateKey(dateKey).getDay();
  return dow === 0 || dow === 6; // Saturday or Sunday
}

export function isEndOfMonthDate(dateKey: string): boolean {
  const dt = parseDateKey(dateKey);
  const daysInMonth = new Date(dt.getFullYear(), dt.getMonth() + 1, 0).getDate();
  return dt.getDate() >= daysInMonth - 2; // Last 3 days of the month
}

export function computeMoneyInsight(params: {
  period: InsightPeriod;
  year: number;
  monthIdx: number;
  selectedDate: string;
  entries: DiaryEntry[];
  prevMonthEntries: DiaryEntry[];
  lang: UiLang;
  customCategories?: CustomCategory[];
}): PeriodMoneyInsight {
  const { period, year, monthIdx, selectedDate, entries, prevMonthEntries, lang, customCategories = [] } = params;
  const isEn = lang === 'en';
  const combined = dedupeEntries([prevMonthEntries, entries]);

  let currentList: DiaryEntry[];
  let prevList: DiaryEntry[];
  let rangeLabel: string;
  let prevRangeLabel: string;
  let isPeriodEnd = false;
  let periodEndLabel: string | null = null;

  if (period === 'week') {
    const anchor = selectedDate || `${year}-${pad2(monthIdx + 1)}-01`;
    const bounds = getWeekBounds(anchor);
    currentList = combined.filter(
      (e) => e.entry_date >= bounds.startKey && e.entry_date <= bounds.endKey,
    );
    prevList = combined.filter(
      (e) => e.entry_date >= bounds.prevStartKey && e.entry_date <= bounds.prevEndKey,
    );
    rangeLabel = `${formatDayMonth(bounds.startKey, lang)} – ${formatDayMonth(bounds.endKey, lang)}`;
    prevRangeLabel = `${formatDayMonth(bounds.prevStartKey, lang)} – ${formatDayMonth(bounds.prevEndKey, lang)}`;
    if (isEndOfWeekDate(anchor)) {
      isPeriodEnd = true;
      periodEndLabel = isEn ? 'End of Week' : 'Akhir Minggu';
    }
  } else {
    const currPrefix = `${year}-${pad2(monthIdx + 1)}-`;
    const prev = getPrevMonthYear(year, monthIdx);
    const prevPrefix = `${prev.year}-${pad2(prev.monthIdx + 1)}-`;
    currentList = combined.filter((e) => e.entry_date.startsWith(currPrefix));
    prevList = combined.filter((e) => e.entry_date.startsWith(prevPrefix));
    rangeLabel = getMonthTitle(year, monthIdx, lang);
    prevRangeLabel = getMonthTitle(prev.year, prev.monthIdx, lang);
    const todayKey = toDateKey(new Date());
    const anchorInMonth =
      selectedDate && selectedDate.startsWith(currPrefix)
        ? selectedDate
        : todayKey.startsWith(currPrefix)
          ? todayKey
          : '';
    if (anchorInMonth && isEndOfMonthDate(anchorInMonth)) {
      isPeriodEnd = true;
      periodEndLabel = isEn ? 'End of Month' : 'Akhir Bulan';
    }
  }

  let currExpense = 0;
  let currIncome = 0;
  let expenseEntryCount = 0;
  let incomeEntryCount = 0;
  const byDay = new Map<string, number>();
  const byCat = new Map<DiaryCategory, number>();

  for (const item of currentList) {
    const amt = Number(item.amount) || 0;
    if (amt <= 0) continue;
    const type = getCategoryAmountType(item.category, customCategories);
    if (type === 'income') {
      currIncome += amt;
      incomeEntryCount += 1;
    } else if (type === 'expense') {
      currExpense += amt;
      expenseEntryCount += 1;
      byDay.set(item.entry_date, (byDay.get(item.entry_date) || 0) + amt);
      byCat.set(item.category, (byCat.get(item.category) || 0) + amt);
    }
  }

  let prevExpense = 0;
  let prevIncome = 0;
  for (const item of prevList) {
    const amt = Number(item.amount) || 0;
    if (amt <= 0) continue;
    const type = getCategoryAmountType(item.category, customCategories);
    if (type === 'income') prevIncome += amt;
    else if (type === 'expense') prevExpense += amt;
  }

  let topSpendDay: TopSpendDay | null = null;
  for (const [dateKey, amount] of byDay.entries()) {
    if (!topSpendDay || amount > topSpendDay.amount || (amount === topSpendDay.amount && dateKey > topSpendDay.dateKey)) {
      const dow = parseDateKey(dateKey).getDay();
      topSpendDay = {
        dateKey,
        weekdayLabel: isEn ? WEEKDAYS_EN[dow] : WEEKDAYS_ID[dow],
        shortDateLabel: formatDayMonth(dateKey, lang),
        amount,
      };
    }
  }

  const topCategories: CategoryBreakdownItem[] = Array.from(byCat.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([category, amount]) => {
      const meta = getCategoryMeta(category, customCategories);
      const percent = currExpense > 0 ? Math.round((amount / currExpense) * 100) : 0;
      return {
        category,
        label: catLabel(category, lang, customCategories),
        amount,
        percent,
        dot: meta.dot,
        text: meta.text,
        bg: meta.bg,
      };
    });

  return {
    period,
    rangeLabel,
    prevRangeLabel,
    expense: computeDelta(currExpense, prevExpense),
    income: computeDelta(currIncome, prevIncome),
    topSpendDay,
    topCategory: topCategories[0] || null,
    topCategories,
    expenseEntryCount,
    incomeEntryCount,
    isPeriodEnd,
    periodEndLabel,
  };
}

export function formatDeltaSentence(
  metric: 'expense' | 'income',
  delta: MetricDelta,
  period: InsightPeriod,
  lang: UiLang,
  currencyCode: string,
): string {
  const isEn = lang === 'en';
  const metricLabel =
    metric === 'expense'
      ? isEn
        ? 'Spending'
        : 'Pengeluaran'
      : isEn
        ? 'Income'
        : 'Pemasukan';
  const periodWord =
    period === 'week'
      ? isEn
        ? 'last week'
        : 'minggu lalu'
      : isEn
        ? 'last month'
        : 'bulan lalu';
  const thisPeriodWord =
    period === 'week'
      ? isEn
        ? 'this week'
        : 'minggu ini'
      : isEn
        ? 'this month'
        : 'bulan ini';

  if (delta.direction === 'empty') {
    return isEn
      ? `No ${metricLabel.toLowerCase()} recorded ${thisPeriodWord} or ${periodWord}.`
      : `Belum ada catatan ${metricLabel.toLowerCase()} ${thisPeriodWord} maupun ${periodWord}.`;
  }
  if (delta.direction === 'new') {
    return isEn
      ? `${metricLabel} started at ${formatCurrency(delta.current, currencyCode)} (${periodWord} was ${formatCurrency(0, currencyCode)}).`
      : `${metricLabel} tercatat ${formatCurrency(delta.current, currencyCode)} (${periodWord} masih ${formatCurrency(0, currencyCode)}).`;
  }
  if (delta.direction === 'flat') {
    return isEn
      ? `${metricLabel} is unchanged compared to ${periodWord}.`
      : `${metricLabel} stabil dibanding ${periodWord}.`;
  }
  const verb =
    delta.direction === 'up'
      ? isEn
        ? 'up'
        : 'naik'
      : isEn
        ? 'down'
        : 'turun';
  return isEn
    ? `${metricLabel} is ${verb} ${delta.percent}% compared to ${periodWord}.`
    : `${metricLabel} ${verb} ${delta.percent}% dibanding ${periodWord}.`;
}

export function formatTopDaySentence(topDay: TopSpendDay | null, period: InsightPeriod, lang: UiLang): string {
  const isEn = lang === 'en';
  if (!topDay) {
    return isEn
      ? `No spending entries logged ${period === 'week' ? 'this week' : 'this month'} yet.`
      : `Belum ada pengeluaran ${period === 'week' ? 'minggu ini' : 'bulan ini'}.`;
  }
  return isEn
    ? `Highest spending day is ${topDay.weekdayLabel}, ${topDay.shortDateLabel}`
    : `Hari paling boros adalah hari ${topDay.weekdayLabel}, ${topDay.shortDateLabel}`;
}

export function formatTopCategorySentence(
  topCat: CategoryBreakdownItem | null,
  lang: UiLang,
): string {
  const isEn = lang === 'en';
  if (!topCat) {
    return isEn ? 'No top expense category yet.' : 'Belum ada kategori pengeluaran terbesar.';
  }
  return isEn
    ? `Largest expense is ${topCat.label} ${topCat.percent}%`
    : `Pengeluaran terbesar adalah ${topCat.label} ${topCat.percent}%`;
}

export function buildInsightShareText(
  insight: PeriodMoneyInsight,
  lang: UiLang,
  currencyCode: string,
): string {
  const isEn = lang === 'en';
  const title =
    insight.period === 'week'
      ? isEn
        ? `Money Insights · Weekly (${insight.rangeLabel})`
        : `Money Insights Mini · Mingguan (${insight.rangeLabel})`
      : isEn
        ? `Money Insights · Monthly (${insight.rangeLabel})`
        : `Money Insights Mini · Bulanan (${insight.rangeLabel})`;

  const lines = [
    title,
    `• ${formatDeltaSentence('expense', insight.expense, insight.period, lang, currencyCode)} (${formatCurrency(insight.expense.current, currencyCode)})`,
    `• ${formatDeltaSentence('income', insight.income, insight.period, lang, currencyCode)} (${formatCurrency(insight.income.current, currencyCode)})`,
  ];

  if (insight.topSpendDay) {
    lines.push(
      `• ${formatTopDaySentence(insight.topSpendDay, insight.period, lang)} (${formatCurrency(insight.topSpendDay.amount, currencyCode)})`,
    );
  }
  if (insight.topCategory) {
    lines.push(
      `• ${formatTopCategorySentence(insight.topCategory, lang)} (${formatCurrency(insight.topCategory.amount, currencyCode)})`,
    );
  }
  lines.push(isEn ? '— tracked on logs.my.id' : '— dicatat di logs.my.id');
  return lines.join('\n');
}
