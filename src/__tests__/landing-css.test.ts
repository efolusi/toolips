import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// The rules that keep the command line page readable on a phone. A browser is not part of the
// unit tests, so each rule that a layout depends on is pinned here by its text.
const css = readFileSync(fileURLToPath(new URL("../app/globals.css", import.meta.url)), "utf8");

/** The body of the first rule whose selector is exactly `selector`. */
function rule(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^|\\n)${escaped} \\{([^}]*)\\}`).exec(css)?.[1] ?? "";
}

/** The text of the `@media (max-width: 640px)` blocks that follow the landing styles. */
const phone = [...css.matchAll(/@media \(max-width: 640px\) \{([\s\S]*?)\n\}/g)].map((m) => m[1]).join("\n");

describe("commands", () => {
  it("break only at a space: a word cannot break, and a long word scrolls inside its box", () => {
    expect(rule(".lp-word")).toMatch(/white-space: nowrap/);
    const code = rule(".lp-code");
    expect(code).toMatch(/overflow-x: auto/);
    expect(code).toMatch(/white-space: pre-wrap/);
    expect(code).toMatch(/overflow-wrap: normal/);
  });

  it("hang the second line under the command, not under the prompt", () => {
    // The prompt is "$ ", two characters of the mono face.
    expect(rule(".lp-line")).toMatch(/display: block/);
    expect(rule(".lp-line")).toMatch(/padding-left: 2ch/);
    expect(rule(".lp-line")).toMatch(/text-indent: -2ch/);
  });

  it("leave the prompt out of a copied command", () => {
    expect(rule(".lp-prompt")).toMatch(/user-select: none/);
  });
});

describe("buttons on a phone", () => {
  it("are as wide as their column, and the label wraps inside them", () => {
    expect(rule(".lp-actions-row")).toMatch(/flex-wrap: wrap/);
    expect(phone).toMatch(/\.lp-actions-row \{ flex-direction: column; align-items: stretch; \}/);
    const wrap = /\.lp-actions-row \.lp-pill, \.lp-band \.lp-pill \{([^}]*)\}/.exec(phone)?.[1] ?? "";
    expect(wrap).toMatch(/white-space: normal/);
    expect(wrap).toMatch(/height: auto/);
    expect(wrap).toMatch(/min-height: 52px/);
  });
});

describe("the sections", () => {
  it("stack into one column below 1020px", () => {
    const block = /@media \(max-width: 1020px\) \{\s*\.lp-row \{([\s\S]*?)\n\}/.exec(css)?.[0] ?? "";
    expect(block).toMatch(/\.lp-row \{ grid-template-columns: 1fr;/);
    expect(block).toMatch(/\.lp-points \{ grid-template-columns: 1fr;/);
    expect(block).toMatch(/\.lp-split \{ grid-template-columns: 1fr; \}/);
  });

  it("keep the accent of a heading readable on the dark band", () => {
    // #A0693C on #482818 is 2.9:1; the band uses the light accent.
    expect(css).toMatch(/\.lp-band \.lp-script \{ color: #DFB585; \}/);
  });

  it("name every class the markup of the landing page uses", () => {
    const markup = ["../components/Landing.tsx", "../components/Inline.tsx", "../components/SiteNav.tsx"]
      .map((file) => readFileSync(fileURLToPath(new URL(file, import.meta.url)), "utf8"))
      .join("\n");
    const used = new Set([...markup.matchAll(/className="([^"]+)"/g)].flatMap((m) => (m[1] ?? "").split(/\s+/)));
    const missing = [...used].filter((name) => name.startsWith("lp-") && !new RegExp(`\\.${name}\\b`).test(css));
    expect(missing).toEqual([]);
  });
});
