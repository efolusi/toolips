import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { describe, expect, it } from "vitest";

import manifest from "~/app/manifest";
import { BOX, TOOLIPS_MARK_PATH } from "~/components/ToolipsMark";
import { OgCard } from "~/lib/og-card";

// The toolips logo and favicon files of efolusi/efolusi brand/logos at commit 2c55a3e, copied byte for byte: the
// SHA-256 of each copy is the source's. The header, the footer and the share picture draw the mark inline (so its
// colours follow the page's theme); their drawing is held to these files.
const file = (path: string) => fileURLToPath(new URL(path, import.meta.url));
const bytes = (path: string) => readFileSync(file(path));
const sha = (path: string) => createHash("sha256").update(bytes(path)).digest("hex");

const COPIES: [string, string, string][] = [
  ["../brand/toolips-light.svg", "toolips-light.svg", "d66c1e361cacfaa92ad70945829a085c931eeb7c4656f4eea3bc3be66afd9600"],
  ["../brand/toolips-dark.svg", "toolips-dark.svg", "a6de7e4145a36ab5da425c0a6e391fe45a02d5164ce5475756be00f78c8bb8f6"],
  ["../brand/toolips-box-light.svg", "toolips-box-light.svg", "8c985ec58896be942a6500ed3b9124694a33d41bd2631d78163ad8523618ab44"],
  ["../brand/toolips-box-dark.svg", "toolips-box-dark.svg", "3b8b74133259f7bee1ac717142c247802e3d3ac884b6d8fe47ddace2fd20021b"],
  ["../brand/forms.json", "forms.json", "a4589aab1bb68ad7e6fcc8827cde0747808a94ee32acadd5a904b50b9f0d3ab7"],
  ["../app/icon.svg", "favicons/toolips/icon.svg", "e4e141facd903763ddaef9ff0f36b151f27d3661564fd3ee012324f045c555c0"],
  ["../app/favicon.ico", "favicons/toolips/favicon.ico", "3ac0377d0b6d0917e6049725f8e7f0df0d5abde0b4f50ab0891ea65017f2cbcc"],
  ["../app/apple-icon.png", "favicons/toolips/apple-touch-icon.png", "0b17d011e79b9585529b892fdd6579095df19346d3b9afd51818ef0ef8c239fb"],
  ["../../public/icon-192.png", "favicons/toolips/icon-192.png", "7fdd018295549b246f9e0505a478d959ac9e4c0a38ef2970bac54fd8ee2d8ab5"],
  ["../../public/icon-512.png", "favicons/toolips/icon-512.png", "4934437738f7d375b16c0ace9e3241299b09e2e617013e1bf6874fa28addf2a4"],
  ["../../public/icon-maskable-512.png", "favicons/toolips/icon-maskable-512.png", "fde3fd53003b7eaf05027bb1a6238a364ab884605f8ad08c31c7eafee1e47e20"],
];

const pathOf = (svg: string) => [...svg.matchAll(/<path [^>]*d="([^"]+)"/g)].map((m) => m[1]!);
const numbers = (d: string) => (d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);

const forms = JSON.parse(bytes("../brand/forms.json").toString()) as {
  radius: number;
  scale: { default: number };
  colours: { toolips: { mark: [string, string]; box: [[string, string], [string, string]] } };
};
const meridianToken = (name: string, theme: "light" | "dark") => {
  const tokens = readFileSync(file("../../node_modules/@efolusi/meridian/tokens/colors.css"), "utf8");
  const scope = theme === "light" ? tokens : tokens.slice(tokens.indexOf('[data-theme="dark"]'));
  return new RegExp(`--${name}:\\s*(#[0-9A-Fa-f]{6})`).exec(scope)?.[1]?.toUpperCase();
};

describe("the toolips logo files", () => {
  it.each(COPIES)("%s is brand/logos/%s at 2c55a3e, byte for byte", (copy, _source, hash) => {
    expect(sha(copy)).toBe(hash);
  });

  it("draws the bare mark with the path of toolips-light.svg and toolips-dark.svg", () => {
    expect(pathOf(bytes("../brand/toolips-light.svg").toString())).toEqual([TOOLIPS_MARK_PATH]);
    expect(pathOf(bytes("../brand/toolips-dark.svg").toString())).toEqual([TOOLIPS_MARK_PATH]);
  });

  it("draws the box as forms.json sets it, so the boxed mark lands on the path of toolips-box-light.svg", () => {
    expect(BOX).toEqual({ radius: 64 * forms.radius, scale: forms.scale.default, offset: (64 * (1 - forms.scale.default)) / 2 });
    const boxed = pathOf(bytes("../brand/toolips-box-light.svg").toString());
    const drawn = numbers(TOOLIPS_MARK_PATH).map((n) => BOX.offset + n * BOX.scale);
    const official = numbers(boxed[1]!);
    expect(official).toHaveLength(drawn.length);
    official.forEach((n, i) => expect(Math.abs(n - drawn[i]!)).toBeLessThan(0.01));
  });

  it("takes the colours of forms.json, which are Meridian's tokens of each theme", () => {
    expect(forms.colours.toolips.mark).toEqual(["#0A7686", "#4FD1E0"]);
    expect(forms.colours.toolips.box).toEqual([["#0A7686", "{sand.25}"], ["#4FD1E0", "#1C1814"]]);
    const css = readFileSync(file("../app/site.css"), "utf8");
    expect(css).toContain(".tl-logo__box,.tl-logo__mark{fill:var(--terminal-cyan)}");
    expect(meridianToken("terminal-cyan", "light")).toBe("#0A7686");
    expect(meridianToken("terminal-cyan", "dark")).toBe("#4FD1E0");
    expect(meridianToken("sand-25", "light")).toBe("#FCFBF9");
    expect(meridianToken("surface-page", "dark")).toBe("#1C1814");
  });

  it("puts the boxed mark in the header and the share picture, the bare one in the footer", () => {
    expect(readFileSync(file("../components/SiteHeader.tsx"), "utf8")).toContain("<ToolipsMark boxed />");
    expect(readFileSync(file("../components/SiteFooter.tsx"), "utf8")).toContain("<ToolipsMark />");
    const card = renderToStaticMarkup(createElement(OgCard, { lang: "en" }));
    expect(card).toContain(TOOLIPS_MARK_PATH);
    expect(card).toContain('fill="#0A7686"');
    expect(card).toContain('fill="#FCFBF9"');
  });

  it("lists the manifest icons: two for any purpose and one maskable, each a file of public/", () => {
    const icons = manifest().icons ?? [];
    expect(icons.map((i) => [i.src, i.sizes, i.purpose])).toEqual([
      ["/icon-192.png", "192x192", "any"],
      ["/icon-512.png", "512x512", "any"],
      ["/icon-maskable-512.png", "512x512", "maskable"],
    ]);
    for (const icon of icons) expect(bytes(`../../public${icon.src}`).subarray(1, 4).toString()).toBe("PNG");
  });
});
