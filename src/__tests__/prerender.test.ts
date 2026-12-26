import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";

import { STATIC_SCRIPT_HASHES } from "~/lib/script-hashes.js";
import { docsSlugs } from "~/lib/docs/slugs.mjs";
import { pagePaths, prerenderedUrls } from "~/lib/page-paths.mjs";
import { THEME_SCRIPT } from "~/lib/theme-script";
import { builtPages, fillMiddleware, hashSource, inlineScripts, pageHashes, pageSources, PLACEHOLDER } from "../../scripts/csp-hashes.mjs";
import { missingPages } from "../../scripts/prerendered.mjs";

// Every page is prerendered at build time and served as built: no page renders per request (each render costs the
// Worker CPU), and the CSP allows each page's inline scripts by hash, never by 'unsafe-inline'. These tests keep it
// so: nothing a page renders reads the request, the build checks that each page came out static
// (scripts/prerendered.mjs), and the deploy writes each page's hashes into the built middleware
// (scripts/csp-hashes.mjs).

const SRC = fileURLToPath(new URL("..", import.meta.url));
const APP = join(SRC, "app");
const read = (path: string) => readFileSync(join(SRC, path), "utf8");

/** Every source file a page renders from: the [lang] tree, the global 404, the components and the libraries. */
function renderPathFiles(): string[] {
  const files = ["app/global-not-found.tsx"];
  const walk = (dir: string) => {
    for (const entry of readdirSync(join(SRC, dir), { withFileTypes: true })) {
      const path = `${dir}/${entry.name}`;
      if (entry.isDirectory()) {
        if (entry.name !== "__tests__") walk(path);
      } else if (/\.(m?js|tsx?)$/.test(entry.name)) files.push(path);
    }
  };
  for (const dir of ["app/[lang]", "components", "lib"]) walk(dir);
  return files;
}

describe("every page renders at build time", () => {
  it("no file a page renders from reads the request headers or cookies, or asks for a request", () => {
    const readers = renderPathFiles().filter((file) => /from ["']next\/headers["']|\bconnection\(\)|\bcookies\(\)|\bheaders\(\)/.test(read(file)));
    expect(readers).toEqual([]);
  });

  it("the root layout builds both languages, so every page under it is built in both", () => {
    expect(read("app/[lang]/layout.tsx")).toMatch(/export function generateStaticParams\(\) \{\s*return LOCALES\.map\(\(lang\) => \(\{ lang \}\)\);\s*\}/);
  });

  it("the build expects 9 pages, the 404 and every docs page, in both languages", () => {
    const docs = docsSlugs().map((slug) => `/docs/${slug}`);
    expect(pagePaths(APP)).toEqual(["", "/compare", "/data-deletion", "/docs", ...docs, "/download", "/not-found", "/pricing", "/privacy", "/terms", "/tools"].sort());
    const urls = prerenderedUrls(APP);
    expect(urls).toHaveLength((10 + docs.length) * 2);
    for (const url of ["/en", "/id", "/en/tools", "/id/not-found", "/en/docs/install", "/id/docs/document-pdf-merge"]) expect(urls).toContain(url);
  });

  it("the docs route builds every slug and no other", () => {
    const route = read("app/[lang]/docs/[slug]/page.tsx");
    expect(route).toContain("export const dynamicParams = false;");
    expect(route).toMatch(/export function generateStaticParams\(\) \{\s*return docsSlugs\(\)\.map\(\(slug\) => \(\{ slug \}\)\);\s*\}/);
  });
});

describe("scripts/prerendered.mjs", () => {
  it("names every expected page the build did not prerender", () => {
    const manifest = { routes: { "/en": {}, "/id": {}, "/en/tools": {} } };
    expect(missingPages(["/en", "/id", "/en/tools", "/id/tools"], manifest)).toEqual(["/id/tools"]);
    expect(missingPages(["/en"], manifest)).toEqual([]);
  });
});

describe("the site's own inline script", () => {
  it("is named in STATIC_SCRIPT_HASHES by its exact text, for the pages rendered per request", () => {
    expect(STATIC_SCRIPT_HASHES).toEqual([`'sha256-${createHash("sha256").update(THEME_SCRIPT, "utf8").digest("base64")}'`]);
  });

  it("is the one inline script the root layout and the global 404 write", () => {
    for (const file of ["app/[lang]/layout.tsx", "app/global-not-found.tsx"]) {
      expect(read(file).match(/dangerouslySetInnerHTML=\{\{ __html: THEME_SCRIPT \}\}/g), file).toHaveLength(1);
    }
  });
});

describe("scripts/csp-hashes.mjs", () => {
  const dirs: string[] = [];
  afterEach(() => dirs.splice(0).forEach((dir) => rmSync(dir, { recursive: true, force: true })));

  /** An .open-next folder with the given prerendered pages and a built middleware holding the placeholder. */
  function build(pages: Record<string, string>, middleware = `const BUILT_PAGES = "${PLACEHOLDER}";`) {
    const dir = mkdtempSync(join(tmpdir(), "tl-csp-hashes-"));
    dirs.push(dir);
    for (const [path, html] of Object.entries(pages)) {
      const key = `/route-cache/APP_PAGE/hash${path.length}/$${path}`;
      const file = join(dir, "cache", "BUILDID", `${key.slice(1)}.cache`);
      mkdirSync(join(file, ".."), { recursive: true });
      writeFileSync(file, JSON.stringify({ type: "app", html, rsc: "", meta: { status: 200, routeCache: { key } } }));
    }
    mkdirSync(join(dir, "cache", "BUILDID"), { recursive: true });
    writeFileSync(join(dir, "cache", "BUILDID", "healthz.cache"), JSON.stringify({ type: "route", body: "{}" }));
    mkdirSync(join(dir, "middleware"), { recursive: true });
    writeFileSync(join(dir, "middleware", "handler.mjs"), middleware);
    return dir;
  }

  it("finds the inline scripts a browser runs: not a script with src, not a data block", () => {
    const html = '<script>a()</script><script src="/x.js"></script><script type="application/ld+json">{}</script><script type="module">b()</script>';
    expect(inlineScripts(html).map((s: { body: string }) => s.body)).toEqual(["a()", "b()"]);
  });

  it("hashes a script's exact text, as a browser checks it", () => {
    expect(hashSource("a()")).toBe(`'sha256-${createHash("sha256").update("a()").digest("base64")}'`);
    expect(pageSources("<script>a()</script><script>a()</script><script>b()</script>")).toHaveLength(2);
  });

  it("refuses a page whose script carries a nonce: it was rendered per request", () => {
    expect(() => pageSources('<script nonce="abc">a()</script>', "/en")).toThrow(/nonce/);
  });

  it("reads every prerendered page of the build by its address", () => {
    const dir = build({ "/en": "<script>a()</script>", "/id/tools": "<script>b()</script>" });
    expect(Object.keys(builtPages(dir)).sort()).toEqual(["/en", "/id/tools"]);
  });

  it("stops when a page that should be prerendered is not", () => {
    const dir = build({ "/en": "<script>a()</script>" });
    expect(() => pageHashes({ expected: ["/en", "/id"], openNextDir: dir })).toThrow(/not prerendered.*\/id/);
  });

  it("writes the map into the built middleware, once, and stops when there is no placeholder left", () => {
    const dir = build({ "/en": "<script>a()</script>" });
    const map = pageHashes({ expected: ["/en"], openNextDir: dir });
    expect(map).toEqual({ "/en": [hashSource("a()")] });
    fillMiddleware(dir, map);
    const built = readFileSync(join(dir, "middleware", "handler.mjs"), "utf8");
    expect(built).not.toContain(PLACEHOLDER);
    expect(JSON.parse(JSON.parse(built.slice(built.indexOf("=") + 1, -1).trim()))).toEqual(map);
    expect(() => fillMiddleware(dir, map)).toThrow(/no built middleware holds the placeholder/);
  });
});
