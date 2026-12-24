// The frame of every page: the header, the one <main> the skip link jumps to, the footer, and the page's structured
// data (src/lib/structured-data.ts) in the served HTML, so a reader that runs no script still finds it.

import type { ReactNode } from "react";

import { SiteFooter } from "~/components/SiteFooter";
import { SiteHeader } from "~/components/SiteHeader";
import { dictionaries, type Locale } from "~/lib/i18n";
import { jsonLdText, structuredData } from "~/lib/structured-data";

/** `path` is the page's path under the language ("" for the home page), for the header's current page and the language switch. */
export function Page({ lang, path, children }: { lang: Locale; path: string; children: ReactNode }) {
  const data = structuredData(lang, path);
  return (
    <>
      <SiteHeader lang={lang} path={path} words={dictionaries[lang].chrome} />
      <main id="main" tabIndex={-1}>
        {children}
      </main>
      <SiteFooter lang={lang} />
      {/* A data block the browser never runs: the CSP's script-src does not apply to it (scripts/csp-hashes.mjs). */}
      {data ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdText(data) }} /> : null}
    </>
  );
}
