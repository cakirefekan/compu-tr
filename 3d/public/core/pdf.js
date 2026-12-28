// compu.tr core: PDF files made in the page, without a library and without the print window. Pure: no DOM, runs in node.
//   sheetsPdf([{svg, paper, title, no}], {title, lang, author, date, onProgress(done, all, title), signal, fonts, roles,
//             creator, producer}) -> Promise<Uint8Array>
//     one page a sheet, each on its own paper, drawn from the SVG the sheet generators make (1 mm of SVG = 72/25.4 pt).
//     Lines keep their width in mm, text stays text (Liberation Sans, embedded as a subset), each sheet is a bookmark
//     and a page label, and the classes named in roles ({className: role}, the tool's own) become layers (Optional
//     Content) a reader can turn off; a role this file has no name for is its layer's name. Without roles: no layers.
//   docPdf({title, lang, blocks}, {paper, date, footer, author, fonts, creator, producer}) -> Promise<Uint8Array>   a text document, A4
//     blocks: {h: 1|2|3, text} | {p} | {small} | {ul: [..]} | {ol: [..]} | {table: {head: [], rows: [[..]], widths}}
//     a text: a string ("\n" breaks the line) or a list of runs: "plain" | {text, b: true}
//   loadFonts() -> {regular, bold} (Uint8Array): fetched the first time a PDF is made, from vendor/liberation
// What the SVG reader takes: g (transform, inherited attributes), path (every command, arcs as curves), line, polyline,
// polygon, rect (rx), circle, ellipse, text (x, y, dx, dy, font-size, font-weight, text-anchor), clipPath, image (JPEG
// and PNG data), fill, stroke and their opacities, opacity, dashes, caps, joins, fill-rule, clip-rule, style="".
// Pattern fills are not drawn here: sheets.js turns the hatches into lines under a clip first (inkHatches).
const MM = 72 / 25.4, KAPPA = 0.5522847498;
export const PAPERS_PT = { A4: [210, 297], A3: [297, 420], A2: [420, 594], A1: [594, 841] };
const enc = new TextEncoder();
const f4 = (x) => { const r = Math.round(x * 1e4) / 1e4; return Object.is(r, -0) || r === 0 ? "0" : String(r); };
const aborted = () => new DOMException("aborted", "AbortError");
const breath = () => new Promise(r => setTimeout(r, 0));

// ---------- bytes ----------
async function deflate(u8) {
  const s = new Blob([u8]).stream().pipeThrough(new CompressionStream("deflate"));
  return new Uint8Array(await new Response(s).arrayBuffer());
}
async function inflate(u8) {
  const s = new Blob([u8]).stream().pipeThrough(new DecompressionStream("deflate"));
  return new Uint8Array(await new Response(s).arrayBuffer());
}
const concat = (parts) => { const n = parts.reduce((s, p) => s + p.length, 0), out = new Uint8Array(n); let at = 0; for (const p of parts) { out.set(p, at); at += p.length; } return out; };
const hex4 = (n) => n.toString(16).toUpperCase().padStart(4, "0");
const utf16 = (s) => { let h = "FEFF"; for (let i = 0; i < s.length; i++) h += hex4(s.charCodeAt(i)); return h; };
// a text string: plain ASCII as it is, anything else as UTF-16 with its mark
export function pdfString(s) {
  s = String(s ?? "");
  if (/^[\x20-\x7e]*$/.test(s)) return "(" + s.replace(/[\\()]/g, (c) => "\\" + c) + ")";
  return "<" + utf16(s) + ">";
}
const pdfName = (s) => "/" + String(s).replace(/[^A-Za-z0-9_.-]/g, (c) => "#" + c.charCodeAt(0).toString(16).padStart(2, "0"));
export function pdfDate(d = new Date()) {
  const p = (x) => String(x).padStart(2, "0"), off = -d.getTimezoneOffset(), sign = off >= 0 ? "+" : "-", a = Math.abs(off);
  return `D:${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}${sign}${p(Math.floor(a / 60))}'${p(a % 60)}'`;
}

// ---------- the fonts: TrueType read, subset, embedded ----------
let fontCache = null;
export async function loadFonts() {
  if (fontCache) return fontCache;
  const base = new URL("../vendor/liberation/", import.meta.url), names = ["LiberationSans-Regular.ttf", "LiberationSans-Bold.ttf"];
  let bufs;
  if (base.protocol === "file:") { const fs = await import("node:fs/promises"); bufs = await Promise.all(names.map(n => fs.readFile(new URL(n, base)))); }
  else bufs = await Promise.all(names.map(async n => { const r = await fetch(new URL(n, base)); if (!r.ok) throw new Error("font " + n + ": " + r.status); return r.arrayBuffer(); }));
  const u8 = (b) => (b instanceof Uint8Array ? b : new Uint8Array(b));
  fontCache = { regular: u8(bufs[0]), bold: u8(bufs[1]) };
  return fontCache;
}
// what a missing letter is written as (the fonts have no command keys)
const STAND_IN = { "⌘": "Cmd", "⇧": "Shift", "⌥": "Option", "⌃": "Ctrl", "⏎": "Enter", "⌫": "Backspace", "⎋": "Esc", "\u00a0": " ", "\u2009": " ", "\u202f": " ", "\u200b": "", "₺": "TL", "⌀": "Ø", "∅": "Ø", "✓": "√", "✔": "√" };
export function readFont(bytes) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), tables = {};
  const n = v.getUint16(4);
  for (let i = 0; i < n; i++) { const r = 12 + 16 * i, tag = String.fromCharCode(bytes[r], bytes[r + 1], bytes[r + 2], bytes[r + 3]); tables[tag] = { off: v.getUint32(r + 8), len: v.getUint32(r + 12) }; }
  for (const t of ["head", "hhea", "maxp", "hmtx", "loca", "glyf"]) if (!tables[t]) throw new Error("font: no " + t + " table");
  const H = tables.head.off, upm = v.getUint16(H + 18), bbox = [v.getInt16(H + 36), v.getInt16(H + 38), v.getInt16(H + 40), v.getInt16(H + 42)], longLoca = v.getInt16(H + 50) === 1;
  const ascent = v.getInt16(tables.hhea.off + 4), descent = v.getInt16(tables.hhea.off + 6), nH = v.getUint16(tables.hhea.off + 34), numGlyphs = v.getUint16(tables.maxp.off + 4);
  let capHeight = ascent * 0.72, weight = 400, italic = 0;
  if (tables["OS/2"]) { const o = tables["OS/2"].off; weight = v.getUint16(o + 4); if (v.getUint16(o) >= 2) capHeight = v.getInt16(o + 88); }
  if (tables.post) italic = v.getInt32(tables.post.off + 4) / 65536;
  const adv = (g) => v.getUint16(tables.hmtx.off + 4 * Math.min(g, nH - 1));
  const loca = (g) => (longLoca ? v.getUint32(tables.loca.off + 4 * g) : 2 * v.getUint16(tables.loca.off + 2 * g));
  // the Unicode map: (3, 10) format 12 or (3, 1) format 4
  // (a subset of ours has none: the PDF's codes are glyph numbers)
  const C = tables.cmap?.off, cmap = new Map(); let sub = -1, fmt = C == null ? -1 : 0;
  for (let i = 0, k = C == null ? 0 : v.getUint16(C + 2); i < k; i++) {
    const pid = v.getUint16(C + 4 + 8 * i), eid = v.getUint16(C + 6 + 8 * i), o = C + v.getUint32(C + 8 + 8 * i), f = v.getUint16(o);
    if (pid === 3 && eid === 10 && f === 12) { sub = o; fmt = 12; break; }
    if (pid === 3 && eid === 1 && f === 4 && fmt !== 12) { sub = o; fmt = 4; }
  }
  if (fmt === 12) {
    for (let i = 0, k = v.getUint32(sub + 12); i < k; i++) { const a = v.getUint32(sub + 16 + 12 * i), b = v.getUint32(sub + 20 + 12 * i), g = v.getUint32(sub + 24 + 12 * i); for (let c = a; c <= b; c++) cmap.set(c, g + c - a); }
  } else if (fmt === 4) {
    const segs = v.getUint16(sub + 6) / 2, ends = sub + 14, starts = ends + 2 * segs + 2, deltas = starts + 2 * segs, ranges = deltas + 2 * segs;
    for (let i = 0; i < segs; i++) {
      const e = v.getUint16(ends + 2 * i), s = v.getUint16(starts + 2 * i), d = v.getInt16(deltas + 2 * i), ro = v.getUint16(ranges + 2 * i);
      for (let c = s; c <= e && c !== 0xffff; c++) {
        let g; if (!ro) g = (c + d) & 0xffff; else { const at = ranges + 2 * i + ro + 2 * (c - s); g = v.getUint16(at); if (g) g = (g + d) & 0xffff; }
        if (g) cmap.set(c, g);
      }
    }
  } else if (fmt === 0) throw new Error("font: no Unicode cmap");
  return { bytes, v, tables, upm, bbox, ascent, descent, capHeight, weight, italic, numGlyphs, nH, adv, loca, cmap, longLoca };
}
// the glyphs a text is written in, and what each glyph stands for (for copying text out of the PDF)
function glyphsOf(F, s, used) {
  const out = [];
  for (const ch of String(s)) {
    let g = F.cmap.get(ch.codePointAt(0));
    if (g == null) {
      const alt = STAND_IN[ch] ?? ch.normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
      if (alt !== ch && [...alt].every(c => F.cmap.has(c.codePointAt(0)))) { for (const c of alt) { const k = F.cmap.get(c.codePointAt(0)); out.push(k); if (used && !used.has(k)) used.set(k, c); } continue; }
      g = 0; if (used) { used.missing = (used.missing || 0) + 1; (used.lost ||= new Set()).add(ch); }
    }
    out.push(g); if (used && g && !used.has(g)) used.set(g, ch);
  }
  return out;
}
export const textWidth = (F, s, size) => glyphsOf(F, s).reduce((w, g) => w + F.adv(g), 0) * size / F.upm;
// a TrueType of only the glyphs used: the glyph numbers stay (the PDF's codes are those numbers), the others are empty
export function subsetFont(F, gids) {
  const { v, bytes, tables } = F, keep = new Set([0, ...gids]), todo = [...keep];
  while (todo.length) {            // the parts of composite glyphs
    const g = todo.pop(), a = F.loca(g), b = F.loca(g + 1); if (b <= a) continue;
    const o = tables.glyf.off + a; if (v.getInt16(o) >= 0) continue;
    let p = o + 10, flags;
    do {
      flags = v.getUint16(p); const c = v.getUint16(p + 2); if (!keep.has(c)) { keep.add(c); todo.push(c); }
      p += 4 + (flags & 1 ? 4 : 2) + (flags & 8 ? 2 : flags & 0x40 ? 4 : flags & 0x80 ? 8 : 0);
    } while (flags & 0x20);
  }
  const parts = [], loca = new Uint8Array(4 * (F.numGlyphs + 1)), lv = new DataView(loca.buffer); let at = 0;
  for (let g = 0; g < F.numGlyphs; g++) {
    lv.setUint32(4 * g, at);
    if (!keep.has(g)) continue;
    const a = F.loca(g), b = F.loca(g + 1); if (b <= a) continue;
    const gl = bytes.subarray(tables.glyf.off + a, tables.glyf.off + b), pad = (4 - (gl.length % 4)) % 4;
    parts.push(gl); if (pad) parts.push(new Uint8Array(pad)); at += gl.length + pad;
  }
  lv.setUint32(4 * F.numGlyphs, at);
  const copy = (t) => bytes.slice(tables[t].off, tables[t].off + tables[t].len);
  const head = copy("head"), hv = new DataView(head.buffer); hv.setUint32(8, 0); hv.setInt16(50, 1);
  const out = { head, hhea: copy("hhea"), maxp: copy("maxp"), hmtx: copy("hmtx"), loca, glyf: concat(parts) };
  for (const t of ["cvt ", "fpgm", "prep", "OS/2"]) if (tables[t]) out[t] = copy(t);
  if (tables.post) { const p = bytes.slice(tables.post.off, tables.post.off + 32); new DataView(p.buffer).setUint32(0, 0x00030000); out.post = p; }
  return sfnt(out);
}
const sum32 = (b) => { const p = new Uint8Array((b.length + 3) & ~3); p.set(b); const d = new DataView(p.buffer); let s = 0; for (let i = 0; i < p.length; i += 4) s = (s + d.getUint32(i)) >>> 0; return s; };
function sfnt(t) {
  const tags = Object.keys(t).sort(), n = tags.length, es = Math.floor(Math.log2(n)), sr = 16 * 2 ** es;
  let size = 12 + 16 * n; const offs = [];
  for (const k of tags) { offs.push(size); size += (t[k].length + 3) & ~3; }
  const out = new Uint8Array(size), v = new DataView(out.buffer);
  v.setUint32(0, 0x00010000); v.setUint16(4, n); v.setUint16(6, sr); v.setUint16(8, es); v.setUint16(10, n * 16 - sr);
  tags.forEach((k, i) => { const r = 12 + 16 * i; for (let j = 0; j < 4; j++) out[r + j] = k.charCodeAt(j); v.setUint32(r + 4, sum32(t[k])); v.setUint32(r + 8, offs[i]); v.setUint32(r + 12, t[k].length); out.set(t[k], offs[i]); });
  const hi = tags.indexOf("head"); if (hi >= 0) v.setUint32(offs[hi] + 8, (0xb1b0afba - sum32(out)) >>> 0);
  return out;
}

// ---------- the document's objects ----------
class Writer {
  constructor() { this.objs = [null]; }
  alloc() { this.objs.push(null); return this.objs.length - 1; }
  put(id, body) { this.objs[id] = typeof body === "string" ? enc.encode(body) : body; return id; }
  add(body) { return this.put(this.alloc(), body); }
  async stream(id, dict, data, { raw = false } = {}) {
    const bytes = typeof data === "string" ? enc.encode(data) : data, z = raw ? bytes : await deflate(bytes);
    return this.put(id ?? this.alloc(), concat([enc.encode(`<< ${dict}${raw ? "" : " /Filter /FlateDecode"} /Length ${z.length} >>\nstream\n`), z, enc.encode("\nendstream")]));
  }
  finish(root, info) {
    // (the second line: four bytes over 127, so that a program takes the file for binary)
    const parts = [enc.encode("%PDF-1.7\n"), new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a])];
    let at = parts[0].length + parts[1].length; const offs = [0];
    for (let i = 1; i < this.objs.length; i++) {
      if (!this.objs[i]) throw new Error("pdf: object " + i + " left empty");
      const a = enc.encode(`${i} 0 obj\n`), b = enc.encode("\nendobj\n"); offs.push(at); parts.push(a, this.objs[i], b); at += a.length + this.objs[i].length + b.length;
    }
    const xref = ["xref", `0 ${this.objs.length}`, "0000000000 65535 f\r", ...offs.slice(1).map(o => String(o).padStart(10, "0") + " 00000 n\r")].join("\n") + "\n";
    const id = Array.from({ length: 16 }, () => Math.floor(Math.random() * 256).toString(16).padStart(2, "0")).join("");
    parts.push(enc.encode(xref + `trailer\n<< /Size ${this.objs.length} /Root ${root} 0 R /Info ${info} 0 R /ID [<${id}> <${id}>] >>\nstartxref\n${at}\n%%EOF\n`));
    return concat(parts);
  }
}
// six capitals from the glyphs a subset has, so two different subsets never share a name
function subsetTag(gids, k) {
  let h = 0x811c9dc5 ^ (k === "bold" ? 1 : 0);
  for (const g of gids) { h ^= g & 0xff; h = Math.imul(h, 0x01000193); h ^= g >> 8; h = Math.imul(h, 0x01000193); }
  let t = ""; h >>>= 0;
  for (let i = 0; i < 6; i++) { t += String.fromCharCode(65 + (h % 26)); h = Math.floor(h / 26); }
  return t;
}
// the letters the last PDF could not write, said after the download (they are empty boxes in the file)
let lostNow = "";
export function lostNote(lang) {
  if (!lostNow) return "";
  return (lang === "en" ? " · Not in the font, left as empty boxes: " : " · Yazı tipinde yok, boş kutu kaldı: ") + lostNow;
}
// the two fonts, written once all the pages have said which glyphs they need
function fontSet(fonts) {
  const F = { regular: readFont(fonts.regular), bold: readFont(fonts.bold) };
  const used = { regular: new Map(), bold: new Map() };
  return {
    F, used,
    glyphs(bold, s) { const k = bold ? "bold" : "regular"; return glyphsOf(F[k], s, used[k]); },
    width(bold, s, size) { return textWidth(F[bold ? "bold" : "regular"], s, size); },
    get missing() { return (used.regular.missing || 0) + (used.bold.missing || 0); },
    // the letters the fonts do not have (drawn as empty boxes)
    get lost() { return [...new Set([...(used.regular.lost || []), ...(used.bold.lost || [])])].join(""); },
    async write(w, ids) {
      for (const k of ["regular", "bold"]) {
        const f = F[k], u = used[k], gids = [...u.keys()].sort((a, b) => a - b), tag = subsetTag(gids, k), name = tag + "+LiberationSans" + (k === "bold" ? "-Bold" : "");
        const file = subsetFont(f, gids), sc = 1000 / f.upm, s = (x) => Math.round(x * sc);
        const ff = await w.stream(null, `/Length1 ${file.length}`, file);
        const desc = w.add(`<< /Type /FontDescriptor /FontName /${name} /Flags 32 /FontBBox [${f.bbox.map(s).join(" ")}] /ItalicAngle ${f.italic} /Ascent ${s(f.ascent)} /Descent ${s(f.descent)} /CapHeight ${s(f.capHeight)} /StemV ${k === "bold" ? 120 : 80} /FontWeight ${f.weight} /FontFile2 ${ff} 0 R >>`);
        // widths in runs of glyph numbers that follow each other
        const W = []; let run = null;
        for (const g of [0, ...gids]) { if (run && g === run.last + 1) { run.w.push(s(f.adv(g))); run.last = g; } else { run = { first: g, last: g, w: [s(f.adv(g))] }; W.push(run); } }
        const cid = w.add(`<< /Type /Font /Subtype /CIDFontType2 /BaseFont /${name} /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor ${desc} 0 R /DW ${s(f.adv(0))} /W [${W.map(r => `${r.first} [${r.w.join(" ")}]`).join(" ")}] /CIDToGIDMap /Identity >>`);
        const lines = [];
        for (let i = 0; i < gids.length; i += 100) { const c = gids.slice(i, i + 100); lines.push(`${c.length} beginbfchar`, ...c.map(g => `<${hex4(g)}> <${[...u.get(g)].map(ch => { const cp = ch.codePointAt(0); return cp > 0xffff ? hex4(0xd800 + ((cp - 0x10000) >> 10)) + hex4(0xdc00 + ((cp - 0x10000) & 0x3ff)) : hex4(cp); }).join("")}>`), "endbfchar"); }
        const cmap = `/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n${lines.join("\n")}\nendcmap\nCMapName currentdict /CMap defineresource pop\nend\nend`;
        const tu = await w.stream(null, "", cmap);
        w.put(ids[k], `<< /Type /Font /Subtype /Type0 /BaseFont /${name} /Encoding /Identity-H /DescendantFonts [${cid} 0 R] /ToUnicode ${tu} 0 R >>`);
      }
    },
  };
}
const glyphHex = (gs) => "<" + gs.map(hex4).join("") + ">";

// ---------- pictures: JPEG as it is, PNG to pixels ----------
function b64(s) {
  if (typeof atob === "function") { const t = atob(s), out = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) out[i] = t.charCodeAt(i); return out; }
  return new Uint8Array(Buffer.from(s, "base64"));
}
export function dataUrl(href) {
  const m = /^data:([^;,]*)((?:;[^;,]*)*),(.*)$/s.exec(String(href || "").trim()); if (!m) return null;
  const type = m[1].toLowerCase(), body = /;base64/i.test(m[2]) ? b64(m[3].replace(/\s+/g, "")) : enc.encode(decodeURIComponent(m[3]));
  return { type, body };
}
function jpegInfo(b) {
  let p = 2, adobe = false;
  if (b[0] !== 0xff || b[1] !== 0xd8) throw new Error("jpeg: not a JPEG");
  while (p < b.length) {
    if (b[p] !== 0xff) { p++; continue; }
    const m = b[p + 1]; if (m === 0xd8 || (m >= 0xd0 && m <= 0xd7) || m === 0x01 || m === 0xff) { p += m === 0xff ? 1 : 2; continue; }
    const len = (b[p + 2] << 8) | b[p + 3];
    if (m === 0xee && String.fromCharCode(...b.subarray(p + 4, p + 9)) === "Adobe") adobe = true;
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { h: (b[p + 5] << 8) | b[p + 6], w: (b[p + 7] << 8) | b[p + 8], n: b[p + 9], bits: b[p + 4], adobe };
    p += 2 + len;
  }
  throw new Error("jpeg: no frame");
}
async function pngDecode(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  if (v.getUint32(0) !== 0x89504e47) throw new Error("png: not a PNG");
  let p = 8, w = 0, h = 0, depth = 8, type = 0, lace = 0, pal = null, trns = null; const idat = [];
  while (p < b.length) {
    const len = v.getUint32(p), t = String.fromCharCode(b[p + 4], b[p + 5], b[p + 6], b[p + 7]), d = b.subarray(p + 8, p + 8 + len);
    if (t === "IHDR") { w = v.getUint32(p + 8); h = v.getUint32(p + 12); depth = d[8]; type = d[9]; lace = d[12]; }
    else if (t === "PLTE") pal = d; else if (t === "tRNS") trns = d; else if (t === "IDAT") idat.push(d); else if (t === "IEND") break;
    p += 12 + len;
  }
  if (!w || !h) throw new Error("png: no size");
  const chans = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[type]; if (!chans) throw new Error("png: colour type " + type);
  const raw = await inflate(concat(idat)), bpp = Math.max(1, (chans * depth) >> 3), gray = type === 0 || type === 4;
  const color = new Uint8Array(w * h * (gray ? 1 : 3)), alpha = type >= 4 || trns ? new Uint8Array(w * h).fill(255) : null; let hasAlpha = false;
  // Adam7 passes, or one pass of the whole picture
  const passes = lace ? [[0, 0, 8, 8], [4, 0, 8, 8], [0, 4, 4, 8], [2, 0, 4, 4], [0, 2, 2, 4], [1, 0, 2, 2], [0, 1, 1, 2]] : [[0, 0, 1, 1]];
  let at = 0;
  for (const [x0, y0, dx, dy] of passes) {
    const pw = Math.ceil((w - x0) / dx), ph = Math.ceil((h - y0) / dy); if (pw <= 0 || ph <= 0) continue;
    const stride = Math.ceil((pw * chans * depth) / 8); let prev = new Uint8Array(stride);
    for (let y = 0; y < ph; y++) {
      const f = raw[at++], line = raw.slice(at, at + stride); at += stride;
      for (let i = 0; i < stride; i++) {
        const a = i >= bpp ? line[i - bpp] : 0, u = prev[i], c = i >= bpp ? prev[i - bpp] : 0;
        let x = line[i];
        if (f === 1) x += a; else if (f === 2) x += u; else if (f === 3) x += (a + u) >> 1;
        else if (f === 4) { const q = a + u - c, pa = Math.abs(q - a), pb = Math.abs(q - u), pc = Math.abs(q - c); x += pa <= pb && pa <= pc ? a : pb <= pc ? u : c; }
        line[i] = x & 255;
      }
      prev = line;
      const sample = (i) => { if (depth === 8) return line[i]; if (depth === 16) return line[2 * i]; const per = 8 / depth, by = line[Math.floor(i / per)], sh = 8 - depth * (1 + (i % per)); return (by >> sh) & ((1 << depth) - 1); };
      const sraw = (i) => (depth === 16 ? (line[2 * i] << 8) | line[2 * i + 1] : depth === 8 ? line[i] : sample(i));
      for (let x = 0; x < pw; x++) {
        const o = (y0 + y * dy) * w + x0 + x * dx, s = x * chans;
        if (type === 3) {
          const k = sample(s); color.set(pal ? pal.subarray(3 * k, 3 * k + 3) : [0, 0, 0], 3 * o);
          if (alpha && trns && k < trns.length) { alpha[o] = trns[k]; if (trns[k] < 255) hasAlpha = true; }
        } else {
          const scale = depth < 8 ? 255 / ((1 << depth) - 1) : 1;
          if (gray) { color[o] = Math.round(sample(s) * scale); if (type === 4) { alpha[o] = sample(s + 1); if (alpha[o] < 255) hasAlpha = true; } else if (trns && sraw(s) === ((trns[0] << 8) | trns[1])) { alpha[o] = 0; hasAlpha = true; } }
          else {
            for (let k = 0; k < 3; k++) color[3 * o + k] = sample(s + k);
            if (type === 6) { alpha[o] = sample(s + 3); if (alpha[o] < 255) hasAlpha = true; }
            else if (trns && sraw(s) === ((trns[0] << 8) | trns[1]) && sraw(s + 1) === ((trns[2] << 8) | trns[3]) && sraw(s + 2) === ((trns[4] << 8) | trns[5])) { alpha[o] = 0; hasAlpha = true; }
          }
        }
      }
    }
  }
  return { w, h, gray: gray && type !== 3, color, alpha: hasAlpha ? alpha : null };
}
async function imageObject(w, href) {
  const d = dataUrl(href); if (!d) return null;
  const isJpeg = d.body[0] === 0xff && d.body[1] === 0xd8, isPng = d.body[0] === 0x89 && d.body[1] === 0x50;
  if (isJpeg) {
    const j = jpegInfo(d.body), cs = j.n === 1 ? "/DeviceGray" : j.n === 4 ? "/DeviceCMYK" : "/DeviceRGB";
    const id = await w.stream(null, `/Type /XObject /Subtype /Image /Width ${j.w} /Height ${j.h} /ColorSpace ${cs} /BitsPerComponent 8 /Filter /DCTDecode${j.n === 4 && j.adobe ? " /Decode [1 0 1 0 1 0 1 0]" : ""}`, d.body, { raw: true });
    return { id, w: j.w, h: j.h };
  }
  if (isPng) {
    const p = await pngDecode(d.body);
    const sm = p.alpha ? await w.stream(null, `/Type /XObject /Subtype /Image /Width ${p.w} /Height ${p.h} /ColorSpace /DeviceGray /BitsPerComponent 8`, p.alpha) : 0;
    const id = await w.stream(null, `/Type /XObject /Subtype /Image /Width ${p.w} /Height ${p.h} /ColorSpace ${p.gray ? "/DeviceGray" : "/DeviceRGB"} /BitsPerComponent 8${sm ? ` /SMask ${sm} 0 R` : ""}`, p.color);
    return { id, w: p.w, h: p.h };
  }
  return null;
}

// ---------- reading the SVG ----------
const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0" };
const unescape = (s) => s.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (all, e) => (e[0] === "#" ? String.fromCodePoint(e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : +e.slice(1)) : ENT[e] ?? all));
export function parseXml(s) {
  const root = { tag: "#root", a: {}, kids: [] }, stack = [root]; let i = 0;
  const attrRe = /([^\s=/>]+)\s*=\s*("([^"]*)"|'([^']*)')/g;
  while (i < s.length) {
    const lt = s.indexOf("<", i);
    if (lt < 0) { stack.at(-1).kids.push({ text: unescape(s.slice(i)) }); break; }
    if (lt > i) stack.at(-1).kids.push({ text: unescape(s.slice(i, lt)) });
    if (s.startsWith("<!--", lt)) { const e = s.indexOf("-->", lt); i = e < 0 ? s.length : e + 3; continue; }
    if (s.startsWith("<![CDATA[", lt)) { const e = s.indexOf("]]>", lt); stack.at(-1).kids.push({ text: s.slice(lt + 9, e < 0 ? s.length : e) }); i = e < 0 ? s.length : e + 3; continue; }
    if (s[lt + 1] === "?" || s[lt + 1] === "!") { const e = s.indexOf(">", lt); i = e < 0 ? s.length : e + 1; continue; }
    if (s[lt + 1] === "/") { const e = s.indexOf(">", lt), tag = s.slice(lt + 2, e).trim(); while (stack.length > 1 && stack.pop().tag !== tag); i = e + 1; continue; }
    // the tag's end: the first > outside quotes
    let j = lt + 1, q = "";
    for (; j < s.length; j++) { const c = s[j]; if (q) { if (c === q) q = ""; } else if (c === '"' || c === "'") q = c; else if (c === ">") break; }
    const inner = s.slice(lt + 1, j), self = inner.endsWith("/"), body = self ? inner.slice(0, -1) : inner, sp = body.search(/[\s/]/), tag = sp < 0 ? body : body.slice(0, sp), a = {};
    attrRe.lastIndex = 0; for (const m of (sp < 0 ? "" : body.slice(sp)).matchAll(attrRe)) a[m[1]] = unescape(m[3] ?? m[4]);
    const el = { tag: tag.replace(/^svg:/, ""), a, kids: [] }; stack.at(-1).kids.push(el); if (!self) stack.push(el);
    i = j + 1;
  }
  return root;
}
const num = (x, d = 0) => { const n = parseFloat(x); return Number.isFinite(n) ? n : d; };
const nums = (s) => (String(s ?? "").match(/[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/g) || []).map(Number);
// a 2D matrix [a b c d e f]
const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
const ID = [1, 0, 0, 1, 0, 0];
export function parseTransform(s) {
  let m = ID;
  for (const [, f, args] of String(s || "").matchAll(/(matrix|translate|scale|rotate|skewX|skewY)\s*\(([^)]*)\)/g)) {
    const a = nums(args); let n = ID;
    if (f === "matrix" && a.length >= 6) n = a.slice(0, 6);
    else if (f === "translate") n = [1, 0, 0, 1, a[0] || 0, a[1] || 0];
    else if (f === "scale") n = [a[0] ?? 1, 0, 0, a[1] ?? a[0] ?? 1, 0, 0];
    else if (f === "rotate") { const r = (a[0] || 0) * Math.PI / 180, c = Math.cos(r), s2 = Math.sin(r), cx = a[1] || 0, cy = a[2] || 0; n = mul(mul([1, 0, 0, 1, cx, cy], [c, s2, -s2, c, 0, 0]), [1, 0, 0, 1, -cx, -cy]); }
    else if (f === "skewX") n = [1, 0, Math.tan((a[0] || 0) * Math.PI / 180), 1, 0, 0];
    else if (f === "skewY") n = [1, Math.tan((a[0] || 0) * Math.PI / 180), 0, 1, 0, 0];
    m = mul(m, n);
  }
  return m;
}
const isId = (m) => m[0] === 1 && m[1] === 0 && m[2] === 0 && m[3] === 1 && m[4] === 0 && m[5] === 0;
const NAMED = { black: [0, 0, 0], white: [1, 1, 1], red: [1, 0, 0], green: [0, 0.5, 0], blue: [0, 0, 1], gray: [0.5, 0.5, 0.5], grey: [0.5, 0.5, 0.5], silver: [0.75, 0.75, 0.75], yellow: [1, 1, 0], orange: [1, 0.647, 0], lightgray: [0.827, 0.827, 0.827], lightgrey: [0.827, 0.827, 0.827], darkgray: [0.663, 0.663, 0.663], darkgrey: [0.663, 0.663, 0.663] };
// a paint: null for none, {url} for a pattern, [r, g, b] 0..1 otherwise
export function parseColor(s) {
  s = String(s ?? "").trim().toLowerCase();
  if (!s || s === "none" || s === "transparent") return null;
  if (s.startsWith("url(")) { const m = /url\(\s*#([^)\s]+)\s*\)\s*(.*)/.exec(s); return { url: m ? m[1] : "", or: m && m[2] ? parseColor(m[2]) : null }; }
  if (s === "currentcolor") return [0, 0, 0];
  if (s[0] === "#") { let h = s.slice(1); if (h.length === 3 || h.length === 4) h = [...h.slice(0, 3)].map(c => c + c).join(""); const n = parseInt(h.slice(0, 6), 16); return Number.isFinite(n) ? [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255] : [0, 0, 0]; }
  const m = /^rgba?\(([^)]*)\)/.exec(s); if (m) { const p = m[1].split(/[\s,/]+/).filter(Boolean); return p.slice(0, 3).map(x => (x.endsWith("%") ? parseFloat(x) / 100 : parseFloat(x) / 255)).map(x => Math.max(0, Math.min(1, x || 0))); }
  return NAMED[s] || [0, 0, 0];
}
// path data -> absolute M, L, C, Z (arcs and quadratics as cubics)
export function pathSegs(d) {
  const s = String(d || ""), out = []; let i = 0, cmd = "", x = 0, y = 0, sx = 0, sy = 0, cx = 0, cy = 0, qx = 0, qy = 0, last = "";
  const ws = () => { while (i < s.length && /[\s,]/.test(s[i])) i++; };
  const re = /[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/y;
  const n = () => { ws(); re.lastIndex = i; const m = re.exec(s); if (!m) throw 0; i = re.lastIndex; return +m[0]; };
  const flag = () => { ws(); const c = s[i]; if (c !== "0" && c !== "1") throw 0; i++; return c === "1"; };
  try {
    for (;;) {
      ws(); if (i >= s.length) break;
      if (/[a-zA-Z]/.test(s[i])) cmd = s[i++]; else if (!cmd || /[zZ]/.test(cmd)) break;
      const rel = cmd === cmd.toLowerCase() && cmd !== "z", C = cmd.toUpperCase(), ox = rel ? x : 0, oy = rel ? y : 0;
      if (C === "Z") { out.push(["Z"]); x = sx; y = sy; last = "Z"; cmd = ""; continue; }
      if (C === "M") { x = ox + n(); y = oy + n(); sx = x; sy = y; out.push(["M", x, y]); cmd = rel ? "l" : "L"; last = "M"; continue; }
      if (C === "L") { x = ox + n(); y = oy + n(); out.push(["L", x, y]); }
      else if (C === "H") { x = ox + n(); out.push(["L", x, y]); }
      else if (C === "V") { y = (rel ? y : 0) + n(); out.push(["L", x, y]); }
      else if (C === "C") { const a = [ox + n(), oy + n(), ox + n(), oy + n(), ox + n(), oy + n()]; out.push(["C", ...a]); cx = a[2]; cy = a[3]; x = a[4]; y = a[5]; }
      else if (C === "S") { const r = last === "C" ? [2 * x - cx, 2 * y - cy] : [x, y], a = [ox + n(), oy + n(), ox + n(), oy + n()]; out.push(["C", r[0], r[1], ...a]); cx = a[0]; cy = a[1]; x = a[2]; y = a[3]; }
      else if (C === "Q" || C === "T") {
        const q = C === "Q" ? [ox + n(), oy + n()] : last === "Q" ? [2 * x - qx, 2 * y - qy] : [x, y], e = [ox + n(), oy + n()];
        out.push(["C", x + 2 / 3 * (q[0] - x), y + 2 / 3 * (q[1] - y), e[0] + 2 / 3 * (q[0] - e[0]), e[1] + 2 / 3 * (q[1] - e[1]), e[0], e[1]]); qx = q[0]; qy = q[1]; x = e[0]; y = e[1];
      } else if (C === "A") {
        const rx = n(), ry = n(), rot = n(), large = flag(), sweep = flag(), ex = ox + n(), ey = oy + n();
        for (const c of arcCurves(x, y, rx, ry, rot, large, sweep, ex, ey)) out.push(["C", ...c]);
        x = ex; y = ey;
      } else break;
      last = C === "S" ? "C" : C === "T" ? "Q" : C;
    }
  } catch { /* the path stops at its first error, as in a browser */ }
  return out;
}
function arcCurves(x1, y1, rx, ry, phi, large, sweep, x2, y2) {
  if (x1 === x2 && y1 === y2) return [];
  rx = Math.abs(rx); ry = Math.abs(ry); if (!rx || !ry) return [[x1, y1, x2, y2, x2, y2]];
  const p = phi * Math.PI / 180, cp = Math.cos(p), sp = Math.sin(p), dx = (x1 - x2) / 2, dy = (y1 - y2) / 2, x = cp * dx + sp * dy, y = -sp * dx + cp * dy;
  const l = x * x / (rx * rx) + y * y / (ry * ry); if (l > 1) { rx *= Math.sqrt(l); ry *= Math.sqrt(l); }
  const num2 = rx * rx * ry * ry - rx * rx * y * y - ry * ry * x * x, den = rx * rx * y * y + ry * ry * x * x, k = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, num2 / den));
  const cxp = k * rx * y / ry, cyp = -k * ry * x / rx, cx = cp * cxp - sp * cyp + (x1 + x2) / 2, cy = sp * cxp + cp * cyp + (y1 + y2) / 2;
  const ang = (ux, uy, vx, vy) => { const a = Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy); return a; };
  const t1 = ang(1, 0, (x - cxp) / rx, (y - cyp) / ry); let dt = ang((x - cxp) / rx, (y - cyp) / ry, (-x - cxp) / rx, (-y - cyp) / ry);
  if (!sweep && dt > 0) dt -= 2 * Math.PI; else if (sweep && dt < 0) dt += 2 * Math.PI;
  const segs = Math.ceil(Math.abs(dt) / (Math.PI / 2) - 1e-9), d = dt / segs, out = [], kk = 4 / 3 * Math.tan(d / 4);
  const pt = (t) => [cx + rx * Math.cos(t) * cp - ry * Math.sin(t) * sp, cy + rx * Math.cos(t) * sp + ry * Math.sin(t) * cp];
  const dv = (t) => [-rx * Math.sin(t) * cp - ry * Math.cos(t) * sp, -rx * Math.sin(t) * sp + ry * Math.cos(t) * cp];
  for (let i = 0; i < segs; i++) {
    const a = t1 + i * d, b = a + d, pa = pt(a), pb = i === segs - 1 ? [x2, y2] : pt(b), da = dv(a), db = dv(b);
    out.push([pa[0] + kk * da[0], pa[1] + kk * da[1], pb[0] - kk * db[0], pb[1] - kk * db[1], pb[0], pb[1]]);
  }
  return out;
}
// the outline of a shape element as segments; null: it is no shape
function shapeSegs(el) {
  const a = el.a, g = (k) => num(a[k]);
  switch (el.tag) {
    case "path": return pathSegs(a.d);
    case "line": return [["M", g("x1"), g("y1")], ["L", g("x2"), g("y2")]];
    case "polyline": case "polygon": {
      const p = nums(a.points), out = []; for (let i = 0; i + 1 < p.length; i += 2) out.push([i ? "L" : "M", p[i], p[i + 1]]);
      if (el.tag === "polygon" && out.length) out.push(["Z"]); return out;
    }
    case "rect": {
      const x = g("x"), y = g("y"), w = g("width"), h = g("height"); if (!(w > 0 && h > 0)) return [];
      let rx = a.rx != null ? num(a.rx) : a.ry != null ? num(a.ry) : 0, ry = a.ry != null ? num(a.ry) : rx; rx = Math.min(Math.max(0, rx), w / 2); ry = Math.min(Math.max(0, ry), h / 2);
      if (!rx || !ry) return [["M", x, y], ["L", x + w, y], ["L", x + w, y + h], ["L", x, y + h], ["Z"]];
      const kx = rx * KAPPA, ky = ry * KAPPA;
      return [["M", x + rx, y], ["L", x + w - rx, y], ["C", x + w - rx + kx, y, x + w, y + ry - ky, x + w, y + ry], ["L", x + w, y + h - ry], ["C", x + w, y + h - ry + ky, x + w - rx + kx, y + h, x + w - rx, y + h], ["L", x + rx, y + h], ["C", x + rx - kx, y + h, x, y + h - ry + ky, x, y + h - ry], ["L", x, y + ry], ["C", x, y + ry - ky, x + rx - kx, y, x + rx, y], ["Z"]];
    }
    case "circle": case "ellipse": {
      const cx = g("cx"), cy = g("cy"), rx = el.tag === "circle" ? g("r") : g("rx"), ry = el.tag === "circle" ? g("r") : g("ry"); if (!(rx > 0 && ry > 0)) return [];
      const kx = rx * KAPPA, ky = ry * KAPPA;
      return [["M", cx + rx, cy], ["C", cx + rx, cy + ky, cx + kx, cy + ry, cx, cy + ry], ["C", cx - kx, cy + ry, cx - rx, cy + ky, cx - rx, cy], ["C", cx - rx, cy - ky, cx - kx, cy - ry, cx, cy - ry], ["C", cx + kx, cy - ry, cx + rx, cy - ky, cx + rx, cy], ["Z"]];
    }
  }
  return null;
}
function segOps(segs, m = null) {
  const o = [], P = m ? (x, y) => f4(m[0] * x + m[2] * y + m[4]) + " " + f4(m[1] * x + m[3] * y + m[5]) : (x, y) => f4(x) + " " + f4(y);
  for (const s of segs) {
    if (s[0] === "M") o.push(P(s[1], s[2]) + " m"); else if (s[0] === "L") o.push(P(s[1], s[2]) + " l");
    else if (s[0] === "C") o.push(P(s[1], s[2]) + " " + P(s[3], s[4]) + " " + P(s[5], s[6]) + " c"); else o.push("h");
  }
  return o.join("\n");
}
const INHERIT = ["fill", "stroke", "stroke-width", "stroke-dasharray", "stroke-dashoffset", "stroke-linecap", "stroke-linejoin", "stroke-miterlimit", "fill-rule", "clip-rule", "fill-opacity", "stroke-opacity", "font-size", "font-weight", "font-family", "text-anchor", "visibility"];
const BASE = { fill: "#000", stroke: "none", "stroke-width": "1", "stroke-dasharray": "none", "stroke-dashoffset": "0", "stroke-linecap": "butt", "stroke-linejoin": "miter", "stroke-miterlimit": "4", "fill-rule": "nonzero", "clip-rule": "nonzero", "fill-opacity": "1", "stroke-opacity": "1", "font-size": "16", "font-weight": "400", "font-family": "", "text-anchor": "start", visibility: "visible", alpha: 1, role: "" };
function styleOf(el, inh) {
  let st = null; const set = (k, val) => { if (val == null || val === "inherit") return; if (!st) st = { ...inh }; st[k] = String(val).trim(); };
  for (const k of INHERIT) if (k in el.a) set(k, el.a[k]);
  if (el.a.style) for (const d of el.a.style.split(";")) { const c = d.indexOf(":"); if (c > 0) { const k = d.slice(0, c).trim(), v = d.slice(c + 1).trim(); if (INHERIT.includes(k) || k === "opacity" || k === "display") { if (k === "opacity") el.a.opacity = v; else if (k === "display") el.a.display = v; else set(k, v); } } }
  if (el.a.opacity != null && num(el.a.opacity, 1) < 1) { if (!st) st = { ...inh }; st.alpha = inh.alpha * Math.max(0, num(el.a.opacity, 1)); }
  return st || inh;
}
const isBold = (w) => /bold|bolder/.test(w) || num(w, 400) >= 600;

// one page's drawing: SVG -> content stream, with what it uses
function drawSvg(root, ctx) {
  const svg = root.kids.find(k => k.tag === "svg"); if (!svg) throw new Error("pdf: no <svg>");
  const ids = new Map(); (function walk(n) { for (const k of n.kids || []) if (k.tag) { if (k.a.id) ids.set(k.a.id, k); walk(k); } })(svg);
  const vb = nums(svg.a.viewBox), len = (s, ref) => { const n = parseFloat(s); if (!Number.isFinite(n)) return null; const u = String(s).trim().replace(/^[+-]?[\d.eE+-]+/, ""); return u === "mm" ? n * MM : u === "cm" ? n * MM * 10 : u === "in" ? n * 72 : u === "pt" ? n : u === "%" ? ref * n / 100 : n * 0.75; };
  const vw = vb.length === 4 ? vb[2] : num(svg.a.width, 300), vh = vb.length === 4 ? vb[3] : num(svg.a.height, 150);
  const W = len(svg.a.width, vw * 0.75) ?? (ctx.size ? ctx.size[0] : vw * 0.75), H = len(svg.a.height, vh * 0.75) ?? (ctx.size ? ctx.size[1] : vh * 0.75);
  const s = Math.min(W / vw, H / vh), tx = (W - vw * s) / 2, ty = (H - vh * s) / 2, minx = vb.length === 4 ? vb[0] : 0, miny = vb.length === 4 ? vb[1] : 0;
  const o = [`${f4(s)} 0 0 ${f4(-s)} ${f4(tx - s * minx)} ${f4(H - ty + s * miny)} cm`, "2 J 0 j 4 M"];
  // the graphics state now, kept as q and Q keep it
  let gs = { fill: "0 0 0", stroke: "0 0 0", w: 1, dash: "[] 0", cap: 2, join: 0, miter: 4, ext: "1/1" }; const stack = [];
  const q = () => { stack.push(gs); gs = { ...gs }; o.push("q"); }, Q = () => { gs = stack.pop(); o.push("Q"); };
  const setv = (k, v, op) => { if (gs[k] !== v) { gs[k] = v; o.push(op); } };
  const rgb = (c) => c.map(f4).join(" ");
  const ext = (ca, CA) => { const k = f4(ca) + "/" + f4(CA); if (gs.ext === k) return; gs.ext = k; let n = ctx.ext.get(k); if (!n) { n = "GS" + (ctx.ext.size + 1); ctx.ext.set(k, n); } o.push(`/${n} gs`); };
  const roles = ctx.roles;
  function clipOps(ref, m0) {
    const cp = ids.get(ref); if (!cp || cp.tag !== "clipPath") return null;
    const m1 = mul(m0, parseTransform(cp.a.transform)), shapes = [];
    for (const k of cp.kids) {
      if (!k.tag || k.a.display === "none") continue;
      const sg = shapeSegs(k); if (!sg?.length) continue;
      shapes.push({ ops: segOps(sg, mul(m1, parseTransform(k.a.transform))), eo: (k.a["clip-rule"] || cp.a["clip-rule"] || "nonzero") === "evenodd" });
    }
    return shapes;
  }
  function paint(segs, st, el) {
    const fillC = el.tag === "line" ? null : parseColor(st.fill), strokeC = parseColor(st.stroke), sw = num(st["stroke-width"], 1);
    let fill = fillC, stroke = strokeC && sw > 0 ? strokeC : null;
    if (fill && fill.url) { const pat = ids.get(fill.url); if (pat?.tag !== "pattern") fill = fill.or; else { ctx.stats.lostPatterns++; fill = fill.or; } }
    if (stroke && stroke.url) stroke = stroke.or;
    if (!fill && !stroke) return;
    const fa = st.alpha * Math.max(0, Math.min(1, num(st["fill-opacity"], 1))), sa = st.alpha * Math.max(0, Math.min(1, num(st["stroke-opacity"], 1)));
    if ((fill ? fa : 0) <= 0 && (stroke ? sa : 0) <= 0) return;
    ext(fill ? fa : 1, stroke ? sa : 1);
    if (fill) setv("fill", rgb(fill), rgb(fill) + " rg");
    if (stroke) {
      setv("stroke", rgb(stroke), rgb(stroke) + " RG"); setv("w", sw, f4(sw) + " w");
      const cap = { butt: 0, round: 1, square: 2 }[st["stroke-linecap"]] ?? 0, join = { miter: 0, round: 1, bevel: 2 }[st["stroke-linejoin"]] ?? 0;
      setv("cap", cap, cap + " J"); setv("join", join, join + " j"); const ml = Math.max(1, num(st["stroke-miterlimit"], 4)); setv("miter", ml, f4(ml) + " M");
      let da = st["stroke-dasharray"] === "none" ? [] : nums(st["stroke-dasharray"]); if (da.some(x => x < 0) || !da.some(x => x > 0)) da = []; if (da.length % 2) da = da.concat(da);
      const d = `[${da.map(f4).join(" ")}] ${da.length ? f4(num(st["stroke-dashoffset"], 0)) : 0}`; setv("dash", d, d + " d");
    }
    const eo = st["fill-rule"] === "evenodd";
    o.push(segOps(segs), fill && stroke ? (eo ? "B*" : "B") : fill ? (eo ? "f*" : "f") : "S");
    ctx.stats.shapes++;
  }
  function textOf(el) { let t = ""; for (const k of el.kids) t += k.text != null ? k.text : k.tag === "tspan" || k.tag === "a" ? textOf(k) : ""; return t; }
  function drawText(el, st) {
    const t = textOf(el).replace(/[\r\n\t]+/g, " ").replace(/ {2,}/g, " ").trim(); if (!t) return;
    const fillC = parseColor(st.fill), strokeC = parseColor(st.stroke), sw = num(st["stroke-width"], 1), fill = fillC && !fillC.url ? fillC : null, stroke = strokeC && !strokeC.url && sw > 0 ? strokeC : null;
    if (!fill && !stroke) return;
    const size = num(st["font-size"], 16), bold = isBold(st["font-weight"]), gl = ctx.fonts.glyphs(bold, t), F = ctx.fonts.F[bold ? "bold" : "regular"];
    const w = gl.reduce((x, g) => x + F.adv(g), 0) * size / F.upm, an = st["text-anchor"];
    const x = (nums(el.a.x)[0] || 0) + (nums(el.a.dx)[0] || 0) - (an === "middle" ? w / 2 : an === "end" ? w : 0), y = (nums(el.a.y)[0] || 0) + (nums(el.a.dy)[0] || 0);
    ext(fill ? st.alpha * num(st["fill-opacity"], 1) : 1, stroke ? st.alpha * num(st["stroke-opacity"], 1) : 1);
    if (fill) setv("fill", rgb(fill), rgb(fill) + " rg");
    if (stroke) { setv("stroke", rgb(stroke), rgb(stroke) + " RG"); setv("w", sw, f4(sw) + " w"); }
    o.push(`BT /${bold ? "F2" : "F1"} 1 Tf${fill && stroke ? " 2 Tr" : stroke ? " 1 Tr" : ""} ${f4(size)} 0 0 ${f4(-size)} ${f4(x)} ${f4(y)} Tm ${glyphHex(gl)} Tj ET`);
    ctx.stats.texts++;
  }
  function drawImage(el, st) {
    const href = el.a.href ?? el.a["xlink:href"]; if (!href) return;
    const x = num(el.a.x), y = num(el.a.y), w = num(el.a.width), h = num(el.a.height); if (!(w > 0 && h > 0)) return;
    const name = ctx.image(href); if (!name) return;
    o.push({ image: href, x, y, w, h, par: el.a.preserveAspectRatio || "xMidYMid meet", alpha: st.alpha });
  }
  function walk(el, inh) {
    if (!el.tag || el.a.display === "none") return;
    if (["defs", "clipPath", "pattern", "mask", "title", "desc", "metadata", "style", "script", "symbol", "marker", "linearGradient", "radialGradient", "filter"].includes(el.tag)) return;
    const st = styleOf(el, inh), tr = el.a.transform ? parseTransform(el.a.transform) : null, clip = /url\(\s*#([^)\s]+)\s*\)/.exec(el.a["clip-path"] || "")?.[1];
    let role = ""; if (el.a.class) for (const c of el.a.class.split(/\s+/)) if (roles[c]) { role = roles[c]; break; }
    const mark = role && role !== inh.role, mine = mark ? { ...st, role } : st;
    if (mark) { let n = ctx.ocg.get(role); if (!n) { n = "OC" + (ctx.ocg.size + 1); ctx.ocg.set(role, n); } o.push(`/OC /${n} BDC`); }
    const wrap = !!(tr && !isId(tr)) || !!clip;
    if (wrap) { q(); if (tr && !isId(tr)) o.push(tr.map(f4).join(" ") + " cm"); }
    const body = () => {
      if (mine.visibility === "hidden" || mine.visibility === "collapse") { if (el.tag === "g" || el.tag === "svg" || el.tag === "a") for (const k of el.kids) walk(k, mine); return; }
      if (el.tag === "g" || el.tag === "svg" || el.tag === "a" || el.tag === "switch") { for (const k of el.kids) walk(k, mine); return; }
      if (el.tag === "text") return drawText(el, mine);
      if (el.tag === "image") return drawImage(el, mine);
      const sg = shapeSegs(el); if (sg?.length) paint(sg, mine, el);
    };
    if (clip) {
      const shapes = clipOps(clip, ID);
      if (shapes && shapes.length) {
        // several shapes are their union: one path when none needs even-odd, else the content once under each
        if (shapes.length === 1 || !shapes.some(x => x.eo)) { o.push(shapes.map(x => x.ops).join("\n"), shapes.length === 1 && shapes[0].eo ? "W* n" : "W n"); body(); }
        else for (const sh of shapes) { q(); o.push(sh.ops, sh.eo ? "W* n" : "W n"); body(); Q(); }
      } else if (!shapes) body(); // (a clip that is not there: drawn as if none)
    } else body();
    if (wrap) Q();
    if (mark) o.push("EMC");
  }
  walk(svg, { ...BASE, ...Object.fromEntries(INHERIT.filter(k => k in svg.a).map(k => [k, svg.a[k]])) });
  return { ops: o, size: [W, H] };
}
// the picture's place by preserveAspectRatio
function fitImage(it, iw, ih) {
  let { x, y, w, h } = it; const p = String(it.par).trim().split(/\s+/), al = p[0] || "xMidYMid", slice = p[1] === "slice";
  if (al !== "none" && iw > 0 && ih > 0) {
    const s = slice ? Math.max(w / iw, h / ih) : Math.min(w / iw, h / ih), nw = iw * s, nh = ih * s;
    const fx = /xMin/.test(al) ? 0 : /xMax/.test(al) ? 1 : 0.5, fy = /YMin/.test(al) ? 0 : /YMax/.test(al) ? 1 : 0.5;
    return { x: x + (w - nw) * fx, y: y + (h - nh) * fy, w: nw, h: nh, clip: slice ? [x, y, w, h] : null };
  }
  return { x, y, w, h, clip: null };
}

// ---------- layers ----------
const ROLE_NAMES = {
  tr: { cut: "Kesilen", wall: "Duvar katmanları", seen: "Görünen", railing: "Korkuluk", stair: "Merdiven", window: "Pencere", door: "Kapı", furniture: "Mobilya ve donatı", dim: "Ölçü", axis: "Aks ve kesit çizgisi", clash: "Çakışma", text: "Yazı", level: "Kot", hatch: "Tarama", plot: "Parsel", setback: "Çekme mesafesi", frame: "Antet, not ve lejant" },
  en: { cut: "Cut", wall: "Wall layers", seen: "Seen", railing: "Railing", stair: "Stair", window: "Window", door: "Door", furniture: "Furniture and fixtures", dim: "Dimensions", axis: "Axes and section lines", clash: "Clash", text: "Text", level: "Levels", hatch: "Hatch", plot: "Plot", setback: "Setback", frame: "Title block, notes and legend" },
};
const ROLE_ORDER = Object.keys(ROLE_NAMES.tr);
// the program named in the file (Creator, Producer): the tool's own name, given by the tool
const MAKER = { creator: "compu.tr", producer: "compu.tr pdf.js" };

async function common(w, { title, lang, author, date, creator = MAKER.creator, producer = MAKER.producer }) {
  const info = w.add(`<< /Title ${pdfString(title || "")} /Creator ${pdfString(creator)} /Producer ${pdfString(producer)}${author ? " /Author " + pdfString(author) : ""} /CreationDate (${pdfDate(date || new Date())}) /ModDate (${pdfDate(date || new Date())}) >>`);
  return { info, lang: lang === "en" ? "en-GB" : "tr-TR" };
}
function outlines(w, items) {
  if (!items.length) return 0;
  const top = w.alloc(), ids = items.map(() => w.alloc());
  items.forEach((it, i) => w.put(ids[i], `<< /Title ${pdfString(it.title)} /Parent ${top} 0 R${i ? ` /Prev ${ids[i - 1]} 0 R` : ""}${i < items.length - 1 ? ` /Next ${ids[i + 1]} 0 R` : ""} /Dest [${it.page} 0 R ${it.y != null ? `/XYZ 0 ${f4(it.y)} 0` : "/Fit"}] >>`));
  w.put(top, `<< /Type /Outlines /First ${ids[0]} 0 R /Last ${ids.at(-1)} 0 R /Count ${items.length} >>`);
  return top;
}

// ---------- the set of sheets ----------
export async function sheetsPdf(sheets, { title = "", lang = "tr", author = "", date = null, onProgress = null, signal = null, fonts = null, roles = {}, creator, producer } = {}) {
  if (!Array.isArray(sheets) || !sheets.length) throw new Error("pdf: no sheets to write");
  const L = lang === "en" ? "en" : "tr", w = new Writer(), fs = fontSet(fonts || await loadFonts());
  const fontIds = { regular: w.alloc(), bold: w.alloc() }, pagesId = w.alloc(), pages = [], ext = new Map(), ocg = new Map(), images = new Map();
  const stats = { shapes: 0, texts: 0, images: 0, lostPatterns: 0 };
  for (const [i, sh] of sheets.entries()) {
    if (signal?.aborted) throw aborted();
    onProgress?.(i, sheets.length, sh.title || "");
    const paper = PAPERS_PT[sh.paper], ctx = {
      fonts: fs, roles, ext, ocg, stats, images, size: paper ? [paper[1] * MM, paper[0] * MM] : null,
      image(href) { if (!images.has(href)) { const it = { name: "Im" + (images.size + 1) }; it.ready = imageObject(w, href).then(r => (it.obj = r)).catch(() => (it.obj = null)); images.set(href, it); } return images.get(href).name; },
    };
    const { ops, size } = drawSvg(parseXml(String(sh.svg || "")), ctx);
    const usedImages = new Set();
    for (const op of ops) if (typeof op === "object") { await images.get(op.image).ready; }
    const content = ops.map(op => {
      if (typeof op === "string") return op;
      const im = images.get(op.image); if (!im.obj) return ""; usedImages.add(im); stats.images++;
      const f = fitImage(op, im.obj.w, im.obj.h);
      return `q ${f.clip ? `${f4(f.clip[0])} ${f4(f.clip[1])} ${f4(f.clip[2])} ${f4(f.clip[3])} re W n ` : ""}${f4(f.w)} 0 0 ${f4(-f.h)} ${f4(f.x)} ${f4(f.y + f.h)} cm /${im.name} Do Q`;
    }).join("\n");
    const cs = await w.stream(null, "", content), pid = w.alloc();
    pages.push({ id: pid, size, cs, usedImages, ocgUsed: new Set(ocg.values()), sh });
    await breath();
  }
  if (signal?.aborted) throw aborted();
  onProgress?.(sheets.length, sheets.length, "");
  // the layers, in a fixed order
  const roleList = [...ocg.keys()].sort((a, b) => (ROLE_ORDER.indexOf(a) + 1 || 99) - (ROLE_ORDER.indexOf(b) + 1 || 99)), ocgIds = new Map();
  for (const r of roleList) ocgIds.set(r, w.add(`<< /Type /OCG /Name ${pdfString(ROLE_NAMES[L][r] || r)} /Usage << /Print << /PrintState /ON >> /View << /ViewState /ON >> >> >>`));
  const extDict = [...ext].map(([k, n]) => { const [ca, CA] = k.split("/"); return `/${n} << /Type /ExtGState /ca ${ca} /CA ${CA} >>`; }).join(" ");
  const ocProps = [...ocg].map(([r, n]) => `/${n} ${ocgIds.get(r)} 0 R`).join(" ");
  for (const p of pages) {
    const xo = [...p.usedImages].map(im => `/${im.name} ${im.obj.id} 0 R`).join(" ");
    w.put(p.id, `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${f4(p.size[0])} ${f4(p.size[1])}] /Contents ${p.cs} 0 R /Resources << /Font << /F1 ${fontIds.regular} 0 R /F2 ${fontIds.bold} 0 R >>${extDict ? ` /ExtGState << ${extDict} >>` : ""}${xo ? ` /XObject << ${xo} >>` : ""}${ocProps ? ` /Properties << ${ocProps} >>` : ""} >> >>`);
  }
  w.put(pagesId, `<< /Type /Pages /Kids [${pages.map(p => p.id + " 0 R").join(" ")}] /Count ${pages.length} >>`);
  await fs.write(w, fontIds);
  const { info, lang: lg } = await common(w, { title, lang, author, date, creator, producer });
  const out = outlines(w, pages.map(p => ({ title: [p.sh.no, p.sh.title].filter(Boolean).join(" ") || String(pages.indexOf(p) + 1), page: p.id })));
  const labels = `/PageLabels << /Nums [${pages.map((p, i) => `${i} << /P ${pdfString(p.sh.no || String(i + 1))} >>`).join(" ")}] >>`;
  const ocs = roleList.length ? ` /OCProperties << /OCGs [${roleList.map(r => ocgIds.get(r) + " 0 R").join(" ")}] /D << /Name ${pdfString(L === "tr" ? "Paftalar" : "Sheets")} /Order [${roleList.map(r => ocgIds.get(r) + " 0 R").join(" ")}] /ON [${roleList.map(r => ocgIds.get(r) + " 0 R").join(" ")}] /BaseState /ON >> >>` : "";
  const root = w.add(`<< /Type /Catalog /Pages ${pagesId} 0 R /Lang ${pdfString(lg)} ${labels}${out ? ` /Outlines ${out} 0 R /PageMode /UseOutlines` : ""}${ocs} /ViewerPreferences << /DisplayDocTitle true >> >>`);
  const bytes = w.finish(root, info);
  sheetsPdf.last = { ...stats, missing: fs.missing, lost: fs.lost, layers: roleList }; lostNow = fs.lost;
  return bytes;
}

// ---------- a text document ----------
const PT = { h1: 17, h2: 13, h3: 11, p: 10, small: 8.5, table: 9 };
const runsOf = (t) => (Array.isArray(t) ? t : [t]).flatMap(r => (r == null ? [] : typeof r === "object" ? [{ text: String(r.text ?? ""), b: !!r.b }] : [{ text: String(r), b: false }]));
// lines of at most width: [{runs: [{text, b, x}], w}]
function wrap(fs, runs, size, width, forceBold = false) {
  const words = []; // {text, b, space} or {br}
  for (const r of runs) {
    const b = forceBold || r.b;
    r.text.split("\n").forEach((part, i) => {
      if (i) words.push({ br: true });
      // (a run that begins with a space parts it from the word before, also when that word is of another run)
      else if (/^\s/.test(part) && words.length && !words.at(-1).br) words.at(-1).space = true;
      for (const m of part.matchAll(/(\S+)(\s*)/g)) words.push({ text: m[1], b, space: m[2].length > 0 });
    });
  }
  const lines = []; let cur = [], x = 0;
  const sp = (b) => fs.width(b, " ", size);
  // (words of one weight in one piece: a line's text is copied out as it reads)
  const push = () => { const rs = []; for (const r of cur) { const l = rs.at(-1); if (l && l.b === r.b && l.space) { l.text += " " + r.text; l.space = r.space; } else rs.push({ ...r }); } lines.push({ runs: rs, w: x }); cur = []; x = 0; };
  for (const wd of words) {
    if (wd.br) { push(); continue; }
    let tw = fs.width(wd.b, wd.text, size);
    const gap = cur.length && cur.at(-1).space ? sp(cur.at(-1).b) : 0;
    if (cur.length && x + gap + tw > width) push();
    // a word longer than the line: cut by letters
    if (tw > width) {
      let piece = "";
      for (const ch of wd.text) { if (fs.width(wd.b, piece + ch, size) > width && piece) { cur.push({ text: piece, b: wd.b, x: 0 }); x = fs.width(wd.b, piece, size); push(); piece = ""; } piece += ch; }
      wd.text = piece; tw = fs.width(wd.b, piece, size);
    }
    const g2 = cur.length && cur.at(-1).space ? sp(cur.at(-1).b) : 0;
    cur.push({ text: wd.text, b: wd.b, x: x + g2, space: wd.space }); x += g2 + tw;
  }
  if (cur.length || !lines.length) push();
  return lines;
}
export async function docPdf({ title = "", lang = "tr", blocks = [] } = {}, { paper = "A4", date = null, footer = "", author = "", fonts = null, signal = null, creator, producer } = {}) {
  if (!Array.isArray(blocks) || !blocks.length) throw new Error("pdf: an empty document");
  const fs = fontSet(fonts || await loadFonts()), [pw, ph] = (PAPERS_PT[paper] || PAPERS_PT.A4).map(x => x * MM), M = 15 * MM, CW = pw - 2 * M, top = ph - M, bottom = M + 6;
  const pages = [[]]; let y = top; const marks = [];
  const page = () => pages.at(-1), newPage = () => { pages.push([]); y = top; };
  const lead = (size) => size * 1.32;
  const textLine = (ln, x, yy, size, color = "0 0 0") => { for (const r of ln.runs) page().push({ t: r.text, b: r.b, x: x + r.x, y: yy, size, color }); };
  // the first part of a block: how much room a heading must find under it
  const firstOf = (b) => {
    if (!b) return 0;
    if (b.h) return lead(PT["h" + b.h]) + 8;
    if (b.table) { const t = b.table; return (t.head ? rowH(t, t.head, true) : 0) + (t.rows?.[0] ? rowH(t, t.rows[0]) : 0); }
    if (b.ul || b.ol) return lead(PT.p);
    return lead(b.small != null ? PT.small : PT.p);
  };
  const colW = (t) => {
    const n = Math.max(t.head?.length || 0, ...(t.rows || []).map(r => r.length)); if (!n) return [];
    if (t.widths && t.widths.length === n) { const s = t.widths.reduce((a, b) => a + b, 0); return t.widths.map(x => x / s * CW); }
    // by what the columns hold: each its longest word at least, the rest by how much text it has
    const pad = 8, size = PT.table, min = [], want = [];
    for (let i = 0; i < n; i++) {
      const cells = [t.head?.[i], ...(t.rows || []).map(r => r[i])].filter(c => c != null), txt = cells.map(c => runsOf(c).map(r => r.text).join(""));
      // (a short cell is kept on one line, a long one may wrap at its words)
      min.push(Math.min(CW / n * 1.6, pad + Math.max(10, ...txt.map(s => { const whole = fs.width(true, s, size); return whole <= CW * 0.22 ? whole : Math.max(...s.split(/\s+/).map(wd => fs.width(true, wd, size))); })))); want.push(pad + Math.max(10, ...txt.map(s => Math.max(...s.split("\n").map(l => fs.width(false, l, size))))));
    }
    const sw = want.reduce((a, b) => a + b, 0); if (sw <= CW) return want.map(x => x * CW / sw);
    const sm = min.reduce((a, b) => a + b, 0), rest = Math.max(0, CW - sm), extra = want.map((x, i) => Math.max(0, x - min[i])), se = extra.reduce((a, b) => a + b, 0) || 1;
    return min.map((x, i) => (sm > CW ? x * CW / sm : x + rest * extra[i] / se));
  };
  const cellLines = (t, row, bold) => { const ws = t._w || (t._w = colW(t)); return row.map((c, i) => wrap(fs, runsOf(c ?? ""), PT.table, Math.max(10, ws[i] - 8), bold)); };
  function rowH(t, row, bold) { return Math.max(1, ...cellLines(t, row, bold).map(l => l.length)) * lead(PT.table) + 5; }
  const need = (h) => { if (y - h < bottom && y < top - 1) newPage(); };
  const drawRow = (t, row, bold) => {
    const ws = t._w, ls = cellLines(t, row, bold), h = rowH(t, row, bold); let x = M;
    ls.forEach((lines, i) => { lines.forEach((ln, k) => textLine(ln, x + 2, y - 3 - PT.table * 0.8 - k * lead(PT.table), PT.table)); x += ws[i]; });
    y -= h; page().push({ line: [M, y + 1, M + CW, y + 1], w: bold ? 0.8 : 0.35, gray: bold ? 0.2 : 0.65 });
  };
  for (const [bi, b] of blocks.entries()) {
    if (signal?.aborted) throw aborted();
    if (b.h) {
      const size = PT["h" + b.h] || PT.h3, lines = wrap(fs, runsOf(b.text), size, CW, true), before = b.h === 1 ? 0 : b.h === 2 ? 10 : 8, h = lines.length * lead(size) + (b.h === 3 ? 4 : 3);
      if (y < top - 1) y -= before;
      // a heading never stands alone at a page's foot
      if (y - h - firstOf(blocks[bi + 1]) < bottom && y < top - 1) newPage();
      for (const ln of lines) { y -= lead(size); textLine(ln, M, y + size * 0.25, size); }
      if (b.h <= 2) marks.push({ title: runsOf(b.text).map(r => r.text).join(""), page: pages.length - 1, y: y + lead(size) * lines.length + 4 });
      if (b.h === 3) page().push({ line: [M, y - 1, M + CW, y - 1], w: 0.6, gray: 0.6 });
      y -= b.h === 3 ? 4 : 3;
    } else if (b.p != null || b.small != null) {
      const small = b.p == null, size = small ? PT.small : PT.p, lines = wrap(fs, runsOf(small ? b.small : b.p), size, CW);
      for (const ln of lines) { need(lead(size)); y -= lead(size); textLine(ln, M, y + size * 0.25, size, small ? "0.33 0.33 0.33" : "0 0 0"); }
      y -= small ? 3 : 5;
    } else if (b.ul || b.ol) {
      const items = b.ul || b.ol, size = PT.p, ind = 14;
      items.forEach((it, i) => {
        const lines = wrap(fs, runsOf(it), size, CW - ind), mark = b.ul ? "•" : `${i + 1}.`;
        lines.forEach((ln, k) => { need(lead(size)); y -= lead(size); if (!k) page().push({ t: mark, b: false, x: M + ind - 4 - fs.width(false, mark, size), y: y + size * 0.25, size, color: "0 0 0" }); textLine(ln, M + ind, y + size * 0.25, size); });
        y -= 1.5;
      });
      y -= 4;
    } else if (b.table) {
      const t = { ...b.table, rows: b.table.rows || [] }; t._w = colW(t); if (!t._w.length) continue;
      const head = () => { if (t.head) drawRow(t, t.head, true); };
      need((t.head ? rowH(t, t.head, true) : 0) + (t.rows[0] ? rowH(t, t.rows[0]) : 0)); head();
      for (const r of t.rows) {
        const h = rowH(t, r);
        // a row is never split: it goes whole to the next page, under the heading row again
        if (y - h < bottom && h < top - bottom - 40) { newPage(); head(); }
        drawRow(t, r);
      }
      y -= 8;
    }
  }
  while (pages.length > 1 && !pages.at(-1).length) pages.pop();
  // writing: the same fonts, page numbers at the foot
  const w = new Writer(), fontIds = { regular: w.alloc(), bold: w.alloc() }, pagesId = w.alloc(), pids = [], N = pages.length;
  for (const [i, items] of pages.entries()) {
    const o = [];
    const txt = (s, b, x, yy, size, color) => { const gl = fs.glyphs(b, s); o.push(`BT ${color} rg /${b ? "F2" : "F1"} ${f4(size)} Tf 1 0 0 1 ${f4(x)} ${f4(yy)} Tm ${glyphHex(gl)} Tj ET`); };
    for (const it of items) {
      if (it.line) o.push(`${f4(it.gray)} G ${f4(it.w)} w ${f4(it.line[0])} ${f4(it.line[1])} m ${f4(it.line[2])} ${f4(it.line[3])} l S`);
      else txt(it.t, it.b, it.x, it.y, it.size, it.color);
    }
    const no = `${i + 1} / ${N}`; txt(no, false, pw - M - fs.width(false, no, 8), M - 14, 8, "0.33 0.33 0.33");
    if (footer) { const f = wrap(fs, runsOf(footer), 8, CW - 60)[0]; if (f) for (const r of f.runs) txt(r.text, r.b, M + r.x, M - 14, 8, "0.33 0.33 0.33"); }
    const cs = await w.stream(null, "", o.join("\n")), id = w.alloc();
    w.put(id, `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${f4(pw)} ${f4(ph)}] /Contents ${cs} 0 R /Resources << /Font << /F1 ${fontIds.regular} 0 R /F2 ${fontIds.bold} 0 R >> >> >>`);
    pids.push(id);
  }
  w.put(pagesId, `<< /Type /Pages /Kids [${pids.map(p => p + " 0 R").join(" ")}] /Count ${N} >>`);
  await fs.write(w, fontIds);
  const { info, lang: lg } = await common(w, { title, lang, author, date, creator, producer });
  const out = outlines(w, marks.map(m => ({ title: m.title, page: pids[m.page], y: m.y })));
  const root = w.add(`<< /Type /Catalog /Pages ${pagesId} 0 R /Lang ${pdfString(lg)}${out ? ` /Outlines ${out} 0 R` : ""} /ViewerPreferences << /DisplayDocTitle true >> >>`);
  const bytes = w.finish(root, info);
  docPdf.last = { pages: N, missing: fs.missing, lost: fs.lost }; lostNow = fs.lost;
  return bytes;
}
