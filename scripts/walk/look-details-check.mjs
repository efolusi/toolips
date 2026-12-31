// look-details-check.mjs: measures the layout details of the site in a browser, at 390 and 1440 px, light and dark, EN and ID,
// and the ones that change with the columns (9, 10) at 900 px too.
// Usage: node look-details-check.mjs <base url> <devtools port of the Chrome that chrome.mjs starts>
// 1. join:     the moving strip of words is gone, and the hero band meets the catalog at the section rhythm
//              (the catalog's top padding equals the top padding of the #local section, and nothing stands between).
// 2. hover:    on a catalog row with an Experimental tag, under the pointer, the row's ground contains the tag; the tag
//              stands after the name and the command, at the end of the row and centred on it; the gaps between the rows are equal.
// 3. terminal: a terminal in a page card is as far from the card's edges, or from the part beside it, on all four sides.
// 4. focus:    with keyboard focus in a search field (docs home, catalog), one element of the field draws a ring.
// 4b. one line: across a focused field's left edge exactly one colour run differs from the page and the field
//              ground, and that ring has 3:1 or more against the page.
// 5. lone:     a catalog card left alone by a filter is as wide as a card of the full grid.
// 6. fit:      no catalog card is taller than its content: the space under its last part is its own bottom padding.
// 7. command:  the install line shows whole in its field (home, download), on as many rows as it needs.
// 8. text:     every line of every terminal shows at full opacity, with motion on and before anything scrolls it into view.
// 9. columns:  the catalog has 3, 2 or 1 columns, filled in DOM order; two cards of a column are the grid's gap apart; at
//              1440 px the columns of the whole catalog end within ENDS of the grid's height of each other.
// 9b. paint:   a card moved past its column's edge, as in the glide after a filter, is not cut there.
// 10. install: the copy field of the download page starts within 40 px under the lead and stays in the text column.
// 11. phone:   a card shows its available tools before its coming ones, with a Show all button for the rest; no such
//              button shows while only coming tools show, or during a search.
// Equal means within 1 px. Prints one line per check and exits 1 on a fault. Reduced motion is emulated, so no
// entrance transform moves a box while it is measured.
import { decodePng } from "./png.mjs";
import { navigate, settled } from "./wait.mjs";
const [base, port] = process.argv.slice(2);
const widths = [390, 1440];
const themes = ["light", "dark"];
const langs = ["en", "id"];
/** How far apart the columns may end, as a share of the grid's height. By a count of the rows and heads of v1.5.2 they
 *  end 4% apart at 1440 px; the rest is room for a few names that wrap. Above it, the kinds need another order
 *  (src/lib/catalog.json). */
const ENDS = 0.06;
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

// 9. columns; `whole` when no filter is on, so the ends of the columns count
async function columns(w, where, whole) {
  const c = await evaluate(() => {
    const grid = document.querySelector(".cat-grid"), gap = parseFloat(getComputedStyle(grid).columnGap);
    const cards = [...grid.querySelectorAll(".cat-cell > .ef-feature-card")].filter((e) => e.getClientRects().length).map((e) => ({ kind: e.parentElement.dataset.kind, r: e.getBoundingClientRect() }));
    const cols = [];
    let ordered = true;
    for (const card of cards) {
      const col = cols.find((x) => Math.abs(x[0].r.left - card.r.left) <= 1);
      if (!col) { ordered &&= !cols.length || card.r.left > cols.at(-1)[0].r.left; cols.push([card]); }
      else { ordered &&= col === cols.at(-1) && card.r.top > col.at(-1).r.top; col.push(card); }
    }
    const ends = cols.map((x) => x.at(-1).r.bottom), top = Math.min(...cards.map((x) => x.r.top));
    return {
      gap, ordered,
      cols: cols.map((x) => x.map((card) => card.kind).join("+")),
      gaps: cols.flatMap((x) => x.slice(1).map((card, i) => card.r.top - x[i].r.bottom)),
      heights: ends.map((e) => Math.round(e - top)),
      spread: (Math.max(...ends) - Math.min(...ends)) / (Math.max(...ends) - top),
    };
  });
  const want = w > 1100 ? 3 : w > 760 ? 2 : 1;
  const ok = c.ordered && c.gap > 0 && c.gaps.every((g) => near(g, c.gap)) && (whole ? c.cols.length === want : c.cols.length <= want) && (!whole || w !== 1440 || c.spread <= ENDS);
  report(ok, "columns", where, `${c.cols.join(" | ")}, in DOM order ${c.ordered}, gaps ${c.gaps.map((g) => g.toFixed(1)).join("/")} (grid ${c.gap}), heights ${c.heights.join("/")}, ends ${(c.spread * 100).toFixed(1)}% apart`);
}

// 9b. paint: moves the first card 30 px over the gap beside it, and the first card of the second column 20 px above its
// column's top, and reads pixels of the part outside the column: they have the colour of the card's own padding
async function paint(where) {
  const spot = await evaluate(() => {
    const cells = [...document.querySelectorAll(".cat-cell")].filter((c) => c.getClientRects().length);
    window.scrollTo({ top: cells[0].getBoundingClientRect().top + scrollY - 300, behavior: "instant" });
    const second = cells.find((c) => c.getBoundingClientRect().left > cells[0].getBoundingClientRect().left + 1);
    if (!second) return null;
    const page = (c) => { const r = c.firstElementChild.getBoundingClientRect(); return { left: r.left + scrollX, right: r.right + scrollX, top: r.top + scrollY }; };
    const at = { a: page(cells[0]), b: page(second) };
    cells[0].style.setProperty("transform", "translateX(30px)");
    second.style.setProperty("transform", "translateY(-20px)");
    return at;
  });
  if (!spot) return report(false, "paint", where, "the catalog has one column");
  await settled(send);
  const read = async (x, y, width) => decodePng(Buffer.from((await send("Page.captureScreenshot", { format: "png", clip: { x: Math.round(x), y: Math.round(y), width, height: 1, scale: 1 } })).data, "base64"))[0];
  const same = (strip, [ground]) => strip.every((p) => p.every((v, i) => Math.abs(v - ground[i]) <= 4));
  const side = same(await read(spot.a.right + 4, spot.a.top + 100, 18), await read(spot.a.left + 40, spot.a.top + 100, 1));
  const above = same(await read(spot.b.left + 60, spot.b.top - 10, 8), await read(spot.b.left + 60, spot.b.top + 5, 1));
  await evaluate(() => { for (const c of document.querySelectorAll(".cat-cell")) c.style.removeProperty("transform"); });
  await settled(send);
  report(side && above, "paint", where, `whole beside its column ${side}, whole above its column ${above}`);
}

// 7. command: the first copy field of the page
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

// 7 and 10 on the download page
async function installLine(where) {
  const top = await command();
  report(!!top?.whole, "command", `${where} download`, top ? `whole ${top.whole}, ${top.rows} row(s)` : "no copy field");
  const f = await evaluate(() => {
    const inner = document.querySelector(".hero-band .ef-hero__inner"), lead = inner?.querySelector(".ef-hero__sub"), field = inner?.querySelector(".ef-copyfield");
    if (!lead || !field) return null;
    const cs = getComputedStyle(inner), i = inner.getBoundingClientRect(), l = lead.getBoundingClientRect(), r = field.getBoundingClientRect();
    const left = i.left + parseFloat(cs.paddingLeft);
    // beside the picture the text column is the first track of Meridian's Hero; above or under it, the whole row
    const right = cs.display === "grid" ? left + parseFloat(cs.gridTemplateColumns) : i.right - parseFloat(cs.paddingRight);
    return { under: r.top - l.bottom, start: r.left - l.left, over: r.right - right };
  });
  report(!!f && f.under >= 0 && f.under <= 40 && near(f.start, 0) && f.over <= 1, "install", where,
    f ? `${f.under.toFixed(1)} px under the lead, starts ${f.start.toFixed(1)} px from its edge, ends ${f.over.toFixed(1)} px past the column` : "no lead or copy field in the hero");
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
            // the end of the row is where its padding starts; the text is the name's and the command's own boxes
            after: tag.left - Math.max(code.right, a.querySelector(".cat-name").getBoundingClientRect().right),
            end: box.right - parseFloat(getComputedStyle(a).paddingRight) - tag.right,
            middle: (tag.top + tag.bottom) / 2 - (box.top + box.bottom) / 2,
            inside: tag.left >= box.left - 0.5 && tag.right <= box.right + 0.5 && tag.top >= box.top - 0.5 && tag.bottom <= box.bottom + 0.5,
            gaps,
          };
        });
        if (h.error) report(false, "hover", where, h.error);
        else {
          const tinted = !/rgba\(0, 0, 0, 0\)|transparent/.test(h.ground);
          const even = h.gaps.every((g) => near(g, h.gaps[0]));
          report(tinted && h.inside && h.after >= 8 && near(h.end, 0) && near(h.middle, 0) && even, "hover", where,
            `ground ${h.ground}, tag inside ${h.inside}, ${h.after.toFixed(1)} px after the text (want 8 or more), ${h.end.toFixed(1)} px from the row's end, ${h.middle.toFixed(1)} px off its middle, row gaps ${h.gaps.map((g) => g.toFixed(1)).join("/")}`);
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
          const cols = Number(getComputedStyle(grid).columnCount) || 1, gap = parseFloat(getComputedStyle(grid).columnGap);
          return (grid.getBoundingClientRect().width - (cols - 1) * gap) / cols;
        };
        const full = [...grid.querySelectorAll(".cat-cell")].filter((c) => !c.hidden).map((c) => c.getBoundingClientRect().width);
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

      // 9. columns, then 9b. paint
      await columns(w, `${where} whole catalog`, true);
      if (w > 760) await paint(where);

      // 11. phone, with the Coming soon filter on and off again
      const buttons = () => evaluate(() => [...document.querySelectorAll(".cat-more-btn")].filter((b) => b.getClientRects().length).length);
      const pick = async (n) => { await evaluate((i) => document.querySelectorAll(".cat-chips .cat-chip")[i].click(), n); await settled(send); };
      if (w < 761) {
        const before = await buttons();
        const mixed = await evaluate(() => [...document.querySelectorAll(".cat-list")].filter((list) => {
          const states = [...list.children].filter((li) => li.getClientRects().length).map((li) => li.dataset.state);
          return states[0] !== "available" || states.join() !== [...states].sort().join();
        }).length);
        report(before > 0 && mixed === 0, "phone", `${where} whole catalog`, `${before} Show all buttons, ${mixed} cards with a coming tool before an available one`);
      }
      await pick(2);
      const coming = await evaluate(() => [...document.querySelectorAll(".cat-item")].filter((li) => li.getClientRects().length).map((li) => li.dataset.state));
      const left = await buttons();
      report(coming.length > 0 && coming.every((s) => s === "soon") && left === 0, "phone", `${where} coming soon`, `${coming.length} rows, ${left} Show all buttons`);
      await columns(w, `${where} coming soon`, false);
      await pick(0);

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
      const searching = await buttons();
      report(searching === 0, "phone", `${where} search image`, `${searching} Show all buttons`);

      // 7. command, here and on the download page
      const home = await command();
      report(!!home?.whole, "command", `${where} home`, home ? `whole ${home.whole}, ${home.rows} row(s)` : "no copy field");
      await open(`/${lang}/download`, theme);
      await installLine(where);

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
// 9 and 10 between the phone and the wide page, where the catalog has two columns; one theme, for boxes do not change with it
await send("Emulation.setDeviceMetricsOverride", { width: 900, height: 900, deviceScaleFactor: 1, mobile: false });
for (const lang of langs) {
  const where = `900px light ${lang}`;
  await open(`/${lang}`, "light");
  await columns(900, `${where} whole catalog`, true);
  await paint(where);
  await open(`/${lang}/download`, "light");
  await installLine(where);
}
ws.close();
console.log(bad ? `${bad} check(s) fail` : "every check holds");
process.exit(bad ? 1 : 0);
