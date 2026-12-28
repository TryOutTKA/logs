import type { MouseEvent } from 'react';
import { ArrowLeft, BookOpen, HelpCircle } from 'lucide-react';
import type { UiLang } from '../types';
import { CORE_FAQ_ITEMS_EN, CORE_FAQ_ITEMS_ID } from '../seo/routeSeo';

export type GuideSlug = 'panduan' | 'faq';

interface GuideFaqPageProps {
  slug: GuideSlug;
  lang: UiLang;
  onNavigate: (path: string) => void;
}

export function GuideFaqPage({ slug, lang, onNavigate }: GuideFaqPageProps) {
  const isEn = lang === 'en';

  const handleLink = (path: string) => (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(path);
  };

  const faqItems = isEn ? CORE_FAQ_ITEMS_EN : CORE_FAQ_ITEMS_ID;

  const useCases = isEn
    ? [
        {
          title: 'Household & Young Family Budgeting',
          desc: 'Separate daily groceries, diapers, electricity tokens, and children’s school fees using custom categories without mixing personal pocket spending.',
          tags: 'Groceries · Bills · Family Savings',
        },
        {
          title: 'Small Business & Coffee Stand Owners (UMKM)',
          desc: 'Record early-morning market ingredient purchases separately from daily closing cash intake so real profit margins remain clear at month end.',
          tags: 'Inventory · Daily Cash In · Operating Cost',
        },
        {
          title: 'Shift Workers, Healthcare & Drivers',
          desc: 'Track rotating morning/night shifts, sleep hours, meal times, and daily fuel or maintenance costs inside one 31-day grid.',
          tags: 'Work Shifts · Sleep · Fuel & Health',
        },
        {
          title: 'Students & Freelancers',
          desc: 'Keep monthly allowances or milestone payments organized alongside rent, reading habits, and study progress with exact hour:minute timestamps.',
          tags: 'Study · Freelance Income · Rent',
        },
      ]
    : [
        {
          title: 'Pengelola Keuangan Rumah Tangga & Ibu Muda',
          desc: 'Pisahkan belanja sayur harian, popok anak, token listrik, dan iuran sekolah memakai kategori kustom tanpa tercampur dengan jajan pribadi.',
          tags: 'Belanja Dapur · Tagihan · Kebutuhan Anak',
        },
        {
          title: 'Pemilik Warung, Kedai Kopi & UMKM',
          desc: 'Catat kulakan bahan baku pagi hari terpisah dari uang masuk tutup kas malam hari agar selisih modal dan profit bersih terlihat rapi tiap bulan.',
          tags: 'Kulakan Bahan · Uang Masuk · Operasional',
        },
        {
          title: 'Pekerja Shift, Tenaga Medis & Pengemudi',
          desc: 'Pantau jadwal jaga pagi atau malam, jam tidur, waktu makan, hingga biaya bensin dan servis harian dalam satu kalender 31 hari.',
          tags: 'Jadwal Shift · Tidur · Bensin & Kesehatan',
        },
        {
          title: 'Mahasiswa Rantau & Pekerja Lepas',
          desc: 'Kontrol uang kiriman bulanan atau termin proyek lepas bersama tagihan kos, target tabungan, dan progres belajar dengan catatan jam:menit.',
          tags: 'Belajar · Honor Proyek · Biaya Kos',
        },
      ];

  return (
    <main className="max-w-[1040px] mx-auto px-4 sm:px-5 py-8 sm:py-12 pb-16 space-y-7">
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-2 text-xs font-medium text-slate-500"
      >
        <a
          href="/"
          onClick={handleLink('/')}
          className="inline-flex items-center gap-1 hover:text-emerald-700 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {isEn ? 'Home' : 'Beranda'}
        </a>
        <span aria-hidden="true">/</span>
        <span className="text-slate-700 font-semibold">
          {slug === 'faq'
            ? 'FAQ'
            : isEn
              ? 'User Guide'
              : 'Panduan Penggunaan'}
        </span>
      </nav>

      <header className="space-y-4">
        <div className="flex items-center gap-2 flex-wrap">
          <a
            href="/panduan"
            onClick={handleLink('/panduan')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
              slug === 'panduan'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-white text-slate-600 border-slate-200 hover:text-slate-900'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            {isEn ? 'Practical Guide' : 'Panduan Penggunaan'}
          </a>
          <a
            href="/faq"
            onClick={handleLink('/faq')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
              slug === 'faq'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-white text-slate-600 border-slate-200 hover:text-slate-900'
            }`}
          >
            <HelpCircle className="h-3.5 w-3.5" />
            {isEn ? 'Frequently Asked Questions' : 'Tanya Jawab (FAQ)'}
          </a>
        </div>

        <h1 className="text-[clamp(26px,3.6vw,38px)] font-extrabold tracking-tight text-slate-900 leading-tight">
          {slug === 'faq'
            ? isEn
              ? 'Frequently Asked Questions — logs.my.id'
              : 'Tanya Jawab (FAQ) Seputar logs.my.id'
            : isEn
              ? 'Practical Guide to 31-Day Daily & Financial Logging'
              : 'Panduan Praktis Pencatatan Harian & Keuangan 31 Hari'}
        </h1>
        <p className="text-[15.5px] sm:text-[17px] leading-relaxed text-slate-600 max-w-3xl">
          {slug === 'faq'
            ? isEn
              ? 'Clear answers on private-by-default accounts, Google Sign-In, /gariswaktu anonymity, /grup isolation, and JSON/CSV exports.'
              : 'Penjelasan lengkap seputar akun privat bawaan, login Google, anonimitas di /gariswaktu, ruang tertutup /grup, serta cadangan data JSON dan CSV.'
            : isEn
              ? 'How households, small business owners, shift workers, students, and freelancers organize everyday activities and cashflow calmly in one browser calendar.'
              : 'Cara keluarga, pelaku UMKM, pekerja shift, mahasiswa rantau, dan pekerja lepas merapikan aktivitas harian serta arus kas secara tenang dalam satu kalender.'}
        </p>
      </header>

      {slug === 'panduan' ? (
        <div className="space-y-6">
          <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4">
            <h2 className="text-[20px] sm:text-[22px] font-bold text-slate-900">
              {isEn
                ? '1. Three-Step Daily Workflow (Under 60 Seconds)'
                : '1. Alur Pencatatan Harian Cepat (Di Bawah 60 Detik)'}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
              {(isEn
                ? [
                    {
                      step: '01',
                      title: 'Pick a Date & Category',
                      desc: 'Tap any cell on the 31-day calendar and choose from 7 core categories, 11 lifestyle options, or custom categories tailored to your routine.',
                    },
                    {
                      step: '02',
                      title: 'Log Hour:Minute & Note',
                      desc: 'Keep the automatic timestamp or adjust the time, add a short note, and enter an amount only when the activity involves money.',
                    },
                    {
                      step: '03',
                      title: 'Stay Private or Share Selectively',
                      desc: 'Every entry stays private by default. When helpful, sync selected reflections anonymously to /gariswaktu or a closed /grup workspace.',
                    },
                  ]
                : [
                    {
                      step: '01',
                      title: 'Pilih Tanggal & Kategori',
                      desc: 'Klik tanggal di kalender 31 hari lalu pilih dari 7 kategori inti, 11 kategori tambahan, atau buat kategori kustom sesuai kebutuhan Anda.',
                    },
                    {
                      step: '02',
                      title: 'Isi Jam:Menit & Catatan',
                      desc: 'Gunakan jam:menit otomatis atau sesuaikan waktunya, tulis catatan singkat, dan isi nominal uang hanya jika terkait belanja atau pemasukan.',
                    },
                    {
                      step: '03',
                      title: 'Simpan Privat atau Bagikan Terbatas',
                      desc: 'Semua catatan tersimpan privat secara bawaan. Jika perlu, bagikan satu entri tanpa nominal ke /gariswaktu atau ke anggota tertutup di /grup.',
                    },
                  ]
              ).map((item) => (
                <div
                  key={item.step}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-1.5"
                >
                  <span className="text-xs font-mono font-bold text-emerald-700">{item.step}</span>
                  <h3 className="text-[15.5px] font-bold text-slate-900">{item.title}</h3>
                  <p className="text-[14px] text-slate-600 leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4">
            <h2 className="text-[20px] sm:text-[22px] font-bold text-slate-900">
              {isEn
                ? '2. Real-World Workflows Across Everyday Backgrounds'
                : '2. Contoh Penerapan Nyata di Berbagai Latar Belakang'}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {useCases.map((uc) => (
                <article
                  key={uc.title}
                  className="rounded-xl border border-slate-200 p-5 space-y-2 bg-white"
                >
                  <h3 className="text-[16px] font-bold text-slate-900">{uc.title}</h3>
                  <p className="text-[14px] text-slate-600 leading-relaxed">{uc.desc}</p>
                  <p className="text-xs font-mono text-emerald-800 pt-1">{uc.tags}</p>
                </article>
              ))}
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-3">
            <h2 className="text-[20px] font-bold text-slate-900">
              {isEn ? '3. Next Steps & Related Pages' : '3. Langkah Lanjutan & Halaman Terkait'}
            </h2>
            <p className="text-[14.5px] text-slate-600 leading-relaxed">
              {isEn
                ? 'Explore anonymous daily reflections, group workspaces, or read answers to common privacy questions:'
                : 'Jelajahi refleksi harian anonim, ruang kolaborasi grup, atau baca jawaban pertanyaan umum mengenai privasi:'}
            </p>
            <div className="flex items-center gap-4 flex-wrap text-sm font-semibold">
              <a
                href="/gariswaktu"
                onClick={handleLink('/gariswaktu')}
                className="text-emerald-700 hover:underline"
              >
                /gariswaktu
              </a>
              <a
                href="/grup"
                onClick={handleLink('/grup')}
                className="text-emerald-700 hover:underline"
              >
                /grup
              </a>
              <a
                href="/faq"
                onClick={handleLink('/faq')}
                className="text-emerald-700 hover:underline"
              >
                {isEn ? 'Read FAQ' : 'Buka Halaman FAQ'}
              </a>
              <a
                href="/privasi"
                onClick={handleLink('/privasi')}
                className="text-emerald-700 hover:underline"
              >
                {isEn ? 'Privacy Policy' : 'Kebijakan Privasi'}
              </a>
            </div>
          </section>
        </div>
      ) : (
        <div className="space-y-4">
          {faqItems.map((item) => (
            <article
              key={item.question}
              className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-2"
            >
              <h2 className="text-[17px] sm:text-[18.5px] font-bold text-slate-900 leading-snug">
                {item.question}
              </h2>
              <p className="text-[14.5px] sm:text-[15.5px] text-slate-700 leading-relaxed">
                {item.answer}
              </p>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
