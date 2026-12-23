import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it, vi } from "vitest";

import DataDeletionPage from "~/app/data-deletion/page";
import PrivacyPage from "~/app/privacy/page";
import TermsPage from "~/app/terms/page";
import { SECURITY_EMAIL } from "~/lib/addresses";
import { buildCsp } from "~/lib/csp";
import { LOCALES, type Locale } from "~/lib/i18n";
import { LEGAL_VERSION, SECURITY_EMAIL as BASE_SECURITY_EMAIL, webAnalytics as webAnalyticsEn } from "~/lib/legal/base/legal-base-en.js";
import { webAnalytics as webAnalyticsId } from "~/lib/legal/base/legal-base-id.js";
import { BASE_IDS, LEGAL_PAGES, LEGAL_PATHS, LEGAL_ROUTES, type LegalPage } from "~/lib/legal/part";
import { LEGAL_DOCS, legalMetadata } from "~/lib/legal/pages";
import * as partEn from "~/lib/legal/part-en";
import * as partId from "~/lib/legal/part-id";

import { outsideBase, render, strings } from "./server-render";

const COMMIT = "dbab8599a17146f9ec6ff49d80ab1f8d98e04681";

/**
 * The SHA-256 of each copy, header included. Each body equals the file at COMMIT in
 * efolusi/efolusi (app/dictionaries/ and app/lib/); a copy is never edited here, so a new hash
 * comes only with a new copy at a new commit, named in its header.
 */
const COPIES: Record<string, string> = {
  "legal-base-en.js": "b1a297bf782dbbdd16439e50889acf7b4d01ccfd92390f15995c04aed7e9e670",
  "legal-base-id.js": "fa917af1d56e7884921f093ca4bfc9e1fc5aae6a5fc10f6830a9f3136cb543e8",
  "legal-compose.js": "237de7036abcb1645751b8485cf3f08d8d30fb8aadfc173d20d5fc609f185d8a",
  "legal-inline.js": "29745d40075f1f56a7b8f6fc5143424f630810559c0b3569a8d18b92fbff64d4",
};

const copy = (file: string) => readFileSync(fileURLToPath(new URL(`../lib/legal/base/${file}`, import.meta.url)), "utf8");

// The language of the request, which the pages read from the middleware's x-locale header.
const request = vi.hoisted(() => ({ locale: "en" as Locale, path: "/" }));
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-locale": request.locale, "x-locale-path": request.path }),
  cookies: async () => ({ get: () => undefined }),
}));
vi.mock("~/lib/client-locale", () => ({ useClientLocale: () => request.locale }));

const ROUTES = { terms: TermsPage, privacy: PrivacyPage, "data-deletion": DataDeletionPage } as const;

/** The page as the route renders it for a request in `lang`. */
async function page(name: LegalPage, lang: Locale): Promise<string> {
  request.locale = lang;
  request.path = LEGAL_ROUTES[name];
  return render(await ROUTES[name]());
}

/** The legal text of a page: its <article>, without the site's header and footer. */
const article = (html: string) => /<article[\s\S]*<\/article>/.exec(html)?.[0] ?? "";

/** The words a reader gets from some HTML. */
const words = (html: string) =>
  html
    .replace(/<[^>]*>/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ");

const CASES = LEGAL_PAGES.flatMap((name) => LOCALES.map((lang) => [name, lang] as const));

describe("the copies of the base text", () => {
  it.each(Object.keys(COPIES))("%s carries the licence header with the commit it was copied at", (file) => {
    const head = copy(file).split("\n").slice(0, 7).join("\n");
    expect(head).toContain("SPDX-License-Identifier: LicenseRef-Efolusi-Reference-License");
    expect(head).toContain(`Copied from efolusi/efolusi at ${COMMIT}.`);
    expect(head).toContain(`https://github.com/efolusi/efolusi/blob/${COMMIT}/LICENSE`);
  });

  it.each(Object.entries(COPIES))("%s is unchanged since that copy", (file, sha) => {
    expect(createHash("sha256").update(copy(file)).digest("hex")).toBe(sha);
  });

  it("are legal version 2026-12-21", () => {
    expect(LEGAL_VERSION).toBe("2026-12-21");
  });

  it("date the Toolips part 2026-12-23 in both languages, so each page shows that day", () => {
    for (const part of [partEn, partId]) {
      expect([part.termsPart.updated, part.privacyPart.updated]).toEqual(["2026-12-23", "2026-12-23"]);
    }
    for (const name of LEGAL_PAGES) {
      expect(LEGAL_DOCS[name].en.metaLine).toContain("Last updated 23 December 2026");
      expect(LEGAL_DOCS[name].id.metaLine).toContain("Terakhir diperbarui 23 Desember 2026");
    }
  });

  it("use the section ids that docs/legal-base.md lists at that commit", () => {
    expect(BASE_IDS).toEqual({
      terms: ["scope", "device", "licences", "third-party", "use", "content", "marks", "output", "availability", "warranty", "liability", "ending", "law", "changes", "contact"],
      privacy: ["scope", "device", "bases", "sharing", "transfers", "retention", "rights", "security", "children", "changes", "contact"],
    });
  });

  it("name the security mailbox the site shows", () => {
    expect(BASE_SECURITY_EMAIL).toBe(`[${SECURITY_EMAIL}](mailto:${SECURITY_EMAIL})`);
  });
});

describe.each(LEGAL_PAGES)("the %s page", (name) => {
  it("has the same sections in English and Indonesian", () => {
    expect(LEGAL_DOCS[name].id.sections.map((s) => s.id)).toEqual(LEGAL_DOCS[name].en.sections.map((s) => s.id));
  });

  it.each(LOCALES)("links only to anchors on the page and to pages that exist (%s)", async (lang) => {
    const html = article(await page(name, lang));
    const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
    const paths = new Set(LEGAL_PAGES.map((p) => LEGAL_PATHS[p][lang]));
    const bad = [...html.matchAll(/<a\s[^>]*href="([^"]*)"/g)]
      .map((m) => (m[1] ?? "").replace(/&amp;/g, "&"))
      .filter((href) => {
        if (href.startsWith("#")) return !ids.has(href.slice(1));
        if (href.startsWith("/")) {
          const [path, hash] = href.split("#");
          return !paths.has(path ?? "") || (hash !== undefined && !LEGAL_PAGES.some((p) => LEGAL_DOCS[p][lang].sections.some((s) => s.id === hash)));
        }
        return !/^(https:\/\/|mailto:)/.test(href);
      });
    expect(bad).toEqual([]);
  });

  it.each(LOCALES)("shows the title, the version line and one main landmark (%s)", async (lang) => {
    const html = await page(name, lang);
    const doc = LEGAL_DOCS[name][lang];
    expect(html.match(/<h1[\s>]/g)).toHaveLength(1);
    expect(html).toContain(`>${doc.title}</h1>`);
    expect(html).toContain(LEGAL_VERSION);
    expect(html.match(/<main\b/g)).toHaveLength(1);
    expect(html).toContain('<main id="main" tabindex="-1"');
  });

  it.each(LOCALES)("has metadata in its language, with both language versions (%s)", (lang) => {
    const meta = legalMetadata(name, lang);
    const route = LEGAL_ROUTES[name];
    expect(meta.title).toEqual({ absolute: LEGAL_DOCS[name][lang].meta.title });
    expect(meta.description).toBe(LEGAL_DOCS[name][lang].meta.description);
    expect(meta.alternates).toEqual({ canonical: LEGAL_PATHS[name][lang], languages: { en: `/en${route}`, id: `/id${route}`, "x-default": route } });
  });
});

describe("each language shows its own text", () => {
  it.each(CASES)("the %s page in %s holds its own part and not the other language's", async (name, lang) => {
    const text = words(article(await page(name, lang)));
    const own = lang === "en" ? partEn : partId;
    const other = lang === "en" ? partId : partEn;
    const doc = LEGAL_DOCS[name][lang];
    expect(text).toContain(doc.title);
    for (const section of doc.sections) expect(text).toContain(section.head);
    const first = (p: typeof partEn) => (name === "terms" ? p.termsPart : p.privacyPart).sections[0]!.head;
    if (name !== "data-deletion") expect(text).toContain(first(own));
    const otherDoc = LEGAL_DOCS[name][lang === "en" ? "id" : "en"];
    expect(text).not.toContain(otherDoc.title);
    expect(text).not.toContain((name === "terms" ? other.termsPart : other.privacyPart).title);
  });
});

// The hosted service had an account, credits, API keys and payments, and kept them. None of
// that exists: no page may name it in either language. The copied base text speaks of "an
// account with us" in general, for products that have one, so it is let through (outsideBase).
const RETIRED = /account|akun|credit|kredit|api key|kunci api|payment record|catatan pembayaran|we store|kami menyimpan (?:berkas|file|konten|kunci)/i;

describe("the retired hosted service", () => {
  it.each(CASES)("is not on the %s page in %s", async (name, lang) => {
    const text = words(await page(name, lang));
    expect(text.length).toBeGreaterThan(1500);
    expect(outsideBase(text, RETIRED)).toEqual([]);
    expect(text).not.toMatch(/toolips\.xyz|my\.efolusi\.com|Efolusi Pay|Relay|Resend|Danger zone/i);
  });

  it("is caught by that check when the Toolips part names it", () => {
    expect(outsideBase("Toolips keeps your account and your API key.", RETIRED)).toHaveLength(2);
    expect(outsideBase("Kami menyimpan berkas Anda di server kami.", RETIRED)).toHaveLength(1);
    expect(outsideBase("If you have an account with us and a new version changes your rights or duties", RETIRED)).toEqual([]);
  });

  it("names none of it in the Toolips part, in either language", () => {
    for (const part of [partEn, partId]) {
      expect(strings(part).join("\n")).not.toMatch(RETIRED);
    }
  });
});

describe("visit statistics", () => {
  const site = (lang: Locale) => LEGAL_DOCS.privacy[lang].sections.find((s) => s.id === "site")?.blocks ?? [];

  it("are named in the privacy notice by the base's own paragraph, as it is, and by no paragraph of the site", () => {
    expect(site("en")).toContain(webAnalyticsEn);
    expect(site("id")).toContain(webAnalyticsId);
    for (const lang of LOCALES) {
      expect(site(lang).filter((b) => typeof b === "string" && /Web Analytics/.test(b))).toHaveLength(1);
    }
  });

  it("are named where Cloudflare is named as the service provider of the site", () => {
    expect(site("en").join(" ")).toContain("Cloudflare serves the website for us and runs its visit statistics.");
    expect(site("id").join(" ")).toContain("Cloudflare menyajikan situs web ini untuk kami dan menjalankan statistik kunjungannya.");
  });

  it.each(LOCALES)("are shown on the privacy page and on no page that says the site runs no analytics (%s)", async (lang) => {
    const text = words(await page("privacy", lang));
    expect(text).toContain(lang === "en" ? "Cloudflare Web Analytics runs on the site" : "Web Analytics milik Cloudflare berjalan di situs ini");
    expect(text).not.toMatch(/no analytics|nothing to opt out of|tanpa analitik/i);
  });

  it("are let in by the security policy, and nothing else from outside the site", () => {
    const csp = buildCsp({ nonce: "n", isProduction: true });
    expect(csp).toMatch(/script-src [^;]*https:\/\/static\.cloudflareinsights\.com/);
    expect(csp).toMatch(/connect-src 'self' https:\/\/cloudflareinsights\.com;/);
  });
});

describe("the security contact", () => {
  it.each(LOCALES)("is on the terms and the privacy notice (%s)", async (lang) => {
    for (const name of ["terms", "privacy"] as const) {
      expect(await page(name, lang)).toContain(`href="mailto:${SECURITY_EMAIL}"`);
    }
  });
});

describe("the site around the legal text", () => {
  it.each(CASES)("links the other language of the same %s page (%s)", async (name, lang) => {
    const other = lang === "en" ? "id" : "en";
    expect(await page(name, lang)).toContain(`href="${LEGAL_PATHS[name][other]}"`);
  });

  it.each(LOCALES)("lists every legal page in the footer (%s)", async (lang) => {
    const html = await page("terms", lang);
    for (const name of LEGAL_PAGES) expect(html).toContain(`href="${LEGAL_PATHS[name][lang]}"`);
  });
});
