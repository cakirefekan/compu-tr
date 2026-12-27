// node 3d/tests/pdf.test.mjs : the PDF writer (pdf.js), read back here: the file's frame (header, every xref offset,
// startxref, trailer), pages and their paper, Info, bookmarks, page labels, layers, fonts embedded with ToUnicode,
// the text that comes out of it; the example house's whole set, a text document, and the edges
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { inflateSync, deflateSync } from "node:zlib";
import * as SC from "../public/app/scene.js";
import * as SH from "../public/app/sheets.js";
import * as P from "../public/app/pdf.js";
import { PAPERS, frame } from "../public/app/sheetframe.js";

const latin = (u8) => Buffer.from(u8).toString("latin1");
// ---- a small reader: objects by the xref, streams opened, text read through each font's ToUnicode
export function readPdf(u8) {
  const s = latin(u8);
  assert.ok(s.startsWith("%PDF-1.7\n"), "header"); assert.ok(u8[9] === 0x25 && u8[10] > 127, "a binary comment line");
  assert.ok(s.trimEnd().endsWith("%%EOF"));
  const sx = +/startxref\s+(\d+)\s+%%EOF\s*$/.exec(s)[1]; assert.equal(s.slice(sx, sx + 4), "xref", "startxref points at the xref");
  const head = /^xref\n0 (\d+)\n/.exec(s.slice(sx)); const n = +head[1], at = sx + head[0].length, offs = [];
  for (let i = 0; i < n; i++) { const e = s.slice(at + 20 * i, at + 20 * i + 20); assert.match(e, /^\d{10} \d{5} [nf][\r ]\n$/, "a 20 byte entry"); offs.push(+e.slice(0, 10)); }
  const trailer = s.slice(at + 20 * n, sx + 99999); assert.match(trailer, /^trailer\n<< \/Size (\d+)/); assert.equal(+/\/Size (\d+)/.exec(trailer)[1], n);
  const obj = new Map();
  for (let i = 1; i < n; i++) {
    assert.equal(s.slice(offs[i], offs[i] + `${i} 0 obj`.length), `${i} 0 obj`, `object ${i} stands where the xref says`);
    const end = s.indexOf("\nendobj", offs[i]), body = s.slice(offs[i] + `${i} 0 obj\n`.length, end);
    const st = body.indexOf("\nstream\n"); let data = null, dict = body;
    if (st >= 0) {
      dict = body.slice(0, st); const len = +/\/Length (\d+)/.exec(dict)[1], b0 = offs[i] + `${i} 0 obj\n`.length + st + 8;
      const raw = u8.subarray(b0, b0 + len); assert.equal(s.slice(b0 + len, b0 + len + 10), "\nendstream", `object ${i}: its /Length is right`);
      data = /\/FlateDecode/.test(dict) ? inflateSync(raw) : Buffer.from(raw);
    }
    obj.set(i, { dict, data });
  }
  const ref = (d, k) => +(new RegExp(`/${k} (\\d+) 0 R`).exec(d) || [])[1];
  const root = obj.get(ref(trailer, "Root")).dict, info = obj.get(ref(trailer, "Info")).dict;
  const kids = [...obj.get(ref(root, "Pages")).dict.match(/\/Kids \[([^\]]*)\]/)[1].matchAll(/(\d+) 0 R/g)].map(m => +m[1]);
  const pages = kids.map(k => {
    const d = obj.get(k).dict, mb = /\/MediaBox \[([^\]]*)\]/.exec(d)[1].split(" ").map(Number);
    return { id: k, dict: d, box: mb, content: latin(obj.get(ref(d, "Contents")).data) };
  });
  // the fonts: ToUnicode of each Type0
  const fonts = new Map();
  for (const [i, o] of obj) if (/\/Subtype \/Type0/.test(o.dict)) {
    const tu = obj.get(ref(o.dict, "ToUnicode")).data.toString("latin1"), map = new Map();
    for (const [, g, u] of tu.matchAll(/<([0-9A-F]{4})> <([0-9A-F]+)>/g)) map.set(parseInt(g, 16), String.fromCharCode(...u.match(/.{4}/g).map(h => parseInt(h, 16))));
    fonts.set(i, { dict: o.dict, map, desc: obj.get(+/\/DescendantFonts \[(\d+) 0 R\]/.exec(o.dict)[1]) });
  }
  const textOf = (pg) => {
    const fr = new Map([...pg.dict.matchAll(/\/(F\d) (\d+) 0 R/g)].map(m => [m[1], fonts.get(+m[2])])), out = [];
    for (const m of pg.content.matchAll(/\/(F\d) [\d.]+ Tf[^<]*<([0-9A-F]*)> Tj/g)) { const f = fr.get(m[1]); out.push((m[2].match(/.{4}/g) || []).map(h => f.map.get(parseInt(h, 16)) ?? "\ufffd").join("")); }
    return out;
  };
  return { s, obj, root, info, pages, fonts, textOf, trailer };
}
const pdfText = (x) => { const m = /^<FEFF([0-9A-F]*)>$/.exec(x); return m ? String.fromCharCode(...(m[1].match(/.{4}/g) || []).map(h => parseInt(h, 16))) : x.replace(/^\(|\)$/g, "").replace(/\\(.)/g, "$1"); };
const pt = (mm) => Math.round(mm * 72 / 25.4 * 100) / 100;

// 1 the example house's whole set, as the panel makes it
const ex = SC.parse(JSON.parse(readFileSync(new URL("../public/examples/iki-katli-ev.json", import.meta.url), "utf8")), {});
// (a picture of the model is drawn by WebGL in the page; here a small PNG stands for it)
const png1 = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
const ed = { scene: ex, setDoc: () => true, exportSheet: async () => png1 };
const sheets = await SH.buildSheets({ ed, ui: "tr", opts: {} }, null, {});
assert.equal(sheets.length, 17);
const seen = []; let t0 = Date.now();
const bytes = await SH.sheetsToPdf(sheets, { title: "İki katlı ev · Pafta", lang: "tr", author: "Mimar <A&B>", date: new Date(2026, 11, 27, 10, 5, 0), onProgress: (i, n, t) => seen.push([i, n, t]) });
const ms = Date.now() - t0, R = readPdf(bytes);
assert.equal(R.pages.length, 17, "a page a sheet");
sheets.forEach((sh, i) => { const [w, h] = PAPERS[sh.paper]; assert.deepEqual(R.pages[i].box.map(x => Math.round(x * 100) / 100), [0, 0, pt(w), pt(h)], sh.no + ": its paper, landscape"); });
assert.equal(seen[0][2], "VAZİYET PLANI"); assert.deepEqual(seen.at(-1).slice(0, 2), [17, 17], "progress to the end");
// Info
assert.match(R.info, /\/Creator \(3d.compu.tr\)/); assert.equal(pdfText(/\/Title (<[^>]*>|\([^)]*\))/.exec(R.info)[1]), "İki katlı ev · Pafta");
assert.equal(pdfText(/\/Author (<[^>]*>|\([^)]*\))/.exec(R.info)[1]), "Mimar <A&B>"); assert.match(R.info, /\/CreationDate \(D:20261227100500[+-]\d\d'\d\d'\)/);
// bookmarks and labels: a sheet's number and name
const titles = [...R.obj.values()].filter(o => /\/Parent \d+ 0 R \/(Prev|Next|Dest)/.test(o.dict) && /\/Dest/.test(o.dict)).map(o => pdfText(/\/Title (<[^>]*>|\([^)]*\))/.exec(o.dict)[1]));
assert.equal(titles.length, 17); assert.ok(titles.includes("M-02 ZEMİN KAT PLANI"), titles.join(", ")); assert.ok(titles.includes("M-13 MAHAL LİSTESİ"));
assert.match(R.root, /\/PageLabels << \/Nums \[0 << \/P \(M-01\) >> 1 << \/P \(M-02\) >>/); assert.match(R.root, /\/Lang \(tr-TR\)/);
// layers: by the role of the drawing's classes; a page names those it uses
const ocgs = [...R.obj.values()].filter(o => /\/Type \/OCG/.test(o.dict)).map(o => pdfText(/\/Name (<[^>]*>|\([^)]*\))/.exec(o.dict)[1]));
for (const l of ["Ölçü", "Mobilya ve donatı", "Tarama", "Aks ve kesit çizgisi", "Kesilen", "Yazı"]) assert.ok(ocgs.includes(l), "a layer: " + l + " in " + ocgs);
assert.match(R.root, /\/OCProperties << \/OCGs \[/); assert.match(R.pages[1].content, /\/OC \/OC\d+ BDC/); assert.match(R.pages[1].dict, /\/Properties << \/OC\d+ \d+ 0 R/);
assert.equal((R.pages[1].content.match(/ BDC/g) || []).length, (R.pages[1].content.match(/\bEMC\b/g) || []).length, "every layer closed");
// the graphics state balanced on every page
for (const p of R.pages) { let d = 0; for (const m of p.content.matchAll(/(?:^|\s)([qQ])(?=\s|$)/g)) { d += m[1] === "q" ? 1 : -1; assert.ok(d >= 0); } assert.equal(d, 0); }
// true scale: the page (A2) maps 1 mm to 72/25.4 pt, y downwards as the SVG
assert.ok(R.pages[1].content.startsWith("2.8346 0 0 -2.8346 0 1190.5512 cm"), R.pages[1].content.slice(0, 60));
// fonts: two, embedded as subsets, with ToUnicode; the text comes out as it went in
assert.equal(R.fonts.size, 2);
for (const [, f] of R.fonts) {
  assert.match(f.dict, /\/BaseFont \/[A-Z]{6}\+LiberationSans/); assert.match(f.dict, /\/Encoding \/Identity-H/);
  assert.match(f.desc.dict, /\/CIDFontType2/); assert.match(f.desc.dict, /\/W \[/); assert.match(f.desc.dict, /\/CIDToGIDMap \/Identity/);
  const fd = R.obj.get(+/\/FontDescriptor (\d+) 0 R/.exec(f.desc.dict)[1]).dict, file = R.obj.get(+/\/FontFile2 (\d+) 0 R/.exec(fd)[1]);
  assert.ok(file.data.length < 120000, "a subset, not the whole font: " + file.data.length); assert.equal(file.data.readUInt32BE(0), 0x00010000);
  assert.equal(+/\/Length1 (\d+)/.exec(file.dict)[1], file.data.length);
  // the subset is a font that reads again: its glyphs are there, its sums right
  const F = P.readFont(new Uint8Array(file.data)); assert.equal(F.numGlyphs, P.readFont((await P.loadFonts()).regular).numGlyphs);
}
const text2 = R.textOf(R.pages[1]).join(" "), text13 = R.textOf(R.pages[12]).join(" ");
for (const w of ["ZEMİN KAT PLANI", "Salon", "Mutfak", "Giriş holü", "m²", "İki katlı ev"]) assert.ok(text2.includes(w), "page 2 says " + w);
for (const w of ["Yatak odası", "MAHAL LİSTESİ"]) assert.ok(text13.includes(w), "the room list says " + w);
assert.ok(!R.pages.some(p => R.textOf(p).join("").includes("\ufffd")), "every glyph has its letter");
assert.equal(P.sheetsPdf.last.missing, 0, "no letter missing from the font"); assert.equal(P.sheetsPdf.last.lostPatterns, 0, "no pattern left unhatched");
// hatches are lines under a clip: an even-odd clip on the plan
assert.match(R.pages[1].content, /W\* n/);
assert.ok(bytes.length < 600000, "small: " + bytes.length); assert.ok(ms < 8000, "fast: " + ms + " ms");
// the picture sheet carries its picture, once
assert.equal([...R.obj.values()].filter(o => /\/Subtype \/Image/.test(o.dict) && !/\/ColorSpace \/DeviceGray/.test(o.dict)).length, 1, "two sheets of one picture: one image"); assert.match(R.pages[10].content, /\/Im1 Do/);
console.log(`  the set: ${bytes.length} bytes, ${ms} ms`);

// 2 edges: nothing to write; text with < & "; the largest paper; pictures JPEG and PNG with alpha; cancelled
await assert.rejects(P.sheetsPdf([]), /no sheets/); await assert.rejects(P.docPdf({ blocks: [] }), /empty/);
{
  const { head, foot } = frame({ paper: "A1", kind: "view", title: "Ş<&\">", sheet: { title: "A1 PAFTA", no: "X-1" } });
  // a PNG of 2 x 2 with alpha, a JPEG of 1 x 1
  const raw = Buffer.from([0, 255, 0, 0, 255, 0, 255, 0, 128, 0, 0, 0, 255, 0, 255, 255, 255, 0]), png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10]), chunk("IHDR", Buffer.from([0, 0, 0, 2, 0, 0, 0, 2, 8, 6, 0, 0, 0])), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
  const jpg = Buffer.from("/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=", "base64");
  const svg = head + `<text x="100" y="100" font-size="5" text-anchor="middle">&lt;a &amp; b "c"&gt; ıİşŞğĞçÇöÖüÜ ² · × … ° ± Ø ³ Δ − ⌘</text><image x="10" y="10" width="40" height="40" href="data:image/png;base64,${png.toString("base64")}"/><image x="60" y="10" width="40" height="20" preserveAspectRatio="none" href="data:image/jpeg;base64,${jpg.toString("base64")}"/>` +
    `<path d="M10 300 a20 10 30 1 0 40 0 q 10 10 20 0 t 20 0 s 10 10 20 0 c 1 2 3 4 5 6 h10 v10 H5 V5 z" stroke="#f00" stroke-dasharray="2 1 1" fill-opacity=".5" fill="rgb(0,128,255)"/><ellipse cx="400" cy="400" rx="20" ry="10" opacity="0.3"/><rect x="300" y="300" width="40" height="20" rx="3" transform="rotate(10 300 300)" stroke-linejoin="bevel" stroke-linecap="square"/>` + foot;
  const R2 = readPdf(await P.sheetsPdf([{ svg, paper: "A1", title: "A1 PAFTA", no: "X-1" }], { title: "<b>&", lang: "en" }));
  assert.deepEqual(R2.pages[0].box.map(x => Math.round(x * 100) / 100), [0, 0, pt(841), pt(594)], "A1");
  assert.ok(R2.textOf(R2.pages[0]).includes('<a & b "c"> ıİşŞğĞçÇöÖüÜ ² · × … ° ± Ø ³ Δ − Cmd'), R2.textOf(R2.pages[0]).join("|"));
  assert.ok(R2.textOf(R2.pages[0]).includes("Ş<&\">"), "the title block's escaped title");
  assert.equal(pdfText(/\/Title (<[^>]*>|\([^)]*\))/.exec(R2.info)[1]), "<b>&"); assert.match(R2.root, /\/Lang \(en-GB\)/);
  const imgs = [...R2.obj.values()].filter(o => /\/Subtype \/Image/.test(o.dict));
  assert.ok(imgs.some(o => /\/DCTDecode/.test(o.dict) && /\/Width 1 \/Height 1/.test(o.dict)), "the JPEG as it is");
  const rgb = imgs.find(o => /\/SMask/.test(o.dict)), mask = imgs.find(o => /\/DeviceGray/.test(o.dict) && !/DCT/.test(o.dict));
  assert.deepEqual([...rgb.data], [255, 0, 0, 0, 255, 0, 0, 0, 255, 255, 255, 255], "PNG pixels"); assert.deepEqual([...mask.data], [255, 128, 0, 0], "its alpha as a soft mask");
  assert.match(R2.pages[0].content, /\/GS\d+ gs/); assert.match(R2.pages[0].dict, /\/ExtGState << \/GS1 << \/Type \/ExtGState \/ca/);
  assert.match(R2.pages[0].content, /\[2 1 1 2 1 1\] 0 d/, "an odd dash list twice"); assert.match(R2.pages[0].content, /2 j/); assert.match(R2.pages[0].content, / c\n/);
  // cancelled before it starts
  const ac = new AbortController(); ac.abort(); await assert.rejects(P.sheetsPdf([{ svg, paper: "A1" }], { signal: ac.signal }), { name: "AbortError" });
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type, "latin1"), data]), crc = Buffer.alloc(4);
  let c = 0xffffffff; for (const b of td) { c ^= b; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; } crc.writeUInt32BE((c ^ 0xffffffff) >>> 0); return Buffer.concat([len, td, crc]);
}
// paths: every command, relative and absolute, the arcs end where they should
{
  const sg = P.pathSegs("M10 10 l5 0 h5 v5 H0 V0 Z m1 1 c1 1 2 2 3 3 s1 1 2 2 q1 1 2 2 t2 2 a5 5 0 0 1 10 0 A5 5 0 1 0 0 0 z");
  assert.match(sg.map(x => x[0]).join(""), /^MLLLLLZMC{8,}Z$/, "arcs and quadratics as curves"); assert.deepEqual(sg[1], ["L", 15, 10]); assert.deepEqual(sg[7], ["M", 11, 11], "after Z a move is from the start");
  const arcEnd = sg.filter(x => x[0] === "C").at(-1); assert.ok(Math.abs(arcEnd[5]) < 1e-9 && Math.abs(arcEnd[6]) < 1e-9);
  assert.deepEqual(P.pathSegs("M0 0a1 1 0 0110 0").at(-1).slice(5).map(Math.round), [10, 0], "flags written together");
  assert.deepEqual(P.parseTransform("translate(10 5) scale(2) rotate(90)").map(x => Math.round(x * 1e6) / 1e6), [0, 2, -2, 0, 10, 5]);
  assert.deepEqual(P.parseColor("#fa0"), [1, 0xaa / 255, 0]); assert.equal(P.parseColor("none"), null); assert.equal(P.parseColor("url(#h)").url, "h");
}

// 3 a text document: Turkish, a long table across pages, a heading never alone at a page's foot, page numbers
{
  const rows = Array.from({ length: 140 }, (_, i) => [`Satır ${i + 1}`, i % 7 ? "Kısa" : "Uzun bir açıklama: duvarın yüksekliği, merdivenin rıhtı ve basamağı, kapının açılış yönü ve eşiği bir arada yazılır.", { text: `Ğ${i + 1}`, b: true }]);
  const blocks = [{ h: 1, text: "Denetim listesi: İki katlı ev" }, { p: ["Bu belge ", { text: "kalın", b: true }, " ve ince yazıyla: ıİşŞğĞçÇöÖüÜ."] }, { ul: ["Birinci madde", "İkinci madde, uzunca bir madde ki satırı aşsın ve ikinci satıra geçsin; böylece kaydırma da sınansın, sözcükler bölünmeden."] }, { ol: ["Bir", "İki"] },
    { table: { head: ["No", "Açıklama", "Kod"], rows } }, ...Array.from({ length: 30 }, (_, i) => ({ p: "Paragraf " + (i + 1) + ": " + "kelime ".repeat(30) })), { h: 2, text: "Son başlık" }, { p: "Son paragraf." }, { small: "Küçük not" }, { h: 3, text: "En son" }, { table: { head: ["A", "B"], rows: [["1", "2"]], widths: [1, 3] } }];
  const d = await P.docPdf({ title: "Denetim", lang: "tr", blocks }, { footer: "3d.compu.tr · İki katlı ev", date: new Date(2026, 0, 2) }), D = readPdf(d), N = D.pages.length;
  assert.ok(N >= 5, "pages: " + N); assert.equal(P.docPdf.last.pages, N);
  for (const p of D.pages) assert.deepEqual(p.box.map(x => Math.round(x * 100) / 100), [0, 0, pt(210), pt(297)], "A4 portrait");
  const per = D.pages.map(p => D.textOf(p)), all = per.flat().join(" ");
  for (const w of ["Denetim listesi: İki katlı ev", "kalın", "ıİşŞğĞçÇöÖüÜ.", "Satır 140", "Son başlık", "Küçük not"]) assert.ok(all.includes(w), w);
  per.forEach((l, i) => assert.ok(l.includes(`${i + 1} / ${N}`), "page number " + (i + 1)));
  // every row whole on one page: its number and its code on the same page; the head again on each page of the table
  for (let i = 1; i <= 140; i++) { const a = per.findIndex(l => l.includes(`Satır ${i}`)), b = per.findIndex(l => l.includes(`Ğ${i}`)); assert.ok(a >= 0 && a === b, "row " + i + " whole: " + a + " " + b); }
  const tablePages = new Set(per.map((l, i) => (l.some(x => /^Satır \d+$/.test(x)) ? i : -1)).filter(i => i >= 0)); assert.ok(tablePages.size >= 3);
  for (const i of tablePages) assert.ok(per[i].includes("Açıklama"), "the head on page " + (i + 1));
  // a heading is followed on its page by what it heads
  for (const h of ["Son başlık", "En son"]) { const l = per.find(x => x.includes(h)), k = l.indexOf(h); assert.ok(l.slice(k + 1).some(x => !/^\d+ \/ \d+$/.test(x) && !x.startsWith("3d.compu.tr")), h + " not alone"); }
  assert.match(D.pages[0].content, /\/F2 17 Tf/, "the first heading bold");
  assert.equal(D.fonts.size, 2);
}
// a heading placed where only it would fit goes to the next page with its paragraph
{
  const fill = Array.from({ length: 200 }, (_, i) => ({ p: "Satır " + i })), base = await P.docPdf({ blocks: fill }), per = readPdf(base).pages.map(() => 0);
  const R0 = readPdf(base), lastOf1 = R0.textOf(R0.pages[0]).filter(x => x.startsWith("Satır")).at(-1), k = +lastOf1.split(" ")[1];
  // the heading right after the last line that fits on page 1
  const blocks = [...fill.slice(0, k + 1), { h: 2, text: "Ayrı başlık" }, { p: "Onun paragrafı" }], R1 = readPdf(await P.docPdf({ blocks }));
  assert.ok(!R1.textOf(R1.pages[0]).includes("Ayrı başlık") && R1.textOf(R1.pages[1])[0] === "Ayrı başlık", "the heading moved down with its text"); void per;
}
// letters not in the font: a stand-in where there is one, else counted, named and said after the download;
// two different subsets never share a name
{
  const a = await P.docPdf({ blocks: [{ p: "Fiyat 120 ₺, ⌀ 12, tamam ✓, yıldız ★ ve 中" }] }), A = readPdf(a);
  assert.ok(A.pages.map(p => A.textOf(p)).flat().join(" ").includes("Fiyat 120 TL, Ø 12, tamam √"), "stand-ins");
  assert.equal(P.docPdf.last.missing, 2); assert.equal(P.docPdf.last.lost, "★中");
  assert.match(P.lostNote("tr"), /boş kutu.*★中$/); assert.match(P.lostNote("en"), /empty boxes: ★中$/);
  const b = await P.docPdf({ blocks: [{ p: "Başka bir yazı" }] }); assert.equal(P.lostNote("tr"), "", "said only for the file that had them");
  const names = (u8) => [...latin(u8).matchAll(/\/BaseFont \/([A-Z]{6})\+(LiberationSans(?:-Bold)?)/g)].map(m => m[1] + "+" + m[2]);
  const na = new Set(names(a)), nb = new Set(names(b)); assert.equal(na.size, 2);
  const reg = (set) => [...set].find(n => n.endsWith("+LiberationSans"));
  assert.notEqual(reg(na), reg(nb), "a subset of other glyphs has another name"); // (the bold, unused in both, is the same)
  assert.deepEqual([...new Set(names(await P.docPdf({ blocks: [{ p: "Fiyat 120 ₺, ⌀ 12, tamam ✓, yıldız ★ ve 中" }] })))], [...na], "the same glyphs, the same name");
}
// the clash circles on a layer of their own, not on the text's
assert.equal(P.PDF_ROLES["clash-mark"], "clash");
console.log("pdf.test.mjs: ok");
