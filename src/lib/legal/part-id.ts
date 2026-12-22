import { CONTACT_EMAIL, SITE_HOST } from "../addresses";
import { REPO_URL } from "../cli";
import { SECURITY_EMAIL } from "./base/legal-base-en.js";
import { LEGAL_PATHS, type DeletionPage, type LegalPart } from "./part";

/**
 * The Toolips part of the Terms of service and the Privacy notice, in
 * Indonesian. Same sections and the same facts as part-en.ts.
 */
const links = { terms: LEGAL_PATHS.terms.id, privacy: LEGAL_PATHS.privacy.id };

export const termsPart: LegalPart = {
  links,
  meta: {
    title: "Ketentuan layanan · Toolips",
    description: "Ketentuan untuk baris perintah Toolips dan situs web ini.",
  },
  title: "Ketentuan layanan Toolips",
  scope: [
    {
      ul: [
        "**Toolips**, baris perintah yang berjalan di perangkat Anda. Lihat [Toolips](#toolips).",
        `**${SITE_HOST}**, situs web ini. Lihat [Situs web ini](#site).`,
      ],
    },
  ],
  sections: [
    {
      id: "toolips",
      head: "Toolips",
      blocks: [
        "Toolips adalah baris perintah untuk PDF, gambar, kode QR, dan pemeriksaan TLS Anda. Toolips berjalan di komputer Anda sendiri sehingga bagian [Perangkat lunak yang berjalan di perangkat Anda](#device) berlaku untuknya. Kami tidak menjalankan layanan Toolips untuk Anda, dan Anda tidak perlu mendaftar kepada kami untuk memakai Toolips.",
        "Perintah `document`, `image`, `file`, dan `security` bekerja pada berkas di perangkat Anda dan tidak pernah memakai jaringan. Perintah `network` terhubung ke host yang Anda sebut. Lihat [Perintah jaringan](#network). Toolips tidak menyimpan pengaturan, cache, atau log.",
        "Kode sumbernya diterbitkan oleh Sugeng Agung Suganda di bawah GNU Affero General Public License versi 3 (AGPL-3.0). Lisensi komersial tersedia untuk pemakaian yang tidak cocok dengan AGPL. Lihat [Lisensi open source](#licences).",
      ],
    },
    {
      id: "network",
      head: "Perintah jaringan",
      blocks: [
        "`network tls check` dan `network http show` terhubung ke host yang Anda sebut, dan `network http show` mengikuti pengalihan, juga ke host lain. `network dns show` dan `network email check` bertanya ke resolver DNS Anda, atau ke server yang Anda sebut dengan `--server`. `network domain list` bertanya ke crt.sh, layanan log sertifikat publik. Masing-masing dijalankan oleh perusahaan atau komunitas lain sehingga bagian [Layanan perusahaan lain](#third-party) berlaku.",
        "Periksa hanya host dan domain yang boleh Anda periksa. Lihat [Memakai produk secara wajar](#use).",
      ],
    },
    {
      id: "coming",
      head: "Aplikasi dan layanan daring",
      blocks: [
        "Aplikasi web, aplikasi untuk Mac, iPhone, dan iPad, serta layanan daring segera hadir. Aplikasi dan layanan daring itu akan memakai paket berbayar, yang juga segera hadir. Hari ini belum ada yang ditawarkan, dan ketentuannya ditambahkan ke halaman ini pada hari salah satunya ditawarkan. Baris perintahnya tetap gratis dan sumber terbuka.",
      ],
    },
    {
      id: "site",
      head: "Situs web ini",
      blocks: [
        `${SITE_HOST} menjelaskan Toolips dan menautkan kode sumber serta rilisnya. Situs ini tidak punya halaman masuk, formulir, atau pembayaran.`,
      ],
    },
    {
      id: "reports",
      head: "Laporan keamanan",
      blocks: [
        `Untuk melaporkan masalah keamanan di Toolips atau di situs web ini, kirim email ke ${SECURITY_EMAIL} secara pribadi beserta rinciannya, atau pilih Report a vulnerability di [tab Security](${REPO_URL}/security) kode sumbernya.`,
      ],
    },
  ],
};

export const privacyPart: LegalPart = {
  links,
  meta: {
    title: "Pemberitahuan privasi · Toolips",
    description: "Data pribadi yang ditangani baris perintah Toolips dan situs web ini.",
  },
  title: "Pemberitahuan privasi Toolips",
  scope: [
    {
      ul: [
        "**Toolips**, baris perintah yang berjalan di perangkat Anda. Lihat [Toolips](#toolips).",
        `**${SITE_HOST}**, situs web ini. Lihat [Situs web ini](#site).`,
      ],
    },
  ],
  sections: [
    {
      id: "toolips",
      head: "Toolips",
      blocks: [
        "Toolips berjalan di perangkat Anda sehingga bagian [Perangkat lunak di perangkat Anda](#device) berlaku untuknya. Kami tidak menerima data apa pun yang ditanganinya: baik berkas Anda, hasil tulisan perintahnya, maupun host yang Anda periksa.",
        "Toolips tidak mengirim data pemakaian. Perintah `document`, `image`, `file`, dan `security` tidak pernah memakai jaringan. Hanya perintah `network` yang terhubung ke komputer lain, dan hanya saat Anda menjalankannya. Lihat [Perintah jaringan](#network).",
        "Baris pemasangan mengunduh rilis dari GitHub dan memeriksa checksum-nya. GitHub menangani unduhan itu menurut pemberitahuan privasinya sendiri.",
      ],
    },
    {
      id: "network",
      head: "Perintah jaringan",
      blocks: [
        "Saat Anda menjalankan perintah `network`, perangkat Anda terhubung ke host yang Anda sebut, ke host tujuan pengalihan, ke resolver DNS Anda, atau ke crt.sh untuk `network domain list`. Pihak-pihak itu melihat alamat IP perangkat Anda dan apa yang Anda minta, lalu menanganinya menurut pemberitahuan privasi mereka sendiri. Kami tidak terlibat di dalamnya.",
      ],
    },
    {
      id: "deletion",
      head: "Menghapus data Anda",
      blocks: [
        "Baris perintah Toolips tidak memberi kami data tentang Anda sehingga tidak ada yang perlu kami hapus darinya. Untuk menghapus apa yang ditulis Toolips, hapus berkas hasil di tempat Anda menyimpannya, program itu sendiri, dan map skill yang ditulis `toolips agent skill install`: `~/.claude/skills/toolips` dan `~/.agents/skills/toolips`. Untuk pemasangan dengan `--project`, map yang sama ada di dalam map proyek itu. Perintah yang dihentikan di tengah jalan dapat meninggalkan map bernama `.toolips-stage-*` di samping berkas yang sedang ditulisnya.",
        `Bila Anda pernah menulis kepada kami, pesan Anda kami simpan selama diperlukan untuk menjawab Anda dan untuk mencatat surat-menyurat itu. Dasar pemrosesan: kepentingan yang sah. Anda dapat meminta kami menghapusnya: [${CONTACT_EMAIL}](mailto:${CONTACT_EMAIL}).`,
      ],
    },
    {
      id: "site",
      head: "Situs web ini",
      blocks: [
        "Situs web ini memasang satu cookie sendiri, `lang`, yang mengingat bahasa yang Anda pakai untuk membacanya, selama satu tahun. Dasar pemrosesan: kepentingan yang sah.",
        "Cloudflare menyajikan situs web ini untuk kami dan menjalankan statistik kunjungannya. Seperti pada situs web mana pun, Cloudflare memproses alamat IP perangkat Anda dan permintaan yang dibuatnya, untuk mengirim halaman dan menjaga keamanan situs. Cloudflare juga memberi tahu situs negara asal permintaan, yang dipakai situs hanya untuk memilih bahasa halaman pertama yang Anda lihat. Untuk melindungi situs, Cloudflare dapat memasang cookie miliknya sendiri. Dasar pemrosesan: kepentingan yang sah. Cloudflare menyimpan log permintaan untuk kami paling lama 7 hari, dan kami tidak menyimpan salinan lain. Lihat [Berapa lama kami menyimpan data](#retention).",
        "**Statistik kunjungan:** Web Analytics milik Cloudflare berjalan di situs web ini. Web Analytics melaporkan kunjungan halaman dan waktu muat halaman kepada Cloudflare dan tidak memasang cookie. Dasar pemrosesan: kepentingan yang sah, untuk melihat cara situs web dipakai dan seberapa cepat situs web dimuat.",
      ],
    },
  ],
};

/** The data deletion page, in Indonesian. Same sections as deletionPage in part-en.ts. */
export const deletionPage: DeletionPage = {
  meta: {
    title: "Penghapusan data · Toolips",
    description: "Cara menghapus apa yang ditulis Toolips di perangkat Anda dan cara meminta kami menghapus data yang kami simpan.",
  },
  title: "Menghapus data Toolips Anda",
  intro: [
    `Toolips hanya menulis di perangkat Anda. Karena itu, Anda menghapus hasil tulisannya di sana. Halaman ini menghimpun isi [pemberitahuan privasi](${links.privacy}) tentang penghapusan data.`,
  ],
  sections: ["deletion", "device", "rights", "contact"],
};
