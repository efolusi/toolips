import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { LegalNote } from "~/components/LegalNote";
import { CONTACT_EMAIL } from "~/lib/addresses";
import { dictionaries, LOCALES } from "~/lib/i18n";

const page = (kind: "privacy" | "terms") =>
  readFileSync(fileURLToPath(new URL(`../app/${kind}/page.tsx`, import.meta.url)), "utf8").replace(/\s+/g, " ");

describe.each(LOCALES)("the note on the legal pages (%s)", (lang) => {
  const markup = renderToStaticMarkup(<LegalNote locale={lang} />);

  it("says the hosted service is not available, in the language of the page", () => {
    const [before] = dictionaries[lang].legal.notAvailable.split("{email}");
    expect(markup.replace(/<[^>]*>/g, "")).toContain((before ?? "").trim());
    expect(markup).toContain(lang === "en" ? "is not available" : "tidak tersedia");
  });

  it("links the mailbox once, as a mailto, and leaves no token behind", () => {
    expect(markup.match(new RegExp(`href="mailto:${CONTACT_EMAIL}"`, "g"))).toHaveLength(1);
    expect(markup).not.toContain("{email}");
  });
});

describe("the legal pages", () => {
  it.each(["privacy", "terms"] as const)("open with the note, above the English text (%s)", (kind) => {
    const source = page(kind);
    expect(source.match(/<LegalNote locale=\{locale\} \/>/g)).toHaveLength(1);
    // First in <main>, before the article that holds the text.
    expect(source).toMatch(/<main id="main" tabIndex=\{-1\}> <LegalNote locale=\{locale\} \/> <article lang="en"/);
  });

  it.each(["privacy", "terms"] as const)("link nothing of the retired product (%s)", (kind) => {
    expect(page(kind)).not.toMatch(/\/pricing|\/docs|\/blog|toolips\.xyz/);
  });
});
