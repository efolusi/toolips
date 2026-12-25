import { SITE_URL } from "~/lib/site-url";
import { LOCALES } from "~/lib/i18n";
import { docsPages } from "~/lib/docs/docs";
import { LEGAL_DOCS } from "~/lib/legal/pages";
import { localizedPath } from "~/lib/locale-routing";
import type { MetadataRoute } from "next";

/** The day the content of the product pages last changed (the build of the round-2 design). */
export const PAGES_UPDATED = "2026-12-24";

/**
 * The pages that exist, one URL per language, each with the day its content last changed: the product pages from
 * PAGES_UPDATED, a legal page from the later of its base text and its toolips part, a docs page from its content
 * (the guides' date, or the date of the release the reference was made from). `/` is not listed: it has no page
 * of its own and redirects to the reader's language. The 404 is no page to list. Each entry names the other language
 * and the language chooser as alternates, so a crawler sees a set of translations rather than duplicates.
 */
export const SITEMAP_PAGES: readonly { path: string; updated: string }[] = [
  ...["/", "/tools", "/pricing", "/compare", "/docs", "/download"].map((path) => ({ path, updated: PAGES_UPDATED })),
  ...(["terms", "privacy", "data-deletion"] as const).map((page) => ({ path: `/${page}`, updated: LEGAL_DOCS[page].en.updated })),
  ...docsPages("en").map((page) => ({ path: `/docs/${page.slug}`, updated: page.updated })),
];

export default function sitemap(): MetadataRoute.Sitemap {
  const base = SITE_URL;
  return SITEMAP_PAGES.flatMap(({ path, updated }) => {
    const languages = {
      ...Object.fromEntries(LOCALES.map((l) => [l, `${base}${localizedPath(l, path)}`])),
      "x-default": `${base}${path === "/" ? "" : path}`,
    };
    return LOCALES.map((l) => ({ url: `${base}${localizedPath(l, path)}`, lastModified: updated, alternates: { languages } }));
  });
}
