/**
 * The two languages of the site and one dictionary for each.
 *
 * The words live in src/lib/words.ts, each English sentence beside its Indonesian one. This file picks one side of
 * every pair, so `dictionaries.id.home.h1` is the Indonesian heading and both dictionaries have the same shape by
 * construction. The facts a sentence names (counts, the version, the platforms) are filled in by `say`
 * (src/lib/facts.ts), never typed into a sentence.
 */

import { type Locale } from "./locales";
import { WORDS, type Pair } from "./words";

export { DEFAULT_LOCALE, isLocale, LANG_COOKIE, LOCALES, otherLocale, resolveLocale, type Locale } from "./locales";

/** A tree of pairs with one side of every pair chosen. */
export type Localized<T> = T extends Pair<infer V> ? Widen<V> : T extends object ? { readonly [K in keyof T]: Localized<T[K]> } : T;
type Widen<V> = V extends string ? string : V extends readonly (infer E)[] ? readonly Widen<E>[] : V extends object ? { readonly [K in keyof V]: Widen<V[K]> } : V;

function isPair(value: unknown): value is Pair<unknown> {
  return typeof value === "object" && value !== null && "__pair" in value;
}

function pick<T>(tree: T, locale: Locale): Localized<T> {
  if (isPair(tree)) return tree[locale] as Localized<T>;
  if (tree && typeof tree === "object" && !Array.isArray(tree)) {
    return Object.fromEntries(Object.entries(tree).map(([key, value]) => [key, pick(value, locale)])) as Localized<T>;
  }
  return tree as Localized<T>;
}

export type Dictionary = Localized<typeof WORDS>;

export const dictionaries: Record<Locale, Dictionary> = {
  en: pick(WORDS, "en"),
  id: pick(WORDS, "id"),
};
