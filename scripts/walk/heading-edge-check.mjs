// heading-edge-check.mjs: checks that a section's title, lead and first item share one left edge, and that the first
// item stands below the lead, not beside it, at 390 and 1440 px, in both languages.
// Usage: node heading-edge-check.mjs <base url> <devtools port of the Chrome that chrome.mjs starts>
// Prints one line per page, section and width; exits 1 on a fault.
import { emulateInput, navigate, walkWidths } from "./wait.mjs";
const [base, port] = process.argv.slice(2);
if (!base || !port) { console.error("usage: node heading-edge-check.mjs <base url> <devtools port>"); process.exit(2); }
// head: the title block; lede: the lead (may be absent); item: the first item of the list under it.
const SECTIONS = [
  { path: "/", name: "home #faq", scope: "#faq", head: ".ef-section-head__title", lede: ".ef-section-head__lede", item: ".ef-acc > :first-child" },
  { path: "/pricing", name: "pricing licence and questions", scope: ".licence-stack", head: ".ef-card", lede: null, item: ".ef-acc > :first-child" },
  { path: "/download", name: "download archives", scope: "section:has(.scoop)", head: ".ef-section-head__title", lede: ".ef-section-head__lede", item: ".scoop" },
  { path: "/docs", name: "docs home #pages", scope: "#pages", head: ".ef-section-head__title", lede: null, item: ".docs-index > div" },
  { path: "/docs/install", name: "docs page head", scope: ".docs-article", head: "#docs-title", lede: ".docs-lead", item: ".docs-lead ~ *" },
];
const LANGS = ["en", "id"];
const WIDTHS = walkWidths([390, 1440]);
let bad = 0;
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
const measure = (s) => `(() => {
  const scope = document.querySelector(${JSON.stringify(s.scope)});
  if (!scope) return JSON.stringify({ err: "no " + ${JSON.stringify(s.scope)} });
  const box = (sel) => { const el = sel && scope.querySelector(sel); return el ? el.getBoundingClientRect().toJSON() : null; };
  return JSON.stringify({ head: box(${JSON.stringify(s.head)}), lede: box(${JSON.stringify(s.lede)}), item: box(${JSON.stringify(s.item)}) });
})()`;
await send("Page.enable");
await emulateInput(send);
for (const w of WIDTHS) {
  await send("Emulation.setDeviceMetricsOverride", { width: w, height: 900, deviceScaleFactor: 1, mobile: w < 600 });
  for (const lang of LANGS) {
    let last = "";
    for (const s of SECTIONS) {
      const url = `${base}/${lang}${s.path === "/" ? "" : s.path}`;
      if (url !== last) { await navigate(send, url); last = url; }
      const r = await send("Runtime.evaluate", { expression: measure(s), returnByValue: true });
      const v = JSON.parse(r.result.value);
      const faults = [];
      if (v.err) faults.push(v.err);
      else {
        if (!v.head) faults.push(`no ${s.head}`);
        if (s.lede && !v.lede) faults.push(`no ${s.lede}`);
        if (!v.item) faults.push(`no ${s.item}`);
        if (!faults.length) {
          const above = v.lede ?? v.head;
          const edges = [v.head.left, v.lede?.left, v.item.left].filter((x) => x !== undefined);
          const spread = Math.max(...edges) - Math.min(...edges);
          if (spread > 1) faults.push(`left edges differ by ${spread.toFixed(1)} px (${edges.map((x) => x.toFixed(1)).join(", ")})`);
          if (v.item.top < above.bottom - 1) faults.push(`first item top ${v.item.top.toFixed(1)} is beside the lead (lead bottom ${above.bottom.toFixed(1)})`);
        }
      }
      if (faults.length) bad++;
      console.log(`${faults.length ? "FAIL" : "ok  "} ${w}px /${lang}${s.path} ${s.name}${faults.length ? ": " + faults.join("; ") : ""}`);
    }
  }
}
ws.close();
console.log(bad ? `${bad} check(s) fail` : "every head stands above its content on one edge");
process.exit(bad ? 1 : 0);
