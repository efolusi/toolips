/**
 * The language of the page, for the two error screens.
 *
 * An error screen is a client component that can stand outside a language's
 * pages, so it does not take the language from the route the way the pages do. It
 * reads what the browser holds, in the order the rest of the site decides: the
 * language prefix of the address, then the reader's stored choice, then the `lang`
 * of the document (the built page the middleware chose, which already followed the
 * country). Nothing known means English.
 */

import { useSyncExternalStore } from "react";
import { DEFAULT_LOCALE, isLocale, LANG_COOKIE, type Locale } from "./locales";
import { splitLocalePath } from "./locale-routing";

export function pickLocale(input: { pathname: string; cookie: string; htmlLang: string }): Locale {
  const prefix = splitLocalePath(input.pathname).locale;
  if (prefix) return prefix;
  const stored = input.cookie.split(/;\s*/).find((part) => part.startsWith(`${LANG_COOKIE}=`))?.slice(LANG_COOKIE.length + 1);
  if (isLocale(stored)) return stored;
  return isLocale(input.htmlLang) ? input.htmlLang : DEFAULT_LOCALE;
}

const noSubscription = () => () => {};
const read = () =>
  pickLocale({ pathname: location.pathname, cookie: document.cookie, htmlLang: document.documentElement.lang });

/**
 * English while the page is built on the server and while it hydrates, so both
 * agree, then the reader's language. A screen that mounts on the client after
 * the page has loaded gets the right language on its first render.
 */
export function useClientLocale(): Locale {
  return useSyncExternalStore(noSubscription, read, () => DEFAULT_LOCALE);
}
