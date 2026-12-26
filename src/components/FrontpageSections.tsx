import { Check } from 'lucide-react';
import type { UiLang } from '../types';

interface FrontpageSectionsProps {
  lang: UiLang;
  onStartClick: () => void;
}

export function FrontpageBenefits({ lang }: { lang: UiLang }) {
  const items =
    lang === 'en'
      ? [
          {
            title: 'Ready immediately, no setup',
            desc: 'Sign in with Google and start logging right away. Nothing to install or embed.',
          },
          {
            title: '31-day calendar & HH:mm log',
            desc: 'Every meal, expense, task, and reflection is sorted cleanly by date, hour, and minute.',
          },
          {
            title: 'Independent privacy controls',
            desc: 'Keep your calendar and timeline private, or open either one at logs.my.id/@username.',
          },
          {
            title: 'Free, fast & protected',
            desc: 'Clean personal workspace protected by Turnstile, rate limits, and link checks.',
          },
        ]
      : [
          {
            title: 'Langsung pakai, tanpa pasang kode',
            desc: 'Masuk dengan akun Google dan langsung mencatat. Tidak ada widget yang perlu dipasang.',
          },
          {
            title: 'Kalender 31 hari & jam:menit',
            desc: 'Semua catatan makan, belanja, kerja, dan diary tersusun rapi menurut tanggal dan waktu.',
          },
          {
            title: 'Privasi kalender & timeline terpisah',
            desc: 'Pilih sendiri apakah kalender dan timeline Anda privat atau dibuka di logs.my.id/@username.',
          },
          {
            title: 'Gratis, ringan & anti-spam',
            desc: 'Ruang catatan rapi yang dilindungi Turnstile, batas kecepatan, dan filter tautan.',
          },
        ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-6 mt-8 pt-7 border-t border-slate-200/90">
      {items.map((item) => (
        <div key={item.title} className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="mt-0.5 h-6 w-6 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 inline-flex items-center justify-center shrink-0"
          >
            <Check className="h-3.5 w-3.5 stroke-[2.6]" />
          </span>
          <div className="min-w-0">
            <strong className="block text-[15px] font-bold text-slate-900 leading-snug">
              {item.title}
            </strong>
            <span className="block text-[13.5px] text-slate-600 mt-1 leading-relaxed">
              {item.desc}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

export function FrontpageSections({ lang, onStartClick }: FrontpageSectionsProps) {
  const steps =
    lang === 'en'
      ? [
          {
            num: '1',
            title: 'Sign in with your Google account',
            desc: 'No extra passwords to remember. One click creates your personal diary space at logs.my.id.',
          },
          {
            num: '2',
            title: 'Log daily moments in seconds',
            desc: 'Pick one of 7 categories (Meals, Drinks, Spending, Income, Menstrual, Work, Diary), exact time, and optional amount.',
          },
          {
            num: '3',
            title: 'Control privacy & share when ready',
            desc: 'Toggle calendar and timeline visibility independently, hide amounts or cycle notes on public view, or share single logs to WhatsApp & X.',
          },
        ]
      : [
          {
            num: '1',
            title: 'Masuk dengan akun Google',
            desc: 'Tidak perlu membuat kata sandi baru. Satu klik langsung membuka ruang catatan harian pribadi Anda di logs.my.id.',
          },
          {
            num: '2',
            title: 'Catat aktivitas dalam hitungan detik',
            desc: 'Pilih salah satu dari 7 kategori (Makan, Minum, Belanja, Uang Masuk, Menstrual, Pekerjaan, Diary), jam:menit, dan nominal opsional.',
          },
          {
            num: '3',
            title: 'Atur privasi & bagikan seperlunya',
            desc: 'Atur apakah kalender dan timeline dibuka umum atau tetap privat, sembunyikan nominal Rp atau catatan menstrual, serta bagikan ke WhatsApp & X.',
          },
        ];

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-5 py-12 sm:py-16 space-y-8">
      {/* 3-Step Guide (replaces komen.web.id's "Cara Pasang" widget steps) */}
      <section
        id="cara-mulai"
        className="bg-white border border-slate-200 rounded-[18px] p-6 sm:p-9 scroll-mt-20"
      >
        <div className="flex items-end justify-between gap-4 flex-wrap mb-6">
          <div>
            <h2 className="text-[clamp(22px,2.4vw,30px)] font-extrabold tracking-tight text-slate-900">
              {lang === 'en' ? 'Start Logging in 3 Simple Steps' : 'Cara Mulai dalam 3 Langkah'}
            </h2>
            <p className="text-[15px] text-slate-600 mt-1">
              {lang === 'en'
                ? 'No website, no coding, and no widget installation required.'
                : 'Tanpa website sendiri, tanpa coding, dan tidak perlu memasang widget apa pun.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onStartClick}
            className="px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {lang === 'en' ? 'Create Your Diary' : 'Mulai Catatan Sekarang'}
          </button>
        </div>

        <div className="divide-y divide-slate-200">
          {steps.map((s) => (
            <div key={s.num} className="py-5 first:pt-1 last:pb-0 flex items-start gap-4 sm:gap-5">
              <span className="h-10 w-10 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 font-extrabold text-base inline-flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                {s.num}
              </span>
              <div className="min-w-0">
                <h3 className="text-[17px] sm:text-[19px] font-bold text-slate-900 leading-snug">
                  {s.title}
                </h3>
                <p className="text-[14.5px] sm:text-[15.5px] text-slate-600 mt-1 leading-relaxed max-w-3xl">
                  {s.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 2-Column Trust & Privacy Cards (exact mirror of komen.web.id's trust section) */}
      <section
        id="gratis-privasi"
        className="grid grid-cols-1 md:grid-cols-2 gap-5 scroll-mt-20"
        aria-label={lang === 'en' ? 'Free and Privacy Guarantee' : 'Gratis dan Keamanan Privasi'}
      >
        <div className="bg-white border border-slate-200 rounded-[18px] p-6 sm:p-8">
          <h2 className="text-[20px] sm:text-[23px] font-bold tracking-tight text-slate-900 mb-2">
            {lang === 'en' ? 'Free & Focused Personal Space' : 'Gratis & Nyaman untuk Harian'}
          </h2>
          <p className="text-[15px] text-slate-600 leading-relaxed mb-4">
            {lang === 'en'
              ? 'logs.my.id is built to keep your everyday records calm, fast, and uncluttered.'
              : 'logs.my.id dirancang agar pencatatan harian Anda tetap tenang, cepat, dan tidak terganggu.'}
          </p>
          <ul className="space-y-2.5 text-[14.5px] text-slate-800">
            {(lang === 'en'
              ? [
                  'Clean personal journal workspace with zero pop-ups',
                  'No hidden monthly note caps or paywalls',
                  'Export your full backup as JSON or CSV anytime',
                ]
              : [
                  'Ruang catatan harian tetap rapi dan tanpa pop-up mengganggu',
                  'Tidak ada batasan kuota catatan atau biaya langganan tersembunyi',
                  'Bebas ekspor cadangan seluruh catatan ke format JSON atau CSV kapan saja',
                ]
            ).map((line) => (
              <li key={line} className="flex items-start gap-2.5 leading-snug">
                <Check className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5 stroke-[2.5]" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-white border border-slate-200 rounded-[18px] p-6 sm:p-8">
          <h2 className="text-[20px] sm:text-[23px] font-bold tracking-tight text-slate-900 mb-2">
            {lang === 'en' ? 'Privacy & Anti-Spam Protection' : 'Privasi & Perlindungan Anti-Spam'}
          </h2>
          <p className="text-[15px] text-slate-600 leading-relaxed mb-4">
            {lang === 'en'
              ? 'Every account starts private. You decide exactly what appears on your public page.'
              : 'Setiap akun baru bersifat privat secara bawaan. Anda menentukan sendiri apa yang boleh tampil ke umum.'}
          </p>
          <ul className="space-y-2.5 text-[14.5px] text-slate-800">
            {(lang === 'en'
              ? [
                  'Separate toggles for public calendar grid and timeline notes',
                  'Server strips Rupiah amounts and menstrual logs when hidden',
                  'Protected by Google verification, Turnstile, and IP-prefix rate limits',
                ]
              : [
                  'Kontrol terpisah untuk membuka atau menutup kalender dan timeline',
                  'Nominal Rp dan kategori menstrual otomatis dihapus server pada halaman publik',
                  'Dilindungi verifikasi Google, Turnstile, honeypot, dan batas kecepatan',
                ]
            ).map((line) => (
              <li key={line} className="flex items-start gap-2.5 leading-snug">
                <Check className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5 stroke-[2.5]" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
