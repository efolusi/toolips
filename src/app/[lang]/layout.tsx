// The root layout of every page, once per language: /en and /id are built at build time, so every page under them is
// prerendered and served as built (scripts/prerendered.mjs checks it after `next build`).
//
// Nothing here reads the request: the language comes from the address. The one inline script sets the theme before
// the first paint (src/lib/theme-script.ts); the CSP allows it by hash.

import "../site-styles";

import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { IconSet } from "~/components/icons/IconSet";
import { SkipLink } from "~/components/SkipLink";
import { EFOLUSI_ADDRESS } from "~/lib/addresses";
import { dictionaries, isLocale, LOCALES } from "~/lib/i18n";
import { SITE_NAME } from "~/lib/metadata";
import { releaseMarker } from "~/lib/release";
import { SITE_URL } from "~/lib/site-url";
import { THEME_SCRIPT } from "~/lib/theme-script";

// The display face of every heading: a 41 KB cut of Meridian's Bricolage Grotesque with the characters and weights
// the pages use (scripts/font/subset.mjs), preloaded with `font-display: swap`. The face is the approved look, so it
// is not left out on a first visit; a character outside the cut (unicode-range) falls to the next face. Until the file
// arrives the heading shows Meridian's fallback, Arial Bold fitted to the face with size-adjust and ascent, descent and
// line-gap overrides (src/app/site.css names it next), so the swap moves nothing.
const displayFont = localFont({
  src: "../../../public/fonts/BricolageGrotesque-Latin.woff2",
  weight: "560 700",
  style: "normal",
  display: "swap",
  preload: true,
  variable: "--tl-font-display",
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value: "U+0020-007E, U+00A0, U+00A9, U+00B7, U+2013-2014, U+2018-2019, U+201C-201D, U+2022, U+2026, U+2192",
    },
  ],
});

// The code face of the commands and the terminals: a 26 KB cut of Meridian's JetBrains Mono (scripts/font/subset.mjs)
// instead of its 70 KB file. Not preloaded: the heading and the lead come first; until it arrives the commands show the
// system's monospace face, which has the same advance, so the swap moves nothing.
const monoFont = localFont({
  src: "../../../public/fonts/JetBrainsMono-Latin.woff2",
  weight: "400 700",
  style: "normal",
  display: "swap",
  preload: false,
  variable: "--tl-font-mono",
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value: "U+0020-007E, U+00A0, U+00A9, U+00B7, U+2013-2014, U+2018-2019, U+201C-201D, U+2022, U+2026, U+2192",
    },
  ],
});

// The body face, preloaded: the lead of a hero can be the largest paint, and from Meridian's stylesheet alone the
// browser finds the file only after the CSS has arrived. A 13 KB cut of Meridian's Figtree (scripts/font/subset.mjs)
// with its whole weight axis; next/font adds the preload and a fallback fitted to it.
const bodyFont = localFont({
  src: "../../../public/fonts/Figtree-Latin.woff2",
  weight: "300 900",
  style: "normal",
  display: "swap",
  variable: "--tl-font-body",
  fallback: ["system-ui", "sans-serif"],
  adjustFontFallback: "Arial",
  declarations: [
    {
      prop: "unicode-range",
      value: "U+0020-007E, U+00A0, U+00A9, U+00B7, U+2013-2014, U+2018-2019, U+201C-201D, U+2022, U+2026, U+2192",
    },
  ],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  authors: [{ name: "PT Efolusi Dunia Teknologi", url: EFOLUSI_ADDRESS }],
  creator: "PT Efolusi Dunia Teknologi",
  publisher: "PT Efolusi Dunia Teknologi",
  robots: { index: true, follow: true },
  // <meta name="release" content="<commit>">: the build a page is of, the same commit GET /healthz names. The check
  // after a deploy reads it off every page (scripts/check-live-pages.mjs).
  other: { release: releaseMarker() },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FAF9F6" },
    { media: "(prefers-color-scheme: dark)", color: "#191512" },
  ],
};

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export default async function LangLayout({ children, params }: { children: ReactNode; params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  // Only the two languages exist. The middleware never sends another one here; a direct request still gets a 404.
  if (!isLocale(lang)) notFound();
  return (
    // suppressHydrationWarning: the theme script sets data-theme and two classes on <html> before React hydrates.
    // data-page-transition="off": Meridian fades a page change within a site; toolips changes page without it.
    <html lang={dictionaries[lang].htmlLang} className={`${bodyFont.variable} ${displayFont.variable} ${monoFont.variable}`} data-density="comfortable" data-page-transition="off" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <SkipLink label={dictionaries[lang].chrome.skip} />
        <IconSet>{children}</IconSet>
      </body>
    </html>
  );
}
