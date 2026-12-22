import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// What the site takes from Meridian by name. A Meridian release that renames or drops a token
// does not fail the build: a var() of a missing token silently drops the whole declaration. So the
// names the site reads are checked against the installed package here.
const read = (path: string) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), "utf8");
const css = read("../app/globals.css").replace(/\/\*[\s\S]*?\*\//g, "");
const meridianDir = dirname(createRequire(import.meta.url).resolve("@efolusi/meridian/package.json"));
const meridianTokens = readdirSync(join(meridianDir, "tokens"))
  .filter((name) => name.endsWith(".css"))
  .map((name) => readFileSync(join(meridianDir, "tokens", name), "utf8"))
  .join("\n");

const names = (text: string, pattern: RegExp) =>
  new Set([...text.matchAll(pattern)].flatMap((m) => (m[1] ? [m[1]] : [])));

// Read only by the .tlp-hub rules, which no page renders; Meridian 1.22.0 did not define them either.
const UNDEFINED_BEFORE = new Set(["--space-7", "--space-14"]);
// Set by next/font on <html> (src/app/layout.tsx), not by a stylesheet. Each var() of it carries a fallback.
const FROM_NEXT_FONT = new Set(["--tl-font-body"]);

describe("the Meridian tokens the site reads", () => {
  it("are each defined by the site or by the installed Meridian", () => {
    const own = names(css, /(--[\w-]+)\s*:/g);
    const meridian = names(meridianTokens, /(--[\w-]+)\s*:/g);
    const missing = [...names(css, /var\(\s*(--[\w-]+)/g)].filter(
      (name) => !own.has(name) && !meridian.has(name) && !UNDEFINED_BEFORE.has(name) && !FROM_NEXT_FONT.has(name),
    );
    expect(missing).toEqual([]);
  });
});

describe("the body face", () => {
  it("is set by next/font in the root layout under the name the stylesheet reads", () => {
    expect(read("../app/layout.tsx")).toMatch(/variable: "--tl-font-body"/);
    expect(css).toMatch(/--font-body:\s*var\(--tl-font-body, /);
  });
});

describe("page changes", () => {
  it("do not fade: Meridian's cross-fade is turned off on <html>", () => {
    expect(read("../app/layout.tsx")).toMatch(/<html [^>]*data-page-transition="off"/);
  });
});
