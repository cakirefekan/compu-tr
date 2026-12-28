// node --experimental-websocket 3d/tests/bench/pdfcheck.mjs [out folder]
// Not a unit test: the example house's set as a PDF (pdf.js, as the Pafta panel makes it), checked by other programs:
// pdfinfo, pdffonts (every font embedded, a subset, with ToUnicode), pdftotext (Turkish words come out right),
// ghostscript (reads it without a word), and each page drawn by pdftoppm at 100 dpi beside Chrome's own drawing of the
// same SVG at the same size: how much ink is in one and not in the other, and a picture of the difference
// (red: only in the PDF, blue: only in Chrome). Needs poppler and ghostscript (brew install poppler ghostscript).
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { tmpdir } from "node:os";
import assert from "node:assert/strict";
import * as SC from "../../public/app/scene.js";
import * as SH from "../../public/app/sheets.js";
import * as P from "../../public/app/pdf.js";
import { page } from "./chrome.mjs";

const out = process.argv[2] || join(tmpdir(), "pdfcheck"); mkdirSync(out, { recursive: true });
const tool = (n, args) => { try { return execFileSync(n, args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }); } catch (e) { throw new Error(`${n}: ${e.stderr || e.message}`); } };
const ex = SC.parse(JSON.parse(readFileSync(new URL("../../public/examples/iki-katli-ev.json", import.meta.url), "utf8")), {});
// (a picture of the model is drawn by WebGL in the tool: here a grey square stands for it)
const grey = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAAAAAA6fptVAAAACklEQVR4nGNoAAAAggCBd81ytgAAAABJRU5ErkJggg==";
const sheets = await SH.buildSheets({ ed: { scene: ex, setDoc: () => true, exportSheet: async () => grey }, ui: "tr", opts: {} }, null, {});
let t = performance.now();
const bytes = await SH.sheetsToPdf(sheets, { title: "İki katlı ev · Pafta", lang: "tr" }), ms = performance.now() - t, file = join(out, "iki-katli-ev_paftalar.pdf");
writeFileSync(file, bytes);
console.log(`${sheets.length} sheets -> ${file}: ${bytes.length} bytes in ${Math.round(ms)} ms (node)`, P.sheetsPdf.last);

// the programs
const info = tool("pdfinfo", [file]); console.log(info.split("\n").filter(l => /^(Title|Creator|Producer|Pages|Page size|PDF version|File size)/.test(l)).join("\n"));
assert.match(info, new RegExp("Pages:\\s+" + sheets.length + "\\n"), "one page per sheet"); assert.ok(sheets.length >= 16, "the example house's whole set");
const fonts = tool("pdffonts", [file]); console.log(fonts);
for (const l of fonts.split("\n").slice(2).filter(Boolean)) assert.match(l, /CID TrueType\s+Identity-H\s+yes yes yes/, "embedded, a subset, with ToUnicode: " + l);
const text = tool("pdftotext", ["-layout", file, "-"]);
for (const w of ["ZEMİN KAT PLANI", "1. KAT PLANI", "Yatak odası", "Giriş holü", "ÇATI PLANI", "GÜNEY CEPHESİ", "MAHAL LİSTESİ", "m²"]) { assert.ok(text.includes(w), "pdftotext: " + w); }
console.log("pdftotext: the Turkish words come out right");
const gs = execFileSync("gs", ["-q", "-dNOPAUSE", "-dBATCH", "-sDEVICE=nullpage", file], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
assert.equal(gs.trim(), "", "ghostscript says nothing"); console.log("gs: read without a word");
// (thin lines as their shape, as Chrome draws them: by default poppler widens every hairline to a whole pixel)
tool("pdftoppm", ["-r", "100", "-thinlinemode", "shape", "-png", file, join(out, "pdf")]);
const pngs = readdirSync(out).filter(f => /^pdf-\d+\.png$/.test(f)).sort(); assert.equal(pngs.length, sheets.length);

// Chrome draws the same SVG (as it goes into the PDF) at the size of pdftoppm's picture; the two compared in the page
const report = [];
await page(async ({ run }) => {
  for (const [i, sh] of sheets.entries()) {
    const svg = SH.ownIds(SH.inkHatches(sh.svg), "s" + (i + 1)), png = "data:image/png;base64," + readFileSync(join(out, pngs[i])).toString("base64");
    const r = JSON.parse(await run(`await (async () => {
      const load = (src) => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = src; });
      const a = await load(${JSON.stringify(png)}), W = a.naturalWidth, H = a.naturalHeight;
      const b = await load(URL.createObjectURL(new Blob([${JSON.stringify(svg)}.replace(/width="[\\d.]+mm" height="[\\d.]+mm"/, 'width="' + W + '" height="' + H + '"')], { type: "image/svg+xml" })));
      const px = (im) => { const c = new OffscreenCanvas(W, H), g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); g.drawImage(im, 0, 0, W, H); return g.getImageData(0, 0, W, H).data; };
      const A = px(a), B = px(b), ink = (D, lim) => { const m = new Uint8Array(W * H); for (let k = 0; k < W * H; k++) m[k] = (D[4 * k] + D[4 * k + 1] + D[4 * k + 2]) / 3 < lim ? 1 : 0; return m; };
      const ia = ink(A, 160), ib = ink(B, 160), ta = ink(A, 235), tb = ink(B, 235);
      // dark ink in one with not even a trace in the other within a pixel round it (a hairline between two pixels is
      // drawn as one dark pixel by one program and as two light ones by the other)
      const near = (m, x, y) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const u = x + dx, v = y + dy; if (u >= 0 && v >= 0 && u < W && v < H && m[v * W + u]) return true; } return false; };
      const c = new OffscreenCanvas(W, H), g = c.getContext("2d"), d = g.createImageData(W, H); let na = 0, nb = 0, onlyA = 0, onlyB = 0, strict = 0;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const k = y * W + x, p = 4 * k; na += ia[k]; nb += ib[k]; if (ia[k] !== ib[k]) strict++;
        let col = [255, 255, 255];
        if (ia[k] && !near(tb, x, y)) { onlyA++; col = [230, 0, 0]; } else if (ib[k] && !near(ta, x, y)) { onlyB++; col = [0, 60, 230]; } else if (ia[k] || ib[k]) col = [150, 150, 150];
        d.data[p] = col[0]; d.data[p + 1] = col[1]; d.data[p + 2] = col[2]; d.data[p + 3] = 255;
      }
      g.putImageData(d, 0, 0); const blob = await c.convertToBlob({ type: "image/png" }), buf = new Uint8Array(await blob.arrayBuffer()); let s = ""; for (let k = 0; k < buf.length; k += 32768) s += String.fromCharCode(...buf.subarray(k, k + 32768));
      return JSON.stringify({ W, H, na, nb, onlyA, onlyB, strict, diff: btoa(s) });
    })()`));
    writeFileSync(join(out, `diff-${String(i + 1).padStart(2, "0")}.png`), Buffer.from(r.diff, "base64"));
    report.push({ no: sh.no, title: sh.title, size: `${r.W}x${r.H}`, inkPdf: r.na, inkChrome: r.nb, onlyPdf: r.onlyA, onlyChrome: r.onlyB, pctOff: +(100 * (r.onlyA + r.onlyB) / Math.max(1, r.na + r.nb)).toFixed(2) });
  }
});
console.table(report);
const worst = Math.max(...report.map(r => r.pctOff));
console.log(`worst page: ${worst}% of the dark ink is in one drawing with no trace of it within a pixel in the other. Pictures in ${out}`);
