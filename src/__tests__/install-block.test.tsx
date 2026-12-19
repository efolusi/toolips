import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { copyText } from "~/components/CopyButton";
import { LandingMain } from "~/components/Landing";
import { INSTALL_LINE } from "~/lib/cli";
import { dictionaries, LOCALES } from "~/lib/i18n";

// On a phone the install line was cut in the middle of its address, at `.../sgnd/t`, with no cue that
// the box scrolls. The address now breaks only after a slash, and the block has a copy button.

/** The install block of the page: the element with id="install" and what it holds. */
function installBlock(markup: string): string {
  const start = markup.indexOf('id="install"');
  expect(start).toBeGreaterThan(-1);
  return markup.slice(start, markup.indexOf("</pre>", start) + 6 + 2000);
}

/** The pieces of the install line a browser may not break: text between break points. */
function unbreakable(markup: string): string[] {
  const code = /<code>([\s\S]*?)<\/code>/.exec(markup)?.[1] ?? "";
  const first = code.split(/<span class="[a-z]+-line">/)[1] ?? "";
  return first
    .replace(/<span[^>]*aria-hidden="true"[^>]*>[^<]*<\/span>/g, "")
    .replace(/<wbr\/?>/g, "\u0000")
    .replace(/<[^>]*>/g, "")
    .split(/\u0000| /)
    .filter(Boolean);
}

describe.each(LOCALES)("the install block (%s)", (lang) => {
  const page = renderToStaticMarkup(<LandingMain locale={lang} />);
  const block = installBlock(page);

  it("lets the address break after a slash, so no piece is wider than a 320px phone", () => {
    // 28 characters of the mono face at 13px is about 220px: the box at 320px is 240px inside.
    const pieces = unbreakable(block);
    expect(pieces.join("")).toContain("raw.githubusercontent.com");
    for (const piece of pieces) expect(piece.length, piece).toBeLessThanOrEqual(28);
    // Copying the line still copies it as typed: a <wbr> adds no character.
    expect(block.replace(/<[^>]*>/g, "").replace(/&amp;/g, "&")).toContain(INSTALL_LINE);
  });

  it("has a copy button: a real button with a name in the page's language, and a polite status", () => {
    const t = dictionaries[lang];
    expect(block).toMatch(new RegExp(`<button type="button"[^>]*>[\\s\\S]*?${t.hero.copy}`));
    expect(block).toMatch(/role="status"/);
    expect(block).toMatch(/aria-live="polite"/);
    expect(block).not.toMatch(/\sonclick=/i);
  });
});

describe("copyText", () => {
  it("writes the text to the clipboard and says it was copied", async () => {
    let written = "";
    const result = await copyText(INSTALL_LINE, { writeText: async (s: string) => void (written = s) });
    expect(result).toBe("copied");
    expect(written).toBe(INSTALL_LINE);
  });

  it("says it failed when the clipboard refuses or does not exist", async () => {
    expect(await copyText("x", { writeText: async () => Promise.reject(new Error("denied")) })).toBe("failed");
    expect(await copyText("x", undefined)).toBe("failed");
  });
});
