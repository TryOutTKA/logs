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
  widescreenSafeZone?: boolean;
}

export const LOGS_HERO_THEMES: HeroTheme[] = [
  {
    id: 'solo-creator-plum',
    name: 'Royal Plum Creator',
    img: '/images/hero-solo-woman-38c.webp',
    altId: 'Wanita kreator berhijab menulis catatan pagi di meja kayu ek dengan pencahayaan alami tenang',
    altEn: 'Southeast Asian creator in hijab calmly writing morning notes at a light oak desk',
    widescreenSafeZone: true,
    bgGradient:
      'radial-gradient(62% 72% at 76% 30%, rgba(124,58,237,0.22) 0%, transparent 64%), linear-gradient(155deg, #0d0917 0%, #171026 52%, #1d142c 100%)',
    accent: '#7c3aed',
    accentHover: '#6d28d9',
    accentText: '#ddd6fe',
    glassBg: 'rgba(22, 15, 38, 0.76)',
    glassBorder: 'rgba(221, 214, 254, 0.22)',
    btnSecBg: 'rgba(30, 20, 52, 0.68)',
    btnSecHover: 'rgba(46, 30, 78, 0.85)',
  },
  {
    id: 'solo-morning',
    name: 'Royal Plum Morning',
    img: '/images/hero-solo-woman-morning.webp',
    altId: 'Wanita pekerja menulis catatan harian di buku linen pada pagi hari dengan ruang kerja tenang',
    altEn: 'Southeast Asian creator calmly writing morning notes in a linen notebook at a light oak desk',
    widescreenSafeZone: true,
    bgGradient:
      'radial-gradient(62% 72% at 76% 30%, rgba(124,58,237,0.22) 0%, transparent 64%), linear-gradient(155deg, #0d0917 0%, #171026 52%, #1d142c 100%)',
    accent: '#7c3aed',
    accentHover: '#6d28d9',
    accentText: '#ddd6fe',
    glassBg: 'rgba(22, 15, 38, 0.76)',
    glassBorder: 'rgba(221, 214, 254, 0.22)',
    btnSecBg: 'rgba(30, 20, 52, 0.68)',
    btnSecHover: 'rgba(46, 30, 78, 0.85)',
  },
  {
    id: 'solo-man-desk',
    name: 'Slate Amber Desk',
    img: '/images/hero-solo-man-desk.webp',
    altId: 'Pria pekerja meninjau ringkasan waktu dan pengeluaran harian di meja kerja sore dengan lampu hangat',
    altEn: 'Southeast Asian man reviewing a calm daily time and expense summary at his desk in late afternoon',
    widescreenSafeZone: true,
    bgGradient:
      'radial-gradient(62% 72% at 76% 30%, rgba(245,158,11,0.18) 0%, transparent 64%), radial-gradient(48% 58% at 22% 80%, rgba(99,102,241,0.16) 0%, transparent 68%), linear-gradient(155deg, #0b1018 0%, #131a26 52%, #1a1f2e 100%)',
    accent: '#d97706',
    accentHover: '#b45309',
    accentText: '#fde68a',
    glassBg: 'rgba(17, 24, 39, 0.76)',
    glassBorder: 'rgba(253, 230, 138, 0.22)',
    btnSecBg: 'rgba(24, 32, 48, 0.68)',
    btnSecHover: 'rgba(36, 48, 72, 0.85)',
  },
  {
    id: 'team-standup',
    name: 'Indigo Team Standup',
    img: '/images/hero-team-standup.webp',
    altId: 'Tiga profesional muda berdiskusi santai saat check-in pagi di meja kayu dengan catatan dan laptop',
    altEn: 'Three diverse young professionals having a relaxed morning check-in around a communal wooden table',
    widescreenSafeZone: true,
    bgGradient:
      'radial-gradient(62% 72% at 76% 30%, rgba(99,102,241,0.20) 0%, transparent 64%), radial-gradient(48% 58% at 20% 82%, rgba(148,163,184,0.14) 0%, transparent 68%), linear-gradient(155deg, #0c1020 0%, #161d33 52%, #1f2740 100%)',
    accent: '#4f46e5',
    accentHover: '#4338ca',
    accentText: '#c7d2fe',
    glassBg: 'rgba(20, 27, 48, 0.76)',
    glassBorder: 'rgba(199, 210, 254, 0.22)',
    btnSecBg: 'rgba(26, 35, 60, 0.68)',
    btnSecHover: 'rgba(38, 50, 84, 0.85)',
  },
  {
    id: 'group-cafe',
    name: 'Sand Cafe Group',
    img: '/images/hero-group-cafe.webp',
    altId: 'Dua rekan kerja di kafe Jakarta membandingkan catatan aktivitas harian di tablet dengan dua cangkir teh',
    altEn: 'Two Jakarta coworkers quietly comparing handwritten activity notes on a tablet at a glass-walled cafe',
    widescreenSafeZone: true,
    bgGradient:
      'radial-gradient(62% 72% at 76% 30%, rgba(167,139,250,0.18) 0%, transparent 64%), radial-gradient(48% 58% at 20% 82%, rgba(214,180,132,0.14) 0%, transparent 68%), linear-gradient(155deg, #12101a 0%, #1b1826 52%, #242030 100%)',
    accent: '#8b5cf6',
    accentHover: '#7c3aed',
    accentText: '#e9d5ff',
    glassBg: 'rgba(26, 22, 38, 0.76)',
    glassBorder: 'rgba(233, 213, 255, 0.22)',
    btnSecBg: 'rgba(34, 29, 48, 0.68)',
    btnSecHover: 'rgba(48, 41, 68, 0.85)',
  },
  {
    id: 'company-dusk',
    name: 'Midnight Silver Ops',
    img: '/images/hero-company-dusk.webp',
    altId: 'Kepala operasional di Jakarta meninjau ringkasan shift harian di ruang rapat kaca saat senja',
    altEn: 'Jakartan operations lead reviewing a concise shift overview on a tablet inside a glass meeting room at dusk',
    widescreenSafeZone: true,
    bgGradient:
      'radial-gradient(62% 72% at 76% 30%, rgba(139,92,246,0.20) 0%, transparent 64%), radial-gradient(48% 58% at 20% 82%, rgba(148,163,184,0.14) 0%, transparent 68%), linear-gradient(155deg, #0b0d17 0%, #131626 52%, #1b1e33 100%)',
    accent: '#7c3aed',
    accentHover: '#6d28d9',
    accentText: '#e2e8f0',
    glassBg: 'rgba(17, 20, 36, 0.76)',
    glassBorder: 'rgba(203, 213, 225, 0.22)',
    btnSecBg: 'rgba(24, 28, 48, 0.68)',
    btnSecHover: 'rgba(36, 42, 70, 0.85)',
  },
  {
    id: 'solo-woman-home',
    name: 'Warm Home Family',
    img: '/images/hero-solo-woman-sexy.webp',
    altId: 'Ibu muda Indonesia menghitung pengeluaran rumah tangga di laptop di meja makan rumah sementara suami dan anak bermain di lantai latar belakang',
    altEn: 'Young Indonesian mother organizing household expenses on a laptop at home while her husband and child play on the living room rug',
    widescreenSafeZone: true,
    bgGradient:
      'radial-gradient(62% 72% at 76% 30%, rgba(168,85,247,0.18) 0%, transparent 64%), radial-gradient(48% 58% at 20% 82%, rgba(217,119,6,0.14) 0%, transparent 68%), linear-gradient(155deg, #140e1a 0%, #211626 52%, #2b1d30 100%)',
    accent: '#9333ea',
    accentHover: '#7e22ce',
    accentText: '#e9d5ff',
    glassBg: 'rgba(30, 19, 38, 0.76)',
    glassBorder: 'rgba(233, 213, 255, 0.22)',
    btnSecBg: 'rgba(38, 25, 48, 0.68)',
    btnSecHover: 'rgba(54, 35, 68, 0.85)',
  },
  {
    id: 'emerald',
    name: 'Emerald Editorial',
    img: '/images/hero-emerald-editor.webp',
    altId: 'Ilustrasi ruang kerja logs.my.id tema Emerald Editorial',
    altEn: 'logs.my.id workspace preview in Emerald Editorial theme',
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
    img: '/images/hero-midnight-editor.webp',
    altId: 'Ilustrasi ruang kerja logs.my.id tema Midnight Glass',
    altEn: 'logs.my.id workspace preview in Midnight Glass theme',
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
    img: '/images/hero-terracotta-hijab.webp',
    altId: 'Ilustrasi ruang kerja logs.my.id tema Warm Terracotta',
    altEn: 'logs.my.id workspace preview in Warm Terracotta theme',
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
    img: '/images/hero-violet-editor.webp',
    altId: 'Ilustrasi ruang kerja logs.my.id tema Royal Violet',
    altEn: 'logs.my.id workspace preview in Royal Violet theme',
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
    img: '/images/hero-rose-noir-hijab.webp',
    altId: 'Ilustrasi ruang kerja logs.my.id tema Rose Noir',
    altEn: 'logs.my.id workspace preview in Rose Noir theme',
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
    img: '/images/hero-oceanic-teal-editor.webp',
    altId: 'Ilustrasi ruang kerja logs.my.id tema Oceanic Teal',
    altEn: 'logs.my.id workspace preview in Oceanic Teal theme',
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
    img: '/images/hero-crimson-glasses.webp',
    altId: 'Ilustrasi ruang kerja logs.my.id tema Crimson Studio',
    altEn: 'logs.my.id workspace preview in Crimson Studio theme',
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
    img: '/images/hero-teal-glasses.webp',
    altId: 'Ilustrasi ruang kerja logs.my.id tema Teal Slate',
    altEn: 'logs.my.id workspace preview in Teal Slate theme',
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
    img: '/images/hero-amber-glasses.webp',
    altId: 'Ilustrasi ruang kerja logs.my.id tema Amber Espresso',
    altEn: 'logs.my.id workspace preview in Amber Espresso theme',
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
    eyebrowId: 'Catatan Harian + Uang · Login Google',
    eyebrowEn: 'Daily Life + Money Log · Sign in with Google',
    headlineLinesId: ['Catat hidup dan uangmu', 'dalam satu timeline.'],
    headlineLinesEn: ['Log your days and money', 'in one timeline.'],
    subheadlineId:
      'Makan, belanja, kerja, dan pemasukan — semua masuk dengan jam yang akurat. Tanpa spreadsheet, tanpa banyak aplikasi, dan privasi tetap di tanganmu.',
    subheadlineEn:
      'Meals, spending, work, and income — all captured with exact timestamps. No spreadsheets, no app clutter, and privacy stays in your hands.',
    primaryCtaId: 'Mulai dengan Google',
    primaryCtaEn: 'Start with Google',
    secondaryDemoCtaId: 'Coba Akun Demo',
    secondaryDemoCtaEn: 'Try Demo Account',
    secondaryJumpCtaId: 'Lihat Demo Kalender',
    secondaryJumpCtaEn: 'Try Calendar Demo',
    microCopyId: 'Gratis · Tanpa coding · Kalender & timeline bisa privat',
    microCopyEn: 'Free · No coding · Private calendar & timeline control',
  },
  {
    id: 'freelance',
    eyebrowId: 'Untuk yang kerjanya tidak 9–5',
    eyebrowEn: 'For non-9-to-5 schedules',
    headlineLinesId: ['Pemasukan dan hari-harimu', 'tercatat di satu tempat.'],
    headlineLinesEn: ['Your income and daily flow', 'tracked in one place.'],
    subheadlineId:
      'Catat project, meeting, pengeluaran operasional, sampai istirahat — lengkap dengan jam. Cocok untuk yang penghasilannya tidak tetap dan malas buka banyak aplikasi.',
    subheadlineEn:
      'Log projects, meetings, work expenses, and breaks — complete with exact timestamps. Built for irregular income without juggling multiple apps.',
    primaryCtaId: 'Mulai Catat Sekarang',
    primaryCtaEn: 'Start Logging Now',
    secondaryDemoCtaId: 'Coba Akun Demo',
    secondaryDemoCtaEn: 'Try Demo Account',
    secondaryJumpCtaId: 'Lihat Demo Kalender',
    secondaryJumpCtaEn: 'Try Calendar Demo',
    microCopyId: 'Gratis · Tanpa spreadsheet · Arus kas & aktivitas satu timeline',
    microCopyEn: 'Free · No spreadsheets · Cash flow & activities in one timeline',
  },
  {
    id: 'ibu-rumah-tangga',
    eyebrowId: 'Keuangan rumah + rutinitas harian',
    eyebrowEn: 'Home budget + daily routines',
    headlineLinesId: ['Semua pengeluaran dan kegiatan rumah', 'tersusun rapi setiap hari.'],
    headlineLinesEn: ['Every household expense and routine', 'neatly organized each day.'],
    subheadlineId:
      'Dari belanja sayur, masak, sampai pengeluaran tak terduga — tercatat dengan waktu yang jelas. Ringan, privat, dan tidak ribet.',
    subheadlineEn:
      'From groceries and cooking to unexpected errands — every note comes with clear timestamps. Lightweight, private, and fuss-free.',
    primaryCtaId: 'Mulai dengan Google',
    primaryCtaEn: 'Start with Google',
    secondaryDemoCtaId: 'Coba Akun Demo',
    secondaryDemoCtaEn: 'Try Demo Account',
    secondaryJumpCtaId: 'Lihat Demo Kalender',
    secondaryJumpCtaEn: 'Try Calendar Demo',
    microCopyId: 'Ringan · Default privat · Tanpa rumus rumit',
    microCopyEn: 'Lightweight · Private by default · No complex formulas',
  },
  {
    id: 'mahasiswa',
    eyebrowId: 'Uang saku + aktivitas harian',
    eyebrowEn: 'Allowance + daily activities',
    headlineLinesId: ['Jangan biarkan hari dan uangmu', 'lewat tanpa tercatat.'],
    headlineLinesEn: ['Do not let your days and money', 'slip by unrecorded.'],
    subheadlineId:
      'Catat makan, transport, tugas, dan pengeluaran kecil dalam satu timeline. Sederhana, cepat, dan kamu yang kendalikan privasinya.',
    subheadlineEn:
      'Track meals, commutes, assignments, and small expenses in one timeline. Simple, fast, and you control what stays private.',
    primaryCtaId: 'Coba Gratis Sekarang',
    primaryCtaEn: 'Try Free Now',
    secondaryDemoCtaId: 'Coba Akun Demo',
    secondaryDemoCtaEn: 'Try Demo Account',
    secondaryJumpCtaId: 'Lihat Demo Kalender',
    secondaryJumpCtaEn: 'Try Calendar Demo',
    microCopyId: 'Cepat dicatat · Gratis · Privasi di tanganmu',
    microCopyEn: 'Quick entry · Free · Privacy in your hands',
  },
  {
    id: 'mobile-short',
    eyebrowId: 'Timeline Harian + Uang',
    eyebrowEn: 'Daily + Money Timeline',
    headlineLinesId: ['Catat hari & uangmu.', 'Cepat, rapi, privat.'],
    headlineLinesEn: ['Log days & money.', 'Fast, neat, private.'],
    subheadlineId:
      'Makan, belanja, kerja, dan pemasukan tercatat dengan jam akurat. Satu aplikasi ringan tanpa ribet.',
    subheadlineEn:
      'Meals, spending, work, and income logged to the minute. One lightweight app, zero clutter.',
    primaryCtaId: 'Mulai Gratis',
    primaryCtaEn: 'Start Free',
    secondaryDemoCtaId: 'Coba Demo',
    secondaryDemoCtaEn: 'Try Demo',
    secondaryJumpCtaId: 'Lihat Demo',
    secondaryJumpCtaEn: 'View Demo',
    microCopyId: 'Gratis · Default privat',
    microCopyEn: 'Free · Private by default',
  },
  {
    id: 'emotional',
    eyebrowId: 'Satu tempat untuk perjalanan harianmu',
    eyebrowEn: 'A calm home for your everyday story',
    headlineLinesId: ['Setiap hari dan rupiahmu', 'layak diingat dengan tenang.'],
    headlineLinesEn: ['Every day and every coin', 'deserves to be remembered calmly.'],
    subheadlineId:
      'Bukan sekadar daftar pengeluaran — ini jejak kecil tentang apa yang kamu lalui, kamu perjuangkan, dan kamu syukuri setiap hari. Rapi, hangat, dan selalu privat.',
    subheadlineEn:
      'More than a spending ledger — it is a quiet record of what you worked through, built, and appreciated each day. Organized, warm, and always private.',
    primaryCtaId: 'Mulai Ceritamu Hari Ini',
    primaryCtaEn: 'Start Your Story Today',
    secondaryDemoCtaId: 'Coba Akun Demo',
    secondaryDemoCtaEn: 'Try Demo Account',
    secondaryJumpCtaId: 'Lihat Demo Kalender',
    secondaryJumpCtaEn: 'Try Calendar Demo',
    microCopyId: 'Tanpa tekanan · Default privat · Siap dibuka kapan saja',
    microCopyEn: 'No pressure · Private by default · Ready whenever you open it',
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
  const [copyIdx, setCopyIdx] = useState(() => {
    const count = LOGS_HERO_COPIES.length;
    if (count <= 1) return 0;
    try {
      const prevRaw = sessionStorage.getItem('logs_last_hero_copy');
      const prev = prevRaw !== null ? Number.parseInt(prevRaw, 10) : NaN;
      const next = Number.isInteger(prev) && prev >= 0 && prev < count
        ? (prev + 1 + Math.floor(Math.random() * (count - 1))) % count
        : Math.floor(Math.random() * count);
      sessionStorage.setItem('logs_last_hero_copy', String(next));
      return next;
    } catch {
      return Math.floor(Math.random() * count);
    }
  });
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
      {theme.widescreenSafeZone && !imgFailed ? (
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none">
          <img
            src={theme.img}
            alt=""
            referrerPolicy="no-referrer"
            loading="eager"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover object-[70%_25%] lg:object-right"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, rgba(15,10,28,0.78) 0%, rgba(15,10,28,0.35) 55%, rgba(15,10,28,0.05) 100%)',
            }}
          />
          <div
            className="absolute inset-0 lg:hidden"
            style={{
              background:
                'linear-gradient(180deg, rgba(15,10,28,0.45) 0%, rgba(15,10,28,0.74) 100%)',
            }}
          />
        </div>
      ) : null}
      <div className="relative z-10 max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-8 lg:min-h-[calc(100vh-80px)] flex flex-col justify-between gap-8">
        {/* Main 2-Column Editorial Hero Grid */}
        <div
          className={`grid grid-cols-1 gap-10 lg:gap-14 items-center my-auto ${
            theme.widescreenSafeZone
              ? 'lg:grid-cols-[minmax(0,1.02fr)_minmax(340px,0.98fr)]'
              : 'lg:grid-cols-[minmax(0,1.08fr)_minmax(340px,0.88fr)]'
          }`}
        >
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

            <p className="mt-5 text-xs sm:text-[13px] text-slate-200/90 leading-relaxed">
              {lang === 'en'
                ? 'Private by default · No likes, view counts, or clickable public profiles.'
                : 'Privat secara default · Tanpa like, view count, atau profil publik yang bisa diklik.'}
            </p>
          </div>

          {/* Right Portrait + Floating Glass Cards (omitted on widescreen safe-zone backdrop so subject stays clear) */}
          {theme.widescreenSafeZone ? (
            <div className="hidden lg:block min-h-[420px]" aria-hidden="true" />
          ) : (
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
              <div className="text-[14.5px] font-bold text-white tabular-nums">
                {lang === 'en' ? '7 Core + Custom Categories · 31 Days' : '7 Kategori Inti + Kustom · 31 Hari'}
              </div>
              <div className="text-[11.5px] text-slate-200/85 mt-0.5">
                {lang === 'en'
                  ? 'Meals, spending, work & diary (18+ options)'
                  : 'Makan, belanja, kerja & diary (hingga 18+ opsi)'}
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
          )}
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
