// fold-probe.mjs: finds the narrowest width at which the open header bar still fits on one row, per language.
// Usage: node fold-probe.mjs <base url> <devtools port of the Chrome that chrome.mjs starts>
// From 1200 px down to 860 px, one pixel at a time, it reads the bar: it fits when nothing in it scrolls, the logo,
// the nav and the tools do not overlap, and the gap between the nav and the tools is at least 16 px (the standard's
// gap). The fold is the narrowest width from which every wider width fits; below it the phone menu should show.
// The gate: in each language the fold is the first width above the header breakpoint in src/app/site.css
// (max-width:868px means a fold of 869 px). A bar that stops fitting above that width fails.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const [base, port] = process.argv.slice(2);
if (!base || !port) { console.error("usage: node fold-probe.mjs <base url> <devtools port>"); process.exit(2); }
const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "..", "src", "app", "site.css"), "utf8");
const breakpoint = css.match(/@media \(max-width:(\d+)px\)\{\.nav-links/);
if (!breakpoint) { console.error("fold-probe: no header breakpoint (@media (max-width:Npx){.nav-links) in src/app/site.css"); process.exit(2); }
const WANT = Number(breakpoint[1]) + 1;
const MIN_GAP = 16;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let id = 0;
const pending = new Map();
ws.addEventListener("message", (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result); pending.delete(m.id); }
});
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const READ = `(() => {
  const bar = document.querySelector(".site-header .bar"), logo = bar.querySelector(".logo"), nav = bar.querySelector(".nav-links"), tools = bar.querySelector(".head-actions");
  const shown = (e) => e && getComputedStyle(e).display !== "none" && e.getBoundingClientRect().width > 0;
  if (!shown(nav)) return JSON.stringify({ folded: true });
  const l = logo.getBoundingClientRect(), n = nav.getBoundingClientRect(), t = tools.getBoundingClientRect();
  const navEnd = Math.max(...[...nav.children].map((c) => c.getBoundingClientRect().right));
  return JSON.stringify({ folded: false, scroll: bar.scrollWidth > bar.clientWidth || nav.scrollWidth > nav.clientWidth,
    overlap: l.right > n.left, gap: t.left - navEnd, oneRow: Math.abs(n.top - t.top) < 24 && Math.abs(l.top - t.top) < 24 });
})()`;
let bad = 0;
await send("Page.enable");
for (const lang of ["en", "id"]) {
  await send("Emulation.setDeviceMetricsOverride", { width: 1200, height: 800, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: `${base}/${lang}` });
  await sleep(2500);
  let fold = null, firstFail = null;
  for (let w = 1200; w >= 860; w--) {
    await send("Emulation.setDeviceMetricsOverride", { width: w, height: 800, deviceScaleFactor: 1, mobile: false });
    await sleep(30);
    const v = JSON.parse((await send("Runtime.evaluate", { expression: READ, returnByValue: true })).result.value);
    const fits = !v.folded && !v.scroll && !v.overlap && v.oneRow && v.gap >= MIN_GAP;
    if (!fits) { firstFail = { w, ...v }; break; }
    fold = w;
  }
  const ok = fold === WANT;
  if (!ok) bad++;
  console.log(`${ok ? "ok  " : "FAIL"} ${lang}: fits down to ${fold ?? "none"} px, want ${WANT} px${firstFail ? `; at ${firstFail.w} px ${JSON.stringify(firstFail)}` : "; fits at 860 px, so the fold is the 860 px floor"}`);
}
ws.close();
process.exit(bad ? 1 : 0);
