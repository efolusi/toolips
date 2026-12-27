import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// No page scrolls sideways: on every full page at 320, 390 and 430 px, menu closed and open, the page's scrollWidth
// equals its clientWidth (browser measurement: the walk's width check). Seen at 320 px on the home page: the install
// column took the width of the install link's unwrapped text and ran 2 to 21 px past the screen.
const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "");
const css = strip(readFileSync(fileURLToPath(new URL("../app/site.css", import.meta.url)), "utf8"));

describe("no sideways scroll", () => {
  it("keeps the install column inside the screen", () => {
    expect(css).toMatch(/\n\.install-block\{display:grid;grid-template-columns:minmax\(0,1fr\);/);
    expect(css).toMatch(/\n\.install-block>\.ef-btn\{max-width:100%;height:auto;min-height:var\(--tap-min\);padding-block:var\(--space-2\);white-space:normal;/);
  });
});
