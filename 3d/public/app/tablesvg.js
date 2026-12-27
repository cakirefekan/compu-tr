// 3d.compu.tr: two sheets that are no drawings: a table, a picture of the model. Pure.
//   tableSVG({title, cols: [{key, title, unit, align}], rows: [{cells}], sum}, {paper, lang, project, sheetNo, sheetTitle, ..., onWarn})
//     (tables(scene, lang) of schedule.js; cells and sum by key, or in the order of the columns)
//   pictureSVG(dataURL, {...})      pictureSize(paper) -> [w, h] mm: how large the picture is taken
import { frame, area, paperOf, n3, text, textW, fitText, esc, PAPERS } from "./sheetframe.js";

const HEAD = { tr: "Tablo", en: "Table" };
const cellOf = (row, c, i) => { const v = Array.isArray(row) ? row[i] : row?.[c.key]; return v == null ? "" : String(v); };
// the rows in columns of at most "per": a heading never stands alone at a column's foot, nor a sum at a column's top
function split(rows, per) {
  const out = []; let i = 0;
  while (i < rows.length) {
    let to = Math.min(rows.length, i + per);
    if (to < rows.length) { let k = to; if (rows[k].kind === "sub") k--; while (k > i && rows[k - 1].kind === "group") k--; if (k > i) to = k; }
    out.push(rows.slice(i, to)); i = to;
  }
  return out.length ? out : [[]];
}
export function tableSVG(t, opts = {}) {
  const lang = opts.lang === "en" ? "en" : "tr", paper = paperOf(opts.paper), A = area(paper), cols = t.cols || [], rows = t.rows || [], size = 2.6, hh = 6.4, pad = 1.6;
  // (doors and windows with their small elevations: rows as high as those need, all to one scale)
  const drawn = cols.some(c => c.key === "draw") ? rows.map(r => r.draw).filter(Boolean) : [], sh = 5.2, rh = drawn.length ? 17 : sh, ds = drawn.length ? Math.min(14 / Math.max(...drawn.map(d => d.h + 8)), 22 / Math.max(...drawn.map(d => d.w + 28))) : 0;
  const heads = cols.map(c => c.title + (c.unit ? ` (${c.unit})` : "")), sum = t.sum && typeof t.sum === "object" ? t.sum.cells || t.sum : null;
  // each column as wide as its longest word, at least 9 mm, none over 80
  const widths = cols.map((c, i) => Math.max(c.key === "draw" && drawn.length ? Math.max(...drawn.map(d => d.w + 28)) * ds + 2 : 9, Math.min(80, Math.max(textW(heads[i], size) * 1.12, ...rows.map(r => textW(cellOf(r.cells || r, c, i), size)), sum ? textW(cellOf(sum, c, i), size) * 1.12 : 0) + 2 * pad)));
  const w = widths.reduce((s, x) => s + x, 0), H = A.y1 - A.y0 - 24, per = Math.max(1, Math.floor((H - hh - (sum ? sh : 0)) / rh)), parts = split(rows, per), blocks = parts.length, gap = 8, all = blocks * w + (blocks - 1) * gap, room = A.x1 - A.x0 - 12;
  // too long for one column of rows: a second beside it; too much even so: everything smaller, down to what can be read
  const f = Math.min(1, room / all), small = size * f < 1.8;
  const x0 = (A.x0 + A.x1 - all * f) / 2, y0 = A.y0 + 20, out = [`<g transform="translate(${n3(x0)} ${n3(y0)}) scale(${n3(f)})">`];
  for (let b = 0; b < blocks; b++) {
    const part = parts[b], bx = b * (w + gap), last = b === blocks - 1, n = part.length, h = hh + n * rh + (last && sum ? sh : 0), g = [];
    g.push(`<rect class="table-line" x="${n3(bx)}" y="0" width="${n3(w)}" height="${hh}" fill="#e9e9e9" stroke="none"/>`);
    const put = (cells, y, cls, bold) => { let x = bx; cols.forEach((c, i) => { const right = ["right", "end", "r"].includes(c.align), mid = ["center", "middle", "c"].includes(c.align), [s, z] = fitText(cellOf(cells, c, i), widths[i] - 2 * pad + 0.05, size, 1.8, bold); if (s) g.push(text(right ? x + widths[i] - pad : mid ? x + widths[i] / 2 : x + pad, y, s, z, ` class="${cls}" fill="#000" stroke="none"${right ? ` text-anchor="end"` : mid ? ` text-anchor="middle"` : ""}${bold ? ` font-weight="700"` : ""}`)); x += widths[i]; }); };
    put(heads, hh - 2.1, "table-head", true);
    part.forEach((r, i) => {
      put(r.cells || r, hh + i * rh + (rh === sh ? rh - 1.7 : rh / 2 + 0.9), "table-cell", !!r.kind);
      const k = cols.findIndex(c => c.key === "draw"); if (!r.draw || k < 0) return;
      const d = r.draw, x = bx + widths.slice(0, k).reduce((s, v) => s + v, 0) + (widths[k] - d.w * ds) / 2, y = hh + i * rh + (rh - d.h * ds) / 2;
      g.push(`<g class="table-draw" transform="translate(${n3(x)} ${n3(y)}) scale(${n3(ds)})">${d.body.replaceAll("currentColor", "#000")}</g>`);
    });
    if (last && sum) put(sum, hh + n * rh + sh - 1.7, "table-cell", true);
    for (let i = 0; i <= n; i++) g.push(`<line class="table-line" x1="${n3(bx)}" y1="${n3(hh + i * rh)}" x2="${n3(bx + w)}" y2="${n3(hh + i * rh)}" stroke-width="${i && !(i === n && sum) ? 0.1 : 0.35}"/>`);
    let x = bx; for (const cw of widths.slice(0, -1)) { x += cw; g.push(`<line class="table-line" x1="${n3(x)}" y1="0" x2="${n3(x)}" y2="${n3(h)}" stroke-width="0.1"/>`); }
    g.push(`<rect class="table-line" x="${n3(bx)}" y="0" width="${n3(w)}" height="${n3(h)}" stroke-width="0.35"/>`);
    out.push(g.join(""));
  }
  out.push(`</g>`);
  const title = opts.sheetTitle || t.title || HEAD[lang], names = Object.keys(PAPERS);
  opts.onWarn?.(small ? [{ type: "fit", suggest: { scale: null, paper: names[names.indexOf(paper) + 1] || null } }] : []);
  const F = frame({ paper, kind: "table", lang, title: opts.title || opts.project?.name || "", project: opts.project, sheet: { title, no: opts.sheetNo, date: opts.date }, notes: t.notes || [], scaleBar: false });
  return F.head + "\n" + text((A.x0 + A.x1) / 2, A.y0 + 12, title, 5, ` class="drawing-name" text-anchor="middle" font-weight="700" fill="#000" stroke="none"`) + out.join("") + "\n" + F.foot;
}
// the picture takes the sheet down to the title block
export const pictureSize = (paper) => { const A = area(paperOf(paper)); return [A.x1 - A.x0 - 12, A.y1 + 14 - A.y0 - 6]; };
export function pictureSVG(url, opts = {}) {
  const paper = paperOf(opts.paper), A = area(paper), [w, h] = pictureSize(paper);
  const F = frame({ paper, kind: "view", lang: opts.lang, title: opts.title || opts.project?.name || "", project: opts.project, sheet: { title: opts.sheetTitle || "", no: opts.sheetNo, date: opts.date }, scaleBar: false });
  return F.head + `\n<image x="${n3(A.x0 + 6)}" y="${n3(A.y0 + 6)}" width="${n3(w)}" height="${n3(h)}" preserveAspectRatio="xMidYMid meet" href="${esc(url)}"/>\n` + F.foot;
}
