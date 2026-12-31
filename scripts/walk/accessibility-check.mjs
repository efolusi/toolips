// accessibility-check.mjs: runs axe-core (through @axe-core/playwright, pinned in package.json) on every walked page.
// Usage: node accessibility-check.mjs <base url> <devtools port of the Chrome that chrome.mjs starts>
// Pages: the fixed list below plus every docs page linked from /en/docs and /id/docs, in light and dark, at 390 and
// 1280 px. Playwright attaches to the walk's own Chrome over its DevTools port (connectOverCDP); it starts no browser.
// Only the WCAG A and AA rules run (the tags below). A `serious` or `critical` violation fails the check; `moderate`
// and `minor` ones are printed, not failed. A page that throws fails the check and is named.
// Speed: the page runs go through a pool of up to 4 tabs (os.availableParallelism(), at most 4). Each tab has its own
// context per width; one load of a page serves both themes (see `themes` in runPage).
// Output: one line per rule, impact, theme, width and selector, with its page count and first 3 pages (run-all.mjs
// keeps only the last lines of a log). The full list, one line per page, goes to <walk out>/accessibility.txt
// (WALK_OUT, set by run-all.mjs; default walk-results).
// Time: run-all.mjs stops this check at 15 minutes. Past DEADLINE_MS no new page run starts: the check prints what it
// found, how many page runs were left, and exits 1.
// The site's CSP has no 'unsafe-eval', which Playwright's waitForFunction needs, so the check waits with wait.mjs over
// a DevTools session of the page (Runtime.evaluate, which the CSP does not cover), as the other checks do.
import AxeBuilder from "@axe-core/playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright-core";
import { settled } from "./wait.mjs";

const [base, port] = process.argv.slice(2);
if (!base || !port) { console.error("usage: node accessibility-check.mjs <base url> <devtools port>"); process.exit(2); }
const fixed = ["/en", "/id", "/en/pricing", "/id/pricing", "/en/compare", "/id/compare", "/en/download", "/id/download", "/en/tools", "/id/tools", "/en/privacy", "/id/privacy", "/en/terms", "/id/terms", "/en/data-deletion", "/id/data-deletion"];
// resultTypes: axe lists every node only for violations, and one node per rule for passes and the rest: the check reads
// violations only, and the run is shorter (the full run at 4 tabs stopped at 602 of 700 page runs in 13 minutes).
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const FAILING = new Set(["serious", "critical"]);
const themes = ["light", "dark"];
const widths = [390, 1280];
const TABS = Math.max(1, Math.min(4, availableParallelism()));
/** No page run starts after this; it leaves room under run-all's 15 minutes for the runs in flight and the report. */
const DEADLINE_MS = 13 * 60 * 1000;
const started = Date.now();
const outDir = process.env.WALK_OUT ?? "walk-results";

const browser = await chromium.connectOverCDP(`http://127.0.0.1:${port}`);

/** The pages: the fixed list and every docs page linked from each language's docs index. */
async function walkedPages() {
  const pages = [...fixed];
  const context = await browser.newContext();
  const page = await context.newPage();
  for (const lang of ["en", "id"]) {
    await page.goto(`${base}/${lang}/docs`, { waitUntil: "load" });
    const links = await page.evaluate((l) => [...new Set([...document.querySelectorAll(`a[href^="/${l}/docs/"]`)].map((a) => a.getAttribute("href").split("#")[0]))], lang);
    pages.push(`/${lang}/docs`, ...links);
  }
  await context.close();
  return [...new Set(pages)];
}

/**
 * A tab at one width, opened on first use. It asks for reduced motion, so axe reads every part at rest: a part that
 * reveals on scroll (Meridian's Reveal, [data-reveal="pending"] at opacity 0) is caught half-faded otherwise and reads
 * as low contrast. Under reduce, Meridian's Reveal.css sets [data-reveal] to opacity 1, every hiding rule of site.css
 * sits under (prefers-reduced-motion: no-preference), and InView.tsx marks its parts seen at once. The moving state is
 * not this check's: the walk's other checks and pictures run with motion on.
 */
async function openTab(width) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, isMobile: width < 600, hasTouch: false, reducedMotion: "reduce" });
  const page = await context.newPage();
  const devtools = await context.newCDPSession(page);
  return { context, page, send: (method, params) => devtools.send(method, params) };
}

/**
 * One page at one width, in both themes from one load. The theme is CSS only: site.css keys every colour on
 * [data-theme] and on (prefers-color-scheme) for :root:not([data-theme]), and the theme control shows its icon pair by
 * CSS (theme-first-frame-check.mjs proves that with scripts off). No site code reads the theme in a script. So setting
 * the emulated colour scheme and data-theme on the loaded page, then waiting for rest, gives the DOM and styles a fresh
 * load in that theme gives; the checks before this one set data-theme after the load in the same way.
 */
async function runPage(tab, width, path) {
  await tab.page.goto(base + path, { waitUntil: "load" });
  await tab.page.evaluate(() => document.fonts.ready.then(() => true));
  const found = [];
  for (const theme of themes) {
    await tab.page.emulateMedia({ colorScheme: theme });
    await tab.page.evaluate((t) => document.documentElement.setAttribute("data-theme", t), theme);
    await settled(tab.send);
    const { violations } = await new AxeBuilder({ page: tab.page }).withTags(TAGS).options({ resultTypes: ["violations"] }).analyze();
    for (const v of violations) for (const n of v.nodes) found.push({ rule: v.id, impact: v.impact, theme, width, path, selector: n.target.join(" ") });
  }
  return found;
}

const results = [];
const errors = [];
let left = 0;
try {
  const pages = await walkedPages();
  const jobs = widths.flatMap((width) => pages.map((path) => ({ width, path })));
  let next = 0;
  const worker = async () => {
    const tabs = new Map();
    for (;;) {
      if (next >= jobs.length) break;
      if (Date.now() - started > DEADLINE_MS) break;
      const i = next++;
      const { width, path } = jobs[i];
      try {
        if (!tabs.has(width)) tabs.set(width, await openTab(width));
        results[i] = await runPage(tabs.get(width), width, path);
      } catch (e) {
        errors[i] = `${width}px ${path}: ${e.message.split("\n")[0]}`;
        // a tab that threw may be stuck: the next page at this width gets a fresh one
        await tabs.get(width)?.context.close().catch(() => {});
        tabs.delete(width);
      }
    }
    for (const tab of tabs.values()) await tab.context.close().catch(() => {});
  };
  await Promise.all(Array.from({ length: TABS }, worker));
  left = jobs.length - next;
  console.log(`${next} of ${jobs.length} page runs done (each in ${themes.length} themes), ${TABS} tabs, ${Math.round((Date.now() - started) / 1000)} s`);
} catch (e) {
  errors.push(`setup: ${e.message.split("\n")[0]}`);
} finally {
  await browser.close().catch(() => {});
}

// Collected first, printed after: the order is the job order, whatever tab finished first.
const all = results.filter(Boolean).flat();
const groups = new Map();
for (const f of all) {
  const key = [FAILING.has(f.impact) ? "FAIL" : "note", f.impact, f.rule, f.theme, `${f.width}px`, f.selector].join(" ");
  if (!groups.has(key)) groups.set(key, []);
  if (!groups.get(key).includes(f.path)) groups.get(key).push(f.path);
}
const keys = [...groups.keys()].sort((a, b) => (a.startsWith("FAIL") === b.startsWith("FAIL") ? a.localeCompare(b) : a.startsWith("FAIL") ? -1 : 1));
for (const key of keys) {
  const paths = groups.get(key);
  console.log(`${key}: ${paths.length} page(s), ${paths.slice(0, 3).join(", ")}${paths.length > 3 ? ", ..." : ""}`);
}
for (const e of errors.filter(Boolean)) console.log(`FAIL error ${e}`);
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "accessibility.txt"), all.map((f) => `${FAILING.has(f.impact) ? "FAIL" : "note"} ${f.impact} ${f.rule} ${f.theme} ${f.width}px ${f.path} ${f.selector}`).join("\n") + "\n");

const failing = all.filter((f) => FAILING.has(f.impact)).length;
const errored = errors.filter(Boolean).length;
if (left) console.log(`FAIL time: stopped near the limit, ${left} page run(s) left; the lines above are what was found so far`);
console.log(failing ? `${failing} serious or critical node(s) in ${keys.filter((k) => k.startsWith("FAIL")).length} group(s)` : "no serious or critical violation");
if (errored) console.log(`${errored} page run(s) threw`);
process.exit(failing || errored || left ? 1 : 0);
