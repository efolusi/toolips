import { describe, expect, it } from "vitest";

import { ERROR_WORDS } from "~/lib/error-words";
import { say } from "~/lib/facts";
import { dictionaries, LOCALES } from "~/lib/i18n";
import { WORDS } from "~/lib/words";

import { outsideBase, strings } from "./server-render";
import { PAGES, pageMeta, readable, renderPage } from "./site-pages";

// The site shows the product as it ships: a part not built yet says "Coming soon" / "Segera hadir", and no page
// reads like a demo or a plan of itself. So no rendered page, in either language, holds these words, in its text,
// its accessible names, its alt texts or its title and description. A part of a word counts too: "direncanakan"
// holds "rencana", "contohnya" holds "contoh".
const BANNED =
  /planned|sample|example|contoh|rencana|roadmap|preview|beta\b|\bearly\b|not yet|no date|in testing|provisional|placeholder|illustrative|not final|sedang diuji|belum ada tanggal|uji coba|pratinjau/i;
// One exception: the base legal text in src/lib/legal/base is a copy this site may not edit, and it says "for
// example" in its plain sense, not about the product (server-render.tsx, outsideBase).
const hits = (text: string) => outsideBase(text, BANNED);

// Code names that must stay, and why: the address of the QR code the release wrote (src/lib/cli.ts, SAMPLE_QR); the
// names RFC 2606 keeps for documentation (example.com, .net, .org), which the release's own test files and the runs
// on the command pages use; the title and text that example.com serves, which the dated runs of the web commands
// print (src/lib/cli-fixtures/network-runs.json); and the two descriptions the release prints for `data json create`
// and `data csv create`, which the reference shows as printed.
const ALLOWED_CODE = [
  /\/samples\/toolips-qr\.png/g,
  /\b[\w.-]*example\.(?:com|net|org)\b/g,
  /Example Domain/g,
  /This domain is for use in documentation examples without needing permission\./g,
  /Make sample JSON that fits a JSON Schema/g,
  /Make sample CSV rows from a JSON Schema/g,
];
const words = (markup: string) => ALLOWED_CODE.reduce((rest, code) => rest.replace(code, " "), readable(markup));

describe.each(LOCALES)("the words of every page (%s)", (lang) => {
  it.each(Object.keys(PAGES).map((p) => p || "/"))("%s: no roadmap word but Coming soon", async (path) => {
    const text = words(await renderPage(path === "/" ? "" : path, lang));
    expect(text.length, path).toBeGreaterThan(200);
    expect(hits(text), path).toEqual([]);
  });

  it("the titles and descriptions say none of them either", async () => {
    for (const path of Object.keys(PAGES)) {
      const meta = await pageMeta(path, lang);
      const text = ALLOWED_CODE.reduce((rest, code) => rest.replace(code, " "), JSON.stringify([meta.title, meta.description]));
      expect(hits(text), path).toEqual([]);
    }
  });

  it("every sentence of the site, filled, says none of them", () => {
    for (const text of strings(dictionaries[lang])) expect(hits(say(lang, text)), text).toEqual([]);
    for (const pair of Object.values(ERROR_WORDS)) expect(hits(pair[lang])).toEqual([]);
  });

  it("marks what is not built yet as Coming soon, on the home, tools and pricing pages", async () => {
    for (const path of ["", "/tools", "/pricing"]) {
      expect(words(await renderPage(path, lang)), path || "/").toContain(lang === "en" ? "Coming soon" : "Segera hadir");
    }
  });
});

// The Indonesian the site's readers say, one word per thing (the shared word list, settled 2026-12-24): file, folder,
// browser, backup, restore, offline, database, plugin, invoice. So no Indonesian page holds the formal words for them.
// "map" counts only as a whole word; "pulihkan" counts in every form (pulihkan, dipulihkan, memulihkan, whose p drops), "pemulihan" does not.
const FORMAL_ID = /berkas|\bmap\b|peramban|cadangan|(?:pu|memu)lihkan|luring|basis data|pengaya|faktur/i;
// The Toolips part of the legal text changes only in the next legal version, by a separate decision. Until then these
// phrases of it keep their words; each must still be in the legal text, so the list fails once the text changes.
const LEGAL_WAITS = [
  "dan map skill",
  "map yang sama",
  "di dalam map proyek",
  "meninggalkan map bernama",
];
const formalHits = (text: string) => outsideBase(LEGAL_WAITS.reduce((rest, phrase) => rest.split(phrase).join(" "), text), FORMAL_ID);

describe("the Indonesian words of every page", () => {
  it.each(Object.keys(PAGES).map((p) => p || "/"))("%s: file, folder, browser, backup and the rest, as readers say them", async (path) => {
    const page = path === "/" ? "" : path;
    const text = words(await renderPage(page, "id"));
    const meta = await pageMeta(page, "id");
    expect(formalHits(`${text} ${JSON.stringify([meta.title, meta.description])}`), path).toEqual([]);
  });

  it("every Indonesian sentence of the site, filled, uses them too", () => {
    for (const text of strings(dictionaries.id)) expect(formalHits(say("id", text)), text).toEqual([]);
  });

  it("catches each formal word, and lets the waiting legal phrases through only while the legal text holds them", async () => {
    for (const bad of ["Berkas", "satu map", "peramban Anda", "cadangan", "memulihkan", "luring", "basis data", "pengaya", "faktur"]) {
      expect(formalHits(`<p>${bad}</p>`), bad).toHaveLength(1);
    }
    expect(formalHits("frasa pemulihan, sitemap, file, folder")).toEqual([]);
    const legal = words((await Promise.all(["/terms", "/privacy", "/data-deletion"].map((p) => renderPage(p, "id")))).join(" "));
    for (const phrase of LEGAL_WAITS) expect(legal, phrase).toContain(phrase);
  });
});

describe("the word test itself", () => {
  it("catches each banned word, and lets the code names through", () => {
    for (const bad of ["Planned", "sample file", "Examples", "Contoh", "berkas contoh", "rencana", "Direncanakan", "harga contoh", "Roadmap", "in beta", "early access", "not yet", "sedang diuji", "belum ada tanggal"]) {
      expect(words(`<p>${bad}</p>`), bad).toMatch(BANNED);
    }
    expect(words('<img src="/samples/toolips-qr.png" alt="QR"/>')).not.toMatch(BANNED);
    expect(words('<button aria-label="See an example"></button>')).toMatch(BANNED);
  });

  it("lets a banned word through only inside the copied base legal text", () => {
    expect(hits("Data you send us yourself, for example when you write to us, is covered by this notice.")).toEqual([]);
    expect(hits("Toolips, for example, merges PDFs")).toHaveLength(1);
    expect(hits("Contoh berkas")).toHaveLength(1);
  });

  it("covers every leaf of the words", () => {
    expect(strings(WORDS).length).toBeGreaterThan(200);
  });
});
