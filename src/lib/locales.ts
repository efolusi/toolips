// The two languages of the site. Apart from the words (src/lib/i18n.ts), so the middleware and the client
// components can name a language without carrying every sentence of the site.

export const LOCALES = ["en", "id"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";

/** The cookie that remembers a reader's choice of language. Read by src/middleware.ts at `/`, written by the page (src/components/RememberLanguage.tsx). */
export const LANG_COOKIE = "lang";

export function isLocale(value: string | undefined | null): value is Locale {
  return value === "en" || value === "id";
}

/** The other language: the one the language switch leads to. */
export function otherLocale(locale: Locale): Locale {
  return locale === "en" ? "id" : "en";
}
