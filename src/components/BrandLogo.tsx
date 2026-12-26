import type { MouseEvent } from 'react';
import type { UiLang } from '../types';

interface BrandLogoProps {
  variant?: 'light' | 'dark';
  href?: string;
  onNavigate?: (path: string) => void;
  size?: 'header' | 'footer';
}

export function BrandLogo({
  variant = 'light',
  href = '/',
  onNavigate,
  size = 'header',
}: BrandLogoProps) {
  const isDark = variant === 'dark';
  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (!onNavigate) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(href);
  };

  const wordClass =
    size === 'footer'
      ? 'text-[27px] pb-[5px] tracking-[0.09em]'
      : 'text-[19px] sm:text-[26px] pb-[2px] sm:pb-[5px] tracking-[0.05em] sm:tracking-[0.09em]';
  const subClass =
    size === 'footer'
      ? 'text-[13.5px] tracking-[0.05em]'
      : 'text-[10px] sm:text-[13.5px] tracking-[0.03em] sm:tracking-[0.05em]';

  return (
    <a
      href={href}
      onClick={handleClick}
      aria-label="LOGS — logs.my.id"
      className={`inline-flex flex-col items-start no-underline shrink-0 leading-none select-none ${
        size === 'footer' ? 'gap-1' : 'gap-[2px] sm:gap-1'
      }`}
    >
      <span
        className={`relative inline-flex items-baseline font-extrabold uppercase leading-none ${wordClass}`}
      >
        <span className={isDark ? 'text-slate-50' : 'text-slate-900'}>LO</span>
        <span className={isDark ? 'text-emerald-400' : 'text-emerald-600'}>GS</span>
        <span
          aria-hidden="true"
          className={`absolute left-0 right-0 bottom-0 rounded-full flex overflow-hidden ${
            size === 'footer' ? 'h-[3px]' : 'h-[2px] sm:h-[3px]'
          }`}
        >
          <span
            className={`w-[50%] h-full ${isDark ? 'bg-slate-50' : 'bg-slate-900'}`}
          />
          <span
            className={`w-[50%] h-full ${isDark ? 'bg-emerald-400' : 'bg-emerald-600'}`}
          />
        </span>
      </span>
      <span
        className={`font-bold leading-[1.1] ${subClass} ${
          isDark ? 'text-slate-400' : 'text-slate-600'
        }`}
      >
        logs.my.id
      </span>
    </a>
  );
}

export function IdFlagSvg({ compact = false }: { compact?: boolean }) {
  return (
    <svg
      width={compact ? 17 : 22}
      height={compact ? 11.5 : 15}
      viewBox="0 0 22 15"
      aria-hidden="true"
      className="block rounded-[2px] shrink-0"
    >
      <rect width="22" height="7.5" fill="#dc2626" />
      <rect y="7.5" width="22" height="7.5" fill="#ffffff" />
      <rect
        x="0.35"
        y="0.35"
        width="21.3"
        height="14.3"
        rx="1.6"
        fill="none"
        stroke="rgba(15,23,42,0.18)"
        strokeWidth="0.7"
      />
    </svg>
  );
}

export function EnFlagSvg({ compact = false }: { compact?: boolean }) {
  return (
    <svg
      width={compact ? 17 : 22}
      height={compact ? 11.5 : 15}
      viewBox="0 0 22 15"
      aria-hidden="true"
      className="block rounded-[2px] shrink-0"
    >
      <rect width="22" height="15" fill="#1d4ed8" />
      <path d="M0 0L22 15M22 0L0 15" stroke="#ffffff" strokeWidth="2.7" />
      <path d="M0 0L22 15M22 0L0 15" stroke="#dc2626" strokeWidth="1.35" />
      <path d="M11 0V15M0 7.5H22" stroke="#ffffff" strokeWidth="4.4" />
      <path d="M11 0V15M0 7.5H22" stroke="#dc2626" strokeWidth="2.5" />
      <rect
        x="0.35"
        y="0.35"
        width="21.3"
        height="14.3"
        rx="1.6"
        fill="none"
        stroke="rgba(15,23,42,0.18)"
        strokeWidth="0.7"
      />
    </svg>
  );
}

interface FlagLangToggleProps {
  lang: UiLang;
  onSelect: (next: UiLang) => void;
  variant?: 'light' | 'dark';
}

export function FlagLangToggle({
  lang,
  onSelect,
  variant = 'light',
}: FlagLangToggleProps) {
  const isDark = variant === 'dark';

  const containerCls = isDark
    ? 'border-white/20 bg-slate-950/60'
    : 'border-slate-300 bg-white';

  const btnCls = (active: boolean) => {
    if (isDark) {
      return active
        ? 'opacity-100 bg-emerald-500/20 ring-1 ring-inset ring-emerald-400/60'
        : 'opacity-60 hover:opacity-95 hover:bg-white/10';
    }
    return active
      ? 'opacity-100 bg-emerald-50 ring-1 ring-inset ring-emerald-400'
      : 'opacity-55 hover:opacity-95 hover:bg-slate-100';
  };

  return (
    <div
      className={`inline-flex items-center gap-[2px] sm:gap-[3px] p-[2px] sm:p-[3px] border rounded-[8px] sm:rounded-[10px] shrink-0 ${containerCls}`}
      role="group"
      aria-label="Pilih bahasa / Language"
    >
      <button
        type="button"
        onClick={() => onSelect('id')}
        aria-label="Bahasa Indonesia"
        aria-pressed={lang === 'id'}
        title="Bahasa Indonesia"
        className={`inline-flex items-center justify-center min-w-[28px] min-h-[28px] sm:min-w-[38px] sm:min-h-[34px] px-[4px] sm:px-[7px] py-[2px] sm:py-[4px] rounded-[6px] sm:rounded-[7px] transition-all cursor-pointer ${btnCls(
          lang === 'id',
        )}`}
      >
        <span className="hidden sm:inline-flex">
          <IdFlagSvg />
        </span>
        <span className="inline-flex sm:hidden">
          <IdFlagSvg compact />
        </span>
      </button>
      <button
        type="button"
        onClick={() => onSelect('en')}
        aria-label="English"
        aria-pressed={lang === 'en'}
        title="English"
        className={`inline-flex items-center justify-center min-w-[28px] min-h-[28px] sm:min-w-[38px] sm:min-h-[34px] px-[4px] sm:px-[7px] py-[2px] sm:py-[4px] rounded-[6px] sm:rounded-[7px] transition-all cursor-pointer ${btnCls(
          lang === 'en',
        )}`}
      >
        <span className="hidden sm:inline-flex">
          <EnFlagSvg />
        </span>
        <span className="inline-flex sm:hidden">
          <EnFlagSvg compact />
        </span>
      </button>
    </div>
  );
}
