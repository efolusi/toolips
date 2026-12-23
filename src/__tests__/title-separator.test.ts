import { describe, expect, it } from "vitest";

import { dictionaries, LOCALES } from "~/lib/i18n";
import { LEGAL_DOCS } from "~/lib/legal/pages";

// House convention: "Page · Brand", middle dot, brand last. Never a pipe.
describe("document titles", () => {
  it.each(LOCALES)("of every page end with the brand after a middle dot (%s)", (lang) => {
    const d = dictionaries[lang];
    for (const title of [d.home.title, d.tools.title, d.pricing.title, d.compare.title, d.docs.title, d.download.title, d.notFound.title]) {
      expect(title).toMatch(/ · toolips$/);
    }
    for (const doc of Object.values(LEGAL_DOCS)) expect(doc[lang].meta.title).toMatch(/ · Toolips$/);
  });

  it("never join the brand with a pipe", () => {
    expect(JSON.stringify(dictionaries)).not.toMatch(/\| ?toolips|toolips ?\|/i);
  });
});
