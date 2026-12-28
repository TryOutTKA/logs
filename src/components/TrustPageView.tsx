import type { MouseEvent } from 'react';
import { ArrowLeft, Mail } from 'lucide-react';
import type { UiLang } from '../types';

export type TrustSlug = 'tentang' | 'kontak' | 'privasi' | 'ketentuan' | 'disclaimer';

export const TRUST_SLUGS: TrustSlug[] = [
  'tentang',
  'kontak',
  'privasi',
  'ketentuan',
  'disclaimer',
];

const ADSENSE_PUBLISHER_ID = 'pub-2447926075248129';
const CONTACT_EMAIL = 'admin@logs.my.id';
const LINKEDIN_URL = 'https://linkedin.com/in/andreas-wikan-3659a0305';
const GITHUB_URL = 'https://github.com/roywikan';

interface TrustPageViewProps {
  slug: TrustSlug;
  lang: UiLang;
  onNavigate: (path: string) => void;
}

const META: Record<
  TrustSlug,
  {
    navId: string;
    navEn: string;
    h1Id: string;
    h1En: string;
    leadId: string;
    leadEn: string;
  }
> = {
  tentang: {
    navId: 'Tentang Kami',
    navEn: 'About Us',
    h1Id: 'Tentang logs.my.id',
    h1En: 'About logs.my.id',
    leadId:
      'Aplikasi pencatatan harian berbasis kalender 31 hari dengan timeline jam:menit, kendali privasi terpisah, dan arsitektur edge ringan untuk keandalan jangka panjang.',
    leadEn:
      'A 31-day calendar daily journal with hour-by-minute timelines, independent privacy controls, and lightweight edge architecture built for long-term reliability.',
  },
  kontak: {
    navId: 'Kontak',
    navEn: 'Contact',
    h1Id: 'Hubungi Tim logs.my.id',
    h1En: 'Contact the logs.my.id Team',
    leadId:
      'Punya pertanyaan seputar akun Google, pengaturan privasi kalender/timeline, ekspor data, atau laporan pelanggaran konten? Hubungi kami langsung melalui kanal resmi di bawah.',
    leadEn:
      'Questions about Google sign-in, calendar/timeline privacy settings, data exports, or abuse reports? Reach out directly through our official contact channel below.',
  },
  privasi: {
    navId: 'Kebijakan Privasi',
    navEn: 'Privacy Policy',
    h1Id: 'Kebijakan Privasi',
    h1En: 'Privacy Policy',
    leadId:
      'Penjelasan transparan mengenai data apa yang diproses saat Anda menggunakan catatan harian logs.my.id, login Google, perlindungan anti-spam, serta penayangan iklan Google AdSense.',
    leadEn:
      'A transparent explanation of what data is processed when you use the logs.my.id daily journal, Google sign-in, anti-spam protection, and Google AdSense advertising.',
  },
  ketentuan: {
    navId: 'Syarat & Ketentuan',
    navEn: 'Terms of Service',
    h1Id: 'Syarat & Ketentuan Layanan',
    h1En: 'Terms of Service',
    leadId:
      'Aturan penggunaan layanan catatan harian logs.my.id, akun pengguna Google, serta halaman profil publik opsional di logs.my.id/@username.',
    leadEn:
      'Terms governing the use of the logs.my.id daily journaling service, Google user accounts, and optional public profile pages at logs.my.id/@username.',
  },
  disclaimer: {
    navId: 'Disclaimer',
    navEn: 'Disclaimer',
    h1Id: 'Disclaimer (Penafian)',
    h1En: 'Disclaimer',
    leadId:
      'Batasan tanggung jawab terkait arsip catatan pribadi (keuangan, kesehatan, harian), konten profil publik buatan pengguna, serta ketersediaan layanan logs.my.id.',
    leadEn:
      'Limits of liability regarding personal logs (financial, health, daily notes), user-generated public profile content, and availability of the logs.my.id service.',
  },
};

export function TrustPageView({ slug, lang, onNavigate }: TrustPageViewProps) {
  const isEn = lang === 'en';
  const meta = META[slug];

  const handleLink = (path: string) => (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <main className="max-w-[1040px] mx-auto px-4 sm:px-5 py-8 sm:py-12 pb-16">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-2 text-xs font-medium text-slate-500 mb-5"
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
        <span className="text-slate-700 font-semibold">{isEn ? meta.navEn : meta.navId}</span>
      </nav>

      {/* Page Heading */}
      <header className="mb-7">
        <h1 className="text-[clamp(26px,3.6vw,38px)] font-extrabold tracking-tight text-slate-900 leading-tight">
          {isEn ? meta.h1En : meta.h1Id}
        </h1>
        <p className="mt-3 text-[15.5px] sm:text-[17px] leading-relaxed text-slate-600 max-w-3xl">
          {isEn ? meta.leadEn : meta.leadId}
        </p>

        {/* Sub-navigation across legal & trust pages */}
        <div className="mt-6 flex items-center gap-1.5 sm:gap-2 flex-wrap border-b border-slate-200 pb-3">
          {TRUST_SLUGS.map((item) => {
            const active = item === slug;
            return (
              <a
                key={item}
                href={`/${item}`}
                onClick={handleLink(`/${item}`)}
                className={`px-3 py-1.5 rounded-lg text-xs sm:text-[13.5px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'text-slate-600 border border-transparent hover:bg-white hover:border-slate-200 hover:text-slate-900'
                }`}
              >
                {isEn ? META[item].navEn : META[item].navId}
              </a>
            );
          })}
        </div>
      </header>

      {slug === 'tentang' && <AboutContent isEn={isEn} onNavigate={onNavigate} />}
      {slug === 'kontak' && <ContactContent isEn={isEn} onNavigate={onNavigate} />}
      {slug === 'privasi' && <PrivacyContent isEn={isEn} onNavigate={onNavigate} />}
      {slug === 'ketentuan' && <TermsContent isEn={isEn} onNavigate={onNavigate} />}
      {slug === 'disclaimer' && <DisclaimerContent isEn={isEn} onNavigate={onNavigate} />}
    </main>
  );
}

function AboutContent({
  isEn,
  onNavigate,
}: {
  isEn: boolean;
  onNavigate: (path: string) => void;
}) {
  const handleLink = (path: string) => (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <div className="space-y-6">
      <article className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4">
        <h2 className="text-[21px] sm:text-[23px] font-bold tracking-tight text-slate-900">
          {isEn
            ? 'Product Mission & Calm Daily Logging'
            : 'Misi Produk & Pencatatan Harian yang Tenang'}
        </h2>
        <p className="text-[15.5px] leading-relaxed text-slate-700">
          {isEn ? (
            <>
              <strong>logs.my.id</strong> was built to make everyday personal record-keeping
              effortless: meals, drinks, spending, income, menstrual cycle notes, work milestones,
              and private diary entries organized cleanly inside a single 31-day calendar grid with
              exact hour and minute timestamps.
            </>
          ) : (
            <>
              <strong>logs.my.id</strong> dibangun untuk membuat pencatatan aktivitas sehari-hari
              menjadi mudah dan terstruktur: makan, minum, belanja, uang masuk, siklus menstrual,
              pekerjaan, dan diary pribadi tersusun rapi dalam satu kalender 31 hari lengkap dengan
              penanda jam dan menit akurat.
            </>
          )}
        </p>
        <p className="text-[15.5px] leading-relaxed text-slate-700">
          {isEn ? (
            <>
              Unlike cluttered note apps that mix social feeds, heavy trackers, or complex setup
              steps, <strong>logs.my.id</strong> runs directly in the browser with Google Sign-In
              and keeps every new account <strong>private by default</strong>. Users choose
              independently whether to share their calendar summary, timeline notes, monetary
              amounts, or menstrual logs on <code className="font-mono text-sm">logs.my.id/@username</code>.
            </>
          ) : (
            <>
              Berbeda dari aplikasi catatan yang penuh distraksi, pelacak berat, atau memerlukan
              instalasi rumit, <strong>logs.my.id</strong> dapat langsung dipakai di browser dengan
              login akun Google dan menjadikan setiap akun baru{' '}
              <strong>privat secara bawaan</strong>. Pengguna bebas menentukan secara terpisah
              apakah kalender, timeline, nominal Rupiah, maupun catatan menstrual ingin dibuka di{' '}
              <code className="font-mono text-sm">logs.my.id/@username</code>.
            </>
          )}
        </p>

        <div className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200 bg-slate-50/70 mt-4 overflow-hidden">
          {[
            {
              val: isEn ? '31 Days' : '31 Hari',
              label: isEn ? 'Monthly calendar grid' : 'Tampilan kalender bulanan',
            },
            {
              val: isEn ? '7 Categories' : '7 Kategori',
              label: isEn ? 'Everyday tracking types' : 'Jenis aktivitas harian',
            },
            {
              val: isEn ? '15+ Years' : '15+ Tahun',
              label: isEn ? 'Web engineering record' : 'Rekam jejak rekayasa web',
            },
            {
              val: isEn ? 'Private First' : 'Privat Bawaan',
              label: isEn ? 'Server-enforced privacy' : 'Privasi dikunci di server',
            },
          ].map((stat) => (
            <div key={stat.label} className="p-4">
              <strong className="block text-lg font-extrabold text-slate-900 tabular-nums">
                {stat.val}
              </strong>
              <span className="block text-xs text-slate-600 mt-0.5">{stat.label}</span>
            </div>
          ))}
        </div>
      </article>

      <article className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex items-start gap-4 flex-wrap">
          <div
            aria-hidden="true"
            className="h-14 w-14 rounded-2xl bg-slate-900 text-emerald-400 font-extrabold text-lg inline-flex items-center justify-center shrink-0"
          >
            AW
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              {isEn ? 'Founder & Lead Architect' : 'Pendiri & Arsitek Utama'}
            </p>
            <h2 className="text-[22px] font-bold text-slate-900 mt-0.5">Andreas Wikan</h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Senior Web Developer &amp; Data Systems Architect &bull; Indonesia (Global Remote)
            </p>
            <div className="flex items-center gap-2.5 mt-3">
              <a
                href={LINKEDIN_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LinkedIn"
                title="LinkedIn"
                className="h-9 w-9 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-200 inline-flex items-center justify-center transition-colors"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
                </svg>
              </a>
              <a
                href={GITHUB_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GitHub"
                title="GitHub"
                className="h-9 w-9 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-900 hover:text-white hover:border-slate-900 inline-flex items-center justify-center transition-colors"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
                </svg>
              </a>
            </div>
          </div>
        </div>

        <p className="text-[15.5px] leading-relaxed text-slate-700">
          {isEn ? (
            <>
              <strong>logs.my.id</strong> is designed and maintained by{' '}
              <strong>Andreas Wikan</strong> — a senior web engineer with more than{' '}
              <strong>15 years of experience</strong> building data-driven web systems, reliable
              SQL architectures, and lightweight digital products for local and international users.
            </>
          ) : (
            <>
              <strong>logs.my.id</strong> dirancang dan dikelola langsung oleh{' '}
              <strong>Andreas Wikan</strong> — praktisi rekayasa web senior dengan lebih dari{' '}
              <strong>15 tahun pengalaman</strong> membangun sistem web berbasis data, arsitektur
              SQL yang andal, serta produk digital ringan untuk pengguna domestik maupun
              internasional.
            </>
          )}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
          {[
            {
              title: isEn ? 'Edge Data Architecture' : 'Arsitektur Data Ringan',
              desc: isEn
                ? 'Built on Cloudflare D1 SQLite with parameterized queries so everyday logs stay responsive across mobile and desktop.'
                : 'Dirancang di atas Cloudflare D1 SQLite dengan query terparameter agar catatan harian tetap cepat di ponsel maupun desktop.',
            },
            {
              title: isEn ? 'Data Ownership & Portability' : 'Kepemilikan & Portabilitas Data',
              desc: isEn
                ? 'Users can download a full backup of their entries in JSON or CSV format anytime or delete their account permanently.'
                : 'Pengguna dapat mengunduh cadangan seluruh catatan dalam format JSON atau CSV kapan saja maupun menghapus akun secara permanen.',
            },
          ].map((pillar) => (
            <section
              key={pillar.title}
              className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5"
            >
              <h3 className="text-[15.5px] font-bold text-slate-900">{pillar.title}</h3>
              <p className="text-[14px] text-slate-600 mt-1.5 leading-relaxed">{pillar.desc}</p>
            </section>
          ))}
        </div>
      </article>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <article className="bg-white border border-slate-200 rounded-2xl p-6">
          <h2 className="text-[18.5px] font-bold text-slate-900 mb-3">
            {isEn ? 'Trust & Privacy Commitment' : 'Komitmen Kepercayaan & Privasi'}
          </h2>
          <ul className="space-y-2.5 text-[14.5px] text-slate-700 leading-relaxed list-disc pl-5">
            <li>
              {isEn
                ? 'Independent public/private settings enforced strictly on the server.'
                : 'Pengaturan publik/privat kalender dan timeline terpisah serta divalidasi di sisi server.'}
            </li>
            <li>
              {isEn
                ? 'No extra password stored — authentication relies on verified Google Sign-In tokens.'
                : 'Tidak menyimpan kata sandi tambahan — autentikasi memakai verifikasi token resmi Google Sign-In.'}
            </li>
            <li>
              {isEn
                ? 'Anti-spam defense with Cloudflare Turnstile, honeypot, link limits, and hashed IP-prefix rate limiting.'
                : 'Proteksi anti-spam dengan Cloudflare Turnstile, honeypot, batas tautan, serta rate limit awalan IP yang di-hash.'}
            </li>
          </ul>
        </article>

        <article className="bg-white border border-slate-200 rounded-2xl p-6">
          <h2 className="text-[18.5px] font-bold text-slate-900 mb-3">
            {isEn ? 'Accountability & Transparency' : 'Akuntabilitas & Transparansi'}
          </h2>
          <ul className="space-y-2.5 text-[14.5px] text-slate-700 leading-relaxed list-disc pl-5">
            <li>
              {isEn ? (
                <>
                  Direct support and removal requests via{' '}
                  <a
                    href="/kontak"
                    onClick={handleLink('/kontak')}
                    className="text-emerald-700 font-semibold hover:underline"
                  >
                    Contact
                  </a>{' '}
                  or{' '}
                  <a
                    href={`mailto:${CONTACT_EMAIL}`}
                    className="text-emerald-700 font-semibold hover:underline"
                  >
                    {CONTACT_EMAIL}
                  </a>
                  .
                </>
              ) : (
                <>
                  Dukungan langsung dan permintaan penghapusan melalui halaman{' '}
                  <a
                    href="/kontak"
                    onClick={handleLink('/kontak')}
                    className="text-emerald-700 font-semibold hover:underline"
                  >
                    Kontak
                  </a>{' '}
                  atau{' '}
                  <a
                    href={`mailto:${CONTACT_EMAIL}`}
                    className="text-emerald-700 font-semibold hover:underline"
                  >
                    {CONTACT_EMAIL}
                  </a>
                  .
                </>
              )}
            </li>
            <li>
              {isEn ? (
                <>
                  Public legal policies:{' '}
                  <a
                    href="/privasi"
                    onClick={handleLink('/privasi')}
                    className="text-emerald-700 font-semibold hover:underline"
                  >
                    Privacy Policy
                  </a>
                  ,{' '}
                  <a
                    href="/ketentuan"
                    onClick={handleLink('/ketentuan')}
                    className="text-emerald-700 font-semibold hover:underline"
                  >
                    Terms
                  </a>
                  , and{' '}
                  <a
                    href="/disclaimer"
                    onClick={handleLink('/disclaimer')}
                    className="text-emerald-700 font-semibold hover:underline"
                  >
                    Disclaimer
                  </a>
                  .
                </>
              ) : (
                <>
                  Dokumen kebijakan terbuka:{' '}
                  <a
                    href="/privasi"
                    onClick={handleLink('/privasi')}
                    className="text-emerald-700 font-semibold hover:underline"
                  >
                    Kebijakan Privasi
                  </a>
                  ,{' '}
                  <a
                    href="/ketentuan"
                    onClick={handleLink('/ketentuan')}
                    className="text-emerald-700 font-semibold hover:underline"
                  >
                    Syarat &amp; Ketentuan
                  </a>
                  , serta{' '}
                  <a
                    href="/disclaimer"
                    onClick={handleLink('/disclaimer')}
                    className="text-emerald-700 font-semibold hover:underline"
                  >
                    Disclaimer
                  </a>
                  .
                </>
              )}
            </li>
            <li>
              {isEn
                ? 'Personal workspace stays clean and focused while public informational pages may display Google AdSense ads to sustain hosting.'
                : 'Ruang pencatatan pribadi dijaga tetap tenang dan rapi; halaman informasi publik dapat menayangkan iklan Google AdSense untuk mendukung biaya operasional.'}
            </li>
          </ul>
        </article>
      </div>
    </div>
  );
}

function ContactContent({
  isEn,
  onNavigate,
}: {
  isEn: boolean;
  onNavigate: (path: string) => void;
}) {
  const handleLink = (path: string) => (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <article className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4">
          <h2 className="text-[20px] font-bold text-slate-900">
            {isEn ? 'Official Contact Details' : 'Informasi Kontak Resmi'}
          </h2>
          <p className="text-[14.5px] leading-relaxed text-slate-600">
            {isEn
              ? 'The logs.my.id maintainer is available to help with Google login issues, privacy requests, data exports, bug reports, or abuse notices.'
              : 'Pengelola logs.my.id siap membantu pertanyaan terkait akun Google, pengaturan privasi, ekspor atau penghapusan data, laporan bug, serta pelaporan pelanggaran konten.'}
          </p>
          <dl className="divide-y divide-slate-200 text-[14.5px]">
            <div className="py-3">
              <dt className="text-xs font-bold uppercase tracking-wider text-slate-500">
                {isEn ? 'Maintainer / Lead Architect' : 'Pengelola / Arsitek Utama'}
              </dt>
              <dd className="text-slate-900 font-semibold mt-0.5">Andreas Wikan (logs.my.id)</dd>
            </div>
            <div className="py-3">
              <dt className="text-xs font-bold uppercase tracking-wider text-slate-500">
                {isEn ? 'Official Email' : 'Email Resmi'}
              </dt>
              <dd className="mt-0.5">
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="text-emerald-700 font-semibold hover:underline"
                >
                  {CONTACT_EMAIL}
                </a>
              </dd>
            </div>
            <div className="py-3">
              <dt className="text-xs font-bold uppercase tracking-wider text-slate-500">
                {isEn ? 'Operating Base' : 'Lokasi Operasional'}
              </dt>
              <dd className="text-slate-800 mt-0.5">
                {isEn ? 'Indonesia (Global Web Service)' : 'Indonesia (Layanan Web Global)'}
              </dd>
            </div>
            <div className="py-3">
              <dt className="text-xs font-bold uppercase tracking-wider text-slate-500">
                {isEn ? 'Hours & Response Time' : 'Jam Operasional & Respons'}
              </dt>
              <dd className="text-slate-800 mt-0.5">
                {isEn
                  ? 'Monday–Friday, 09:00–17:00 WIB (UTC+07:00 Jakarta • typical reply within 1–2 business days)'
                  : 'Senin–Jumat, 09.00–17.00 WIB (UTC+07:00 Jakarta • estimasi balasan 1–2 hari kerja)'}
              </dd>
            </div>
          </dl>
        </article>

        <article className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <h2 className="text-[20px] font-bold text-slate-900">
              {isEn ? 'Topics We Can Help With' : 'Topik yang Dapat Anda Kirimkan'}
            </h2>
            <ul className="space-y-2.5 text-[14.5px] text-slate-700 leading-relaxed list-disc pl-5">
              <li>
                {isEn
                  ? 'Assistance with Google Sign-In, username changes, or calendar/timeline visibility settings.'
                  : 'Bantuan login akun Google, penggantian username, atau pengaturan visibilitas kalender dan timeline.'}
              </li>
              <li>
                {isEn
                  ? 'Requests for personal data export, account deletion, or public profile removal.'
                  : 'Permintaan ekspor data pribadi, penghapusan akun, atau penutupan halaman publik.'}
              </li>
              <li>
                {isEn
                  ? 'Reports of abusive public pages, spam, privacy violations, or copyright/DMCA notices.'
                  : 'Laporan penyalahgunaan halaman publik, spam, pelanggaran privasi, atau hak cipta (DMCA).'}
              </li>
              <li>
                {isEn ? (
                  <>
                    Questions about our{' '}
                    <a
                      href="/privasi"
                      onClick={handleLink('/privasi')}
                      className="text-emerald-700 font-semibold hover:underline"
                    >
                      Privacy Policy
                    </a>{' '}
                    and{' '}
                    <a
                      href="/ketentuan"
                      onClick={handleLink('/ketentuan')}
                      className="text-emerald-700 font-semibold hover:underline"
                    >
                      Terms of Service
                    </a>
                    .
                  </>
                ) : (
                  <>
                    Pertanyaan seputar{' '}
                    <a
                      href="/privasi"
                      onClick={handleLink('/privasi')}
                      className="text-emerald-700 font-semibold hover:underline"
                    >
                      Kebijakan Privasi
                    </a>{' '}
                    dan{' '}
                    <a
                      href="/ketentuan"
                      onClick={handleLink('/ketentuan')}
                      className="text-emerald-700 font-semibold hover:underline"
                    >
                      Syarat &amp; Ketentuan
                    </a>
                    .
                  </>
                )}
              </li>
            </ul>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 sm:p-5">
            <p className="text-[13.5px] text-slate-700 leading-relaxed mb-3">
              {isEn
                ? 'For faster handling, include your registered @username and a brief description of the issue.'
                : 'Agar lebih cepat ditindaklanjuti, sertakan @username terdaftar dan ringkasan singkat kendala Anda.'}
            </p>
            <a
              href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(isEn ? '[logs.my.id] Question / Support' : '[logs.my.id] Pertanyaan / Bantuan')}`}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs sm:text-sm font-semibold hover:bg-emerald-700 transition-colors"
            >
              <Mail className="h-4 w-4" />
              {isEn ? `Email ${CONTACT_EMAIL}` : `Kirim Email ke ${CONTACT_EMAIL}`}
            </a>
          </div>
        </article>
      </div>
    </div>
  );
}

function PrivacyContent({
  isEn,
  onNavigate,
}: {
  isEn: boolean;
  onNavigate: (path: string) => void;
}) {
  const handleLink = (path: string) => (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <article className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-9 space-y-6 text-[15px] leading-[1.7] text-slate-700">
      <p className="text-xs font-semibold text-slate-500">
        {isEn ? 'Last updated: December 26, 2026' : 'Terakhir diperbarui: 26 Desember 2026'}
      </p>

      <p>
        {isEn ? (
          <>
            This Privacy Policy explains how <strong>logs.my.id</strong> (operated by Andreas Wikan)
            collects, processes, and safeguards information when you visit our website, sign in with
            Google, record daily diary logs, or view public profiles.
          </>
        ) : (
          <>
            Kebijakan Privasi ini menjelaskan bagaimana <strong>logs.my.id</strong> (dikelola oleh
            Andreas Wikan) mengumpulkan, memproses, dan melindungi informasi ketika Anda mengunjungi
            situs ini, masuk dengan akun Google, menyimpan catatan harian, atau mengakses halaman
            profil publik.
          </>
        )}
      </p>

      <section className="space-y-2.5">
        <h2 className="text-[19.5px] font-bold text-slate-900">
          {isEn ? '1. Information We Process' : '1. Informasi yang Kami Proses'}
        </h2>
        <ul className="list-disc pl-5 space-y-2">
          <li>
            <strong>{isEn ? 'Google Account Data:' : 'Data Akun Google:'}</strong>{' '}
            {isEn
              ? 'When you sign in via Google Identity Services, we verify your ID token server-side and store only basic identity fields: Google subject ID (google_sub), email address, display name, and profile avatar URL. We never receive or store your Google password.'
              : 'Saat Anda masuk menggunakan Google Identity Services, server memverifikasi token ID Google dan hanya menyimpan informasi identitas dasar: pengenal akun (google_sub), alamat email, nama tampilan, serta URL foto profil. Kami tidak pernah menerima atau menyimpan kata sandi Google Anda.'}
          </li>
          <li>
            <strong>{isEn ? 'Daily Journal Entries:' : 'Data Catatan Harian:'}</strong>{' '}
            {isEn
              ? 'Date, hour:minute timestamp, category (meals, drinks, spending, income, menstrual, work, diary), optional currency amount, note text, and per-entry visibility flag stored in the Cloudflare D1 database (logsmyid-db).'
              : 'Tanggal, jam:menit, kategori (makan, minum, belanja, uang masuk, menstrual, pekerjaan, diary), nominal Rupiah opsional, isi catatan, serta status publik/privat tiap entri yang disimpan pada basis data Cloudflare D1 (logsmyid-db).'}
          </li>
          <li>
            <strong>
              {isEn
                ? 'Pseudonymous Anti-Spam Telemetry (Indonesia PDP Law No. 27/2022):'
                : 'Telemetri Anti-Spam Pseudonim (UU PDP No. 27/2022):'}
            </strong>{' '}
            {isEn ? (
              <>
                To prevent spam and abuse, rate limits compute a one-way truncated{' '}
                <em>HMAC-SHA256</em> digest using a server-side secret salt over the IP prefix (
                <code className="font-mono text-xs">/24</code> IPv4 or{' '}
                <code className="font-mono text-xs">/64</code> IPv6). Raw IP addresses are{' '}
                <strong>never stored</strong> permanently in the database.
              </>
            ) : (
              <>
                Untuk mencegah spam dan penyalahgunaan, pembatasan laju permintaan menggunakan
                ringkasan satu-arah <em>HMAC-SHA256</em> dengan <em>salt</em> rahasia server atas
                awalan alamat IP (<code className="font-mono text-xs">/24</code> IPv4 atau{' '}
                <code className="font-mono text-xs">/64</code> IPv6). Alamat IP mentah{' '}
                <strong>tidak pernah disimpan</strong> secara permanen di basis data.
              </>
            )}
          </li>
          <li>
            <strong>{isEn ? 'Local Browser Storage:' : 'Penyimpanan Lokal Browser:'}</strong>{' '}
            {isEn
              ? 'We only store your UI language preference (logs_ui_lang) and temporary preview demo entries before login in localStorage. Authentication tokens are never placed in localStorage.'
              : 'localStorage hanya digunakan untuk menyimpan preferensi bahasa antarmuka (logs_ui_lang) dan contoh data demo lokal sebelum login. Token autentikasi tidak pernah disimpan di localStorage.'}
          </li>
        </ul>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-[19.5px] font-bold text-slate-900">
          {isEn
            ? '2. Public vs. Private Visibility Controls'
            : '2. Kontrol Visibilitas Publik vs. Privat'}
        </h2>
        <p>
          {isEn ? (
            <>
              Every new account starts <strong>private by default</strong>. Visibility toggles are
              enforced strictly on the server when serving{' '}
              <code className="font-mono text-xs">logs.my.id/@username</code>: if amounts are
              hidden, numeric values are stripped before sending; if menstrual logs are hidden,
              those entries are completely excluded; if only the calendar is public, note text is
              omitted.
            </>
          ) : (
            <>
              Setiap akun baru bersifat <strong>privat secara bawaan</strong>. Pengaturan
              visibilitas ditegakkan langsung di server saat menampilkan{' '}
              <code className="font-mono text-xs">logs.my.id/@username</code>: jika nominal
              disembunyikan, angka Rupiah dihapus dari respons; jika kategori menstrual
              disembunyikan, entri tersebut tidak dikirim sama sekali; jika hanya kalender yang
              dibuka, isi teks catatan tetap tertutup.
            </>
          )}
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-[19.5px] font-bold text-slate-900">
          {isEn
            ? '3. Cookies & Third-Party Advertising (Google AdSense)'
            : '3. Penggunaan Cookie & Iklan Pihak Ketiga (Google AdSense)'}
        </h2>
        <p>
          {isEn ? (
            <>
              To keep <strong>logs.my.id</strong> free to use, public informational pages on our
              domain may display ads served by <strong>Google AdSense</strong> (
              <code className="font-mono text-xs">{ADSENSE_PUBLISHER_ID}</code>):
            </>
          ) : (
            <>
              Untuk menjaga layanan <strong>logs.my.id</strong> tetap gratis bagi pengguna, halaman
              informasi publik pada domain ini dapat menayangkan iklan melalui mitra periklanan{' '}
              <strong>Google AdSense</strong> (
              <code className="font-mono text-xs">{ADSENSE_PUBLISHER_ID}</code>):
            </>
          )}
        </p>
        <ul className="list-disc pl-5 space-y-2">
          <li>
            <strong>{isEn ? 'Essential Session Cookies:' : 'Cookie Sesi Esensial:'}</strong>{' '}
            {isEn
              ? 'Signed-in sessions use an HttpOnly, Secure cookie storing only a SHA-256 session hash server-side to protect your diary from unauthorized access.'
              : 'Sesi login menggunakan cookie esensial HttpOnly dan Secure yang hanya merujuk pada hash SHA-256 sesi di server untuk melindungi catatan pribadi Anda.'}
          </li>
          <li>
            <strong>
              {isEn ? 'Google & Third-Party Ad Cookies:' : 'Cookie Periklanan Google & Pihak Ketiga:'}
            </strong>{' '}
            {isEn
              ? 'Third-party vendors, including Google, use cookies (including Google advertising / DART cookies) to serve ads based on a user’s prior visits to this website or other websites on the internet.'
              : 'Vendor pihak ketiga, termasuk Google, menggunakan cookie (termasuk cookie periklanan Google / DART) untuk menayangkan iklan berdasarkan kunjungan pengguna sebelumnya ke situs ini maupun situs lain di internet.'}
          </li>
          <li>
            <strong>{isEn ? 'Opt-Out Controls:' : 'Pengaturan & Penonaktifan (Opt-Out):'}</strong>{' '}
            {isEn ? (
              <>
                You can opt out of personalized advertising anytime via{' '}
                <a
                  href="https://adssettings.google.com"
                  target="_blank"
                  rel="nofollow noopener noreferrer"
                  className="text-emerald-700 font-semibold hover:underline"
                >
                  Google Ads Settings (adssettings.google.com)
                </a>{' '}
                or opt out of third-party vendor cookies at{' '}
                <a
                  href="https://www.aboutads.info/choices/"
                  target="_blank"
                  rel="nofollow noopener noreferrer"
                  className="text-emerald-700 font-semibold hover:underline"
                >
                  www.aboutads.info/choices
                </a>
                .
              </>
            ) : (
              <>
                Anda dapat menonaktifkan iklan yang dipersonalisasi kapan saja melalui{' '}
                <a
                  href="https://adssettings.google.com"
                  target="_blank"
                  rel="nofollow noopener noreferrer"
                  className="text-emerald-700 font-semibold hover:underline"
                >
                  Setelan Iklan Google (adssettings.google.com)
                </a>{' '}
                atau mengatur preferensi cookie vendor pihak ketiga melalui{' '}
                <a
                  href="https://www.aboutads.info/choices/"
                  target="_blank"
                  rel="nofollow noopener noreferrer"
                  className="text-emerald-700 font-semibold hover:underline"
                >
                  www.aboutads.info/choices
                </a>
                .
              </>
            )}
          </li>
        </ul>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-[19.5px] font-bold text-slate-900">
          {isEn
            ? '4. Anti-Bot Verification (Cloudflare Turnstile)'
            : '4. Keamanan Anti-Bot (Cloudflare Turnstile)'}
        </h2>
        <p>
          {isEn
            ? 'Entry submission forms may use Cloudflare Turnstile verification alongside honeypot fields, duplicate detection, and safe link checks (max 2 links per entry) to block automated spam without intrusive CAPTCHA puzzles.'
            : 'Formulir catatan dapat menggunakan verifikasi Cloudflare Turnstile bersama kolom honeypot, pendeteksi duplikat, dan pembatasan tautan aman (maksimal 2 tautan per catatan) guna mencegah spam otomatis.'}
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-[19.5px] font-bold text-slate-900">
          {isEn ? '5. Your Rights, Export & Deletion' : '5. Hak Pengguna, Ekspor & Penghapusan Data'}
        </h2>
        <p>
          {isEn ? (
            <>
              Signed-in users can export all of their entries (JSON or CSV) and permanently delete
              their account plus all associated logs directly inside the{' '}
              <strong>Privacy &amp; Profile</strong> settings dialog. For additional privacy
              inquiries, visit our{' '}
              <a
                href="/kontak"
                onClick={handleLink('/kontak')}
                className="text-emerald-700 font-semibold hover:underline"
              >
                Contact page
              </a>{' '}
              or email{' '}
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="text-emerald-700 font-semibold hover:underline"
              >
                {CONTACT_EMAIL}
              </a>
              .
            </>
          ) : (
            <>
              Pengguna yang telah masuk dapat mengunduh seluruh catatan (format JSON atau CSV) serta
              menghapus akun beserta seluruh datanya secara permanen langsung dari menu{' '}
              <strong>Privasi &amp; Profil</strong>. Untuk permintaan privasi tambahan, silakan
              kunjungi{' '}
              <a
                href="/kontak"
                onClick={handleLink('/kontak')}
                className="text-emerald-700 font-semibold hover:underline"
              >
                halaman Kontak
              </a>{' '}
              atau kirim email ke{' '}
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="text-emerald-700 font-semibold hover:underline"
              >
                {CONTACT_EMAIL}
              </a>
              .
            </>
          )}
        </p>
      </section>
    </article>
  );
}

function TermsContent({
  isEn,
  onNavigate,
}: {
  isEn: boolean;
  onNavigate: (path: string) => void;
}) {
  const handleLink = (path: string) => (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <article className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-9 space-y-6 text-[15px] leading-[1.7] text-slate-700">
      <p className="text-xs font-semibold text-slate-500">
        {isEn ? 'Last updated: December 26, 2026' : 'Terakhir diperbarui: 26 Desember 2026'}
      </p>

      <p>
        {isEn ? (
          <>
            By accessing <strong>logs.my.id</strong> or creating an account with Google Sign-In, you
            agree to comply with these Terms of Service.
          </>
        ) : (
          <>
            Dengan mengakses situs <strong>logs.my.id</strong> atau masuk menggunakan akun Google,
            Anda menyatakan telah membaca, memahami, dan menyetujui Syarat &amp; Ketentuan berikut.
          </>
        )}
      </p>

      <section className="space-y-2.5">
        <h2 className="text-[19.5px] font-bold text-slate-900">
          {isEn ? '1. Scope of Service' : '1. Ruang Lingkup Layanan'}
        </h2>
        <p>
          {isEn
            ? 'logs.my.id provides a personal daily logging and 31-day calendar journaling web application with optional public profile pages (logs.my.id/@username). Core features are offered free of charge.'
            : 'logs.my.id menyediakan aplikasi web pencatatan harian pribadi berbasis kalender 31 hari dengan fitur halaman profil publik opsional (logs.my.id/@username). Fitur inti tersedia secara gratis.'}
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-[19.5px] font-bold text-slate-900">
          {isEn ? '2. Google Account Responsibility' : '2. Tanggung Jawab Akun Google'}
        </h2>
        <p>
          {isEn
            ? 'You are responsible for safeguarding the Google account you use to access logs.my.id and for choosing your @username and public/private visibility preferences responsibly.'
            : 'Anda bertanggung jawab menjaga keamanan akun Google yang dipakai untuk masuk ke logs.my.id serta mengatur nama @username dan pilihan visibilitas publik atau privat secara bijak.'}
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-[19.5px] font-bold text-slate-900">
          {isEn ? '3. Acceptable Use & Public Profiles' : '3. Aturan Penggunaan & Halaman Publik'}
        </h2>
        <p>
          {isEn
            ? 'Users are strictly prohibited from using logs.my.id — especially public @username pages — to:'
            : 'Pengguna dilarang menggunakan logs.my.id — terutama halaman publik @username — untuk:'}
        </p>
        <ul className="list-disc pl-5 space-y-2">
          <li>
            {isEn
              ? 'Publish automated spam, mass promotions, phishing links, or malware.'
              : 'Menyebarkan spam otomatis, promosi massal tanpa izin, tautan phishing, atau kode berbahaya (malware).'}
          </li>
          <li>
            {isEn
              ? 'Share hate speech, harassment, violent threats, explicit content, illegal gambling, fraud, or doxxing (exposing private third-party personal data).'
              : 'Menayangkan ujaran kebencian, pelecehan, ancaman kekerasan, pornografi, perjudian ilegal, penipuan, atau penyebaran data pribadi pihak lain (doxxing).'}
          </li>
          <li>
            {isEn
              ? 'Infringe copyrights, trademarks, or applicable Indonesian and international laws.'
              : 'Melanggar hak cipta, merek dagang, maupun peraturan perundang-undangan yang berlaku di Indonesia.'}
          </li>
          <li>
            {isEn
              ? 'Abuse API rate limits, impersonate other individuals, or attempt unauthorized access.'
              : 'Menyalahgunakan batas permintaan API, menyamar sebagai pihak lain, atau melakukan upaya peretasan.'}
          </li>
        </ul>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-[19.5px] font-bold text-slate-900">
          {isEn
            ? '4. Content Ownership & Moderation Rights'
            : '4. Kepemilikan Catatan & Hak Moderasi'}
        </h2>
        <p>
          {isEn
            ? 'You retain ownership of the personal diary entries you create on logs.my.id. For public pages violating these terms, we reserve the right to restrict public visibility or suspend the offending account without prior notice.'
            : 'Anda tetap memiliki hak atas catatan pribadi yang Anda buat di logs.my.id. Apabila ditemukan halaman publik yang melanggar ketentuan ini, pengelola berhak menonaktifkan visibilitas publik atau menangguhkan akun terkait tanpa pemberitahuan sebelumnya.'}
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-[19.5px] font-bold text-slate-900">
          {isEn
            ? '5. Availability & Limitation of Liability'
            : '5. Ketersediaan Layanan & Batasan Tanggung Jawab'}
        </h2>
        <p>
          {isEn
            ? 'The service is provided “as-is” and “as-available”. We encourage users to periodically export backups (JSON/CSV). Maintainers are not liable for indirect losses caused by third-party outages, accidental deletion, or user-published content.'
            : 'Layanan disediakan sebagaimana adanya (“as-is”) dan berdasarkan ketersediaan (“as-available”). Pengguna disarankan untuk mengunduh cadangan rutin (JSON/CSV). Pengelola tidak bertanggung jawab atas kerugian tidak langsung akibat gangguan pihak ketiga, penghapusan tidak disengaja, atau isi catatan yang dipublikasikan pengguna.'}
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-[19.5px] font-bold text-slate-900">
          {isEn ? '6. Updates & Questions' : '6. Perubahan Ketentuan'}
        </h2>
        <p>
          {isEn ? (
            <>
              We may revise these Terms of Service as logs.my.id evolves. The latest revision date
              appears at the top of this page. Questions can be directed to our{' '}
              <a
                href="/kontak"
                onClick={handleLink('/kontak')}
                className="text-emerald-700 font-semibold hover:underline"
              >
                Contact page
              </a>
              .
            </>
          ) : (
            <>
              Kami dapat memperbarui Syarat &amp; Ketentuan ini sewaktu-waktu seiring perkembangan
              layanan. Tanggal revisi terbaru selalu dicantumkan di bagian atas halaman. Pertanyaan
              dapat dikirim melalui{' '}
              <a
                href="/kontak"
                onClick={handleLink('/kontak')}
                className="text-emerald-700 font-semibold hover:underline"
              >
                halaman Kontak
              </a>
              .
            </>
          )}
        </p>
      </section>
    </article>
  );
}

function DisclaimerContent({
  isEn,
  onNavigate,
}: {
  isEn: boolean;
  onNavigate: (path: string) => void;
}) {
  const handleLink = (path: string) => (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <article className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-9 space-y-6 text-[15px] leading-[1.7] text-slate-700">
      <p className="text-xs font-semibold text-slate-500">
        {isEn ? 'Last updated: December 26, 2026' : 'Terakhir diperbarui: 26 Desember 2026'}
      </p>

      <section className="space-y-2.5">
        <h2 className="text-[19.5px] font-bold text-slate-900">
          {isEn
            ? '1. Not Medical, Financial, or Professional Advice'
            : '1. Bukan Nasihat Medis, Keuangan, atau Profesional'}
        </h2>
        <p>
          {isEn
            ? 'Spending totals, income notes, and menstrual cycle entries recorded in logs.my.id are strictly personal logging records. They do not constitute medical diagnosis, health guidance, accounting audits, tax advice, or professional financial recommendations. Always consult qualified professionals for medical or financial decisions.'
            : 'Rekap pengeluaran, uang masuk, maupun catatan siklus menstrual pada logs.my.id hanyalah arsip pencatatan pribadi. Informasi tersebut bukan merupakan diagnosis medis, panduan kesehatan, audit akuntansi, nasihat pajak, atau rekomendasi keuangan profesional. Selalu konsultasikan keputusan kesehatan atau keuangan penting kepada tenaga profesional yang berwenang.'}
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-[19.5px] font-bold text-slate-900">
          {isEn
            ? '2. User-Generated Public Profiles (/@username)'
            : '2. Konten Profil Publik Pengguna (/@username)'}
        </h2>
        <p>
          {isEn
            ? 'Any calendar summaries or diary entries voluntarily marked public by a user reflect solely that user’s own notes and opinions. They do not represent the official statements, endorsement, or verification of logs.my.id or its maintainer.'
            : 'Setiap ringkasan kalender atau catatan diary yang sengaja dibuka publik oleh pengguna merupakan tanggung jawab serta pandangan pribadi pengguna yang bersangkutan. Konten tersebut tidak mewakili pernyataan resmi, dukungan (endorsement), ataupun verifikasi dari logs.my.id maupun pengelolanya.'}
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-[19.5px] font-bold text-slate-900">
          {isEn ? '3. External Links & Shared Notes' : '3. Tautan Eksternal & Catatan yang Dibagikan'}
        </h2>
        <p>
          {isEn
            ? 'Users may reference external web links inside their entries or share summaries to social media platforms. logs.my.id has no control over the content, availability, security, or privacy practices of external websites.'
            : 'Pengguna dapat menyertakan tautan eksternal di dalam catatan maupun membagikan ringkasan ke media sosial. logs.my.id tidak memiliki kendali atas isi, ketersediaan, keamanan, ataupun kebijakan privasi situs web eksternal tersebut.'}
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-[19.5px] font-bold text-slate-900">
          {isEn
            ? '4. Abuse Reports & Takedown Requests (DMCA)'
            : '4. Pelaporan Pelanggaran & Penghapusan Konten (DMCA)'}
        </h2>
        <p>
          {isEn ? (
            <>
              We respect privacy and intellectual property rights. If you find any public profile or
              material on <strong>logs.my.id</strong> that violates copyright or causes legal harm,
              please report it via our{' '}
              <a
                href="/kontak"
                onClick={handleLink('/kontak')}
                className="text-emerald-700 font-semibold hover:underline"
              >
                Contact page
              </a>{' '}
              or email{' '}
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="text-emerald-700 font-semibold hover:underline"
              >
                {CONTACT_EMAIL}
              </a>{' '}
              for prompt review.
            </>
          ) : (
            <>
              Kami menghormati hak privasi dan kekayaan intelektual setiap pihak. Apabila Anda
              menemukan halaman publik atau materi di <strong>logs.my.id</strong> yang melanggar hak
              cipta atau merugikan secara hukum, silakan laporkan melalui{' '}
              <a
                href="/kontak"
                onClick={handleLink('/kontak')}
                className="text-emerald-700 font-semibold hover:underline"
              >
                halaman Kontak
              </a>{' '}
              atau email ke{' '}
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="text-emerald-700 font-semibold hover:underline"
              >
                {CONTACT_EMAIL}
              </a>{' '}
              agar segera kami tinjau.
            </>
          )}
        </p>
      </section>
    </article>
  );
}
