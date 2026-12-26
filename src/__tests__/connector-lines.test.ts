import { describe, expect, it } from "vitest";

import art from "~/lib/art.json";

// Design rule (Meridian DESIGN.md, joining lines): a line that joins parts runs from the first part's edge to the
// last part's edge, within 1 px, with no stub past either end. In the drawings two kinds of line join parts:
// - a leader runs from the bottom edge of its chip (a pill, so the edge curves near the ends) to the dot on its part;
// - a link (class "flow") runs between two parts on the ground and is painted before them, so each end must sit
//   inside a part painted later, which hides it to that part's edge.

const DRAWINGS = art as Record<string, string>;
const num = String.raw`(-?[\d.]+)`;
const LEADER = new RegExp(
  String.raw`<path class="leader" d="M${num} ${num} L${num} ${num}"/><circle cx="${num}" cy="${num}"[^>]*/><rect x="${num}" y="${num}" width="${num}" height="${num}" rx="${num}"`,
  "g",
);

// the y of a pill's bottom edge at x
function pillBottom(x: number, rx: number, w: number, y: number, h: number, r: number): number {
  const off = Math.min(x - rx, rx + w - x);
  return off < r ? y + h - r + Math.sqrt(r * r - (r - off) ** 2) : y + h;
}

function inPoly([px, py]: number[], poly: number[][]): boolean {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]!;
    const [xj, yj] = poly[j]!;
    if (yi! > py! !== yj! > py! && px! < ((xj! - xi!) * (py! - yi!)) / (yj! - yi!) + xi!) c = !c;
  }
  return c;
}

const points = (d: string) => [...d.matchAll(/[ML]\s*(-?[\d.]+)[\s,]+(-?[\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])]);

describe("joining lines in the drawings", () => {
  it.each(Object.keys(DRAWINGS))("%s: every leader meets its chip edge and its dot", (key) => {
    const faults: string[] = [];
    let n = 0;
    for (const m of DRAWINGS[key]!.matchAll(LEADER)) {
      const [x1, y1, x2, y2, cx, cy, rx, ry, w, h, r] = m.slice(1).map(Number) as number[];
      n++;
      const gap = y1! - pillBottom(x1!, rx!, w!, ry!, h!, r!);
      if (Math.abs(gap) > 1) faults.push(`leader at x ${x1} is ${gap.toFixed(2)} px off its chip edge`);
      const end = Math.hypot(x2! - cx!, y2! - cy!);
      if (end > 1) faults.push(`leader at x ${x1} ends ${end.toFixed(2)} px from its dot`);
    }
    expect(n, "leaders found").toBeGreaterThan(0);
    expect(faults).toEqual([]);
  });

  it.each(Object.keys(DRAWINGS))("%s: every link end is hidden inside a part", (key) => {
    const svg = DRAWINGS[key]!;
    const faults: string[] = [];
    for (const m of svg.matchAll(/<path class="flow" d="([^"]*)"/g)) {
      const after = svg.slice(m.index! + m[0].length);
      const parts = [...after.matchAll(/<path d="([MLZ\d\s.,-]+)" fill="(?!none)[^"]*"/g)].map((p) => points(p[1]!));
      const pts = points(m[1]!);
      for (const end of [pts[0]!, pts[pts.length - 1]!]) {
        if (!parts.some((poly) => inPoly(end, poly))) faults.push(`link end ${end} shows past its part`);
      }
    }
    expect(faults).toEqual([]);
  });
});
