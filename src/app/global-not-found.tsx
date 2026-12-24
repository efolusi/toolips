// The 404 of the URLs the middleware never sees: an unknown path under /_next/. Every other unknown URL gets the
// prerendered 404 of the reader's language (src/app/[lang]/not-found/page.tsx).
//
// The root layout sits under [lang], so no layout is above this file: it writes its own <html> and loads the
// stylesheets itself. It reads nothing from the request, so Next prerenders it, in English.

import "./site-styles";

import type { Metadata } from "next";

import { IconSet } from "~/components/icons/IconSet";
import { NotFoundView } from "~/components/NotFoundView";
import { SkipLink } from "~/components/SkipLink";
import { DEFAULT_LOCALE, dictionaries } from "~/lib/i18n";
import { releaseMarker } from "~/lib/release";
import { THEME_SCRIPT } from "~/lib/theme-script";

const t = dictionaries[DEFAULT_LOCALE];

export const metadata: Metadata = { title: t.notFound.title, description: t.notFound.lead, robots: { index: false }, other: { release: releaseMarker() } };

export default function GlobalNotFound() {
  return (
    <html lang={t.htmlLang} data-density="comfortable" data-page-transition="off" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <SkipLink label={t.chrome.skip} />
        <IconSet>
          <NotFoundView lang={DEFAULT_LOCALE} />
        </IconSet>
      </body>
    </html>
  );
}
