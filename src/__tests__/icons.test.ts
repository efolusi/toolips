import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { ICONS } from "~/components/icons/IconSet";
import { EXTRA_ICONS } from "~/components/icons/names";
import { WORDS } from "~/lib/words";

// Meridian's Icon draws a name only when the site's icon set has it; a name it lacks throws while the page is
// prerendered. These tests find such a name before the build does: in the code, the words and the catalog.

const SRC = fileURLToPath(new URL("..", import.meta.url));
function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return e.name === "__tests__" ? [] : sources(p);
    return /\.tsx?$/.test(e.name) ? [p] : [];
  });
}

describe("the icon set", () => {
  it("draws every icon name written in the code", () => {
    const names = sources(SRC).flatMap((file) => [...readFileSync(file, "utf8").matchAll(/(?:<Icon name|\bicon|iconLeft|iconRight)=(?:\{icon\()?"([a-z-]+)"/g)].map((m) => m[1]!));
    expect(names.length).toBeGreaterThan(20);
    expect(names.filter((name) => !ICONS[name])).toEqual([]);
  });

  it("draws every icon a conditional name can pick", () => {
    // e.g. <Icon name={open ? "x" : "menu"} />: a name only one branch shows is missed by a string match; quoted
    // values a condition compares against (state === "done") are not names
    const picks = sources(SRC).flatMap((file) => [...readFileSync(file, "utf8").matchAll(/<Icon name=\{([^}]*)\}/g)].flatMap((m) => [...m[1]!.replace(/[!=]==\s*"[^"]*"/g, "").matchAll(/"([a-z-]+)"/g)].map((q) => q[1]!)));
    expect(picks).toContain("x");
    expect(picks.filter((name) => !ICONS[name])).toEqual([]);
  });

  it("draws every icon the words name", () => {
    const named = JSON.stringify(WORDS).match(/"icon":"([a-z-]+)"/g) ?? [];
    expect(named.length).toBeGreaterThan(5);
    for (const entry of named) expect(ICONS[entry.slice(8, -1)], entry).toBeTruthy();
  });

  it("holds the Lucide glyphs Meridian 2.18.0 lacks, each one 24 px grid glyph", () => {
    for (const name of EXTRA_ICONS) expect(ICONS[name], name).toMatch(/^<svg [^>]*viewBox="0 0 24 24"[^>]*>.+<\/svg>$/);
  });
});
