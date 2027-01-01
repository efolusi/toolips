import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { SiteFooter } from "../../components/SiteFooter";
import { CONTACT_EMAIL, ISSUES_URL } from "../addresses";
import { GUIDES } from "../docs/guides";
import { ARCHIVES, BUILT_INS, COMMAND_TYPES, COMMANDS, EXIT_ERROR_CODES, EXPERIMENTAL, HAND_LINES, INSTALL_LINE, UNINSTALL_LINES } from "../cli";
import { REFERENCE } from "../docs/docs";
import { AGENTS, AVAILABLE_TOOLS, COMING, CPUS, EXIT_CODES, list, PLATFORMS, say, SYSTEMS } from "../facts";
import { dictionaries, LOCALES, type Dictionary, type Locale } from "../i18n";
import { termsPart as termsEn } from "../legal/part-en";
import { termsPart as termsId } from "../legal/part-id";

// Every fact the site states about the command line, held to its proof: the README, `--help` and install.sh of
// the release the site names (src/lib/cli-fixtures). A sentence that names a fact names it as a token
// (src/lib/words.ts), so checking the fact here checks every sentence that shows it.

const read = (path: string) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), "utf8");
const flat = (text: string) => text.replace(/\s+/g, " ");
const readme = flat(read("../cli-fixtures/readme.md"));
const help = flat(read("../cli-fixtures/help.txt"));
const install = read("../cli-fixtures/install.txt");
const en = dictionaries.en;
const skill = flat(read("../cli-fixtures/skill.json").replace(/\\n/g, " "));

describe("the lists of src/lib/facts.ts", () => {
  it("platforms and processors are those install.sh installs for", () => {
    expect(install).toMatch(/^ {2}linux \| darwin\) ;;$/m);
    expect(PLATFORMS).toEqual(["macOS (darwin)", "Linux"]);
    expect(install).toMatch(/amd64\) arch=amd64/);
    expect(install).toMatch(/aarch64\) arch=arm64/);
    expect(CPUS).toEqual(["amd64", "arm64"]);
  });

  it("systems are those the release has archives for, each on amd64 and arm64", () => {
    expect(SYSTEMS.map((s) => s.split(" ")[0])).toEqual(ARCHIVES.map((a) => a.files[0]!.split("_")[1]));
    for (const archive of ARCHIVES) expect(archive.files.map((f) => /_(amd64|arm64)\./.exec(f)?.[1]).sort()).toEqual(["amd64", "arm64"]);
  });

  it("agents are those the skill install teaches", () => {
    expect(readme).toContain(`| \`agent skill install\` | Teach ${list("en", AGENTS)} to use Toolips |`);
  });

  it("exit codes are 0 to 8, each with the error codes the README's table gives it", () => {
    expect(EXIT_CODES).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    EXIT_CODES.forEach((code, i) => {
      const row = new RegExp(`\\| ${code} \\| ${dictionaries.en.docs.exits[i]} \\| ([^|]+) \\|`).exec(readme);
      expect(row, `exit ${code}`).not.toBeNull();
      const named = [...row![1]!.matchAll(/`([A-Z_]+)`/g)].map((m) => m[1]);
      expect(named, `exit ${code}`).toEqual([...EXIT_ERROR_CODES[i]!]);
    });
  });

  it("are written as a sentence writes them in each language", () => {
    expect(list("en", ["a", "b", "c"])).toBe("a, b and c");
    expect(list("id", ["a", "b", "c"])).toBe("a, b, dan c");
    expect(list("id", ["a", "b"])).toBe("a dan b");
  });
});

describe("the install and uninstall lines", () => {
  it("are the README's", () => {
    expect(readme).toContain(INSTALL_LINE);
    for (const line of UNINSTALL_LINES) expect(readme).toContain(line);
  });

  it("say where install.sh puts toolips and what its check needs, as install.sh does", () => {
    expect(install).toContain("# Installs to /usr/local/bin when writable, otherwise ~/.local/bin.");
    expect(install).toMatch(/The check needs OpenSSL 3 or perl/);
    // In the page's lead, beside the install line it is about, not under the archives.
    expect(en.download.lead).toContain("/usr/local/bin");
    expect(en.download.lead).toContain("~/.local/bin");
    expect(en.download.lead).toContain("OpenSSL 3 or perl");
    expect(readme).toMatch(/installs a release only when its `checksums\.txt` is signed/);
  });
});

describe("the install by hand", () => {
  it("checks the archive before Toolips is there to check it, unpacks it, puts it on the PATH and runs it", () => {
    expect(HAND_LINES[0]).toMatch(/^shasum -a 256 -c checksums\.txt/);
    expect(HAND_LINES.some((line) => /^tar -xzf toolips_darwin_arm64\.tar\.gz$/.test(line))).toBe(true);
    expect(HAND_LINES.some((line) => line.startsWith("mv toolips "))).toBe(true);
    expect(HAND_LINES.at(-1)).toBe("toolips version");
    expect(HAND_LINES.slice(0, -1).some((line) => line.startsWith("toolips "))).toBe(false);
    expect(ARCHIVES.flatMap((a) => a.files)).toContain("toolips_darwin_arm64.tar.gz");
  });
});

/** The last paragraph of the network guide. */
function proxyLine(lang: Locale): string {
  const last = GUIDES["network-checks"][lang].sections.at(-1)!.blocks.at(-1)!;
  return "p" in last ? last.p : "";
}

// The whole text of every sentence a claim stands in, in both languages. A proof below finds only the phrase it names in
// the README, so a clause added beside that phrase would pass it. A changed sentence is read against the
// README again, then written here.
const SENTENCES: { name: string; at: (d: Dictionary, lang: Locale) => string; en: string; id: string }[] = [
  {
    name: "the home page's description",
    at: (d) => d.home.description,
    en: "Merge a PDF, shrink a photo, strip its location, make a QR code or check a certificate with one command on your own computer. Free and open source.",
    id: "Gabungkan PDF, kecilkan foto, hapus lokasinya, buat kode QR, atau periksa sertifikat dengan satu perintah di komputer Anda. Gratis dan open source.",
  },
  {
    name: "the home page's lead",
    at: (d) => d.home.sub,
    en: "The jobs you open a website for, done by one command where the file already is, for you or your AI agent. {n} tools work today; many more are coming soon.",
    id: "Tugas yang biasanya membuat Anda membuka situs web, dikerjakan satu perintah di tempat file berada, untuk Anda atau agen AI Anda. {n} alat sudah bisa dipakai; masih banyak lagi yang segera hadir.",
  },
  {
    name: "the catalog's lead on the home page",
    at: (d) => d.home.catLead,
    en: "{n} tools work today in Toolips {version}. New kinds of files join the catalog release by release, each one marked Coming soon until it ships.",
    id: "{n} alat sudah bisa dipakai di Toolips {version}. Jenis file baru bergabung ke katalog dari rilis ke rilis, masing-masing bertanda Segera hadir sampai dirilis.",
  },
  {
    name: "what uses the network",
    at: (d) => d.home.localLead,
    en: "The document, image, video, audio, file, data, security, text, time and number commands never use the network. `engine install` downloads only the engine you name, after you say yes. The web commands fetch only from the host you name. The network commands connect to the host you name or to your local network, or ask your DNS resolver. Three of them go further: `network http show` follows redirects to other hosts, `network dns check` also asks the domain's own name servers, and `network domain list` asks crt.sh, a public certificate log.",
    id: "Perintah document, image, video, audio, file, data, security, text, time, dan number tidak pernah memakai jaringan. `engine install` hanya mengunduh engine yang Anda sebut, setelah Anda setuju. Perintah web hanya mengambil dari host yang Anda sebut. Perintah network terhubung ke host yang Anda sebut atau ke jaringan lokal Anda, atau bertanya ke resolver DNS Anda. Tiga di antaranya menjangkau lebih jauh: `network http show` mengikuti pengalihan ke host lain, `network dns check` juga bertanya ke name server milik domain itu, dan `network domain list` bertanya ke crt.sh, log sertifikat publik.",
  },
  {
    name: "no upload, no account",
    at: (d) => d.home.localPoints[0]!.body,
    en: "The job runs where the file is. Nothing to sign up for, nothing sent.",
    id: "Tugas berjalan di tempat file berada. Tidak perlu mendaftar, tidak ada yang dikirim.",
  },
  {
    name: "the network on request",
    at: (d) => d.home.localPoints[1]!.body,
    en: "`network tls check` connects to the host you type and nowhere else.",
    id: "`network tls check` menghubungi host yang Anda ketik, tidak ke tempat lain.",
  },
  {
    name: "what Toolips keeps",
    at: (d) => d.home.localPoints[2]!.body,
    en: "Toolips keeps the snippets, settings and engines you save, and the logs of long runs for up to 7 days. Nothing else.",
    id: "Toolips menyimpan snippet, pengaturan, dan engine yang Anda simpan, serta log proses panjang paling lama 7 hari. Tidak ada yang lain.",
  },
  {
    name: "a second run",
    at: (d) => d.home.safeLead,
    en: "A result that exists stays unless you add `--overwrite`. Your input is never replaced. `--dry-run` shows the plan and writes nothing.",
    id: "Hasil yang sudah ada tetap aman kecuali Anda menambahkan `--overwrite`. File masukan tidak pernah diganti. `--dry-run` menunjukkan yang akan ditulis tanpa menulis apa pun.",
  },
  {
    name: "the skill install",
    at: (d) => d.home.skillBody,
    en: "`toolips agent skill install` writes one skill file for {agents} and sends nothing. Installing for the whole computer is for a person. Toolips counts its caller as a person only when standard input is a terminal, no agent variable it knows is set, and no agent program it knows runs above it. Any other caller gets `NEEDS_PERSON`. A program that gives itself a terminal and controls its own environment is not told apart from a person: Toolips asks for no password or fingerprint. It may still install into its own folder with `--project`.",
    id: "`toolips agent skill install` menulis satu file skill untuk {agents} tanpa mengirim apa pun. Pemasangan untuk seluruh komputer hanya boleh dijalankan oleh orang. Toolips menganggap pemanggilnya orang hanya jika input standar adalah terminal, tidak ada variabel agen yang dikenalnya yang terisi, dan tidak ada program agen yang dikenalnya yang berjalan di atasnya. Pemanggil lain mendapat `NEEDS_PERSON`. Program yang memberi dirinya terminal dan mengatur lingkungannya sendiri tidak dapat dibedakan dari orang: Toolips tidak meminta kata sandi atau sidik jari. Agen tetap boleh memasangnya di foldernya sendiri dengan `--project`.",
  },
  {
    name: "the old skill",
    at: (d) => d.home.mxCells.bak,
    en: "Keeps the old skill as .bak",
    id: "Menyimpan skill lama sebagai .bak",
  },
  {
    name: "the network question",
    at: (d) => d.home.faq[0]!.a,
    en: "Only three things. The installer downloads the release from GitHub and checks it, `engine install` downloads only the engine you name and checks its size and SHA-256, and the `network` and `web` commands connect when you run them. The `web` commands fetch only from the host you name. The `network` commands reach the host you name, your local network or your DNS resolver, and three go further: `network http show` follows redirects to other hosts, `network dns check` also asks the domain's own name servers, and `network domain list` asks crt.sh, a public certificate log. The `document`, `image`, `file` and `security` commands work on local files only.",
    id: "Hanya tiga hal. Pemasang mengunduh rilis dari GitHub lalu memeriksanya, `engine install` hanya mengunduh engine yang Anda sebut lalu memeriksa ukuran dan SHA-256-nya, dan perintah `network` dan `web` terhubung saat Anda menjalankannya. Perintah `web` hanya mengambil dari host yang Anda sebut. Perintah `network` menghubungi host yang Anda sebut, jaringan lokal Anda, atau resolver DNS Anda, dan tiga di antaranya menjangkau lebih jauh: `network http show` mengikuti pengalihan ke host lain, `network dns check` juga bertanya ke name server milik domain itu, dan `network domain list` bertanya ke crt.sh, log sertifikat publik. Perintah `document`, `image`, `file`, dan `security` hanya bekerja pada file lokal.",
  },
  {
    name: "the stable commands",
    at: (d) => d.pricing.freeItems[4]!,
    en: "A stable command keeps its name, flags, JSON and exit codes in every 1.x release; one marked Experimental may still change in the next minor release",
    id: "Perintah stabil tetap dengan nama, flag, JSON, dan kode exit yang sama di setiap rilis 1.x; perintah bertanda Eksperimental masih bisa berubah di rilis minor berikutnya",
  },
  {
    name: "Office files to PDF",
    at: (d) => d.compare.rows[7]!.toolips[1]!,
    en: "With the LibreOffice engine",
    id: "Dengan engine LibreOffice",
  },
  {
    name: "the --pretty flag",
    at: (d) => d.docs.flags[1]!.text,
    en: "Indent JSON in a pipe or a file; JSON at a terminal is indented already",
    id: "Merapikan JSON di pipe atau file; JSON di terminal sudah rapi",
  },
  {
    name: "the --yes flag",
    at: (d) => d.docs.flags[3]!.text,
    en: "Answers yes to the question Toolips asks before some steps, such as a download or a scan. Toolips cannot tell who added it",
    id: "Menjawab ya untuk pertanyaan Toolips sebelum beberapa langkah, seperti unduhan atau pemindaian. Toolips tidak bisa tahu siapa yang menambahkannya",
  },
  {
    name: "an experimental command",
    at: (d) => d.docsPages.cmd.experimentalLine,
    en: "This command is new in {since} and may still change in the next minor release. Then it is stable: its name, flags, JSON and exit codes stay the same in every 1.x release.",
    id: "Perintah ini baru di {since} dan masih bisa berubah di rilis minor berikutnya. Setelah itu perintah ini stabil: nama, flag, JSON, dan kode exit-nya tetap sama di setiap rilis 1.x.",
  },
  {
    name: "the confirm tier",
    at: (d) => d.docsPages.cmd.tiers.confirm,
    en: "Tier `confirm` in `toolips schema`: it may ask before it goes on. A person answers y. An agent gets `CONFIRM_REQUIRED` (exit 6) and should ask you; `--yes` answers the question, and Toolips cannot tell whether you or the agent added it.",
    id: "Tingkat `confirm` di `toolips schema`: perintah ini bisa bertanya dulu sebelum lanjut. Orang menjawab y. Agen mendapat `CONFIRM_REQUIRED` (exit 6) dan sebaiknya bertanya kepada Anda; `--yes` menjawab pertanyaan itu, dan Toolips tidak bisa tahu apakah Anda atau agen yang menambahkannya.",
  },
  {
    name: "an engine command",
    at: (d) => d.docsPages.cmd.runEngine,
    en: "This command works with an engine, an outside program that Toolips downloads only when you run `toolips engine install {engine}`, and checks against the size and SHA-256 pinned in Toolips before the program can run. Its output depends on the engine and your system, so the docs show the command only.",
    id: "Perintah ini bekerja dengan engine, program luar yang diunduh Toolips hanya saat Anda menjalankan `toolips engine install {engine}`, lalu diperiksa dengan ukuran dan SHA-256 yang tertanam di Toolips sebelum program itu bisa berjalan. Keluarannya bergantung pada engine dan sistem Anda, jadi dokumentasi hanya menampilkan perintahnya.",
  },
  {
    name: "the output of a command",
    at: (d) => d.docsPages.cmd.outputText,
    en: "At a terminal it prints text for a person. With `-o json` it prints one JSON object with `ok`, `command`, `data`, `error` and `meta`: [output and JSON](output-and-json) explains each field and shows a failure in full. This page shows the text only; add `-o json --pretty` to see its `data`.",
    id: "Di terminal, perintah ini mencetak teks untuk orang. Dengan `-o json`, perintah ini mencetak satu objek JSON berisi `ok`, `command`, `data`, `error`, dan `meta`: [keluaran dan JSON](output-and-json) menjelaskan setiap isinya dan menampilkan satu kegagalan secara utuh. Halaman ini hanya menampilkan teksnya; tambahkan `-o json --pretty` untuk melihat `data`-nya.",
  },
  {
    name: "the footer's line",
    at: (d) => d.footer.tag,
    en: "File tools that never upload, for you and your AI agent.",
    id: "Alat file tanpa unggahan, untuk Anda dan agen AI Anda.",
  },
  {
    name: "the install line",
    at: (d) => d.home.installLead,
    en: "One file, no account. The line checks the signed checksums.txt before it installs, on {platforms}, {cpus}. Run it again to update.",
    id: "Satu file, tanpa akun. Baris ini memeriksa checksums.txt bertanda tangan sebelum memasang, di {platforms}, {cpus}. Jalankan lagi untuk memperbarui.",
  },
  {
    name: "the exit codes",
    at: (d) => d.home.nums[1]!.hint,
    en: "0 to {lastExit}, one meaning each, the same in every 1.x release",
    id: "0 sampai {lastExit}, satu arti masing-masing, sama di setiap rilis 1.x",
  },
  {
    name: "the uploads",
    at: (d) => d.home.nums[2]!.hint,
    en: "by the document, image, file and security commands",
    id: "oleh perintah document, image, file, dan security",
  },
  {
    name: "the price",
    at: (d) => d.home.faq[1]!.a,
    en: "The command line is free and open source under {license}. A paid plan is coming soon; the command line stays free.",
    id: "Command line gratis dan open source dengan {license}. Paket berbayar segera hadir; command line tetap gratis.",
  },
  {
    name: "a command run twice",
    at: (d) => d.home.faq[3]!.a,
    en: "The second run stops with exit 8 and prints the command that would replace the result. Add `--overwrite` only when you mean it. An input file is never replaced.",
    id: "Jalan kedua berhenti dengan exit 8 dan mencetak perintah untuk mengganti hasilnya. Tambahkan `--overwrite` hanya jika memang ingin. File masukan tidak pernah diganti.",
  },
  {
    name: "the price later",
    at: (d) => d.pricing.faq[0]!.a,
    en: "Yes. The command line is free and open source, and it stays that way. The paid plan adds apps and a hosted service around it.",
    id: "Ya. Command line gratis dan open source, dan akan tetap begitu. Paket berbayar menambahkan aplikasi dan layanan yang di-host di sekitarnya.",
  },
  {
    name: "the rules table's network cell",
    at: (d) => d.home.mxCells.host,
    en: "No, it uses the network",
    id: "Tidak, memakai jaringan",
  },
  {
    name: "the network guide's lead",
    at: (_d, lang) => GUIDES["network-checks"][lang].lead,
    en: "The `network` commands connect to the host you name or to your local network, and the DNS commands ask your own DNS resolver. Three go further: `network http show` follows redirects to other hosts, `network dns check` also asks the domain's own name servers, and `network domain list` asks crt.sh, a public certificate log.",
    id: "Perintah `network` terhubung ke host yang Anda sebut atau ke jaringan lokal Anda, dan perintah DNS bertanya ke resolver DNS Anda sendiri. Tiga di antaranya menjangkau lebih jauh: `network http show` mengikuti pengalihan ke host lain, `network dns check` juga bertanya ke name server milik domain itu, dan `network domain list` bertanya ke crt.sh, log sertifikat publik.",
  },
  {
    name: "the network guide's proxy line",
    at: (_d, lang) => proxyLine(lang),
    en: "When `HTTP_PROXY` or `HTTPS_PROXY` is set, `network http show` and `network domain list` go through that proxy.",
    id: "Jika `HTTP_PROXY` atau `HTTPS_PROXY` diatur, `network http show` dan `network domain list` lewat proxy itu.",
  },
];

describe("the sentences the claims stand in", () => {
  it.each(SENTENCES.flatMap(({ name, at, ...whole }) => LOCALES.map((lang) => [name, lang, at(dictionaries[lang], lang), whole[lang]] as const)))("%s, in %s, says this and nothing more", (_name, _lang, shown, whole) => {
    expect(shown).toBe(whole);
  });
});

describe("the claims of the sentences", () => {
  const claims: [string, RegExp, string][] = [
    [en.home.localLead, /never use the network/, help],
    [en.home.localLead, /`network dns show` and `network email check` ask your DNS resolver/, readme],
    [en.home.localLead, /`network domain list` asks crt\.sh/, readme],
    [en.home.localPoints[2]!.body, /Only what you save: snippets\s+\(`snippet create`, in its subfolder `snippets`\), settings \(`config set`,\s+in the file `config.json`\) and engines you install/, readme],
    [en.home.localPoints[2]!.body, /the logs and answers\s+of long runs \(subfolder `runs`, removed when read or after 7 days\)/, readme],
    [en.home.localPoints[2]!.body, /Nothing else is stored/, readme],
    [en.docsPages.cmd.runEngine, /the size and SHA-256 are pinned in Toolips and checked before the program can run/, readme],
    [en.docsPages.cmd.runEngine, /never downloads one/, readme],
    [en.home.faq[0]!.a, /`engine install` downloads only the engine you name/, readme],
    [en.home.safeLead, /An existing output stops with exit 8 unless you add `--overwrite`/, readme],
    [en.home.skillBody, /Any other caller gets `NEEDS_PERSON` \(exit 6\)/, readme],
    [en.home.skillBody, /`--project` and `--dry-run` are open to an agent/, readme],
    [en.home.mxCells.bak, /keeps the old one as `\.bak`/, readme],
    [en.pricing.freeItems[4]!, /stays the same in every 1\.x release/, readme],
    [en.pricing.freeItems[4]!, /that command may still change in the next minor release/, readme],
    [en.docsPages.cmd.experimentalLine, /that command may still change in the next minor release/, readme],
    [en.home.localLead, /`document`, `image`, `video`, `audio`, `file`, `data`, `security`, `text`, `time` and `number` commands never use the network/, readme],
    [en.home.localLead, /`engine install` downloads only the engine you name, over https from the address pinned in Toolips, after you say yes/, readme],
    [en.docsPages.cmd.outputText, /`ok`, `command`, `data`, `error` \(`code`, `message`, `hint`\) and `meta`/, readme],
    [en.docsPages.cmd.tiers.confirm, /You add `--yes` only after the human agreed \(`CONFIRM_REQUIRED`, exit 6\)/, skill],
    [en.docs.flags[1]!.text, /indent JSON when piped \(-o json\); JSON at a terminal is indented already/, help],
    [en.docs.flags[3]!.text, /add `--yes` only after the human agreed/, skill],
    [en.footer.tag, /Your files stay on your machine\.\*\* `document`, `image`, `video`, `audio`, `file`, `data`, `security`, `text`, `time` and `number` commands never use the network/, readme],
    [en.footer.tag, /nothing is sent anywhere/, readme],
    [en.home.nums[2]!.hint, /document, image, file, data, security and text commands work on local files only and never use the network/, help],
    [en.home.installLead, /One file to install\*\*, with no account and no sign-up/, readme],
    [en.home.installLead, /`install\.sh` installs a release only when its `checksums\.txt` is signed with the Toolips release key/, readme],
    [en.home.nums[1]!.hint, /each code has one exit code/, readme],
    [en.home.nums[1]!.hint, /lists stays the same in every 1\.x release/, readme],
    [en.home.nums[1]!.hint, /the exit codes 0 to 8 keep their meaning/, readme],
    [en.home.faq[3]!.a, /An existing output stops with exit 8 unless you add `--overwrite`; an input is never replaced, also with `--overwrite`/, readme],
    // The README proves the licence of today. That it stays free is the product's own promise, which no release can prove.
    [en.home.faq[1]!.a, /License: AGPL-3\.0/, readme],
    [en.pricing.faq[0]!.a, /License: AGPL-3\.0/, readme],
    ...[en.home.localLead, en.home.faq[0]!.a, GUIDES["network-checks"].en.lead].flatMap((sentence): [string, RegExp, string][] => [
      [sentence, /`network` and `web` commands connect to the host you name: `network http show` follows redirects to other hosts/, readme],
      [sentence, /`network dns check` also asks the domain's own name servers/, readme],
      [sentence, /`network domain list` asks crt\.sh, a public certificate log service/, readme],
      [sentence, /`network ip list` knocks on the addresses of a local range/, readme],
    ]),
    ...[en.home.localLead, en.home.faq[0]!.a].map((sentence): [string, RegExp, string] => [sentence, /`web` commands fetch only the page or the host you name/, readme]),
    [proxyLine("en"), /`network http show` and `network domain list` use `HTTP_PROXY` or `HTTPS_PROXY` when set/, readme],
    [en.compare.rows[7]!.toolips[1]!, /to PDF, DOCX, ODT or RTF, the format of the `--to` extension, through LibreOffice \|/, readme],
  ];

  it.each(claims.map(([sentence, proof, source], i) => [i, sentence, proof, source] as const))("%s: %s", (_i, sentence, proof, source) => {
    expect(SENTENCES.map(({ en: whole }) => whole), "a claim's sentence stands whole in SENTENCES").toContain(sentence);
    expect(source).toMatch(proof);
  });
});

describe("the counts and lists a page shows add up", () => {
  it("the commands of `toolips schema` are the tools, `agent skill install` and the commands that run Toolips itself", () => {
    expect(AVAILABLE_TOOLS.length + 1 + BUILT_INS.length).toBe(COMMANDS.length);
    expect(say("en", en.home.nums[0]!.hint)).toContain(`lists ${COMMANDS.length} commands: these ${AVAILABLE_TOOLS.length} tools, \`agent skill install\`, and ${BUILT_INS.length} commands`);
  });

  it("the rules table names its six groups as six of the docs' command groups", () => {
    expect(Object.keys(en.docs.groups)).toEqual([...COMMAND_TYPES]);
    expect(say("en", en.home.mxLead)).toContain(`one of the ${COMMAND_TYPES.length} command groups`);
    for (const row of en.home.mxRows) expect(row.cells).toHaveLength(6);
  });

  it("an engine command names the engine to install, the one `toolips schema` gives it", () => {
    const engines = REFERENCE.commands.filter((c) => REFERENCE.examples[c.path]?.engine);
    expect(engines.length).toBeGreaterThan(0);
    for (const c of engines) {
      expect(COMMANDS.find((s) => s.path === c.path)?.needs, c.path).toBe(c.needs);
      expect(say("en", en.docsPages.cmd.runEngine, { engine: c.needs! })).toContain(`toolips engine install ${c.needs}`);
    }
    expect(REFERENCE.commands.find((c) => c.path === "document word convert")?.needs).toBe("libreoffice");
  });

  it("the compare page and the catalog agree that Office to PDF is available and stable", () => {
    for (const path of ["document word convert", "document sheet convert", "document slide convert"]) {
      expect(AVAILABLE_TOOLS.some((t) => t.cmd === path), path).toBe(true);
      expect(EXPERIMENTAL, path).not.toContain(path);
    }
    expect(en.compare.rows[7]!.toolips[0]).toBe("yes");
    expect(dictionaries.id.compare.rows[7]!.toolips[0]).toBe("yes");
  });

  it("every confirm and person tier of `toolips schema` has its sentence on the command page", () => {
    const tiers = new Set(COMMANDS.map((c) => c.tier));
    for (const tier of tiers) if (tier !== "read" && tier !== "change") expect(Object.keys(en.docsPages.cmd.tiers), tier).toContain(tier);
  });

  it("pricing names what is coming in the words of the terms (the terms are not changed here)", () => {
    expect(say("en", en.pricing.description)).toContain("A web app, apps for Mac, iPhone and iPad, and a hosted service are coming soon");
    expect(JSON.stringify(termsEn)).toContain(`${say("en", "{Coming}")} are coming soon`);
    expect(JSON.stringify(termsId)).toContain(`${say("id", "{Coming}")} segera hadir`);
    expect(en.pricing.paidItems.map((i) => i.toLowerCase().split(/[,:]/)[0])).toEqual(["a web app", "apps for mac", "a hosted service"]);
    expect(COMING.en).toHaveLength(en.pricing.paidItems.length);
  });

  it("every page's footer and the troubleshooting page name the place for help: the issues and the mailbox", () => {
    for (const lang of ["en", "id"] as const) {
      const footer = renderToStaticMarkup(SiteFooter({ lang }));
      expect(footer).toContain(`href="${ISSUES_URL}"`);
      expect(footer).toContain(`href="mailto:${CONTACT_EMAIL}"`);
      const help = GUIDES.troubleshooting[lang].sections.at(-1)!;
      expect(JSON.stringify(help.blocks)).toContain(CONTACT_EMAIL);
      expect(JSON.stringify(help.blocks)).toContain(ISSUES_URL.replace("https://", ""));
    }
  });
});

// The person tier: every sentence that names NEEDS_PERSON for the whole-computer install says what is checked and
// what is not told apart, in the words of the command line's `agent skill install --help` (since
// v1.5.0).
describe("the person tier", () => {
  const sources = flat(read("../words.ts") + read("../docs/guides.ts"));
  const pairs: [string, string][] = [
    ["Toolips counts its caller as a person only when standard input is a terminal, no agent variable it knows is set, and no agent program it knows runs above it.", "A program that gives itself a terminal and controls its own environment is not told apart from a person: Toolips asks for no password or fingerprint."],
    ["Toolips menganggap pemanggilnya orang hanya jika input standar adalah terminal, tidak ada variabel agen yang dikenalnya yang terisi, dan tidak ada program agen yang dikenalnya yang berjalan di atasnya.", "Program yang memberi dirinya terminal dan mengatur lingkungannya sendiri tidak dapat dibedakan dari orang: Toolips tidak meminta kata sandi atau sidik jari."],
  ];
  it("says which callers it stops and which it cannot tell apart, in English and Indonesian", () => {
    for (const [check, limit] of pairs) {
      expect(sources.split(check).length - 1, check).toBe(3);
      expect(sources.split(limit).length - 1, limit).toBe(3);
    }
  });
  it("no sentence says only a person may run it", () => {
    expect(sources).not.toMatch(/only a person may (run|install)|something only a person|hanya orang yang boleh|hanya boleh dijalankan orang/i);
  });
});
