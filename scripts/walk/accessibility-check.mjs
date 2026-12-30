// accessibility-check.mjs: runs axe-core (through @axe-core/playwright, pinned in package.json) on every walked page.
// Usage: node accessibility-check.mjs <base url> <devtools port of the Chrome that chrome.mjs starts>
// Pages: the fixed list below plus every docs page linked from /en/docs and /id/docs, in light and dark, at 390 and
// 1280 px. Playwright attaches to the walk's own Chrome over its DevTools port (connectOverCDP); it starts no browser.
// Only the WCAG A and AA rules run (the tags below). A `serious` or `critical` violation fails the check; `moderate`
// and `minor` ones are printed, not failed. Each violation prints one line: theme, width, page, impact, rule id and
// the selectors of its nodes. Exits 1 on a failing violation.
// The site's CSP has no 'unsafe-eval', which Playwright's waitForFunction needs, so the check waits with wait.mjs over
// a DevTools session of the page (Runtime.evaluate, which the CSP does not cover), as the other checks do.
import AxeBuilder from "@axe-core/playwright";
import { chromium } from "playwright-core";
import { settled } from "./wait.mjs";

const [base, port] = process.argv.slice(2);
if (!base || !port) { console.error("usage: node accessibility-check.mjs <base url> <devtools port>"); process.exit(2); }
const fixed = ["/en", "/id", "/en/pricing", "/id/pricing", "/en/compare", "/id/compare", "/en/download", "/id/download", "/en/tools", "/id/tools", "/en/privacy", "/id/privacy", "/en/terms", "/id/terms", "/en/data-deletion", "/id/data-deletion"];
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const FAILING = new Set(["serious", "critical"]);
const themes = ["light", "dark"];
const widths = [390, 1280];

const browser = await chromium.connectOverCDP(`http://127.0.0.1:${port}`);
let bad = 0, runs = 0;
try {
  const pages = [...fixed];
  {
    const context = await browser.newContext();
    const page = await context.newPage();
    for (const lang of ["en", "id"]) {
      await page.goto(`${base}/${lang}/docs`, { waitUntil: "load" });
      const links = await page.evaluate((l) => [...new Set([...document.querySelectorAll(`a[href^="/${l}/docs/"]`)].map((a) => a.getAttribute("href").split("#")[0]))], lang);
      pages.push(`/${lang}/docs`, ...links);
    }
    await context.close();
  }
  for (const theme of themes) {
    for (const width of widths) {
      const context = await browser.newContext({ viewport: { width, height: 900 }, isMobile: width < 600, hasTouch: false, colorScheme: theme });
      const page = await context.newPage();
      const devtools = await context.newCDPSession(page);
      const send = (method, params) => devtools.send(method, params);
      for (const p of [...new Set(pages)]) {
        await page.goto(base + p, { waitUntil: "load" });
        await page.evaluate(() => document.fonts.ready.then(() => true));
        await page.evaluate((t) => document.documentElement.setAttribute("data-theme", t), theme);
        await settled(send);
        const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
        runs++;
        const failing = violations.filter((v) => FAILING.has(v.impact));
        bad += failing.length;
        if (!violations.length) console.log(`ok   ${theme} ${width}px ${p}`);
        for (const v of violations) {
          const word = FAILING.has(v.impact) ? "FAIL" : "note";
          const targets = v.nodes.map((n) => n.target.join(" ")).slice(0, 5).join(" | ");
          const more = v.nodes.length > 5 ? ` (+${v.nodes.length - 5} more)` : "";
          console.log(`${word} ${theme} ${width}px ${p} ${v.impact} ${v.id}: ${targets}${more}`);
        }
      }
      await context.close();
    }
  }
} finally {
  await browser.close().catch(() => {});
}
console.log(bad ? `${bad} serious or critical violation(s) over ${runs} page runs` : `no serious or critical violation over ${runs} page runs`);
process.exit(bad ? 1 : 0);
