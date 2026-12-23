import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { LOCALES } from "~/lib/i18n";

import { codePoints, nameIds, woff2ToSfnt } from "../../scripts/font/woff2.mjs";
import { PAGES, readable, renderPage } from "./site-pages";

// The three faces are cuts of Bricolage Grotesque, JetBrains Mono and Figtree (scripts/font/subset.mjs). A line of
// copy with a character a cut lacks would show that one character in the fallback face, so every character of every
// page, in both languages, must be in each file, and the unicode-range the layout declares must be the range the
// script cut. Reading each file also holds it to what a browser accepts (scripts/font/woff2.mjs).
const file = (path: string) => fileURLToPath(new URL(path, import.meta.url));
const layout = readFileSync(file("../app/[lang]/layout.tsx"), "utf8");
// Each cut as `node scripts/font/subset.mjs` writes it from Meridian 2.18.0 (pinned by SHA-256), served from
// public/fonts/ beside its licence.
const FACES = [
  { name: "BricolageGrotesque", under: 45_000, sha: "e78ee06b6f164df9c65d6bb8a69cbd852b3e6b6ea32c0ea1084d7a793946d35a" },
  { name: "JetBrainsMono", under: 30_000, sha: "3c49991cb657bc09b53a70fd0a778b59253d65ece27e5272c8ed921561054070" },
  { name: "Figtree", under: 15_000, sha: "18e957b372715c00760f5793a55736af8e6540f0870100c98a0d4f1a65359783" },
].map((face) => {
  const bytes = readFileSync(file(`../../public/fonts/${face.name}-Latin.woff2`));
  const font = woff2ToSfnt(bytes);
  return { ...face, bytes, font, mapped: codePoints(font) as Set<number> };
});
const meridianFont = (name: string) => readFileSync(file(`../../node_modules/@efolusi/meridian/assets/fonts/${name}`));
const sorted = (ids: Set<number>) => [...ids].sort((a, b) => a - b);

const range = (text: string) =>
  text
    .replace(/\s/g, "")
    .split(",")
    .flatMap((part) => {
      const [from, to = from] = part.replace(/^U\+/, "").split("-") as [string, string?];
      const out: number[] = [];
      for (let c = parseInt(from, 16); c <= parseInt(to, 16); c++) out.push(c);
      return out;
    });

const entities = (text: string) =>
  text.replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16))).replace(/&#(\d+);/g, (_, dec: string) => String.fromCodePoint(Number(dec)));

describe.each(FACES)("the cut of $name", (face) => {
  it("is a small WOFF2 file a browser accepts, the one the subset script writes", () => {
    expect(face.bytes.subarray(0, 4).toString("latin1")).toBe("wOF2");
    expect(face.bytes.length).toBeLessThan(face.under);
    expect(createHash("sha256").update(face.bytes).digest("hex")).toBe(face.sha);
  });

  it("keeps every name record of the whole face, its copyright and licence among them, and is served beside the licence", () => {
    const ids = nameIds(face.font) as Set<number>;
    expect(sorted(ids)).toEqual(sorted(nameIds(woff2ToSfnt(meridianFont(`${face.name}-Variable.woff2`))) as Set<number>));
    for (const id of [0, 13, 14]) expect(ids.has(id)).toBe(true);
    expect(readFileSync(file(`../../public/fonts/OFL-${face.name}.txt`)).equals(meridianFont(`OFL-${face.name}.txt`))).toBe(true);
  });

  it("maps exactly the characters the layout's unicode-range and the subset script name", () => {
    const script = readFileSync(file("../../scripts/font/subset.mjs"), "utf8");
    const cut = range(/const CHARACTERS = "([^"]+)"/.exec(script)![1]!);
    const declared = [...layout.matchAll(/prop: "unicode-range",\s*value: "([^"]+)"/g)].map((m) => range(m[1]!));
    expect(declared).toHaveLength(3);
    for (const one of declared) expect(one).toEqual(cut);
    expect([...face.mapped].sort((a, b) => a - b)).toEqual(cut);
  });
});

describe("the three cut faces", () => {
  it("have every character of every page in English and Indonesian", { timeout: 60_000 }, async () => {
    const missing = new Set<string>();
    const check = (ch: string, where: string) => {
      for (const face of FACES) if (!face.mapped.has(ch.codePointAt(0)!)) missing.add(`${ch} (${where}, ${face.name})`);
    };
    for (const lang of LOCALES)
      for (const path of Object.keys(PAGES)) {
        const markup = await renderPage(path, lang);
        const pictures = [...markup.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]).join(" ");
        for (const ch of entities(`${readable(markup)} ${pictures}`)) if (!/\s/.test(ch)) check(ch, `${lang}${path}`);
      }
    for (const ch of readFileSync(file("../app/site.css"), "utf8").match(/content:"[^"]*"/g)!.join("")) check(ch, "site.css");
    expect([...missing]).toEqual([]);
  });
});
