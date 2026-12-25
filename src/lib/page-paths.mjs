// The pages of the site, read from the folders under src/app/[lang].
//
// Every page lives once under [lang] and is prerendered in both languages. next.config.mjs hands this list to the
// middleware (to tell a page from a missing one), scripts/prerendered.mjs checks that the build made each one static,
// and scripts/csp-hashes.mjs reads each one's inline scripts.

import { readdirSync } from "node:fs";
import { join } from "node:path";

import { docsSlugs } from "./docs/slugs.mjs";
import { PAGE_LOCALES } from "./routes.mjs";

/** The one dynamic folder: a docs page per slug (src/lib/docs/slugs.mjs). */
const DYNAMIC = { "/docs/[slug]": docsSlugs };

/** The path of every page under [lang] without the language: "" for the home page, "/tools", "/not-found", one
    "/docs/<slug>" for each docs page. */
export function pagePaths(appDir) {
  const paths = [];
  const walk = (dir, url) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) walk(join(dir, entry.name), `${url}/${entry.name}`);
      else if (/^page\.[jt]sx?$/.test(entry.name)) {
        if (url in DYNAMIC) paths.push(...DYNAMIC[url]().map((slug) => url.replace(/\[slug\]$/, slug)));
        else if (url.includes("[")) throw new Error(`page-paths: no list of addresses for ${url}`);
        else paths.push(url);
      }
    }
  };
  walk(join(appDir, "[lang]"), "");
  return paths.sort();
}

/** Every URL the build must prerender: each page in each language. */
export function prerenderedUrls(appDir) {
  return pagePaths(appDir).flatMap((path) => PAGE_LOCALES.map((lang) => `/${lang}${path}`)).sort();
}
