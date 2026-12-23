import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { dictionaries } from "~/lib/i18n";

const read = (path: string) => readFileSync(fileURLToPath(new URL(`../${path}`, import.meta.url)), "utf8");
const css = read("app/site.css");
/** The declarations of the first rule whose selector is exactly `selector`. */
const rule = (selector: string) => {
  const at = css.indexOf(`${selector}{`);
  return at < 0 ? "" : css.slice(at, css.indexOf("}", at));
};

describe("skip link", () => {
  it("is the first element in <body> and targets #main", () => {
    expect(read("app/[lang]/layout.tsx")).toMatch(/<body>\s*<SkipLink label=\{dictionaries\[lang\]\.chrome\.skip\} \/>/);
    expect(read("components/SkipLink.tsx")).toMatch(/className="tl-skip" href="#main"/);
  });

  it("is labelled in both languages", () => {
    expect(dictionaries.en.chrome.skip).toBe("Skip to content");
    expect(dictionaries.id.chrome.skip).toBe("Lewati ke konten");
  });

  it("stays in the focus order while hidden, is 44 px tall, and paints above the sticky header", () => {
    const skip = rule(".tl-skip");
    expect(skip).toMatch(/transform:translateY\(-200%\)/);
    expect(skip).toMatch(/z-index:var\(--z-tooltip\)/);
    expect(skip).toMatch(/min-height:var\(--tap-min\)/);
    expect(skip).not.toMatch(/display:none|visibility:hidden/);
    expect(css).toContain(".tl-skip:focus-visible{transform:none}");
  });

  it("lands on one focusable <main id=\"main\"> on every page", () => {
    expect(read("components/Page.tsx")).toMatch(/<main id="main" tabIndex=\{-1\}>/);
    expect(read("app/[lang]/error.tsx")).toMatch(/<main id="main" tabIndex=\{-1\}/);
  });
});

describe("touch targets on a phone", () => {
  it("give the copy button of the install line 44 px", () => {
    expect(css).toMatch(/@media \(max-width:760px\)\{\.ef-copyfield__box\{height:auto;min-height:var\(--tap-min\)\}\.ef-copyfield \.ef-iconbtn\{min-width:var\(--tap-min\);min-height:var\(--tap-min\)\}\}/);
  });

  it("give the header buttons, the chips, the catalog rows and the footer links 44 px", () => {
    expect(css).toMatch(/@media \(pointer:coarse\),\(max-width:760px\)\{\.icon-btn,\.lang-btn,\.menu-btn\{min-width:var\(--tap-min\);height:var\(--tap-min\)\}\}/);
    expect(css).toMatch(/\.cat-chip\{min-height:var\(--tap-min\)\}/);
    expect(rule(".cat-item a,.cat-row")).toMatch(/min-height:var\(--tap-min\)/);
    expect(css).toMatch(/@media \(max-width:760px\)\{\.foot-col a\{min-height:var\(--tap-min\)\}\}/);
  });
});

describe("the side list of a legal page", () => {
  it("has the same padding on every row, and rounded corners on all four in hover and when current", () => {
    const row = rule(".legal-toc a");
    expect(row).toMatch(/padding:var\(--space-2\) var\(--space-3\)/);
    expect(row).toMatch(/border-radius:var\(--radius-sm\)/);
    expect(rule(".legal-toc p")).toMatch(/padding:var\(--space-2\) var\(--space-3\)/);
    expect(css).toMatch(/\.legal-toc a\[aria-current="true"\]\{background:var\(--accent-subtle\)/);
    expect(css).toMatch(/@media \(hover:hover\)\{\.legal-toc a:hover\{background:var\(--surface-sunken\)/);
    // No rule rounds only some corners of a row.
    expect(css).not.toMatch(/\.legal-toc[^{]*\{[^}]*border-(?:top|bottom|start|end)-(?:left|right|start|end)-radius/);
  });
});
