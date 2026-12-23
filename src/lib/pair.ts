/** One leaf of the site's words in both languages (src/lib/words.ts). */
export type Pair<T> = { readonly en: T; readonly id: T; readonly __pair: true };

/** One leaf in both languages. */
export function w<T>(en: T, id: T): Pair<T> {
  return { en, id, __pair: true };
}
