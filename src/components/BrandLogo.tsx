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

  const primaryFill = isDark ? '#f8fafc' : '#0f172a';
  const accentFill = isDark ? '#34d399' : '#059669';
  const svgSizeClass =
    size === 'footer'
      ? 'h-[26px] w-auto'
      : 'h-[19px] sm:h-[25px] w-auto';
  const subClass =
    size === 'footer'
      ? 'text-[12.5px] tracking-[0.14em]'
      : 'text-[9.5px] sm:text-[12px] tracking-[0.12em] sm:tracking-[0.14em]';

  return (
    <a
      href={href}
      onClick={handleClick}
      aria-label="LOGS — logs.my.id"
      className={`group inline-flex flex-col items-start no-underline shrink-0 leading-none select-none ${
        size === 'footer' ? 'gap-[5px]' : 'gap-[3px] sm:gap-[4px]'
      }`}
    >
      <span
        className={`relative inline-flex items-center ${
          size === 'footer' ? 'pb-[6px]' : 'pb-[3px] sm:pb-[5px]'
        }`}
      >
        <svg
          viewBox="0 0 132 30"
          fill="none"
          aria-hidden="true"
          className={`block transition-opacity duration-200 group-hover:opacity-90 ${svgSizeClass}`}
        >
          {/* L: Chamfered architectural vertical axis */}
          <path
            d="M4.5 4H7.6V20.6H25V23.4L22.4 26H2V6.5Z"
            fill={primaryFill}
          />
          {/* O: Geometric squircle ring with central emerald record node */}
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M37.5 4H54.5L60 9.5V20.5L54.5 26H37.5L32 20.5V9.5L37.5 4ZM39.7 9.2L37.2 11.7V18.3L39.7 20.8H52.3L54.8 18.3V11.7L52.3 9.2H39.7Z"
            fill={primaryFill}
          />
          <circle cx="46" cy="15" r="2.35" fill={accentFill} />
          {/* G: Chamfered geometric G in emerald */}
          <path
            d="M72.5 4H94V9.2H74.6L72.2 11.6V18.4L74.6 20.8H87.8L89.8 18.8V17.8H81.5V13.2H95V20.5L89.5 26H72.5L67 20.5V9.5L72.5 4Z"
            fill={accentFill}
          />
          {/* S: Matching chamfered geometric S in emerald */}
          <path
            d="M107.5 4H128V9.2H109.2L107.2 11.2V12.6H124.2L129 17.4V20.8L123.8 26H102V20.8H121.6L123.8 18.6V17.2H106.8L102 12.4V9.5L107.5 4Z"
            fill={accentFill}
          />
        </svg>

        {/* Precision split baseline bar */}
        <span
          aria-hidden="true"
          className={`absolute left-0 right-0 bottom-0 rounded-full flex overflow-hidden ${
            size === 'footer' ? 'h-[3px]' : 'h-[2px] sm:h-[2.5px]'
          }`}
        >
          <span
            className={`w-[48%] h-full ${isDark ? 'bg-slate-50' : 'bg-slate-900'}`}
          />
          <span
            className={`w-[52%] h-full ${isDark ? 'bg-emerald-400' : 'bg-emerald-600'}`}
          />
        </span>
      </span>
      <span
        style={{ fontFamily: '"Space Grotesk", "Plus Jakarta Sans", sans-serif' }}
        className={`font-bold lowercase leading-[1.1] ${subClass} ${
          isDark ? 'text-slate-300' : 'text-slate-600'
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
      aria-label={lang === 'en' ? 'Language selector' : 'Pilih bahasa'}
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
