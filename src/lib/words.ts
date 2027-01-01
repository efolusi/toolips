/**
 * Every word of the site, English and Indonesian side by side.
 *
 * Each leaf is a pair made with `w(en, id)`, so a sentence and its translation sit on one line and neither language
 * can lose a key. src/lib/i18n.ts turns the tree into one dictionary per language.
 *
 * FACTS. Every command, flag and claim here is true of the release the site names (CHECKED_RELEASE in
 * src/lib/cli.ts): its README, `toolips schema`, `--help` and real runs. A count or the version never sits in a
 * sentence as a figure: it arrives as a token ({n} tools, {commands} commands, {version}) filled from that release
 * (src/lib/facts.ts), so the same count shows everywhere. A part not built yet is labelled Coming soon / Segera hadir
 * and nothing else (src/__tests__/production-words.test.tsx).
 *
 * Indonesian follows EYD V and the product glossary: file, unggah, kata sandi, kode exit, Segera hadir.
 */

import { ERROR_WORDS } from "./error-words";
import { w } from "./pair";

export { w, type Pair } from "./pair";

export const WORDS = {
  htmlLang: w("en", "id"),
  ogLocale: w("en_US", "id_ID"),

  chrome: {
    skip: w("Skip to content", "Lewati ke konten"),
    home: w("Toolips home", "Beranda Toolips"),
    mainNav: w("Main", "Utama"),
    menuOpen: w("Open menu", "Buka menu"),
    menuClose: w("Close menu", "Tutup menu"),
    nav: {
      home: w("Product", "Produk"),
      pricing: w("Pricing", "Harga"),
      compare: w("Compare", "Perbandingan"),
      docs: w("Docs", "Dokumentasi"),
      download: w("Download", "Unduh"),
    },
    readDocs: w("Read the docs", "Baca dokumentasi"),
    copyLabel: w("Copy the install line", "Salin baris pemasangan"),
    soon: w("Coming soon", "Segera hadir"),
    /** Beside the first program output on an Indonesian page: the CLI prints English and has no language setting; empty in English, so nothing renders there. */
    outputEnglish: w("", "Toolips menampilkan keluarannya dalam bahasa Inggris."),
    person: w("You", "Anda"),
    agent: w("Your AI agent", "Agen AI Anda"),
  },

  footer: {
    tag: w("File tools that never upload, for you and your AI agent.", "Alat file tanpa unggahan, untuk Anda dan agen AI Anda."),
    by: w("A product of PT Efolusi Dunia Teknologi", "Produk PT Efolusi Dunia Teknologi"),
    bottom: w(
      "© 2026 PT Efolusi Dunia Teknologi. The command line is free software under {license}, © Sugeng Agung Suganda. Product names and logos are trademarks of their owners.",
      "© 2026 PT Efolusi Dunia Teknologi. Command line ini perangkat lunak bebas dengan {license}, © Sugeng Agung Suganda. Nama dan logo produk adalah merek dagang pemiliknya.",
    ),
    product: w("Product", "Produk"),
    tools: w("Tools", "Alat"),
    overview: w("Overview", "Ikhtisar"),
    docs: w("Docs", "Dokumentasi"),
    docsHome: w("Docs home", "Beranda dokumentasi"),
    commands: w("Commands", "Perintah"),
    exitCodes: w("Exit codes", "Kode exit"),
    source: w("Source and help", "Sumber dan bantuan"),
    onGitHub: w("Toolips on GitHub", "Toolips di GitHub"),
    releases: w("Releases", "Rilis"),
    changelog: w("Changelog", "Catatan perubahan"),
    license: w("License", "Lisensi"),
    issue: w("Open an issue", "Buka issue"),
    email: w("Email {email}", "Email {email}"),
    legal: w("Legal", "Legal"),
    terms: w("Terms", "Ketentuan"),
    privacy: w("Privacy", "Privasi"),
    deletion: w("Data deletion", "Penghapusan data"),
  },

  home: {
    title: w("Every internet tool, on your own computer · Toolips", "Semua alat internet, di komputer Anda sendiri · Toolips"),
    description: w(
      "Merge a PDF, shrink a photo, strip its location, make a QR code or check a certificate with one command on your own computer. Free and open source.",
      "Gabungkan PDF, kecilkan foto, hapus lokasinya, buat kode QR, atau periksa sertifikat dengan satu perintah di komputer Anda. Gratis dan open source.",
    ),
    card: w("Every internet tool, on your own computer", "Semua alat internet, di komputer Anda sendiri"),
    h1: w("Every internet tool, on your own computer", "Semua alat internet, di komputer Anda sendiri"),
    sub: w(
      "The jobs you open a website for, done by one command where the file already is, for you or your AI agent. {n} tools work today; many more are coming soon.",
      "Tugas yang biasanya membuat Anda membuka situs web, dikerjakan satu perintah di tempat file berada, untuk Anda atau agen AI Anda. {n} alat sudah bisa dipakai; masih banyak lagi yang segera hadir.",
    ),
    browse: w("Browse the tools", "Lihat katalog alat"),
    proof: w("Heavy work, made light. Free and open source, {license}, version {plainVersion}.", "Pekerjaan berat jadi ringan. Gratis dan open source, {license}, versi {plainVersion}."),
    thread: {
      label: w("You ask, your agent runs Toolips", "Anda minta, agen menjalankan Toolips"),
      ask: w("Make a.pdf and b.pdf one file, then strip the location from photo.jpg.", "Gabungkan a.pdf dan b.pdf, lalu hapus lokasi di photo.jpg."),
      confirm: w("Install the Toolips skill for every project?", "Pasang skill Toolips untuk semua proyek?"),
      confirmBody: w(
        "An agent that Toolips recognises, or a run without a terminal, gets the error NEEDS_PERSON here: this step is for a person. The install for the whole computer is yours to run, in your own terminal.",
        "Agen yang dikenali Toolips, atau proses tanpa terminal, mendapat error NEEDS_PERSON di sini: langkah ini untuk orang. Pemasangan untuk seluruh komputer Anda jalankan sendiri, di terminal Anda.",
      ),
      ran: w("Run by you", "Dijalankan oleh Anda"),
    },
    catH: w("Pick a job, run one line", "Pilih tugasnya, jalankan satu baris"),
    catAll: w("See all tools", "Lihat semua alat"),
    catLead: w(
      "{n} tools work today in Toolips {version}. New kinds of files join the catalog release by release, each one marked Coming soon until it ships.",
      "{n} alat sudah bisa dipakai di Toolips {version}. Jenis file baru bergabung ke katalog dari rilis ke rilis, masing-masing bertanda Segera hadir sampai dirilis.",
    ),
    localH: w("Your files stay where they are", "File tetap di tempatnya"),
    localLead: w(
      "The document, image, video, audio, file, data, security, text, time and number commands never use the network. `engine install` downloads only the engine you name, after you say yes. The web commands fetch only from the host you name. The network commands connect to the host you name or to your local network, or ask your DNS resolver. Three of them go further: `network http show` follows redirects to other hosts, `network dns check` also asks the domain's own name servers, and `network domain list` asks crt.sh, a public certificate log.",
      "Perintah document, image, video, audio, file, data, security, text, time, dan number tidak pernah memakai jaringan. `engine install` hanya mengunduh engine yang Anda sebut, setelah Anda setuju. Perintah web hanya mengambil dari host yang Anda sebut. Perintah network terhubung ke host yang Anda sebut atau ke jaringan lokal Anda, atau bertanya ke resolver DNS Anda. Tiga di antaranya menjangkau lebih jauh: `network http show` mengikuti pengalihan ke host lain, `network dns check` juga bertanya ke name server milik domain itu, dan `network domain list` bertanya ke crt.sh, log sertifikat publik.",
    ),
    localPoints: w(
      [
        { icon: "lock", title: "No upload, no account", body: "The job runs where the file is. Nothing to sign up for, nothing sent." },
        { icon: "globe", title: "The network, only on request", body: "`network tls check` connects to the host you type and nowhere else." },
        { icon: "hard-drive", title: "Only what you save", body: "Toolips keeps the snippets, settings and engines you save, and the logs of long runs for up to 7 days. Nothing else." },
      ],
      [
        { icon: "lock", title: "Tanpa unggah, tanpa akun", body: "Tugas berjalan di tempat file berada. Tidak perlu mendaftar, tidak ada yang dikirim." },
        { icon: "globe", title: "Jaringan, hanya bila diminta", body: "`network tls check` menghubungi host yang Anda ketik, tidak ke tempat lain." },
        { icon: "hard-drive", title: "Hanya yang Anda simpan", body: "Toolips menyimpan snippet, pengaturan, dan engine yang Anda simpan, serta log proses panjang paling lama 7 hari. Tidak ada yang lain." },
      ],
    ),
    showFooter: w("document pdf show, Toolips {version}, run on {pdfShowRunDate}", "document pdf show, Toolips {version}, dijalankan {pdfShowRunDate}"),
    tlsHost: w("toolips {version}, run on {tlsRunDate}", "toolips {version}, dijalankan {tlsRunDate}"),
    numH: w("Toolips {version} in three numbers", "Toolips {version} dalam tiga angka"),
    nums: w(
      [
        { label: "tools", hint: "from merging PDFs to reading a JWT; `toolips schema` lists {commands} commands: these {n} tools, `agent skill install`, and {builtIns} commands that run Toolips itself (snippets, settings, engines, `list`, `schema`, `status` and `version`)" },
        { label: "exit codes", hint: "0 to {lastExit}, one meaning each, the same in every 1.x release" },
        { label: "uploads", hint: "by the document, image, file and security commands" },
      ],
      [
        { label: "alat", hint: "dari menggabungkan PDF sampai membaca JWT; `toolips schema` mencatat {commands} perintah: {n} alat ini, `agent skill install`, dan {builtIns} perintah untuk Toolips sendiri (snippet, pengaturan, engine, `list`, `schema`, `status`, dan `version`)" },
        { label: "kode exit", hint: "0 sampai {lastExit}, satu arti masing-masing, sama di setiap rilis 1.x" },
        { label: "unggahan", hint: "oleh perintah document, image, file, dan security" },
      ],
    ),
    safeH: w("Run it twice. Nothing breaks.", "Jalankan dua kali. Tidak ada yang rusak."),
    safeLead: w(
      "A result that exists stays unless you add `--overwrite`. Your input is never replaced. `--dry-run` shows the plan and writes nothing.",
      "Hasil yang sudah ada tetap aman kecuali Anda menambahkan `--overwrite`. File masukan tidak pernah diganti. `--dry-run` menunjukkan yang akan ditulis tanpa menulis apa pun.",
    ),
    steps: w(
      [
        { icon: "play", title: "First run", body: "The PDFs become out.pdf, and its checksum proves which file you have." },
        { icon: "shield", title: "Second run", body: "out.pdf is kept; exit 8 names the command that would replace it." },
        { icon: "eye", title: "Dry run", body: "You see merged.pdf would be written. Nothing is." },
      ],
      [
        { icon: "play", title: "Jalan pertama", body: "Dua PDF menjadi out.pdf, dan checksum-nya memastikan file mana yang Anda pegang." },
        { icon: "shield", title: "Jalan kedua", body: "out.pdf tetap ada; exit 8 menyebut perintah untuk menggantinya." },
        { icon: "eye", title: "Dry run", body: "Terlihat merged.pdf akan ditulis. Tidak ada yang ditulis." },
      ],
    ),
    agentH: w("One command, two readers", "Satu perintah, dua pembaca"),
    agentLead: w(
      "You read a sentence. Your AI agent adds `-o json` and reads an object: the error code, a hint with the next command, and an exit code from 0 to {lastExit}.",
      "Anda membaca kalimat. Agen AI Anda menambahkan `-o json` dan membaca objek: kode kesalahan, petunjuk berisi perintah berikutnya, dan kode exit 0 sampai {lastExit}.",
    ),
    sameCmd: w("same command", "perintah sama"),
    skillH: w("Teach your agent once", "Ajari agen Anda sekali"),
    skillBody: w(
      "`toolips agent skill install` writes one skill file for {agents} and sends nothing. Installing for the whole computer is for a person. Toolips counts its caller as a person only when standard input is a terminal, no agent variable it knows is set, and no agent program it knows runs above it. Any other caller gets `NEEDS_PERSON`. A program that gives itself a terminal and controls its own environment is not told apart from a person: Toolips asks for no password or fingerprint. It may still install into its own folder with `--project`.",
      "`toolips agent skill install` menulis satu file skill untuk {agents} tanpa mengirim apa pun. Pemasangan untuk seluruh komputer hanya boleh dijalankan oleh orang. Toolips menganggap pemanggilnya orang hanya jika input standar adalah terminal, tidak ada variabel agen yang dikenalnya yang terisi, dan tidak ada program agen yang dikenalnya yang berjalan di atasnya. Pemanggil lain mendapat `NEEDS_PERSON`. Program yang memberi dirinya terminal dan mengatur lingkungannya sendiri tidak dapat dibedakan dari orang: Toolips tidak meminta kata sandi atau sidik jari. Agen tetap boleh memasangnya di foldernya sendiri dengan `--project`.",
    ),
    mxH: w("The same rules in six command groups", "Aturan yang sama di enam kelompok perintah"),
    mxLead: w(
      "Learn them once. Each column is one of the {groups} command groups of {version}; the docs list every group.",
      "Pelajari sekali. Setiap kolom adalah satu dari {groups} kelompok perintah di {version}; dokumentasi mencantumkan semua kelompok.",
    ),
    mxRule: w("Rule", "Aturan"),
    mxRows: w(
      [
        { rule: "Works without the network", cells: ["yes", "yes", "yes", "host", "yes", "yes"] },
        { rule: "Text for you, JSON for an agent", cells: ["yes", "yes", "yes", "yes", "yes", "yes"] },
        { rule: "An error code, a hint and exit 0 to {lastExit}", cells: ["yes", "yes", "yes", "yes", "yes", "yes"] },
        { rule: "Shows its plan with --dry-run", cells: ["yes", "yes", "read", "read", "read", "yes"] },
        { rule: "Keeps an existing result", cells: ["yes", "yes", "read", "read", "read", "bak"] },
      ],
      [
        { rule: "Bekerja tanpa jaringan", cells: ["yes", "yes", "yes", "host", "yes", "yes"] },
        { rule: "Teks untuk Anda, JSON untuk agen", cells: ["yes", "yes", "yes", "yes", "yes", "yes"] },
        { rule: "Kode kesalahan, petunjuk, dan exit 0 sampai {lastExit}", cells: ["yes", "yes", "yes", "yes", "yes", "yes"] },
        { rule: "Menunjukkan yang akan ditulis dengan --dry-run", cells: ["yes", "yes", "read", "read", "read", "yes"] },
        { rule: "Menjaga hasil yang sudah ada", cells: ["yes", "yes", "read", "read", "read", "bak"] },
      ],
    ),
    mxCells: {
      yes: w("Yes", "Ya"),
      host: w("No, it uses the network", "Tidak, memakai jaringan"),
      read: w("Reads only, writes nothing", "Hanya membaca, tidak menulis"),
      bak: w("Keeps the old skill as .bak", "Menyimpan skill lama sebagai .bak"),
    },
    installH: w("One line to install", "Satu baris untuk memasang"),
    installLead: w(
      "One file, no account. The line checks the signed checksums.txt before it installs, on {platforms}, {cpus}. Run it again to update.",
      "Satu file, tanpa akun. Baris ini memeriksa checksums.txt bertanda tangan sebelum memasang, di {platforms}, {cpus}. Jalankan lagi untuk memperbarui.",
    ),
    installMore: w("Windows, archives and checks", "Windows, arsip, dan pemeriksaan"),
    faqH: w("Before you install", "Sebelum memasang"),
    faqMore: w("The docs answer the rest, command by command.", "Dokumentasi menjawab sisanya, perintah demi perintah."),
    faq: w(
      [
        { q: "Does anything go over the network?", a: "Only three things. The installer downloads the release from GitHub and checks it, `engine install` downloads only the engine you name and checks its size and SHA-256, and the `network` and `web` commands connect when you run them. The `web` commands fetch only from the host you name. The `network` commands reach the host you name, your local network or your DNS resolver, and three go further: `network http show` follows redirects to other hosts, `network dns check` also asks the domain's own name servers, and `network domain list` asks crt.sh, a public certificate log. The `document`, `image`, `file` and `security` commands work on local files only." },
        { q: "What does it cost?", a: "The command line is free and open source under {license}. A paid plan is coming soon; the command line stays free." },
        { q: "Can my AI agent use it?", a: "Yes. Run `toolips agent skill install` once in your own terminal, not through the agent, and restart the agent. {agents} read the skill; any other agent can add `-o json`." },
        { q: "What happens if I run a command twice?", a: "The second run stops with exit 8 and prints the command that would replace the result. Add `--overwrite` only when you mean it. An input file is never replaced." },
        { q: "How do I remove it?", a: "Delete the one binary, the two skill folders and the folder of the snippets and settings you saved. The download page has the three lines, and the Scoop line for Windows. That folder also holds the engines you installed and the logs of long runs." },
      ],
      [
        { q: "Apa saja yang lewat jaringan?", a: "Hanya tiga hal. Pemasang mengunduh rilis dari GitHub lalu memeriksanya, `engine install` hanya mengunduh engine yang Anda sebut lalu memeriksa ukuran dan SHA-256-nya, dan perintah `network` dan `web` terhubung saat Anda menjalankannya. Perintah `web` hanya mengambil dari host yang Anda sebut. Perintah `network` menghubungi host yang Anda sebut, jaringan lokal Anda, atau resolver DNS Anda, dan tiga di antaranya menjangkau lebih jauh: `network http show` mengikuti pengalihan ke host lain, `network dns check` juga bertanya ke name server milik domain itu, dan `network domain list` bertanya ke crt.sh, log sertifikat publik. Perintah `document`, `image`, `file`, dan `security` hanya bekerja pada file lokal." },
        { q: "Berapa biayanya?", a: "Command line gratis dan open source dengan {license}. Paket berbayar segera hadir; command line tetap gratis." },
        { q: "Bisakah agen AI saya memakainya?", a: "Bisa. Jalankan `toolips agent skill install` sekali di terminal Anda sendiri, bukan lewat agen, lalu mulai ulang agen. {agents} membaca skill itu; agen lain dapat menambahkan `-o json`." },
        { q: "Apa yang terjadi bila perintah dijalankan dua kali?", a: "Jalan kedua berhenti dengan exit 8 dan mencetak perintah untuk mengganti hasilnya. Tambahkan `--overwrite` hanya jika memang ingin. File masukan tidak pernah diganti." },
        { q: "Bagaimana cara menghapusnya?", a: "Hapus satu file biner, dua folder skill, dan folder snippet serta pengaturan yang Anda simpan. Halaman unduhan berisi tiga barisnya, juga baris Scoop untuk Windows. Folder itu juga berisi engine yang Anda pasang dan log proses panjang." },
      ],
    ),
    closeH: w("This QR code never left the computer", "Kode QR ini tidak pernah keluar dari komputer"),
    closeLead: w("Toolips {version} wrote it with the command beside it. Install Toolips and make your own.", "Toolips {version} menulisnya dengan perintah di sebelahnya. Pasang Toolips dan buat milik Anda sendiri."),
    qrAlt: w("The QR code Toolips {version} wrote with this command. It opens toolips.efolusi.com.", "Kode QR yang ditulis Toolips {version} dengan perintah ini. Kode ini membuka toolips.efolusi.com."),
  },

  catalog: {
    all: w("All", "Semua"),
    now: w("Available now", "Sudah tersedia"),
    find: w("Find a tool", "Cari alat"),
    findHint: w("merge, resize, qr, dns", "merge, resize, qr, dns"),
    availability: w("Show tools", "Tampilkan alat"),
    kinds: w("Kinds of file", "Jenis file"),
    none: w("No tool by that name yet. Try another word, or show every kind.", "Belum ada alat dengan nama itu. Coba kata lain, atau tampilkan semua jenis."),
    showAll: w("Show every kind", "Tampilkan semua jenis"),
    count: w("{a} available", "{a} tersedia"),
    more: w("Show all {a}", "Tampilkan semua {a}"),
    shown: w("{a} available tools shown", "{a} alat tersedia ditampilkan"),
    experimental: w("Experimental", "Eksperimental"),
    experimentalNote: w(
      "New in {since}: its name, flags, JSON or exit codes may still change in the next minor release.",
      "Baru di {since}: nama, flag, JSON, atau kode exit-nya masih bisa berubah di rilis minor berikutnya.",
    ),
  },

  tools: {
    title: w("File tools for PDFs, images and checks · Toolips", "Alat file untuk PDF, gambar, dan pemeriksaan · Toolips"),
    description: w(
      "Every Toolips tool by kind of file: what works in {version} today, with the command that runs it, and what is coming soon.",
      "Semua alat Toolips menurut jenis file: yang sudah jalan di {version}, dengan perintah yang menjalankannya, dan yang segera hadir.",
    ),
    h1: w("The Toolips catalog", "Katalog Toolips"),
    lead: w(
      "One command line for many kinds of files. {n} tools work in {version}; the rest of each kind is marked Coming soon.",
      "Satu command line untuk banyak jenis file. {n} alat sudah jalan di {version}; sisanya di setiap jenis bertanda Segera hadir.",
    ),
    kindsH: w("By kind of file", "Menurut jenis file"),
    everyH: w("Every command of {version}", "Setiap perintah {version}"),
    everyLead: w(
      "The {n} tools and `agent skill install`, straight from `toolips schema`: what each does, whether it writes, and whether it gives one result per file.",
      "{n} alat dan `agent skill install`, langsung dari `toolips schema`: fungsi masing-masing, apakah ia menulis, dan apakah ia memberi satu hasil per file.",
    ),
    cols: w(
      ["Command", "What it does", "Writes files", "One result per file", "Network"],
      ["Perintah", "Fungsinya", "Menulis file", "Satu hasil per file", "Jaringan"],
    ),
    agentShort: w("Teach {agents} to use Toolips", "Ajari {agents} memakai Toolips"),
    yes: w("Yes", "Ya"),
    no: w("No", "Tidak"),
    person: w("A person runs it", "Dijalankan orang"),
    none: w("None", "Tidak ada"),
    reach: {
      host: w("The host you name", "Host yang Anda sebut"),
      redirects: w("The host you name, and its redirects", "Host yang Anda sebut, dan redirect-nya"),
      resolver: w("Your DNS resolver, or --server", "Resolver DNS Anda, atau --server"),
      nameservers: w("Your DNS resolver, or --server, and the domain's name servers", "Resolver DNS Anda, atau --server, dan name server milik domain itu"),
      ctlog: w("crt.sh, a public certificate log", "crt.sh, log sertifikat publik"),
      local: w("Your local network, or the local range you name", "Jaringan lokal Anda, atau rentang lokal yang Anda sebut"),
    },
  },

  pricing: {
    title: w("Pricing: the command line is free · Toolips", "Harga: command line gratis · Toolips"),
    description: w(
      "The Toolips command line is free and open source under {license}. {Coming} are coming soon.",
      "Command line Toolips gratis dan open source dengan {license}. {Coming} segera hadir.",
    ),
    h1: w("Free command line. Paid plan coming soon.", "Command line gratis. Paket berbayar segera hadir."),
    lead: w("Every command on this site is in the free command line, under {license}, at home and at work.", "Setiap perintah di situs ini ada di command line gratis, dengan {license}, di rumah maupun di kantor."),
    free: w("Command line", "Command line"),
    freePrice: w("Free", "Gratis"),
    freeSub: w("Open source, {license}", "Open source, {license}"),
    freeItems: w(
      [
        "Every command: PDFs, images, QR codes, checksums, TLS, HTTP, DNS, email records and JWTs",
        "Readable text for you, `-o json` for your AI agent",
        "The agent skill for {agents}",
        "{systems}, each on amd64 and arm64",
        "A stable command keeps its name, flags, JSON and exit codes in every 1.x release; one marked Experimental may still change in the next minor release",
      ],
      [
        "Semua perintah: PDF, gambar, kode QR, checksum, TLS, HTTP, DNS, catatan email, dan JWT",
        "Teks yang mudah dibaca untuk Anda, `-o json` untuk agen AI Anda",
        "Skill agen untuk {agents}",
        "{systems}, masing-masing untuk amd64 dan arm64",
        "Perintah stabil tetap dengan nama, flag, JSON, dan kode exit yang sama di setiap rilis 1.x; perintah bertanda Eksperimental masih bisa berubah di rilis minor berikutnya",
      ],
    ),
    paid: w("Paid plan", "Paket berbayar"),
    paidSub: w("For more than the terminal", "Untuk lebih dari terminal"),
    paidItems: w(
      ["A web app", "Apps for Mac, iPhone and iPad, for big files, batches and offline work", "A hosted service: an API, teams, and heavy AI work a device cannot do itself"],
      ["Aplikasi web", "Aplikasi untuk Mac, iPhone, dan iPad, untuk file besar, kumpulan file, dan kerja offline", "Layanan daring: API, tim, dan pekerjaan AI berat yang tidak sanggup dikerjakan perangkat"],
    ),
    watch: w("Watch the releases on GitHub", "Ikuti rilis di GitHub"),
    commercialH: w("A commercial licence", "Lisensi komersial"),
    commercialBody: w(
      "Building Toolips into a closed-source product, or your company does not allow AGPL software? A commercial licence is available.",
      "Ingin memasukkan Toolips ke produk sumber tertutup, atau perusahaan Anda tidak mengizinkan perangkat lunak AGPL? Lisensi komersial tersedia.",
    ),
    commercialLink: w("Read the commercial licence", "Baca lisensi komersial"),
    faq: w(
      [
        { q: "Will the command line stay free?", a: "Yes. The command line is free and open source, and it stays that way. The paid plan adds apps and a hosted service around it." },
        { q: "Can I use it at work?", a: "Yes, for any purpose. If you change Toolips and give it to others, or let them use it over a network, you share the source of your version under {license}." },
        { q: "What does the paid plan cost?", a: "The paid plan is coming soon. Its price is published on this page the day it opens." },
      ],
      [
        { q: "Apakah command line tetap gratis?", a: "Ya. Command line gratis dan open source, dan akan tetap begitu. Paket berbayar menambahkan aplikasi dan layanan yang di-host di sekitarnya." },
        { q: "Bolehkah dipakai di kantor?", a: "Boleh, untuk keperluan apa pun. Jika Anda mengubah Toolips lalu memberikannya kepada orang lain, atau membiarkan mereka memakainya lewat jaringan, Anda membagikan kode sumber versi Anda dengan {license}." },
        { q: "Berapa harga paket berbayar?", a: "Paket berbayar segera hadir. Harganya diumumkan di halaman ini pada hari paket itu dibuka." },
      ],
    ),
  },

  compare: {
    title: w("Toolips or an online converter · Toolips", "Toolips atau konverter daring · Toolips"),
    description: w(
      "How a command line on your own computer differs from uploading a file to an online converter: where the file goes, the account, the price.",
      "Bedanya command line di komputer sendiri dengan mengunggah file ke konverter daring: ke mana file pergi, akun, dan harga.",
    ),
    h1: w("Toolips or an online converter", "Toolips atau konverter daring"),
    lead: w(
      "Both can merge a PDF or shrink a photo. The difference is where your file spends the next minute.",
      "Keduanya bisa menggabungkan PDF atau mengecilkan foto. Bedanya, di mana file Anda berada semenit ke depan.",
    ),
    what: w("What", "Hal"),
    online: w("An online converter", "Konverter daring"),
    rows: w(
      [
        { what: "Where the file goes", toolips: ["yes", "Stays on your computer"], online: ["no", "Uploaded to the website's server"] },
        { what: "Account", toolips: ["yes", "None"], online: ["plain", "Depends on the website"] },
        { what: "Internet for PDF and image jobs", toolips: ["yes", "Not needed"], online: ["no", "Needed for every file"] },
        { what: "Many files in one run", toolips: ["yes", "A folder or a glob, one result per file"], online: ["plain", "Depends on the website"] },
        { what: "From a script or an AI agent", toolips: ["yes", "`-o json`, exit codes 0 to {lastExit}, an agent skill"], online: ["plain", "Depends on the website"] },
        { what: "An existing file", toolips: ["yes", "Kept unless you add `--overwrite`"], online: ["plain", "You download a new copy"] },
        { what: "Price", toolips: ["yes", "Free, {license}"], online: ["plain", "Depends on the website"] },
        { what: "Word, Excel and PowerPoint to PDF", toolips: ["yes", "With the LibreOffice engine"], online: ["plain", "Depends on the website"] },
      ],
      [
        { what: "Ke mana file pergi", toolips: ["yes", "Tetap di komputer Anda"], online: ["no", "Diunggah ke server situs itu"] },
        { what: "Akun", toolips: ["yes", "Tidak perlu"], online: ["plain", "Tergantung situsnya"] },
        { what: "Internet untuk tugas PDF dan gambar", toolips: ["yes", "Tidak perlu"], online: ["no", "Perlu untuk setiap file"] },
        { what: "Banyak file dalam satu kali jalan", toolips: ["yes", "Folder atau glob, satu hasil per file"], online: ["plain", "Tergantung situsnya"] },
        { what: "Dari skrip atau agen AI", toolips: ["yes", "`-o json`, kode exit 0 sampai {lastExit}, skill agen"], online: ["plain", "Tergantung situsnya"] },
        { what: "File yang sudah ada", toolips: ["yes", "Tetap ada kecuali Anda menambahkan `--overwrite`"], online: ["plain", "Anda mengunduh salinan baru"] },
        { what: "Harga", toolips: ["yes", "Gratis, {license}"], online: ["plain", "Tergantung situsnya"] },
        { what: "Word, Excel, dan PowerPoint ke PDF", toolips: ["yes", "Dengan engine LibreOffice"], online: ["plain", "Tergantung situsnya"] },
      ],
    ),
    whenH: w("Which one fits the job", "Mana yang cocok untuk tugasnya"),
    when: w(
      [
        { icon: "laptop", title: "Toolips fits", body: "A contract, a scan of an ID card, a photo with your location in it, a folder of files, a job your AI agent runs for you." },
        { icon: "globe", title: "An online converter fits", body: "A file you do not mind sharing, on a computer where you cannot install anything." },
      ],
      [
        { icon: "laptop", title: "Toolips cocok untuk", body: "Kontrak, pindaian KTP, foto yang menyimpan lokasi Anda, satu folder file, tugas yang dijalankan agen AI Anda." },
        { icon: "globe", title: "Konverter daring cocok untuk", body: "File yang tidak masalah dibagikan, di komputer yang tidak bisa dipasangi apa pun." },
      ],
    ),
  },

  docs: {
    title: w("Docs: commands, flags and exit codes · Toolips", "Dokumentasi: perintah, flag, dan kode exit · Toolips"),
    description: w(
      "Install Toolips, take your first steps, follow a guide for each job, and look up every command of {version} with its flags, output and error codes.",
      "Pasang Toolips, mulai langkah pertama, ikuti panduan untuk setiap pekerjaan, dan lihat setiap perintah {version} beserta flag, keluaran, dan kode error.",
    ),
    h1: w("How a Toolips command reads", "Cara membaca perintah Toolips"),
    lead: w(
      "Every command has the same shape. Add `--help` at any level to see what sits under it; `toolips schema` prints every command as JSON.",
      "Setiap perintah punya bentuk yang sama. Tambahkan `--help` di tingkat mana pun untuk melihat isinya; `toolips schema` mencetak semua perintah sebagai JSON.",
    ),
    nav: w("On this page", "Di halaman ini"),
    grammarH: w("The shape of a command", "Bentuk sebuah perintah"),
    grammarNote: w("TYPE and VERB are always there; KIND and AREA only where the type has them.", "TYPE dan VERB selalu ada; KIND dan AREA hanya bila jenisnya memilikinya."),
    groupsH: w("The command groups", "Kelompok perintah"),
    groups: {
      document: w("Work with PDFs and other documents", "Mengolah PDF dan dokumen lain"),
      image: w("Work with pictures", "Mengolah gambar"),
      file: w("Work with files and folders", "Mengolah file dan folder"),
      archive: w("Pack, list, check, convert and unpack zip, tar and tar.gz archives", "Mengemas, mendaftar, memeriksa, mengonversi, dan membongkar arsip zip, tar, dan tar.gz"),
      data: w("Format, check, query, compare and convert JSON, YAML, XML, TOML and CSV", "Merapikan, memeriksa, mengueri, membandingkan, dan mengonversi JSON, YAML, XML, TOML, dan CSV"),
      text: w("Edit, query, split, encode, decode and hash text", "Mengedit, mengueri, memotong, mengodekan, mendekode, dan membuat hash teks"),
      time: w("Show, convert and compare times and time zones, and read cron schedules", "Menampilkan, mengonversi, dan membandingkan waktu dan zona waktu, serta membaca jadwal cron"),
      number: w("Convert numbers between bases and units", "Mengonversi bilangan antarbasis dan antarsatuan"),
      video: w("Work with video files", "Mengolah file video"),
      audio: w("Work with sound files", "Mengolah file suara"),
      network: w("Look up hosts, domains and mail setup", "Memeriksa host, domain, dan pengaturan email"),
      web: w("Read and check web pages and sites", "Membaca dan memeriksa halaman web dan situs"),
      security: w("Read tokens and certificates, check and hash passwords, make secrets and UUIDs", "Membaca token dan sertifikat, memeriksa dan membuat hash kata sandi, membuat secret dan UUID"),
      agent: w("Set up AI agents to use Toolips", "Menyiapkan agen AI untuk memakai Toolips"),
      snippet: w("Save chains of Toolips commands and run them", "Menyimpan rangkaian perintah Toolips dan menjalankannya"),
      config: w("Read and change the settings of Toolips", "Membaca dan mengubah pengaturan Toolips"),
      engine: w("Install the outside programs some commands run, such as ffmpeg", "Memasang program luar yang dijalankan beberapa perintah, seperti ffmpeg"),
    },
    flagsH: w("Global flags", "Flag global"),
    flagCol: w("Flag", "Flag"),
    meaningCol: w("What it does", "Fungsinya"),
    flags: w(
      [
        { flag: "-o text|json|auto", text: "The output: text for a person, JSON for an agent; auto picks JSON when stdout is a pipe" },
        { flag: "--pretty", text: "Indent JSON in a pipe or a file; JSON at a terminal is indented already" },
        { flag: "--dry-run", text: "Show what would be written, change nothing" },
        { flag: "--yes", text: "Answers yes to the question Toolips asks before some steps, such as a download or a scan. Toolips cannot tell who added it" },
        { flag: "--to, --to-dir", text: "One output file, or a folder for many results" },
        { flag: "--overwrite", text: "Replace an output that exists; an input is never replaced" },
      ],
      [
        { flag: "-o text|json|auto", text: "Keluaran: teks untuk orang, JSON untuk agen; auto memilih JSON bila stdout berupa pipe" },
        { flag: "--pretty", text: "Merapikan JSON di pipe atau file; JSON di terminal sudah rapi" },
        { flag: "--dry-run", text: "Tampilkan yang akan ditulis, tanpa mengubah apa pun" },
        { flag: "--yes", text: "Menjawab ya untuk pertanyaan Toolips sebelum beberapa langkah, seperti unduhan atau pemindaian. Toolips tidak bisa tahu siapa yang menambahkannya" },
        { flag: "--to, --to-dir", text: "Satu file keluaran, atau folder untuk banyak hasil" },
        { flag: "--overwrite", text: "Ganti keluaran yang sudah ada; masukan tidak pernah diganti" },
      ],
    ),
    exitH: w("Exit codes and error codes", "Kode exit dan kode kesalahan"),
    exitCols: w(["Exit", "Meaning", "Codes"], ["Exit", "Arti", "Kode"]),
    exits: w(
      ["ok", "local failure", "invalid or usage", "not found", "unreachable, or a password wrong or missing", "denied or failed on the far side", "approval needed", "timeout", "output exists"],
      ["berhasil", "gagal di lokal", "tidak valid atau salah pakai", "tidak ditemukan", "tak terjangkau, atau kata sandi salah atau tidak diberikan", "ditolak atau gagal di seberang", "perlu persetujuan", "waktu habis", "keluaran sudah ada"],
    ),
    readmeH: w("The whole reference", "Referensi lengkap"),
    readmeBody: w(
      "The README of {version} holds every command with its limits, the stability promise and the uninstall steps. Agents that read no skills use AGENTS.md.",
      "README {version} memuat setiap perintah beserta batasnya, janji stabilitas, dan langkah menghapus. Agen yang tidak membaca skill memakai AGENTS.md.",
    ),
    readmeLink: w("README on GitHub", "README di GitHub"),
    agentsLink: w("Read AGENTS.md", "Baca AGENTS.md"),
  },

  /** The docs pages under /docs/ (src/app/[lang]/docs/[slug]) and the parts the docs home shares with them. */
  docsPages: {
    sideNav: w("Docs pages", "Halaman dokumentasi"),
    allPages: w("All pages", "Semua halaman"),
    breadcrumb: w("You are here", "Posisi Anda"),
    onThisPage: w("On this page", "Di halaman ini"),
    pager: w("Previous and next page", "Halaman sebelum dan sesudahnya"),
    previous: w("Previous", "Sebelumnya"),
    next: w("Next", "Berikutnya"),
    source: w("Made from the output of Toolips {tag} (commit {commit}).", "Dibuat dari keluaran Toolips {tag} (commit {commit})."),
    groups: {
      start: w("Get started", "Mulai"),
      guides: w("Guides", "Panduan"),
      reference: w("Reference", "Referensi"),
      builtin: w("Built-in commands", "Perintah bawaan"),
    },
    search: {
      label: w("Search the docs", "Cari di dokumentasi"),
      placeholder: w("A command or a task, such as merge", "Perintah atau tugas, seperti merge"),
      hint: w("Press Ctrl or Cmd and / to search from anywhere on this page.", "Tekan Ctrl atau Cmd dan / untuk mencari dari mana saja di halaman ini."),
      none: w("No page matches. Try a shorter word.", "Tidak ada halaman yang cocok. Coba kata yang lebih pendek."),
      results: w("Pages found: {a}", "Halaman yang ditemukan: {a}"),
    },
    allH: w("Every page of the docs", "Semua halaman dokumentasi"),
    code: {
      command: w("Command", "Perintah"),
      output: w("Output", "Keluaran"),
      copy: w("Copy", "Salin"),
      copied: w("Copied", "Tersalin"),
      failed: w("Selected: press Ctrl or Cmd and C", "Sudah dipilih: tekan Ctrl atau Cmd dan C"),
    },
    cmd: {
      usageH: w("Usage", "Cara pakai"),
      experimental: w("Experimental", "Eksperimental"),
      experimentalLine: w(
        "This command is new in {since} and may still change in the next minor release. Then it is stable: its name, flags, JSON and exit codes stay the same in every 1.x release.",
        "Perintah ini baru di {since} dan masih bisa berubah di rilis minor berikutnya. Setelah itu perintah ini stabil: nama, flag, JSON, dan kode exit-nya tetap sama di setiap rilis 1.x.",
      ),
      tierH: w("What it may change", "Apa yang boleh diubah"),
      tiers: {
        read: w("Tier `read` in `toolips schema`: it only reads. It writes no file.", "Tingkat `read` di `toolips schema`: perintah ini hanya membaca. Tidak ada file yang ditulis."),
        change: w(
          "Tier `change` in `toolips schema`: it writes a new file. A file that exists stays unless you add `--overwrite`, and an input is never replaced.",
          "Tingkat `change` di `toolips schema`: perintah ini menulis file baru. File yang sudah ada tetap aman kecuali Anda menambahkan `--overwrite`, dan file masukan tidak pernah diganti.",
        ),
        confirm: w(
          "Tier `confirm` in `toolips schema`: it may ask before it goes on. A person answers y. An agent gets `CONFIRM_REQUIRED` (exit 6) and should ask you; `--yes` answers the question, and Toolips cannot tell whether you or the agent added it.",
          "Tingkat `confirm` di `toolips schema`: perintah ini bisa bertanya dulu sebelum lanjut. Orang menjawab y. Agen mendapat `CONFIRM_REQUIRED` (exit 6) dan sebaiknya bertanya kepada Anda; `--yes` menjawab pertanyaan itu, dan Toolips tidak bisa tahu apakah Anda atau agen yang menambahkannya.",
        ),
        person: w(
          "Tier `person` in `toolips schema`: for the whole computer it is for a person. Toolips counts its caller as a person only when standard input is a terminal, no agent variable it knows is set, and no agent program it knows runs above it. Any other caller gets `NEEDS_PERSON` (exit 6), and `--yes` does not lift it. A program that gives itself a terminal and controls its own environment is not told apart from a person: Toolips asks for no password or fingerprint.",
          "Tingkat `person` di `toolips schema`: untuk seluruh komputer, perintah ini untuk orang. Toolips menganggap pemanggilnya orang hanya jika input standar adalah terminal, tidak ada variabel agen yang dikenalnya yang terisi, dan tidak ada program agen yang dikenalnya yang berjalan di atasnya. Pemanggil lain mendapat `NEEDS_PERSON` (exit 6), dan `--yes` tidak membukanya. Program yang memberi dirinya terminal dan mengatur lingkungannya sendiri tidak dapat dibedakan dari orang: Toolips tidak meminta kata sandi atau sidik jari.",
        ),
      },
      settingsH: w("The settings and a second run", "Daftar pengaturan dan jalan kedua"),
      settings: w(
        "There are two keys: `output` (`auto`, `text` or `json`) and `pretty` (`true` or `false`), applied at a terminal only. A second run with the same value prints the same line and ends with exit 0. Setting a key back to its default prints `(default)`. Any other key is `USAGE` (exit 2):",
        "Ada dua kunci: `output` (`auto`, `text`, atau `json`) dan `pretty` (`true` atau `false`), yang berlaku di terminal saja. Jalan kedua dengan nilai yang sama mencetak baris yang sama dan selesai dengan exit 0. Mengembalikan kunci ke nilai bawaannya mencetak `(default)`. Kunci lain adalah `USAGE` (exit 2):",
      ),
      runH: w("A real run", "Hasil nyata"),
      runText: w("A real run of Toolips {tag}:", "Hasil nyata Toolips {tag}:"),
      runDated: w(
        "A real run of Toolips {tag}, run on {date}. The answer changes with time, so yours may differ:",
        "Hasil nyata Toolips {tag}, dijalankan {date}. Jawabannya berubah seiring waktu, jadi hasil Anda bisa berbeda:",
      ),
      runNetwork: w(
        "This command reaches the network, so the docs show the command only, with no output. Run it to see the answer for your host.",
        "Perintah ini memakai jaringan, jadi dokumentasi hanya menampilkan perintahnya, tanpa keluaran. Jalankan untuk melihat jawaban bagi host Anda.",
      ),
      runEngine: w(
        "This command works with an engine, an outside program that Toolips downloads only when you run `toolips engine install {engine}`, and checks against the size and SHA-256 pinned in Toolips before the program can run. Its output depends on the engine and your system, so the docs show the command only.",
        "Perintah ini bekerja dengan engine, program luar yang diunduh Toolips hanya saat Anda menjalankan `toolips engine install {engine}`, lalu diperiksa dengan ukuran dan SHA-256 yang tertanam di Toolips sebelum program itu bisa berjalan. Keluarannya bergantung pada engine dan sistem Anda, jadi dokumentasi hanya menampilkan perintahnya.",
      ),
      runMasked: w(
        "A part in angle brackets differs on every run or computer, so the docs show a marker in its place.",
        "Bagian di dalam kurung sudut berbeda di setiap proses atau komputer, jadi dokumentasi menampilkan penanda di tempatnya.",
      ),
      types: {
        bool: w("on or off: add the flag to turn it on", "nyala atau mati: tambahkan flag untuk menyalakannya"),
        string: w("text", "teks"),
        int: w("whole number, such as 90", "bilangan bulat, seperti 90"),
        duration: w("duration, such as 10s or 2m", "durasi, seperti 10s atau 2m"),
        float64: w("number, such as 1.5", "angka, seperti 1.5"),
        stringArray: w("text; give the flag once for each value", "teks; berikan flag sekali untuk setiap nilai"),
      },
      flagsH: w("Flags", "Daftar flag"),
      noFlags: w("This command has no flags of its own. The global flags work on it.", "Perintah ini tidak punya flag sendiri. Flag global tetap berlaku."),
      flagCols: w(["Flag", "Type", "Default", "What it does"], ["Flag", "Jenis", "Bawaan", "Fungsinya"]),
      outputH: w("Output", "Keluaran"),
      outputText: w(
        "At a terminal it prints text for a person. With `-o json` it prints one JSON object with `ok`, `command`, `data`, `error` and `meta`: [output and JSON](output-and-json) explains each field and shows a failure in full. This page shows the text only; add `-o json --pretty` to see its `data`.",
        "Di terminal, perintah ini mencetak teks untuk orang. Dengan `-o json`, perintah ini mencetak satu objek JSON berisi `ok`, `command`, `data`, `error`, dan `meta`: [keluaran dan JSON](output-and-json) menjelaskan setiap isinya dan menampilkan satu kegagalan secara utuh. Halaman ini hanya menampilkan teksnya; tambahkan `-o json --pretty` untuk melihat `data`-nya.",
      ),
      results: w(
        "It takes several inputs and gives one result per input in `data.results`. One input that fails does not stop the others.",
        "Perintah ini menerima beberapa masukan dan memberi satu hasil per masukan di `data.results`. Satu masukan yang gagal tidak menghentikan yang lain.",
      ),
      errorsH: w("Errors", "Error"),
      errorsText: w(
        "A failure answers with an error code and an exit code. Every code is on [error codes](error-codes).",
        "Kegagalan dijawab dengan kode error dan kode exit. Semua kode ada di [kode error](error-codes).",
      ),
      description: w(
        "{short}. The usage of toolips {path}, every flag with its default, and what it prints.",
        "{short}. Cara pakai toolips {path}, setiap flag beserta nilai bawaannya, dan apa yang dicetaknya.",
      ),
      descriptionLong: w(
        "{short}. How to run toolips {path}, each of its flags with the default value, what it prints, and the errors it returns.",
        "{short}. Cara menjalankan toolips {path}, setiap flag beserta nilai bawaannya, apa yang dicetaknya, serta error yang mungkin muncul.",
      ),
      descriptionShort: w("{short}. Usage, flags with defaults, and the output of toolips {path}.", "{short}. Cara pakai, flag dan nilai bawaannya, serta keluaran toolips {path}."),
      descriptionMin: w("{short}. The flags, the output and the errors of toolips {path}.", "{short}. Flag, keluaran, dan error toolips {path}."),
    },
    output: {
      title: w("Output and JSON", "Keluaran dan JSON"),
      description: w(
        "How Toolips answers: text for a person, one JSON object for a script or an agent, the fields of that object, and the global flags.",
        "Cara Toolips menjawab: teks untuk orang, satu objek JSON untuk skrip atau agen, isi objek itu, dan flag global yang berlaku di semua perintah.",
      ),
      lead: w(
        "Every command can answer in two ways. A person reads text. A script or an AI agent reads JSON and branches on the codes, never on the words.",
        "Setiap perintah bisa menjawab dengan dua cara. Orang membaca teks. Skrip atau agen AI membaca JSON dan bercabang pada kodenya, bukan pada kata-katanya.",
      ),
      modesH: w("Text or JSON", "Teks atau JSON"),
      modes: w(
        ["`-o text`: text for a person", "`-o json`: one JSON object", "`-o auto`, the default: text at a terminal, JSON when the output goes to a pipe or a file"],
        ["`-o text`: teks untuk orang", "`-o json`: satu objek JSON", "`-o auto`, nilai bawaan: teks di terminal, JSON bila keluaran dialirkan ke pipe atau file"],
      ),
      fieldsH: w("The fields of the JSON object", "Isi objek JSON"),
      fields: w(
        [
          "`ok`: true when the command worked",
          "`command`: the command, with dots, such as `image.strip`",
          "`data`: the result. A field of `data` is never renamed or removed in 1.x",
          "`error`: on a failure, `code`, `message` and `hint`",
          "`meta`: `contract` (stays 2), `version`, and `duration_ms`, how many milliseconds the run took. The runs shown on this site leave `duration_ms` out, because it differs on every run",
        ],
        [
          "`ok`: true bila perintah berhasil",
          "`command`: nama perintah dengan titik, seperti `image.strip`",
          "`data`: hasilnya. Isi `data` tidak pernah diganti nama atau dihapus di 1.x",
          "`error`: saat gagal, berisi `code`, `message`, dan `hint`",
          "`meta`: `contract` (tetap 2), `version`, dan `duration_ms`, lama proses dalam milidetik. Hasil yang ditampilkan di situs ini tidak memuat `duration_ms`, karena nilainya berbeda di setiap proses",
        ],
      ),
      failH: w("A failure as JSON", "Kegagalan sebagai JSON"),
      failText: w("The file exists, so the command stops with `OUTPUT_EXISTS` and exit 8:", "Filenya sudah ada, jadi perintah berhenti dengan `OUTPUT_EXISTS` dan exit 8:"),
      resultsH: w("Several files at once", "Beberapa file sekaligus"),
      resultsText: w(
        "A command that takes several files gives one result per file in `data.results`. One file that fails does not stop the others. The exit code is that of the first file that failed.",
        "Perintah yang menerima beberapa file memberi satu hasil per file di `data.results`. Satu file yang gagal tidak menghentikan yang lain. Kode exit-nya mengikuti file pertama yang gagal.",
      ),
      globalH: w("Global flags", "Flag global"),
      globalText: w("These flags work on every command.", "Flag ini berlaku di semua perintah."),
    },
    errors: {
      title: w("Error codes and exit codes", "Kode error dan kode exit"),
      description: w(
        "Every error code Toolips can return, grouped by exit code, so a script or an agent knows what failed and what to do next.",
        "Semua kode error yang bisa dikembalikan Toolips, dikelompokkan menurut kode exit, agar skrip atau agen tahu apa yang gagal dan langkah berikutnya.",
      ),
      lead: w(
        "Each failure has one error code, `error.code` in JSON. Each code has one exit code. A script branches on these, never on the text of the message.",
        "Setiap kegagalan punya satu kode error, `error.code` di JSON. Setiap kode punya satu kode exit. Skrip bercabang pada kode ini, bukan pada teks pesannya.",
      ),
      tableH: w("The codes", "Daftar kode"),
      /** What each code means and what to do, from the README of the release and the hints the command line prints. */
      notes: w<Readonly<Record<string, string>>>(
        {
          USAGE: "a mistake in the arguments or flags, found before any work; read the hint and fix the command",
          PDF_INVALID: "the input is not a PDF, or is damaged or cut short; get the whole file again",
          PDF_TOO_LARGE: "the PDF or one of its streams is over Toolips' size limit, as a PDF bomb would be, or a PDF over the page limit of `document pdf page list`, `document pdf page move`, `document pdf page extract` and `document pdf page delete`; the hint names the limit",
          IMAGE_INVALID: "the image is empty, damaged or cannot be read; check the input image and the flags",
          FORMAT_UNSUPPORTED: "a file type or format this command does not take; the hint names the ones it does",
          QR_TOO_LONG: "the text does not fit in a QR code; shorten it, or use `--level L`",
          JWT_INVALID: "the input is not a compact JWT; pass one in the form header.payload.signature",
          SUM_FILE_INVALID: "the checksum list cannot be read, or is the JSON of `file hash` with `--key-file`, which holds no plain checksums; check that it is in the sha256sum format, or make it again without the key",
          ENCODING_INVALID: "text that is not valid in the encoding `text decode` was given; check the input, or choose another `--encoding`",
          INPUT_TOO_LARGE: "a text or data input, key or password over its limit; use a shorter input, or write the result to a file with `--to`",
          JSON_INVALID: "input that is not one valid JSON value; fix it at the place the message names",
          YAML_INVALID: "input that is not valid YAML, or an empty input to `data yaml check`; fix it at the place the message names, or get the whole file again",
          CSV_INVALID: "input that is not valid CSV, a header that names a column twice, or an empty input to `data csv check`",
          XML_INVALID: "input that is not one well-formed XML document",
          TOML_INVALID: "input that is not valid TOML, or an empty input to `data toml check`",
          DATA_TOO_COMPLEX: "data nested too deep, or YAML aliases that expand too far; flatten the data, or split it into smaller files",
          DATA_UNSUPPORTED: "data the target format cannot hold, or input a reader does not take",
          SUBTITLE_INVALID: "input that is not a valid SubRip or WebVTT file; fix it at the line the message names",
          CERTIFICATE_INVALID: "input that holds no certificate or key that can be read; give a file that holds one",
          CERTIFICATE_CHECK_FAILED: "a check of `security certificate check` failed: dates, chain or host; see the checks that failed",
          CERTIFICATE_KEY_MISMATCH: "a private key that does not belong to its certificate; give the private key of that certificate",
          PASSWORD_HASH_INVALID: "a hash that is not a bcrypt or Argon2id hash that can be read; check the hash file",
          PDF_SIGNATURE_INVALID: "a digital signature of a PDF that does not match its bytes or certificate; ask the sender for a new copy",
          ARCHIVE_INVALID: "a zip, tar or tar.gz that is damaged, cut short, or no archive; check that the file is whole",
          ARCHIVE_UNSAFE: "an archive entry whose name or link leaves the archive's folder; do not unpack it, and ask whoever sent it for a clean copy",
          ENCRYPTED_FILE_INVALID: "an age file that is damaged, changed or not an age file; nothing was written",
          INPUT_NOT_FOUND: "an input file, or a key or password file, that does not exist; check the path",
          DOMAIN_NOT_FOUND: "a domain or host that does not exist in DNS; check its spelling",
          PDF_PASSWORD_WRONG: "a PDF that needs a password and is not opened, by the password given or because the command takes none; check the password, or unlock it first with `document pdf decrypt`",
          PASSWORD_WRONG: "a password that does not match its hash, or a key, passphrase or password that does not open the file; check it",
          HOST_UNREACHABLE: "the host or URL cannot be reached; check it, the network and the proxy settings",
          TLS_FAILED: "the TLS connection or its certificate check failed, or this machine does not trust the certificate; see it with `network tls check`; an internal host often uses its own CA: trust its CA on this machine for a clean check",
          HTTP_DENIED: "the server refused the request or answered with an error, or a redirect points to another host; try again later, or name the URL it points to",
          SMTP_FAILED: "a mail server that refused a step of `network email test`, or does not speak SMTP; check the host and the port",
          NEEDS_PERSON: "a step for a person at a terminal; the message names what stopped it: an agent, or standard input that is not a terminal; run it yourself in your own terminal, with nothing piped in",
          CONFIRM_REQUIRED: "the command replaces, downloads or changes something and needs a yes, or a person answered no; check with `--dry-run`, ask the user, then run it again with `--yes`",
          OUTPUT_EXISTS: "the output already exists and was not replaced; run again with `--overwrite`, or choose a new path",
          COMMAND_FAILED: "the command, or an engine it runs, failed; follow the hint, and report it as a bug when the hint says so",
          WRITE_FAILED: "a file or folder that cannot be written; check that you may write there, and for `file move` that the folder of the new path exists",
          READ_FAILED: "a file that cannot be read, or a folder where a file was expected; check that the file can be read",
          HASH_MISMATCH: "`file check` on a file that changed, is missing or is not in the list, or `engine install` when the size and SHA-256 pinned in Toolips do not match; then nothing is kept",
          CANCELLED: "Ctrl-C, SIGTERM or SIGHUP stopped the run; it removed the files it had not finished",
          ENGINE_MISSING: "a target only an engine writes, such as a PDF from Markdown",
          HOST_TIMEOUT: "a host or DNS server did not answer in time",
          QUERY_TIMEOUT: "a query ran past its `--timeout`",
          RUN_WAIT_TIMEOUT: "a long run still goes on after `--wait`; come back with `--attach ID`",
        },
        {
          USAGE: "kesalahan pada argumen atau flag, ditemukan sebelum pekerjaan dimulai; baca petunjuknya lalu perbaiki perintahnya",
          PDF_INVALID: "input bukan PDF, atau rusak atau terpotong; ambil lagi file yang utuh",
          PDF_TOO_LARGE: "PDF atau salah satu stream-nya melewati batas ukuran Toolips, seperti PDF bomb, atau PDF yang melewati batas halaman `document pdf page list`, `document pdf page move`, `document pdf page extract`, dan `document pdf page delete`; petunjuknya menyebut batasnya",
          IMAGE_INVALID: "gambar kosong, rusak, atau tidak bisa dibaca; periksa gambar input dan flag-nya",
          FORMAT_UNSUPPORTED: "jenis file atau format yang tidak diterima perintah ini; petunjuknya menyebut yang diterima",
          QR_TOO_LONG: "teks tidak muat dalam kode QR; pendekkan teksnya, atau pakai `--level L`",
          JWT_INVALID: "input bukan JWT ringkas; berikan dalam bentuk header.payload.signature",
          SUM_FILE_INVALID: "daftar checksum tidak bisa dibaca, atau berupa JSON dari `file hash` dengan `--key-file`, yang tidak berisi checksum biasa; pastikan formatnya sha256sum, atau buat lagi tanpa kunci",
          ENCODING_INVALID: "teks tidak valid dalam encoding yang diberikan ke `text decode`; periksa input, atau pilih `--encoding` lain",
          INPUT_TOO_LARGE: "input teks atau data, kunci, atau kata sandi melewati batasnya; pakai input yang lebih pendek, atau tulis hasilnya ke file dengan `--to`",
          JSON_INVALID: "input bukan satu nilai JSON yang valid; perbaiki di tempat yang disebut pesannya",
          YAML_INVALID: "input bukan YAML yang valid, atau input kosong untuk `data yaml check`; perbaiki di tempat yang disebut pesannya, atau ambil lagi file yang utuh",
          CSV_INVALID: "input bukan CSV yang valid, header menyebut satu kolom dua kali, atau input kosong untuk `data csv check`",
          XML_INVALID: "input bukan satu dokumen XML yang strukturnya benar",
          TOML_INVALID: "input bukan TOML yang valid, atau input kosong untuk `data toml check`",
          DATA_TOO_COMPLEX: "data bersarang terlalu dalam, atau alias YAML yang berkembang terlalu jauh; ratakan datanya, atau pecah menjadi file yang lebih kecil",
          DATA_UNSUPPORTED: "data yang tidak bisa ditampung format tujuan, atau input yang tidak diterima pembacanya",
          SUBTITLE_INVALID: "input bukan file SubRip atau WebVTT yang valid; perbaiki di baris yang disebut pesannya",
          CERTIFICATE_INVALID: "input tidak berisi sertifikat atau kunci yang bisa dibaca; berikan file yang berisi salah satunya",
          CERTIFICATE_CHECK_FAILED: "pemeriksaan `security certificate check` gagal: tanggal, rantai, atau host; lihat pemeriksaan yang gagal",
          CERTIFICATE_KEY_MISMATCH: "kunci privat bukan milik sertifikatnya; berikan kunci privat sertifikat itu",
          PASSWORD_HASH_INVALID: "hash bukan hash bcrypt atau Argon2id yang bisa dibaca; periksa file hash-nya",
          PDF_SIGNATURE_INVALID: "tanda tangan digital PDF tidak cocok dengan isi atau sertifikatnya; minta salinan baru dari pengirimnya",
          ARCHIVE_INVALID: "zip, tar, atau tar.gz yang rusak, terpotong, atau bukan arsip; pastikan filenya utuh",
          ARCHIVE_UNSAFE: "entri arsip yang nama atau tautannya keluar dari folder arsip; jangan dibongkar, dan minta salinan bersih dari pengirimnya",
          ENCRYPTED_FILE_INVALID: "file age yang rusak, berubah, atau bukan file age; tidak ada yang ditulis",
          INPUT_NOT_FOUND: "file input, atau file kunci atau kata sandi, tidak ada; periksa path-nya",
          DOMAIN_NOT_FOUND: "domain atau host tidak ada di DNS; periksa ejaannya",
          PDF_PASSWORD_WRONG: "PDF yang perlu kata sandi tidak terbuka, oleh kata sandi yang diberikan atau karena perintahnya tidak menerima kata sandi; periksa kata sandinya, atau buka kuncinya dulu dengan `document pdf decrypt`",
          PASSWORD_WRONG: "kata sandi tidak cocok dengan hash-nya, atau kunci, frasa sandi, atau kata sandi tidak membuka filenya; periksa lagi",
          HOST_UNREACHABLE: "host atau URL tidak bisa dijangkau; periksa alamatnya, jaringan, dan pengaturan proxy",
          TLS_FAILED: "koneksi TLS atau pemeriksaan sertifikatnya gagal, atau mesin ini tidak memercayai sertifikatnya; lihat dengan `network tls check`; host internal sering memakai CA sendiri: percayai CA-nya di mesin ini agar pemeriksaannya bersih",
          HTTP_DENIED: "server menolak permintaan atau menjawab dengan error, atau redirect mengarah ke host lain; coba lagi nanti, atau sebut URL tujuannya",
          SMTP_FAILED: "server mail menolak satu langkah `network email test`, atau tidak memakai SMTP; periksa host dan port-nya",
          NEEDS_PERSON: "langkah untuk orang di terminal; pesannya menyebut apa yang menghentikannya: agen, atau input standar yang bukan terminal; jalankan sendiri di terminal Anda, tanpa pipe ke perintahnya",
          CONFIRM_REQUIRED: "perintah mengganti, mengunduh, atau mengubah sesuatu dan perlu persetujuan, atau seseorang menjawab tidak; periksa dengan `--dry-run`, tanya pengguna, lalu jalankan lagi dengan `--yes`",
          OUTPUT_EXISTS: "output sudah ada dan tidak diganti; jalankan lagi dengan `--overwrite`, atau pilih path baru",
          COMMAND_FAILED: "perintah, atau engine yang dijalankannya, gagal; ikuti petunjuknya, dan laporkan sebagai bug bila petunjuknya meminta",
          WRITE_FAILED: "file atau folder tidak bisa ditulis; pastikan Anda boleh menulis di sana, dan untuk `file move`, folder pada path barunya sudah ada",
          READ_FAILED: "file tidak bisa dibaca, atau yang diberikan folder padahal yang diharapkan file; pastikan filenya bisa dibaca",
          HASH_MISMATCH: "`file check` pada file yang berubah, hilang, atau tidak ada di daftar, atau `engine install` bila ukuran dan SHA-256 yang dipatok di Toolips tidak cocok; lalu tidak ada yang disimpan",
          CANCELLED: "Ctrl-C, SIGTERM, atau SIGHUP menghentikan proses; file yang belum selesai sudah dihapus",
          ENGINE_MISSING: "target yang hanya bisa ditulis engine, seperti PDF dari Markdown",
          HOST_TIMEOUT: "host atau server DNS tidak menjawab tepat waktu",
          QUERY_TIMEOUT: "kueri berjalan melewati `--timeout`-nya",
          RUN_WAIT_TIMEOUT: "proses panjang masih berjalan setelah `--wait`; kembali lagi dengan `--attach ID`",
        },
      ),
      usage: w(
        "A mistake in the arguments or flags is `USAGE`, before any work. A file that cannot be read is `READ_FAILED`, and one that cannot be written is `WRITE_FAILED`.",
        "Kesalahan pada argumen atau flag adalah `USAGE`, sebelum pekerjaan dimulai. File yang tidak bisa dibaca adalah `READ_FAILED`, dan yang tidak bisa ditulis adalah `WRITE_FAILED`.",
      ),
    },
  },

  download: {
    title: w("Install on macOS, Linux and Windows · Toolips", "Pasang di macOS, Linux, dan Windows · Toolips"),
    description: w(
      "Install Toolips {version} with one line or with Scoop, or take the archive for macOS, Linux or Windows on amd64 or arm64 and check it yourself.",
      "Pasang Toolips {version} dengan satu baris atau Scoop, atau ambil arsip untuk macOS, Linux, atau Windows (amd64, arm64) lalu periksa sendiri.",
    ),
    h1: w("Install Toolips {version}", "Pasang Toolips {version}"),
    lead: w(
      "One line installs the newest release and checks it before anything runs. It puts Toolips in /usr/local/bin when you may write there, otherwise in ~/.local/bin, and needs OpenSSL 3 or perl for the signature check. Prefer to do it by hand? Take the archive for your system and follow the steps below it.",
      "Satu baris memasang rilis terbaru dan memeriksanya sebelum apa pun berjalan. Baris ini menaruh Toolips di /usr/local/bin bila Anda boleh menulis di sana, jika tidak di ~/.local/bin, dan memerlukan OpenSSL 3 atau perl untuk memeriksa tanda tangan. Lebih suka manual? Ambil arsip untuk sistem Anda dan ikuti langkah di bawahnya.",
    ),
    handH: w("By hand, on macOS or Linux", "Manual, di macOS atau Linux"),
    handLead: w(
      "Download the archive and checksums.txt into one folder and open a terminal there. Check the archive with your system's own tool, unpack it, and move the program to a folder on your PATH. The lines are for macOS on Apple silicon: put the name of your archive in their place. On Linux, `sha256sum` takes the same flags as `shasum -a 256`.",
      "Unduh arsip dan checksums.txt ke satu folder, lalu buka terminal di sana. Periksa arsip dengan alat bawaan sistem Anda, bongkar, lalu pindahkan programnya ke folder yang ada di PATH. Baris-baris ini untuk macOS di Apple silicon: ganti dengan nama arsip Anda. Di Linux, `sha256sum` menerima flag yang sama dengan `shasum -a 256`.",
    ),
    handPath: w(
      "The check prints the archive's name and OK, and a warning about one line: the first line of checksums.txt names the release, not a file. If `toolips version` then says the command is not found, ~/.local/bin is not on your PATH: run `export PATH=\"$HOME/.local/bin:$PATH\"` and add that line to ~/.zshrc or ~/.bashrc. On Windows, unzip the archive and put toolips.exe in a folder on your PATH, or use Scoop above.",
      "Pemeriksaan mencetak nama arsip dan OK, juga peringatan tentang satu baris: baris pertama checksums.txt menyebut rilisnya, bukan file. Bila `toolips version` lalu menyebut perintahnya tidak ditemukan, ~/.local/bin belum ada di PATH: jalankan `export PATH=\"$HOME/.local/bin:$PATH\"` dan tambahkan baris itu ke ~/.zshrc atau ~/.bashrc. Di Windows, ekstrak arsipnya dan taruh toolips.exe di folder yang ada di PATH, atau pakai Scoop di atas.",
    ),
    scoopH: w("On Windows, with Scoop", "Di Windows, dengan Scoop"),
    scoopLead: w(
      "Add the bucket once, then install. `scoop update toolips` brings the next release, and `scoop uninstall toolips` removes it.",
      "Tambahkan bucket sekali, lalu pasang. `scoop update toolips` membawa rilis berikutnya, dan `scoop uninstall toolips` menghapusnya.",
    ),
    archivesH: w("Scoop on Windows, or one of six archives", "Scoop di Windows, atau salah satu dari enam arsip"),
    archivesLead: w(
      "Scoop installs and updates Toolips on Windows. Each archive holds the Toolips binary, the README and the licence.",
      "Scoop memasang dan memperbarui Toolips di Windows. Setiap arsip berisi biner Toolips, README, dan lisensi.",
    ),
    checkH: w("Check what you downloaded", "Periksa yang Anda unduh"),
    steps: w(
      [
        { icon: "file-check", title: "Compare it with checksums.txt", body: "Once Toolips is installed, it checks the next archive you download against the release's checksums.txt." },
        { icon: "badge-check", title: "Check the build provenance", body: "GitHub's attestation shows the archive was built by the Toolips release workflow." },
        { icon: "code", title: "Or build it from source", body: "With the Go version in go.mod: `make build` writes bin/toolips." },
      ],
      [
        { icon: "file-check", title: "Bandingkan dengan checksums.txt", body: "Setelah Toolips terpasang, Toolips memeriksa arsip berikutnya yang Anda unduh terhadap checksums.txt rilis itu." },
        { icon: "badge-check", title: "Periksa asal build", body: "Atestasi GitHub menunjukkan arsip dibuat oleh workflow rilis Toolips." },
        { icon: "code", title: "Atau build dari kode sumber", body: "Dengan versi Go di go.mod: `make build` menulis bin/toolips." },
      ],
    ),
    uninstallH: w("Uninstall", "Hapus pemasangan"),
    uninstallLead: w(
      "Three lines remove everything Toolips put on your computer. Each can run again: a file that is not there is skipped. On Windows, `scoop uninstall toolips` removes a Scoop install; otherwise delete toolips.exe, the two folders in %USERPROFILE% and %AppData%\\toolips. An install with `--project` wrote the same skill folders inside that project folder: run `rm -rf .claude/skills/toolips .agents/skills/toolips` there.",
      "Tiga baris menghapus semua yang dipasang Toolips di komputer Anda. Masing-masing boleh dijalankan lagi: file yang tidak ada dilewati. Di Windows, `scoop uninstall toolips` menghapus pemasangan lewat Scoop; selain itu hapus toolips.exe, dua folder di %USERPROFILE%, dan %AppData%\\toolips. Pemasangan dengan `--project` menulis folder skill yang sama di dalam folder proyek itu: jalankan `rm -rf .claude/skills/toolips .agents/skills/toolips` di sana.",
    ),
  },

  legal: {
    on: w("On this page", "Di halaman ini"),
  },

  notFound: {
    title: w("Page not found · Toolips", "Halaman tidak ditemukan · Toolips"),
    eyebrow: w("Error {code}", "Kesalahan {code}"),
    h1: w("This page is not here", "Halaman ini tidak ada"),
    lead: w(
      "It may have moved, or it never existed. The catalog shows every Toolips tool, and the docs show how each command reads.",
      "Mungkin sudah dipindah, atau memang tidak pernah ada. Katalog menampilkan setiap alat Toolips, dan dokumentasi menjelaskan cara membaca setiap perintah.",
    ),
    home: w("Back to home", "Kembali ke beranda"),
    tools: w("See the catalog", "Lihat katalog"),
  },

  error: ERROR_WORDS,

} as const;
