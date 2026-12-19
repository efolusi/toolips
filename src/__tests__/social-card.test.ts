import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { GET as cardEn } from "~/app/og/en.png/route";
import { GET as cardId } from "~/app/og/id.png/route";
import { dictionaries, LOCALES } from "~/lib/i18n";
import { landingMetadata, legalMetadata, OG_PATHS, OG_SIZE, socialMetadata } from "~/lib/metadata";
import { OgCard } from "~/lib/og-card";

// The address of each card is written out here on purpose: a crawler reads it from the page,
// so a rename must be a decision and not a side effect.
const CARD = { en: "/og/en.png", id: "/og/id.png" } as const;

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
    expect(open[0]).toMatchObject({ url: CARD[lang], width: 1200, height: 630, alt: dictionaries[lang].meta.card });
    expect(String(twitter[0])).toBe(CARD[lang]);
  });

  it.each(LOCALES)("is the card of its own language on the legal pages too (%s)", (lang) => {
    for (const kind of ["privacy", "terms"] as const) {
      const meta = legalMetadata(lang, kind);
      expect([meta.openGraph?.images].flat()[0], `${lang} ${kind}`).toMatchObject({ url: CARD[lang] });
      expect(String([meta.twitter?.images].flat()[0]), `${lang} ${kind}`).toBe(CARD[lang]);
    }
  });

  it("is not the card of a page that names none: the layout names no Open Graph and no Twitter object", async () => {
    // Next replaces `openGraph` as a whole, so a layout that named a title or an address would
    // show on every page that gives none of its own.
    const layout = (await import("node:fs")).readFileSync(new URL("../app/layout.tsx", import.meta.url), "utf8");
    expect(layout).not.toMatch(/openGraph|twitter:/);
  });

  it.each(LOCALES)("says the tagline of its own language (%s)", (lang) => {
    const markup = renderToStaticMarkup(createElement(OgCard, { lang }));
    expect(markup).toContain(dictionaries[lang].meta.card);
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
    expect(dictionaries.id.meta.card).not.toBe(dictionaries.en.meta.card);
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
    expect(page.openGraph).toMatchObject({ url: "/id/privacy", title: "Kebijakan Privasi · Toolips", locale: "id_ID" });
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
    for (const kind of ["privacy", "terms"] as const) {
      expect(legalMetadata(lang, kind).alternates).toEqual({
        canonical: `/${lang}/${kind}`,
        languages: { en: `/en/${kind}`, id: `/id/${kind}`, "x-default": `/${kind}` },
      });
    }
  });

  it.each(LOCALES)("gives the landing page the title of its language, without the brand twice (%s)", (lang) => {
    const meta = landingMetadata(lang);
    expect(meta.title).toEqual({ absolute: dictionaries[lang].meta.title });
    expect(dictionaries[lang].meta.title.match(/Toolips/g)).toHaveLength(1);
  });

  it.each(LOCALES)("says in the description of a legal page that the service is not available (%s)", (lang) => {
    const t = dictionaries[lang].legal;
    const pattern = lang === "en" ? /not available/ : /tidak tersedia/;
    expect(t.privacyDescription).toMatch(pattern);
    expect(t.termsDescription).toMatch(pattern);
    expect(t.notAvailable).toMatch(pattern);
    expect(t.notAvailable).toContain("{email}");
  });
});
