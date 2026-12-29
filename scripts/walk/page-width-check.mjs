// page-width-check.mjs: checks that no page scrolls sideways at 320, 390, 430 and 1440 px, with the phone menu
// closed and open: scrollWidth equals clientWidth (Chrome started by chrome.mjs, scroll bars hidden).
// Usage: node page-width-check.mjs <base url> <devtools port of the Chrome that chrome.mjs starts>
// Prints one line per page and width: the page's scrollWidth against the window width, and the h1.
import { emulateInput, navigate, settled, walkWidths } from "./wait.mjs";
const [base, port] = process.argv.slice(2);
const pages = ["/en", "/id", "/en/pricing", "/id/pricing", "/en/compare", "/id/compare", "/en/download", "/id/download", "/en/tools", "/id/tools", "/en/privacy", "/id/privacy", "/en/terms", "/id/terms", "/en/data-deletion", "/id/data-deletion", "/en/docs", "/id/docs", "/en/docs/install", "/en/docs/first-use", "/id/docs/first-use", "/en/docs/error-codes", "/en/docs/network-tls-check", "/id/docs/files-and-hashes"];
const widths = walkWidths([320, 390, 430, 1440]);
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
await send("Page.enable");
await emulateInput(send);
for (const w of widths) {
  await send("Emulation.setDeviceMetricsOverride", { width: w, height: 900, deviceScaleFactor: 1, mobile: w < 600 });
  for (const p of pages) {
    await navigate(send, base + p);
    const read = async () => JSON.parse((await send("Runtime.evaluate", { expression: "JSON.stringify({sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, h1: (document.querySelector('h1')||{}).textContent||''})", returnByValue: true })).result.value);
    const states = [["menu closed", await read()]];
    const opened = (await send("Runtime.evaluate", { expression: "(() => { const b = [...document.querySelectorAll('header button[aria-controls]')].find((e) => e.getBoundingClientRect().width > 0); if (!b) return false; b.click(); return true; })()", returnByValue: true })).result.value;
    if (opened) { await settled(send); states.push(["menu open", await read()]); }
    for (const [state, v] of states) {
      const ok = v.sw === v.cw && v.h1;
      if (!ok) bad++;
      console.log(`${ok ? "ok  " : "FAIL"} ${w}px ${p} ${state}: scrollWidth ${v.sw}, clientWidth ${v.cw}, h1 "${v.h1.trim().slice(0, 40)}"`);
    }
  }
}
ws.close();
console.log(bad ? `${bad} page(s) fail` : "every page fits its width");
process.exit(bad ? 1 : 0);
