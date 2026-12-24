// After `next build`: every page but the 404 carries its structured data (src/lib/structured-data.ts) as exactly one
// <script type="application/ld+json"> that is valid JSON for schema.org.
//
// The block is a data block, so the CSP does not name it (scripts/csp-hashes.mjs skips it); this check is what keeps
// it on every page. It stops the build when a page has none, more than one, or a block that does not parse.
// Usage: node scripts/json-ld.mjs [.next folder]
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { prerenderedUrls } from "../src/lib/page-paths.mjs";

/** The text of every <script type="application/ld+json"> in `html`, in document order. */
export function jsonLdBlocks(html) {
  return [...html.matchAll(/<script\b[^>]*\btype\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script\s*>/gi)].map((m) => m[1]);
}

/** What is wrong with the structured data of one page, or null. The 404 names no address, so it carries none. */
export function jsonLdProblem(url, html) {
  const blocks = jsonLdBlocks(html);
  if (url.endsWith("/not-found")) return blocks.length === 0 ? null : `${url}: the 404 carries structured data`;
  if (blocks.length !== 1) return `${url}: ${blocks.length} JSON-LD blocks, expected 1`;
  let data;
  try {
    data = JSON.parse(blocks[0]);
  } catch (error) {
    return `${url}: the JSON-LD is not valid JSON (${error.message})`;
  }
  if (data?.["@context"] !== "https://schema.org") return `${url}: the JSON-LD names no schema.org @context`;
  if (!data["@type"] && !Array.isArray(data["@graph"])) return `${url}: the JSON-LD has no @type and no @graph`;
  return null;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = fileURLToPath(new URL("..", import.meta.url));
  const appDir = join(process.argv[2] ?? join(root, ".next"), "server", "app");
  const problems = [];
  const urls = prerenderedUrls(join(root, "src", "app"));
  for (const url of urls) {
    const file = join(appDir, `${url.slice(1)}.html`);
    if (!existsSync(file)) problems.push(`${url}: no built HTML at ${file}`);
    else {
      const problem = jsonLdProblem(url, readFileSync(file, "utf8"));
      if (problem) problems.push(problem);
    }
  }
  if (problems.length) {
    console.error(`json-ld:\n${problems.join("\n")}`);
    process.exit(1);
  }
  console.log(`json-ld: ${urls.length} pages checked, each carries its structured data (the 404 none)`);
}
