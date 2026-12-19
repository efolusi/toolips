// The metadata every page of the site names for itself.
//
// Next replaces a page's `openGraph` and `twitter` objects as a whole instead of
// merging them with the layout's, so the layout names none of them: a page that
// gave no title or address would show the landing page's. Every page builds its
// own with socialMetadata(), and with the card of its own language.

import type { Metadata } from "next";
import { dictionaries, type Locale } from "~/lib/i18n";
import { localeAlternates, localizedPath } from "~/lib/locale-routing";

export const SITE_NAME = "Toolips";

/** Size of the social card, the one every network accepts as a large image. */
export const OG_SIZE = { width: 1200, height: 630 } as const;

/** Where each language's card is served (src/app/og/<language>.png). */
export const OG_PATHS: Record<Locale, string> = { en: "/og/en.png", id: "/og/id.png" };

function card(locale: Locale) {
  return { url: OG_PATHS[locale], ...OG_SIZE, alt: dictionaries[locale].meta.card };
}

/** Open Graph and Twitter of one page: its title, description, address and card. */
export function socialMetadata(
  locale: Locale,
  page: { path: string; title: string; description: string },
): Pick<Metadata, "openGraph" | "twitter"> {
  return {
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: dictionaries[locale].ogLocale,
      url: localizedPath(locale, page.path),
      title: page.title,
      description: page.description,
      images: [card(locale)],
    },
    twitter: {
      card: "summary_large_image",
      title: page.title,
      description: page.description,
      images: [OG_PATHS[locale]],
    },
  };
}

/** The landing page of one language. */
export function landingMetadata(locale: Locale): Metadata {
  const { title, description } = dictionaries[locale].meta;
  return {
    // Absolute: the layout template appends " · Toolips" to every other page
    // title, and the landing title already carries the brand.
    title: { absolute: title },
    description,
    alternates: localeAlternates(locale, "/"),
    ...socialMetadata(locale, { path: "/", title, description }),
  };
}

/** The privacy and terms pages. */
export function legalMetadata(locale: Locale, kind: "privacy" | "terms"): Metadata {
  const t = dictionaries[locale].legal;
  const title = kind === "privacy" ? t.privacyTitle : t.termsTitle;
  const description = kind === "privacy" ? t.privacyDescription : t.termsDescription;
  const path = `/${kind}`;
  return {
    title,
    description,
    alternates: localeAlternates(locale, path),
    ...socialMetadata(locale, { path, title: `${title} · ${SITE_NAME}`, description }),
  };
}
