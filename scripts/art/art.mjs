// Isometric pictures of the toolips site (design rounds 1 and 2, 2026-12-23). Own world: a person's computer (a slab), the
// person at a terminal and an AI agent, the toolips unit (teal), the files it reads and writes, and the edge of
// the computer that no file crosses. Every part is a fact of Toolips v1.1.1 (illustrations.md lists them).
// Rules kept while drawing (checked by check-art.mjs and the browser check): links leave the middle of a face,
// run along the two ground axes with one bend at most, and touch a part at both ends; leaders are vertical;
// labels are chips drawn last, so nothing covers them; no glyph line runs off an axis.
// `node scripts/art/art.mjs` writes src/lib/art.json: for each picture, its desktop drawing and its phone drawing
// (fewer, larger chips), in each language. src/__tests__/art.test.ts fails when the file is not what this script
// draws, and holds every drawing to the rules above.
import { writeFileSync, readFileSync } from 'node:fs';
// Glyph widths (em) of Figtree 600 and JetBrains Mono 500, measured in headless Chrome (glyph-widths.json).
const GW = JSON.parse(readFileSync(new URL('./glyph-widths.json', import.meta.url), 'utf8'));
const textW = (s, mono, fs) => [...s].reduce((a, ch) => a + ((mono ? GW.mono : GW.sans)[ch] ?? 0.6), 0) * fs;

const C = Math.cos(Math.PI / 6), S = 0.5;
const f = (n) => Math.round(n * 10) / 10;
const N = { top: 'var(--art-top)', left: 'var(--art-left)', right: 'var(--art-right)' };
const AC = { top: 'var(--art-ac-top)', left: 'var(--art-ac-left)', right: 'var(--art-ac-right)' };
const SL = { top: 'var(--art-slab)', left: 'var(--art-left)', right: 'var(--art-right)' };
const OKC = { top: 'var(--art-ok)', left: 'var(--art-ok)', right: 'var(--art-ok)' };
const STOP = { top: 'var(--art-stop)', left: 'var(--art-stop)', right: 'var(--art-stop)' };

export function scene(opt) {
  const { phone = false } = opt;
  const items = [], links = [], labels = [], pts = [], obs = [], linkSegs = [], parts = [], linkDefs = [], faults = [];
  let ground = false;
  const G = opt.G || 1;
  const p = (x, y, z = 0) => { const q = [(x - y) * C * G, ((x + y) * S - z) * G]; pts.push(q); return q; };
  const d = (ps, close) => 'M' + ps.map((q) => f(q[0]) + ' ' + f(q[1])).join(' L') + (close ? ' Z' : '');
  const poly = (ps, fill, extra = '') => items.push(`<path d="${d(ps, true)}" fill="${fill}"${extra}/>`);
  const line = (ps, stroke = 'var(--art-ink)', w = 1.4, extra = '') => items.push(`<path d="${d(ps)}" fill="none" stroke="${stroke}" stroke-width="${w}"${extra}/>`);
  const box = (x, y, z, w, dd, h, c = N, extra = '') => {
    const t = z + h;
    poly([p(x, y, t), p(x + w, y, t), p(x + w, y + dd, t), p(x, y + dd, t)], c.top, extra);
    poly([p(x + w, y, z), p(x + w, y + dd, z), p(x + w, y + dd, t), p(x + w, y, t)], c.right, extra);
    poly([p(x, y + dd, z), p(x + w, y + dd, z), p(x + w, y + dd, t), p(x, y + dd, t)], c.left, extra);
    if (!ground) obs.push([p(x, y, t), p(x + w, y, t), p(x + w, y, z), p(x + w, y + dd, z), p(x, y + dd, z), p(x, y + dd, t)]);
    const part = { fp: { x, y, w, d: dd }, top: t };
    if (!ground) parts.push(part.fp);
    return part;
  };
  // a part that is not built yet: its outline only, dashed, on a faint teal wash
  const ghost = (x, y, z, w, dd, h) => {
    const t = z + h, ex = ' stroke="var(--accent-edge)" stroke-dasharray="4 4"';
    poly([p(x, y, t), p(x + w, y, t), p(x + w, y, z), p(x + w, y + dd, z), p(x, y + dd, z), p(x, y + dd, t)], 'var(--art-slab)', ' stroke="none"');
    parts.push({ x, y, w, d: dd });
    poly([p(x, y, t), p(x + w, y, t), p(x + w, y + dd, t), p(x, y + dd, t)], 'var(--art-soon)', ex);
    poly([p(x + w, y, z), p(x + w, y + dd, z), p(x + w, y + dd, t), p(x + w, y, t)], 'var(--art-soon)', ex);
    poly([p(x, y + dd, z), p(x + w, y + dd, z), p(x + w, y + dd, t), p(x, y + dd, t)], 'var(--art-soon)', ex);
    obs.push([p(x, y, t), p(x + w, y, t), p(x + w, y, z), p(x + w, y + dd, z), p(x, y + dd, z), p(x, y + dd, t)]);
    return { fp: { x, y, w, d: dd }, top: t };
  };
  const slab = (x, y, w, dd, h = 10) => { ground = true; const b = box(x, y, -h, w, dd, h, SL); ground = false; return b; };
  const rectObs = (x0, y0, x1, y1) => obs.push([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
  // text bars on a top face: lines along the x axis, so they stay on the projection
  const bars = (x, y, z, w, n, gap = 6, col = 'var(--art-ink)', lead = 'var(--accent-edge)') => {
    for (let i = 0; i < n; i++) line([p(x, y + i * gap, z), p(x + (i === 0 ? w * 0.55 : i % 2 ? w : w * 0.75), y + i * gap, z)], i === 0 ? lead : col, i === 0 ? 2 : 1.1);
  };
  // a PDF: a sheet with its corner and text bars; stack = several sheets
  const pdf = (x, y, z, w = 30, dd = 38, n = 1) => {
    for (let i = 0; i < n; i++) box(x + i * 2, y - i * 2, z + i * 3, w, dd, 2.4, N);
    const zt = z + (n - 1) * 3 + 2.4, ox = x + (n - 1) * 2, oy = y - (n - 1) * 2;
    poly([p(ox + 4, oy + 4, zt), p(ox + 14, oy + 4, zt), p(ox + 14, oy + 10, zt), p(ox + 4, oy + 10, zt)], 'var(--art-stop)');
    bars(ox + 4, oy + 16, zt, w - 10, 3, 6);
    return { fp: { x: ox, y: oy, w, d: dd }, top: zt };
  };
  // a photo: a thin tile with a sun and a hill (filled shapes)
  const photo = (x, y, z, w = 34, dd = 28, gps = false) => {
    box(x, y, z, w, dd, 3, N);
    const t = z + 3;
    poly([p(x + 3, y + 3, t), p(x + w - 3, y + 3, t), p(x + w - 3, y + dd - 3, t), p(x + 3, y + dd - 3, t)], 'var(--art-ac-top)');
    poly([p(x + 4, y + dd - 4, t), p(x + w * 0.45, y + dd * 0.4, t), p(x + w * 0.7, y + dd - 4, t)], 'var(--art-ac-right)');
    poly([p(x + w * 0.5, y + dd - 4, t), p(x + w * 0.75, y + dd * 0.55, t), p(x + w - 4, y + dd - 4, t)], 'var(--art-ac-left)');
    const sq = p(x + w * 0.72, y + dd * 0.28, t);
    items.push(`<circle cx="${f(sq[0])}" cy="${f(sq[1])}" r="3" fill="var(--art-top)" stroke="none"/>`);
    if (gps) { const g = p(x + w * 0.25, y + dd * 0.3, t); items.push(`<path d="M${f(g[0])} ${f(g[1] - 9)} a4.5 4.5 0 0 1 4.5 4.5 c0 3.2 -4.5 7.5 -4.5 7.5 s-4.5 -4.3 -4.5 -7.5 a4.5 4.5 0 0 1 4.5 -4.5 Z" fill="var(--art-stop)" stroke="var(--art-ink)" stroke-width="1"/>`); }
    return { fp: { x, y, w, d: dd }, top: t };
  };
  // a QR code: a tile with filled squares on top
  const qr = (x, y, z, s = 30) => {
    box(x, y, z, s, s, 3, N);
    const t = z + 3, u = (s - 6) / 7;
    const on = [[0,0],[1,0],[2,0],[0,1],[2,1],[0,2],[1,2],[2,2],[4,0],[5,0],[6,0],[4,1],[6,1],[4,2],[5,2],[6,2],[0,4],[1,4],[2,4],[0,5],[2,5],[0,6],[1,6],[2,6],[4,4],[6,4],[5,5],[4,6],[6,6],[3,3],[3,5],[5,3]];
    for (const [i, j] of on) poly([p(x + 3 + i * u, y + 3 + j * u, t), p(x + 3 + (i + 1) * u, y + 3 + j * u, t), p(x + 3 + (i + 1) * u, y + 3 + (j + 1) * u, t), p(x + 3 + i * u, y + 3 + (j + 1) * u, t)], 'var(--art-ink)', ' stroke="none"');
    return { fp: { x, y, w: s, d: s }, top: t };
  };
  // a laptop: base, keyboard well, a dark screen on its far edge with output rows
  const laptop = (x, y, z, w, dd) => {
    box(x, y, z, w, dd, 3, N);
    poly([p(x + 5, y + 8, z + 3), p(x + w - 5, y + 8, z + 3), p(x + w - 5, y + dd - 10, z + 3), p(x + 5, y + dd - 10, z + 3)], 'var(--art-slab)');
    const H = dd * 0.95, P = (u, v) => p(x + u, y, z + 3 + v);
    poly([P(0, 0), P(w, 0), P(w, H), P(0, H)], 'var(--art-screen)');
    const rows = [[0.1, 0.55, 'var(--art-ac-top)'], [0.1, 0.8, 'var(--art-screen-ink)'], [0.1, 0.42, 'var(--art-ok)'], [0.1, 0.7, 'var(--art-screen-ink)'], [0.1, 0.5, 'var(--art-screen-ink)']];
    rows.forEach(([a, b, col], i) => { const v = H - 8 - i * ((H - 14) / rows.length); line([P(w * a, v), P(w * b, v)], col, 2.2); });
    obs.push([P(0, 0), P(w, 0), P(w, H), P(0, H)]);
    return { fp: { x, y, w, d: dd }, top: z + 3 + H, ax: [x + w / 2, y] };
  };
  // the AI agent: a unit with two eye lights and a mast
  const agent = (x, y, w = 44, h = 34) => {
    box(x, y, 0, w, w, h, N);
    const t = h;
    poly([p(x + 8, y + w, 12), p(x + w - 8, y + w, 12), p(x + w - 8, y + w, h - 8), p(x + 8, y + w, h - 8)], 'var(--art-screen)');
    for (const u of [0.35, 0.65]) { const e = p(x + w * u, y + w, (h + 4) / 2); items.push(`<circle cx="${f(e[0])}" cy="${f(e[1])}" r="3" fill="var(--art-ac-top)" stroke="none"/>`); }
    line([p(x + w / 2, y + w / 2, t), p(x + w / 2, y + w / 2, t + 14)]);
    const tip = p(x + w / 2, y + w / 2, t + 16);
    items.push(`<circle cx="${f(tip[0])}" cy="${f(tip[1])}" r="3.4" fill="var(--art-ac-left)"/>`);
    rectObs(tip[0] - 5, tip[1] - 5, tip[0] + 5, p(x + w / 2, y + w / 2, t)[1]);
    return { fp: { x, y, w, d: w }, top: t + 18 };
  };
  // the toolips unit: a teal block with a prompt glyph (filled shapes) on its top
  const unit = (x, y, w, dd, h) => {
    box(x, y, 0, w, dd, h, AC);
    const t = h, cx = x + w / 2, cy = y + dd / 2;
    // the chevron as a filled band along the two ground axes, the cursor as a bar along x
    poly([p(cx - 12, cy - 10, t), p(cx - 2, cy - 10, t), p(cx - 2, cy, t), p(cx - 6, cy, t), p(cx - 6, cy - 6, t), p(cx - 12, cy - 6, t)], 'var(--art-ink)', ' stroke="none"');
    poly([p(cx + 2, cy + 4, t), p(cx + 14, cy + 4, t), p(cx + 14, cy + 8, t), p(cx + 2, cy + 8, t)], 'var(--art-ink)', ' stroke="none"');
    return { fp: { x, y, w, d: dd }, top: t };
  };
  const folder = (x, y, z, w, dd, h = 20) => {
    box(x, y, z, w, dd, h, AC);
    box(x, y + 4, z + h, w * 0.4, dd - 8, 4, AC);
    return { fp: { x, y, w, d: dd }, top: z + h };
  };
  const tower = (x, y, h, c = N) => {
    box(x, y, 0, 28, 28, h, c);
    for (let i = 1; i <= 3; i++) { const zz = (h * i) / 4; line([p(x + 28, y + 5, zz), p(x + 28, y + 23, zz)]); }
    return { fp: { x, y, w: 28, d: 28 }, top: h };
  };
  const cloud = (x, y, z) => {
    const ce = p(x, y, z);
    items.push(`<path d="M${f(ce[0] - 30)} ${f(ce[1] + 10)} a13 13 0 0 1 5 -25 a18 18 0 0 1 33 -4 a13 13 0 0 1 20 15 a11 11 0 0 1 -3 14 Z" fill="var(--art-top)"/>`);
    pts.push([ce[0] - 36, ce[1] - 34], [ce[0] + 36, ce[1] + 14]);
    rectObs(ce[0] - 32, ce[1] - 30, ce[0] + 32, ce[1] + 12);
  };
  const seal = (x, y, z, r = 12) => {
    const ce = p(x, y, z);
    items.push(`<ellipse cx="${f(ce[0])}" cy="${f(ce[1])}" rx="${f(r * C * Math.SQRT2)}" ry="${f(r * S * Math.SQRT2)}" fill="var(--art-ok)"/>`);
    // the tick as a filled band, two ground axes
    poly([p(x - 4, y - 1, z), p(x, y - 1, z), p(x, y + 3, z), p(x + 7, y + 3, z), p(x + 7, y + 6, z), p(x - 4, y + 6, z)], 'var(--art-top)', ' stroke="none"');
  };
  // a link between two parts: on the ground, from the centre of one footprint to the centre of the other, along
  // the axes with one bend at most (order 'xy' runs along x first). Painted before every part, so each part
  // hides it. out() checks that it crosses no third part and that a stretch of 4 dashes or more shows.
  const cen = (part) => [part.fp.x + part.fp.w / 2, part.fp.y + part.fp.d / 2];
  const link = (a, b, o = {}) => {
    const kind = o.kind || 'acc';
    const [ca, cb] = [cen(a), cen(b)];
    const ws = Math.abs(ca[0] - cb[0]) < 0.01 || Math.abs(ca[1] - cb[1]) < 0.01 ? [ca, cb] : (o.order === 'yx' ? [ca, [ca[0], cb[1]], cb] : [ca, [cb[0], ca[1]], cb]);
    linkDefs.push({ ws, a: a.fp, b: b.fp, kind, on: (o.on || []).map((q) => q.fp) });
  };
  const inFp = (q, r) => q.x >= r.x - 0.01 && q.y >= r.y - 0.01 && q.x + q.w <= r.x + r.w + 0.01 && q.y + q.d <= r.y + r.d + 0.01;
  const segHitsFp = ([x1, y1], [x2, y2], r) => {
    const [lx, hx, ly, hy] = [Math.min(x1, x2), Math.max(x1, x2), Math.min(y1, y2), Math.max(y1, y2)];
    return hx > r.x + 0.5 && lx < r.x + r.w - 0.5 && hy > r.y + 0.5 && ly < r.y + r.d - 0.5;
  };
  const drawLinks = () => {
    for (const L of linkDefs) {
      const col = L.kind === 'stop' ? 'var(--art-stop)' : L.kind === 'ok' ? 'var(--art-ok)' : 'var(--accent-edge)';
      const q = L.ws.map(([x, y]) => p(x, y, 0));
      // 3: no third part; a part standing on an end part (or named in `on`) is that end's load
      for (const r of parts) {
        if (r === L.a || r === L.b || inFp(r, L.a) || inFp(r, L.b) || L.on.includes(r)) continue;
        for (let i = 1; i < L.ws.length; i++) if (segHitsFp(L.ws[i - 1], L.ws[i], r)) faults.push(`link crosses a third part at ${JSON.stringify(r)}`);
      }
      // 4: the longest stretch no part hides, in screen px (one dash and gap: 11 px)
      const samp = [];
      for (let i = 1; i < q.length; i++) { const [a, b] = [q[i - 1], q[i]]; const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])); for (let k = 0; k <= n; k++) samp.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); }
      let run = 0, best = 0, bestEnd = 0;
      samp.forEach((pt, i) => { if (obs.some((pl) => inPoly(pt, pl))) run = 0; else { run++; if (run > best) { best = run; bestEnd = i; } } });
      if (best < 44) faults.push(`link ${JSON.stringify(L.ws.map((q) => q.map(Math.round)))} shows only ${best} px (4 dashes need 44)`);
      for (let i = 1; i < q.length; i++) linkSegs.push([q[i - 1], q[i]]);
      links.push(`<path class="flow" d="${d(q)}" fill="none" stroke="${col}" stroke-width="2.4" stroke-linecap="round"/>`);
      const mid = samp[Math.max(0, bestEnd - Math.floor(best / 2))];
      if (mid) links.push(`<circle class="pulse" cx="${f(mid[0])}" cy="${f(mid[1])}" r="4.5" fill="${col}" stroke="var(--art-top)" stroke-width="1.5"/>`);
    }
  };
  // a chip with a vertical leader down to a point of the world. The chip's place is searched in out(): the
  // lowest lift and the smallest sideways shift where the chip covers no part, no link and no other chip, and
  // its leader crosses no part but the one it points at.
  const label = (text, at, o = {}) => {
    if (phone && o.phone === false) return;
    if (phone && o.m) text = o.m;
    const k = phone ? 1.85 : 1;
    const mono = !!o.mono, fs = (mono ? 11.5 : 12) * k;
    const w = Math.round(textW(text, mono, fs) + 20 * k), h = Math.round(24 * k);
    if (!Array.isArray(at)) at = at.ax ? [...at.ax, at.top] : [at.fp.x + at.fp.w / 2, at.fp.y + at.fp.d / 2, at.top];
    const q = [(at[0] - at[1]) * C * G, ((at[0] + at[1]) * S - at[2]) * G];
    labels.push({ text, cls: ['lbl', mono ? 'mono' : '', o.kind || ''].filter(Boolean).join(' '), w, h, fs, ax: q[0], ay: q[1], lift: (o.lift ?? 16) * (phone ? 1.3 : 1), dx: (o.dx ?? 0) * (phone ? 1.5 : 1) });
  };
  const inPoly = (pt, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) c = !c; } return c; };
  const segX = (a, b, c, e) => { const o = (p1, p2, p3) => Math.sign((p2[0] - p1[0]) * (p3[1] - p1[1]) - (p2[1] - p1[1]) * (p3[0] - p1[0])); return o(a, b, c) !== o(a, b, e) && o(c, e, a) !== o(c, e, b); };
  const rectHits = (r, poly) => {
    const [x0, y0, x1, y1] = r, rp = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    if (poly.some(([x, y]) => x > x0 && x < x1 && y > y0 && y < y1)) return true;
    if (rp.some((c) => inPoly(c, poly))) return true;
    for (let i = 0; i < poly.length; i++) for (let j = 0; j < 4; j++) if (segX(poly[i], poly[(i + 1) % poly.length], rp[j], rp[(j + 1) % 4])) return true;
    return false;
  };
  const boxesMeet = (a, b) => !(a[2] < b[0] || a[0] > b[2] || a[3] < b[1] || a[1] > b[3]);
  const placeOrder = (order) => {
    const placed = []; let fails = [], total = 0;
    for (const l of order) {
      const own = obs.filter((pl) => inPoly([l.ax, l.ay + 0.5], pl) || inPoly([l.ax, l.ay - 0.5], pl));
      let best = null, bestCost = Infinity; const why = { obs: 0, link: 0, chip: 0, lead: 0 };
      // the leader meets the straight part of the chip's bottom edge, never a rounded end (radius h / 2)
      const lim = Math.max(0, l.w / 2 - l.h / 2 - 1), dxs = [Math.max(-lim, Math.min(lim, l.dx))];
      for (let v = 0; v <= lim; v += 6) dxs.push(v, -v);
      for (let lift = l.lift; lift <= l.lift + 220; lift += 4) for (const dx of dxs) {
        const x = l.ax + dx - l.w / 2, y = l.ay - lift - l.h, r = [x - 6, y - 6, x + l.w + 6, y + l.h + 6];
        if (obs.some((pl) => rectHits(r, pl))) { why.obs++; continue; }
        if (linkSegs.some(([a, b]) => rectHits(r, [a, b, [b[0] + 0.01, b[1] + 0.01], [a[0] + 0.01, a[1] + 0.01]]))) { why.link++; continue; }
        if (placed.some((o) => !(r[2] + 2 < o.x || r[0] - 2 > o.x + o.w || r[3] + 2 < o.y || r[1] - 2 > o.y + o.h))) { why.chip++; continue; }
        // A chip never covers the leader line of a chip placed before it.
        if (placed.some((o) => o.lead[3] > o.lead[1] && boxesMeet(r, o.lead))) { why.lead++; continue; }
        const lead = [l.ax - 0.5, y + l.h, l.ax + 0.5, l.ay - 6];
        if (placed.some((o) => !(lead[2] < o.x || lead[0] > o.x + o.w || lead[3] < o.y || lead[1] > o.y + o.h))) { why.lead++; continue; }
        if (lead[3] > lead[1] && linkSegs.some(([a, b]) => rectHits(lead, [a, b, [b[0] + 0.01, b[1] + 0.01], [a[0] + 0.01, a[1] + 0.01]]))) { why.link++; continue; }
        const crosses = lead[3] > lead[1] ? obs.filter((pl) => !own.includes(pl) && rectHits(lead, pl)).length : 0;
        const cost = lift + 0.25 * Math.abs(dx - l.dx) + 70 * crosses;
        if (cost < bestCost) { bestCost = cost; best = { x, y, lead }; }
      }
      total += bestCost === Infinity ? 1e4 : bestCost;
      if (!best) { fails.push('no free place for chip ' + JSON.stringify(l.text) + ' ' + JSON.stringify(why)); const y = l.ay - l.lift - l.h; best = { x: l.ax + l.dx - l.w / 2, y, lead: [l.ax - 0.5, y + l.h, l.ax + 0.5, l.ay - 6] }; }
      Object.assign(l, best); placed.push(l);
    }
    return { fails, total, pos: order.map((l) => [l, l.x, l.y]) };
  };
  const place = () => {
    const orders = [labels, [...labels].sort((a, b) => b.ay - a.ay), [...labels].sort((a, b) => a.ay - b.ay), [...labels].sort((a, b) => a.ax - b.ax), [...labels].sort((a, b) => b.ax - a.ax), [...labels].sort((a, b) => b.w - a.w), [...labels].sort((a, b) => b.lift - a.lift || a.ax - b.ax)];
    let best = null;
    for (const o of orders) { const r = placeOrder(o); if (!best || r.fails.length < best.fails.length || (r.fails.length === best.fails.length && r.total < best.total)) best = r; }
    for (const [l, x, y] of best.pos) { l.x = x; l.y = y; pts.push([x - 2, y - 2], [x + l.w + 2, y + l.h + 2]); }
    faults.push(...best.fails);
  };
  const out = (pad = 10) => {
    { const xs = pts.map((q) => q[0]); globalThis.__geomW = Math.max(...xs) - Math.min(...xs); }
    if (opt.measure) return '';
    drawLinks();
    place();
    faults.push(...coverFaults(labels));
    if (faults.length) console.warn('  ' + opt.name + ': ' + faults.join('; '));
    globalThis.__artFaults = (globalThis.__artFaults || 0) + faults.length;
    const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
    const minx = Math.min(...xs) - pad, maxx = Math.max(...xs) + pad, miny = Math.min(...ys) - pad, maxy = Math.max(...ys) + pad;
    const lab = labels.map((l) => `<g class="${l.cls}"><path class="leader" d="M${f(l.ax)} ${f(l.y + l.h)} L${f(l.ax)} ${f(l.ay)}"/><circle cx="${f(l.ax)}" cy="${f(l.ay)}" r="2.6" fill="var(--art-ink)" stroke="none"/><rect x="${f(l.x)}" y="${f(l.y)}" width="${l.w}" height="${l.h}" rx="${f(l.h / 2)}"/><text x="${f(l.x + l.w / 2)}" y="${f(l.y + l.h / 2 + 0.5)}" text-anchor="middle" font-size="${f(l.fs)}">${l.text.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text></g>`).join('');
    // the slab and the ground parts first, then the links, then every standing part, then the chips
    const [ground, stand] = [items.slice(0, opt.groundCount ?? 0), items.slice(opt.groundCount ?? 0)];
    return `<svg viewBox="${f(minx)} ${f(miny)} ${f(maxx - minx)} ${f(maxy - miny)}" width="${Math.round(maxx - minx)}" height="${Math.round(maxy - miny)}" fill="none" stroke="var(--art-ink)" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${opt.alt.replace(/"/g, '&quot;')}">${ground.join('')}<g class="links">${links.join('')}</g>${stand.join('')}${lab}</svg>`;
  };
  return { p, poly, line, box, ghost, slab, bars, pdf, photo, qr, laptop, agent, unit, folder, tower, cloud, seal, link, label, out, mark: () => items.length, setGround: (n) => { opt.groundCount = n; } };
}

// The words in the pictures, by language (EN, ID).
const W = {
  en: {
    you: 'you, in a terminal', youM: 'you', agent: 'your AI agent', agentM: 'AI agent', noUploadM: 'no upload', homeM: 'every project', projectM: 'this folder', namedM: 'your host', staysM: 'stays', uploadM: 'leaves', onlineM: 'converter', files: 'your files', computer: 'your computer', noUpload: 'no upload',
    local: 'no network', named: 'the host you name',
    localAlt: 'The document, image, file and security commands stay inside your computer; only the network command reaches out, to the one host you name.',
    exists: 'exit 8: out.pdf exists', dry: '--dry-run: would write merged.pdf', inputs: 'a.pdf, b.pdf',
    safeAlt: 'A second run stops at the out.pdf that is already there with exit 8, and a dry run shows merged.pdf as a dashed outline: nothing is written.',
    person: 'you', needs: 'exit 6: NEEDS_PERSON', home: 'skill for every project', project: 'skill for this folder',
    agentAlt: 'You install the agent skill for the whole computer; your AI agent is stopped there with NEEDS_PERSON and may install it only for the folder it works in.',
    release: 'GitHub release v1.1.1', check: 'signed checksums.txt', bin: 'toolips on your computer', inst: 'install.sh',
    dlAlt: 'install.sh downloads the release from GitHub, checks it against the signed checksums.txt, and puts one Toolips file on your computer.',
    cli: 'command line: free', paid: 'paid plan', soon: 'Coming soon',
    priceAlt: 'Two plinths: the command line, free under AGPL-3.0, standing; the paid plan as a dashed outline marked Coming soon.',
    online: 'online converter', upload: 'your file leaves', stays: 'your file stays', them: 'their server',
    cmpAlt: 'Left: a file leaves your computer for the server of an online converter. Right: Toolips does the job on your computer and the file stays.',
    root: 'toolips', docsAlt: 'The Toolips command tree: one command with seven types on it, document, image, file, data, text, network and security.',
    batch: 'photos/*.jpg', web: 'web/ (one result per file)', batchAlt: 'Three photos of one folder go through Toolips in one run; each gets its own result in web/.',
  },
  id: {
    you: 'Anda, di terminal', youM: 'Anda', agent: 'agen AI Anda', agentM: 'agen AI', noUploadM: 'tak diunggah', homeM: 'semua proyek', projectM: 'folder ini', namedM: 'host Anda', staysM: 'tetap', uploadM: 'keluar', onlineM: 'konverter', files: 'file Anda', computer: 'komputer Anda', noUpload: 'tanpa unggahan',
    local: 'tanpa jaringan', named: 'host yang Anda sebut',
    localAlt: 'Perintah document, image, file, dan security tetap di dalam komputer Anda; hanya perintah network yang keluar, ke satu host yang Anda sebut.',
    exists: 'exit 8: out.pdf sudah ada', dry: '--dry-run: akan menulis merged.pdf', inputs: 'a.pdf, b.pdf',
    safeAlt: 'Jalan kedua berhenti di out.pdf yang sudah ada dengan exit 8, dan dry run menampilkan merged.pdf sebagai garis putus-putus: tidak ada yang ditulis.',
    person: 'Anda', needs: 'exit 6: NEEDS_PERSON', home: 'skill untuk semua proyek', project: 'skill untuk folder ini',
    agentAlt: 'Anda memasang skill agen untuk seluruh komputer; agen AI Anda dihentikan di sana dengan NEEDS_PERSON dan hanya boleh memasangnya untuk folder tempatnya bekerja.',
    release: 'rilis GitHub v1.1.1', check: 'checksums.txt bertanda tangan', bin: 'toolips di komputer Anda', inst: 'install.sh',
    dlAlt: 'install.sh mengunduh rilis dari GitHub, memeriksanya dengan checksums.txt yang bertanda tangan, lalu memasang satu file Toolips di komputer Anda.',
    cli: 'command line: gratis', paid: 'paket berbayar', soon: 'Segera hadir',
    priceAlt: 'Dua alas: command line, gratis dengan AGPL-3.0, berdiri; paket berbayar sebagai garis putus-putus bertanda Segera hadir.',
    online: 'konverter daring', upload: 'file Anda keluar', stays: 'file Anda tetap di sini', them: 'server mereka',
    cmpAlt: 'Kiri: file keluar dari komputer Anda ke server konverter daring. Kanan: Toolips mengerjakannya di komputer Anda dan file tetap di sana.',
    root: 'toolips', docsAlt: 'Pohon perintah Toolips: satu perintah dengan tujuh jenis, document, image, file, data, text, network, dan security.',
    batch: 'photos/*.jpg', web: 'web/ (satu hasil per file)', batchAlt: 'Tiga foto dari satu folder diproses Toolips dalam satu kali jalan; masing-masing mendapat hasilnya sendiri di web/.',
  },
};

const SCENES = {
  local(t, phone, x = {}) {
    const s = scene({ phone, alt: t.localAlt, name: 'local', ...x });
    s.slab(0, 0, 340, 380, 12);
    s.slab(410, 282, 64, 64, 8);
    s.slab(10, 10, 250, 250, 0.01);
    s.setGround(s.mark());
    const names = ['document', 'image', 'file', 'security'];
    const blocks = names.map((n, i) => s.box(20 + i * 62, 206 - i * 62, 3, 46, 44, 22 + (i % 2) * 6, N));
    const H = s.tower(428, 300, 64);
    const Nw = s.unit(266, 286, 56, 56, 40);
    s.link(Nw, H);
    names.forEach((n, i) => s.label(n, blocks[i], { mono: true }));
    s.label('network', Nw, { mono: true, kind: 'acc' });
    s.label(t.local, { fp: { x: 30, y: 30, w: 40, d: 40 }, top: 0 }, { phone: false });
    s.label(t.named, H, { m: t.namedM });
    return s.out();
  },
  safe(t, phone, x = {}) {
    const s = scene({ phone, alt: t.safeAlt, name: 'safe', ...x });
    s.slab(-70, 0, 480, 280, 12);
    s.setGround(s.mark());
    const O = s.box(326, 20, 0, 68, 68, 3, SL);
    const o = s.pdf(342, 32, 3, 34, 44, 2);
    const S = s.box(258, 42, 0, 8, 24, 26, STOP);
    const P = s.box(-60, 26, 0, 68, 56, 3, SL);
    s.pdf(-54, 32, 3, 26, 32, 1);
    s.pdf(-24, 32, 3, 26, 32, 1);
    const E = s.unit(120, 26, 56, 56, 46);
    const G = s.ghost(126, 226, 0, 44, 26, 30);
    s.link(P, E); s.link(E, S, { kind: 'stop' });
    s.link(E, G);
    s.label(t.inputs, P, { mono: true, m: 'a.pdf b.pdf' });
    s.label('toolips', E, { mono: true, kind: 'acc' });
    s.label(t.exists, S, { mono: true, kind: 'stop', m: 'exit 8' });
    s.label('out.pdf', o, { mono: true, phone: false });
    s.label(t.dry, G, { mono: true, m: '--dry-run' });
    return s.out();
  },
  agent(t, phone, x = {}) {
    const s = scene({ phone, alt: t.agentAlt, name: 'agent', ...x });
    s.slab(30, 60, 470, 240, 12);
    s.setGround(s.mark());
    const H = s.folder(260, 90, 0, 80, 80, 26);
    const A = s.agent(68, 108);
    const S = s.box(196, 118, 0, 8, 24, 24, STOP);
    const L = s.laptop(400, 105, 0, 70, 50);
    const Pj = s.folder(60, 230, 0, 60, 40, 18);
    s.link(A, S, { kind: 'stop' });
    s.link(A, Pj, { kind: 'ok' });
    s.link(L, H, { kind: 'ok' });
    s.label(t.agent, A, { m: t.agentM });
    s.label(t.needs, S, { mono: true, kind: 'stop', m: 'exit 6' });
    s.label(t.home, H, { m: t.homeM, phone: false });
    s.label(t.project, Pj, { m: t.projectM });
    s.label(t.person, L);
    return s.out();
  },
  download(t, phone, x = {}) {
    const s = scene({ phone, alt: t.dlAlt, name: 'download', ...x });
    s.slab(-150, 120, 68, 68, 8);
    s.slab(0, 0, 330, 260, 12);
    s.setGround(s.mark());
    const R = s.tower(-130, 140, 70, N);
    const I = s.unit(20, 126, 56, 56, 34);
    const K = s.box(150, 76, 0, 58, 48, 2, SL);
    s.pdf(158, 80, 2, 34, 40, 1);
    s.seal(196, 114, 3, 9);
    const B = s.box(260, 30, 0, 40, 40, 30, AC);
    s.link(R, I); s.link(I, K, { kind: 'ok', order: 'yx' }); s.link(K, B, { order: 'yx' });
    s.label(t.release, R, { m: 'GitHub' });
    s.label(t.inst, I, { mono: true, kind: 'acc' });
    s.label(t.check, K, { mono: true, kind: 'ok', m: 'checksums.txt' });
    s.label(t.bin, B, { m: 'toolips' });
    return s.out();
  },
  pricing(t, phone, x = {}) {
    const s = scene({ phone, alt: t.priceAlt, name: 'pricing', ...x });
    s.slab(0, 0, 300, 160, 10);
    s.setGround(s.mark());
    const A = s.unit(30, 44, 80, 70, 54);
    const B = s.ghost(180, 44, 0, 80, 70, 54);
    s.label(t.cli, A);
    s.label(`${t.paid}: ${t.soon}`, B, { kind: 'soon', m: t.soon });
    return s.out();
  },
  compare(t, phone, x = {}) {
    const s = scene({ phone, alt: t.cmpAlt, name: 'compare', ...x });
    s.slab(-140, 40, 54, 54, 8);
    s.slab(0, 0, 150, 150, 10);
    s.slab(210, -40, 210, 120, 10);
    s.setGround(s.mark());
    const Tw = s.tower(-127, 53, 70, N);
    const F = s.pdf(60, 47, 0, 30, 40, 1);
    const F2 = s.pdf(226, 0, 0, 30, 40, 1);
    const E = s.unit(340, -8, 56, 56, 40);
    s.link(F, Tw, { kind: 'stop' });
    s.link(F2, E);
    s.label(t.online, Tw, { m: t.onlineM });
    s.label(t.upload, F, { kind: 'stop', m: t.uploadM });
    s.label(t.stays, F2, { kind: 'ok', m: t.staysM });
    s.label('toolips', E, { mono: true, kind: 'acc' });
    return s.out();
  },
  docs(t, phone, x = {}) {
    const s = scene({ phone, alt: t.docsAlt, name: 'docs', ...x });
    s.slab(0, 0, 744, 230, 10);
    s.setGround(s.mark());
    const names = ['document', 'image', 'file', 'data', 'text', 'network', 'security'];
    const blocks = names.map((n, i) => s.box(100 + i * 92, 22, 0, 32, 32, 18 + (i % 2) * 8, n === 'network' ? AC : N));
    const R = s.unit(14, 150, 56, 56, 40);
    blocks.forEach((b) => s.link(R, b, { order: 'xy' }));
    s.label('toolips', R, { mono: true, kind: 'acc' });
    // seven chips in one row. Desktop: every second one stands higher, so neighbours do not meet. Phone: a chip
    // is wider than the gap between two leaders, so the chips step down with the row of blocks, each a little
    // lower than the one before it and leaning right, clear of the leader on its left.
    names.forEach((n, i) => s.label(n, blocks[i], { mono: true, ...(phone ? { lift: 16 + (6 - i) * 20, dx: 25 } : { lift: i % 2 ? 80 : 16 }) }));
    return s.out();
  },
  batch(t, phone, x = {}) {
    const s = scene({ phone, alt: t.batchAlt, name: 'batch', ...x });
    s.slab(0, 0, 420, 200, 10);
    s.setGround(s.mark());
    const Fo = s.folder(14, 56, 0, 72, 88, 14);
    [0, 1, 2].forEach((i) => s.photo(22 + i * 3, 62 + i * 24, 14, 40, 20));
    const E = s.unit(170, 72, 56, 56, 40);
    const W2 = s.folder(320, 40, 0, 72, 120, 10);
    [0, 1, 2].forEach((i) => s.photo(332, 48 + i * 38, 10, 44, 30));
    s.link(Fo, E); s.link(E, W2, { kind: 'ok' });
    s.label(t.batch, Fo, { mono: true });
    s.label('toolips', E, { mono: true, kind: 'acc' });
    s.label(t.web, W2, { mono: true, kind: 'ok', m: 'web/' });
    return s.out();
  },
};


/** The placed chips' faults: a leader that meets a rounded end of its own chip (radius h / 2), a chip that covers
 * the leader line of another chip, or two chips that meet. A chip is
 * {text, x, y, w, h, ax, ay}; its leader runs straight down from (ax, y + h) to (ax, ay). */
export function coverFaults(chips) {
  const out = [];
  chips.forEach((a, i) => chips.forEach((b, j) => {
    if (i === j) {
      if (a.ax < a.x + a.h / 2 || a.ax > a.x + a.w - a.h / 2) out.push(`the leader of ${JSON.stringify(a.text)} meets a rounded end of its chip`);
      return;
    }
    const inX = b.ax > a.x && b.ax < a.x + a.w, inY = Math.min(b.ay, a.y + a.h) > Math.max(b.y + b.h, a.y);
    if (inX && inY) out.push(`chip ${JSON.stringify(a.text)} covers the leader of ${JSON.stringify(b.text)}`);
    if (i < j && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) out.push(`chips ${JSON.stringify(a.text)} and ${JSON.stringify(b.text)} meet`);
  }));
  return out;
}

export const SCENE_NAMES = Object.keys(SCENES);
// Two passes: the first measures the drawing; the second scales the world so the drawing (without chips) is as
// wide as its frame allows, while chips keep their pixel size (desktop 12 px, phone 2.1 x 12 px before the
// phone frame scales it back to 12 px or more).
const TARGET = { d: 470, m: 500 };
const TARGET_OF = { safe: { d: 420 }, local: { m: 470 }, agent: { m: 470 } };
export function render(name, lang, phone) {
  const t = W[lang];
  SCENES[name](t, phone, { measure: true, G: 1 });
  const v = phone ? 'm' : 'd', G = (TARGET_OF[name]?.[v] ?? TARGET[v]) / globalThis.__geomW;
  return SCENES[name](t, phone, { G });
}

/** Every drawing, keyed `<scene>-<lang>-<d|m>`, as src/lib/art.json holds it. */
export function drawAll() {
  const out = {};
  for (const name of SCENE_NAMES) for (const lang of ['en', 'id']) for (const phone of [false, true]) {
    out[`${name}-${lang}-${phone ? 'm' : 'd'}`] = render(name, lang, phone);
  }
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const all = drawAll();
  writeFileSync(new URL('../../src/lib/art.json', import.meta.url), JSON.stringify(all, null, 1) + '\n');
  console.log('art: wrote', Object.keys(all).length, 'drawings to src/lib/art.json');
  if (globalThis.__artFaults) { console.error('art:', globalThis.__artFaults, 'faults, see above'); process.exit(1); }
}
