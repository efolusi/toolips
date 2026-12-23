import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// What the site takes from Meridian by name. A Meridian release that renames or drops a token does not fail the
// build: a var() of a missing token silently drops the whole declaration. So the names the site reads are checked
// against the installed package here, with the CSS of every Meridian part the site loads.
const read = (path: string) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), "utf8");
const css = read("../app/site.css").replace(/\/\*[\s\S]*?\*\//g, "");
const meridianDir = dirname(createRequire(import.meta.url).resolve("@efolusi/meridian/package.json"));
const imported = [...read("../app/site-styles.ts").matchAll(/import "@efolusi\/meridian\/([^"]+)"/g)].map((m) => m[1]!);
const meridianCss = [
  ...readdirSync(join(meridianDir, "tokens")).filter((name) => name.endsWith(".css")).map((name) => join(meridianDir, "tokens", name)),
  ...imported.map((file) => join(meridianDir, file)),
]
  .map((file) => readFileSync(file, "utf8"))
  .join("\n");

const names = (text: string, pattern: RegExp) => new Set([...text.matchAll(pattern)].flatMap((m) => (m[1] ? [m[1]] : [])));

// Set by next/font on <html> (src/app/[lang]/layout.tsx), not by a stylesheet.
const FROM_NEXT_FONT = new Set(["--tl-font-body", "--tl-font-display", "--tl-font-mono"]);

describe("the Meridian tokens the site reads", () => {
  it("are each defined by the site or by the installed Meridian", () => {
    const own = names(css, /(--[\w-]+)\s*:/g);
    const meridian = names(meridianCss, /(--[\w-]+)\s*:/g);
    const missing = [...names(css, /var\(\s*(--[\w-]+)/g)].filter((name) => !own.has(name) && !meridian.has(name) && !FROM_NEXT_FONT.has(name));
    expect(missing).toEqual([]);
  });

  it("come with the CSS of every Meridian part the pages import", () => {
    const used = new Set<string>();
    const walk = (dir: string) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const path = join(dir, entry.name);
        if (entry.isDirectory()) {
          if (entry.name !== "__tests__") walk(path);
        } else if (/\.tsx?$/.test(entry.name)) {
          for (const m of readFileSync(path, "utf8").matchAll(/from "@efolusi\/meridian\/((?:marketing|display|data|code|forms|ai)\/\w+)\.js"/g)) used.add(m[1]!);
        }
      }
    };
    walk(fileURLToPath(new URL("..", import.meta.url)));
    const loaded = new Set(imported.map((file) => file.replace(/\.css$/, "")));
    // The error screen loads the CSS of its own parts beside it.
    const missing = [...used].filter((part) => !loaded.has(part) && part !== "data/EmptyState");
    expect(missing).toEqual([]);
  });
});

describe("the body face", () => {
  it("is set by next/font in the root layout under the name the stylesheet reads", () => {
    expect(read("../app/[lang]/layout.tsx")).toMatch(/variable: "--tl-font-body"/);
    expect(css).toMatch(/--font-sans:var\(--tl-font-body,'Figtree'\)/);
  });

  it("the heading face is the preloaded cut with swap, and Meridian's fitted fallback comes next", () => {
    const layout = read("../app/[lang]/layout.tsx");
    expect(layout).toMatch(/src: "..\/..\/..\/public\/fonts\/BricolageGrotesque-Latin.woff2"/);
    expect(layout).toMatch(/display: "swap",\s*preload: true,\s*variable: "--tl-font-display"/);
    expect(layout).not.toMatch(/display: "optional"/);
    expect(css).toMatch(/--font-display:var\(--tl-font-display,'Bricolage Grotesque'\),'Bricolage Grotesque Fallback'/);
  });

  it("the code face is the cut of JetBrains Mono, ahead of Meridian's monospace stack", () => {
    const layout = read("../app/[lang]/layout.tsx");
    expect(layout).toMatch(/src: "..\/..\/..\/public\/fonts\/JetBrainsMono-Latin.woff2"/);
    expect(layout).toMatch(/\$\{monoFont.variable\}/);
    expect(css).toMatch(/--font-mono:var\(--tl-font-mono,'JetBrains Mono'\),ui-monospace,'SF Mono',Menlo,monospace/);
  });
});

describe("page changes", () => {
  it("do not fade: Meridian's cross-fade is turned off on <html>", () => {
    expect(read("../app/[lang]/layout.tsx")).toMatch(/<html [^>]*data-page-transition="off"/);
  });
});
