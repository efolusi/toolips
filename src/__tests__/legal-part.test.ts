import { describe, expect, it } from "vitest";

import { CONTACT_EMAIL, SECURITY_EMAIL, SITE_HOST } from "~/lib/addresses";
import { REPO_URL } from "~/lib/addresses";
import { LICENSE_NAME } from "~/lib/cli";
import { BASE_HEADS, BASE_IDS, LEGAL_PATHS, type LegalBlock, type LegalPart, type LegalSection } from "~/lib/legal/part";
import * as en from "~/lib/legal/part-en";
import * as id from "~/lib/legal/part-id";

const DOCS = ["terms", "privacy"] as const;
type Doc = (typeof DOCS)[number];
const part = (lang: typeof en, doc: Doc): LegalPart => (doc === "terms" ? lang.termsPart : lang.privacyPart);

function strings(blocks: LegalBlock[]): string[] {
  return blocks.flatMap((b) => {
    if (typeof b === "string") return [b];
    if ("ul" in b) return b.ul;
    if ("table" in b) return [...b.table.head, ...b.table.rows.flat()];
    return [b.h3];
  });
}
const text = (p: LegalPart) => [...strings(p.scope), ...p.sections.flatMap((s) => [s.head, ...strings(s.blocks)])];
const links = (p: LegalPart) => text(p).flatMap((s) => [...s.matchAll(/\[([^\]]+)\]\(#([a-z0-9-]+)\)/g)].map((m) => ({ label: m[1], to: m[2] ?? "" })));
const section = (p: LegalPart, sid: string): LegalSection => {
  const found = p.sections.find((s) => s.id === sid);
  if (!found) throw new Error(`no section ${sid}`);
  return found;
};

// Names and literals a sentence may not lose or change in one language only.
const FACTS = [
  "`document`",
  "`network`",
  "crt.sh",
  "`--server`",
  "~/.claude/skills/toolips",
  "~/.agents/skills/toolips",
  ".toolips-stage-*",
  "`lang`",
  "GitHub",
  LICENSE_NAME,
  "Sugeng Agung Suganda",
  "Cloudflare",
  CONTACT_EMAIL,
  SECURITY_EMAIL,
  SITE_HOST,
];

// The same statement in both languages, in the same section. A sentence
// that loses its "no" in one language fails here.
const PAIRS: { doc: Doc; section: string; en: string; id: string }[] = [
  { doc: "terms", section: "toolips", en: "We run no Toolips service for you", id: "Kami tidak menjalankan layanan Toolips untuk Anda" },
  { doc: "terms", section: "toolips", en: "you do not sign up with us", id: "Anda tidak perlu mendaftar kepada kami" },
  { doc: "terms", section: "toolips", en: "never use the network", id: "tidak pernah memakai jaringan" },
  { doc: "terms", section: "toolips", en: "keeps no settings, cache or log", id: "tidak menyimpan pengaturan, cache, atau log" },
  { doc: "terms", section: "toolips", en: "published by Sugeng Agung Suganda", id: "diterbitkan oleh Sugeng Agung Suganda" },
  { doc: "terms", section: "network", en: "connect to the host you name", id: "terhubung ke host yang Anda sebut" },
  { doc: "terms", section: "network", en: "Check only hosts and domains that you may check", id: "Periksa hanya host dan domain yang boleh Anda periksa" },
  { doc: "terms", section: "coming", en: "are coming soon", id: "segera hadir" },
  { doc: "terms", section: "coming", en: "None of them is offered today", id: "Hari ini belum ada yang ditawarkan" },
  { doc: "terms", section: "coming", en: "The command line stays free and open source", id: "Baris perintahnya tetap gratis dan sumber terbuka" },
  { doc: "terms", section: "site", en: "no sign-in, no form and no payment", id: "tidak punya halaman masuk, formulir, atau pembayaran" },
  { doc: "terms", section: "reports", en: "privately with the details", id: "secara pribadi beserta rinciannya" },
  { doc: "privacy", section: "toolips", en: "We receive none of the data it handles", id: "Kami tidak menerima data apa pun yang ditanganinya" },
  { doc: "privacy", section: "toolips", en: "Toolips sends no usage data", id: "Toolips tidak mengirim data pemakaian" },
  { doc: "privacy", section: "toolips", en: "only when you run them", id: "hanya saat Anda menjalankannya" },
  { doc: "privacy", section: "network", en: "We take no part in it", id: "Kami tidak terlibat di dalamnya" },
  { doc: "privacy", section: "deletion", en: "there is nothing of it for us to delete", id: "tidak ada yang perlu kami hapus darinya" },
  { doc: "privacy", section: "deletion", en: "Legal basis: legitimate interests", id: "Dasar pemrosesan: kepentingan yang sah" },
  { doc: "privacy", section: "site", en: "sets one cookie of its own", id: "memasang satu cookie sendiri" },
  { doc: "privacy", section: "site", en: "for one year", id: "selama satu tahun" },
  { doc: "privacy", section: "site", en: "only to choose the language of the first page you see", id: "hanya untuk memilih bahasa halaman pertama yang Anda lihat" },
  { doc: "privacy", section: "site", en: "Cloudflare Web Analytics runs on the site", id: "Web Analytics milik Cloudflare berjalan di situs ini" },
  { doc: "privacy", section: "site", en: "for at most 7 days", id: "paling lama 7 hari" },
  { doc: "privacy", section: "site", en: "Cloudflare can set cookies of its own", id: "Cloudflare dapat memasang cookie miliknya sendiri" },
  { doc: "privacy", section: "site", en: "we keep no other copy", id: "kami tidak menyimpan salinan lain" },
];

describe.each(DOCS)("the Toolips part of %s", (doc) => {
  const e = part(en, doc);
  const i = part(id, doc);

  it("has the same sections in English and Indonesian, with the same number of blocks", () => {
    const shape = (p: LegalPart) => p.sections.map((s) => [s.id, s.blocks.length]);
    expect(shape(i)).toEqual(shape(e));
    expect(i.scope.length).toBe(e.scope.length);
  });

  it("uses no section id of the base text", () => {
    const own = e.sections.map((s) => s.id);
    expect(own.filter((x) => BASE_IDS[doc].includes(x))).toEqual([]);
    expect(new Set(own).size).toBe(own.length);
  });

  it.each([["en", e], ["id", i]] as const)("links only to sections that exist, by their own head (%s)", (lang, p) => {
    const heads: Record<string, string> = { ...BASE_HEADS[lang][doc], ...Object.fromEntries(p.sections.map((s) => [s.id, s.head])) };
    expect(links(p).filter((l) => heads[l.to] !== l.label)).toEqual([]);
  });

  it("links to the same sections in both languages", () => {
    expect(links(i).map((l) => l.to)).toEqual(links(e).map((l) => l.to));
  });

  it("names the same facts in the same sections in both languages", () => {
    const where = (p: LegalPart) => p.sections.map((s) => [s.id, FACTS.filter((f) => strings(s.blocks).join("\n").includes(f))]);
    expect(where(i)).toEqual(where(e));
  });

  it("has no long dash", () => {
    expect([...text(e), ...text(i)].filter((s) => /[\u2013\u2014]/.test(s))).toEqual([]);
  });
});

describe("the Toolips part, what it must say", () => {
  it.each(PAIRS)("$doc, $section: $en", (pair) => {
    const body = (lang: typeof en) => strings(section(part(lang, pair.doc), pair.section).blocks).join("\n");
    expect(body(en)).toContain(pair.en);
    expect(body(id)).toContain(pair.id);
  });

  it("names every fact somewhere", () => {
    const all = [...text(en.termsPart), ...text(en.privacyPart)].join("\n");
    expect(FACTS.filter((f) => !all.includes(f))).toEqual([]);
  });

  it("gives the security mailbox of the base text, and the reporting form of the source code", () => {
    for (const lang of [en, id]) {
      const body = strings(section(lang.termsPart, "reports").blocks).join("\n");
      expect(body).toContain(`[${SECURITY_EMAIL}](mailto:${SECURITY_EMAIL})`);
      expect(body).toContain(`(${REPO_URL}/security)`);
    }
  });

  it("serves each language under its own prefix", () => {
    expect(en.termsPart.links).toEqual({ terms: "/en/terms", privacy: "/en/privacy" });
    expect(id.termsPart.links).toEqual({ terms: "/id/terms", privacy: "/id/privacy" });
    expect(LEGAL_PATHS["data-deletion"]).toEqual({ en: "/en/data-deletion", id: "/id/data-deletion" });
  });

  it("builds the data deletion page from sections the privacy notice has", () => {
    expect(id.deletionPage.sections).toEqual(en.deletionPage.sections);
  });
});
