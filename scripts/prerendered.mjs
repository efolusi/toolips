// After `next build`: every page under src/app/[lang], in both languages, must be static.
//
// A page that reads a request header or cookie is rendered on every request instead, which costs CPU on the Worker
// and keeps its HTML from being served as built (and allowed by hash in the CSP). Next lists what it prerendered in
// .next/prerender-manifest.json; this stops the build when an expected page is missing from it.
// Usage: node scripts/prerendered.mjs [.next folder]
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { prerenderedUrls } from "../src/lib/page-paths.mjs";

/** The expected pages that the manifest does not list as prerendered. */
export function missingPages(expected, manifest) {
  const routes = new Set(Object.keys(manifest.routes ?? {}));
  return expected.filter((url) => !routes.has(url));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = fileURLToPath(new URL("..", import.meta.url));
  const nextDir = process.argv[2] ?? join(root, ".next");
  const expected = prerenderedUrls(join(root, "src", "app"));
  const manifest = JSON.parse(readFileSync(join(nextDir, "prerender-manifest.json"), "utf8"));
  const missing = missingPages(expected, manifest);
  if (missing.length) {
    console.error(`prerendered: not static (rendered per request instead): ${missing.join(", ")}`);
    process.exit(1);
  }
  console.log(`prerendered: all ${expected.length} pages are static (${expected.join(" ")})`);
}
