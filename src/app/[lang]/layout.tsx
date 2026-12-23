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
import { SITE_URL } from "~/lib/site-url";
import { THEME_SCRIPT } from "~/lib/theme-script";

// The display face of every heading (about 200 KB), not preloaded and with `font-display: optional`: the heading, the
// largest paint, never waits for it. A first visit on a slow line keeps Meridian's fallback for that page (Arial Bold
// fitted to the face with size-adjust and ascent and descent overrides, src/app/site.css), so nothing shifts; once the
// file is cached every page shows the face from its first frame. Measured: a preload or `swap` put the font before the
// first paint and the largest paint near 4 s on a phone.
const displayFont = localFont({
  src: "../../../node_modules/@efolusi/meridian/assets/fonts/BricolageGrotesque-Variable.woff2",
  weight: "200 800",
  style: "normal",
  display: "optional",
  preload: false,
  variable: "--tl-font-display",
  adjustFontFallback: false,
});

// The body face, preloaded: the lead of a hero can be the largest paint, and from Meridian's stylesheet alone the
// browser finds the file only after the CSS has arrived. next/font adds the preload and a metric-matched fallback; the
// file is Meridian's own.
const bodyFont = localFont({
  src: "../../../node_modules/@efolusi/meridian/assets/fonts/Figtree-Variable.woff2",
  weight: "300 900",
  style: "normal",
  display: "swap",
  variable: "--tl-font-body",
  fallback: ["system-ui", "sans-serif"],
  adjustFontFallback: "Arial",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  authors: [{ name: "PT Efolusi Dunia Teknologi", url: EFOLUSI_ADDRESS }],
  creator: "PT Efolusi Dunia Teknologi",
  publisher: "PT Efolusi Dunia Teknologi",
  robots: { index: true, follow: true },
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
    <html lang={dictionaries[lang].htmlLang} className={`${bodyFont.variable} ${displayFont.variable}`} data-density="comfortable" data-page-transition="off" suppressHydrationWarning>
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
