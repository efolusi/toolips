// state-shots.mjs: full-size pictures of the site in the states a person showed (at rest, hover, focus, menu open).
// Usage: node state-shots.mjs <base url> <devtools port of the Chrome that chrome.mjs starts> <out folder>
// Each shot: a path, a width, a colour scheme, and an optional action before the picture. `clip` takes only the
// first element that matches its selector, or the box around several, so a part of a long page stays readable; `rows`
// takes only the table rows whose command starts with its text.
import { mkdirSync, writeFileSync } from "node:fs";
import { navigate, settled, until } from "./wait.mjs";
const [base, port, out] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let id = 0;
const pending = new Map();
ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result); pending.delete(m.id); } });
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const evaluate = async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true })).result?.value;
await send("Page.enable");

// Centre of the first element matching a selector, scrolled into view; null when none.
const centre = (sel) => evaluate(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; e.scrollIntoView({block:'center'}); const r = e.getBoundingClientRect(); return {x: r.x + r.width/2, y: r.y + r.height/2}; })()`);

// Every card of the catalog has come in: the page's script runs, and no card is still see-through.
const CARDS_SHOWN = `document.querySelectorAll(".cat-cell").length > 0 && [...document.querySelectorAll(".cat-cell")].every((c) => c.dataset.reveal === "shown")`;
// How parts fit their content, each place in both languages, widths and themes: the catalog's cards, its Coming soon
// rows, the install line at the top of the download page, and that page's three ways to check a download. The search
// for "image" on the Indonesian page leaves one long card and two short ones. A picture of a filter holds the filter bar,
// so it shows which filter is on.
const each = (place, shot, langs = ["en", "id"]) => langs.flatMap((lang) => [390, 1440].flatMap((w) => ["light", "dark"].map((scheme) => (
  { ...shot, name: `card-fit-${place}-${lang}-${w}-${scheme}`, path: `/${lang}${shot.path}`, w, scheme }))));
const cardFit = [
  ...each("cards", { path: "", ready: CARDS_SHOWN, clip: ".cat-grid" }),
  ...each("soon", { path: "", ready: CARDS_SHOWN, click: ".cat-chips .cat-chip:nth-child(3)", clip: [".cat-bar", ".cat-grid"] }),
  ...each("install", { path: "/download", clip: ".hero-band" }),
  ...each("check", { path: "/download", clip: "section:has(.safe-steps)" }),
  ...each("one-long", { path: "", ready: CARDS_SHOWN, type: ["#home-find", "image"], clip: [".cat-bar", ".cat-grid"] }, ["id"]),
];

const shots = [
  ...cardFit,
  // The home page where the ticker was: the hero band and the catalog that now meet.
  { name: "home-no-ticker-id-1440-light", path: "/id", w: 1440, scheme: "light", full: true },
  { name: "home-no-ticker-en-390-dark", path: "/en", w: 390, scheme: "dark", full: true },
  // A tool card row with its Experimental tag, under the pointer.
  { name: "card-tag-hover-id-1440-light", path: "/id", w: 1440, scheme: "light", hover: ".cat-item:has(.ef-badge) a" },
  { name: "card-tag-hover-en-390-dark", path: "/en", w: 390, scheme: "dark", hover: ".cat-item:has(.ef-badge) a" },
  // The terminal inside a white card.
  { name: "terminal-in-card-id-1440-light", path: "/id", w: 1440, scheme: "light", scrollTo: ".ef-card pre, .ef-card .terminal, .ef-card [class*=term]" },
  { name: "terminal-in-card-en-390-dark", path: "/en", w: 390, scheme: "dark", scrollTo: ".ef-card pre, .ef-card .terminal, .ef-card [class*=term]" },
  // The docs search field with keyboard focus.
  { name: "search-focus-id-1440-light", path: "/id/docs", w: 1440, scheme: "light", focus: ".docs-search__field input" },
  { name: "search-focus-en-390-dark", path: "/en/docs", w: 390, scheme: "dark", focus: ".docs-search__field input" },
  // The header in both languages, and the phone menu open.
  { name: "header-id-1440-light", path: "/id", w: 1440, scheme: "light" },
  { name: "header-en-1440-dark", path: "/en", w: 1440, scheme: "dark" },
  { name: "phone-menu-id-390-light", path: "/id", w: 390, scheme: "light", click: "header button[aria-expanded], header [aria-controls]" },
  // The Indonesian hero on a phone: its card and the caption under the sample.
  { name: "hero-id-390-light", path: "/id", w: 390, scheme: "light", clip: "main section" },
  // The dated run on a docs page: the release and day of the run above its command and output.
  { name: "dated-run-http-show-en-390-dark", path: "/en/docs/network-http-show", w: 390, scheme: "dark", clip: 'section[aria-labelledby="run"]' },
  { name: "dated-run-http-show-id-1440-light", path: "/id/docs/network-http-show", w: 1440, scheme: "light", clip: 'section[aria-labelledby="run"]' },
  { name: "dated-run-page-read-en-390-dark", path: "/en/docs/web-page-read", w: 390, scheme: "dark", clip: 'section[aria-labelledby="run"]' },
  { name: "dated-run-page-read-id-1440-light", path: "/id/docs/web-page-read", w: 1440, scheme: "light", clip: 'section[aria-labelledby="run"]' },
  // The Network column of the tools page: what each network and web command reaches.
  { name: "tools-network-rows-en-390-dark", path: "/en/tools", w: 390, scheme: "dark", rows: "toolips network " },
  { name: "tools-network-rows-id-1440-light", path: "/id/tools", w: 1440, scheme: "light", rows: "toolips network " },
  { name: "tools-web-rows-en-390-dark", path: "/en/tools", w: 390, scheme: "dark", rows: "toolips web " },
  { name: "tools-web-rows-id-1440-light", path: "/id/tools", w: 1440, scheme: "light", rows: "toolips web " },
];

// The box around the first element of each selector (one, or a list), in page coordinates, after scrolling the first one
// to the top; null when one is missing.
const box = (sel) => evaluate(`(() => { const all = ${JSON.stringify([sel].flat())}.map((s) => document.querySelector(s)); if (all.includes(null)) return null; all[0].scrollIntoView({block:'start'}); const r = all.map((e) => e.getBoundingClientRect()); const x = Math.min(...r.map((b) => b.left)), y = Math.min(...r.map((b) => b.top)); return {x: x + scrollX, y: y + scrollY, width: Math.max(...r.map((b) => b.right)) - x, height: Math.max(...r.map((b) => b.bottom)) - y, scale: 1}; })()`);

// The box around the table rows whose command starts with a text (`toolips schema` lists a type's commands together),
// in page coordinates, after scrolling the first to the top; null when none.
const rowsBox = (start) => evaluate(`(() => { const rows = [...document.querySelectorAll("tbody tr")].filter((r) => r.querySelector("code")?.textContent.startsWith(${JSON.stringify(start)})); if (!rows.length) return null; rows[0].scrollIntoView({block:'start'}); const a = rows[0].getBoundingClientRect(); const b = rows.at(-1).getBoundingClientRect(); return {x: a.left + scrollX, y: a.top + scrollY, width: a.width, height: b.bottom - a.top, scale: 1}; })()`);

for (const s of shots) {
  await send("Emulation.setDeviceMetricsOverride", { width: s.w, height: 900, deviceScaleFactor: 2, mobile: s.w < 600 });
  await send("Emulation.setEmulatedMedia", { features: [{ name: "hover", value: "hover" }, { name: "pointer", value: "fine" }, { name: "prefers-color-scheme", value: s.scheme }] });
  await navigate(send, base + s.path);
  if (s.ready) { await until(send, s.ready, `${s.name} being ready`); await settled(send); }
  let note = "at rest";
  if (s.hover) {
    const c = await centre(s.hover);
    if (c) { await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: c.x, y: c.y }); await settled(send); note = "hover"; } else note = "hover target not found";
  }
  if (s.scrollTo) { const c = await centre(s.scrollTo); note = c ? "scrolled to" : "target not found"; await settled(send); }
  if (s.focus) {
    // Keyboard focus: Tab until the field holds focus, so :focus-visible applies as for a keyboard user.
    let ok = false;
    for (let i = 0; i < 40 && !ok; i++) {
      await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 });
      await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 });
      ok = await evaluate(`document.activeElement && document.activeElement.matches(${JSON.stringify(s.focus)})`);
    }
    await settled(send);
    note = ok ? "keyboard focus" : "focus target not reached";
  }
  if (s.click) {
    const c = await centre(s.click);
    if (c) { for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x: c.x, y: c.y, button: "left", clickCount: 1 }); await settled(send); note = "clicked"; } else note = "click target not found";
  }
  if (s.type) {
    const [field, text] = s.type;
    await evaluate(`document.querySelector(${JSON.stringify(field)})?.focus()`);
    await send("Input.insertText", { text });
    await settled(send);
    note = `typed ${text}`;
  }
  let clip;
  if (s.clip || s.rows) {
    clip = await (s.clip ? box(s.clip) : rowsBox(s.rows));
    await settled(send);
    const part = s.clip ? "section" : "rows";
    note = `${note}, ${clip ? `${part} only` : `${part} not found, whole view`}`;
  }
  const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: !!s.full || !!clip, ...(clip ? { clip } : {}) });
  writeFileSync(`${out}/${s.name}.png`, Buffer.from(shot.data, "base64"));
  console.log(`picture ${s.name}: ${s.path} at ${s.w} px, ${s.scheme}, ${note}`);
}
ws.close();
