import { SITE_URL } from "~/lib/site-url";
import { LOCALES } from "~/lib/i18n";
import { LEGAL_PAGES, LEGAL_ROUTES } from "~/lib/legal/part";
import { localizedPath } from "~/lib/locale-routing";
import type { MetadataRoute } from "next";

/**
 * The pages that exist, one URL per language. `/` is not listed: it has no page
 * of its own and redirects to the landing page of the reader's language. Each
 * entry names the other language as an hreflang alternate, so a crawler sees a
 * set of translations rather than duplicates.
 */
export const SITEMAP_PATHS = ["/", ...LEGAL_PAGES.map((page) => LEGAL_ROUTES[page])] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  const base = SITE_URL;
  const now = new Date();
  return SITEMAP_PATHS.flatMap((path) => {
    const languages = {
      ...Object.fromEntries(LOCALES.map((l) => [l, `${base}${localizedPath(l, path)}`])),
      "x-default": `${base}${path === "/" ? "" : path}`,
    };
    return LOCALES.map((l) => ({
      url: `${base}${localizedPath(l, path)}`,
      lastModified: now,
      alternates: { languages },
    }));
  });
}
