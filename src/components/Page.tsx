// The frame of every page: the header, the one <main> the skip link jumps to, and the footer.

import type { ReactNode } from "react";

import { SiteFooter } from "~/components/SiteFooter";
import { SiteHeader } from "~/components/SiteHeader";
import { dictionaries, type Locale } from "~/lib/i18n";

/** `path` is the page's path under the language ("" for the home page), for the header's current page and the language switch. */
export function Page({ lang, path, children }: { lang: Locale; path: string; children: ReactNode }) {
  return (
    <>
      <SiteHeader lang={lang} path={path} words={dictionaries[lang].chrome} />
      <main id="main" tabIndex={-1}>
        {children}
      </main>
      <SiteFooter lang={lang} />
    </>
  );
}
