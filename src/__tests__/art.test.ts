import { describe, expect, it } from "vitest";

import art from "~/lib/art.json";
import { coverFaults, drawAll } from "../../scripts/art/art.mjs";

// The isometric pictures are drawn by scripts/art/art.mjs into src/lib/art.json. The file is what the script draws
// (no hand edit), and every drawing keeps the rules it was drawn by: every line along a ground axis (30 degrees) or
// straight up, no two label chips touching, no chip over another chip's leader line, and a name for a screen reader.

const DRAWINGS = art as Record<string, string>;

describe("the pictures", () => {
  // Drawing all 32 takes a few seconds.
  it("are what scripts/art/art.mjs draws", { timeout: 60_000 }, () => {
    expect(DRAWINGS).toEqual(drawAll());
  });

  it("come in both languages, a desktop and a phone drawing each", () => {
    for (const name of ["local", "safe", "agent", "batch", "pricing", "compare", "docs", "download"]) {
      for (const key of ["en-d", "en-m", "id-d", "id-m"]) expect(DRAWINGS[`${name}-${key}`], `${name}-${key}`).toMatch(/^<svg /);
    }
  });

  it.each(Object.keys(DRAWINGS))("%s: lines on the axes, chips apart, a name, no inline style", (key) => {
    const svg = DRAWINGS[key]!;
    expect(svg).toMatch(/role="img" aria-label="[^"]{20,}"/);
    expect(svg).not.toMatch(/\sstyle=|<style/);
    const faults: string[] = [];
    for (const [tag] of svg.matchAll(/<path\b[^>]*>/g)) {
      const fill = /\bfill="([^"]*)"/.exec(tag)?.[1];
      if (fill !== undefined && fill !== "none" && !/stroke-dasharray/.test(tag)) continue;
      const d = /\bd="([^"]*)"/.exec(tag)?.[1] ?? "";
      if (/[^MLZ\d\s.,-]/.test(d)) continue;
      const pts: number[][] = [];
      for (const [, cmd, nums] of d.matchAll(/([MLZ])([^MLZ]*)/g)) {
        if (cmd === "Z") {
          if (pts.length) pts.push(pts[0]!);
          continue;
        }
        const n = nums!.trim().split(/[\s,]+/).map(Number);
        pts.push([n[0]!, n[1]!]);
      }
      for (let i = 1; i < pts.length; i++) {
        const [a, b] = [pts[i - 1]!, pts[i]!];
        if (Math.hypot(b[0]! - a[0]!, b[1]! - a[1]!) < 2) continue;
        const deg = (Math.atan2(Math.abs(b[1]! - a[1]!), Math.abs(b[0]! - a[0]!)) * 180) / Math.PI;
        if (!(Math.abs(deg - 30) < 1.5 || Math.abs(deg - 90) < 1.5)) faults.push(`${a} to ${b} at ${deg.toFixed(1)} deg`);
      }
    }
    const rects = [...svg.matchAll(/<rect x="([-\d.]+)" y="([-\d.]+)" width="([\d.]+)" height="([\d.]+)"/g)].map((m) => m.slice(1, 5).map(Number));
    for (let i = 0; i < rects.length; i++) {
      for (let j = i + 1; j < rects.length; j++) {
        const [a, b] = [rects[i]!, rects[j]!];
        const ix = Math.min(a[0]! + a[2]!, b[0]! + b[2]!) - Math.max(a[0]!, b[0]!) + 4;
        const iy = Math.min(a[1]! + a[3]!, b[1]! + b[3]!) - Math.max(a[1]!, b[1]!) + 4;
        if (ix > 0 && iy > 0) faults.push(`chips ${i} and ${j} touch`);
      }
    }
    const chips = [...svg.matchAll(/<path class="leader" d="M([-\d.]+) ([-\d.]+) L[-\d.]+ ([-\d.]+)"\/>.*?<rect x="([-\d.]+)" y="([-\d.]+)" width="([\d.]+)" height="([\d.]+)".*?>([^<]*)<\/text>/g)].map((m) => {
      const [ax, , ay, x, y, w, h] = m.slice(1, 8).map(Number);
      return { text: m[8]!, ax: ax!, ay: ay!, x: x!, y: y!, w: w!, h: h! };
    });
    expect(chips.length).toBeGreaterThan(1);
    faults.push(...coverFaults(chips));
    expect(faults).toEqual([]);
  });
});

describe("coverFaults", () => {
  // Two chips side by side; b's leader runs down from its chip at x 150 to y 200.
  const a = { text: "a", x: 0, y: 100, w: 80, h: 20, ax: 40, ay: 200 };
  const b = { text: "b", x: 110, y: 0, w: 80, h: 20, ax: 150, ay: 200 };

  it("passes chips that keep clear of each other and of each leader", () => {
    expect(coverFaults([a, b])).toEqual([]);
  });

  it("names a chip that covers the leader of another chip", () => {
    expect(coverFaults([{ ...a, w: 160 }, b])).toEqual(['chip "a" covers the leader of "b"']);
  });

  it("passes a chip that is wide enough to reach a leader but stands below its end", () => {
    expect(coverFaults([{ ...a, w: 160, y: 210 }, b])).toEqual([]);
  });

  it("names a leader that meets a rounded end of its own chip", () => {
    // radius 10: the straight bottom edge of a runs from x 10 to x 70
    expect(coverFaults([{ ...a, ax: 8 }, b])).toEqual(['the leader of "a" meets a rounded end of its chip']);
    expect(coverFaults([{ ...a, ax: 72 }, b])).toEqual(['the leader of "a" meets a rounded end of its chip']);
    expect(coverFaults([{ ...a, ax: 10 }, b])).toEqual([]);
  });

  it("names two chips that meet", () => {
    expect(coverFaults([a, { ...b, x: 70, y: 110, ax: 110 }])).toEqual(['chips "a" and "b" meet']);
  });
});
