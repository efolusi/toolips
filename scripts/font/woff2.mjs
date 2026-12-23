// WOFF2 to TrueType and back, with Node's own Brotli (spec: https://www.w3.org/TR/WOFF2/). Reading undoes the glyf,
// loca and hmtx transforms; writing stores every table as it is (the null transform), which costs a few per cent of
// size against a transforming encoder and needs no tool beyond Node. Used by scripts/font/subset.mjs and by the test
// that checks which characters the cut faces cover (src/__tests__/site-faces.test.ts).
import { brotliCompressSync, brotliDecompressSync, constants } from "node:zlib";

const KNOWN = ["cmap","head","hhea","hmtx","maxp","name","OS/2","post","cvt ","fpgm","glyf","loca","prep","CFF ","VORG","EBDT","EBLC","gasp","hdmx","kern","LTSH","PCLT","VDMX","vhea","vmtx","BASE","GDEF","GPOS","GSUB","EBSC","JSTF","MATH","CBDT","CBLC","COLR","CPAL","SVG ","sbix","acnt","avar","bdat","bloc","bsln","cvar","fdsc","feat","fmtx","fvar","gvar","hsty","just","lcar","mort","morx","opbd","prop","trak","Zapf","Silf","Glat","Gloc","Feat","Sill"];

class Reader {
  constructor(buf, pos = 0) { this.b = buf; this.p = pos; }
  u8() { return this.b[this.p++]; }
  u16() { const v = this.b.readUInt16BE(this.p); this.p += 2; return v; }
  i16() { const v = this.b.readInt16BE(this.p); this.p += 2; return v; }
  u32() { const v = this.b.readUInt32BE(this.p); this.p += 4; return v; }
  bytes(n) { const v = this.b.subarray(this.p, this.p + n); this.p += n; return v; }
  base128() {
    let v = 0;
    for (let i = 0; i < 5; i++) {
      const c = this.u8();
      if (i === 0 && c === 0x80) throw new Error("base128 leading zero");
      v = v * 128 + (c & 0x7f);
      if (!(c & 0x80)) return v;
    }
    throw new Error("base128 too long");
  }
  u255() {
    const c = this.u8();
    if (c === 253) return this.u16();
    if (c === 255) return this.u8() + 253;
    if (c === 254) return this.u8() + 506;
    return c;
  }
}

function withSign(flag, base) { return flag & 1 ? base : -base; }

function decodeGlyf(data) {
  const h = new Reader(data);
  h.u16();
  const optionFlags = h.u16();
  const numGlyphs = h.u16();
  h.u16(); // indexFormat: the rebuilt loca is always long (head.indexToLocFormat 1)
  const sizes = [];
  for (let i = 0; i < 7; i++) sizes.push(h.u32());
  let off = h.p;
  const streams = sizes.map((s) => { const r = new Reader(data, off); off += s; return r; });
  const [nContourS, nPointsS, flagS, glyphS, compositeS, bboxS, instrS] = streams;
  let overlap = null;
  if (optionFlags & 1) overlap = data.subarray(off, off + ((numGlyphs + 7) >> 3));
  const bboxBitmapLen = 4 * ((numGlyphs + 31) >> 5);
  const bboxBitmap = bboxS.bytes(bboxBitmapLen);
  const glyphs = [];
  for (let g = 0; g < numGlyphs; g++) {
    const nContours = nContourS.i16();
    const hasBbox = bboxBitmap[g >> 3] & (0x80 >> (g & 7));
    if (nContours === 0) { glyphs.push(Buffer.alloc(0)); continue; }
    if (nContours > 0) {
      const ends = [];
      let total = 0;
      for (let c = 0; c < nContours; c++) { total += nPointsS.u255(); ends.push(total - 1); }
      const xs = [], ys = [], on = [];
      let x = 0, y = 0;
      for (let i = 0; i < total; i++) {
        let flag = flagS.u8();
        on.push(!(flag >> 7));
        flag &= 0x7f;
        let dx, dy;
        if (flag < 10) { dx = 0; dy = withSign(flag, ((flag & 14) << 7) + glyphS.u8()); }
        else if (flag < 20) { dx = withSign(flag, (((flag - 10) & 14) << 7) + glyphS.u8()); dy = 0; }
        else if (flag < 84) { const b0 = flag - 20, b1 = glyphS.u8(); dx = withSign(flag, 1 + (b0 & 0x30) + (b1 >> 4)); dy = withSign(flag >> 1, 1 + ((b0 & 0x0c) << 2) + (b1 & 0x0f)); }
        else if (flag < 120) { const b0 = flag - 84, i0 = glyphS.u8(), i1 = glyphS.u8(); dx = withSign(flag, 1 + (Math.floor(b0 / 12) << 8) + i0); dy = withSign(flag >> 1, 1 + (((b0 % 12) >> 2) << 8) + i1); }
        else if (flag < 124) { const i0 = glyphS.u8(), b2 = glyphS.u8(), i2 = glyphS.u8(); dx = withSign(flag, (i0 << 4) + (b2 >> 4)); dy = withSign(flag >> 1, ((b2 & 0x0f) << 8) + i2); }
        else { const i0 = glyphS.u8(), i1 = glyphS.u8(), i2 = glyphS.u8(), i3 = glyphS.u8(); dx = withSign(flag, (i0 << 8) + i1); dy = withSign(flag >> 1, (i2 << 8) + i3); }
        x += dx; y += dy; xs.push(x); ys.push(y);
      }
      const instrLen = glyphS.u255();
      const instr = instrS.bytes(instrLen);
      let bbox;
      if (hasBbox) bbox = [bboxS.i16(), bboxS.i16(), bboxS.i16(), bboxS.i16()];
      else bbox = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
      const parts = [];
      const head = Buffer.alloc(10 + 2 * nContours + 2);
      head.writeInt16BE(nContours, 0);
      bbox.forEach((v, i) => head.writeInt16BE(v, 2 + 2 * i));
      ends.forEach((v, i) => head.writeUInt16BE(v, 10 + 2 * i));
      head.writeUInt16BE(instrLen, 10 + 2 * nContours);
      parts.push(head, instr);
      const flags = [], xb = [], yb = [];
      let px = 0, py = 0;
      for (let i = 0; i < total; i++) {
        let f = on[i] ? 1 : 0;
        if (i === 0 && overlap && (overlap[g >> 3] & (0x80 >> (g & 7)))) f |= 0x40;
        const dx = xs[i] - px, dy = ys[i] - py;
        px = xs[i]; py = ys[i];
        if (dx === 0) f |= 0x10;
        else if (Math.abs(dx) < 256) { f |= 0x02; if (dx > 0) f |= 0x10; xb.push(Math.abs(dx)); }
        else { const b = Buffer.alloc(2); b.writeInt16BE(dx); xb.push(b[0], b[1]); }
        if (dy === 0) f |= 0x20;
        else if (Math.abs(dy) < 256) { f |= 0x04; if (dy > 0) f |= 0x20; yb.push(Math.abs(dy)); }
        else { const b = Buffer.alloc(2); b.writeInt16BE(dy); yb.push(b[0], b[1]); }
        flags.push(f);
      }
      parts.push(Buffer.from(flags), Buffer.from(xb), Buffer.from(yb));
      glyphs.push(Buffer.concat(parts));
      continue;
    }
    // composite
    const start = compositeS.p;
    let haveInstr = false, more = true;
    while (more) {
      const flags = compositeS.u16();
      compositeS.u16();
      compositeS.p += flags & 1 ? 4 : 2;
      if (flags & 0x08) compositeS.p += 2;
      else if (flags & 0x40) compositeS.p += 4;
      else if (flags & 0x80) compositeS.p += 8;
      if (flags & 0x100) haveInstr = true;
      more = !!(flags & 0x20);
    }
    const comp = data.subarray(start, compositeS.p);
    if (!hasBbox) throw new Error(`composite glyph ${g} without bbox`);
    const bbox = [bboxS.i16(), bboxS.i16(), bboxS.i16(), bboxS.i16()];
    const head = Buffer.alloc(10);
    head.writeInt16BE(-1, 0);
    bbox.forEach((v, i) => head.writeInt16BE(v, 2 + 2 * i));
    const parts = [head, comp];
    if (haveInstr) {
      const n = glyphS.u255();
      const l = Buffer.alloc(2); l.writeUInt16BE(n);
      parts.push(l, instrS.bytes(n));
    }
    glyphs.push(Buffer.concat(parts));
  }
  // glyf and loca, long offsets, 4-byte padding
  const out = [];
  const loca = Buffer.alloc(4 * (numGlyphs + 1));
  let pos = 0;
  glyphs.forEach((gb, i) => {
    loca.writeUInt32BE(pos, 4 * i);
    const pad = (4 - (gb.length % 4)) % 4;
    out.push(gb, Buffer.alloc(pad));
    pos += gb.length + pad;
  });
  loca.writeUInt32BE(pos, 4 * numGlyphs);
  return { glyf: Buffer.concat(out), loca, numGlyphs, bboxXMin: glyphs.map((gb) => (gb.length ? gb.readInt16BE(2) : 0)) };
}

function checksum(buf) {
  const padded = buf.length % 4 ? Buffer.concat([buf, Buffer.alloc(4 - (buf.length % 4))]) : buf;
  let sum = 0;
  for (let i = 0; i < padded.length; i += 4) sum = (sum + padded.readUInt32BE(i)) >>> 0;
  return sum;
}

export function buildSfnt(flavor, tables) {
  const tags = Object.keys(tables).sort();
  const n = tags.length;
  let es = 0; while ((1 << (es + 1)) <= n) es++;
  const sr = (1 << es) * 16;
  const head = Buffer.alloc(12 + 16 * n);
  head.writeUInt32BE(flavor, 0);
  head.writeUInt16BE(n, 4); head.writeUInt16BE(sr, 6); head.writeUInt16BE(es, 8); head.writeUInt16BE(n * 16 - sr, 10);
  if (tables.head) tables.head.writeUInt32BE(0, 8);
  let off = head.length;
  const body = [];
  tags.forEach((t, i) => {
    const d = tables[t];
    const e = 12 + 16 * i;
    head.write(t, e, 4, "latin1");
    head.writeUInt32BE(checksum(d), e + 4);
    head.writeUInt32BE(off, e + 8);
    head.writeUInt32BE(d.length, e + 12);
    const pad = (4 - (d.length % 4)) % 4;
    body.push(d, Buffer.alloc(pad));
    off += d.length + pad;
  });
  const font = Buffer.concat([head, ...body]);
  if (tables.head) {
    const ho = font.readUInt32BE(12 + 16 * tags.indexOf("head") + 8);
    font.writeUInt32BE((0xb1b0afba - checksum(font)) >>> 0, ho + 8);
  }
  return font;
}

export function woff2ToSfnt(buf) {
  const r = new Reader(buf);
  if (r.u32() !== 0x774f4632) throw new Error("not woff2");
  const flavor = r.u32();
  if (r.u32() !== buf.length) throw new Error("the length field is not the file's length");
  const numTables = r.u16();
  r.u16(); r.u32();
  const compressedSize = r.u32();
  r.p += 4 + 20;
  const dir = [];
  for (let i = 0; i < numTables; i++) {
    const flags = r.u8();
    const tag = (flags & 0x3f) === 0x3f ? r.bytes(4).toString("latin1") : KNOWN[flags & 0x3f];
    const tv = (flags >> 6) & 3;
    const origLength = r.base128();
    const transformed = tag === "glyf" || tag === "loca" ? tv === 0 : tv !== 0;
    const length = transformed ? r.base128() : origLength;
    dir.push({ tag, tv, origLength, length, transformed });
  }
  // Held to what a browser accepts: the file is the compressed block padded to the next 4-byte boundary of the file
  // (a file padded by the block's own length was refused by Chrome, 2026-12-24), and the block holds exactly the
  // tables the directory lists
  const blockEnd = r.p + compressedSize;
  if (buf.length !== blockEnd + ((4 - (blockEnd % 4)) % 4)) throw new Error("the file does not end at the compressed block");
  const raw = brotliDecompressSync(buf.subarray(r.p, blockEnd));
  if (raw.length !== dir.reduce((sum, d) => sum + d.length, 0)) throw new Error("the compressed block does not hold the listed tables");
  let off = 0;
  const data = {};
  for (const d of dir) { data[d.tag] = raw.subarray(off, off + d.length); off += d.length; }
  const tables = {};
  for (const d of dir) if (!d.transformed) tables[d.tag] = Buffer.from(data[d.tag]);
  const glyfDir = dir.find((d) => d.tag === "glyf");
  if (glyfDir && glyfDir.transformed) {
    const g = decodeGlyf(Buffer.from(data.glyf));
    tables.glyf = g.glyf; tables.loca = g.loca;
    tables.head.writeInt16BE(1, 50);
    const hm = dir.find((d) => d.tag === "hmtx");
    if (hm && hm.transformed) {
      const numH = tables.hhea.readUInt16BE(34);
      const hr = new Reader(Buffer.from(data.hmtx));
      const f = hr.u8();
      const adv = []; for (let i = 0; i < numH; i++) adv.push(hr.u16());
      const lsb = [];
      for (let i = 0; i < numH; i++) lsb.push(f & 1 ? g.bboxXMin[i] : hr.i16());
      for (let i = numH; i < g.numGlyphs; i++) lsb.push(f & 2 ? g.bboxXMin[i] : hr.i16());
      const out = Buffer.alloc(4 * numH + 2 * (g.numGlyphs - numH));
      for (let i = 0; i < numH; i++) { out.writeUInt16BE(adv[i], 4 * i); out.writeInt16BE(lsb[i], 4 * i + 2); }
      for (let i = numH; i < g.numGlyphs; i++) out.writeInt16BE(lsb[i], 4 * numH + 2 * (i - numH));
      tables.hmtx = out;
    }
  }
  return buildSfnt(flavor, tables);
}

function base128(n) {
  const out = [];
  do { out.unshift(n & 0x7f); n = Math.floor(n / 128); } while (n > 0);
  for (let i = 0; i < out.length - 1; i++) out[i] |= 0x80;
  return out;
}

// Every table stored as it is (glyf and loca with transform version 3, the null transform).
export function sfntToWoff2(font) {
  const flavor = font.readUInt32BE(0);
  const n = font.readUInt16BE(4);
  const entries = [];
  for (let i = 0; i < n; i++) {
    const e = 12 + 16 * i;
    entries.push({ tag: font.toString("latin1", e, e + 4), off: font.readUInt32BE(e + 8), len: font.readUInt32BE(e + 12) });
  }
  entries.sort((a, b) => (a.tag < b.tag ? -1 : a.tag > b.tag ? 1 : 0));
  const dirBytes = [];
  const raws = [];
  for (const e of entries) {
    const k = KNOWN.indexOf(e.tag);
    const tv = e.tag === "glyf" || e.tag === "loca" ? 3 : 0;
    dirBytes.push((tv << 6) | (k >= 0 ? k : 0x3f));
    if (k < 0) dirBytes.push(...Buffer.from(e.tag, "latin1"));
    dirBytes.push(...base128(e.len));
    raws.push(font.subarray(e.off, e.off + e.len));
  }
  const compressed = brotliCompressSync(Buffer.concat(raws), {
    params: { [constants.BROTLI_PARAM_QUALITY]: 11, [constants.BROTLI_PARAM_MODE]: constants.BROTLI_MODE_FONT, [constants.BROTLI_PARAM_LGWIN]: 24 },
  });
  const header = Buffer.alloc(48);
  const dir = Buffer.from(dirBytes);
  // The file ends on a 4-byte boundary of the file, not of the compressed block
  const end = 48 + dir.length + compressed.length;
  const total = end + ((4 - (end % 4)) % 4);
  header.writeUInt32BE(0x774f4632, 0);
  header.writeUInt32BE(flavor, 4);
  header.writeUInt32BE(total, 8);
  header.writeUInt16BE(n, 12);
  header.writeUInt32BE(font.length, 16);
  header.writeUInt32BE(compressed.length, 20);
  header.writeUInt16BE(1, 24);
  return Buffer.concat([header, dir, compressed, Buffer.alloc(total - end)]);
}

// The code points a TrueType font maps (cmap formats 4 and 12).
export function codePoints(font) {
  const n = font.readUInt16BE(4);
  let cmap = -1;
  for (let i = 0; i < n; i++) if (font.toString("latin1", 12 + 16 * i, 16 + 16 * i) === "cmap") cmap = font.readUInt32BE(20 + 16 * i);
  if (cmap < 0) throw new Error("no cmap");
  const out = new Set();
  const subtables = font.readUInt16BE(cmap + 2);
  for (let i = 0; i < subtables; i++) {
    const at = cmap + font.readUInt32BE(cmap + 8 + 8 * i);
    const format = font.readUInt16BE(at);
    if (format === 4) {
      const segs = font.readUInt16BE(at + 6) / 2;
      for (let s = 0; s < segs; s++) {
        const end = font.readUInt16BE(at + 14 + 2 * s);
        const start = font.readUInt16BE(at + 16 + 2 * segs + 2 * s);
        for (let c = start; c <= end && c !== 0xffff; c++) out.add(c);
      }
    } else if (format === 12) {
      const groups = font.readUInt32BE(at + 12);
      for (let g = 0; g < groups; g++) {
        const start = font.readUInt32BE(at + 16 + 12 * g);
        const end = font.readUInt32BE(at + 20 + 12 * g);
        for (let c = start; c <= end; c++) out.add(c);
      }
    }
  }
  return out;
}

// The name IDs a TrueType font's name table holds (0 the copyright, 13 the licence, 14 its address).
export function nameIds(font) {
  const n = font.readUInt16BE(4);
  for (let i = 0; i < n; i++) {
    if (font.toString("latin1", 12 + 16 * i, 16 + 16 * i) !== "name") continue;
    const at = font.readUInt32BE(20 + 16 * i);
    const count = font.readUInt16BE(at + 2);
    const ids = new Set();
    for (let r = 0; r < count; r++) ids.add(font.readUInt16BE(at + 6 + 12 * r + 6));
    return ids;
  }
  throw new Error("no name table");
}
