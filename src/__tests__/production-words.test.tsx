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

// Code names that must stay, and why. None of them is text a reader sees: the address of the QR code the release
// wrote (src/lib/cli.ts, SAMPLE_QR).
const ALLOWED_CODE = [/\/samples\/toolips-qr\.png/g];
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
      const text = JSON.stringify([meta.title, meta.description]);
      expect(hits(text), path).toEqual([]);
    }
  });

  it("every sentence of the site, filled, says none of them", () => {
    for (const text of strings(dictionaries[lang])) expect(hits(say(lang, text)), text).toEqual([]);
    for (const pair of Object.values(ERROR_WORDS)) expect(hits(pair[lang])).toEqual([]);
  });

  it("marks what is not built yet as Coming soon, on the home, tools, pricing and compare pages", async () => {
    for (const path of ["", "/tools", "/pricing", "/compare"]) {
      expect(words(await renderPage(path, lang)), path || "/").toContain(lang === "en" ? "Coming soon" : "Segera hadir");
    }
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
