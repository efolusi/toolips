// accessibility-check.mjs: runs axe-core (through @axe-core/playwright, pinned in package.json) on every page.
// Usage: node accessibility-check.mjs <base url> <devtools port of the Chrome that chrome.mjs starts>
// Pages: the fixed list below, every docs page linked from /en/docs and /id/docs, and the 404 of each language, in
// light and dark, at 390 and 1280 px. The list must equal the site's sitemap.xml (the 404 is not in it), and every page
// must answer 200 (the 404: 404) without a redirect.
// Parts: WALK_THEME (light or dark) and WALK_WIDTH (390 or 1280) read one theme or one width. CI runs the four parts
// at the same time (ci.yml, job accessibility).
// Rules: WCAG A and AA only (TAGS in axe-page.mjs). A `serious` or `critical` violation fails the check; `moderate` and
// `minor` ones are printed, not failed. What axe cannot decide, such as text over a picture, is counted per rule as
// "undecided": a person has to look at it.
// Playwright attaches to the walk's own Chrome over its DevTools port (connectOverCDP); it starts no browser.
// Speed: the page runs go through a pool of up to 4 tabs (os.availableParallelism(), at most 4).
// Output: why it fails, then one line per rule, impact, theme, width and selector, with its page count and first 3
// pages. The full list, one line per page, goes to <walk out>/accessibility.txt (WALK_OUT, set by run-all.mjs; default
// walk-results).
// Time: run-all.mjs stops this check at 15 minutes. Past DEADLINE_MS no new page run starts: the check prints what it
// found, how many page runs were left, and exits 1. It also exits 1 when it read fewer page runs than its list holds.
// The site's CSP has no 'unsafe-eval', which Playwright's waitForFunction needs, so the check waits with wait.mjs over
// a DevTools session of the page (Runtime.evaluate, which the CSP does not cover), as the other checks do.
import { mkdirSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright-core";
import { sitemapPaths } from "../check-live-pages.mjs";
import { checkAnswer, failures, listFaults, partOf, scan } from "./axe-page.mjs";
import { settled } from "./wait.mjs";

const [base, port] = process.argv.slice(2);
if (!base || !port) { console.error("usage: node accessibility-check.mjs <base url> <devtools port>"); process.exit(2); }
const { themes, widths } = partOf(process.env);
const fixed = ["/en", "/id", "/en/pricing", "/id/pricing", "/en/compare", "/id/compare", "/en/download", "/id/download", "/en/tools", "/id/tools", "/en/privacy", "/id/privacy", "/en/terms", "/id/terms", "/en/data-deletion", "/id/data-deletion"];
/** Addresses no page has: the reader gets the 404 of that language. */
const missing = ["/en/no-such-page", "/id/no-such-page"];
const FAILING = new Set(["serious", "critical"]);
const TABS = Math.max(1, Math.min(4, availableParallelism()));
/** No page run starts after this; it leaves room under run-all's 15 minutes for the runs in flight and the report. */
const DEADLINE_MS = 13 * 60 * 1000;
const started = Date.now();
const outDir = process.env.WALK_OUT ?? "walk-results";
const firstLine = (e) => e.message.split("\n")[0];

const browser = await chromium.connectOverCDP(`http://127.0.0.1:${port}`);

/** The pages the walk finds: the fixed list and every docs page linked from each language's docs index. */
async function foundPages() {
  const pages = [...fixed];
  const context = await browser.newContext();
  const page = await context.newPage();
  for (const lang of ["en", "id"]) {
    const url = `${base}/${lang}/docs`;
    checkAnswer(await page.goto(url, { waitUntil: "load" }), url);
    const links = await page.evaluate((l) => [...new Set([...document.querySelectorAll(`a[href^="/${l}/docs/"]`)].map((a) => a.getAttribute("href").split("#")[0]))], lang);
    pages.push(`/${lang}/docs`, ...links);
  }
  await context.close();
  return [...new Set(pages)];
}

/** The pages sitemap.xml lists. Its addresses are on the public site, also when a local preview answers. */
async function listedPages() {
  const response = await fetch(`${base}/sitemap.xml`);
  if (!response.ok) throw new Error(`/sitemap.xml answered ${response.status}`);
  const xml = await response.text();
  const first = /<loc>\s*([^<\s]+)/.exec(xml)?.[1];
  if (!first) throw new Error("/sitemap.xml names no page");
  return sitemapPaths(xml, new URL(first).origin);
}

/**
 * A tab at one width in one theme, opened on first use. It asks for reduced motion, so axe reads every part at rest: a
 * part that reveals on scroll (Meridian's Reveal, [data-reveal="pending"] at opacity 0) is caught half-faded otherwise
 * and reads as low contrast. Under reduce, Meridian's Reveal.css sets [data-reveal] to opacity 1, every hiding rule of
 * site.css sits under (prefers-reduced-motion: no-preference), and InView.tsx marks its parts seen at once. The moving
 * state is not this check's: the walk's other checks and pictures run with motion on.
 */
async function openTab(width, theme) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, isMobile: width < 600, hasTouch: false, reducedMotion: "reduce", colorScheme: theme });
  const page = await context.newPage();
  const devtools = await context.newCDPSession(page);
  return { context, page, send: (method, params) => devtools.send(method, params) };
}

/** One page at one width in one theme: the violations, one per node, and the rules axe could not decide. */
async function runPage(tab, { width, theme, path }) {
  const url = base + path;
  checkAnswer(await tab.page.goto(url, { waitUntil: "load" }), url, missing.includes(path) ? 404 : 200);
  await tab.page.evaluate(() => document.fonts.ready.then(() => true));
  await tab.page.evaluate((t) => document.documentElement.setAttribute("data-theme", t), theme);
  await settled(tab.send);
  const { violations, incomplete } = await scan(tab.page);
  return {
    found: violations.flatMap((v) => v.nodes.map((n) => ({ rule: v.id, impact: v.impact, theme, width, path, selector: n.target.join(" ") }))),
    undecided: incomplete.map((r) => ({ rule: r.id, path })),
  };
}

const results = [];
const errors = [];
let pageFaults = [];
let jobs = [];
let left = 0;
try {
  const found = await foundPages();
  const listed = await listedPages();
  pageFaults = listFaults(found, listed);
  const pages = [...new Set([...found, ...listed, ...missing])];
  jobs = widths.flatMap((width) => themes.flatMap((theme) => pages.map((path) => ({ width, theme, path }))));
  let next = 0;
  const worker = async () => {
    const tabs = new Map();
    while (next < jobs.length && Date.now() - started <= DEADLINE_MS) {
      const i = next++;
      const { width, theme, path } = jobs[i];
      const key = `${width} ${theme}`;
      try {
        if (!tabs.has(key)) tabs.set(key, await openTab(width, theme));
        results[i] = await runPage(tabs.get(key), jobs[i]);
      } catch (e) {
        errors.push(`${theme} ${width}px ${path}: ${firstLine(e)}`);
        // a tab that threw may be stuck: the next page of this width and theme gets a fresh one
        await tabs.get(key)?.context.close().catch(() => {});
        tabs.delete(key);
      }
    }
    for (const tab of tabs.values()) await tab.context.close().catch(() => {});
  };
  await Promise.all(Array.from({ length: TABS }, worker));
  left = jobs.length - next;
} catch (e) {
  errors.push(`setup: ${firstLine(e)}`);
} finally {
  await browser.close().catch(() => {});
}

// Collected first, printed after: the order is the job order, whatever tab finished first.
const done = results.filter(Boolean);
const all = done.flatMap((r) => r.found);
const failing = all.filter((f) => FAILING.has(f.impact)).length;
const level = (f) => (FAILING.has(f.impact) ? "FAIL" : "note");
/** Groups of pages by a key, each page once. */
const byKey = (items, keyOf) => {
  const groups = new Map();
  for (const item of items) groups.set(keyOf(item), (groups.get(keyOf(item)) ?? new Set()).add(item.path));
  return [...groups].sort(([a], [b]) => a.localeCompare(b));
};
const line = ([key, paths]) => `${key}: ${paths.size} page(s), ${[...paths].slice(0, 3).join(", ")}${paths.size > 3 ? ", ..." : ""}`;

console.log(`${done.length} of ${jobs.length} page runs read (${themes.join(", ")}; ${widths.join(", ")} px), ${TABS} tabs, ${Math.round((Date.now() - started) / 1000)} s`);
const reasons = failures({ jobs: jobs.length, read: done.length, left, errors, pageFaults, failing });
for (const reason of reasons) console.log(`FAIL ${reason}`);
const groups = byKey(all, (f) => [level(f), f.impact, f.rule, f.theme, `${f.width}px`, f.selector].join(" "));
for (const group of groups.filter(([key]) => key.startsWith("FAIL"))) console.log(line(group));
for (const group of groups.filter(([key]) => !key.startsWith("FAIL"))) console.log(line(group));
for (const group of byKey(done.flatMap((r) => r.undecided), (u) => `note undecided ${u.rule}`)) console.log(line(group));
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "accessibility.txt"), all.map((f) => `${level(f)} ${f.impact} ${f.rule} ${f.theme} ${f.width}px ${f.path} ${f.selector}`).join("\n") + "\n");
if (!reasons.length) console.log("no serious or critical violation");
process.exit(reasons.length ? 1 : 0);
