// chip-gap-check.mjs: measures the gap between running text and the chip, badge or button that follows it, and between
// a badge and the heading under it (Meridian DESIGN.md, meridian#579): a control at least 16px under text, a badge at least 12px above a heading.
// Usage: node chip-gap-check.mjs <base url> <devtools port of the Chrome that chrome.mjs starts>
// Pages at 390 and 1440 px, light and dark. The text side is its last line box: the last client rect of a Range over the
// text, grown by its half-leading to the line-height. One line per pair; exit 1 when a gap is more than 1 px under its minimum.
import { emulateInput, navigate, walkWidths } from "./wait.mjs";
const [base, port] = process.argv.slice(2);
const pages = ["/en", "/id", "/en/tools", "/id/tools", "/en/pricing", "/id/pricing", "/en/download", "/id/download", "/en/docs", "/id/docs", "/en/docs/text-encode", "/id/docs/text-encode", "/en/docs/install"];
const widths = walkWidths([390, 1440]);
const themes = ["light", "dark"];
// Each pair: a name, the selector of the control, and how to find the text or heading it is measured against.
// text: "prev" takes the control's previous element sibling (or the parent's, for a control first in its box);
// a selector is resolved from the control with closest(scope).querySelector(text).
const pairs = [
  { name: "hero lead -> actions", control: ".ef-hero__actions", text: { scope: ".ef-hero", sel: ".ef-hero__sub" }, want: 16, kind: "below" },
  { name: "section lede -> button", control: ".faq-split > div > .ef-btn", text: { scope: "div", sel: ".ef-section-head__lede" }, want: 16, kind: "below" },
  { name: "section lede -> close actions", control: ".close-actions", text: { scope: "div, .ef-section__inner", sel: ".ef-section-head__lede" }, want: 16, kind: "below" },
  { name: "plan list -> button", control: ".plans2 .ef-feature-card > .ef-btn", text: { scope: ".ef-feature-card", sel: ".plan-list li:last-child span" }, want: 16, kind: "below" },
  { name: "catalog row -> experimental badge (when under it)", control: ".cat-item a .ef-badge", text: { scope: ".cat-item a", sel: ".cat-name" }, want: 16, kind: "below" },
  { name: "catalog soon name -> soon badge (when wrapped)", control: ".cat-soon > .ef-badge", text: { scope: ".cat-soon", sel: ".cat-name" }, want: 16, kind: "below" },
  { name: "docs lead -> experimental line", control: ".docs-exp .ef-badge", text: { scope: ".docs-article", sel: ".docs-lead" }, want: 16, kind: "below" },
  { name: "card badge -> card heading", control: ".ef-feature-card__head .ef-badge", text: { scope: ".ef-feature-card", sel: ".ef-feature-card__title" }, want: 12, kind: "above" },
];
const measure = `(() => {
  const pairs = ${JSON.stringify(pairs)};
  const shown = (el) => el && el.getClientRects().length > 0;
  // The last (or first) line box of the text in el: a Range rect grown by half-leading to the line-height.
  const lineBox = (el, last) => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: (n) => n.textContent.trim() ? 1 : 3 });
    const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
    const node = last ? nodes.at(-1) : nodes[0];
    if (!node) return null;
    const range = document.createRange(); range.selectNodeContents(node);
    const rects = [...range.getClientRects()].filter((r) => r.height > 0);
    const r = last ? rects.at(-1) : rects[0];
    if (!r) return null;
    const lh = parseFloat(getComputedStyle(node.parentElement).lineHeight);
    const lead = Number.isFinite(lh) && lh > r.height ? (lh - r.height) / 2 : 0;
    return { top: r.top - lead, bottom: r.bottom + lead, right: Math.max(...rects.map((x) => x.right)) };
  };
  const out = [];
  for (const p of pairs) {
    document.querySelectorAll(p.control).forEach((c, i) => {
      if (!shown(c)) return;
      const scope = c.closest(p.text.scope);
      const t = scope && scope.querySelector(p.text.sel);
      if (!shown(t)) return;
      const box = c.getBoundingClientRect();
      const line = lineBox(t, p.kind === "below");
      if (!line) return;
      // A control that starts after the end of the text's longest line stands beside it, however many lines the text has.
      if (p.kind === "below" && box.left >= line.right) { out.push({ name: p.name, i, inline: true }); return; }
      const gap = p.kind === "below" ? box.top - line.bottom : line.top - box.bottom;
      // A control above its text (Meridian Hero on a phone: title, visual, actions, lead) is measured from its bottom to the
      // text's first line box, with the same minimum.
      if (p.kind === "below" && box.bottom <= line.top + 1) {
        const first = lineBox(t, false);
        out.push({ name: p.name + " (control above)", i, gap: Math.round((first.top - box.bottom) * 10) / 10, want: p.want });
        return;
      }
      // A control on the same line as its text is not a stacked pair.
      if (p.kind === "below" && box.top < line.bottom - 2 && box.bottom > line.top) { out.push({ name: p.name, i, inline: true }); return; }
      out.push({ name: p.name, i, gap: Math.round(gap * 10) / 10, want: p.want });
    });
  }
  return JSON.stringify(out);
})()`;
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
for (const theme of themes) {
  await emulateInput(send, [{ name: "prefers-color-scheme", value: theme }]);
  for (const w of widths) {
    await send("Emulation.setDeviceMetricsOverride", { width: w, height: 900, deviceScaleFactor: 1, mobile: w < 600 });
    for (const p of pages) {
      await navigate(send, base + p);
      const r = await send("Runtime.evaluate", { expression: measure, returnByValue: true });
      const rows = JSON.parse(r.result.value);
      if (!rows.length) console.log(`--   ${theme} ${w}px ${p}: no pair on this page`);
      // Count every row; print the inline ones once per pair name.
      const inline = new Set();
      for (const row of rows) {
        if (row.inline) { if (!inline.has(row.name)) console.log(`--   ${theme} ${w}px ${p}: ${row.name}: same line, not stacked`); inline.add(row.name); continue; }
        const ok = row.gap >= row.want - 1;
        if (!ok) bad++;
        console.log(`${ok ? "ok  " : "FAIL"} ${theme} ${w}px ${p}: ${row.name} #${row.i}: ${row.gap}px, want at least ${row.want}px`);
      }
    }
  }
}
ws.close();
console.log(bad ? `${bad} pair(s) closer than the minimum by more than 1 px` : "every pair at or above its minimum");
process.exit(bad ? 1 : 0);
