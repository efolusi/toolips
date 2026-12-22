import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { liveCli, readmeUpToLicense } from "../../../scripts/cli-fixtures.mjs";
import { LICENSE_NAME } from "../cli";
import { AGENTS, CPUS, IMAGE_IN, IMAGE_OUT, LOCAL_TYPES, PLATFORMS, code, list } from "../facts";
import { dictionaries, LOCALES, type Locale } from "../i18n";

// Every sentence of the page that says what the command line does today, both
// languages, held to the release the page names (src/lib/cli.ts, CHECKED_RELEASE
// and CHECKED_COMMIT):
//
// - its proof: the words of the README, `--help`, `toolips schema` or install.sh
//   that back it (src/lib/cli-fixtures; the live tests below compare the README
//   with the release);
// - what it says: the phrases that carry the fact, in each language. A sentence
//   that drops one, or gains or loses a "not", fails;
// - the lists it names (platforms, formats, agents, command types) come from
//   src/lib/facts.ts, and it names no other item of that kind.

const read = (path: string) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), "utf8");
const flat = (text: string) => text.replace(/\s+/g, " ");

const SOURCES = {
  readme: flat(read("../cli-fixtures/readme.md")),
  help: flat(read("../cli-fixtures/help.txt")),
  schema: read("../cli-fixtures/schema.json"),
  install: read("../cli-fixtures/install.txt"),
};
type Source = keyof typeof SOURCES;

/** The lists a sentence may name, each with the other items of its kind it must not name. */
const LISTS = {
  platforms: { en: list("en", PLATFORMS), id: list("id", PLATFORMS), kind: ["macOS", "Linux", "Windows", "FreeBSD", "Android", "iOS", "ChromeOS", "WSL", "Unix"] },
  cpus: { en: list("en", CPUS), id: list("id", CPUS), kind: ["Intel", "ARM", "AMD", "RISC-V", "x86", "Apple silicon", "PowerPC"] },
  imageIn: { en: list("en", IMAGE_IN), id: list("id", IMAGE_IN), kind: [] as string[] },
  imageOut: {
    en: list("en", IMAGE_OUT),
    id: list("id", IMAGE_OUT),
    kind: ["JPG", "JPEG", "PNG", "GIF", "WebP", "BMP", "TIFF", "HEIC", "HEIF", "AVIF", "SVG", "ICO", "JXL", "RAW", "PSD"],
  },
  agents: {
    en: list("en", AGENTS),
    id: list("id", AGENTS),
    kind: ["Claude Code", "Codex", "Cursor", "Gemini CLI", "Copilot", "Windsurf", "Aider", "Cline", "Zed", "Continue", "Amp", "OpenCode", "Goose", "Roo Code", "Kiro", "Junie", "Devin", "ChatGPT", "Qwen"],
  },
  localTypes: {
    en: list("en", code(LOCAL_TYPES)),
    id: list("id", code(LOCAL_TYPES)),
    kind: code(["document", "image", "file", "network", "security", "agent"]),
  },
} as const;
type ListId = keyof typeof LISTS;

type Claim = {
  /** The dotted path of the sentence in the dictionary. */
  at: string;
  proof: [Source, RegExp][];
  says: Record<Locale, string[]>;
  lists?: ListId[];
  /** Items of a list's kind the sentence names outside a list, each backed by its proof (Windows in the Windows note). */
  names?: string[];
};

const CLAIMS: Claim[] = [
  {
    at: "meta.description",
    proof: [["readme", /`document pdf merge/], ["readme", /`image compress \/ resize/], ["readme", /`image qr create`/]],
    says: { en: ["merges PDFs", "resizes pictures", "makes QR codes", "on your own computer"], id: ["menggabungkan PDF", "mengubah ukuran gambar", "membuat kode QR", "di komputer sendiri"] },
  },
  {
    at: "hero.lead",
    proof: [["readme", /Your files stay on your machine/], ["readme", /never use the network/]],
    says: { en: ["where the file already is", "the same commands"], id: ["di tempat berkas itu berada", "perintah yang sama"] },
  },
  {
    at: "hero.installLabel",
    proof: [["install", /^ {2}linux \| darwin\) ;;$/m], ["install", /amd64\) arch=amd64/], ["install", /aarch64\) arch=arm64/]],
    says: { en: ["open-source command line"], id: ["Baris perintah sumber terbuka"] },
    lists: ["platforms", "cpus"],
  },
  {
    at: "hero.installNote",
    proof: [["install", /On Windows, download/], ["install", /toolips_windows_amd64\.zip/]],
    says: { en: ["On Windows", "zip"], id: ["Di Windows", "zip"] },
    names: ["Windows"],
  },
  {
    at: "hero.updateNote",
    proof: [["install", /releases\/latest\/download/]],
    says: { en: ["run the line again"], id: ["jalankan lagi baris itu"] },
  },
  {
    at: "runs.jobs.pdf.body",
    proof: [["readme", /a signed PDF needs `--yes`/], ["help", /a person said yes/]],
    says: { en: ["A signed PDF stops and asks first", "moving pages breaks a signature"], id: ["PDF bertanda tangan berhenti dan bertanya dulu", "pemindahan merusak tanda tangan"] },
  },
  {
    at: "runs.jobs.refuse.body",
    proof: [["readme", /An existing output stops with exit 8 unless you add `--overwrite`/], ["schema", /the input is never replaced/], ["readme", /`--dry-run` shows what a command would write/]],
    says: {
      en: ["stops instead of writing over the result", "Your input file is never changed", "`--dry-run` shows what a command would write"],
      id: ["berhenti tanpa menimpa hasilnya", "Berkas masukan tidak pernah diubah", "`--dry-run` menampilkan apa yang akan ditulis"],
    },
  },
  {
    at: "runs.jobs.hash.body",
    proof: [["readme", /`file hash` \| SHA-256/], ["readme", /Compare files with a `checksums\.txt`/]],
    says: { en: ["SHA-256", "`checksums.txt`"], id: ["SHA-256", "`checksums.txt`"] },
  },
  {
    at: "agents.body",
    proof: [["readme", /Agents: add `-o json`/], ["readme", /with an exit code and a hint on every error/]],
    says: { en: ["`-o json`", "every answer is JSON", "an exit code", "a hint"], id: ["`-o json`", "setiap jawaban berupa JSON", "kode keluar", "petunjuk"] },
  },
  {
    at: "agents.skillBody",
    proof: [["readme", /It sends nothing anywhere/]],
    says: { en: ["One command teaches", "sends nothing anywhere"], id: ["Satu perintah mengajari", "tanpa mengirim apa pun"] },
    lists: ["agents"],
  },
  {
    at: "agents.note",
    proof: [["readme", /Only a person may install for the whole computer: an AI agent gets `NEEDS_PERSON`/], ["readme", /has not been run there/]],
    says: {
      en: ["Only a person installs it for the whole computer", "`NEEDS_PERSON`", "It has not been run on Windows yet"],
      id: ["Pemasangan untuk seluruh komputer hanya oleh orang", "`NEEDS_PERSON`", "Perintah ini belum dicoba di Windows"],
    },
    names: ["Windows"],
  },
  {
    at: "faq.items.0.a",
    proof: [["install", /Verifying checksum/], ["help", /document, image, file and security commands work on local files only and never use the network/]],
    says: {
      en: ["checks its checksum", "commands work on local files only", "never use the network"],
      id: ["memeriksa checksum-nya", "hanya bekerja pada berkas lokal", "tidak pernah memakai jaringan"],
    },
    lists: ["localTypes"],
  },
  {
    at: "faq.items.1.a",
    proof: [["readme", new RegExp(`License: ${LICENSE_NAME.replace(".", "\\.")}\\]`)]],
    says: { en: ["No.", "free and open source", "paid plan, coming soon"], id: ["Tidak.", "gratis dan sumber terbuka", "paket berbayar, segera hadir"] },
  },
  // The roadmap: one claim per "works today" line, in the order of TODAY (src/lib/cli.ts).
  {
    at: "roadmap.tracks.documents.today.0",
    proof: [["readme", /`document pdf merge \/ split \/ compress \/ rotate`/]],
    says: { en: ["Merge", "split", "compress", "rotate PDFs"], id: ["Gabungkan", "pecah", "kecilkan", "putar PDF"] },
  },
  {
    at: "roadmap.tracks.documents.today.1",
    proof: [["readme", /`document pdf page list`/], ["readme", /`document pdf page move`/], ["readme", /`document pdf page extract \/ delete`/]],
    says: { en: ["List", "move", "extract", "delete pages"], id: ["Tampilkan", "pindahkan", "ambil", "hapus halaman"] },
  },
  {
    at: "roadmap.tracks.documents.today.2",
    proof: [["readme", /Add or remove a password/]],
    says: { en: ["Add or remove a password"], id: ["Pasang atau hapus kata sandi"] },
  },
  {
    at: "roadmap.tracks.documents.today.3",
    proof: [["readme", /`--watermark`, `--number`/], ["readme", /`--booklet`/]],
    says: { en: ["Page numbers", "watermarks", "booklets"], id: ["Nomor halaman", "tanda air", "buklet"] },
  },
  {
    at: "roadmap.tracks.documents.today.4",
    proof: [["readme", /Save the \*\*embedded\*\* pictures/]],
    says: { en: ["pictures inside a PDF"], id: ["gambar yang ada di dalam PDF"] },
  },
  {
    at: "roadmap.tracks.pictures.today.0",
    proof: [["readme", /`image compress \/ resize \/ convert \/ crop \/ rotate/]],
    says: { en: ["Resize", "compress", "convert", "crop", "rotate", " in; ", " out"], id: ["Ubah ukuran", "kompres", "konversi", "potong", "putar", "baca ", "; tulis "] },
    lists: ["imageIn", "imageOut"],
  },
  {
    at: "roadmap.tracks.pictures.today.1",
    proof: [["readme", /Remove EXIF, GPS and other metadata/]],
    says: { en: ["Remove location and camera details"], id: ["Hapus data lokasi dan kamera"] },
  },
  {
    at: "roadmap.tracks.pictures.today.2",
    proof: [["readme", /`edit` adds `--watermark` and `--grayscale`/]],
    says: { en: ["Add a watermark", "turn it grey"], id: ["Beri tanda air", "jadikan abu-abu"] },
  },
  {
    at: "roadmap.tracks.pictures.today.3",
    proof: [["readme", /Put images into one PDF/]],
    says: { en: ["Put pictures into one PDF"], id: ["Satukan gambar menjadi satu PDF"] },
  },
  {
    at: "roadmap.tracks.pictures.today.4",
    proof: [["readme", /A QR code PNG/]],
    says: { en: ["Make a QR code"], id: ["Buat kode QR"] },
  },
  {
    at: "roadmap.tracks.files.today.0",
    proof: [["readme", /`file hash` \| SHA-256/], ["readme", /`file check` \| Compare files/]],
    says: { en: ["Checksums", "print one", "check files against a list"], id: ["Checksum", "tampilkan", "periksa berkas dengan daftarnya"] },
  },
  {
    at: "roadmap.tracks.agents.today.0",
    proof: [["readme", /Agents: add `-o json`/], ["readme", /with an exit code and a hint/]],
    says: { en: ["JSON answers", "exit codes", "hints"], id: ["Jawaban JSON", "kode keluar", "petunjuk"] },
  },
  {
    at: "roadmap.tracks.agents.today.1",
    proof: [["readme", /`agent skill install` \| Teach/]],
    says: { en: ["A skill for"], id: ["Skill untuk"] },
    lists: ["agents"],
  },
];

/** Words that turn a sentence around. A sentence has exactly as many as the phrases it must say. */
const NEGATION: Record<Locale, RegExp> = {
  en: /\b(not|no|never|nothing|none|without|cannot)\b|n't\b/gi,
  id: /\b(tidak|tak|belum|bukan|tanpa|jangan)\b/gi,
};

/** Planned work, by the words that name it. A "works today" line names none of it. */
const PLANNED: Record<Locale, RegExp[]> = {
  en: [/\bsign/i, /HEIC|HEIF|AVIF/, /\b(Word|Excel|PowerPoint)\b/, /\b(zip|tar)\b/i, /MCP/, /video|audio|sound/i, /OCR|scanned/i, /\bforms?\b/i, /barcode|icon/i, /background|enlarge/i, /ffmpeg/i, /YAML|CSV/, /compare/i, /encrypt/i, /\btext\b/i, /chain/i],
  id: [/tanda tangan/i, /HEIC|HEIF|AVIF/, /\b(Word|Excel|PowerPoint)\b/, /\b(zip|tar)\b/i, /MCP/, /video|audio|suara/i, /pindai/i, /formulir/i, /kode batang|ikon/i, /latar|perbesar/i, /ffmpeg/i, /YAML|CSV/, /bandingkan/i, /enkripsi/i, /\bteks\b/i, /rangkaian/i],
};

function at(lang: Locale, path: string): unknown {
  return path.split(".").reduce<unknown>((value, key) => (value as Record<string, unknown> | undefined)?.[key], dictionaries[lang]);
}

function count(text: string, term: string): number {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return [...text.matchAll(new RegExp(`(?<![\\w-])${escaped}(?![\\w-])`, "g"))].length;
}

const cases = CLAIMS.flatMap((claim) => LOCALES.map((lang) => [claim.at, lang, claim] as const));

describe("each sentence about what runs today", () => {
  it("has a claim: the works-today sentences of the page and every works-today line of the roadmap", () => {
    const covered = new Set(CLAIMS.map((c) => c.at));
    const roadmap = Object.entries(dictionaries.en.roadmap.tracks).flatMap(([id, track]) => track.today.map((_, i) => `roadmap.tracks.${id}.today.${i}`));
    const page = ["meta.description", "hero.lead", "hero.installLabel", "hero.installNote", "hero.updateNote", "runs.jobs.pdf.body", "runs.jobs.refuse.body", "runs.jobs.hash.body", "agents.body", "agents.skillBody", "agents.note", "faq.items.0.a", "faq.items.1.a"];
    for (const path of [...page, ...roadmap]) expect(covered.has(path), path).toBe(true);
  });

  it.each(CLAIMS.map((c) => [c.at, c] as const))("is backed by the release: %s", (_, claim) => {
    for (const [source, pattern] of claim.proof) expect(SOURCES[source], `${source} ${pattern}`).toMatch(pattern);
  });

  it.each(cases)("says what it claims: %s (%s)", (path, lang, claim) => {
    const text = at(lang, path);
    expect(typeof text, path).toBe("string");
    for (const phrase of claim.says[lang]) expect(text, phrase).toContain(phrase);
  });

  it.each(cases)("turns nothing around: %s (%s)", (path, lang, claim) => {
    const text = String(at(lang, path));
    const expected = claim.says[lang].join(" ").match(NEGATION[lang])?.length ?? 0;
    expect(text.match(NEGATION[lang])?.length ?? 0, text).toBe(expected);
  });

  it.each(cases)("names the lists of src/lib/facts.ts and no other item of their kind: %s (%s)", (path, lang, claim) => {
    const text = String(at(lang, path));
    const named = (claim.lists ?? []).map((id) => LISTS[id][lang]);
    for (const listed of named) expect(text, listed).toContain(listed);
    const kinds = new Set(Object.values(LISTS).flatMap((l) => l.kind));
    const allowed = [...named, ...(claim.names ?? [])].join(" ");
    for (const term of kinds) expect(count(text, term), `${term} in: ${text}`).toBe(count(allowed, term));
  });

  it.each(cases.filter(([path]) => path.startsWith("roadmap.")))("names no planned work: %s (%s)", (path, lang) => {
    const text = String(at(lang, path));
    for (const word of PLANNED[lang]) expect(text, `${word} in: ${text}`).not.toMatch(word);
  });
});

describe("the lists of src/lib/facts.ts", () => {
  it("platforms and processors are those install.sh installs for", () => {
    const install = SOURCES.install;
    const os = /case "\$os" in\n {2}([a-z| ]+)\) ;;/.exec(install)?.[1]?.split("|").map((s) => s.trim());
    const OS_NAME: Record<string, string> = { linux: "Linux", darwin: "macOS" };
    expect(os?.map((name) => OS_NAME[name]).sort()).toEqual([...PLATFORMS].sort());
    const archs = [...install.matchAll(/\) arch=(\w+) ;;/g)].map((m) => m[1]);
    const CPU_NAME: Record<string, string> = { amd64: "Intel", arm64: "ARM" };
    expect(archs.map((name) => CPU_NAME[name ?? ""]).sort()).toEqual([...CPUS].sort());
  });

  it("picture formats are those the README names", () => {
    expect(SOURCES.readme).toContain(`Read ${IMAGE_IN.join(", ")}; write ${IMAGE_OUT.join(", ")}`);
  });

  it("agents are those the skill install teaches", () => {
    expect(SOURCES.readme).toContain(`Teach ${list("en", AGENTS)} to use toolips`);
  });

  it("local command types are those the help says never use the network, and network and security are not among them", () => {
    const named = /Private: ([a-z, ]+?) commands work on local files only and never use the network/.exec(SOURCES.help)?.[1] ?? "";
    const types = named.split(/, | and /);
    for (const type of LOCAL_TYPES) expect(types, type).toContain(type);
    expect(LOCAL_TYPES).not.toContain("network");
    expect(LOCAL_TYPES).not.toContain("security");
  });

  it("are written as a sentence writes them in each language", () => {
    expect(list("en", ["a", "b", "c"])).toBe("a, b and c");
    expect(list("id", ["a", "b", "c"])).toBe("a, b, dan c");
    expect(list("en", ["a", "b"])).toBe("a and b");
    expect(list("id", ["a", "b"])).toBe("a dan b");
    expect(list("id", ["a"])).toBe("a");
  });
});

describe("the page and the commands whose future is not decided", () => {
  // What becomes of the `network` and `security` commands is not decided, so the page names none.
  const words = /\b(network|security) (tls|http|domain|dns|email|secret|jwt)\b/;

  function leaves(value: unknown): string[] {
    if (typeof value === "string") return [value];
    if (Array.isArray(value)) return value.flatMap(leaves);
    if (value && typeof value === "object") return Object.values(value).flatMap(leaves);
    return [];
  }

  it.each(LOCALES)("names no network or security command or type, in code or in words (%s)", (lang) => {
    for (const text of leaves(dictionaries[lang])) {
      for (const [, inline] of text.matchAll(/`([^`]+)`/g)) expect(inline, text).not.toMatch(/^(network|security)\b/);
      expect(text).not.toMatch(words);
    }
  });
});

describe.skipIf(!process.env.TOOLIPS_CLI_DIR)("the README fixture against the released command line", () => {
  it("is the README of the release, up to its licence section", () => {
    const live = liveCli(process.env.TOOLIPS_CLI_DIR ?? "");
    expect(read("../cli-fixtures/readme.md")).toBe(readmeUpToLicense(live.readme));
  });
});
