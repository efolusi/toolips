import { describe, expect, it } from "vitest";

import { PAGE_LOCALES } from "../routes.mjs";
import { say } from "../facts";
import { dictionaries, isLocale, LOCALES, otherLocale, resolveLocale } from "../i18n";

/**
 * The failure this guards against is not a missing key: words.ts puts each sentence beside its translation, so
 * both dictionaries have the same shape by construction. It is a pair holding the same English twice, because
 * whoever added it copied the English and meant to come back; or a token no fact fills; or a long dash.
 */

/** Every leaf string in a dictionary, keyed by its dotted path. */
function leaves(value: unknown, path = ""): Array<[string, string]> {
  if (typeof value === "string") return [[path, value]];
  if (Array.isArray(value)) return value.flatMap((v, i) => leaves(v, `${path}[${i}]`));
  if (value && typeof value === "object") return Object.entries(value).flatMap(([k, v]) => leaves(v, path ? `${path}.${k}` : k));
  return [];
}

/** Words that read the same in both languages: names, commands, the licence, icons and a few loanwords. */
const SAME = /^(icon|[a-z]+\.cells\[\d+\]|.*\.flag|catalog\.findHint|chrome\.menu|footer\.legal|pricing\.free|pricing\.freeSub|docs\.exitCols\[0\]|docs\.flagCol|compare\.rows\[\d+\]\.(toolips|online)\[0\]|home\.marquee\[\d+\]|home\.mxRows\[\d+\]\.cells\[\d+\]|.*\.icon|home\.steps\[2\]\.title|home\.mxCells\.yes|tools\.cols\[0\])$/;

describe("the dictionaries", () => {
  it("exist for every language the router builds, and the build lists the same languages", () => {
    for (const locale of LOCALES) expect(dictionaries[locale], `no dictionary for ${locale}`).toBeDefined();
    expect([...PAGE_LOCALES]).toEqual([...LOCALES]);
  });

  it("have the same shape in both languages", () => {
    expect(leaves(dictionaries.id).map(([k]) => k)).toEqual(leaves(dictionaries.en).map(([k]) => k));
  });

  it("translate every sentence: almost nothing reads the same in both", () => {
    const en = new Map(leaves(dictionaries.en));
    const same = leaves(dictionaries.id).filter(([k, v]) => en.get(k) === v && !SAME.test(k) && /[a-z]{4,} [a-z]{3,}/i.test(v));
    expect(same).toEqual([]);
  });

  // `short` and `path` are filled per command page, `tag` and `commit` from the docs reference (src/lib/docs/docs.ts).
  it.each(LOCALES)("fill every token from the facts, and hold no long dash (%s)", (lang) => {
    for (const [key, text] of leaves(dictionaries[lang])) {
      const filled = say(lang, text, { a: 1, code: 404, ref: "", short: "x", path: "x", tag: "x", commit: "x" });
      expect(filled, key).not.toMatch(/\{\w+\}/);
      expect(text, key).not.toMatch(/[\u2013\u2014]/);
    }
  });

  it("declare a distinct html lang and og locale per language", () => {
    expect(dictionaries.en.htmlLang).toBe("en");
    expect(dictionaries.id.htmlLang).toBe("id");
    expect(dictionaries.en.ogLocale).not.toBe(dictionaries.id.ogLocale);
  });
});

describe("the locale helpers", () => {
  it("reject anything that is not a locale", () => {
    for (const value of ["EN", "id-ID", "", " ", "fr", undefined, null]) expect(isLocale(value as string | undefined | null)).toBe(false);
  });

  it("switch to the other language", () => {
    expect(otherLocale("en")).toBe("id");
    expect(otherLocale("id")).toBe("en");
  });

  it("take the stored choice first, then the country, then English", () => {
    expect(resolveLocale("en", "ID")).toBe("en");
    expect(resolveLocale(undefined, "ID")).toBe("id");
    expect(resolveLocale("fr", "US")).toBe("en");
    expect(resolveLocale(null, null)).toBe("en");
  });
});
