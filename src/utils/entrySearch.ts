import type { CustomCategory, DiaryCategory, DiaryEntry, UiLang } from '../types';
import {
  catLabel,
  formatCurrency,
  formatLongDate,
  getCategoryAmountType,
  getMonthTitle,
} from './diaryHelpers';

export type SearchPeriodFilter = 'all' | 'this_month' | 'last_3_months' | 'this_year';
export type SearchAmountTypeFilter = 'all' | 'expense' | 'income';

export interface ParsedAmountQuery {
  kind: 'exact' | 'gt' | 'gte' | 'lt' | 'lte' | 'range';
  value: number;
  maxValue?: number;
}

export interface SearchFilterOptions {
  query: string;
  category: 'all' | DiaryCategory;
  period: SearchPeriodFilter;
  amountType: SearchAmountTypeFilter;
  currentYear: number;
  currentMonthIdx: number;
  lang: UiLang;
  customCategories?: CustomCategory[];
  currencyCode?: string;
}

export interface SearchMonthGroup {
  monthKey: string; // YYYY-MM
  monthTitle: string;
  entries: DiaryEntry[];
}

export interface SearchResultSummary {
  totalMatches: number;
  monthCount: number;
  totalExpense: number;
  totalIncome: number;
  highlightTokens: string[];
  parsedAmount: ParsedAmountQuery | null;
  groups: SearchMonthGroup[];
}

/**
 * Parses Indonesian / international numeric token like:
 * "50.000", "50,000", "50k", "50rb", "1.5jt", "1,5m", "Rp50.000", "$12.50"
 */
export function parseNumericToken(raw: string): number | null {
  let s = String(raw || '').trim().toLowerCase();
  if (!s) return null;
  // Strip currency prefixes/symbols
  s = s.replace(/^(rp\.?|idr|usd|sgd|myr|eur|gbp|jpy|aud|krw|thb|php|inr|hkd|twd|\$|€|£|¥|₩|฿|₱|₹)\s*/i, '');
  s = s.replace(/\s+/g, '');

  let multiplier = 1;
  if (/(juta|jt)$/.test(s)) {
    multiplier = 1_000_000;
    s = s.replace(/(juta|jt)$/, '');
  } else if (/(ribu|rb|k)$/.test(s)) {
    multiplier = 1_000;
    s = s.replace(/(ribu|rb|k)$/, '');
  } else if (/m$/.test(s) && /\d/.test(s)) {
    multiplier = 1_000_000;
    s = s.replace(/m$/, '');
  }

  if (!/^\d[\d.,]*$/.test(s)) return null;

  const hasDot = s.includes('.');
  const hasComma = s.includes(',');

  let normalized = s;
  if (hasDot && hasComma) {
    // Whichever appears last is the decimal separator
    if (s.lastIndexOf('.') > s.lastIndexOf(',')) {
      normalized = s.replace(/,/g, '');
    } else {
      normalized = s.replace(/\./g, '').replace(/,/g, '.');
    }
  } else if (hasDot) {
    // Single dot with 3 trailing digits (e.g. 50.000 or 1.250.000) => thousand separator
    if (/^\d{1,3}(\.\d{3})+$/.test(s)) {
      normalized = s.replace(/\./g, '');
    } else {
      normalized = s;
    }
  } else if (hasComma) {
    if (/^\d{1,3}(,\d{3})+$/.test(s)) {
      normalized = s.replace(/,/g, '');
    } else {
      normalized = s.replace(/,/g, '.');
    }
  }

  const n = Number(normalized);
  if (!Number.isFinite(n) || n <= 0) return null;
  return n * multiplier;
}

/**
 * Detects an amount expression inside a search query, such as:
 * "50.000", "50k", ">50000", ">=50.000", "<20k", "20.000-50.000"
 */
export function parseAmountQuery(query: string): { amountQuery: ParsedAmountQuery | null; remainingText: string } {
  const trimmed = String(query || '').trim();
  if (!trimmed) return { amountQuery: null, remainingText: '' };

  // Range: e.g. 20.000-50.000 or 20k-50k
  const rangeRe = /(?:^|\s)((?:rp\.?|usd|\$|€|£)?\d[\d.,]*(?:juta|jt|ribu|rb|k|m)?)\s*[-–]\s*((?:rp\.?|usd|\$|€|£)?\d[\d.,]*(?:juta|jt|ribu|rb|k|m)?)(?=\s|$)/i;
  const rangeMatch = trimmed.match(rangeRe);
  if (rangeMatch) {
    const a = parseNumericToken(rangeMatch[1]);
    const b = parseNumericToken(rangeMatch[2]);
    if (a !== null && b !== null) {
      const min = Math.min(a, b);
      const max = Math.max(a, b);
      return {
        amountQuery: { kind: 'range', value: min, maxValue: max },
        remainingText: trimmed.replace(rangeMatch[0], ' ').trim(),
      };
    }
  }

  // Comparison: >=50.000, >50k, <=20000, <100rb
  const cmpRe = /(?:^|\s)(>=|<=|>|<)\s*((?:rp\.?|usd|\$|€|£)?\d[\d.,]*(?:juta|jt|ribu|rb|k|m)?)(?=\s|$)/i;
  const cmpMatch = trimmed.match(cmpRe);
  if (cmpMatch) {
    const val = parseNumericToken(cmpMatch[2]);
    if (val !== null) {
      const op = cmpMatch[1];
      const kind = op === '>=' ? 'gte' : op === '>' ? 'gt' : op === '<=' ? 'lte' : 'lt';
      return {
        amountQuery: { kind, value: val },
        remainingText: trimmed.replace(cmpMatch[0], ' ').trim(),
      };
    }
  }

  // Standalone amount token like "50.000", "50k", "Rp50.000" (avoid treating years like "2026" or times like "08:15" as amounts)
  const parts = trimmed.split(/\s+/);
  for (let i = 0; i < parts.length; i += 1) {
    const tok = parts[i];
    if (/^\d{4}-\d{2}(-\d{2})?$/.test(tok)) continue; // ISO date
    if (/^\d{1,2}:\d{2}$/.test(tok)) continue; // HH:mm time
    if (/^(19|20)\d{2}$/.test(tok)) continue; // year
    const looksLikeAmount =
      /(?:rp|idr|usd|sgd|myr|eur|gbp|\$|€|£|¥|₩|฿|₱|₹)/i.test(tok) ||
      /(?:juta|jt|ribu|rb|k|m)$/i.test(tok) ||
      /\d[.,]\d{3}/.test(tok) ||
      /^\d{4,}$/.test(tok);
    if (!looksLikeAmount) continue;
    const val = parseNumericToken(tok);
    if (val !== null) {
      const remaining = parts.filter((_, idx) => idx !== i).join(' ').trim();
      return {
        amountQuery: { kind: 'exact', value: val },
        remainingText: remaining,
      };
    }
  }

  return { amountQuery: null, remainingText: trimmed };
}

function normalizeText(s: string): string {
  return String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function matchesAmountQuery(entryAmount: number, aq: ParsedAmountQuery): boolean {
  const amt = Number(entryAmount) || 0;
  if (amt <= 0) return false;
  switch (aq.kind) {
    case 'gt':
      return amt > aq.value;
    case 'gte':
      return amt >= aq.value;
    case 'lt':
      return amt < aq.value;
    case 'lte':
      return amt <= aq.value;
    case 'range':
      return amt >= aq.value && amt <= (aq.maxValue ?? aq.value);
    case 'exact':
      // Exact match (within 0.01 for decimal currencies)
      return Math.abs(amt - aq.value) < 0.01;
  }
}

function makeMonthKeyNum(y: number, mIdx: number): string {
  const mm = mIdx + 1 < 10 ? `0${mIdx + 1}` : String(mIdx + 1);
  return `${y}-${mm}`;
}

function matchesPeriod(
  entryDate: string,
  period: SearchPeriodFilter,
  currentYear: number,
  currentMonthIdx: number,
): boolean {
  if (period === 'all') return true;
  const entryMonth = entryDate.slice(0, 7);
  if (period === 'this_month') {
    return entryMonth === makeMonthKeyNum(currentYear, currentMonthIdx);
  }
  if (period === 'this_year') {
    return entryDate.startsWith(`${currentYear}-`);
  }
  if (period === 'last_3_months') {
    const startDt = new Date(currentYear, currentMonthIdx - 2, 1);
    const startKey = makeMonthKeyNum(startDt.getFullYear(), startDt.getMonth());
    const endKey = makeMonthKeyNum(currentYear, currentMonthIdx);
    return entryMonth >= startKey && entryMonth <= endKey;
  }
  return true;
}

export function searchEntriesAcrossMonths(
  allEntries: DiaryEntry[],
  opts: SearchFilterOptions,
): SearchResultSummary {
  const {
    query,
    category,
    period,
    amountType,
    currentYear,
    currentMonthIdx,
    lang,
    customCategories = [],
    currencyCode = 'IDR',
  } = opts;

  const { amountQuery, remainingText } = parseAmountQuery(query);
  const rawTokens = remainingText
    .split(/\s+/)
    .map((t) => normalizeText(t))
    .filter(Boolean);

  const matched: DiaryEntry[] = [];
  let totalExpense = 0;
  let totalIncome = 0;

  for (const item of allEntries) {
    if (!matchesPeriod(item.entry_date, period, currentYear, currentMonthIdx)) continue;
    if (category !== 'all' && item.category !== category) continue;

    const itemAmtType = getCategoryAmountType(item.category, customCategories);
    if (amountType === 'expense' && itemAmtType !== 'expense') continue;
    if (amountType === 'income' && itemAmtType !== 'income') continue;

    if (amountQuery) {
      if (itemAmtType === 'none' || !matchesAmountQuery(item.amount, amountQuery)) {
        // Fallback: check if user actually typed digits present in the note (e.g. "50.000")
        const rawNote = normalizeText(item.note);
        const queryDigits = query.replace(/\D+/g, '');
        if (
          amountQuery.kind === 'exact' &&
          queryDigits.length >= 3 &&
          rawNote.replace(/[.,]/g, '').includes(queryDigits)
        ) {
          // allowed note-text match
        } else {
          continue;
        }
      }
    }

    if (rawTokens.length > 0) {
      const catIdLabel = catLabel(item.category, 'id', customCategories);
      const catEnLabel = catLabel(item.category, 'en', customCategories);
      const dateLong = formatLongDate(item.entry_date, lang);
      const formattedAmt =
        itemAmtType !== 'none' && item.amount > 0 ? formatCurrency(item.amount, currencyCode) : '';
      const haystack = normalizeText(
        [
          item.note,
          item.category,
          catIdLabel,
          catEnLabel,
          item.entry_date,
          item.entry_time,
          dateLong,
          formattedAmt,
          item.amount > 0 ? String(item.amount) : '',
        ].join(' '),
      );
      const allTokensHit = rawTokens.every((tok) => haystack.includes(tok));
      if (!allTokensHit) continue;
    }

    matched.push(item);
    if (item.amount > 0) {
      if (itemAmtType === 'income') totalIncome += item.amount;
      else if (itemAmtType === 'expense') totalExpense += item.amount;
    }
  }

  // Sort newest date & time first
  matched.sort((a, b) =>
    a.entry_date === b.entry_date
      ? b.entry_time.localeCompare(a.entry_time)
      : b.entry_date.localeCompare(a.entry_date),
  );

  // Group by YYYY-MM
  const groupMap = new Map<string, DiaryEntry[]>();
  for (const item of matched) {
    const mk = item.entry_date.slice(0, 7);
    const list = groupMap.get(mk);
    if (list) list.push(item);
    else groupMap.set(mk, [item]);
  }

  const groups: SearchMonthGroup[] = Array.from(groupMap.entries()).map(([monthKey, list]) => {
    const [ys, ms] = monthKey.split('-');
    const y = Number(ys);
    const mIdx = Number(ms) - 1;
    return {
      monthKey,
      monthTitle: getMonthTitle(y, mIdx, lang),
      entries: list,
    };
  });

  return {
    totalMatches: matched.length,
    monthCount: groups.length,
    totalExpense,
    totalIncome,
    highlightTokens: rawTokens,
    parsedAmount: amountQuery,
    groups,
  };
}
