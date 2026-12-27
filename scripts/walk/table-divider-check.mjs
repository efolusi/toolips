// table-divider-check.mjs: checks the row dividers of every table on the site (design rule efolusi/meridian#580).
// Usage: node table-divider-check.mjs <base url> <devtools port of the Chrome that chrome.mjs starts>
// For every table, at 390 and 1440 px, in light and dark, at rest and with the pointer on its first body row: every
// cell of every row but the last has a bottom border, of the same width as its row neighbours, at the same y within
// 1 px. A stacked phone row has one divider under the row instead: its cells carry none, and a stacked cell that keeps
// its own line fails the y check. Where the line sits on a tint (its background differs from the table's own, as on a
// highlighted column or a row under the pointer) it is drawn, and its contrast on that background is at least the
// contrast of the plain divider on a plain cell in the same table (efolusi/meridian#580). Prints one line per table and
// exits 1 on a fault. The docs pages are taken from the links of /en/docs and /id/docs.
const [base, port] = process.argv.slice(2);
if (!base || !port) { console.error("usage: node table-divider-check.mjs <base url> <devtools port>"); process.exit(2); }
const fixed = ["/en", "/id", "/en/compare", "/id/compare", "/en/tools", "/id/tools", "/en/pricing", "/id/pricing", "/en/privacy", "/id/privacy", "/en/terms", "/id/terms", "/en/data-deletion", "/id/data-deletion"];
const widths = [390, 1440];
const themes = ["light", "dark"];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let id = 0;
const pending = new Map();
ws.addEventListener("message", (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result ?? { error: m.error }); pending.delete(m.id); }
});
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const evaluate = async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })).result?.value;
await send("Page.enable");

// Runs in the page: measures every table and returns one result per table.
const measure = `(() => {
  // Chrome gives color-mix() results as color(srgb 0-1 ...) or oklab(...): a canvas turns any CSS colour into 0-255 RGBA.
  const ctx = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true });
  const rgb = (s) => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = "#000"; ctx.fillStyle = s; ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data; return { r, g, b, a: a / 255 }; };
  const over = (f, b) => ({ r: f.r * f.a + b.r * (1 - f.a), g: f.g * f.a + b.g * (1 - f.a), b: f.b * f.a + b.b * (1 - f.a), a: 1 });
  const bg = (el) => { const layers = []; for (let e = el; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c.a > 0) layers.push(c); if (c.a === 1) break; }
    return layers.reduceRight((acc, c) => over(c, acc), { r: 255, g: 255, b: 255, a: 1 }); };
  const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const lum = (c) => 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const edge = (el) => { const s = getComputedStyle(el); const w = s.borderBottomStyle === "none" || s.borderBottomStyle === "hidden" ? 0 : parseFloat(s.borderBottomWidth);
    const r = el.getBoundingClientRect(); return { w, y: r.bottom - w, color: rgb(s.borderBottomColor), shown: r.width > 0 && r.height > 0 }; };
  return [...document.querySelectorAll("table")].map((t, n) => {
    const name = t.getAttribute("aria-label") || (t.closest("section,main")?.querySelector("h2,h1")?.textContent || "table " + n).trim().slice(0, 40);
    const home = bg(t.parentElement); const same = (a, b) => Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b) < 3;
    const rows = [...t.rows].filter((r) => r.getBoundingClientRect().height > 0);
    const faults = []; let worst = Infinity; let plain = Infinity; const tinted = [];
    rows.slice(0, -1).forEach((row, ri) => {
      const rowEdge = edge(row);
      const cells = [...row.cells].filter((c) => edge(c).shown);
      const seen = cells.map((c) => { const e = edge(c); const use = e.w > 0 ? e : rowEdge;
        const own = bg(e.w > 0 ? c : row); const alpha = use.color.a; const line = over(use.color, own);
        return { e: use, ratio: alpha === 0 ? 1 : ratio(line, own), col: c.cellIndex, tint: row.parentElement.tagName === "TBODY" && !same(own, home) }; });
      seen.forEach((s) => {
        if (!(s.e.w > 0)) faults.push("row " + ri + " col " + s.col + ": no divider");
        else if (s.tint) { worst = Math.min(worst, s.ratio); tinted.push([ri, s]); }
        else if (row.parentElement.tagName === "TBODY") plain = Math.min(plain, s.ratio);
      });
      const drawn = seen.filter((s) => s.e.w > 0);
      if (drawn.length) {
        const w0 = drawn[0].e.w, y0 = drawn[0].e.y;
        drawn.forEach((s) => { if (s.e.w !== w0) faults.push("row " + ri + " col " + s.col + ": width " + s.e.w + " vs " + w0);
          if (Math.abs(s.e.y - y0) > 1) faults.push("row " + ri + " col " + s.col + ": y " + s.e.y.toFixed(1) + " vs " + y0.toFixed(1)); });
      }
    });
    // a table with no plain body cell left (every row tinted) has nothing to compare: the tint check is then skipped
    if (plain !== Infinity) tinted.forEach(([ri, s]) => { if (s.ratio < plain - 0.005) faults.push("row " + ri + " col " + s.col + ": " + s.ratio.toFixed(2) + ":1 on the tint, plain " + plain.toFixed(2) + ":1"); });
    return { name, rows: rows.length, worst: worst === Infinity ? null : worst, plain: plain === Infinity ? null : plain, faults };
  });
})()`;

const pages = [...fixed];
for (const lang of ["en", "id"]) {
  await send("Page.navigate", { url: `${base}/${lang}/docs` });
  await sleep(2500);
  const links = await evaluate(`JSON.stringify([...new Set([...document.querySelectorAll('a[href^="/${lang}/docs/"]')].map((a) => a.getAttribute("href").split("#")[0]))])`);
  pages.push(`/${lang}/docs`, ...JSON.parse(links || "[]"));
}

let bad = 0, tables = 0;
for (const theme of themes) {
  await send("Emulation.setEmulatedMedia", { features: [{ name: "hover", value: "hover" }, { name: "pointer", value: "fine" }, { name: "prefers-color-scheme", value: theme }] });
  for (const w of widths) {
    await send("Emulation.setDeviceMetricsOverride", { width: w, height: 900, deviceScaleFactor: 1, mobile: w < 600 });
    for (const p of [...new Set(pages)]) {
      await send("Page.navigate", { url: base + p });
      await sleep(2000);
      await evaluate(`document.documentElement.setAttribute("data-theme", "${theme}")`);
      const states = [["rest", null]];
      const count = await evaluate(`document.querySelectorAll("table").length`);
      for (let k = 0; k < count; k++) states.push(["hover", k]);
      for (const [state, k] of states) {
        if (state === "hover") {
          const box = await evaluate(`(() => { const t = document.querySelectorAll("table")[${k}]; const r = t.tBodies[0]?.rows[0]; if (!r) return null;
            r.scrollIntoView({ block: "center" }); const b = r.getBoundingClientRect(); return JSON.stringify({ x: b.left + Math.min(20, b.width / 2), y: b.top + b.height / 2 }); })()`);
          if (!box) continue;
          const { x, y } = JSON.parse(box);
          await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
          await sleep(300);
        }
        const all = JSON.parse(await evaluate(`JSON.stringify(${measure})`));
        const list = state === "hover" ? [all[k]] : all;
        for (const t of list) {
          if (!t) continue;
          tables++;
          const ok = t.faults.length === 0;
          if (!ok) bad++;
          console.log(`${ok ? "ok  " : "FAIL"} ${theme} ${w}px ${state} ${p} "${t.name}": ${t.rows} rows, plain ${t.plain === null ? "n/a" : t.plain.toFixed(2) + ":1"}, lowest on a tint ${t.worst === null ? "no tint" : t.worst.toFixed(2) + ":1"}${ok ? "" : " | " + t.faults.slice(0, 4).join("; ")}`);
        }
      }
      await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 1, y: 1 });
    }
  }
}
ws.close();
console.log(bad ? `${bad} of ${tables} table checks fail` : `every divider holds in ${tables} table checks`);
process.exit(bad ? 1 : 0);
