// connector-lines-check.mjs: checks the design rule for joining lines (Meridian DESIGN.md, meridian#577) on the
// Toolips site: a line that joins parts meets the first and the last part's edge within 1 px, with no stub past.
// Usage: node connector-lines-check.mjs <base url> <devtools port of the Chrome that chrome.mjs starts> [site checkout]
// The site checkout (default: this repository) gives src/lib/art.json.
// Prints one line per check and exits 1 when a line end is more than 1 px off.
//
// What it checks:
// 1. From src/lib/art.json, without the browser: every leader (chip edge to dot) and every link end (hidden inside
//    a part painted after it) of the 32 drawings, in drawing units.
// 2. In the browser, on every page in both languages, at 390 and 1440 px, light and dark:
//    - every visible leader, in rendered px: its top against the chip's rendered bottom edge, its foot against the dot;
//    - every ::before and ::after that is drawn as a thin line (absolute, 4 px or less across, 16 px or more long),
//      against the first and the last element child of its parent. Today the site has none; the check is there so a
//      new rail (a step list, a timeline) is measured the day it lands.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const [base, port, site = join(dirname(fileURLToPath(import.meta.url)), "..", "..")] = process.argv.slice(2);
if (!base || !port) { console.error("usage: node connector-lines-check.mjs <base url> <devtools port> [site checkout]"); process.exit(2); }
const routes = ["", "/tools", "/download", "/docs", "/compare", "/pricing", "/docs/install", "/docs/first-use", "/terms", "/privacy"];
const pages = ["/en", "/id"].flatMap((l) => routes.map((r) => l + r));
const widths = [390, 1440];
const themes = ["light", "dark"];
let bad = 0;
const report = (ok, text) => { if (!ok) bad++; console.log(`${ok ? "ok  " : "FAIL"} ${text}`); };

// 1. the drawings, from art.json
const num = String.raw`(-?[\d.]+)`;
const LEADER = new RegExp(String.raw`<path class="leader" d="M${num} ${num} L${num} ${num}"/><circle cx="${num}" cy="${num}"[^>]*/><rect x="${num}" y="${num}" width="${num}" height="${num}" rx="${num}"`, "g");
const pillBottom = (x, rx, w, y, h, r) => { const off = Math.min(x - rx, rx + w - x); return off < r ? y + h - r + Math.sqrt(r * r - (r - off) ** 2) : y + h; };
const inPoly = ([px, py], poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) c = !c; } return c; };
const points = (d) => [...d.matchAll(/[ML]\s*(-?[\d.]+)[\s,]+(-?[\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])]);
// name the file read: without the third argument it is the main checkout, not a pull request's worktree
const artPath = join(site, "src/lib/art.json");
console.log(`art.json: ${artPath}`);
const art = JSON.parse(readFileSync(artPath, "utf8"));
for (const [name, svg] of Object.entries(art)) {
  let worst = 0, n = 0, links = 0, hidden = 0;
  for (const m of svg.matchAll(LEADER)) {
    const [x1, y1, x2, y2, cx, cy, rx, ry, w, h, r] = m.slice(1).map(Number);
    n++;
    worst = Math.max(worst, Math.abs(y1 - pillBottom(x1, rx, w, ry, h, r)), Math.hypot(x2 - cx, y2 - cy));
  }
  for (const m of svg.matchAll(/<path class="flow" d="([^"]*)"/g)) {
    const parts = [...svg.slice(m.index + m[0].length).matchAll(/<path d="([MLZ\d\s.,-]+)" fill="(?!none)[^"]*"/g)].map((p) => points(p[1]));
    const pts = points(m[1]);
    for (const end of [pts[0], pts.at(-1)]) { links++; if (parts.some((poly) => inPoly(end, poly))) hidden++; }
  }
  report(worst <= 1 && hidden === links, `art ${name}: ${n} leaders, worst end ${worst.toFixed(2)} units; ${hidden}/${links} link ends hidden in a part`);
}

// 2. the pages, in the browser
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

// runs in the page: returns [{what, ok, text}]
const probe = () => {
  const out = [];
  const seen = (el) => { const b = el.getBoundingClientRect(); return b.width > 0 && b.height > 0 && getComputedStyle(el).visibility !== "hidden"; };
  for (const svg of document.querySelectorAll(".art svg")) {
    if (!seen(svg)) continue;
    const which = svg.getAttribute("class") + " " + (svg.getAttribute("aria-label") || "").slice(0, 30);
    let worst = 0, n = 0;
    for (const g of svg.querySelectorAll("g.lbl")) {
      const lead = g.querySelector(".leader"), rect = g.querySelector("rect"), dot = g.querySelector("circle");
      if (!lead || !rect || !dot) continue;
      n++;
      const L = lead.getBoundingClientRect(), R = rect.getBoundingClientRect(), D = dot.getBoundingClientRect();
      const r = rect.rx.baseVal.value * (R.width / rect.width.baseVal.value); // bounding boxes leave out the stroke
      const x = (L.left + L.right) / 2, off = Math.min(x - R.left, R.right - x);
      const edge = off < r ? R.bottom - r + Math.sqrt(r * r - (r - off) ** 2) : R.bottom;
      worst = Math.max(worst, Math.abs(L.top - edge), Math.abs(L.bottom - (D.top + D.bottom) / 2));
    }
    if (n) out.push({ ok: worst <= 1, text: `leaders in ${which}: ${n}, worst end ${worst.toFixed(2)} px` });
  }
  let rails = 0;
  for (const el of document.querySelectorAll("body *")) {
    for (const pseudo of ["::before", "::after"]) {
      const s = getComputedStyle(el, pseudo);
      if (s.content === "none" || s.content === "normal" || s.position !== "absolute" || s.display === "none") continue;
      const w = parseFloat(s.width), h = parseFloat(s.height);
      const vertical = w <= 4 && h >= 16, horizontal = h <= 4 && w >= 16;
      if (!vertical && !horizontal) continue;
      const kids = [...el.children].filter(seen);
      if (kids.length < 2 || !seen(el)) continue;
      rails++;
      const P = el.getBoundingClientRect(), ps = getComputedStyle(el);
      // A rail may be placed from either side; "auto" on one side means the other side places it.
      const px = (v) => (v === "auto" ? NaN : parseFloat(v));
      const tS = px(s.top), bS = px(s.bottom), lS = px(s.left), rS = px(s.right);
      const top = !Number.isNaN(tS) ? P.top + parseFloat(ps.borderTopWidth) + tS : P.bottom - parseFloat(ps.borderBottomWidth) - bS - h;
      const left = !Number.isNaN(lS) ? P.left + parseFloat(ps.borderLeftWidth) + lS : P.right - parseFloat(ps.borderRightWidth) - rS - w;
      if (Number.isNaN(top) || Number.isNaN(left)) {
        out.push({ ok: false, text: `rail ${el.tagName.toLowerCase()}${pseudo}: its position cannot be read (top and bottom, or left and right, are both auto)` });
        continue;
      }
      const first = kids[0].getBoundingClientRect(), last = kids.at(-1).getBoundingClientRect();
      const name = el.tagName.toLowerCase() + (el.className && typeof el.className === "string" ? "." + el.className.trim().split(/\s+/).join(".") : "") + pseudo;
      const [a, b] = vertical ? [top - first.top, top + h - last.bottom] : [left - first.left, left + w - last.right];
      out.push({ ok: Math.abs(a) <= 1 && Math.abs(b) <= 1, text: `rail ${name}: start ${a.toFixed(1)} px from the first part's edge, end ${b.toFixed(1)} px from the last part's edge` });
    }
  }
  out.push({ ok: true, text: `${rails} pseudo-element rail(s) found` });
  return out;
};

await send("Page.enable");
for (const theme of themes) {
  await send("Emulation.setEmulatedMedia", { features: [{ name: "hover", value: "hover" }, { name: "pointer", value: "fine" }, { name: "prefers-color-scheme", value: theme }, { name: "prefers-reduced-motion", value: "reduce" }] });
  for (const w of widths) {
    await send("Emulation.setDeviceMetricsOverride", { width: w, height: 900, deviceScaleFactor: 1, mobile: w < 600 });
    for (const p of pages) {
      await send("Page.navigate", { url: base + p });
      await sleep(2500);
      const r = await send("Runtime.evaluate", { expression: `JSON.stringify((${probe.toString()})())`, returnByValue: true });
      if (!r?.result?.value) { report(false, `${theme} ${w}px ${p}: the page did not answer`); continue; }
      for (const c of JSON.parse(r.result.value)) report(c.ok, `${theme} ${w}px ${p}: ${c.text}`);
    }
  }
}
ws.close();
console.log(bad ? `${bad} check(s) fail` : "every joining line meets its parts within 1 px");
process.exit(bad ? 1 : 0);
