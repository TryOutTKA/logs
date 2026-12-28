export interface FaqEntry {
  question: string;
  answer: string;
}

export interface BreadcrumbItem {
  name: string;
  path: string;
}

export interface RouteSeoMeta {
  canonicalPath: string;
  title: string;
  description: string;
  ogType: 'website' | 'article';
  ogImage: string;
  robots: string;
  breadcrumbs: BreadcrumbItem[];
  jsonLd: Array<Record<string, unknown>>;
  crawlerHeading: string;
  crawlerLead: string;
  crawlerSections: Array<{ heading: string; body: string }>;
}

export const SITE_ORIGIN = 'https://logs.my.id';
export const SITE_NAME = 'logs.my.id';
export const DEFAULT_OG_IMAGE = `${SITE_ORIGIN}/images/og-logs.jpg`;

export const CORE_FAQ_ITEMS_ID: FaqEntry[] = [
  {
    question: 'Apa itu logs.my.id dan bagaimana cara kerjanya?',
    answer:
      'logs.my.id adalah aplikasi pencatatan harian berbasis kalender 31 hari dengan timeline jam:menit. Anda dapat mencatat makan, minum, belanja, uang masuk, pekerjaan, siklus menstrual, hingga diary pribadi dengan kontrol privasi per akun maupun per entri.',
  },
  {
    question: 'Apakah semua catatan saya langsung bersifat privat secara default?',
    answer:
      'Ya. Setiap akun baru bersifat privat secara bawaan (calendar_public dan timeline_public nonaktif). Anda bisa memilih secara terpisah apakah ingin membuka kalender ringkas, menyembunyikan nominal uang, atau menutup kategori sensitif seperti menstrual.',
  },
  {
    question: 'Apa perbedaan halaman /gariswaktu dan /grup?',
    answer:
      '/gariswaktu menampilkan satu catatan harian anonim per kartu tanpa nama pengguna, email, nominal uang, tombol like, maupun jumlah tayangan. Sementara /grup adalah ruang kolaborasi tertutup untuk tim, keluarga, kantor, komunitas, atau perusahaan dengan isolasi anggota aktif.',
  },
  {
    question: 'Bagaimana sistem moderasi komentar di /gariswaktu?',
    answer:
      'Komentar pada kartu /gariswaktu melewati moderasi dua tahap: peninjauan awal admin grup atau pengelola agar bebas spam, tautan berbahaya, dan kata kasar, lalu persetujuan akhir oleh pemilik catatan sebelum tampil.',
  },
  {
    question: 'Apakah saya bisa mencadangkan atau menghapus seluruh data catatan?',
    answer:
      'Bisa. Pengguna yang masuk dapat mengunduh seluruh riwayat catatan ke format JSON atau CSV kapan saja dari menu Profil & Privasi, serta dapat menghapus akun beserta datanya secara permanen.',
  },
  {
    question: 'Apakah logs.my.id gratis dan memerlukan instalasi aplikasi?',
    answer:
      'Ya, layanan pencatatan harian logs.my.id gratis tanpa batas kuota bulanan dan langsung berjalan di browser ponsel maupun desktop dengan login akun Google.',
  },
];

export const CORE_FAQ_ITEMS_EN: FaqEntry[] = [
  {
    question: 'What is logs.my.id and how does the 31-day calendar work?',
    answer:
      'logs.my.id is a 31-day calendar daily journal with hour-by-minute timelines. You can track meals, drinks, spending, income, work logs, menstrual notes, and personal diary entries with granular per-entry and per-account privacy toggles.',
  },
  {
    question: 'Are new accounts and journal entries private by default?',
    answer:
      'Yes. Every new account starts private by default. You independently control whether your calendar grid, timeline notes, financial amounts, or sensitive categories are ever shown on your optional public handle.',
  },
  {
    question: 'How do /gariswaktu and /grup protect user privacy?',
    answer:
      '/gariswaktu publishes single-entry anonymous reflections with no usernames, emails, monetary amounts, likes, or view counts. /grup provides isolated spaces for families, teams, offices, and communities restricted strictly to active members.',
  },
  {
    question: 'Can I export or permanently delete my personal records?',
    answer:
      'Yes. Signed-in users can export all entries in JSON or CSV format anytime from Profile & Privacy settings or permanently delete their account and associated data.',
  },
];

export function buildOrganizationSchema(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE_NAME,
    url: SITE_ORIGIN,
    logo: `${SITE_ORIGIN}/favicon-96x96.png`,
    founder: {
      '@type': 'Person',
      name: 'Andreas Wikan',
      url: 'https://linkedin.com/in/andreas-wikan-3659a0305',
    },
    contactPoint: {
      '@type': 'ContactPoint',
      email: 'admin@logs.my.id',
      contactType: 'customer support',
      availableLanguage: ['Indonesian', 'English'],
    },
  };
}

export function buildWebSiteSchema(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    alternateName: 'LOGS.my.id Catatan Harian',
    url: SITE_ORIGIN,
    inLanguage: ['id-ID', 'en-US'],
    potentialAction: {
      '@type': 'SearchAction',
      target: `${SITE_ORIGIN}/gariswaktu?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };
}

export function buildWebAppSchema(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'logs.my.id — Catatan Harian & Kalender 31 Hari',
    url: SITE_ORIGIN,
    applicationCategory: 'LifestyleApplication',
    operatingSystem: 'Web, Android, iOS',
    inLanguage: 'id-ID',
    isAccessibleForFree: true,
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'IDR',
    },
    description:
      'Aplikasi web pencatatan harian berbasis kalender 31 hari dengan timeline jam:menit, pencatatan belanja & pemasukan, ruang grup tertutup, serta kontrol privasi privat bawaan.',
  };
}

export function buildBreadcrumbSchema(items: BreadcrumbItem[]): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: `${SITE_ORIGIN}${item.path === '/' ? '/' : item.path}`,
    })),
  };
}

export function buildFaqSchema(items: FaqEntry[]): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}

export function resolveRouteSeo(rawPathname: string, lang: 'id' | 'en' = 'id'): RouteSeoMeta {
  const clean = (rawPathname || '/').split('?')[0].replace(/\/+$/, '') || '/';
  const isEn = lang === 'en';

  if (clean === '/admin' || clean.startsWith('/admin/')) {
    return {
      canonicalPath: '/admin',
      title: 'Panel Moderasi & Administrasi — logs.my.id',
      description: 'Halaman internal administrasi dan moderasi dua faktor logs.my.id.',
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      robots: 'noindex, nofollow, noarchive',
      breadcrumbs: [
        { name: 'Beranda', path: '/' },
        { name: 'Admin', path: '/admin' },
      ],
      jsonLd: [],
      crawlerHeading: 'Akses Terbatas — Panel Administrasi',
      crawlerLead: 'Halaman ini memerlukan autentikasi pengelola terverifikasi dua faktor.',
      crawlerSections: [],
    };
  }

  if (clean === '/gariswaktu' || clean === '/jejak-harian') {
    const breadcrumbs: BreadcrumbItem[] = [
      { name: isEn ? 'Home' : 'Beranda', path: '/' },
      { name: 'Garis Waktu', path: '/gariswaktu' },
    ];
    return {
      canonicalPath: '/gariswaktu',
      title: isEn
        ? 'Garis Waktu — Anonymous Daily Reflections | logs.my.id'
        : 'Garis Waktu Harian Anonim — Refleksi Sehari-hari | logs.my.id',
      description: isEn
        ? 'Explore single-entry daily reflections shared anonymously across careers and everyday life on logs.my.id without likes, view counts, or clickable profiles.'
        : 'Jelajahi catatan aktivitas harian anonim satu entri per kartu di logs.my.id tanpa nama akun, nominal uang, tombol like, maupun jumlah tayangan.',
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      robots: 'index, follow',
      breadcrumbs,
      jsonLd: [
        buildWebSiteSchema(),
        {
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: 'Garis Waktu Harian — logs.my.id',
          url: `${SITE_ORIGIN}/gariswaktu`,
          description:
            'Kumpulan potongan catatan aktivitas harian anonim dari pengguna berbagai latar belakang profesi dan keluarga di Indonesia.',
        },
        buildBreadcrumbSchema(breadcrumbs),
      ],
      crawlerHeading: 'Garis Waktu Harian Anonim — logs.my.id',
      crawlerLead:
        'Ruang berbagi potongan aktivitas sehari-hari secara anonim satu entri per kartu — tanpa nama penulis, tanpa angka nominal keuangan, tanpa like, dan tanpa view count.',
      crawlerSections: [
        {
          heading: 'Privasi & Filter Keamanan Otomatis',
          body: 'Setiap kiriman ke /gariswaktu otomatis menyaring kategori finansial dan sensitif, mencegah nomor telepon, tautan promosi, maupun alamat email agar tetap tenang dan aman dibaca.',
        },
        {
          heading: 'Moderasi Komentar Dua Lapis',
          body: 'Tanggapan pembaca terlebih dahulu ditinjau pengelola atau admin grup lalu disetujui oleh pemilik entri sebelum tampil di halaman publik.',
        },
      ],
    };
  }

  if (clean === '/grup' || clean === '/tenant' || /^\/(?:grup|tenant)\/([a-z0-9-]+)$/i.test(clean)) {
    const slugMatch = clean.match(/^\/(?:grup|tenant)\/([a-z0-9-]+)$/i);
    const groupSlug = slugMatch ? slugMatch[1].toLowerCase() : null;
    const canonicalPath = groupSlug ? `/grup/${groupSlug}` : '/grup';
    const breadcrumbs: BreadcrumbItem[] = groupSlug
      ? [
          { name: isEn ? 'Home' : 'Beranda', path: '/' },
          { name: 'Grup', path: '/grup' },
          { name: groupSlug, path: canonicalPath },
        ]
      : [
          { name: isEn ? 'Home' : 'Beranda', path: '/' },
          { name: 'Grup', path: '/grup' },
        ];
    return {
      canonicalPath,
      title: groupSlug
        ? `Ruang Grup ${groupSlug} — Kolaborasi Tertutup | logs.my.id`
        : isEn
          ? 'Groups & Team Spaces — Private Daily Sync | logs.my.id'
          : 'Grup & Komunitas — Ruang Catatan Tim, Keluarga & Kantor | logs.my.id',
      description: groupSlug
        ? `Halaman ruang kolaborasi tertutup ${groupSlug} di logs.my.id. Hanya anggota aktif grup yang dapat mengakses catatan dan moderasi internal.`
        : 'Kelola ruang catatan harian tertutup untuk keluarga, komunitas olahraga, tim kerja, kantor, dan UMKM dengan isolasi anggota aktif di logs.my.id.',
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      robots: groupSlug ? 'noindex, follow' : 'index, follow',
      breadcrumbs,
      jsonLd: [buildOrganizationSchema(), buildBreadcrumbSchema(breadcrumbs)],
      crawlerHeading: groupSlug
        ? `Ruang Grup Tertutup: ${groupSlug}`
        : 'Grup & Ruang Catatan Kolaboratif Tertutup — logs.my.id',
      crawlerLead: groupSlug
        ? 'Akses catatan internal grup dibatasi khusus bagi anggota aktif yang telah diundang dan masuk dengan akun Google.'
        : 'Buat ruang terpisah untuk tim proyek, keluarga inti, komunitas lari, paguyuban UMKM, atau divisi perusahaan tanpa membocorkan catatan pribadi Anda.',
      crawlerSections: [
        {
          heading: 'Isolasi Anggota & Peran Berjenjang',
          body: 'Setiap grup mendukung peran Owner, Admin Grup, dan Member. Saat akses anggota dicabut, hak lihat timeline dan moderasi grup langsung terhenti.',
        },
        {
          heading: 'Bebas Nominal Finansial Privat',
          body: 'Nominal pengeluaran dan pemasukan pribadi tetap berada di kalender masing-masing anggota dan tidak pernah bocor ke papan garis waktu grup.',
        },
      ],
    };
  }

  if (clean === '/panduan') {
    const breadcrumbs: BreadcrumbItem[] = [
      { name: isEn ? 'Home' : 'Beranda', path: '/' },
      { name: isEn ? 'User Guide' : 'Panduan Penggunaan', path: '/panduan' },
    ];
    return {
      canonicalPath: '/panduan',
      title: isEn
        ? 'Daily Journal & Finance Logging Guide — logs.my.id'
        : 'Panduan Mencatat Harian, Keuangan Rumah Tangga & UMKM | logs.my.id',
      description:
        'Pelajari cara memanfaatkan kalender 31 hari logs.my.id untuk mengatur belanja keluarga, kas warung UMKM, jadwal shift kerja, hingga catatan belajar mahasiswa.',
      ogType: 'article',
      ogImage: DEFAULT_OG_IMAGE,
      robots: 'index, follow',
      breadcrumbs,
      jsonLd: [
        buildWebSiteSchema(),
        buildOrganizationSchema(),
        buildBreadcrumbSchema(breadcrumbs),
        {
          '@context': 'https://schema.org',
          '@type': 'TechArticle',
          headline: 'Panduan Praktis Pencatatan Harian & Keuangan 31 Hari di logs.my.id',
          url: `${SITE_ORIGIN}/panduan`,
          inLanguage: 'id-ID',
          author: { '@type': 'Person', name: 'Andreas Wikan' },
          publisher: { '@type': 'Organization', name: SITE_NAME },
        },
      ],
      crawlerHeading: 'Panduan Praktis Pencatatan Harian & Keuangan di logs.my.id',
      crawlerLead:
        'Contoh alur penggunaan nyata untuk rumah tangga, pemilik usaha kecil, pekerja kantoran, perawat shift, pekerja lepas, dan mahasiswa rantau.',
      crawlerSections: [
        {
          heading: '1. Alur Cepat 60 Detik Setiap Hari',
          body: 'Pilih tanggal di kalender 31 hari, tentukan kategori inti atau kategori kustom, isi jam:menit otomatis, tambahkan nominal opsional bila terkait belanja atau pemasukan, lalu simpan secara privat.',
        },
        {
          heading: '2. Pemisahan Kas Rumah Tangga, UMKM & Pribadi',
          body: 'Gunakan kategori kustom seperti Kulakan Bahan, Bensin Motor, atau Kebutuhan Anak agar laporan bulanan langsung membedakan pos pengeluaran dan pemasukan secara bersih.',
        },
        {
          heading: '3. Kontrol Privasi & Cadangan JSON/CSV',
          body: 'Semua akun baru bersifat privat secara default. Anda dapat mengekspor seluruh catatan ke JSON atau CSV kapan saja sebagai arsip jangka panjang.',
        },
      ],
    };
  }

  if (clean === '/faq') {
    const breadcrumbs: BreadcrumbItem[] = [
      { name: isEn ? 'Home' : 'Beranda', path: '/' },
      { name: 'FAQ', path: '/faq' },
    ];
    const faqList = isEn ? CORE_FAQ_ITEMS_EN : CORE_FAQ_ITEMS_ID;
    return {
      canonicalPath: '/faq',
      title: isEn
        ? 'Frequently Asked Questions (FAQ) — logs.my.id'
        : 'Tanya Jawab (FAQ) Privasi, Kalender & Fitur — logs.my.id',
      description:
        'Jawaban lengkap seputar cara kerja kalender 31 hari logs.my.id, keamanan login Google, privasi data pribadi, moderasi /gariswaktu, dan ekspor CSV/JSON.',
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      robots: 'index, follow',
      breadcrumbs,
      jsonLd: [
        buildWebSiteSchema(),
        buildOrganizationSchema(),
        buildBreadcrumbSchema(breadcrumbs),
        buildFaqSchema(faqList),
      ],
      crawlerHeading: 'Pertanyaan yang Sering Diajukan (FAQ) — logs.my.id',
      crawlerLead:
        'Informasi ringkas mengenai privasi bawaan, kontrol halaman publik /@username, ruang kolaborasi /grup, serta portabilitas data.',
      crawlerSections: faqList.map((f) => ({ heading: f.question, body: f.answer })),
    };
  }

  if (clean === '/setup') {
    const breadcrumbs: BreadcrumbItem[] = [
      { name: isEn ? 'Home' : 'Beranda', path: '/' },
      { name: 'Panduan Setup D1', path: '/setup' },
    ];
    return {
      canonicalPath: '/setup',
      title: 'Panduan Setup Cloudflare D1, Worker & Google OAuth — logs.my.id',
      description:
        'Dokumentasi teknis instalasi logs.my.id menggunakan Cloudflare Worker, database D1 SQLite, Google Identity Services, dan Turnstile anti-spam.',
      ogType: 'article',
      ogImage: DEFAULT_OG_IMAGE,
      robots: 'index, follow',
      breadcrumbs,
      jsonLd: [buildWebSiteSchema(), buildBreadcrumbSchema(breadcrumbs)],
      crawlerHeading: 'Panduan Setup Cloudflare D1 & Google OAuth — logs.my.id',
      crawlerLead:
        'Berkas konfigurasi wrangler.toml, skema tabel SQLite D1, dan daftar secret yang diperlukan untuk menjalankan logs.my.id di jaringan edge Cloudflare.',
      crawlerSections: [
        {
          heading: 'Arsitektur Cloudflare Worker + D1',
          body: 'Menggunakan database SQLite terdistribusi Cloudflare D1 dengan query terparameter serta proteksi sesi HttpOnly dan Cloudflare Turnstile.',
        },
      ],
    };
  }

  if (clean === '/tentang') {
    const breadcrumbs: BreadcrumbItem[] = [
      { name: isEn ? 'Home' : 'Beranda', path: '/' },
      { name: isEn ? 'About Us' : 'Tentang Kami', path: '/tentang' },
    ];
    return {
      canonicalPath: '/tentang',
      title: 'Tentang logs.my.id — Misi & Arsitek Utama Andreas Wikan',
      description:
        'Mengenal visi logs.my.id sebagai jurnal harian dan pencatat keuangan kalender 31 hari yang tenang, privat secara bawaan, dan dirancang oleh Andreas Wikan.',
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      robots: 'index, follow',
      breadcrumbs,
      jsonLd: [
        buildOrganizationSchema(),
        {
          '@context': 'https://schema.org',
          '@type': 'AboutPage',
          name: 'Tentang logs.my.id',
          url: `${SITE_ORIGIN}/tentang`,
        },
        buildBreadcrumbSchema(breadcrumbs),
      ],
      crawlerHeading: 'Tentang logs.my.id',
      crawlerLead:
        'Aplikasi pencatatan harian berbasis kalender 31 hari dengan timeline jam:menit dan kendali privasi terpisah, dikelola oleh Andreas Wikan.',
      crawlerSections: [
        {
          heading: 'Prinsip Desain Privat & Ringan',
          body: 'Setiap akun baru bersifat privat secara bawaan, tidak menyimpan kata sandi tambahan, dan memberi kebebasan penuh mengekspor JSON/CSV maupun menghapus akun.',
        },
      ],
    };
  }

  if (clean === '/kontak') {
    const breadcrumbs: BreadcrumbItem[] = [
      { name: isEn ? 'Home' : 'Beranda', path: '/' },
      { name: isEn ? 'Contact' : 'Kontak', path: '/kontak' },
    ];
    return {
      canonicalPath: '/kontak',
      title: 'Kontak Resmi & Dukungan Pengguna — logs.my.id',
      description:
        'Hubungi pengelola logs.my.id melalui email admin@logs.my.id untuk bantuan akun Google, permintaan ekspor/penghapusan data, atau pelaporan penyalahgunaan.',
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      robots: 'index, follow',
      breadcrumbs,
      jsonLd: [
        buildOrganizationSchema(),
        {
          '@context': 'https://schema.org',
          '@type': 'ContactPage',
          name: 'Kontak Resmi logs.my.id',
          url: `${SITE_ORIGIN}/kontak`,
        },
        buildBreadcrumbSchema(breadcrumbs),
      ],
      crawlerHeading: 'Hubungi Tim logs.my.id',
      crawlerLead:
        'Kanal dukungan resmi melalui email admin@logs.my.id (Senin–Jumat 09.00–17.00 WIB) untuk pertanyaan akun, privasi, maupun pelaporan konten.',
      crawlerSections: [],
    };
  }

  if (clean === '/privasi') {
    const breadcrumbs: BreadcrumbItem[] = [
      { name: isEn ? 'Home' : 'Beranda', path: '/' },
      { name: isEn ? 'Privacy Policy' : 'Kebijakan Privasi', path: '/privasi' },
    ];
    return {
      canonicalPath: '/privasi',
      title: 'Kebijakan Privasi & Perlindungan Data — logs.my.id',
      description:
        'Transparansi pemrosesan data Google Sign-In, penyimpanan catatan di Cloudflare D1, pembatasan IP ter-hash sesuai UU PDP, serta pengaturan cookie Google AdSense.',
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      robots: 'index, follow',
      breadcrumbs,
      jsonLd: [buildOrganizationSchema(), buildBreadcrumbSchema(breadcrumbs)],
      crawlerHeading: 'Kebijakan Privasi logs.my.id',
      crawlerLead:
        'Penjelasan transparan mengenai data yang diproses saat menggunakan logs.my.id, login Google, keamanan Turnstile, dan kontrol visibilitas privat/publik.',
      crawlerSections: [
        {
          heading: 'Kepatuhan UU PDP & Minimasi Data',
          body: 'Alamat IP mentah tidak pernah disimpan permanen. Pembatasan anti-spam hanya menyimpan ringkasan HMAC-SHA256 atas prefix jaringan dan kontrol privasi ditegakkan di sisi server.',
        },
      ],
    };
  }

  if (clean === '/ketentuan') {
    const breadcrumbs: BreadcrumbItem[] = [
      { name: isEn ? 'Home' : 'Beranda', path: '/' },
      { name: isEn ? 'Terms of Service' : 'Syarat & Ketentuan', path: '/ketentuan' },
    ];
    return {
      canonicalPath: '/ketentuan',
      title: 'Syarat & Ketentuan Penggunaan Layanan — logs.my.id',
      description:
        'Ketentuan resmi penggunaan aplikasi catatan harian logs.my.id, aturan halaman publik /@username, hak kepemilikan catatan pengguna, dan kebijakan anti-spam.',
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      robots: 'index, follow',
      breadcrumbs,
      jsonLd: [buildOrganizationSchema(), buildBreadcrumbSchema(breadcrumbs)],
      crawlerHeading: 'Syarat & Ketentuan Layanan logs.my.id',
      crawlerLead:
        'Pengguna tetap memegang hak penuh atas catatan pribadinya dan wajib menjaga halaman publik bebas dari spam, penipuan, maupun pelanggaran hukum.',
      crawlerSections: [],
    };
  }

  if (clean === '/disclaimer') {
    const breadcrumbs: BreadcrumbItem[] = [
      { name: isEn ? 'Home' : 'Beranda', path: '/' },
      { name: 'Disclaimer', path: '/disclaimer' },
    ];
    return {
      canonicalPath: '/disclaimer',
      title: 'Disclaimer & Batasan Tanggung Jawab — logs.my.id',
      description:
        'Penafian resmi terkait sifat catatan pribadi keuangan maupun kesehatan pada logs.my.id serta batasan tanggung jawab atas konten publik pengguna.',
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      robots: 'index, follow',
      breadcrumbs,
      jsonLd: [buildOrganizationSchema(), buildBreadcrumbSchema(breadcrumbs)],
      crawlerHeading: 'Disclaimer (Penafian) logs.my.id',
      crawlerLead:
        'logs.my.id merupakan alat bantu pencatatan harian pribadi dan bukan pengganti nasihat medis, hukum, atau konsultasi keuangan profesional.',
      crawlerSections: [],
    };
  }

  const pubMatch = clean.match(/^\/@([a-z0-9][a-z0-9._-]{2,63})$/i);
  if (pubMatch) {
    const handle = pubMatch[1].toLowerCase();
    const breadcrumbs: BreadcrumbItem[] = [
      { name: isEn ? 'Home' : 'Beranda', path: '/' },
      { name: `@${handle}`, path: `/@${handle}` },
    ];
    return {
      canonicalPath: `/@${handle}`,
      title: `@${handle} — Kalender & Catatan Publik | logs.my.id`,
      description: `Halaman kalender publik opsional milik @${handle} di logs.my.id. Nominal keuangan dan catatan sensitif hanya tampil apabila diizinkan pemilik akun.`,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      robots: 'index, follow',
      breadcrumbs,
      jsonLd: [buildWebSiteSchema(), buildBreadcrumbSchema(breadcrumbs)],
      crawlerHeading: `Halaman Kalender @${handle} — logs.my.id`,
      crawlerLead:
        'Visibilitas kalender, catatan timeline, nominal uang, dan kategori khusus dikendalikan penuh oleh pemilik akun di sisi server.',
      crawlerSections: [],
    };
  }

  // Homepage '/'
  const homeBreadcrumbs: BreadcrumbItem[] = [{ name: isEn ? 'Home' : 'Beranda', path: '/' }];
  return {
    canonicalPath: '/',
    title: isEn
      ? 'logs.my.id — Daily Journal & 31-Day Calendar Diary'
      : 'logs.my.id — Catatan Harian & Keuangan Kalender 31 Hari',
    description: isEn
      ? 'Calm 31-day calendar daily journal with hour:minute logs, spending & income tracking, private-by-default controls, closed groups, and JSON/CSV export.'
      : 'Catat makan, minum, belanja, uang masuk, pekerjaan, dan diary harian dalam kalender 31 hari dengan jam:menit akurat. Privat bawaan, gratis, dan ekspor JSON/CSV.',
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
    robots: 'index, follow',
    breadcrumbs: homeBreadcrumbs,
    jsonLd: [
      buildWebSiteSchema(),
      buildWebAppSchema(),
      buildOrganizationSchema(),
      buildBreadcrumbSchema(homeBreadcrumbs),
      buildFaqSchema(isEn ? CORE_FAQ_ITEMS_EN : CORE_FAQ_ITEMS_ID),
    ],
    crawlerHeading: 'logs.my.id — Catatan Harian & Keuangan Kalender 31 Hari',
    crawlerLead:
      'Catat aktivitas makan, minum, belanja, uang masuk, siklus menstrual, pekerjaan, olahraga, hingga diary pribadi dalam satu tampilan kalender 31 hari lengkap dengan jam:menit.',
    crawlerSections: [
      {
        heading: 'Privat Secara Bawaan & Tanpa Kuota Tersembunyi',
        body: 'Setiap akun baru dimulai dalam mode privat. Tanpa tombol like, tanpa view count, dan tanpa iklan di ruang catatan pribadi. Cadangkan data ke format JSON atau CSV kapan saja.',
      },
      {
        heading: 'Garis Waktu Anonim & Ruang Grup Tertutup',
        body: 'Jelajahi refleksi harian anonim di /gariswaktu atau bentuk ruang tim, keluarga, kantor, dan komunitas tertutup melalui /grup.',
      },
      {
        heading: 'Pelajari Panduan & Tanya Jawab',
        body: 'Baca /panduan untuk contoh pencatatan rumah tangga, UMKM, karyawan shift, hingga mahasiswa rantau, atau buka /faq untuk detail keamanan dan privasi.',
      },
    ],
  };
}

function escapeHtmlAttr(value: string): string {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeHtmlText(value: string): string {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function safeJsonLdSerialize(schema: Record<string, unknown>): string {
  return JSON.stringify(schema)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export function renderCrawlerRootFallback(meta: RouteSeoMeta): string {
  const navLinks = [
    ['/', 'Beranda'],
    ['/gariswaktu', 'Garis Waktu'],
    ['/grup', 'Grup'],
    ['/panduan', 'Panduan'],
    ['/faq', 'FAQ'],
    ['/tentang', 'Tentang Kami'],
    ['/privasi', 'Privasi'],
    ['/kontak', 'Kontak'],
  ]
    .map(([href, label]) => `<a href="${href}">${escapeHtmlText(label)}</a>`)
    .join(' · ');

  const sectionsHtml = meta.crawlerSections
    .map(
      (s) =>
        `<section><h2>${escapeHtmlText(s.heading)}</h2><p>${escapeHtmlText(s.body)}</p></section>`,
    )
    .join('');

  return `<main data-ssr-preview="true" style="max-width:960px;margin:0 auto;padding:32px 20px;font-family:system-ui,-apple-system,sans-serif;color:#0f172a;line-height:1.6"><header><p><strong>logs.my.id</strong></p><nav aria-label="Navigasi utama">${navLinks}</nav></header><article><h1>${escapeHtmlText(meta.crawlerHeading)}</h1><p>${escapeHtmlText(meta.crawlerLead)}</p>${sectionsHtml}</article></main>`;
}

export function injectSeoIntoHtml(
  htmlTemplate: string,
  rawPathname: string,
  options?: { dynamicProfile?: { username: string; displayName: string; bio: string; isPublic: boolean } | null },
): string {
  let meta = resolveRouteSeo(rawPathname, 'id');

  // Safe optional override ONLY when a public profile explicitly opted in; never expose private entries/emails/amounts
  if (options?.dynamicProfile) {
    const p = options.dynamicProfile;
    if (!p.isPublic) {
      meta = {
        ...meta,
        robots: 'noindex, nofollow',
        title: `@${p.username} — Profil Privat | logs.my.id`,
        description: 'Halaman kalender dan catatan akun ini diatur privat oleh pemiliknya.',
        crawlerHeading: `Akun @${p.username} Bersifat Privat`,
        crawlerLead: 'Pemilik akun menjaga seluruh catatan tetap privat.',
        crawlerSections: [],
      };
    } else {
      const safeBio = p.bio
        ? `${p.bio.slice(0, 115)} — Catatan kalender publik @${p.username} di logs.my.id.`
        : `Halaman kalender & aktivitas publik @${p.username} (${p.displayName || p.username}) di logs.my.id.`;
      meta = {
        ...meta,
        title: `${p.displayName || '@' + p.username} (@${p.username}) — logs.my.id`,
        description: safeBio,
        crawlerHeading: `${p.displayName || '@' + p.username} (@${p.username})`,
        crawlerLead: p.bio || 'Kalender aktivitas publik yang dibagikan secara sukarela oleh pemilik akun.',
      };
    }
  }

  const canonicalUrl = `${SITE_ORIGIN}${meta.canonicalPath === '/' ? '/' : meta.canonicalPath}`;
  const headTags = [
    `<title>${escapeHtmlText(meta.title)}</title>`,
    `<meta name="description" content="${escapeHtmlAttr(meta.description)}" />`,
    `<meta name="robots" content="${escapeHtmlAttr(meta.robots)}" />`,
    `<link rel="canonical" href="${escapeHtmlAttr(canonicalUrl)}" />`,
    `<meta property="og:type" content="${escapeHtmlAttr(meta.ogType)}" />`,
    `<meta property="og:site_name" content="${SITE_NAME}" />`,
    `<meta property="og:locale" content="id_ID" />`,
    `<meta property="og:url" content="${escapeHtmlAttr(canonicalUrl)}" />`,
    `<meta property="og:title" content="${escapeHtmlAttr(meta.title)}" />`,
    `<meta property="og:description" content="${escapeHtmlAttr(meta.description)}" />`,
    `<meta property="og:image" content="${escapeHtmlAttr(meta.ogImage)}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtmlAttr(meta.title)}" />`,
    `<meta name="twitter:description" content="${escapeHtmlAttr(meta.description)}" />`,
    `<meta name="twitter:image" content="${escapeHtmlAttr(meta.ogImage)}" />`,
    ...meta.jsonLd.map(
      (schema, idx) =>
        `<script type="application/ld+json" data-seo-jsonld="${idx}">${safeJsonLdSerialize(schema)}</script>`,
    ),
  ].join('\n    ');

  let out = htmlTemplate;
  // Remove existing dynamic meta blocks so there are never duplicate title/og/canonical/jsonld tags
  out = out.replace(/<title>[\s\S]*?<\/title>/i, '');
  out = out.replace(/<meta\s+name="description"[\s\S]*?\/>/gi, '');
  out = out.replace(/<meta\s+name="robots"[\s\S]*?\/>/gi, '');
  out = out.replace(/<link\s+rel="canonical"[\s\S]*?\/>/gi, '');
  out = out.replace(/<meta\s+property="og:[^"]+"[\s\S]*?\/>/gi, '');
  out = out.replace(/<meta\s+name="twitter:[^"]+"[\s\S]*?\/>/gi, '');
  out = out.replace(/<script[^>]*type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/gi, '');

  out = out.replace('</head>', () => `    ${headTags}\n  </head>`);

  const fallbackHtml = renderCrawlerRootFallback(meta);
  out = out.replace(/<div id="root"><\/div>/i, () => `<div id="root">${fallbackHtml}</div>`);
  return out;
}
