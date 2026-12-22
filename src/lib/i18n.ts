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
 * TODAY AND COMING SOON. The landing page shows what runs and what is coming
 * soon. A sentence about what runs today sits beside real output or under
 * `state.today`, and is tied to the command line in src/lib/cli.ts; a part not
 * built yet sits under `state.planned` (shown as "Coming soon") and names no
 * price, date or customer.
 *
 * NUMBERS NEVER LIVE HERE. A version or a licence name arrives as a {version} or
 * {license} token (src/lib/cli.ts), so a translation cannot quietly change what
 * the page claims about the command line. The same holds for the lists the page
 * names (platforms, picture formats, AI agents, command types): both languages
 * build them from src/lib/facts.ts. src/lib/__tests__/claims.test.ts holds every
 * works-today sentence to the release.
 */

import { AGENTS, CPUS, IMAGE_IN, IMAGE_OUT, LOCAL_TYPES, PLATFORMS, code, list } from "./facts";

export const LOCALES = ["en", "id"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";

/** The cookie that remembers a reader's choice. Read by middleware.ts. */
export const LANG_COOKIE = "lang";

export function isLocale(value: string | undefined | null): value is Locale {
  return value === "en" || value === "id";
}

type Item = { title: string; body: string };
type Job = { title: string; body: string; label: string };
type Faq = { q: string; a: string };
type Track = { title: string; today: string[]; planned: string[] };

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
    runs: string;
    agents: string;
    roadmap: string;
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
  /** The two marks of the page: what runs now, and what is a goal. A goal is never written as a fact. */
  state: { today: string; planned: string };
  hero: {
    title: string;
    lead: string;
    installLabel: string;
    /** The copy button of the install block, and what it says after a copy or a refusal. */
    copy: string;
    copied: string;
    copyFailed: string;
    installNote: string;
    releasesLabel: string;
    /** After the Windows note: how to update. */
    updateNote: string;
    more: string;
    /** The command and output beside the hero, and the alt text of the QR code it wrote. */
    qrLabel: string;
    qrAlt: string;
  };
  /** The section of real runs: three jobs and what the release printed. */
  runs: {
    title: string;
    lede: string;
    jobs: { pdf: Job; refuse: Job; hash: Job };
    roadmapLink: string;
  };
  agents: {
    title: string;
    body: string;
    label: string;
    skillBody: string;
    skillLabel: string;
    note: string;
    skillLink: string;
  };
  roadmap: {
    title: string;
    lede: string;
    /** Shown in the "works today" column of a track that has nothing yet. */
    nothingYet: string;
    /** One track per job a person has; `today` lines match TODAY in src/lib/cli.ts one to one. */
    tracks: { documents: Track; pictures: Track; media: Track; files: Track; agents: Track };
    beyond: { title: string; items: Item[]; note: string; releasesLink: string };
  };
  faq: { title: string; items: Faq[] };
  notFound: {
    /** document.title of the 404, already carrying the brand. */
    metaTitle: string;
    /** The meta description of the 404, taken from its lead. */
    description: string;
    /** Carries {code}. */
    eyebrow: string;
    title: string;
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
    /** The visit statistics item of the privacy page, in the reader's language. Words of efolusi.com's privacy notice. */
    visitStats: { label: string; body: string };
  };
  footer: {
    /** The accessible name of the footer's list of links. */
    label: string;
    tagline: string;
    productBy: string;
    rights: string;
    links: { source: string; releases: string; changelog: string; license: string; privacy: string; terms: string };
  };
}

const en: Dictionary = {
  htmlLang: "en",
  ogLocale: "en_US",
  meta: {
    title: "Toolips · PDF, image and QR tools that run on your computer",
    description:
      "Toolips merges PDFs, resizes pictures and makes QR codes on your own computer, for you and your AI agent. The command line is open source; apps and a web app are coming soon.",
    card: "File tools without the upload",
  },
  nav: {
    homeLabel: "Toolips home",
    menuLabel: "Main menu",
    runs: "How to use",
    agents: "AI agents",
    roadmap: "Roadmap",
    faq: "FAQ",
    install: "Install",
    github: "GitHub",
    openMenu: "Open menu",
    skipToContent: "Skip to content",
    otherLanguage: "ID",
    otherLanguageAria: "Baca dalam Bahasa Indonesia",
  },
  state: { today: "Works today", planned: "Coming soon" },
  hero: {
    title: "File tools without the upload",
    lead: "Merging a PDF or shrinking a photo usually means sending it to a website. Toolips does the job where the file already is, and your AI agent can run the same commands.",
    installLabel: `The open-source command line for ${list("en", PLATFORMS)}, on ${list("en", CPUS)}`,
    copy: "Copy",
    copied: "Copied the install line.",
    copyFailed: "Could not copy. Select the line and copy it.",
    installNote: "On Windows, download the zip from",
    releasesLabel: "GitHub Releases",
    updateNote: "To update, run the line again.",
    more: "See it run",
    qrLabel: "Command and output: a QR code made by Toolips",
    qrAlt: "The QR code Toolips wrote. It opens toolips.efolusi.com.",
  },
  runs: {
    title: "Three jobs, as the terminal printed them",
    lede: "Run with the released command line, on demo files.",
    jobs: {
      pdf: {
        title: "Turn scans into one PDF, then fix the order",
        body: "Pictures become pages, the last page moves to the front, and the list shows the result. A signed PDF stops and asks first, because moving pages breaks a signature.",
        label: "Commands and output: make a PDF, move a page, list the pages",
      },
      refuse: {
        title: "Run it twice and the first result is still there",
        body: "The second run stops instead of writing over the result, and names the command that would replace it. Your input file is never changed, and `--dry-run` shows what a command would write.",
        label: "Command and output: the same move, run a second time",
      },
      hash: {
        title: "Check a file you downloaded",
        body: "Print its SHA-256 checksum, or check your downloads against the `checksums.txt` that comes with a release.",
        label: "Command and output: a checksum",
      },
    },
    roadmapLink: "Everything it does today, and what comes next",
  },
  agents: {
    title: "Your AI agent runs the same commands",
    body: "Add `-o json` and every answer is JSON, with an exit code and a hint that names the next command. This is the second run of that move, as an agent reads it.",
    label: "Command and output: the second run, as JSON",
    skillBody: `One command teaches ${list("en", AGENTS)} to use Toolips, and sends nothing anywhere.`,
    skillLabel: "Command: teach your AI agent",
    note: "Only a person installs it for the whole computer: an agent that tries gets `NEEDS_PERSON` and is told to ask you.",
    skillLink: "Read the skill file",
  },
  roadmap: {
    title: "What Toolips does, and what comes next",
    lede: "The command line grows into the other files people upload today. Each line says whether it works today or is coming soon.",
    nothingYet: "Nothing yet.",
    tracks: {
      documents: {
        title: "PDFs and office files",
        today: [
          "Merge, split, compress and rotate PDFs",
          "List, move, extract and delete pages",
          "Add or remove a password",
          "Page numbers, watermarks and booklets",
          "Save the pictures inside a PDF",
        ],
        planned: [
          "Read the text of a PDF, Word file or spreadsheet",
          "Word, Excel and PowerPoint to PDF, and back",
          "Text from scanned pages",
          "Sign, compare, fill in forms, remove text for good",
        ],
      },
      pictures: {
        title: "Pictures",
        today: [
          `Resize, compress, convert, crop and rotate: ${list("en", IMAGE_IN)} in; ${list("en", IMAGE_OUT)} out`,
          "Remove location and camera details",
          "Add a watermark or turn it grey",
          "Put pictures into one PDF",
          "Make a QR code",
        ],
        planned: [
          "Photos from an iPhone (HEIC) and AVIF",
          "Barcodes and app icons",
          "Remove a background or enlarge a photo, with a model downloaded on your yes",
        ],
      },
      media: {
        title: "Video and sound",
        today: [],
        planned: [
          "Convert, compress and trim video and audio",
          "Take the sound out of a video; subtitles",
          "Long jobs keep running while you do something else",
          "The video engine (ffmpeg) installed on your yes",
        ],
      },
      files: {
        title: "Files, archives and data",
        today: ["Checksums: print one, or check files against a list"],
        planned: [
          "Make and open zip and tar files",
          "Encrypt a file",
          "Format, check and convert JSON, CSV and YAML",
          "Compare two texts",
        ],
      },
      agents: {
        title: "For AI agents",
        today: ["JSON answers with exit codes and hints", `A skill for ${list("en", AGENTS)}`],
        planned: [
          "A local MCP server, so an agent calls Toolips as a tool",
          "Saved chains of commands that run on new files in a folder",
        ],
      },
    },
    beyond: {
      title: "Beyond the terminal",
      items: [
        { title: "A web app", body: "The tools inside your browser; the file stays on your device." },
        {
          title: "Apps for Mac, iPhone and iPad",
          body: "The tools in a window, for big files, batches and offline work. Paid plan.",
        },
        {
          title: "A hosted service",
          body: "An API, teams, and heavy AI work a device cannot do itself. Paid plan.",
        },
      ],
      note: "The command line stays free and open source ({license}). Paid plan: coming soon. To hear when it ships,",
      releasesLink: "watch the releases on GitHub",
    },
  },
  faq: {
    title: "Before you install",
    items: [
      {
        q: "Does anything use the network?",
        a: `The installer downloads the release from GitHub and checks its checksum. The ${list("en", code(LOCAL_TYPES))} commands work on local files only and never use the network.`,
      },
      {
        q: "Does it cost money?",
        a: "No. The command line is free and open source, and it stays that way. For the apps and the hosted service on the roadmap: paid plan, coming soon.",
      },
    ],
  },
  notFound: {
    metaTitle: "Page not found · Toolips",
    description: "This page is not here. The Toolips home page shows what Toolips does and how to install it.",
    eyebrow: "Error {code}",
    title: "This page is not here",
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
    visitStats: {
      label: "Visit statistics.",
      body: "Cloudflare Web Analytics runs on the site. It reports page views and page load times to Cloudflare and sets no cookie. Legal basis: legitimate interests, to see how the site is used and how fast it loads.",
    },
  },
  footer: {
    label: "Site links",
    tagline: "File tools without the upload. Open source, for people and AI agents.",
    productBy: "A product by",
    rights: "All rights reserved.",
    links: {
      source: "Source on GitHub",
      releases: "Releases",
      changelog: "Changelog",
      license: "License",
      privacy: "Privacy",
      terms: "Terms",
    },
  },
};

const id: Dictionary = {
  htmlLang: "id",
  ogLocale: "id_ID",
  meta: {
    title: "Toolips · Alat PDF, gambar, dan kode QR di komputer sendiri",
    description:
      "Toolips menggabungkan PDF, mengubah ukuran gambar, dan membuat kode QR di komputer sendiri, untuk Anda dan agen AI Anda. Baris perintahnya sumber terbuka; aplikasi dan aplikasi web segera hadir.",
    card: "Alat berkas tanpa unggahan",
  },
  nav: {
    homeLabel: "Beranda Toolips",
    menuLabel: "Menu utama",
    runs: "Cara pakai",
    agents: "Agen AI",
    roadmap: "Peta jalan",
    faq: "Tanya jawab",
    install: "Pasang",
    github: "GitHub",
    openMenu: "Buka menu",
    skipToContent: "Lewati ke konten",
    otherLanguage: "EN",
    otherLanguageAria: "Read in English",
  },
  state: { today: "Sudah berjalan", planned: "Segera hadir" },
  hero: {
    title: "Alat berkas tanpa unggahan",
    lead: "Menggabungkan PDF atau mengecilkan foto biasanya berarti mengirimnya ke situs web. Toolips mengerjakannya di tempat berkas itu berada, dan agen AI bisa menjalankan perintah yang sama.",
    installLabel: `Baris perintah sumber terbuka untuk ${list("id", PLATFORMS)}, pada ${list("id", CPUS)}`,
    copy: "Salin",
    copied: "Baris instalasi sudah disalin.",
    copyFailed: "Gagal menyalin. Pilih barisnya, lalu salin.",
    installNote: "Di Windows, unduh berkas zip dari",
    releasesLabel: "GitHub Releases",
    updateNote: "Untuk memperbarui, jalankan lagi baris itu.",
    more: "Lihat cara kerjanya",
    qrLabel: "Perintah dan keluaran: kode QR buatan Toolips",
    qrAlt: "Kode QR yang ditulis Toolips. Kode ini membuka toolips.efolusi.com.",
  },
  runs: {
    title: "Tiga pekerjaan, seperti yang dicetak terminal",
    lede: "Dijalankan dengan baris perintah yang sudah rilis, pada berkas demo.",
    jobs: {
      pdf: {
        title: "Jadikan hasil pindai satu PDF, lalu rapikan urutannya",
        body: "Gambar menjadi halaman, halaman terakhir pindah ke depan, dan daftar halaman menunjukkan hasilnya. PDF bertanda tangan berhenti dan bertanya dulu, karena pemindahan merusak tanda tangan.",
        label: "Perintah dan keluaran: buat PDF, pindahkan halaman, tampilkan daftar halaman",
      },
      refuse: {
        title: "Jalankan dua kali, hasil pertama tetap ada",
        body: "Percobaan kedua berhenti tanpa menimpa hasilnya, lalu menyebutkan perintah untuk menggantinya. Berkas masukan tidak pernah diubah, dan `--dry-run` menampilkan apa yang akan ditulis.",
        label: "Perintah dan keluaran: pemindahan yang sama, dijalankan kedua kalinya",
      },
      hash: {
        title: "Periksa berkas yang Anda unduh",
        body: "Tampilkan checksum SHA-256-nya, atau periksa unduhan dengan `checksums.txt` yang menyertai sebuah rilis.",
        label: "Perintah dan keluaran: checksum",
      },
    },
    roadmapLink: "Semua yang sudah berjalan, dan yang berikutnya",
  },
  agents: {
    title: "Agen AI menjalankan perintah yang sama",
    body: "Tambahkan `-o json`: setiap jawaban berupa JSON, dengan kode keluar dan petunjuk perintah berikutnya. Berikut percobaan kedua tadi, seperti yang dibaca agen.",
    label: "Perintah dan keluaran: percobaan kedua, sebagai JSON",
    skillBody: `Satu perintah mengajari ${list("id", AGENTS)} memakai Toolips, tanpa mengirim apa pun.`,
    skillLabel: "Perintah: ajari agen AI",
    note: "Pemasangan untuk seluruh komputer hanya oleh orang: agen yang mencoba mendapat `NEEDS_PERSON` dan diminta bertanya kepada Anda.",
    skillLink: "Baca berkas skill",
  },
  roadmap: {
    title: "Yang dikerjakan Toolips, dan yang berikutnya",
    lede: "Baris perintah ini tumbuh ke berkas lain yang kini masih diunggah orang. Setiap baris menunjukkan apakah sudah berjalan atau segera hadir.",
    nothingYet: "Belum ada.",
    tracks: {
      documents: {
        title: "PDF dan berkas kantor",
        today: [
          "Gabungkan, pecah, kecilkan, dan putar PDF",
          "Tampilkan, pindahkan, ambil, dan hapus halaman",
          "Pasang atau hapus kata sandi",
          "Nomor halaman, tanda air, dan buklet",
          "Simpan gambar yang ada di dalam PDF",
        ],
        planned: [
          "Baca teks PDF, berkas Word, atau lembar kerja",
          "Word, Excel, PowerPoint ke PDF dan sebaliknya",
          "Teks dari hasil pindai",
          "Tanda tangani, bandingkan, isi formulir, hapus teks permanen",
        ],
      },
      pictures: {
        title: "Gambar",
        today: [
          `Ubah ukuran, kompres, konversi, potong, dan putar: baca ${list("id", IMAGE_IN)}; tulis ${list("id", IMAGE_OUT)}`,
          "Hapus data lokasi dan kamera",
          "Beri tanda air atau jadikan abu-abu",
          "Satukan gambar menjadi satu PDF",
          "Buat kode QR",
        ],
        planned: [
          "Foto dari iPhone (HEIC) dan AVIF",
          "Kode batang dan ikon aplikasi",
          "Hapus latar atau perbesar foto, dengan model yang diunduh setelah Anda setuju",
        ],
      },
      media: {
        title: "Video dan suara",
        today: [],
        planned: [
          "Konversi, kompres, dan potong video serta audio",
          "Ambil suara dari video; subtitel",
          "Pekerjaan panjang tetap berjalan sambil Anda bekerja",
          "Mesin video (ffmpeg) dipasang setelah Anda setuju",
        ],
      },
      files: {
        title: "Berkas, arsip, dan data",
        today: ["Checksum: tampilkan, atau periksa berkas dengan daftarnya"],
        planned: [
          "Buat dan buka berkas zip dan tar",
          "Enkripsi berkas",
          "Rapikan, periksa, dan konversi JSON, CSV, YAML",
          "Bandingkan dua teks",
        ],
      },
      agents: {
        title: "Untuk agen AI",
        today: ["Jawaban JSON dengan kode keluar dan petunjuk", `Skill untuk ${list("id", AGENTS)}`],
        planned: [
          "Server MCP lokal, agar agen memanggil Toolips sebagai alat",
          "Rangkaian perintah tersimpan untuk berkas baru di sebuah folder",
        ],
      },
    },
    beyond: {
      title: "Di luar terminal",
      items: [
        { title: "Aplikasi web", body: "Alat di dalam peramban; berkas tetap di perangkat Anda." },
        {
          title: "Aplikasi untuk Mac, iPhone, dan iPad",
          body: "Alat dalam jendela, untuk berkas besar, banyak berkas, dan kerja tanpa internet. Paket berbayar.",
        },
        {
          title: "Layanan daring",
          body: "API, tim, dan pekerjaan AI berat yang tidak sanggup dikerjakan perangkat. Paket berbayar.",
        },
      ],
      note: "Baris perintah tetap gratis dan sumber terbuka ({license}). Paket berbayar: segera hadir. Untuk tahu saat paket itu rilis,",
      releasesLink: "pantau rilis di GitHub",
    },
  },
  faq: {
    title: "Sebelum memasang",
    items: [
      {
        q: "Apakah ada yang memakai jaringan?",
        a: `Pemasang mengunduh rilis dari GitHub dan memeriksa checksum-nya. Perintah ${list("id", code(LOCAL_TYPES))} hanya bekerja pada berkas lokal dan tidak pernah memakai jaringan.`,
      },
      {
        q: "Apakah berbayar?",
        a: "Tidak. Baris perintah ini gratis dan sumber terbuka, dan tetap begitu. Untuk aplikasi dan layanan daring di peta jalan: paket berbayar, segera hadir.",
      },
    ],
  },
  notFound: {
    metaTitle: "Halaman tidak ditemukan · Toolips",
    description: "Halaman ini tidak ada. Beranda Toolips menunjukkan fungsi Toolips dan cara memasangnya.",
    eyebrow: "Kesalahan {code}",
    title: "Halaman ini tidak ada",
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
    visitStats: {
      label: "Statistik kunjungan.",
      body: "Web Analytics milik Cloudflare berjalan di situs ini. Web Analytics melaporkan kunjungan halaman dan waktu muat halaman kepada Cloudflare dan tidak memasang cookie. Dasar pemrosesan: kepentingan yang sah, untuk melihat cara situs dipakai dan seberapa cepat situs dimuat.",
    },
  },
  footer: {
    label: "Tautan situs",
    tagline: "Alat berkas tanpa unggahan. Sumber terbuka, untuk orang dan agen AI.",
    productBy: "Produk dari",
    rights: "Hak cipta dilindungi.",
    links: {
      source: "Kode sumber di GitHub",
      releases: "Rilis",
      changelog: "Catatan perubahan",
      license: "Lisensi",
      privacy: "Privasi",
      terms: "Ketentuan",
    },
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
