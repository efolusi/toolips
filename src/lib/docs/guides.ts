// The guides of the docs, written by hand in both languages: install, first use, the main jobs, the agent skill and
// troubleshooting. The reference pages are generated (src/lib/docs/reference.json); these are the short, friendly
// pages a newcomer reads first.
//
// Each block is one of:
//   p     a sentence or two; `code` in backticks, [a link](slug) to another docs page
//   cmd   a command to type, exactly; the page gives it a copy button
//   out   what that command printed, as a real run printed it (src/lib/cli-fixtures/samples.json or RUNS in
//         src/lib/cli.ts; a test holds every output block to them)
//   list  a short list
// Both languages have the same sections, in the same order, with the same ids and the same commands and outputs.

import samples from "../cli-fixtures/samples.json";
import { TLS_RUN_DATE, UNINSTALL_LINES } from "../cli";
import type { Locale } from "../i18n";
import { WORDS } from "../words";
import type { GUIDE_SLUGS } from "./slugs.mjs";

export type Block = { p: string } | { cmd: string } | { out: string } | { list: readonly string[] };
export type GuideSection = { id: string; h: string; blocks: readonly Block[] };
export type GuideText = { title: string; description: string; lead: string; sections: readonly GuideSection[] };
export type GuideSlug = (typeof GUIDE_SLUGS)[number];

/** The day the guides and the output page last changed. Change it with their text: it is their lastmod and dateModified. */
export const GUIDES_UPDATED = "2026-12-31";

const INSTALL = "curl -fsSL https://raw.githubusercontent.com/sgnd/toolips/main/install.sh | sh";
/** The config folder, removed by the README's third uninstall step. */
const CONFIG_RM = UNINSTALL_LINES[2];
const INSTALL_TO = "curl -fsSL https://raw.githubusercontent.com/sgnd/toolips/main/install.sh | TOOLIPS_INSTALL_DIR=~/bin sh";
const MERGE = "toolips document pdf merge a.pdf b.pdf --to out.pdf";
const MERGE_DRY = "toolips document pdf merge a.pdf b.pdf --to merged.pdf --dry-run";
const MERGE_AGAIN_OUT = "Error: out.pdf already exists\nHint: to replace it, run `toolips document pdf merge a.pdf b.pdf --to out.pdf --overwrite`\n(code OUTPUT_EXISTS, exit 8)";
const DRY_OUT = "Dry run: nothing was changed\nmerged.pdf\nwould merge 2 files";
const STRIP = "toolips image strip photo.jpg --to clean.jpg";
const QR = "toolips image qr create https://toolips.efolusi.com --to toolips.png";
const PAGES = "toolips document pdf page list out.pdf";
const PAGES_OUT = samples.pages.output;
const PAGES_JSON = samples.pagesJson.command;
const PAGES_JSON_OUT = samples.pagesJson.output;
const LIST_OUT = samples.list.output;
const HASH = "toolips file hash out.pdf";
const HASH_OUT = "82947ef18b53f526baecde04ea7881650c29a7ac04539a47a3665b197b9fbc22  out.pdf";
const CHECK = "toolips file check toolips_darwin_arm64.tar.gz --sum-file checksums.txt";
const CHECK_OUT = "ok        toolips_darwin_arm64.tar.gz\n1 ok, 0 failed";
const TLS = "toolips network tls check toolips.efolusi.com";
const TLS_OUT = "toolips.efolusi.com:443  OK  TLS1.3  expires 2027-02-18T08:07:36Z (57 days)  CN=efolusi.com";
const SKILL_DRY = "toolips agent skill install --dry-run";
const SKILL_OUT = "Dry run: nothing was changed\nThe real run needs: a person\ncreated  /Users/you/.claude/skills/toolips/SKILL.md\ncreated  /Users/you/.agents/skills/toolips/SKILL.md";

export const GUIDES: Record<GuideSlug, Record<Locale, GuideText>> = {
  install: {
    en: {
      title: "Install Toolips",
      description: "Install Toolips on macOS, Linux or Windows with one command, check that it works, and remove it again when you no longer need it.",
      lead: "Toolips is one program with no account. You install it once and run it in a terminal, the window where you type commands.",
      sections: [
        {
          id: "macos-linux",
          h: "macOS and Linux",
          blocks: [
            { p: "Open a terminal and run:" },
            { cmd: INSTALL },
            { p: "The script installs a release only when its signature is right. It needs OpenSSL 3 or perl for that check." },
            { p: "If the script prints an `export PATH` line, run that line. Add it to the file it names (such as `~/.zshrc`), so new terminals find Toolips too." },
          ],
        },
        {
          id: "folder",
          h: "Choose the folder",
          blocks: [
            { p: "The script puts Toolips in `/usr/local/bin`, or in `~/.local/bin` when it cannot write there. To choose another folder, make it first:" },
            { cmd: "mkdir -p ~/bin" },
            { p: "Then put `TOOLIPS_INSTALL_DIR` before `sh`:" },
            { cmd: INSTALL_TO },
          ],
        },
        {
          id: "windows",
          h: "Windows",
          blocks: [{ p: "Install Scoop first (scoop.sh). Then run these two commands in PowerShell:" }, { cmd: "scoop bucket add sgnd https://github.com/sgnd/scoop-bucket" }, { cmd: "scoop install sgnd/toolips" }],
        },
        {
          id: "check",
          h: "Check that it works",
          blocks: [{ cmd: "toolips version" }, { p: "You see `toolips v1.5.2`, then the Go version and your system in brackets." }, { p: "Next: [your first commands](first-use)." }],
        },
        {
          id: "completion",
          h: "Complete commands with Tab",
          blocks: [
            { p: "`toolips completion` prints a script that lets your shell finish Toolips commands and flags when you press Tab, for bash, fish, PowerShell and zsh. To try it in the terminal you have open, in zsh:" },
            { cmd: "source <(toolips completion zsh)" },
            { p: "To turn it on for every new terminal, read what your shell needs:" },
            { cmd: "toolips completion zsh --help" },
          ],
        },
        {
          id: "uninstall",
          h: "Uninstall",
          blocks: [{ p: "Remove the program:" }, { cmd: "rm -f /usr/local/bin/toolips ~/.local/bin/toolips" }, { p: "If you chose your own folder, remove Toolips from there instead:" }, { cmd: "rm -f ~/bin/toolips" }, { p: "Remove the agent skill, if you installed it:" }, { cmd: "rm -rf ~/.claude/skills/toolips ~/.agents/skills/toolips" }, { p: "An install with `--project` wrote the same folders inside that project folder; run this there:" }, { cmd: "rm -rf .claude/skills/toolips .agents/skills/toolips" }, { p: "Remove the folder `toolips` in your config folder. It holds your snippets, settings, the engines you installed and the logs of long runs:" }, { cmd: CONFIG_RM }, { p: "On Linux with `$XDG_CONFIG_HOME` set, the folder is `$XDG_CONFIG_HOME/toolips`." }],
        },
      ],
    },
    id: {
      title: "Memasang Toolips",
      description: "Pasang Toolips di macOS, Linux, atau Windows dengan satu perintah, periksa apakah sudah jalan, lalu hapus lagi bila tidak diperlukan.",
      lead: "Toolips adalah satu program tanpa akun. Anda memasangnya sekali, lalu menjalankannya di terminal, yaitu jendela tempat Anda mengetik perintah.",
      sections: [
        {
          id: "macos-linux",
          h: "macOS dan Linux",
          blocks: [
            { p: "Buka terminal, lalu jalankan:" },
            { cmd: INSTALL },
            { p: "Skrip ini hanya memasang rilis yang tanda tangannya benar. Untuk pemeriksaan itu, skrip perlu OpenSSL 3 atau perl." },
            { p: "Bila skrip mencetak baris `export PATH`, jalankan baris itu. Tambahkan juga ke file yang disebutnya (seperti `~/.zshrc`), agar terminal baru juga menemukan Toolips." },
          ],
        },
        {
          id: "folder",
          h: "Pilih foldernya",
          blocks: [
            { p: "Skrip menaruh Toolips di `/usr/local/bin`, atau di `~/.local/bin` bila tidak bisa menulis di sana. Untuk memilih folder lain, buat dulu foldernya:" },
            { cmd: "mkdir -p ~/bin" },
            { p: "Lalu taruh `TOOLIPS_INSTALL_DIR` sebelum `sh`:" },
            { cmd: INSTALL_TO },
          ],
        },
        {
          id: "windows",
          h: "Windows",
          blocks: [{ p: "Pasang Scoop dulu (scoop.sh). Lalu jalankan dua perintah ini di PowerShell:" }, { cmd: "scoop bucket add sgnd https://github.com/sgnd/scoop-bucket" }, { cmd: "scoop install sgnd/toolips" }],
        },
        {
          id: "check",
          h: "Periksa apakah sudah jalan",
          blocks: [{ cmd: "toolips version" }, { p: "Anda melihat `toolips v1.5.2`, lalu versi Go dan sistem Anda di dalam kurung." }, { p: "Berikutnya: [perintah pertama Anda](first-use)." }],
        },
        {
          id: "completion",
          h: "Lengkapi perintah dengan Tab",
          blocks: [
            { p: "`toolips completion` mencetak skrip yang membuat shell Anda melengkapi perintah dan flag Toolips saat Anda menekan Tab, untuk bash, fish, PowerShell, dan zsh. Untuk mencobanya di terminal yang sedang terbuka, di zsh:" },
            { cmd: "source <(toolips completion zsh)" },
            { p: "Untuk mengaktifkannya di setiap terminal baru, baca yang diperlukan shell Anda:" },
            { cmd: "toolips completion zsh --help" },
          ],
        },
        {
          id: "uninstall",
          h: "Menghapus",
          blocks: [{ p: "Hapus programnya:" }, { cmd: "rm -f /usr/local/bin/toolips ~/.local/bin/toolips" }, { p: "Bila Anda memilih folder sendiri, hapus Toolips dari folder itu:" }, { cmd: "rm -f ~/bin/toolips" }, { p: "Hapus skill agen, bila Anda memasangnya:" }, { cmd: "rm -rf ~/.claude/skills/toolips ~/.agents/skills/toolips" }, { p: "Pemasangan dengan `--project` menulis folder yang sama di dalam folder proyek itu; jalankan ini di sana:" }, { cmd: "rm -rf .claude/skills/toolips .agents/skills/toolips" }, { p: "Hapus folder `toolips` di folder konfigurasi Anda. Folder itu menyimpan snippet, pengaturan, engine yang Anda pasang, dan log proses panjang:" }, { cmd: CONFIG_RM }, { p: "Di Linux dengan `$XDG_CONFIG_HOME` terisi, foldernya adalah `$XDG_CONFIG_HOME/toolips`." }],
        },
      ],
    },
  },
  "first-use": {
    en: {
      title: "Your first ten minutes with Toolips",
      description: "Run your first Toolips commands: list what it can do, merge two PDFs, try a change before it happens, and read the answer as JSON.",
      lead: "This page is for a person who has just installed Toolips. Each step has the command to type and what you will see.",
      sections: [
        {
          id: "list",
          h: "1. See what it can do",
          blocks: [
            { cmd: "toolips list" },
            { out: LIST_OUT },
            { p: "Each line is a command group, with what sits under it in brackets. Add `--help` to any command to see more. `completion` makes your shell finish Toolips commands when you press Tab: the [install page](install) shows how to turn it on." },
          ],
        },
        {
          id: "merge",
          h: "2. Merge two PDFs",
          blocks: [{ p: "Take any two PDF files you have. Put them in one folder and rename them `a.pdf` and `b.pdf`. Go to that folder in the terminal and run:" }, { cmd: MERGE }, { out: "out.pdf" }, { p: "Toolips prints the file it wrote. Your files never leave your computer." }],
        },
        {
          id: "safe",
          h: "3. Nothing is replaced by accident",
          blocks: [
            { p: "Run the same command again. The file exists now, so Toolips stops:" },
            { cmd: MERGE },
            { out: MERGE_AGAIN_OUT },
            { p: "The hint gives the exact command to replace it. An input file is never replaced." },
          ],
        },
        {
          id: "dry-run",
          h: "4. Try a change first",
          blocks: [{ p: "Add `--dry-run` to see what a command would write, without writing it:" }, { cmd: MERGE_DRY }, { out: DRY_OUT }],
        },
        {
          id: "shape",
          h: "5. How a command reads",
          blocks: [
            { p: "Every command has the same shape: `toolips TYPE [KIND] [AREA] VERB INPUT [flags]`. TYPE and VERB are always there." },
            { p: "In `toolips document pdf merge`, the type is `document`, the kind is `pdf` and the verb is `merge`." },
            { p: "In `toolips document pdf page list`, the area `page` sits between the kind and the verb: the command lists the pages of a PDF." },
          ],
        },
        {
          id: "json",
          h: "6. Answers for scripts and agents",
          blocks: [
            { p: "Add `-o json` to get one JSON object instead of text. At a terminal it is indented already; `--pretty` indents it in a pipe or a file too:" },
            { cmd: PAGES_JSON },
            { out: PAGES_JSON_OUT },
            { p: "When the output does not go to a terminal (a pipe or a file), Toolips writes JSON on its own. [Output and JSON](output-and-json) explains the fields." },
            { p: "Next: the guides for [images](images), [PDFs](pdf) and [your AI agent](agent-skill)." },
          ],
        },
      ],
    },
    id: {
      title: "Sepuluh menit pertama dengan Toolips",
      description: "Jalankan perintah Toolips pertama Anda: lihat apa yang bisa dilakukan, gabungkan dua PDF, coba perubahan lebih dulu, dan baca jawabannya sebagai JSON.",
      lead: "Halaman ini untuk orang yang baru memasang Toolips. Setiap langkah punya perintah yang diketik dan apa yang akan Anda lihat.",
      sections: [
        {
          id: "list",
          h: "1. Lihat apa yang bisa dilakukan",
          blocks: [
            { cmd: "toolips list" },
            { out: LIST_OUT },
            { p: `${WORDS.chrome.outputEnglish.id} ` + "Setiap baris adalah satu kelompok perintah, dengan isinya di dalam kurung. Tambahkan `--help` pada perintah mana pun untuk melihat lebih banyak. `completion` membuat shell Anda melengkapi perintah Toolips saat Anda menekan Tab: [halaman pemasangan](install) menunjukkan cara mengaktifkannya." },
          ],
        },
        {
          id: "merge",
          h: "2. Gabungkan dua PDF",
          blocks: [{ p: "Ambil dua file PDF apa saja yang Anda punya. Taruh di satu folder dan ganti namanya menjadi `a.pdf` dan `b.pdf`. Masuk ke folder itu di terminal, lalu jalankan:" }, { cmd: MERGE }, { out: "out.pdf" }, { p: "Toolips mencetak file yang ditulisnya. File Anda tidak pernah keluar dari komputer Anda." }],
        },
        {
          id: "safe",
          h: "3. Tidak ada yang tertimpa tanpa sengaja",
          blocks: [
            { p: "Jalankan perintah yang sama sekali lagi. Filenya sudah ada, jadi Toolips berhenti:" },
            { cmd: MERGE },
            { out: MERGE_AGAIN_OUT },
            { p: "Petunjuknya memberi perintah persis untuk menggantinya. File masukan tidak pernah diganti." },
          ],
        },
        {
          id: "dry-run",
          h: "4. Coba perubahan lebih dulu",
          blocks: [{ p: "Tambahkan `--dry-run` untuk melihat apa yang akan ditulis, tanpa menulisnya:" }, { cmd: MERGE_DRY }, { out: DRY_OUT }],
        },
        {
          id: "shape",
          h: "5. Cara membaca perintah",
          blocks: [
            { p: "Setiap perintah punya bentuk yang sama: `toolips TYPE [KIND] [AREA] VERB INPUT [flags]`. TYPE dan VERB selalu ada." },
            { p: "Pada `toolips document pdf merge`, jenisnya `document`, macamnya `pdf`, dan kata kerjanya `merge`." },
            { p: "Pada `toolips document pdf page list`, area `page` berada di antara macam dan kata kerja: perintah ini mendaftar halaman sebuah PDF." },
          ],
        },
        {
          id: "json",
          h: "6. Jawaban untuk skrip dan agen",
          blocks: [
            { p: "Tambahkan `-o json` untuk mendapat satu objek JSON, bukan teks. Di terminal, JSON itu sudah rapi; `--pretty` merapikannya juga di pipe atau file:" },
            { cmd: PAGES_JSON },
            { out: PAGES_JSON_OUT },
            { p: "Bila keluaran tidak menuju terminal (pipe atau file), Toolips menulis JSON dengan sendirinya. [Keluaran dan JSON](output-and-json) menjelaskan isinya." },
            { p: "Berikutnya: panduan untuk [gambar](images), [PDF](pdf), dan [agen AI Anda](agent-skill)." },
          ],
        },
      ],
    },
  },
  images: {
    en: {
      title: "Work with images",
      description: "Remove location data from a photo, make a QR code, and resize, convert or compress pictures on your own computer with Toolips.",
      lead: "The `image` commands read JPG, PNG, GIF, WebP, BMP and TIFF, and write JPG, PNG or GIF. They never use the network.",
      sections: [
        {
          id: "strip",
          h: "Remove the location from a photo",
          blocks: [{ p: "A photo can hold where and when it was taken (EXIF and GPS). To write a copy without it:" }, { cmd: STRIP }, { out: samples.strip.output }],
        },
        {
          id: "qr",
          h: "Make a QR code",
          blocks: [{ cmd: QR }, { out: "toolips.png" }, { p: "`--scale` sets the size of each square. `--level` sets how much damage the code survives." }],
        },
        {
          id: "resize",
          h: "Resize, convert or compress",
          blocks: [
            { p: "Make a photo 800 pixels wide. The height follows the shape:" },
            { cmd: "toolips image resize photo.jpg --width 800 --to small.jpg" },
            { p: "The extension of `--to` names the format, so `--to photo.png` converts too. For many files at once, use `--to-dir` with a folder." },
          ],
        },
        {
          id: "more",
          h: "Every image command",
          blocks: [{ p: "See [image compress](image-compress), [image convert](image-convert), [image crop](image-crop), [image edit](image-edit), [image rotate](image-rotate) and [image merge](image-merge)." }],
        },
      ],
    },
    id: {
      title: "Mengolah gambar",
      description: "Hapus data lokasi dari foto, buat kode QR, lalu ubah ukuran, ubah format, atau perkecil gambar di komputer Anda sendiri dengan Toolips.",
      lead: "Perintah `image` membaca JPG, PNG, GIF, WebP, BMP, dan TIFF, lalu menulis JPG, PNG, atau GIF. Perintah ini tidak pernah memakai jaringan.",
      sections: [
        {
          id: "strip",
          h: "Hapus lokasi dari foto",
          blocks: [{ p: "Foto bisa menyimpan tempat dan waktu pengambilannya (EXIF dan GPS). Untuk menulis salinan tanpa data itu:" }, { cmd: STRIP }, { out: samples.strip.output }],
        },
        {
          id: "qr",
          h: "Buat kode QR",
          blocks: [{ cmd: QR }, { out: "toolips.png" }, { p: "`--scale` mengatur ukuran setiap kotak. `--level` mengatur seberapa tahan kode terhadap kerusakan." }],
        },
        {
          id: "resize",
          h: "Ubah ukuran, format, atau perkecil",
          blocks: [
            { p: "Buat foto selebar 800 piksel. Tingginya mengikuti bentuk foto:" },
            { cmd: "toolips image resize photo.jpg --width 800 --to small.jpg" },
            { p: "Ekstensi pada `--to` menentukan format, jadi `--to photo.png` juga mengubah format. Untuk banyak file sekaligus, pakai `--to-dir` dengan sebuah folder." },
          ],
        },
        {
          id: "more",
          h: "Semua perintah gambar",
          blocks: [{ p: "Lihat [image compress](image-compress), [image convert](image-convert), [image crop](image-crop), [image edit](image-edit), [image rotate](image-rotate), dan [image merge](image-merge)." }],
        },
      ],
    },
  },
  pdf: {
    en: {
      title: "Work with PDFs",
      description: "Merge PDFs, list and move their pages, add a password or a watermark, and make them smaller, all on your own computer with Toolips.",
      lead: "The `document pdf` commands change PDFs on your computer. They never use the network.",
      sections: [
        {
          id: "merge",
          h: "Merge PDFs",
          blocks: [{ cmd: MERGE }, { out: "out.pdf" }],
        },
        {
          id: "pages",
          h: "See the pages",
          blocks: [{ cmd: PAGES }, { out: PAGES_OUT }, { p: "Sizes are in points, as a PDF reader shows them." }],
        },
        {
          id: "choose",
          h: "Choose pages",
          blocks: [
            { p: "`--pages` takes a list such as `1-3,5`, or `even`, `odd`, or `l` for the last page. To keep only pages 1 to 3:" },
            { cmd: "toolips document pdf page extract out.pdf --pages 1-3 --to first.pdf" },
          ],
        },
        {
          id: "more",
          h: "Every PDF command",
          blocks: [
            {
              list: [
                "Password: [encrypt](document-pdf-encrypt) and [decrypt](document-pdf-decrypt) read the password from a file, never from the command",
                "Watermark, page numbers, several pages per sheet: [edit](document-pdf-edit)",
                "Smaller file: [compress](document-pdf-compress)",
                "Pages: [move](document-pdf-page-move), [delete](document-pdf-page-delete), [rotate](document-pdf-rotate), [split](document-pdf-split)",
              ],
            },
          ],
        },
      ],
    },
    id: {
      title: "Mengolah PDF",
      description: "Gabungkan PDF, lihat dan pindahkan halamannya, tambahkan kata sandi atau watermark, lalu perkecil ukurannya, semua di komputer Anda dengan Toolips.",
      lead: "Perintah `document pdf` mengubah PDF di komputer Anda. Perintah ini tidak pernah memakai jaringan.",
      sections: [
        {
          id: "merge",
          h: "Gabungkan PDF",
          blocks: [{ cmd: MERGE }, { out: "out.pdf" }],
        },
        {
          id: "pages",
          h: "Lihat halamannya",
          blocks: [{ cmd: PAGES }, { out: PAGES_OUT }, { p: "Ukurannya dalam poin, seperti yang ditampilkan pembaca PDF." }],
        },
        {
          id: "choose",
          h: "Pilih halaman",
          blocks: [
            { p: "`--pages` menerima daftar seperti `1-3,5`, atau `even`, `odd`, atau `l` untuk halaman terakhir. Untuk menyimpan halaman 1 sampai 3 saja:" },
            { cmd: "toolips document pdf page extract out.pdf --pages 1-3 --to first.pdf" },
          ],
        },
        {
          id: "more",
          h: "Semua perintah PDF",
          blocks: [
            {
              list: [
                "Kata sandi: [encrypt](document-pdf-encrypt) dan [decrypt](document-pdf-decrypt) membaca kata sandi dari file, tidak pernah dari perintah",
                "Watermark, nomor halaman, beberapa halaman per lembar: [edit](document-pdf-edit)",
                "File lebih kecil: [compress](document-pdf-compress)",
                "Halaman: [move](document-pdf-page-move), [delete](document-pdf-page-delete), [rotate](document-pdf-rotate), [split](document-pdf-split)",
              ],
            },
          ],
        },
      ],
    },
  },
  "files-and-hashes": {
    en: {
      title: "Check files with hashes",
      description: "Print the checksum of a file and compare a download with its checksums.txt, so you know the file is the one that was published.",
      lead: "A checksum (a hash) is a short fingerprint of a file. If one byte changes, the checksum changes.",
      sections: [
        {
          id: "hash",
          h: "Print a checksum",
          blocks: [{ cmd: HASH }, { out: HASH_OUT }, { p: "It uses SHA-256. `--algo` picks sha512, sha1 or md5." }],
        },
        {
          id: "check",
          h: "Check a download",
          blocks: [
            { p: "A release often comes with a `checksums.txt`. Name the files you downloaded:" },
            { cmd: CHECK },
            { out: CHECK_OUT },
            { p: "A file that does not match fails with `HASH_MISMATCH` (exit 1)." },
          ],
        },
      ],
    },
    id: {
      title: "Memeriksa file dengan hash",
      description: "Cetak checksum sebuah file dan cocokkan file unduhan dengan checksums.txt miliknya, agar Anda tahu file itu sama dengan yang dirilis.",
      lead: "Checksum (hash) adalah sidik jari pendek sebuah file. Bila satu byte berubah, checksumnya ikut berubah.",
      sections: [
        {
          id: "hash",
          h: "Cetak checksum",
          blocks: [{ cmd: HASH }, { out: HASH_OUT }, { p: "Perintah ini memakai SHA-256. `--algo` memilih sha512, sha1, atau md5." }],
        },
        {
          id: "check",
          h: "Periksa file unduhan",
          blocks: [
            { p: "Sebuah rilis sering datang dengan `checksums.txt`. Sebutkan file yang Anda unduh:" },
            { cmd: CHECK },
            { out: CHECK_OUT },
            { p: "File yang tidak cocok gagal dengan `HASH_MISMATCH` (exit 1)." },
          ],
        },
      ],
    },
  },
  "network-checks": {
    en: {
      title: "Check a website or a domain",
      description: "Check when a TLS certificate expires, see the DNS records of a domain, test its mail setup and follow the redirects of a URL.",
      lead: "The `network` commands connect to the host you name or to your local network, and the DNS commands ask your own DNS resolver. Three go further: `network http show` follows redirects to other hosts, `network dns check` also asks the domain's own name servers, and `network domain list` asks crt.sh, a public certificate log.",
      sections: [
        {
          id: "tls",
          h: "When does the certificate expire?",
          blocks: [{ cmd: TLS }, { out: TLS_OUT }, { p: `Run on ${TLS_RUN_DATE}: the days count from the day you run it.` }, { p: "The host may also be `host:port` or an `https://` URL. A port there that differs from `--port` is `USAGE`." }],
        },
        {
          id: "mail",
          h: "Is the mail setup right?",
          blocks: [{ cmd: "toolips network email check efolusi.com" }, { p: "It reads the MX, SPF and DMARC records and names what is missing or wrong." }],
        },
        {
          id: "more",
          h: "More checks",
          blocks: [
            {
              list: [
                "DNS records: [network dns show](network-dns-show)",
                "Status, redirects and headers of a URL: [network http show](network-http-show)",
                "Certificates logged for a domain: [network domain list](network-domain-list)",
              ],
            },
            { p: "A host that does not answer in time fails with `HOST_TIMEOUT` (exit 7). On the TLS, DNS, mail and certificate log checks, `--timeout` gives it longer." },
            { p: "When `HTTP_PROXY` or `HTTPS_PROXY` is set, `network http show` and `network domain list` go through that proxy." },
          ],
        },
      ],
    },
    id: {
      title: "Memeriksa situs web atau domain",
      description: "Periksa kapan sertifikat TLS kedaluwarsa, lihat catatan DNS sebuah domain, uji pengaturan emailnya, dan ikuti pengalihan sebuah URL.",
      lead: "Perintah `network` terhubung ke host yang Anda sebut atau ke jaringan lokal Anda, dan perintah DNS bertanya ke resolver DNS Anda sendiri. Tiga di antaranya menjangkau lebih jauh: `network http show` mengikuti pengalihan ke host lain, `network dns check` juga bertanya ke name server milik domain itu, dan `network domain list` bertanya ke crt.sh, log sertifikat publik.",
      sections: [
        {
          id: "tls",
          h: "Kapan sertifikatnya kedaluwarsa?",
          blocks: [{ cmd: TLS }, { out: TLS_OUT }, { p: `Dijalankan pada ${TLS_RUN_DATE}: jumlah harinya dihitung dari hari Anda menjalankannya.` }, { p: "Host juga boleh ditulis `host:port` atau URL `https://`. Port di sana yang berbeda dari `--port` adalah `USAGE`." }],
        },
        {
          id: "mail",
          h: "Apakah pengaturan email sudah benar?",
          blocks: [{ cmd: "toolips network email check efolusi.com" }, { p: "Perintah ini membaca catatan MX, SPF, dan DMARC, lalu menyebut yang hilang atau salah." }],
        },
        {
          id: "more",
          h: "Pemeriksaan lain",
          blocks: [
            {
              list: [
                "Catatan DNS: [network dns show](network-dns-show)",
                "Status, pengalihan, dan header sebuah URL: [network http show](network-http-show)",
                "Sertifikat yang tercatat untuk sebuah domain: [network domain list](network-domain-list)",
              ],
            },
            { p: "Host yang tidak menjawab tepat waktu gagal dengan `HOST_TIMEOUT` (exit 7). Pada pemeriksaan TLS, DNS, email, dan log sertifikat, `--timeout` memberinya waktu lebih lama." },
            { p: "Jika `HTTP_PROXY` atau `HTTPS_PROXY` diatur, `network http show` dan `network domain list` lewat proxy itu." },
          ],
        },
      ],
    },
  },
  "agent-skill": {
    en: {
      title: "Let your AI agent use Toolips",
      description: "Install the Toolips skill so Claude Code, Codex, Cursor and Gemini CLI know how to use it, and learn what an agent may and may not do.",
      lead: "A skill is a short text file that teaches an AI agent how to use a tool. Toolips writes its own.",
      sections: [
        {
          id: "install",
          h: "Install the skill",
          blocks: [
            { p: "See where it would write first:" },
            { cmd: SKILL_DRY },
            { out: SKILL_OUT },
            { p: "Then run it without `--dry-run`, yourself, in your own terminal. It sends nothing anywhere. Run by an agent, it stops with `NEEDS_PERSON`: installing for the whole computer is for a person." },
          ],
        },
        {
          id: "project",
          h: "Only for one folder",
          blocks: [{ cmd: "toolips agent skill install --project" }, { p: "This writes the skill into the folder you are in. An agent may run this one itself." }],
        },
        {
          id: "rules",
          h: "What an agent may do",
          blocks: [
            { p: "Installing for the whole computer is for a person. Toolips counts its caller as a person only when standard input is a terminal, no agent variable it knows is set, and no agent program it knows runs above it. Any other caller gets `NEEDS_PERSON` (exit 6) and should ask you. A program that gives itself a terminal and controls its own environment is not told apart from a person: Toolips asks for no password or fingerprint." },
            {
              p: "Before some steps, such as an engine download, a scan of another host or replacing more than three files, Toolips asks first. An agent gets `CONFIRM_REQUIRED` (exit 6) and should ask you. `--yes` answers the question, and Toolips cannot tell whether you or the agent added it: the skill tells the agent to add it only after you agreed.",
            },
            { p: "An agent reads `-o json` and branches on `error.code`. See [output and JSON](output-and-json)." },
            { p: "Run the install again after an update. A changed skill file is kept as `.bak`." },
          ],
        },
      ],
    },
    id: {
      title: "Izinkan agen AI Anda memakai Toolips",
      description: "Pasang skill Toolips agar Claude Code, Codex, Cursor, dan Gemini CLI tahu cara memakainya, dan pelajari apa yang boleh dan tidak boleh dilakukan agen.",
      lead: "Skill adalah file teks pendek yang mengajari agen AI cara memakai sebuah alat. Toolips menulis skill miliknya sendiri.",
      sections: [
        {
          id: "install",
          h: "Pasang skill",
          blocks: [
            { p: "Lihat dulu di mana skill akan ditulis:" },
            { cmd: SKILL_DRY },
            { out: SKILL_OUT },
            { p: "Lalu jalankan tanpa `--dry-run`, sendiri, di terminal Anda. Perintah ini tidak mengirim apa pun ke mana pun. Bila dijalankan agen, perintah ini berhenti dengan `NEEDS_PERSON`: pemasangan untuk seluruh komputer hanya boleh dijalankan oleh orang." },
          ],
        },
        {
          id: "project",
          h: "Hanya untuk satu folder",
          blocks: [{ cmd: "toolips agent skill install --project" }, { p: "Ini menulis skill ke folder tempat Anda berada. Agen boleh menjalankan yang ini sendiri." }],
        },
        {
          id: "rules",
          h: "Yang boleh dilakukan agen",
          blocks: [
            { p: "Pemasangan untuk seluruh komputer hanya boleh dijalankan oleh orang. Toolips menganggap pemanggilnya orang hanya jika input standar adalah terminal, tidak ada variabel agen yang dikenalnya yang terisi, dan tidak ada program agen yang dikenalnya yang berjalan di atasnya. Pemanggil lain mendapat `NEEDS_PERSON` (exit 6) dan sebaiknya bertanya kepada Anda. Program yang memberi dirinya terminal dan mengatur lingkungannya sendiri tidak dapat dibedakan dari orang: Toolips tidak meminta kata sandi atau sidik jari." },
            {
              p: "Sebelum beberapa langkah, seperti mengunduh engine, memindai host lain, atau mengganti lebih dari tiga file, Toolips bertanya dulu. Agen mendapat `CONFIRM_REQUIRED` (exit 6) dan sebaiknya bertanya kepada Anda. `--yes` menjawab pertanyaan itu, dan Toolips tidak bisa tahu apakah Anda atau agen yang menambahkannya: skill meminta agen menambahkannya hanya setelah Anda setuju.",
            },
            { p: "Agen membaca `-o json` dan bercabang pada `error.code`. Lihat [keluaran dan JSON](output-and-json)." },
            { p: "Jalankan pemasangan lagi setelah pembaruan. File skill yang berubah disimpan sebagai `.bak`." },
          ],
        },
      ],
    },
  },
  troubleshooting: {
    en: {
      title: "When a command fails",
      description: "What to do when a Toolips command fails: read the error code and the hint, and fix the most common causes such as a file that already exists.",
      lead: "Every failure prints an error, a hint and a code. The hint usually gives the command that works.",
      sections: [
        {
          id: "read",
          h: "Read the error",
          blocks: [{ cmd: MERGE }, { out: MERGE_AGAIN_OUT }, { p: "`OUTPUT_EXISTS` is the code and 8 is the exit code. All codes are on [error codes](error-codes)." }],
        },
        {
          id: "common",
          h: "Common causes",
          blocks: [
            {
              list: [
                "`OUTPUT_EXISTS`: the output file is there already. Add `--overwrite`, or pick another name",
                "`USAGE`: a flag or an argument is wrong. Add `--help` to the command",
                "`INPUT_NOT_FOUND`: check the file name and the folder you are in",
                "`PDF_PASSWORD_WRONG`: the PDF needs a password. Use `document pdf decrypt` with `--password-file`",
                "`HOST_TIMEOUT`: the host did not answer in time. Try again, or add `--timeout` to a TLS, DNS, mail or certificate log check",
                "`NEEDS_PERSON`: a caller Toolips does not count as a person (a recognised agent, or a run without a terminal) asked for a step that is for a person. Run it yourself",
              ],
            },
          ],
        },
        {
          id: "stopped",
          h: "A run you stopped",
          blocks: [{ p: "Ctrl-C stops a run. Toolips removes the files it had not finished and answers `CANCELLED` (exit 1)." }],
        },
        {
          id: "help",
          h: "Still stuck",
          blocks: [{ p: "Write to hi@efolusi.com, or open an issue at github.com/sgnd/toolips/issues. Both links are in the footer of every page." }],
        },
      ],
    },
    id: {
      title: "Saat perintah gagal",
      description: "Yang perlu dilakukan saat perintah Toolips gagal: baca kode error dan petunjuknya, lalu atasi penyebab yang paling sering, seperti file yang sudah ada.",
      lead: "Setiap kegagalan mencetak pesan error, petunjuk, dan kode. Petunjuknya biasanya memberi perintah yang berhasil.",
      sections: [
        {
          id: "read",
          h: "Baca pesan error",
          blocks: [{ cmd: MERGE }, { out: MERGE_AGAIN_OUT }, { p: "`OUTPUT_EXISTS` adalah kodenya dan 8 adalah kode exit. Semua kode ada di [kode error](error-codes)." }],
        },
        {
          id: "common",
          h: "Penyebab yang sering",
          blocks: [
            {
              list: [
                "`OUTPUT_EXISTS`: file keluaran sudah ada. Tambahkan `--overwrite`, atau pilih nama lain",
                "`USAGE`: ada flag atau argumen yang salah. Tambahkan `--help` pada perintahnya",
                "`INPUT_NOT_FOUND`: periksa nama file dan folder tempat Anda berada",
                "`PDF_PASSWORD_WRONG`: PDF itu perlu kata sandi. Pakai `document pdf decrypt` dengan `--password-file`",
                "`HOST_TIMEOUT`: host tidak menjawab tepat waktu. Coba lagi, atau tambahkan `--timeout` pada pemeriksaan TLS, DNS, email, atau log sertifikat",
                "`NEEDS_PERSON`: pemanggil yang tidak dianggap orang oleh Toolips (agen yang dikenali, atau proses tanpa terminal) meminta langkah yang untuk orang. Jalankan sendiri",
              ],
            },
          ],
        },
        {
          id: "stopped",
          h: "Proses yang Anda hentikan",
          blocks: [{ p: "Ctrl-C menghentikan proses. Toolips menghapus file yang belum selesai dan menjawab `CANCELLED` (exit 1)." }],
        },
        {
          id: "help",
          h: "Masih buntu",
          blocks: [{ p: "Kirim email ke hi@efolusi.com, atau buka issue di github.com/sgnd/toolips/issues. Kedua tautannya ada di footer setiap halaman." }],
        },
      ],
    },
  },
};
