import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// Meridian DESIGN.md (meridian#579): a chip, badge or button that follows running text stands at least --space-4 (16px)
// below the text's last line box. These tests pin the site's own CSS for the pairs it owns; the browser check
// (tools/chip-gap-check.mjs in the workspace) measures the rendered gaps.
const read = (path: string) => readFileSync(fileURLToPath(new URL(`../${path}`, import.meta.url)), "utf8");
const css = read("app/site.css");
const rule = (selector: string) => {
  const at = css.indexOf(`${selector}{`);
  return at < 0 ? "" : css.slice(at, css.indexOf("}", at));
};
/** The px value of each spacing token the rules below use, from the Meridian scale. */
const SPACE: Record<string, number> = { "--space-1": 4, "--space-2": 8, "--space-3": 12, "--space-4": 16, "--space-6": 24, "--space-8": 32 };
const px = (value: string): number => {
  const token = /^var\((--space-[\d-]+)\)$/.exec(value);
  if (token) return SPACE[token[1]!] ?? Number.NaN;
  const diff = /^calc\(var\((--space-[\d-]+)\) - var\((--space-[\d-]+)\)\)$/.exec(value);
  if (diff) return (SPACE[diff[1]!] ?? Number.NaN) - (SPACE[diff[2]!] ?? Number.NaN);
  return Number.NaN;
};
const decl = (block: string, prop: string) => new RegExp(`[{;]${prop}:([^;]+)`).exec(block)?.[1] ?? "";

describe("chip spacing under running text", () => {
  it("puts an experimental badge at least 16px under the catalog row it follows (8px link padding + 8px margin)", () => {
    const badge = rule(".cat-item>a+.ef-badge");
    expect(badge).toMatch(/display:flex/);
    const link = rule(".cat-item a,.cat-row");
    expect(px(decl(link, "padding")) + px(decl(badge, "margin-block-start"))).toBeGreaterThanOrEqual(16);
  });

  it("keeps the experimental badge a block under the link, so no line strut adds to the gap", () => {
    const catalog = read("components/Catalog.tsx");
    expect(catalog).toMatch(/<\/a>\s*\{experimental\.includes\(tool\.cmd!\) \? \(\s*<Badge variant="warning"/);
  });

  it("puts a soon badge that wraps at least 16px under its name (4px row padding + 12px row gap)", () => {
    const soon = rule(".cat-soon");
    const [row] = decl(soon, "gap").split(" var(");
    expect(px(decl(rule(".cat-soon .cat-row"), "padding-block")) + px(row!)).toBeGreaterThanOrEqual(16);
  });

  it("keeps the FAQ button at least 16px under the section lede", () => {
    expect(px(decl(rule(".faq-split>div:first-child"), "gap"))).toBeGreaterThanOrEqual(16);
  });

  it("keeps the closing buttons at least 16px under a section lede", () => {
    expect(px(decl(rule(".close-actions"), "margin-top"))).toBeGreaterThanOrEqual(16);
  });

  it("puts the docs experimental line at least 16px under the lead (12px margin + 4px padding, badge at the line top)", () => {
    const lead = px(decl(rule(".docs-article p"), "margin").split(" ")[2] ?? "");
    expect(lead + px(decl(rule(".docs-article .docs-lead+.docs-exp"), "padding-block-start"))).toBeGreaterThanOrEqual(16);
    expect(rule(".docs-exp .ef-badge")).toMatch(/vertical-align:top/);
  });
});
