import { useEffect, useState } from 'react';
import { ArrowDown, RefreshCw, UserCheck } from 'lucide-react';
import type { UiLang } from '../types';
import { GoogleSignInButton } from './GoogleSignInButton';

export interface HeroTheme {
  id: string;
  name: string;
  img: string;
  altId: string;
  altEn: string;
  bgGradient: string;
  accent: string;
  accentHover: string;
  accentText: string;
  glassBg: string;
  glassBorder: string;
  btnSecBg: string;
  btnSecHover: string;
}

export const LOGS_HERO_THEMES: HeroTheme[] = [
  {
    id: 'emerald',
    name: 'Emerald Editorial',
    img: '/images/hero-emerald-editor.jpg',
    altId: 'Editor wanita modern mengenakan blazer zamrud sedang menulis catatan harian di studio kaca gelap',
    altEn: 'Modern woman editor in emerald blazer writing daily logs in a dark glass studio',
    bgGradient:
      'radial-gradient(62% 72% at 76% 30%, rgba(16,185,129,0.28) 0%, transparent 64%), radial-gradient(48% 58% at 18% 82%, rgba(52,211,153,0.14) 0%, transparent 68%), linear-gradient(155deg, #031511 0%, #05251e 50%, #062f26 100%)',
    accent: '#059669',
    accentHover: '#047857',
    accentText: '#6ee7b7',
    glassBg: 'rgba(6, 38, 30, 0.72)',
    glassBorder: 'rgba(110, 231, 183, 0.22)',
    btnSecBg: 'rgba(6, 44, 35, 0.62)',
    btnSecHover: 'rgba(10, 62, 49, 0.8)',
  },
  {
    id: 'midnight',
    name: 'Midnight Glass',
    img: '/images/hero-midnight-editor.jpg',
    altId: 'Wanita modern meninjau jurnal kalender harian di laptop dalam studio kaca midnight',
    altEn: 'Modern woman reviewing daily calendar journal on a laptop inside a midnight glass studio',
    bgGradient:
      'radial-gradient(62% 72% at 76% 30%, rgba(37,99,235,0.28) 0%, transparent 64%), radial-gradient(48% 58% at 18% 82%, rgba(56,189,248,0.14) 0%, transparent 68%), linear-gradient(155deg, #060b18 0%, #091326 50%, #0b1528 100%)',
    accent: '#2563eb',
    accentHover: '#1d4ed8',
    accentText: '#93c5fd',
    glassBg: 'rgba(11, 22, 46, 0.72)',
    glassBorder: 'rgba(147, 197, 253, 0.22)',
    btnSecBg: 'rgba(15, 27, 52, 0.62)',
    btnSecHover: 'rgba(30, 48, 84, 0.8)',
  },
  {
    id: 'terracotta',
    name: 'Warm Terracotta',
    img: '/images/hero-terracotta-hijab.jpg',
    altId: 'Wanita Indonesia berhijab terracotta mencatat aktivitas harian di studio kaca hangat',
    altEn: 'Indonesian woman wearing terracotta hijab logging daily activities in a warm glass studio',
    bgGradient:
      'radial-gradient(62% 72% at 76% 30%, rgba(234,88,12,0.26) 0%, transparent 64%), radial-gradient(48% 58% at 18% 82%, rgba(251,146,60,0.14) 0%, transparent 68%), linear-gradient(155deg, #180b07 0%, #29130c 50%, #33180f 100%)',
    accent: '#ea580c',
    accentHover: '#c2410c',
    accentText: '#fdba74',
    glassBg: 'rgba(42, 20, 12, 0.74)',
    glassBorder: 'rgba(253, 186, 116, 0.22)',
    btnSecBg: 'rgba(52, 25, 15, 0.62)',
    btnSecHover: 'rgba(74, 36, 21, 0.8)',
  },
  {
    id: 'violet',
    name: 'Royal Violet',
    img: '/images/hero-violet-editor.jpg',
    altId: 'Wanita modern berblazer ungu gelap menyusun catatan harian di ruang kaca senja',
    altEn: 'Modern woman in royal violet blazer organizing daily logs at dusk',
    bgGradient:
      'radial-gradient(62% 72% at 76% 30%, rgba(124,58,237,0.28) 0%, transparent 64%), radial-gradient(48% 58% at 18% 82%, rgba(167,139,250,0.14) 0%, transparent 68%), linear-gradient(155deg, #0c071c 0%, #170e33 50%, #1e1240 100%)',
    accent: '#7c3aed',
    accentHover: '#6d28d9',
    accentText: '#c4b5fd',
    glassBg: 'rgba(25, 15, 54, 0.74)',
    glassBorder: 'rgba(196, 181, 253, 0.22)',
    btnSecBg: 'rgba(31, 19, 66, 0.62)',
    btnSecHover: 'rgba(48, 30, 96, 0.8)',
  },
  {
    id: 'rose',
    name: 'Rose Noir',
    img: '/images/hero-rose-noir-hijab.jpg',
    altId: 'Wanita elegan berhijab dusty rose memeriksa jadwal dan diary pribadi di studio kaca',
    altEn: 'Elegant woman in dusty rose hijab checking her personal diary schedule in a glass studio',
    bgGradient:
      'radial-gradient(62% 72% at 76% 30%, rgba(225,29,72,0.25) 0%, transparent 64%), radial-gradient(48% 58% at 18% 82%, rgba(251,113,133,0.13) 0%, transparent 68%), linear-gradient(155deg, #19080f 0%, #2b0f1b 50%, #351322 100%)',
    accent: '#e11d48',
    accentHover: '#be123c',
    accentText: '#fda4af',
    glassBg: 'rgba(45, 15, 28, 0.74)',
    glassBorder: 'rgba(253, 164, 175, 0.22)',
    btnSecBg: 'rgba(54, 18, 34, 0.62)',
    btnSecHover: 'rgba(76, 26, 48, 0.8)',
  },
  {
    id: 'oceanic',
    name: 'Oceanic Teal',
    img: '/images/hero-oceanic-teal-editor.jpg',
    altId: 'Wanita profesional berblazer teal mencatat ringkasan harian di kantor kaca malam',
    altEn: 'Professional woman in teal blazer summarizing her daily logs in an evening glass office',
    bgGradient:
      'radial-gradient(62% 72% at 76% 30%, rgba(13,148,136,0.28) 0%, transparent 64%), radial-gradient(48% 58% at 18% 82%, rgba(45,212,191,0.13) 0%, transparent 68%), linear-gradient(155deg, #041619 0%, #07262c 50%, #093037 100%)',
    accent: '#0d9488',
    accentHover: '#0f766e',
    accentText: '#5eead4',
    glassBg: 'rgba(8, 39, 45, 0.74)',
    glassBorder: 'rgba(94, 234, 212, 0.22)',
    btnSecBg: 'rgba(10, 48, 56, 0.62)',
    btnSecHover: 'rgba(14, 68, 79, 0.8)',
  },
  {
    id: 'crimson',
    name: 'Crimson Studio',
    img: '/images/hero-crimson-glasses.jpg',
    altId: 'Wanita berkacamata dengan blazer crimson bekerja mencatat keuangan dan jadwal di meja kayu',
    altEn: 'Woman wearing glasses and crimson blazer logging finances and tasks at a wooden desk',
    bgGradient:
      'radial-gradient(62% 72% at 76% 30%, rgba(190,18,60,0.26) 0%, transparent 64%), radial-gradient(48% 58% at 18% 82%, rgba(251,113,133,0.12) 0%, transparent 68%), linear-gradient(155deg, #17080d 0%, #270e17 50%, #32121e 100%)',
    accent: '#be123c',
    accentHover: '#9f1239',
    accentText: '#fda4af',
    glassBg: 'rgba(42, 15, 25, 0.74)',
    glassBorder: 'rgba(253, 164, 175, 0.22)',
    btnSecBg: 'rgba(54, 20, 32, 0.62)',
    btnSecHover: 'rgba(76, 28, 45, 0.8)',
  },
  {
    id: 'teal-slate',
    name: 'Teal Slate',
    img: '/images/hero-teal-glasses.jpg',
    altId: 'Wanita berkacamata mengenakan blazer teal menulis catatan harian di meja PC modern',
    altEn: 'Woman in glasses and teal blazer writing daily notes at a modern workstation',
    bgGradient:
      'radial-gradient(62% 72% at 76% 30%, rgba(14,116,144,0.28) 0%, transparent 64%), radial-gradient(48% 58% at 18% 82%, rgba(56,189,248,0.13) 0%, transparent 68%), linear-gradient(155deg, #06131a 0%, #0b222e 50%, #0f2c3a 100%)',
    accent: '#0891b2',
    accentHover: '#0e7490',
    accentText: '#67e8f9',
    glassBg: 'rgba(11, 34, 46, 0.74)',
    glassBorder: 'rgba(103, 232, 249, 0.22)',
    btnSecBg: 'rgba(15, 44, 58, 0.62)',
    btnSecHover: 'rgba(22, 62, 82, 0.8)',
  },
  {
    id: 'amber',
    name: 'Amber Espresso',
    img: '/images/hero-amber-glasses.jpg',
    altId: 'Wanita berkacamata mengenakan blazer camel menulis jurnal pribadi di bawah lampu kuningan hangat',
    altEn: 'Woman in glasses and camel blazer journaling under a warm brass desk lamp',
    bgGradient:
      'radial-gradient(62% 72% at 76% 30%, rgba(217,119,6,0.25) 0%, transparent 64%), radial-gradient(48% 58% at 18% 82%, rgba(251,191,36,0.13) 0%, transparent 68%), linear-gradient(155deg, #171008 0%, #261a0c 50%, #312110 100%)',
    accent: '#d97706',
    accentHover: '#b45309',
    accentText: '#fcd34d',
    glassBg: 'rgba(42, 28, 14, 0.74)',
    glassBorder: 'rgba(252, 211, 77, 0.22)',
    btnSecBg: 'rgba(54, 36, 18, 0.62)',
    btnSecHover: 'rgba(76, 51, 25, 0.8)',
  },
];

export interface HeroCopy {
  id: string;
  eyebrowId?: string;
  eyebrowEn?: string;
  headlineLinesId: string[];
  headlineLinesEn: string[];
  subheadlineId: string;
  subheadlineEn: string;
  primaryCtaId: string;
  primaryCtaEn: string;
  secondaryDemoCtaId: string;
  secondaryDemoCtaEn: string;
  secondaryJumpCtaId: string;
  secondaryJumpCtaEn: string;
  preferJumpSecondary?: boolean;
  microCopyId?: string;
  microCopyEn?: string;
}

export const LOGS_HERO_COPIES: HeroCopy[] = [
  {
    id: 'default',
    eyebrowId: 'Catatan Harian Pribadi · Login Akun Google',
    eyebrowEn: 'Personal Daily Journal · Sign in with Google',
    headlineLinesId: ['Catatan Harian Rapi yang Selalu Siap Dibuka Kapan Saja.'],
    headlineLinesEn: ['A Quiet 31-Day Calendar Diary Built for Everyday Life.'],
    subheadlineId:
      'Catat makan, minum, belanja, uang masuk, siklus menstrual, pekerjaan, dan diary dengan jam serta menit akurat. Gratis digunakan, ruang kerja rapi, dan kendali penuh atas privasi kalender maupun timeline Anda.',
    subheadlineEn:
      'Log meals, drinks, spending, income, menstrual cycles, work notes, and personal reflections with exact hour and minute timestamps. Free to use, clean workspace, with full control over public or private visibility.',
    primaryCtaId: 'Mulai dengan Google',
    primaryCtaEn: 'Start with Google',
    secondaryDemoCtaId: 'Masuk Akun Demo',
    secondaryDemoCtaEn: 'Try Demo Account',
    secondaryJumpCtaId: 'Lihat Demo Kalender',
    secondaryJumpCtaEn: 'Try Calendar Demo',
    microCopyId:
      'Tanpa pasang kode atau widget · 7 kategori aktivitas · Kalender publik atau privat',
    microCopyEn:
      'No widget or code to install · 7 activity categories · Public or private control',
  },
  {
    id: 'v1-balanced',
    eyebrowId: 'Catatan Harian Pribadi · Login dengan Google',
    eyebrowEn: 'Personal Daily Journal · Sign in with Google',
    headlineLinesId: ['Catat hidupmu setiap hari.', 'Rapi, privat, dan selalu siap dibuka.'],
    headlineLinesEn: ['Log your life every day.', 'Neat, private, and always ready to open.'],
    subheadlineId:
      'Satu tempat untuk mencatat makan, minum, belanja, uang masuk, pekerjaan, diary, hingga siklus menstrual — lengkap dengan jam dan menit. Gratis, tanpa coding, dan kamu yang penuh kendali atas privasinya.',
    subheadlineEn:
      'One place to log meals, drinks, spending, income, work, diary, and menstrual cycles — complete with hour and minute timestamps. Free, no coding, and full privacy control in your hands.',
    primaryCtaId: 'Mulai dengan Google',
    primaryCtaEn: 'Start with Google',
    secondaryDemoCtaId: 'Coba Akun Demo',
    secondaryDemoCtaEn: 'Try Demo Account',
    secondaryJumpCtaId: 'Lihat Demo Kalender',
    secondaryJumpCtaEn: 'Try Calendar Demo',
    microCopyId:
      'Tanpa pasang widget · 7 kategori siap pakai · Kalender & timeline bisa privat atau publik',
    microCopyEn:
      'No widget setup · 7 ready-to-use categories · Private or public calendar & timeline',
  },
  {
    id: 'v2-benefit',
    eyebrowId: 'Kalender Diary 31 Hari · Timeline Jam:Menit',
    eyebrowEn: '31-Day Calendar Diary · Hour:Minute Timeline',
    headlineLinesId: ['Semua catatan harianmu.', 'Tersusun rapi menurut tanggal dan waktu.'],
    headlineLinesEn: ['All your daily logs.', 'Organized neatly by date and time.'],
    subheadlineId:
      'Dari sarapan pagi, pengeluaran minimarket, sampai catatan pribadi — semua masuk dengan jam akurat. Ruang kerja bersih, tanpa pop-up, dan privasi sepenuhnya di tanganmu.',
    subheadlineEn:
      'From morning breakfast and quick errands to personal reflections — every entry comes with exact timestamps. A clean workspace, zero pop-ups, and privacy entirely in your hands.',
    primaryCtaId: 'Mulai dengan Google →',
    primaryCtaEn: 'Start with Google →',
    secondaryDemoCtaId: 'Coba Akun Demo',
    secondaryDemoCtaEn: 'Try Demo Account',
    secondaryJumpCtaId: 'Lihat Demo Kalender',
    secondaryJumpCtaEn: 'Try Calendar Demo',
    microCopyId:
      'Gratis selamanya · Anti-spam · Nominal & menstrual otomatis disembunyikan di halaman publik',
    microCopyEn:
      'Free forever · Anti-spam · Amounts & menstrual logs auto-hidden on public pages',
  },
  {
    id: 'v3-warm',
    eyebrowId: 'Catatan harian yang tenang',
    eyebrowEn: 'A calmer way to keep daily notes',
    headlineLinesId: ['Hidupmu terlalu berharga', 'untuk dicatat asal-asalan.'],
    headlineLinesEn: ['Your days are too meaningful', 'to be jotted down carelessly.'],
    subheadlineId:
      'Catat apa saja yang terjadi hari ini — makan, belanja, kerja, perasaan, atau siklus tubuh — dengan waktu yang tepat. Satu ruang yang rapi, privat, dan siap kamu buka kapan saja.',
    subheadlineEn:
      'Capture everything today holds — meals, spending, work, feelings, or body cycles — at the exact moment it happens. One neat, private space ready whenever you open it.',
    primaryCtaId: 'Mulai Catatan Sekarang (Google)',
    primaryCtaEn: 'Start Journaling Now (Google)',
    secondaryDemoCtaId: 'Lihat Demo Interaktif',
    secondaryDemoCtaEn: 'View Interactive Demo',
    secondaryJumpCtaId: 'Lihat Demo Interaktif',
    secondaryJumpCtaEn: 'View Interactive Demo',
    preferJumpSecondary: true,
  },
  {
    id: 'v4-punchy',
    headlineLinesId: ['Catatan harian rapi.', 'Privasi di tanganmu.'],
    headlineLinesEn: ['Neat daily logs.', 'Privacy in your hands.'],
    subheadlineId:
      'Makan, belanja, uang, kerja, diary, dan menstrual — semua dengan jam:menit. Gratis, tanpa coding, dan kamu yang tentukan apa yang boleh dilihat orang lain.',
    subheadlineEn:
      'Meals, spending, money, work, diary, and menstrual cycles — all stamped to the minute. Free, no coding, and you decide what others can see.',
    primaryCtaId: 'Masuk dengan Google',
    primaryCtaEn: 'Sign in with Google',
    secondaryDemoCtaId: 'Coba Demo',
    secondaryDemoCtaEn: 'Try Demo',
    secondaryJumpCtaId: 'Coba Demo',
    secondaryJumpCtaEn: 'Try Demo',
  },
];

interface FrontpageHeroProps {
  lang: UiLang;
  theme: HeroTheme;
  googleClientId: string;
  demoLoginEnabled?: boolean;
  demoLoading?: boolean;
  onNextTheme: () => void;
  onGoogleCredential: (credential: string) => void;
  onDemoLogin?: () => void;
  onSetupClick: () => void;
  onJumpToDemo: () => void;
}

export function FrontpageHero({
  lang,
  theme,
  googleClientId,
  demoLoginEnabled = false,
  demoLoading = false,
  onNextTheme,
  onGoogleCredential,
  onDemoLogin,
  onSetupClick,
  onJumpToDemo,
}: FrontpageHeroProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [copyIdx, setCopyIdx] = useState(() =>
    Math.floor(Math.random() * LOGS_HERO_COPIES.length)
  );
  const copy = LOGS_HERO_COPIES[copyIdx] ?? LOGS_HERO_COPIES[0];
  const eyebrow = lang === 'en' ? copy.eyebrowEn : copy.eyebrowId;
  const headlineLines = lang === 'en' ? copy.headlineLinesEn : copy.headlineLinesId;
  const subheadline = lang === 'en' ? copy.subheadlineEn : copy.subheadlineId;
  const primaryCta = lang === 'en' ? copy.primaryCtaEn : copy.primaryCtaId;
  const secondaryDemoCta = lang === 'en' ? copy.secondaryDemoCtaEn : copy.secondaryDemoCtaId;
  const secondaryJumpCta = lang === 'en' ? copy.secondaryJumpCtaEn : copy.secondaryJumpCtaId;
  const microCopy = lang === 'en' ? copy.microCopyEn : copy.microCopyId;
  const useDemoButton = Boolean(demoLoginEnabled && onDemoLogin && !copy.preferJumpSecondary);

  const handleCycleThemeAndCopy = () => {
    setCopyIdx((prev) => (prev + 1) % LOGS_HERO_COPIES.length);
    onNextTheme();
  };

  useEffect(() => {
    setImgFailed(false);
  }, [theme.img]);

  return (
    <section
      id="hero-top"
      className="relative text-white overflow-hidden transition-[background] duration-500"
      style={{ background: theme.bgGradient }}
      aria-label="logs.my.id"
    >
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-8 lg:min-h-[calc(100vh-80px)] flex flex-col justify-between gap-8">
        {/* Main 2-Column Editorial Hero Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.08fr)_minmax(340px,0.88fr)] gap-10 lg:gap-14 items-center my-auto">
          {/* Left Copy Column */}
          <div className="max-w-[600px]">
            {eyebrow && (
              <p
                className="text-xs sm:text-[13px] font-semibold tracking-wide mb-4"
                style={{ color: theme.accentText }}
              >
                {eyebrow}
              </p>
            )}

            <h1 className="text-[clamp(30px,4vw,52px)] font-extrabold tracking-tight leading-[1.12] text-white [text-wrap:balance]">
              {headlineLines.map((line, i) => (
                <span key={i} className={headlineLines.length > 1 ? 'block' : undefined}>
                  {line}
                </span>
              ))}
            </h1>

            <p className="mt-5 text-[15.5px] sm:text-[17.5px] leading-relaxed text-slate-200/90 max-w-[540px]">
              {subheadline}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              {googleClientId ? (
                <GoogleSignInButton
                  clientId={googleClientId}
                  lang={lang}
                  onCredential={onGoogleCredential}
                />
              ) : (
                <button
                  type="button"
                  onClick={onSetupClick}
                  className="inline-flex items-center justify-center gap-2.5 h-11 px-5 rounded-xl text-sm font-semibold text-white shadow-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  style={{ backgroundColor: theme.accent }}
                >
                  <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="currentColor"
                      d="M21.35 11.1h-9.18v2.73h5.51c-.24 1.27-.96 2.34-2.05 3.06v2.54h3.32c1.94-1.79 3.06-4.43 3.06-7.55 0-.73-.06-1.44-.18-2.12z"
                      opacity="0.95"
                    />
                    <path
                      fill="currentColor"
                      d="M12.17 22c2.77 0 5.09-.92 6.79-2.49l-3.32-2.54c-.92.62-2.1.98-3.47.98-2.67 0-4.93-1.8-5.74-4.22H3v2.62C4.69 19.71 8.15 22 12.17 22z"
                      opacity="0.82"
                    />
                    <path
                      fill="currentColor"
                      d="M6.43 13.73A6.13 6.13 0 0 1 6.1 12c0-.6.11-1.18.31-1.73V7.65H3a9.98 9.98 0 0 0 0 8.7l3.43-2.62z"
                      opacity="0.72"
                    />
                    <path
                      fill="currentColor"
                      d="M12.17 6.05c1.5 0 2.85.52 3.91 1.53l2.93-2.93C17.25 3.01 14.93 2 12.17 2 8.15 2 4.69 4.29 3 7.65l3.43 2.62c.81-2.42 3.07-4.22 5.74-4.22z"
                      opacity="0.88"
                    />
                  </svg>
                  {primaryCta}
                </button>
              )}

              {useDemoButton ? (
                <button
                  type="button"
                  onClick={onDemoLogin}
                  disabled={demoLoading}
                  className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl text-sm font-semibold text-white border border-white/25 backdrop-blur-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                  style={{ backgroundColor: theme.btnSecBg }}
                >
                  <UserCheck className="h-4 w-4 shrink-0" />
                  {demoLoading
                    ? lang === 'en'
                      ? 'Opening Demo…'
                      : 'Membuka Demo…'
                    : secondaryDemoCta}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onJumpToDemo}
                  className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl text-sm font-semibold text-white border border-white/20 backdrop-blur-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  style={{ backgroundColor: theme.btnSecBg }}
                >
                  {secondaryJumpCta}
                  <ArrowDown className="h-4 w-4" />
                </button>
              )}
            </div>

            {microCopy && (
              <p className="mt-5 text-xs sm:text-[13px] text-slate-300/85">
                {microCopy}
              </p>
            )}
          </div>

          {/* Right Portrait + Floating Glass Cards (mirroring komen.web.id) */}
          <div className="relative mx-auto w-full max-w-[400px] lg:max-w-[440px]">
            <div className="relative aspect-[3/4] w-full rounded-[22px] overflow-hidden border border-white/15 shadow-2xl bg-slate-900">
              {!imgFailed ? (
                <img
                  src={theme.img}
                  alt={lang === 'en' ? theme.altEn : theme.altId}
                  referrerPolicy="no-referrer"
                  loading="eager"
                  onError={() => setImgFailed(true)}
                  className="h-full w-full object-cover object-top"
                />
              ) : (
                <div
                  className="h-full w-full flex items-end p-6"
                  style={{ background: theme.bgGradient }}
                >
                  <p className="text-sm font-semibold text-white/80">logs.my.id</p>
                </div>
              )}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent"
              />
            </div>

            {/* Top Floating Glass Card */}
            <div
              className="absolute top-5 -left-3 sm:-left-6 rounded-2xl px-4 py-3 backdrop-blur-md shadow-xl border"
              style={{ backgroundColor: theme.glassBg, borderColor: theme.glassBorder }}
            >
              <div className="text-[15px] font-bold text-white tabular-nums">
                {lang === 'en' ? '7 Categories · 31 Days' : '7 Kategori · 31 Hari'}
              </div>
              <div className="text-[11.5px] text-slate-200/85 mt-0.5">
                {lang === 'en'
                  ? 'Meals, spending, work & diary'
                  : 'Makan, belanja, kerja & diary'}
              </div>
            </div>

            {/* Bottom Floating Glass Card */}
            <div
              className="absolute bottom-5 left-3 right-3 sm:-left-5 sm:right-6 rounded-2xl px-4 py-3.5 backdrop-blur-md shadow-xl border"
              style={{ backgroundColor: theme.glassBg, borderColor: theme.glassBorder }}
            >
              <div
                className="text-[11.5px] font-semibold font-mono tabular-nums"
                style={{ color: theme.accentText }}
              >
                {lang === 'en' ? 'New log · 08:15' : 'Catatan baru · 08:15'}
              </div>
              <p className="text-[13px] text-white/95 mt-1 leading-snug">
                {lang === 'en'
                  ? '“Morning oats, iced coffee less sugar. Wrapped up the weekly recap before noon.”'
                  : '“Sarapan nasi uduk & kopi susu less sugar. Rekap mingguan selesai sebelum siang.”'}
              </p>
              <div className="text-[11px] text-slate-300/85 mt-1.5">
                {lang === 'en'
                  ? 'Private by default · Optional public link'
                  : 'Privat bawaan · Tautan publik opsional'}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar (scroll cue + rotating theme switcher) */}
        <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-4 flex-wrap text-xs text-slate-300/90">
          <button
            type="button"
            onClick={onJumpToDemo}
            className="inline-flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer"
          >
            {lang === 'en'
              ? 'Scroll down to try the interactive calendar'
              : 'Gulir ke bawah untuk mencoba kalender interaktif'}
            <ArrowDown className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={handleCycleThemeAndCopy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>
              {lang === 'en' ? 'Theme: ' : 'Tema: '}
              <strong className="font-semibold text-white">{theme.name}</strong>
            </span>
            <RefreshCw className="h-3 w-3 opacity-80" />
          </button>
        </div>
      </div>
    </section>
  );
}
