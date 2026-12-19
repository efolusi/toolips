/**
 * The words of the site, in the two languages it is written in.
 *
 * Toolips is an open-source command line (https://github.com/sgnd/toolips). The
 * landing page, the chrome around it (header, footer, 404) and the notes on the
 * legal pages are written here. The commands themselves are the same in both
 * languages and live in src/lib/cli.ts.
 *
 * SCOPE IS DELIBERATE. The privacy and terms pages keep their English text: it
 * describes the hosted service that is not available, and rewriting a legal
 * text is a decision for the company. They open with the note `legal.notAvailable`.
 *
 * NUMBERS NEVER LIVE HERE. A version or a licence name arrives as a {version} or
 * {license} token (src/lib/cli.ts), so a translation cannot quietly change what
 * the page claims about the command line.
 */

export const LOCALES = ["en", "id"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";

/** The cookie that remembers a reader's choice. Read by middleware.ts. */
export const LANG_COOKIE = "lang";

export function isLocale(value: string | undefined | null): value is Locale {
  return value === "en" || value === "id";
}

type Row = { title: string; body: string; label: string };
type Point = { title: string; body: string };
type Faq = { q: string; a: string };

export interface Dictionary {
  /** The `lang` attribute on <html>, and the OpenGraph locale beside it. */
  htmlLang: string;
  ogLocale: string;
  meta: {
    title: string;
    description: string;
    /** The tagline printed on the social card of this language. */
    card: string;
  };
  nav: {
    /** The accessible name of the header and footer logo link. */
    homeLabel: string;
    /** The accessible name of the header's list of links. */
    menuLabel: string;
    commands: string;
    private: string;
    agents: string;
    faq: string;
    install: string;
    github: string;
    openMenu: string;
    /** First Tab stop on every page; jumps past the header to <main id="main">. */
    skipToContent: string;
    /**
     * The switch to the other language: the two-letter label a reader sees and
     * the accessible name, both written IN the language being switched to, so
     * the link makes sense to the person who needs it.
     */
    otherLanguage: string;
    otherLanguageAria: string;
  };
  hero: {
    /** [lead, emphasised words, trail]; the middle part renders in italic accent. */
    title: string[];
    lead: string;
    installLabel: string;
    /** The copy button of the install block, and what it says after a copy or a refusal. */
    copy: string;
    copied: string;
    copyFailed: string;
    installNote: string;
    releasesLabel: string;
    commands: string;
    source: string;
    /** Carries {version} and {license}. */
    proof: string;
  };
  commands: {
    /** [lead, emphasised words, trail]. */
    title: string[];
    /** Carries {version}. */
    lede: string;
    groups: { pdf: string; pictures: string; files: string };
    rows: {
      join: Row;
      pages: Row;
      resize: Row;
      strip: Row;
      qr: Row;
      checksum: Row;
    };
  };
  private: {
    /** [lead, emphasised word, trail]. */
    title: string[];
    points: Point[];
  };
  agents: {
    /** [lead, emphasised words, trail]. */
    title: string[];
    body: string;
    label: string;
    note: string;
    skillLink: string;
  };
  faq: { title: string; items: Faq[] };
  band: {
    /** [lead, emphasised words, trail]. */
    title: string[];
    body: string;
    cta: string;
  };
  notFound: {
    /** document.title of the 404, already carrying the brand. */
    metaTitle: string;
    /** Carries {code}. */
    eyebrow: string;
    /** Three parts; the middle one is rendered in color. */
    title: string[];
    lead: string;
    backHome: string;
    install: string;
  };
  /** The two error screens (src/app/error.tsx, src/app/global-error.tsx). */
  error: {
    title: string;
    /** Carries {ref}: ` (ref <digest>)` when the error has one, otherwise empty. */
    body: string;
    retry: string;
    home: string;
  };
  /** The privacy and terms pages: metadata, and the notes above their English text. */
  legal: {
    privacyTitle: string;
    privacyDescription: string;
    termsTitle: string;
    termsDescription: string;
    /** Carries {email}. Opens both pages: the service they describe is not available. */
    notAvailable: string;
    /** Empty in English: there is nothing to explain. */
    englishOnly: string;
  };
  footer: {
    tagline: string;
    productBy: string;
    rights: string;
    product: { title: string; commands: string; install: string; agents: string };
    resources: { title: string; source: string; releases: string; changelog: string; license: string };
    legal: { title: string; privacy: string; terms: string };
  };
}

const en: Dictionary = {
  htmlLang: "en",
  ogLocale: "en_US",
  meta: {
    title: "Toolips · Your PDF and image tools, on your own computer",
    description:
      "An open-source command line that merges PDFs, resizes images, makes QR codes and checks files on your own computer. Nothing is uploaded. For you and your AI agent.",
    card: "PDF and image tools on your own computer",
  },
  nav: {
    homeLabel: "Toolips home",
    menuLabel: "Main menu",
    commands: "What it does",
    private: "Privacy",
    agents: "AI agents",
    faq: "Questions",
    install: "Install",
    github: "GitHub",
    openMenu: "Open menu",
    skipToContent: "Skip to content",
    otherLanguage: "ID",
    otherLanguageAria: "Baca dalam Bahasa Indonesia",
  },
  hero: {
    title: ["Everyday file jobs, done on ", "your own computer", "."],
    lead: "Toolips is an open-source command line for PDFs, images, QR codes and checksums. It does what you would open a website for, and nothing is uploaded.",
    installLabel: "Install on macOS and Linux",
    copy: "Copy",
    copied: "Copied the install line.",
    copyFailed: "Could not copy. Select the line and copy it.",
    installNote: "For macOS and Linux. On Windows, download the zip from",
    releasesLabel: "GitHub Releases",
    commands: "See what it does",
    source: "Source on GitHub",
    proof: "Release {version}, {license}. No account.",
  },
  commands: {
    title: ["The jobs you ", "open a website", " for"],
    lede: "Every example runs on Toolips {version}.",
    groups: { pdf: "PDF", pictures: "Pictures", files: "Files and codes" },
    rows: {
      join: {
        title: "Join, split and shrink",
        body: "Put PDFs, or pictures, into one file in the order you list them. Cut a long PDF into shorter parts. Make a heavy one smaller.",
        label: "Commands: join, split and shrink",
      },
      pages: {
        title: "Find, move and cut pages",
        body: "List the pages with their size and rotation, move some to the front, or keep only the ones you need. A signed PDF stops the move and asks you first, because a move makes its signatures invalid.",
        label: "Commands: list, move and extract pages",
      },
      resize: {
        title: "Resize, compress and convert",
        body: "Give it one file, many files or a quoted pattern such as `holiday/*.jpg`. Toolips reads JPG, PNG, GIF, WebP, BMP and TIFF, and writes JPG, PNG or GIF.",
        label: "Commands: resize, compress and convert pictures",
      },
      strip: {
        title: "Remove location and camera details",
        body: "Take the EXIF and GPS data out of a JPG or PNG before you share it. The picture is copied byte for byte, so it loses no quality, and a phone photo stays upright.",
        label: "Command: remove details from pictures",
      },
      qr: {
        title: "Make a QR code",
        body: "Turn a text or a link into a QR code picture. It is made on your computer, and the text goes nowhere else.",
        label: "Command: make a QR code",
      },
      checksum: {
        title: "Check a download",
        body: "Print the SHA-256 checksum of a file, or compare files with the `checksums.txt` that comes with a release.",
        label: "Commands: print and check checksums",
      },
    },
  },
  private: {
    title: ["Your files ", "stay", " on your computer"],
    points: [
      {
        title: "Nothing is uploaded",
        body: "The `document`, `image` and `file` commands work on local files and never use the network.",
      },
      {
        title: "No account",
        body: "You install one file and run it. There is no secret to store.",
      },
      {
        title: "Nothing replaced by accident",
        body: "Your original file is never overwritten. If the result already exists, the command stops unless you add `--overwrite`, and `--dry-run` shows what would be written.",
      },
    ],
  },
  agents: {
    title: ["Your ", "AI agent", " can use it too"],
    body: "One command teaches Claude Code, Codex, Cursor and Gemini CLI to use Toolips. It writes a skill file for them and sends nothing anywhere. An agent gets JSON with `-o json`, an exit code, and a hint on every error.",
    label: "Command: teach your AI agent",
    note: "Run it yourself. An agent that tries it for the whole computer gets `NEEDS_PERSON` and is told to ask you.",
    skillLink: "Read the skill file",
  },
  faq: {
    title: "Questions",
    items: [
      {
        q: "Which systems does it run on?",
        a: "macOS, Linux and Windows, on Intel and ARM processors. The install line is for macOS and Linux. On Windows, download the zip from GitHub Releases. `toolips agent skill install` has not been run on Windows yet.",
      },
      {
        q: "Does anything use the network?",
        a: "The installer downloads the release from GitHub and checks its checksum. The `network` commands connect to the host you name, and `network domain list` asks crt.sh, a public log of certificates. Nothing else does.",
      },
      {
        q: "How do I update it?",
        a: "Run the install line again. It installs the latest release.",
      },
      {
        q: "What happened to the Toolips website?",
        a: "The hosted Toolips service, with its web tools, accounts and paid plan, is not available. Toolips is now this command line.",
      },
    ],
  },
  band: {
    title: ["Run it on ", "one file", "."],
    body: "Install it with the line at the top of this page. `toolips list` shows every command, and `toolips schema` prints them all with their flags as JSON.",
    cta: "Download from GitHub Releases",
  },
  notFound: {
    metaTitle: "Page not found · Toolips",
    eyebrow: "{code} · not found",
    title: ["This page ", "isn't", " here."],
    lead: "It may have moved, or it never existed. The home page shows what Toolips does and how to install it.",
    backHome: "Back to home",
    install: "Install Toolips",
  },
  error: {
    title: "Something broke.",
    body: "An unexpected error hit this page. It's been logged{ref}. You can retry or head back to the home page.",
    retry: "Try again",
    home: "Back to home",
  },
  legal: {
    privacyTitle: "Privacy Policy",
    privacyDescription: "How the hosted Toolips service handled your data. That service is not available.",
    termsTitle: "Terms of Service",
    termsDescription: "The terms of the hosted Toolips service. That service is not available.",
    notAvailable:
      "The hosted Toolips service this page describes, with web tools, accounts and a paid plan, is not available. Toolips is now an open-source command line that runs on your computer and has no account. Questions: {email}.",
    englishOnly: "",
  },
  footer: {
    tagline: "PDF and image tools in one command, on your own computer.",
    productBy: "A product by",
    rights: "All rights reserved.",
    product: { title: "Product", commands: "What it does", install: "Install", agents: "AI agents" },
    resources: {
      title: "Resources",
      source: "Source on GitHub",
      releases: "Releases",
      changelog: "Changelog",
      license: "License",
    },
    legal: { title: "Legal", privacy: "Privacy", terms: "Terms" },
  },
};

const id: Dictionary = {
  htmlLang: "id",
  ogLocale: "id_ID",
  meta: {
    title: "Toolips · Alat PDF dan gambar di komputer sendiri",
    description:
      "Baris perintah sumber terbuka untuk menggabungkan PDF, mengubah ukuran gambar, membuat kode QR, dan memeriksa berkas di komputer sendiri. Tidak ada yang diunggah. Bisa dipakai orang maupun agen AI.",
    card: "Alat PDF dan gambar di komputer sendiri",
  },
  nav: {
    homeLabel: "Beranda Toolips",
    menuLabel: "Menu utama",
    commands: "Fungsinya",
    private: "Privasi",
    agents: "Agen AI",
    faq: "Pertanyaan",
    install: "Pasang",
    github: "GitHub",
    openMenu: "Buka menu",
    skipToContent: "Lewati ke konten",
    otherLanguage: "EN",
    otherLanguageAria: "Read in English",
  },
  hero: {
    title: ["Urusan berkas sehari-hari, selesai di ", "komputer sendiri", "."],
    lead: "Toolips adalah baris perintah sumber terbuka untuk PDF, gambar, kode QR, dan checksum. Hal-hal yang biasanya dikerjakan lewat situs web kini selesai di komputer sendiri, tanpa mengunggah apa pun.",
    installLabel: "Pasang di macOS dan Linux",
    copy: "Salin",
    copied: "Baris instalasi sudah disalin.",
    copyFailed: "Gagal menyalin. Pilih barisnya, lalu salin.",
    installNote: "Untuk macOS dan Linux. Di Windows, unduh berkas zip dari",
    releasesLabel: "GitHub Releases",
    commands: "Lihat fungsinya",
    source: "Kode sumber di GitHub",
    proof: "Rilis {version}, {license}. Tanpa akun.",
  },
  commands: {
    title: ["Pekerjaan yang biasanya dikerjakan lewat ", "situs web", ""],
    lede: "Setiap contoh dijalankan di Toolips {version}.",
    groups: { pdf: "PDF", pictures: "Gambar", files: "Berkas dan kode" },
    rows: {
      join: {
        title: "Gabungkan, pecah, dan kecilkan",
        body: "Gabungkan PDF, atau gambar, menjadi satu berkas sesuai urutan yang ditulis. Pecah PDF yang panjang menjadi beberapa bagian yang lebih pendek. Kecilkan PDF yang berat.",
        label: "Perintah: gabungkan, pecah, dan kecilkan",
      },
      pages: {
        title: "Cari, pindahkan, dan potong halaman",
        body: "Tampilkan daftar halaman beserta ukuran dan rotasinya, pindahkan sebagian ke depan, atau simpan hanya halaman yang diperlukan. Pada PDF bertanda tangan, pemindahan berhenti dan bertanya dulu, karena pemindahan membuat tanda tangannya tidak valid.",
        label: "Perintah: daftar, pindahkan, dan ambil halaman",
      },
      resize: {
        title: "Ubah ukuran, kompres, dan konversi",
        body: "Beri satu berkas, banyak berkas, atau pola dalam tanda kutip seperti `holiday/*.jpg`. Toolips membaca JPG, PNG, GIF, WebP, BMP, dan TIFF, lalu menulis JPG, PNG, atau GIF.",
        label: "Perintah: ubah ukuran, kompres, dan konversi gambar",
      },
      strip: {
        title: "Hapus data lokasi dan kamera",
        body: "Buang data EXIF dan GPS dari JPG atau PNG sebelum dibagikan. Gambar disalin byte demi byte, jadi kualitasnya tidak turun dan foto dari ponsel tetap tegak.",
        label: "Perintah: hapus data dari gambar",
      },
      qr: {
        title: "Buat kode QR",
        body: "Ubah teks atau tautan menjadi gambar kode QR. Kodenya dibuat di komputer sendiri, dan teksnya tidak dikirim ke tempat lain.",
        label: "Perintah: buat kode QR",
      },
      checksum: {
        title: "Periksa hasil unduhan",
        body: "Tampilkan checksum SHA-256 sebuah berkas, atau bandingkan berkas dengan `checksums.txt` yang menyertai sebuah rilis.",
        label: "Perintah: tampilkan dan periksa checksum",
      },
    },
  },
  private: {
    title: ["Berkas ", "tetap", " di komputer sendiri"],
    points: [
      {
        title: "Tidak ada yang diunggah",
        body: "Perintah `document`, `image`, dan `file` bekerja pada berkas lokal dan tidak pernah memakai jaringan.",
      },
      {
        title: "Tanpa akun",
        body: "Pasang satu berkas, lalu jalankan. Tidak ada rahasia yang perlu disimpan.",
      },
      {
        title: "Tidak ada yang tertimpa tanpa sengaja",
        body: "Berkas asli tidak pernah ditimpa. Jika hasilnya sudah ada, perintah berhenti kecuali ditambah `--overwrite`, dan `--dry-run` menampilkan apa yang akan ditulis.",
      },
    ],
  },
  agents: {
    title: ["", "Agen AI", " juga bisa memakainya"],
    body: "Satu perintah mengajari Claude Code, Codex, Cursor, dan Gemini CLI memakai Toolips. Perintah itu menulis berkas skill untuk mereka dan tidak mengirim apa pun ke mana pun. Agen mendapat JSON dengan `-o json`, kode keluar, dan petunjuk pada setiap kesalahan.",
    label: "Perintah: ajari agen AI",
    note: "Jalankan sendiri. Agen yang mencobanya untuk seluruh komputer mendapat `NEEDS_PERSON` dan diminta bertanya kepada Anda.",
    skillLink: "Baca berkas skill",
  },
  faq: {
    title: "Pertanyaan",
    items: [
      {
        q: "Di sistem apa Toolips berjalan?",
        a: "macOS, Linux, dan Windows, pada prosesor Intel maupun ARM. Baris instalasi di atas untuk macOS dan Linux. Di Windows, unduh berkas zip dari GitHub Releases. `toolips agent skill install` belum pernah dijalankan di Windows.",
      },
      {
        q: "Apakah ada yang memakai jaringan?",
        a: "Pemasang mengunduh rilis dari GitHub dan memeriksa checksum-nya. Perintah `network` terhubung ke host yang disebutkan, dan `network domain list` bertanya ke crt.sh, catatan publik sertifikat. Perintah lain tidak memakai jaringan.",
      },
      {
        q: "Bagaimana cara memperbaruinya?",
        a: "Jalankan lagi baris instalasi. Baris itu memasang rilis terbaru.",
      },
      {
        q: "Apa yang terjadi pada situs web Toolips?",
        a: "Layanan daring Toolips, dengan alat web, akun, dan paket berbayar, tidak tersedia. Toolips kini adalah baris perintah ini.",
      },
    ],
  },
  band: {
    title: ["Coba pada ", "satu berkas", "."],
    body: "Pasang dengan baris di bagian atas halaman ini. `toolips list` menampilkan semua perintah, dan `toolips schema` mencetaknya beserta flag-nya sebagai JSON.",
    cta: "Unduh dari GitHub Releases",
  },
  notFound: {
    metaTitle: "Halaman tidak ditemukan · Toolips",
    eyebrow: "{code} · tidak ditemukan",
    title: ["Halaman ini ", "tidak", " ada."],
    lead: "Mungkin sudah dipindah, atau memang tidak pernah ada. Beranda menunjukkan fungsi Toolips dan cara memasangnya.",
    backHome: "Kembali ke beranda",
    install: "Pasang Toolips",
  },
  error: {
    title: "Ada yang tidak beres.",
    body: "Terjadi kesalahan tak terduga pada halaman ini. Kesalahan itu sudah dicatat{ref}. Coba lagi atau kembali ke beranda.",
    retry: "Coba lagi",
    home: "Kembali ke beranda",
  },
  legal: {
    privacyTitle: "Kebijakan Privasi",
    privacyDescription: "Cara layanan daring Toolips menangani data Anda. Layanan itu tidak tersedia.",
    termsTitle: "Ketentuan Layanan",
    termsDescription: "Ketentuan layanan daring Toolips. Layanan itu tidak tersedia.",
    notAvailable:
      "Layanan daring Toolips yang diuraikan di halaman ini, dengan alat web, akun, dan paket berbayar, tidak tersedia. Toolips kini adalah baris perintah sumber terbuka yang berjalan di komputer sendiri dan tidak memakai akun. Pertanyaan: {email}.",
    englishOnly: "Halaman ini untuk saat ini hanya tersedia dalam bahasa Inggris.",
  },
  footer: {
    tagline: "Alat PDF dan gambar dalam satu perintah, di komputer sendiri.",
    productBy: "Produk dari",
    rights: "Hak cipta dilindungi.",
    product: { title: "Produk", commands: "Fungsinya", install: "Pasang", agents: "Agen AI" },
    resources: {
      title: "Proyek",
      source: "Kode sumber di GitHub",
      releases: "Rilis",
      changelog: "Catatan perubahan",
      license: "Lisensi",
    },
    legal: { title: "Legal", privacy: "Privasi", terms: "Ketentuan" },
  },
};

export const dictionaries: Record<Locale, Dictionary> = { en, id };

/** The dictionary for a locale, falling back to English for anything unknown. */
export function dictionaryFor(value: string | undefined | null): Dictionary {
  return dictionaries[isLocale(value) ? value : DEFAULT_LOCALE];
}

/**
 * The locale for a single-route page (the legal pages, the 404), which may have
 * no /en//id prefix to say which language it is in.
 *
 * Same order as the middleware's guess for "/": an explicit stored choice wins,
 * otherwise Cloudflare's edge-resolved country decides, otherwise English. Kept
 * as a pure function of the two inputs so server components can call it with
 * whatever request API they have (cookies()/headers()) and tests with strings.
 */
export function resolveLocale(
  cookieValue: string | undefined | null,
  cfCountry: string | undefined | null,
): Locale {
  if (isLocale(cookieValue)) return cookieValue;
  return cfCountry === "ID" ? "id" : DEFAULT_LOCALE;
}

/** The landing path for a locale, used by the language switch and canonicals. */
export function landingPath(locale: Locale): string {
  return `/${locale}`;
}

/** The locale a reader is NOT on, which is the one the header link offers. */
export function otherLocale(locale: Locale): Locale {
  return locale === "en" ? "id" : "en";
}
