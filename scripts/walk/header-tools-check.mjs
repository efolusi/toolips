// header-tools-check.mjs: the browser test of the Toolips header (Meridian's SiteHeader with Toolips' data), plus the
// Toolips home page checks of #89. Meridian's own checks keep the look of the header tools (check_site_header_tools.mjs);
// this one reads what Toolips gives them.
// Usage: node header-tools-check.mjs <base url> <devtools port of the Chrome that chrome.mjs starts>
// At 1440 and 390 px, /en and /id, light and dark:
//   1. nav: exactly Product, Pricing, Compare, Docs (Produk, Harga, Perbandingan, Dokumentasi), in order, each target answers 200; no Download link;
//   2. tools: language, theme, GitHub, Download in order, with the visible texts, names and tooltips of the standard;
//      each tooltip shows on keyboard focus and Escape hides it with focus kept;
//   3. boxes: theme and GitHub equal within 1 px; every tool 44 px high within 1 px; gaps equal within 1 px;
//      the tool edge has at least 3:1 contrast against the page;
//   4. phone menu (390): the links, Download full width, then language, theme and GitHub in one row; every target at least 44 px.
// Ground: with a dark block (the terminal) scrolled under the header, five samples of the header's rendered ground
//   (a 1 px tall screenshot strip near its bottom edge) agree within ΔE 2 (CIE76).
// Home: the hero has one action and no empty gap; the closing button reads Download / Unduh.
// Prints one line per check and exits 1 on a fault.
const [base, port] = process.argv.slice(2);
const pages = ["/en", "/id"];
const widths = walkWidths([1440, 390]);
const themes = ["light", "dark"];
const WORDS = {
  en: { nav: ["Product", "Pricing", "Compare", "Docs"], lang: ["ID", "Bahasa Indonesia (ID)", "Bahasa Indonesia"], theme: { light: "Switch to dark theme", dark: "Switch to light theme" }, dl: "Download", menu: "Open menu", close: "Close menu" },
  id: { nav: ["Produk", "Harga", "Perbandingan", "Dokumentasi"], lang: ["EN", "English (EN)", "English"], theme: { light: "Ganti ke tema gelap", dark: "Ganti ke tema terang" }, dl: "Unduh", menu: "Buka menu", close: "Tutup menu" },
};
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
const evaluate = async (expression) => JSON.parse((await send("Runtime.evaluate", { expression, returnByValue: true })).result.value ?? "null");
const check = (ok, label) => { if (!ok) bad++; console.log(`${ok ? "ok  " : "FAIL"} ${label}`); };
const near = (a, b) => Math.abs(a - b) <= 1;
const escape = async () => { for (const type of ["keyDown", "keyUp"]) await send("Input.dispatchKeyEvent", { type, key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 }); };
const checkedTargets = new Map();

// Runs in the page. Colours come back as sRGB through a canvas, so any CSS colour form works.
const HELPERS = `
  const shown = (el) => !!el && getComputedStyle(el).display !== "none" && el.getBoundingClientRect().width > 0;
  const rgb = (c) => { const x = document.createElement("canvas").getContext("2d"); x.fillStyle = c; x.fillRect(0, 0, 1, 1); return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3); };
  const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const contrast = (a, b) => { const [x, y] = [lum(rgb(a)), lum(rgb(b))].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const box = (el) => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); const icon = [...el.querySelectorAll("svg")].find((i) => i.getBoundingClientRect().width > 0);
    return { w: r.width, h: r.height, left: r.left, right: r.right, top: r.top, radius: s.borderTopLeftRadius, border: s.borderTopWidth + " " + s.borderTopStyle, edge: s.borderTopColor, iw: icon ? icon.getBoundingClientRect().width : 0,
      text: [...el.childNodes].filter((n) => n.nodeType === 3 || (n.nodeType === 1 && n.tagName !== "svg" && getComputedStyle(n).display !== "none" && !n.classList.contains("sr-only"))).map((n) => n.textContent).join("").trim(),
      name: el.getAttribute("aria-label") || el.innerText.trim(), tip: [...el.querySelectorAll(".ef-header-tools__tip,.ef-theme-toggle__tip")].filter((t) => t.closest("[data-theme-for]") ? getComputedStyle(t.closest("[data-theme-for]")).display !== "none" : true).map((t) => t.textContent.trim()).join(""), href: el.getAttribute("href") || "", cls: kind(el) }; };
  const kind = (el) => el.matches(".ef-header-tools__language") ? "lang" : el.matches("[data-slot=theme-toggle]") ? "theme" : el.matches(".ef-header-tools__github") ? "github" : el.matches("a[href$='/download']") ? "download" : el.matches(".ef-site-header__menu") ? "menu" : "link";
  const page = getComputedStyle(document.body).backgroundColor;
`;
const READ_BAR = `(() => { ${HELPERS}
  const nav = [...document.querySelectorAll(".ef-site-header__nav a")].filter(shown).map((a) => ({ text: a.textContent.trim(), href: a.getAttribute("href") }));
  const navRects = [...document.querySelectorAll(".ef-site-header__nav a")].filter(shown).map((a) => a.getBoundingClientRect());
  const tools = [...document.querySelectorAll(".ef-site-header__inner > .ef-header-tools > *, .ef-site-header__menu")].filter(shown).map(box);
  const hero = (() => { const a = document.querySelector(".hero-band a[href='#catalog']"); if (!a) return null; const b = a.parentElement, br = b.getBoundingClientRect(), ar = a.getBoundingClientRect();
    return { kids: [...b.children].filter(shown).length, download: b.querySelectorAll("a[href$='/download']").length, dx: ar.left - br.left, dy: ar.top - br.top, dh: br.height - ar.height }; })();
  return JSON.stringify({ nav, navGaps: navRects.slice(1).map((r, i) => r.left - navRects[i].right), tools, page, edges: tools.filter((t) => t.border.startsWith("1px")).map((t) => contrast(t.edge, page)),
    navDownload: document.querySelectorAll(".ef-site-header__nav a[href$='/download'], .ef-site-header__panel-nav a[href$='/download']").length, hero,
    closeText: (document.querySelector(".close-actions a[href$='/download']") || { textContent: "" }).textContent.trim() });
})()`;
const READ_MENU = `(() => { ${HELPERS}
  const m = document.querySelector(".ef-site-header__panel"); if (!shown(m)) return JSON.stringify(null);
  const items = [...m.querySelectorAll("a, button")].filter(shown).map(box);
  const dl = m.querySelector(".ef-site-header__panel-actions a[href$='/download']"), row = m.querySelector(".ef-header-tools");
  return JSON.stringify({ items, dlFull: dl && row ? Math.abs(dl.getBoundingClientRect().width - m.querySelector(".ef-site-header__panel-actions").getBoundingClientRect().width) <= 1 : false,
    rowTops: row ? [...row.children].filter(shown).map((c) => Math.round(c.getBoundingClientRect().top)) : [], page });
})()`;
const tipState = (sel) => `(() => { const el = [...document.querySelectorAll("${sel}")].find((e) => e.getBoundingClientRect().width > 0); if (!el) return "null";
  // A tip in the visually-hidden form (1 px, clip-path inset(50%); the theme button keeps its name in it) is hidden from sight; any other clip still counts as shown.
  const tip = [...el.querySelectorAll(".ef-header-tools__tip,.ef-theme-toggle__tip")].find((t) => t.getBoundingClientRect().width > 1 && getComputedStyle(t).clipPath !== "inset(50%)" && getComputedStyle(t).visibility === "visible" && parseFloat(getComputedStyle(t).opacity) > 0);
  return JSON.stringify({ shown: !!tip, text: tip ? tip.textContent : "", focused: document.activeElement === el }); })()`;

const key = async (k, code, vk, modifiers = 0) => { for (const type of ["keyDown", "keyUp"]) await send("Input.dispatchKeyEvent", { type, key: k, code, windowsVirtualKeyCode: vk, modifiers }); };

// A script focus() does not set :focus-visible in Chrome, so each tool is reached the way a keyboard does:
// focus it, Shift+Tab off it and Tab back on. In the phone menu Escape closes the menu (its own rule), so there
// only the tooltip on focus is checked.
async function checkTips(at, scope, escapeHides = true) {
  for (const [cls, part] of [["language", ".ef-header-tools__language"], ["theme", "[data-slot=theme-toggle]"], ["GitHub", ".ef-header-tools__github"]]) {
    const sel = `${scope} ${part}`;
    await send("Runtime.evaluate", { expression: `[...document.querySelectorAll("${sel}")].find((e) => e.getBoundingClientRect().width > 0)?.focus()` });
    await key("Tab", "Tab", 9, 8);
    await key("Tab", "Tab", 9);
    await settled(send);
    const on = await evaluate(tipState(sel));
    check(on && on.shown && on.text.length > 2, `${at}: ${cls} tooltip ${on ? on.text : "missing"} shown on focus`);
    if (!escapeHides) continue;
    await escape();
    await settled(send);
    const off = await evaluate(tipState(sel));
    check(off && !off.shown && off.focused, `${at}: ${cls} tooltip hidden after Escape, focus kept`);
  }
}

import { decodePng } from "./png.mjs";
import { INPUT_MEDIA, navigate, settled, walkWidths } from "./wait.mjs";
const lab = ([r, g, b]) => {
  const l = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const [R, G, B] = [l(r), l(g), l(b)];
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const [x, y, z] = [(0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047, 0.2126 * R + 0.7152 * G + 0.0722 * B, (0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883];
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
};
const deltaE = (a, b) => { const [p, q] = [lab(a), lab(b)]; return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };

// Scrolls the terminal under the header and samples the header ground at five x positions, 4 px above its bottom border.
async function checkGround(at, w) {
  const spot = await evaluate(`(() => {
    const dark = document.querySelector(".stage-term, .install-c .ef-copyfield, pre");
    const head = document.querySelector(".ef-site-header");
    if (!dark || !head) return JSON.stringify(null);
    window.scrollTo(0, dark.getBoundingClientRect().top + scrollY - head.getBoundingClientRect().height / 2);
    const r = head.getBoundingClientRect(), d = dark.getBoundingClientRect();
    return JSON.stringify({ y: r.bottom - 5, under: d.top < r.bottom && d.bottom > r.top });
  })()`);
  check(spot && spot.under, `${at}: a dark block sits under the header`);
  if (!spot) return;
  await settled(send);
  const xs = [0.03, 0.25, 0.5, 0.75, 0.97].map((f) => Math.round(w * f));
  const shot = await send("Page.captureScreenshot", { format: "png", clip: { x: 0, y: spot.y, width: w, height: 1, scale: 1 }, captureBeyondViewport: false });
  const row = decodePng(Buffer.from(shot.data, "base64"))[0];
  const samples = xs.map((x) => row[Math.min(x, row.length - 1)]);
  const worst = Math.max(...samples.map((c) => deltaE(c, samples[0])));
  check(worst < 2, `${at}: header ground even, worst ΔE ${worst.toFixed(2)} over ${samples.map((c) => `rgb(${c.join(",")})`).join(" ")}`);
  await send("Runtime.evaluate", { expression: "window.scrollTo(0, 0)" });
}

await send("Page.enable");
let BTN = "";
for (const w of widths) {
  const phone = w < 860;
  await send("Emulation.setDeviceMetricsOverride", { width: w, height: 900, deviceScaleFactor: 1, mobile: phone });
  await send("Emulation.setTouchEmulationEnabled", { enabled: phone });
  for (const theme of themes) {
    await send("Emulation.setEmulatedMedia", { features: [...INPUT_MEDIA, { name: "prefers-color-scheme", value: theme }] });
    for (const p of pages) {
      const lang = p.slice(1);
      const want = WORDS[lang];
      const dl = `/${lang}/download`;
      const at = `${w}px ${theme} ${p}`;
      await navigate(send, base + p);
      const v = await evaluate(READ_BAR);

      // 1. nav
      check(v.navDownload === 0, `${at}: no Download nav link (found ${v.navDownload})`);
      if (!phone) {
        check(JSON.stringify(v.nav.map((n) => n.text)) === JSON.stringify(want.nav), `${at}: nav ${v.nav.map((n) => n.text).join(", ")}`);
        const hrefs = v.nav.map((n) => n.href);
        check(JSON.stringify(hrefs) === JSON.stringify([`/${lang}`, `/${lang}/pricing`, `/${lang}/compare`, `/${lang}/docs`]), `${at}: nav targets ${hrefs.join(", ")}`);
        for (const h of hrefs) {
          if (!checkedTargets.has(h)) checkedTargets.set(h, (await fetch(base + h)).status);
          check(checkedTargets.get(h) === 200, `${at}: ${h} answers ${checkedTargets.get(h)}`);
        }
        check(v.navGaps.length === 3 && v.navGaps.every((g) => near(g, v.navGaps[0])), `${at}: nav gaps ${v.navGaps.map((g) => g.toFixed(1)).join(", ")} (equal)`);
      }

      // 2. and 3. tools in the bar (desktop) or the menu button alone (phone)
      const tools = v.tools;
      if (!phone) {
        const kinds = tools.map((t) => t.cls);
        check(JSON.stringify(kinds) === JSON.stringify(["lang", "theme", "github", "download"]), `${at}: tools ${kinds.join(", ")}`);
        const [lng, th, gh, d] = tools;
        if (lng) check(lng.text === want.lang[0] && lng.name === want.lang[1] && lng.tip === want.lang[2] && lng.iw === 20, `${at}: language "${lng.text}", name "${lng.name}", tooltip "${lng.tip}", icon ${lng.iw}`);
        if (th) check(th.name === want.theme[theme] && th.tip === th.name, `${at}: theme name "${th.name}", tooltip "${th.tip}"`);
        if (gh) check(gh.text === "" && gh.name === "GitHub" && gh.tip === "GitHub", `${at}: GitHub icon only, name "${gh.name}", tooltip "${gh.tip}"`);
        if (d) check(d.text === want.dl && d.href === dl && d.iw === 20, `${at}: Download "${d.text}" to ${d.href}, icon ${d.iw}`);
        if (th && gh) {
          check(near(th.w, gh.w) && near(th.h, gh.h) && near(th.w, 44), `${at}: theme ${th.w}x${th.h} = GitHub ${gh.w}x${gh.h} = 44`);
          check(th.radius === gh.radius && th.border === gh.border && th.iw === gh.iw, `${at}: radius ${th.radius}/${gh.radius}, border ${th.border}/${gh.border}, icon ${th.iw}/${gh.iw}`);
        }
        if (lng) check(lng.w >= 44 - 1, `${at}: language ${lng.w} px wide`);
        check(tools.every((t) => near(t.h, 44)), `${at}: tool heights ${tools.map((t) => t.h).join(", ")}`);
        const gaps = tools.slice(1).map((t, i) => t.left - tools[i].right);
        check(gaps.every((g) => near(g, gaps[0])), `${at}: tool gaps ${gaps.map((g) => g.toFixed(1)).join(", ")} (equal)`);
        check(v.edges.length >= 3 && v.edges.every((c) => c >= 3), `${at}: tool edge contrast ${v.edges.map((c) => c.toFixed(2)).join(", ")} (at least 3:1 on ${v.page})`);
        await checkTips(at, ".ef-site-header__inner > .ef-header-tools");
      } else {
        check(tools.length === 1 && tools[0].cls === "menu" && near(tools[0].w, 44) && near(tools[0].h, 44) && tools[0].name === want.menu, `${at}: bar holds the menu button alone, ${tools[0] ? `${tools[0].w}x${tools[0].h} "${tools[0].name}"` : "missing"}`);

        // 4. phone menu
        BTN = `JSON.stringify((() => { const b = document.querySelector(".ef-site-header__menu"); const svg = [...b.querySelectorAll("svg")].find((i) => i.getBoundingClientRect().width > 0); return { name: b.getAttribute("aria-label"), expanded: b.getAttribute("aria-expanded"), svg: (svg || {}).innerHTML || "" }; })())`;
        const closedBtn = await evaluate(BTN);
        await send("Runtime.evaluate", { expression: `document.querySelector(".ef-site-header__menu").click()` });
        await settled(send);
        const openBtn = await evaluate(BTN);
        // the standard: while open, the button shows a close (X) icon, is named "Close menu" / "Tutup menu" and says aria-expanded
        // Meridian's x glyph is the two paths "M18 6 6 18" and "m6 6 12 12"
        const isX = (svg) => /d="M18 6 6 18"/.test(svg || "") && /d="m6 6 12 12"/.test(svg || "");
        check(openBtn && openBtn.name === want.close && openBtn.expanded === "true" && isX(openBtn.svg) && !isX(closedBtn.svg),
          `${at}: open menu button "${openBtn?.name}", aria-expanded ${openBtn?.expanded}, icon ${isX(openBtn?.svg) ? "X" : "not X"} (closed: ${isX(closedBtn?.svg) ? "X" : "menu"})`);
        await settled(send);
        const m = await evaluate(READ_MENU);
        check(m, `${at}: the menu opens`);
        if (m) {
          const seq = m.items.map((t) => (t.cls === "link" ? `link:${t.text}` : t.cls));
          const wantSeq = [...want.nav.map((n) => `link:${n}`), "download", "lang", "theme", "github"];
          check(JSON.stringify(seq) === JSON.stringify(wantSeq), `${at}: menu order ${seq.join(", ")}`);
          check(m.dlFull, `${at}: menu Download is full width`);
          check(m.rowTops.length === 3 && m.rowTops.every((t) => t === m.rowTops[0]), `${at}: language, theme, GitHub in one row (tops ${m.rowTops.join(", ")})`);
          check(m.items.every((t) => t.h >= 44 - 1 && t.w >= 44 - 1), `${at}: menu targets ${m.items.map((t) => `${Math.round(t.w)}x${Math.round(t.h)}`).join(" ")} at least 44 px`);
          const dlItem = m.items.find((t) => t.cls === "download");
          check(dlItem && dlItem.text === want.dl && dlItem.href === dl, `${at}: menu Download "${dlItem?.text}" to ${dlItem?.href}`);
          await checkTips(at, ".ef-site-header__panel .ef-header-tools", false);
        }
      }

      if (phone) {
        await send("Runtime.evaluate", { expression: `document.querySelector(".ef-site-header__menu[aria-expanded='true']")?.click()` });
        await settled(send);
        const back = await evaluate(BTN);
        const x = /d="M18 6 6 18"/.test(back?.svg || "");
        check(back && back.name === want.menu && back.expanded === "false" && !x, `${at}: closed again: "${back?.name}", aria-expanded ${back?.expanded}, icon ${x ? "X" : "menu"}`);
      }
      await checkGround(at, w);

      // Home page checks of #89.
      const h = v.hero;
      check(h && h.download === 0 && h.kids === 1, `${at}: hero has one action and no download button`);
      if (h) check(near(h.dx, 0) && near(h.dy, 0) && near(h.dh, 0), `${at}: hero action where the first sat (dx ${h.dx}, dy ${h.dy}, extra height ${h.dh})`);
      check(v.closeText === want.dl, `${at}: closing button reads "${v.closeText}"`);
    }
  }
}
ws.close();
console.log(bad ? `${bad} check(s) fail` : "every header check holds");
process.exit(bad ? 1 : 0);
