// The metadata every page names for itself: its title, description, the two language versions and its social card.
//
// Next replaces a page's `openGraph` and `twitter` objects as a whole instead of merging them with the layout's, so
// the layout names none of them: every page builds its own here, with the card of its own language.

import type { Metadata } from "next";

import { say } from "~/lib/facts";
import { dictionaries, type Locale } from "~/lib/i18n";
import { localeAlternates, localizedPath } from "~/lib/locale-routing";

export const SITE_NAME = "toolips";

/** Size of the social card, the one every network accepts as a large image. */
export const OG_SIZE = { width: 1200, height: 630 } as const;

/** Where each language's card is served (src/app/og/<language>.png). */
export const OG_PATHS: Record<Locale, string> = { en: "/og/en.png", id: "/og/id.png" };

/** Open Graph and Twitter of one page: its title, description, address and card. */
export function socialMetadata(locale: Locale, page: { path: string; title: string; description: string }): Pick<Metadata, "openGraph" | "twitter"> {
  return {
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: dictionaries[locale].ogLocale,
      url: localizedPath(locale, page.path),
      title: page.title,
      description: page.description,
      images: [{ url: OG_PATHS[locale], ...OG_SIZE, alt: dictionaries[locale].home.card }],
    },
    twitter: { card: "summary_large_image", title: page.title, description: page.description, images: [OG_PATHS[locale]] },
  };
}

/** The metadata of one page: `title` already names toolips, so it is absolute. */
export function pageMetadata(locale: Locale, path: string, words: { title: string; description: string }): Metadata {
  const title = say(locale, words.title);
  const description = say(locale, words.description);
  return {
    title: { absolute: title },
    description,
    alternates: localeAlternates(locale, path),
    ...socialMetadata(locale, { path, title, description }),
  };
}
