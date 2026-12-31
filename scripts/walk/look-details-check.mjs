// look-details-check.mjs: measures the layout details of the site in a browser, at 390 and 1440 px, light and dark, EN and ID.
// Usage: node look-details-check.mjs <base url> <devtools port of the Chrome that chrome.mjs starts>
// 1. join:     the moving strip of words is gone, and the hero band meets the catalog at the section rhythm
//              (the catalog's top padding equals the top padding of the #local section, and nothing stands between).
// 2. hover:    on a catalog row with an Experimental tag, under the pointer, the row's ground contains the tag; the tag
//              is 16 px (--space-4) below the command; the gaps between the rows of that list are equal.
// 3. terminal: a terminal in a page card is as far from the card's edges, or from the part beside it, on all four sides.
// 4. focus:    with keyboard focus in a search field (docs home, catalog), one element of the field draws a ring.
// 4b. one line: across a focused field's left edge exactly one colour run differs from the page and the field
//              ground, and that ring has 3:1 or more against the page.
// 5. lone:     a catalog card left alone by a filter is as wide as a card of the full grid.
// 6. fit:      no catalog card is taller than its content: the space under its last part is its own bottom padding.
// 7. command:  the install line shows whole in its field (home, download); on the download page at 1440 px on one row.
// 8. text:     every line of every terminal shows at full opacity, with motion on and before anything scrolls it into view.
// Equal means within 1 px. Prints one line per check and exits 1 on a fault. Reduced motion is emulated, so no
// entrance transform moves a box while it is measured.
import { decodePng } from "./png.mjs";
import { navigate, settled } from "./wait.mjs";
const [base, port] = process.argv.slice(2);
const widths = [390, 1440];
const themes = ["light", "dark"];
const langs = ["en", "id"];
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
const evaluate = async (fn, ...args) => {
  const r = await send("Runtime.evaluate", { expression: `(${fn})(...${JSON.stringify(args)})`, returnByValue: true, awaitPromise: true });
  return r.result.value;
};
const report = (ok, name, where, detail) => {
  if (!ok) bad++;
  console.log(`${ok ? "ok  " : "FAIL"} ${name} ${where}: ${detail}`);
};
const near = (a, b) => Math.abs(a - b) <= 1;

async function open(path, theme) {
  await navigate(send, base + path);
  await evaluate((t) => { document.documentElement.setAttribute("data-theme", t); }, theme);
  await settled(send);
}

await send("Page.enable");
for (const w of widths) {
  // a desktop window at both widths, so hover styles apply (they sit under @media (hover:hover))
  await send("Emulation.setDeviceMetricsOverride", { width: w, height: 900, deviceScaleFactor: 1, mobile: false });
  for (const theme of themes) {
    await send("Emulation.setEmulatedMedia", { features: [{ name: "hover", value: "hover" }, { name: "pointer", value: "fine" }, { name: "prefers-color-scheme", value: theme }, { name: "prefers-reduced-motion", value: "reduce" }] });
    for (const lang of langs) {
      const where = `${w}px ${theme} ${lang}`;

      // 1. join
      await open(`/${lang}`, theme);
      const join = await evaluate(() => {
        const hero = document.querySelector("section.ef-section.hero-band");
        const cat = document.getElementById("catalog");
        const local = document.getElementById("local");
        if (!hero || !cat || !local) return { error: "hero, catalog or local section missing" };
        return {
          strip: document.querySelectorAll(".ef-marquee").length,
          next: hero.nextElementSibling === cat,
          gap: cat.getBoundingClientRect().top - hero.getBoundingClientRect().bottom,
          pad: parseFloat(getComputedStyle(cat).paddingTop),
          rhythm: parseFloat(getComputedStyle(local).paddingTop),
        };
      });
      if (join.error) report(false, "join", where, join.error);
      else report(join.strip === 0 && join.next && near(join.gap, 0) && near(join.pad, join.rhythm), "join", where,
        `strip ${join.strip}, catalog next to hero ${join.next}, gap ${join.gap.toFixed(1)}, catalog top ${join.pad} vs rhythm ${join.rhythm}`);

      // 2. hover
      const row = await evaluate(() => {
        const a = [...document.querySelectorAll(".cat-item a")].find((x) => x.querySelector(".cat-flag") && x.getClientRects().length);
        if (!a) return null;
        a.scrollIntoView({ block: "center" });
        const r = a.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      });
      if (!row) report(false, "hover", where, "no shown row with an Experimental tag");
      else {
        await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: row.x, y: row.y });
        await settled(send);
        const h = await evaluate(() => {
          const a = document.querySelector(".cat-item a:hover");
          if (!a || !a.querySelector(".cat-flag")) return { error: "the row is not under the pointer" };
          const box = a.getBoundingClientRect(), tag = a.querySelector(".cat-flag").getBoundingClientRect(), code = a.querySelector("code").getBoundingClientRect();
          const ground = getComputedStyle(a).backgroundColor;
          const items = [...a.closest(".cat-list").children].filter((li) => li.getClientRects().length).map((li) => li.getBoundingClientRect());
          const gaps = [];
          for (let i = 1; i < items.length; i++) if (items[i].left === items[i - 1].left) gaps.push(items[i].top - items[i - 1].bottom);
          return {
            ground,
            inside: tag.left >= box.left - 0.5 && tag.right <= box.right + 0.5 && tag.top >= box.top - 0.5 && tag.bottom <= box.bottom + 0.5,
            above: tag.top - code.bottom,
            below: box.bottom - tag.bottom,
            gaps,
          };
        });
        if (h.error) report(false, "hover", where, h.error);
        else {
          const tinted = !/rgba\(0, 0, 0, 0\)|transparent/.test(h.ground);
          const even = h.gaps.every((g) => near(g, h.gaps[0]));
          report(tinted && h.inside && near(h.above, 16) && even, "hover", where,
            `ground ${h.ground}, tag inside ${h.inside}, tag to command ${h.above.toFixed(1)} (want 16), bottom padding ${h.below.toFixed(1)}, row gaps ${h.gaps.map((g) => g.toFixed(1)).join("/")}`);
        }
        await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 1, y: 1 });
      }

      // 3. terminal
      const terms = await evaluate(() => [...document.querySelectorAll(".ef-card .ef-term")].map((t) => {
        const card = t.closest(".ef-card"), cs = getComputedStyle(card), c = card.getBoundingClientRect(), r = t.getBoundingClientRect();
        const inner = { top: c.top + parseFloat(cs.borderTopWidth), bottom: c.bottom - parseFloat(cs.borderBottomWidth), left: c.left + parseFloat(cs.borderLeftWidth), right: c.right - parseFloat(cs.borderRightWidth) };
        // above and below: the nearest shown part beside the terminal, walking up to the card, or the card's edge
        const shown = (e) => e && e.getClientRects().length;
        let prev = null, next = null;
        for (let n = t; n !== card; n = n.parentElement) {
          let p = n.previousElementSibling; while (p && !shown(p)) p = p.previousElementSibling;
          let q = n.nextElementSibling; while (q && !shown(q)) q = q.nextElementSibling;
          prev ??= p; next ??= q;
        }
        const top = prev ? r.top - prev.getBoundingClientRect().bottom : r.top - inner.top;
        const bottom = next ? next.getBoundingClientRect().top - r.bottom : inner.bottom - r.bottom;
        return { card: card.className.split(" ").pop(), insets: [top, inner.right - r.right, bottom, r.left - inner.left] };
      }));
      if (!terms.length) report(false, "terminal", where, "no terminal in a page card");
      for (const t of terms) report(t.insets.every((v) => near(v, t.insets[0])), "terminal", `${where} ${t.card}`, `top/right/bottom/left ${t.insets.map((v) => v.toFixed(1)).join("/")}`);

      // 5. lone (the catalog is on this page)
      const lone = await evaluate(async () => {
        // the filter's change has come to rest: two frames, every finite time-based transition ended, two frames (wait.mjs)
        const frames = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        const rest = async () => {
          await frames();
          await Promise.all(document.getAnimations().filter((a) => a.timeline instanceof DocumentTimeline && a.effect?.getComputedTiming().endTime !== Infinity).map((a) => a.finished.catch(() => null)));
          await frames();
        };
        const grid = document.querySelector(".cat-grid");
        const track = () => {
          const cols = getComputedStyle(grid).gridTemplateColumns.split(" ").length, gap = parseFloat(getComputedStyle(grid).columnGap);
          return (grid.getBoundingClientRect().width - (cols - 1) * gap) / cols;
        };
        const full = [...grid.querySelectorAll(".cat-cell:not([data-long])")].filter((c) => !c.hidden).map((c) => c.getBoundingClientRect().width);
        const out = { track: track(), full: Math.max(...full) - Math.min(...full), alone: [] };
        for (const chip of [...document.querySelectorAll(".cat-kind")]) {
          chip.click();
          await rest();
          const shown = [...grid.querySelectorAll(".cat-cell")].filter((c) => !c.hidden);
          if (shown.length === 1) out.alone.push([shown[0].dataset.kind, shown[0].getBoundingClientRect().width]);
          chip.click();
          await rest();
        }
        return out;
      });
      const wrong = lone.alone.filter(([, width]) => !near(width, lone.track));
      report(lone.alone.length > 0 && !wrong.length && lone.full <= 1, "lone", where,
        `column ${lone.track.toFixed(1)}, full-grid cards differ by ${lone.full.toFixed(1)}, ${lone.alone.length} lone cards${wrong.length ? `, too wide: ${wrong.map(([k, v]) => `${k} ${v.toFixed(1)}`).join(", ")}` : ""}`);

      // 6. fit: the whole catalog, then a search that leaves one long card and two short ones
      const fit = () => evaluate(() => [...document.querySelectorAll(".cat-cell > .ef-feature-card")].filter((c) => c.getClientRects().length).map((c) => {
        const last = [...c.children].filter((e) => e.getClientRects().length).at(-1), cs = getComputedStyle(c);
        return { kind: c.parentElement.dataset.kind, spare: c.getBoundingClientRect().bottom - parseFloat(cs.borderBottomWidth) - parseFloat(cs.paddingBottom) - last.getBoundingClientRect().bottom };
      }));
      const reportFit = (cards, state, count) => {
        const loose = cards.filter((c) => !near(c.spare, 0));
        report(cards.length >= count && !loose.length, "fit", `${where} ${state}`, `${cards.length} cards${loose.length ? `, taller than their content: ${loose.map((c) => `${c.kind} by ${c.spare.toFixed(1)}`).join(", ")}` : ""}`);
      };
      reportFit(await fit(), "whole catalog", 9);
      await evaluate(() => document.querySelector("#home-find").focus());
      await send("Input.insertText", { text: "image" });
      await settled(send);
      reportFit(await fit(), "search image", 3);

      // 7. command, here and on the download page
      const command = () => evaluate(() => {
        const v = document.querySelector(".ef-copyfield__value"), box = v?.closest(".ef-copyfield__box");
        if (!v) return null;
        const range = document.createRange();
        range.selectNodeContents(v);
        const text = [...range.getClientRects()], b = box.getBoundingClientRect();
        return {
          rows: new Set(text.map((r) => Math.round(r.top))).size,
          whole: v.scrollWidth <= v.clientWidth && text.every((r) => r.left >= b.left && r.right <= b.right && r.top >= b.top && r.bottom <= b.bottom),
        };
      });
      const home = await command();
      report(!!home?.whole, "command", `${where} home`, home ? `whole ${home.whole}, ${home.rows} row(s)` : "no copy field");
      await open(`/${lang}/download`, theme);
      const top = await command();
      report(!!top?.whole && (w < 1024 || top.rows === 1), "command", `${where} download`, top ? `whole ${top.whole}, ${top.rows} row(s)` : "no copy field");

      // 8. text, with motion on: read at the top of the page, before a terminal further down is scrolled to
      const media = (motion) => send("Emulation.setEmulatedMedia", { features: [{ name: "hover", value: "hover" }, { name: "pointer", value: "fine" }, { name: "prefers-color-scheme", value: theme }, { name: "prefers-reduced-motion", value: motion }] });
      await media("no-preference");
      for (const path of [`/${lang}`, `/${lang}/download`]) {
        await open(path, theme);
        const t = await evaluate(() => {
          const lines = [...document.querySelectorAll(".ef-term__line")];
          const dim = lines.filter((line) => { for (let e = line; e; e = e.parentElement) { const s = getComputedStyle(e); if (s.opacity !== "1" || s.visibility !== "visible") return true; } return false; });
          return { lines: lines.length, dim: dim.length };
        });
        report(t.lines > 0 && t.dim === 0, "text", `${w}px ${theme} ${path}`, `${t.lines} terminal lines, ${t.dim} not shown`);
      }
      await media("reduce");

      // 4. focus, on the catalog field here and on the docs home
      for (const [path, field] of [[`/${lang}`, ".cat-field"], [`/${lang}/docs`, ".docs-search__field"]]) {
        await open(path, theme);
        await evaluate(() => { document.activeElement?.blur(); window.scrollTo(0, 0); });
        let reached = false;
        for (let i = 0; i < 80 && !reached; i++) {
          await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 });
          await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 });
          reached = await evaluate((f) => !!document.activeElement?.matches(`${f} input`), field);
        }
        const f = reached
          ? await evaluate((sel) => {
              const wrap = document.querySelector(sel);
              const els = [wrap, ...wrap.querySelectorAll("*")];
              const rings = els.filter((e) => {
                const s = getComputedStyle(e);
                return (s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0) || s.boxShadow !== "none";
              });
              return { count: rings.length, onField: rings[0] === wrap, input: document.activeElement === wrap.querySelector("input") };
            }, field)
          : null;
        report(!!f && f.count === 1 && f.onField && f.input, "focus", `${where} ${field}`,
          f ? `${f.count} ring(s), on the field ${f.onField}, focus in the input ${f.input}` : "Tab never reached the input");
        // one line: a strip across the field's left edge at mid height, from a screenshot; count the colour runs that
        // differ from both the page and the field ground, and measure the ring against the page
        if (f) {
          const box = await evaluate((sel) => { const r = document.querySelector(sel).getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY + r.height / 2 }; }, field);
          // the clip is in page coordinates; Tab may have scrolled the field down the page
          const shot = await send("Page.captureScreenshot", { format: "png", clip: { x: Math.max(0, box.x - 12), y: box.y, width: 24, height: 1, scale: 1 } });
          const px = decodePng(Buffer.from(shot.data, "base64"))[0];
          const same = (p, q) => p.every((v, i) => Math.abs(v - q[i]) <= 24);
          const page = px[0], ground = px[px.length - 1];
          let runs = 0, inRun = false, ring = null;
          for (const p of px) {
            const odd = !same(p, page) && !same(p, ground);
            if (odd && !inRun) { runs++; ring ??= p; }
            inRun = odd;
          }
          const lum = (p) => { const c = p.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
          const scan = { runs, ratio: ring ? (Math.max(lum(ring), lum(page)) + 0.05) / (Math.min(lum(ring), lum(page)) + 0.05) : 0 };
          report(scan.runs === 1 && scan.ratio >= 3, "one line", `${where} ${field}`, `${scan.runs} line(s) across the left edge, ring contrast ${scan.ratio.toFixed(2)}:1 against the page`);
        }
      }
    }
  }
}
ws.close();
console.log(bad ? `${bad} check(s) fail` : "every check holds");
process.exit(bad ? 1 : 0);
