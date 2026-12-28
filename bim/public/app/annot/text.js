// Text layout without a DOM (p2a-spec.md §5.1): lines split at "\n", wrapped at a width in mm on paper, measured
// with the advance widths of Liberation Sans (widths.js, generated from the font files) times the width factor;
// line height 1.2 × size. Pure.
//   measure(s, {size, bold, widthFactor}) -> mm
//   layout(text, {size, width, widthFactor, bold}) -> {lines, widths, w, h, lineH}   (mm; width 0: no wrapping)
//   anchorOf(hAlign) -> "start" | "middle" | "end"
//   readable(rotation, keep) -> degrees (keep readable: never upside down, behaviour-map §18)
//   corners(at, L, {hAlign, vAlign, rotation}, mmToCm) -> the four corners of the text's box in view coordinates
import { WIDTHS } from "./widths.js";

export const LINE = 1.2;
const OTHER = 0.6;
export function measure(s, { size = 2.5, bold = false, widthFactor = 1 } = {}) {
  const tab = bold ? WIDTHS.bold : WIDTHS.regular;
  let w = 0;
  for (const ch of String(s)) { const i = ch.codePointAt(0) - WIDTHS.first; w += i >= 0 && i < tab.length ? tab[i] : OTHER; }
  return w * size * widthFactor;
}
// a paragraph broken into lines no wider than max mm (words kept whole unless one is wider than a line alone)
function wrap(par, max, o) {
  if (!(max > 0)) return [par];
  const words = par.split(/(\s+)/), out = [];
  let cur = "";
  for (const w of words) {
    if (!w) continue;
    const next = cur + w;
    if (!cur || measure(next.trimEnd(), o) <= max + 1e-9) { cur = next; continue; }
    out.push(cur.trimEnd());
    cur = /^\s+$/.test(w) ? "" : w;
    while (measure(cur, o) > max && cur.length > 1) {   // a word wider than the line: broken by letters
      let k = cur.length - 1; while (k > 1 && measure(cur.slice(0, k), o) > max) k--;
      out.push(cur.slice(0, k)); cur = cur.slice(k);
    }
  }
  out.push(cur.trimEnd());
  return out;
}
export function layout(text, { size = 2.5, width = 0, widthFactor = 1, bold = false } = {}) {
  const o = { size, bold, widthFactor };
  const lines = String(text ?? "").split("\n").flatMap(par => wrap(par, width, o));
  const widths = lines.map(l => measure(l, o)), lineH = size * LINE;
  return { lines, widths, w: width > 0 ? width : Math.max(0, ...widths), h: lines.length * lineH, lineH };
}
export const anchorOf = (h) => (h === "center" ? "middle" : h === "right" ? "end" : "start");
export function readable(rot = 0, keep = true) {
  const r = ((rot % 360) + 360) % 360;
  return keep && r > 90 + 1e-9 && r <= 270 + 1e-9 ? (r + 180) % 360 : r;
}
// the box of a laid-out text around its anchor `at` (hAlign left: at is the box's left edge, center: its middle,
// right: its right edge; vAlign likewise top, middle, bottom), rotated; mm(x) turns paper mm into view cm
export function corners(at, L, { hAlign = "left", vAlign = "top", rotation = 0 } = {}, mm = (x) => x) {
  const w = mm(L.w), h = mm(L.h);
  const x0 = hAlign === "center" ? -w / 2 : hAlign === "right" ? -w : 0, y1 = vAlign === "top" ? 0 : vAlign === "middle" ? h / 2 : h;
  const r = rotation * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
  return [[x0, y1 - h], [x0 + w, y1 - h], [x0 + w, y1], [x0, y1]].map(([x, y]) => [at[0] + x * c - y * s, at[1] + x * s + y * c]);
}
export const boxOf = (pts) => [Math.min(...pts.map(q => q[0])), Math.min(...pts.map(q => q[1])), Math.max(...pts.map(q => q[0])), Math.max(...pts.map(q => q[1]))];
