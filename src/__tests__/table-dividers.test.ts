import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// The design rule for tables (efolusi/meridian#580): a row divider runs the full row, and where the row is tinted
// (the matrices tint the row under the pointer with --accent-subtle) it is drawn, never dropped, at the same place and
// thickness: a quiet line whose contrast on the tint is at least the plain divider's on a plain cell, and not much more. Browser measurement: tools/table-divider-check.mjs in the notes workspace.

const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "");
const css = strip(readFileSync(fileURLToPath(new URL("../app/site.css", import.meta.url)), "utf8"));
const require = createRequire(import.meta.url);
const colors = strip(readFileSync(require.resolve("@efolusi/meridian/tokens/colors.css"), "utf8"));

describe("the dividers of the site's tables", () => {
  it("every cell of a matrix row and of its header carries the 1px divider, and only the last body row drops it", () => {
    expect(css).toContain(".mx .ef-table th,.mx .ef-table td{padding:var(--space-4) var(--space-5);vertical-align:middle;font-size:var(--text-md);border-bottom:1px solid var(--border-default)}");
    // only the last body row: a thead's one row is also tr:last-child, and the line under the header must stay
    expect(css).toContain(".mx .ef-table tbody tr:last-child>*{border-bottom:0}");
    expect(css).not.toMatch(/\.mx \.ef-table tr:last-child/);
  });

  it("a tinted row keeps its divider in every cell, recoloured for the tint and not moved", () => {
    const rule = css.match(/@media \(hover:hover\)\{\.mx-rows \.ef-table tbody tr:hover>\*\{([^}]*)\}\}/);
    expect(rule?.[1]).toBe("background:var(--accent-subtle);border-bottom-color:var(--accent-subtle-border)");
  });

  it("on a phone a stacked row carries one divider, and the reset of its cells beats the matrix rule", () => {
    const phone = [...css.matchAll(/@media \(max-width:760px\)\{([\s\S]*?)\n\}/g)].map((m) => m[1]!).find((block) => block.includes(".stack-table thead")) ?? "";
    expect(phone).toContain(".stack-table tr{display:grid;padding:var(--space-3) 0;border-bottom:1px solid var(--border-default)}");
    // .mx .ef-table td is 0,2,1; the reset must be at least as specific and come later to win.
    expect(phone).toContain(".mx .stack-table :is(td,th){border:0;");
    expect(css.indexOf(".mx .stack-table :is(td,th)")).toBeGreaterThan(css.indexOf(".mx .ef-table th,.mx .ef-table td{"));
  });

  it("a legal table's cells all carry the divider", () => {
    expect(css).toContain(".prose th,.prose td{text-align:start;vertical-align:top;padding:var(--space-3) var(--space-4);border-bottom:1px solid var(--border-default)}");
  });
});

// WCAG relative luminance, and color-mix(in oklab) as the browser computes it.
const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const gam = (c: number) => Math.min(1, Math.max(0, c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055));
const toLab = (rgb: number[]) => {
  const [r, g, b] = rgb.map(lin) as [number, number, number];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
};
const fromLab = ([L, a, b]: number[]) => {
  const l = (L! + 0.3963377774 * a! + 0.2158037573 * b!) ** 3;
  const m = (L! - 0.1055613458 * a! - 0.0638541728 * b!) ** 3;
  const s = (L! - 0.0894841775 * a! - 1.291485548 * b!) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map(gam);
};
const mix = (a: number[], p: number, b: number[]) => {
  const A = toLab(a);
  const B = toLab(b);
  return fromLab(A.map((v, i) => v * p + B[i]! * (1 - p)));
};
const lum = (c: number[]) => {
  const [r, g, b] = c.map(lin) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: number[], b: number[]) => {
  const [x, y] = [lum(a), lum(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

// Meridian's light block comes first in colors.css, its dark block second; the site mixes the tint from them.
const token = (name: string, nth: number) => [...colors.matchAll(new RegExp(`--${name}:\\s*(#[0-9A-Fa-f]{6})`, "g"))][nth]![1]!;
const share = (name: string, nth: number) =>
  Number([...css.matchAll(new RegExp(`--${name}:color-mix\\(in oklab,var\\(--tl-teal\\) (\\d+)%,var\\(--surface-card\\)\\)`, "g"))][nth]![1]) / 100;

describe.each([
  ["light", 0],
  ["dark", 1],
] as const)("the divider of a tinted row in %s", (_theme, nth) => {
  it("reads at least as well on the tint as the plain divider on a plain cell, and is not much heavier", () => {
    const teal = hex(token("terminal-cyan", nth));
    const card = hex(token("surface-card", nth));
    const tint = mix(teal, share("accent-subtle", nth), card);
    const line = mix(teal, share("accent-subtle-border", nth), card);
    const plain = ratio(hex(token("border-default", nth)), card);
    expect(css).toContain("--tl-teal:var(--terminal-cyan)");
    expect(ratio(line, tint)).toBeGreaterThanOrEqual(plain);
    expect(ratio(line, tint)).toBeLessThanOrEqual(plain * 1.5);
  });
});
