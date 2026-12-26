import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// Meridian DESIGN.md (meridian#579): a chip, badge or button that follows running text stands --space-4 (16px)
// below the text's last line box. These tests pin the site's own CSS for the pairs it owns; the browser check
// (tools/chip-gap-check.mjs in the workspace) measures the rendered gaps.
const read = (path: string) => readFileSync(fileURLToPath(new URL(`../${path}`, import.meta.url)), "utf8");
const css = read("app/site.css");
const rule = (selector: string) => {
  const at = css.indexOf(`${selector}{`);
  return at < 0 ? "" : css.slice(at, css.indexOf("}", at));
};
/** The px value of each spacing token the rules below use, from the Meridian scale. */
const SPACE: Record<string, number> = { "--space-1": 4, "--space-2": 8, "--space-3": 12, "--space-4": 16 };
const px = (value: string): number => {
  const token = /^var\((--space-[\d-]+)\)$/.exec(value);
  if (token) return SPACE[token[1]!] ?? Number.NaN;
  const diff = /^calc\(var\((--space-[\d-]+)\) - var\((--space-[\d-]+)\)\)$/.exec(value);
  if (diff) return (SPACE[diff[1]!] ?? Number.NaN) - (SPACE[diff[2]!] ?? Number.NaN);
  return Number.NaN;
};
const decl = (block: string, prop: string) => new RegExp(`[{;]${prop}:([^;]+)`).exec(block)?.[1] ?? "";

describe("chip spacing under running text", () => {
  it("puts an experimental badge 16px under the catalog row it follows (8px link padding + 8px margin)", () => {
    const badge = rule(".cat-item>a+.ef-badge");
    expect(badge).toMatch(/display:flex/);
    const link = rule(".cat-item a,.cat-row");
    expect(px(decl(link, "padding"))).toBe(8);
    expect(px(decl(link, "padding")) + px(decl(badge, "margin-block-start"))).toBe(16);
  });

  it("keeps the experimental badge a block under the link, so no line strut adds to the gap", () => {
    const catalog = read("components/Catalog.tsx");
    expect(catalog).toMatch(/<\/a>\s*\{experimental\.includes\(tool\.cmd!\) \? \(\s*<Badge variant="warning"/);
  });

  it("puts a soon badge that wraps 16px under its name (4px row padding + 12px row gap)", () => {
    const soon = rule(".cat-soon");
    const [row] = decl(soon, "gap").split(" var(");
    expect(px(row!)).toBe(12);
    expect(px(decl(rule(".cat-soon .cat-row"), "padding-block")) + px(row!)).toBe(16);
  });
});
