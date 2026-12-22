import "./globals.css";
import type { Metadata } from "next";
import type { Viewport } from "next";
import localFont from "next/font/local";
import { headers } from "next/headers";
import Script from "next/script";
import type { ReactNode } from "react";
import { EFOLUSI_ADDRESS } from "~/lib/addresses";
import { DEFAULT_LOCALE, dictionaries, isLocale } from "~/lib/i18n";
import { SITE_NAME } from "~/lib/metadata";
import { SITE_URL } from "~/lib/site-url";
import { SkipLink } from "~/components/SkipLink";

// What every page shares. It names no Open Graph or Twitter object: each page
// gives its own (src/lib/metadata.ts), so a page cannot inherit the landing
// page's title or address. The description is the English one, for a page that
// gives none of its own.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_NAME, template: "%s · Toolips" },
  description: dictionaries.en.meta.description,
  applicationName: SITE_NAME,
  authors: [{ name: "Efolusi", url: EFOLUSI_ADDRESS }],
  creator: "Efolusi",
  publisher: "Efolusi",
  robots: { index: true, follow: true },
};

// The body face, preloaded. The largest text of the first screen (the lead of
// the hero) is set in it, and from Meridian's stylesheet alone the browser finds
// the file only after the CSS has arrived. next/font adds the preload link and a
// metric-matched fallback; the file is Meridian's own. The display face
// (Bricolage, about 200 KB) is not preloaded: on a slow line it would compete
// with the stylesheet for the first paint, and the heading shows in its
// metric-matched fallback until it arrives.
const bodyFont = localFont({
  src: "../../node_modules/@efolusi/meridian/assets/fonts/Figtree-Variable.woff2",
  weight: "300 900",
  style: "normal",
  display: "swap",
  variable: "--tl-font-body",
  fallback: ["system-ui", "sans-serif"],
  adjustFontFallback: "Arial",
});

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FAF9F6" },
    { media: "(prefers-color-scheme: dark)", color: "#191512" },
  ],
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  // Nonce set by middleware (production CSP). Passed to the beforeInteractive
  // theme script so it satisfies the nonce-based script-src.
  const headerList = await headers();
  const nonce = headerList.get("x-nonce") ?? undefined;
  // Set by middleware.ts, which is the only thing that knows the route. Falls
  // back to English so a document rendered outside the middleware matcher (or
  // in a unit test) still declares a language rather than none.
  const localeHeader = headerList.get("x-locale");
  const dict = dictionaries[isLocale(localeHeader) ? localeHeader : DEFAULT_LOCALE];
  const lang = dict.htmlLang;
  return (
    // suppressHydrationWarning: /theme-init.js sets data-theme on <html> before
    // hydration (FOUC prevention), so the server HTML (no data-theme) and the
    // client tree intentionally differ on this one element.
    // data-page-transition="off": Meridian fades a page change within the site;
    // toolips changes page without it, as before.
    <html lang={lang} className={bodyFont.variable} data-density="comfortable" data-page-transition="off" suppressHydrationWarning>
      <head>
        <Script src="/theme-init.js" strategy="beforeInteractive" nonce={nonce} />
      </head>
      <body>
        <SkipLink label={dict.nav.skipToContent} />
        {children}
      </body>
    </html>
  );
}
