import { describe, expect, it, vi } from "vitest";

import ErrorScreen from "~/app/error";
import EnglishLandingPage, { metadata as enMetadata } from "~/app/en/page";
import IndonesianLandingPage, { metadata as idMetadata } from "~/app/id/page";
import NotFound, { generateMetadata as notFoundMetadata } from "~/app/not-found";
import DataDeletionPage, { generateMetadata as dataDeletionMetadata } from "~/app/data-deletion/page";
import PrivacyPage, { generateMetadata as privacyMetadata } from "~/app/privacy/page";
import TermsPage, { generateMetadata as termsMetadata } from "~/app/terms/page";
import { dictionaries, LOCALES, type Locale } from "~/lib/i18n";

import { outsideBase, render } from "./server-render";

// The site shows the product as it will ship: a part not built yet says "Coming soon", and no page
// reads like a demo of itself. So no rendered page, in either language, holds these words, in its
// text, its accessible names, its alt texts or its title and description.
// A part of a word counts too: "direncanakan" holds "rencana", "contohnya" holds "contoh".
const BANNED = /planned|sample|example|contoh|rencana/i;
// One exception: the base legal text in src/lib/legal/base is a copy this site may not edit, and
// it says "for example" in its plain sense, not about the product (server-render.tsx, outsideBase).
const hits = (text: string) => outsideBase(text, BANNED);

// Code names that must stay, and why. None of them is text a reader sees.
// - `/samples/toolips-qr.png`: the address of the QR code the release wrote (src/lib/cli.ts,
//   SAMPLE_QR); scripts/cli-fixtures.mjs and the CI check of the released binary write it there.
// - `data-state="planned"` and the class `tl-state--planned`: the hooks the stylesheet and the tests
//   use for the "Coming soon" mark.
const ALLOWED_CODE = [/\/samples\/toolips-qr\.png/g, /data-state="planned"/g, /tl-state--planned/g];

// The language of the request, which the pages read from the middleware's x-locale header.
const request = vi.hoisted(() => ({ locale: "en" as "en" | "id" }));
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-locale": request.locale, "x-locale-path": "/" }),
  cookies: async () => ({ get: () => undefined }),
}));
vi.mock("~/lib/client-locale", () => ({ useClientLocale: () => request.locale }));

/** What a reader or an assistive technology gets: the text, then every name, alt and title. */
function readable(markup: string): string {
  let rest = markup;
  for (const code of ALLOWED_CODE) rest = rest.replace(code, " ");
  const attributes = [...rest.matchAll(/\s(?:aria-label|alt|title|placeholder|content)="([^"]*)"/g)].map((m) => m[1]);
  const text = rest.replace(/<[^>]*>/g, " ");
  return [text, ...attributes].join(" ").replace(/&amp;/g, "&").replace(/\s+/g, " ");
}

const metaText = (meta: { title?: unknown; description?: unknown }) => JSON.stringify([meta.title, meta.description]);

const PAGES: Record<string, (lang: Locale) => Promise<string>> = {
  landing: (lang) => render(lang === "en" ? <EnglishLandingPage /> : <IndonesianLandingPage />),
  privacy: async () => render(await PrivacyPage()),
  terms: async () => render(await TermsPage()),
  "data deletion": async () => render(await DataDeletionPage()),
  "not found": async () => render(await NotFound()),
  error: (lang) => render(<ErrorScreen error={new Error(lang)} reset={() => {}} />),
};

describe.each(LOCALES)("the words of every page (%s)", (lang) => {
  it.each(Object.keys(PAGES))("%s: no planned, sample, example, contoh or rencana", async (name) => {
    request.locale = lang;
    const words = readable(await PAGES[name]!(lang));
    expect(words.length, name).toBeGreaterThan(100);
    expect(hits(words), name).toEqual([]);
  });

  it("the titles and descriptions say none of them either", async () => {
    request.locale = lang;
    const metas = [lang === "en" ? enMetadata : idMetadata, await privacyMetadata(), await termsMetadata(), await dataDeletionMetadata(), await notFoundMetadata()];
    for (const meta of metas) expect(metaText(meta).match(BANNED), metaText(meta)).toBeNull();
    expect(JSON.stringify(dictionaries[lang].meta).match(BANNED)).toBeNull();
  });

  it("marks what is not built yet as coming soon", async () => {
    request.locale = lang;
    expect(readable(await PAGES.landing!(lang))).toContain(lang === "en" ? "Coming soon" : "Segera hadir");
  });
});

describe("the word test itself", () => {
  it("catches each banned word, and lets the code names through", () => {
    for (const bad of ["Planned", "sample file", "Examples", "Contoh", "berkas contoh", "rencana", "Direncanakan", "harga contoh"]) {
      expect(readable(`<p>${bad}</p>`), bad).toMatch(BANNED);
    }
    expect(readable('<img src="/samples/toolips-qr.png" alt="QR"/><div data-state="planned" class="tl-state--planned">Coming soon</div>')).not.toMatch(BANNED);
    expect(readable('<button aria-label="See an example"></button>')).toMatch(BANNED);
  });

  it("lets a banned word through only inside the copied base legal text", () => {
    expect(hits("Data you send us yourself, for example when you write to us, is covered by this notice.")).toEqual([]);
    expect(hits("Toolips, for example, merges PDFs")).toHaveLength(1);
    expect(hits("Contoh berkas")).toHaveLength(1);
  });
});
