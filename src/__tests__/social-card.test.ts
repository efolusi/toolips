import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { GET as cardEn } from "~/app/og/en.png/route";
import { GET as cardId } from "~/app/og/id.png/route";
import { dictionaries, LOCALES } from "~/lib/i18n";
import { LEGAL_PAGES, LEGAL_ROUTES } from "~/lib/legal/part";
import { legalMetadata } from "~/lib/legal/pages";
import { OG_PATHS, OG_SIZE, pageMetadata, socialMetadata } from "~/lib/metadata";
import { say } from "~/lib/facts";
import { OgCard } from "~/lib/og-card";

// The address of each card is written out here on purpose: a crawler reads it from the page,
// so a rename must be a decision and not a side effect.
const CARD = { en: "/og/en.png", id: "/og/id.png" } as const;

const landingMetadata = (lang: (typeof LOCALES)[number]) => pageMetadata(lang, "/", dictionaries[lang].home);

describe("the social card of a page", () => {
  it("has the address and the size every network accepts", () => {
    expect(OG_PATHS).toEqual(CARD);
    expect(OG_SIZE).toEqual({ width: 1200, height: 630 });
  });

  it.each(LOCALES)("is named by the landing page, for Open Graph and for Twitter (%s)", (lang) => {
    const meta = landingMetadata(lang);
    const open = [meta.openGraph?.images].flat();
    const twitter = [meta.twitter?.images].flat();
    expect(open).toHaveLength(1);
    expect(twitter).toHaveLength(1);
    expect(open[0]).toMatchObject({ url: CARD[lang], width: 1200, height: 630, alt: dictionaries[lang].home.card });
    expect(String(twitter[0])).toBe(CARD[lang]);
  });

  it.each(LOCALES)("is the card of its own language on the legal pages too (%s)", (lang) => {
    for (const kind of LEGAL_PAGES) {
      const meta = legalMetadata(kind, lang);
      expect([meta.openGraph?.images].flat()[0], `${lang} ${kind}`).toMatchObject({ url: CARD[lang] });
      expect(String([meta.twitter?.images].flat()[0]), `${lang} ${kind}`).toBe(CARD[lang]);
    }
  });

  it("is not the card of a page that names none: the layout names no Open Graph and no Twitter object", async () => {
    // Next replaces `openGraph` as a whole, so a layout that named a title or an address would
    // show on every page that gives none of its own.
    const layout = (await import("node:fs")).readFileSync(new URL("../app/[lang]/layout.tsx", import.meta.url), "utf8");
    expect(layout).not.toMatch(/openGraph|twitter:/);
  });

  it.each(LOCALES)("says the tagline of its own language (%s)", (lang) => {
    const markup = renderToStaticMarkup(createElement(OgCard, { lang }));
    expect(markup).toContain(dictionaries[lang].home.card);
    expect(markup).toContain("toolips");
    expect(markup).toContain("toolips.efolusi.com");
  });

  it("says no retired claim on either card", () => {
    for (const lang of LOCALES) {
      // The words on the card, without the path of the mark.
      const words = renderToStaticMarkup(createElement(OgCard, { lang })).replace(/<svg[\s\S]*?<\/svg>/g, "");
      expect(words).not.toMatch(/84|browser tools|MCP|REST|\bPro\b|toolips\.xyz|Drop\. Fix\. Download/i);
    }
  });

  it("is not the same text in both languages", () => {
    expect(dictionaries.id.home.card).not.toBe(dictionaries.en.home.card);
  });

  it("serves a different picture for each language", async () => {
    const [en, id] = await Promise.all([cardEn(), cardId()]);
    expect(en.status).toBe(200);
    expect(id.status).toBe(200);
    expect(en.headers.get("content-type")).toBe("image/png");
    expect(id.headers.get("content-type")).toBe("image/png");
    const [enBytes, idBytes] = [Buffer.from(await en.arrayBuffer()), Buffer.from(await id.arrayBuffer())];
    expect(enBytes.byteLength).toBeGreaterThan(1000);
    expect(idBytes.byteLength).toBeGreaterThan(1000);
    // A route that serves the other language's card would give the same bytes.
    expect(enBytes.equals(idBytes)).toBe(false);
  });

  it("gives a page its own title, address and description, never the landing page's", () => {
    const page = socialMetadata("id", { path: "/privacy", title: "Kebijakan Privasi · Toolips", description: "x" });
    expect(page.openGraph).toMatchObject({ url: "/id/privacy", title: "Kebijakan Privasi · Toolips", locale: "id_ID", siteName: "toolips" });
    const landing = landingMetadata("id");
    expect(landing.openGraph).toMatchObject({ url: "/id", locale: "id_ID" });
  });
});

describe("the metadata of each page", () => {
  it.each(LOCALES)("names its own canonical address and the other language (%s)", (lang) => {
    expect(landingMetadata(lang).alternates).toEqual({
      canonical: `/${lang}`,
      languages: { en: "/en", id: "/id", "x-default": "/" },
    });
    for (const kind of LEGAL_PAGES) {
      const route = LEGAL_ROUTES[kind];
      expect(legalMetadata(kind, lang).alternates).toEqual({
        canonical: `/${lang}${route}`,
        languages: { en: `/en${route}`, id: `/id${route}`, "x-default": route },
      });
    }
  });

  it.each(LOCALES)("gives the landing page the title of its language, without the brand twice (%s)", (lang) => {
    const meta = landingMetadata(lang);
    expect(meta.title).toEqual({ absolute: say(lang, dictionaries[lang].home.title) });
    expect(dictionaries[lang].home.title.match(/toolips/gi)).toHaveLength(1);
  });
});

describe("the toolips mark", () => {
  it("is the shape of brand/logos/toolips.svg in toolips teal, boxed in the header, the tab icon and the share picture, bare in the footer", async () => {
    const { readFileSync } = await import("node:fs");
    const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
    const { TOOLIPS_MARK_PATH } = await import("~/components/ToolipsMark");
    expect(read("app/icon.svg")).toContain(TOOLIPS_MARK_PATH);
    expect(read("app/icon.svg")).toMatch(/rect \{ fill: #0A7686; \}[\s\S]*prefers-color-scheme: dark\) \{ rect \{ fill: #4FD1E0; \}/);
    expect(read("components/SiteHeader.tsx")).toContain("<ToolipsMark boxed />");
    expect(read("components/SiteFooter.tsx")).toContain("<ToolipsMark />");
    expect(renderToStaticMarkup(createElement(OgCard, { lang: "en" }))).toContain(TOOLIPS_MARK_PATH);
    expect(read("app/site.css")).toContain(".tl-logo__box,.tl-logo__mark{fill:var(--terminal-cyan)}");
  });
});
