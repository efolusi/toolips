// The header of every page: Meridian's SiteHeader, the one header of every Efolusi site. It draws the skip link, the
// logo, four pages, the header tools from data (language, theme, GitHub, the filled Download button) and the phone menu
// at Toolips' fold (868 px, `site-header-folds/868.css` in src/app/site-styles.ts). Toolips gives only its data and
// its words.

import { SiteHeader as MeridianSiteHeader } from "@efolusi/meridian/marketing/SiteHeader.js";

import { ToolipsMark } from "~/components/ToolipsMark";
import { REPO_URL } from "~/lib/addresses";
import type { Dictionary } from "~/lib/i18n";
import { localizedPath } from "~/lib/locale-routing";
import { otherLocale, type Locale } from "~/lib/locales";

/** The pages of the header nav, in its order, by their path under the language. The Download page is the filled button. */
export const NAV_PAGES = ["", "/pricing", "/compare", "/docs"] as const;
const NAV_KEYS = { "": "home", "/pricing": "pricing", "/compare": "compare", "/docs": "docs" } as const;

/** Whether `page` of the nav is the page at `path`, or holds it (the docs pages under /docs). */
export function isCurrent(page: (typeof NAV_PAGES)[number], path: string): boolean {
  return page === path || (page !== "" && path.startsWith(`${page}/`));
}

/** `words` are the header's words in the page's language. The language button is a plain link to the same page in the
    other language (on the 404 its home page: a 404 is no page to open); the page it opens stores the choice. */
export function SiteHeader({ lang, path, words: t }: { lang: Locale; path: string; words: Dictionary["chrome"] }) {
  const other = otherLocale(lang);
  return (
    <MeridianSiteHeader
      lang={lang}
      fold={868}
      brand={
        <>
          <ToolipsMark boxed />
          Toolips
        </>
      }
      brandHref={localizedPath(lang, "/")}
      brandLabel={t.home}
      links={NAV_PAGES.map((page) => ({ label: t.nav[NAV_KEYS[page]], href: localizedPath(lang, page || "/"), current: isCurrent(page, path) }))}
      tools={{
        language: { code: other, href: localizedPath(other, path === "/not-found" ? "/" : path || "/") },
        github: REPO_URL,
        primary: { label: t.nav.download, href: localizedPath(lang, "/download") },
      }}
      labels={{ menu: t.menuOpen, close: t.menuClose, skip: t.skip, nav: t.mainNav }}
    />
  );
}
