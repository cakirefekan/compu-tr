// A Drawing (render.js) as SVG (p2a-spec.md §4.1).
//   toNodes(drawing, {px}) -> SVGElement[]   the screen: one node per item (data-id = what a click picks, a class per
//     layer), lines in screen pixels from the weight table (non-scaling strokes), halftone at half opacity, the model
//     crop as a clip path, v flipped (u right, v up). px: screen pixels per cm (for text and markers, not lines).
//   toSvgString(drawing, {lang, title}) -> {svg, paper, size: [w, h] mm}   paper mm at true scale: the crop (else the
//     extent) centred on the smallest landscape paper A4..A1 that fits, the view's name and scale at the bottom left
//     (no title block: P2b). Too big for A1: ModelError SCALE_TOO_LARGE. Coordinates are written out in mm (no
//     transforms), so lines keep their widths in core/pdf.js.
import { WEIGHTS } from "./render.js";
import { ModelError } from "../model.js";

const LAYERS = ["underlay", "fill", "beyond", "proj", "cut", "over", "datum", "detail", "anno", "marker", "crop"];
// in plans the grids lie under the model, as P1 drew them (and a click on a column at a grid crossing picks the column)
const PLAN_LAYERS = ["underlay", "fill", "datum", "beyond", "proj", "cut", "over", "detail", "anno", "marker", "crop"];
// (P2b) a sheet's layers: the paper, the title block, then the views' layers, the view titles, the selection
const SHEET_LAYERS = ["sheet", "tb", "underlay", "fill", "beyond", "proj", "cut", "over", "datum", "detail", "anno", "marker", "vptitle", "crop", "sel"];
const layersOf = (d) => (d.frame && d.frame.drawAs === "sheet" ? SHEET_LAYERS : d.eff && (d.eff.drawAs === "plan" || d.eff.drawAs === "ceiling") ? PLAN_LAYERS : LAYERS);
const CLIPPED = new Set(["underlay", "fill", "beyond", "proj", "cut", "over", "datum", "detail"]);
const SCREEN_DASH = { dash: "6 4", dot: "1.5 3", dashdot: "10 3 2 3" };
const PAPER_DASH = { dash: "2 1.2", dot: "0.4 0.8", dashdot: "4 1 0.6 1" };
const NS = "http://www.w3.org/2000/svg";
const screenWidth = (w) => Math.max(0.75, WEIGHTS[Math.max(1, Math.min(8, w || 1)) - 1] * 3.2);
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
// (B) a text's width factor and italic as transforms about its anchor (core/pdf.js reads transforms, and the PDF
// writes every font as the embedded sans); the screen also names the generic font
const FAMILY = { sans: "Liberation Sans, Arial, sans-serif", serif: "Georgia, 'Times New Roman', serif", mono: "Menlo, Consolas, monospace" };
const shapeText = (T, x, y) => (T.widthFactor && T.widthFactor !== 1 || T.italic ? ` translate(${x} ${y})${T.widthFactor && T.widthFactor !== 1 ? ` scale(${T.widthFactor} 1)` : ""}${T.italic ? " skewX(-12)" : ""} translate(${-x} ${-y})` : "");
const order = (items, L = LAYERS) => L.flatMap(l => items.filter(it => (it.layer || "proj") === l));

// ---------- the screen ----------
export function toNodes(d, { px = 1, accent = "#2f7d6d" } = {}) {
  const mk = (tag, attrs = {}, kids = []) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null && v !== false) n.setAttribute(k, v); for (const c of kids) n.append(c); return n; };
  const root = mk("g", { class: "vw", transform: "scale(1,-1)" }), clipId = "vwclip-" + d.viewId;
  if (d.crop.model) { const b = d.crop.model; root.append(mk("clipPath", { id: clipId }, [mk("rect", { x: b[0], y: b[1], width: b[2] - b[0], height: b[3] - b[1] })])); }
  // (P2b) an item's own clip box (a viewport's box on a sheet): one clip path per distinct box
  const clips = new Map(), clipOf = (b) => { if (!b) return undefined; const k = b.map(x => +x.toFixed(3)).join(","); if (!clips.has(k)) { const cid = `${clipId}-${clips.size}`; clips.set(k, cid); root.append(mk("clipPath", { id: cid }, [mk("rect", { x: b[0], y: b[1], width: b[2] - b[0], height: b[3] - b[1] })])); } return `url(#${clips.get(k)})`; };
  const groups = new Map();
  for (const l of layersOf(d)) { const g = mk("g", { class: "ly ly-" + l, ...(d.crop.model && CLIPPED.has(l) ? { "clip-path": `url(#${clipId})` } : {}) }); groups.set(l, g); root.append(g); }
  // consecutive items of one element in a layer share a group that carries the element's id (what a click picks)
  const open = new Map();
  const groupFor = (layer, it) => {
    const lg = groups.get(layer); if (!lg) return null;
    const cur = open.get(layer);
    if (cur && cur.id === it.el) return cur.g;
    const g = mk("g", { class: ["el", it.cls, it.sel ? "sel" : ""].filter(Boolean).join(" "), "data-id": it.el, ...(it.host ? { "data-host": it.host } : {}) });
    lg.append(g); open.set(layer, { id: it.el, g }); return g;
  };
  for (const it of d.items) {
    const g = groupFor(it.layer || "proj", it); if (!g) continue;
    const cls = ["it", it.cls, it.sel ? "sel" : "", it.halftone ? "half" : "", it.revealed ? "revealed" : ""].filter(Boolean).join(" ");
    const op = (it.halftone ? 0.45 : 1) * (it.alpha ?? 1);
    if (it.text) {
      const T = it.text, size = T.size * d.scale / 10, H = size * 1.2, n = T.lines.length;
      const y0 = T.valign === "top" ? size * 0.8 : T.valign === "middle" ? size * 0.35 - (n - 1) * H / 2 : -(n - 1) * H;
      const x = T.at[0], y = -T.at[1];
      const tr = `scale(1,-1)${T.rot ? ` rotate(${-T.rot} ${x} ${y})` : ""}${shapeText(T, x, y)}`;
      // (the clip sits on a group round the text: on the text itself it would be read in the text's flipped space and
      // miss it, so a room tag inside a sheet's viewport was clipped away)
      const node = mk("text", { class: cls, x, y: y + y0, "font-size": size, "text-anchor": T.anchor || "start", transform: tr, fill: it.revealed ? "#b8452e" : it.stroke || "#2b2f33", opacity: op < 1 ? op : undefined, "font-weight": T.bold ? "bold" : undefined, "font-family": FAMILY[T.font] || undefined },
        T.lines.map((s, i) => mk("tspan", { x, dy: i ? H : 0 }, [document.createTextNode(String(s))])));
      g.append(it.clip ? mk("g", { "clip-path": clipOf(it.clip) }, [node]) : node);
      continue;
    }
    if (!it.d) continue;
    const stroke = it.revealed ? "#b8452e" : it.stroke, fill = it.fill || "none";
    const node = mk("path", { class: cls, "clip-path": clipOf(it.clip), d: it.d, fill, stroke: stroke || "none", "stroke-width": stroke ? screenWidth(it.w) : undefined, "vector-effect": "non-scaling-stroke",
      "stroke-dasharray": it.dash && it.dash !== "solid" ? SCREEN_DASH[it.dash] : undefined, "fill-rule": it.evenodd ? "evenodd" : undefined, opacity: op < 1 ? op : undefined, "stroke-linejoin": "round" });
    g.append(node);
    // thin open lines get a wide transparent stroke to be picked by
    if (fill === "none" && stroke && it.layer !== "underlay" && !it.noHit) g.append(mk("path", { class: "hit-wide", "clip-path": clipOf(it.clip), d: it.d, fill: "none", stroke: "transparent", "stroke-width": 10, "vector-effect": "non-scaling-stroke" }));
  }
  void px; void accent;
  return [root];
}

// ---------- paper (PDF) ----------
const PAPERS = [["A4", 297, 210], ["A3", 420, 297], ["A2", 594, 420], ["A1", 841, 594]];
// path data with each point mapped (M, L, Z, A: the forms render.js writes); f flips v, so arcs swap their sweep
function mapPath(d, f, k) {
  const out = [], re = /([MLAZ])([^MLAZ]*)/gi;
  for (const m of String(d).matchAll(re)) {
    const c = m[1].toUpperCase(), nums = m[2].trim() ? m[2].trim().split(/[\s,]+/).map(Number) : [];
    if (c === "Z") { out.push("Z"); continue; }
    if (c === "A") {
      for (let i = 0; i + 6 < nums.length + 1; i += 7) { const [rx, ry, rot, large, sweep, x, y] = nums.slice(i, i + 7), q = f([x, y]); out.push(`A${r3(rx * k)},${r3(ry * k)} ${rot} ${large} ${sweep ? 0 : 1} ${r3(q[0])},${r3(q[1])}`); }
      continue;
    }
    for (let i = 0; i + 1 < nums.length; i += 2) { const q = f([nums[i], nums[i + 1]]); out.push((i ? "L" : c) + r3(q[0]) + "," + r3(q[1])); }
  }
  return out.join("");
}
const r3 = (x) => +x.toFixed(3);
export function toSvgString(d, { title = "", lang = "tr", scaleWord = "Ölçek" } = {}) {
  const box = d.crop.annot || d.crop.model || d.extent, k = 10 / d.scale;             // mm on paper per cm
  const w = (box[2] - box[0]) * k, h = (box[3] - box[1]) * k, margin = 12, foot = 10;
  const paper = PAPERS.find(([, W, H]) => w + 2 * margin <= W && h + 2 * margin + foot <= H);
  if (!paper) throw new ModelError("SCALE_TOO_LARGE", { scale: d.scale });
  const [name, W, H] = paper, ox = (W - w) / 2, oy = (H - foot - h) / 2;
  const f = (q) => [ox + (q[0] - box[0]) * k, oy + (box[3] - q[1]) * k];
  const parts = [], dash = (x) => (x && x !== "solid" ? ` stroke-dasharray="${PAPER_DASH[x]}"` : "");
  const clipped = d.crop.model, cm = clipped && [f([clipped[0], clipped[3]]), f([clipped[2], clipped[1]])];
  if (clipped) parts.push(`<clipPath id="crop"><rect x="${r3(cm[0][0])}" y="${r3(cm[0][1])}" width="${r3(cm[1][0] - cm[0][0])}" height="${r3(cm[1][1] - cm[0][1])}"/></clipPath>`);
  let open = null;
  for (const it of order(d.items, layersOf(d))) {
    if (it.layer === "crop" || it.screenOnly) continue;
    const want = clipped && CLIPPED.has(it.layer) ? "c" : "n";
    if (want !== open) { if (open) parts.push("</g>"); parts.push(want === "c" ? `<g clip-path="url(#crop)" class="${it.layer}">` : `<g class="${it.layer}">`); open = want; }
    const op = (it.halftone ? 0.45 : 1) * (it.alpha ?? 1), opa = op < 1 ? ` opacity="${r3(op)}"` : "";
    if (it.text) {
      const T = it.text, size = T.size, q = f(T.at), n = T.lines.length, Hh = size * 1.2;
      const y0 = T.valign === "top" ? size * 0.8 : T.valign === "middle" ? size * 0.35 - (n - 1) * Hh / 2 : -(n - 1) * Hh;
      const tf = `${T.rot ? `rotate(${-T.rot} ${r3(q[0])} ${r3(q[1])})` : ""}${shapeText(T, r3(q[0]), r3(q[1]))}`, rot = tf ? ` transform="${tf.trim()}"` : "";
      // (one text per line: core/pdf.js reads x, y and dy on text, not on tspans)
      for (const [i, line] of T.lines.entries()) parts.push(`<text x="${r3(q[0])}" y="${r3(q[1] + y0 + i * Hh)}" font-size="${size}" text-anchor="${T.anchor || "start"}"${T.bold ? ' font-weight="bold"' : ""} fill="${it.stroke || "#2b2f33"}"${opa}${rot}>${esc(line)}</text>`);
      continue;
    }
    if (!it.d) continue;
    const stroke = it.stroke ? ` stroke="${it.stroke}" stroke-width="${WEIGHTS[Math.max(1, Math.min(8, it.w || 1)) - 1]}" stroke-linejoin="round"${dash(it.dash)}` : ` stroke="none"`;
    parts.push(`<path d="${mapPath(it.d, f, k)}" fill="${it.fill || "none"}"${it.evenodd ? ' fill-rule="evenodd"' : ""}${stroke}${opa}/>`);
  }
  if (open) parts.push("</g>");
  parts.push(`<text x="${margin}" y="${H - 6}" font-size="3.5" fill="#2b2f33">${esc(title)}   ${esc(scaleWord)} 1:${d.scale}</text>`);
  void lang;
  const svg = `<svg xmlns="${NS}" width="${W}mm" height="${H}mm" viewBox="0 0 ${W} ${H}">${parts.join("")}</svg>`;
  return { svg, paper: name, size: [W, H] };
}

// ---------- (P2b) a sheet on paper (p2b-spec.md §4.4) ----------
// sheetSvgString(drawing, {W, H}) -> {svg, paper, size}: the drawing is in paper mm already (sheets/render.js), y up;
// written 1 unit = 1 mm, y down, no margin and no footer (the title block carries the information); width and height
// in mm, so core/pdf.js writes the page at the paper's size (true scale). Each item's clip box becomes a clip path.
export function sheetSvgString(d, { W, H } = {}) {
  W = W ?? d.extent[2]; H = H ?? d.extent[3];
  const f = (q) => [q[0], H - q[1]], parts = [], clips = new Map(), defs = [];
  const dash = (x) => (x && x !== "solid" ? ` stroke-dasharray="${PAPER_DASH[x]}"` : "");
  const clipOf = (b) => { const k = b.map(r3).join(","); if (!clips.has(k)) { const id = "c" + clips.size; clips.set(k, id); defs.push(`<clipPath id="${id}"><rect x="${r3(b[0])}" y="${r3(H - b[3])}" width="${r3(b[2] - b[0])}" height="${r3(b[3] - b[1])}"/></clipPath>`); } return clips.get(k); };
  let open = null;
  for (const it of d.items.slice().sort((a, b) => SHEET_LAYERS.indexOf(a.layer || "proj") - SHEET_LAYERS.indexOf(b.layer || "proj"))) {
    if (it.layer === "crop" || it.layer === "sel" || it.screenOnly) continue;
    const want = it.clip ? clipOf(it.clip) : "";
    if (want !== open) { if (open !== null) parts.push("</g>"); parts.push(want ? `<g clip-path="url(#${want})">` : "<g>"); open = want; }
    const op = (it.halftone ? 0.45 : 1) * (it.alpha ?? 1), opa = op < 1 ? ` opacity="${r3(op)}"` : "";
    if (it.text) {
      const T = it.text, size = T.size, q = f(T.at), n = T.lines.length, Hh = size * 1.2;
      const y0 = T.valign === "top" ? size * 0.8 : T.valign === "middle" ? size * 0.35 - (n - 1) * Hh / 2 : -(n - 1) * Hh;
      const tf = `${T.rot ? `rotate(${-T.rot} ${r3(q[0])} ${r3(q[1])})` : ""}${shapeText(T, r3(q[0]), r3(q[1]))}`, rot = tf ? ` transform="${tf.trim()}"` : "";
      for (const [i, line] of T.lines.entries()) if (String(line) !== "") parts.push(`<text x="${r3(q[0])}" y="${r3(q[1] + y0 + i * Hh)}" font-size="${size}" font-family="Liberation Sans, Arial, sans-serif" text-anchor="${T.anchor || "start"}"${T.bold ? ' font-weight="bold"' : ""} fill="${it.stroke || "#2b2f33"}"${opa}${rot}>${esc(line)}</text>`);
      continue;
    }
    if (!it.d) continue;
    const stroke = it.stroke ? ` stroke="${it.stroke}" stroke-width="${WEIGHTS[Math.max(1, Math.min(8, it.w || 1)) - 1]}" stroke-linejoin="round"${dash(it.dash)}` : ` stroke="none"`;
    parts.push(`<path d="${mapPath(it.d, f, 1)}" fill="${it.fill || "none"}"${it.evenodd ? ' fill-rule="evenodd"' : ""}${stroke}${opa}/>`);
  }
  if (open !== null) parts.push("</g>");
  const svg = `<svg xmlns="${NS}" width="${r3(W)}mm" height="${r3(H)}mm" viewBox="0 0 ${r3(W)} ${r3(H)}">${defs.length ? "<defs>" + defs.join("") + "</defs>" : ""}${parts.join("")}</svg>`;
  // (paper: not one of core/pdf.js's names, so the page takes the SVG's own width and height in mm)
  return { svg, paper: `${r3(W)}x${r3(H)}`, size: [W, H] };
}
