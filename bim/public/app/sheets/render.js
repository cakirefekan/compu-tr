// A sheet drawn as a display list in paper mm (p2b-spec.md §4; behaviour-map §27–§29). Pure: no DOM, runs in node;
// views/svg.js draws it on screen (toNodes) and on paper (sheetSvgString).
//   sheetDrawing(p, ev, sheetId, {lang, sel, forExport, active}) -> Drawing {viewId: sheetId, frame: {drawAs: "sheet"},
//     scale: 10 (so a drawing unit is one paper mm), extent: the paper, crop: {model: null, annot: null}, items, paper}
//   sheetUnderlay(p, ev, sheetId, vpId, {lang}) -> Item[]: the rest of the sheet in the active view's coordinates,
//     halftone and not pickable (activation, behaviour-map §29), and the viewport's frame
//   viewTitleItems(p, ev, vpId, box) / titleGeometry(p, ev, vpId) -> {square, text, scale, line: [a, b] | null}
// Each placed view is its own drawing (views/render.js drawing() with forSheet) mapped onto the paper (paths point
// by point, texts by their anchor; sizes and line weights are paper sizes already) and clipped by the viewport box;
// every item of a viewport carries the viewport's id (a click on it picks the viewport) and vp.
import * as M from "../model.js";
import * as VM from "../views/model.js";
import * as SC from "../schedule.js";
import { effective } from "../views/effective.js";
import { drawing, rectPath, line, ring, annotDrawer, INK, MARK } from "../views/render.js";
import * as SM from "./model.js";
import * as RV from "./revisions.js";
import { titleblockItems } from "./titleblock.js";
import { measure } from "../annot/text.js";
import { t, lang as uiLang } from "../i18n.js";

const f3 = (x) => +x.toFixed(3);
// path data mapped point by point by q -> at + q k (no mirror: arcs keep their sweep, radii scale)
export function mapPath(d, f, k) {
  const out = [], re = /([MLAZ])([^MLAZ]*)/gi;
  for (const m of String(d).matchAll(re)) {
    const c = m[1].toUpperCase(), nums = m[2].trim() ? m[2].trim().split(/[\s,]+/).map(Number) : [];
    if (c === "Z") { out.push("Z"); continue; }
    if (c === "A") { for (let i = 0; i + 6 < nums.length + 1; i += 7) { const [rx, ry, rot, large, sweep, x, y] = nums.slice(i, i + 7), q = f([x, y]); out.push(`A${f3(rx * k)},${f3(ry * k)} ${rot} ${large} ${sweep} ${f3(q[0])},${f3(q[1])}`); } continue; }
    for (let i = 0; i + 1 < nums.length; i += 2) { const q = f([nums[i], nums[i + 1]]); out.push((i ? "L" : c) + f3(q[0]) + "," + f3(q[1])); }
  }
  return out.join("");
}
const mapItem = (it, f, k, extra) => {
  const o = { ...it, ...extra };
  if (it.d) o.d = mapPath(it.d, f, k);
  if (it.text) o.text = { ...it.text, at: f(it.text.at) };
  if (it.box) { const a = f([it.box[0], it.box[1]]), b = f([it.box[2], it.box[3]]); o.box = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])]; }
  return o;
};

// ---------- view titles (our layout, p2b-spec.md §4.3) ----------
export function titleGeometry(p, ev, vpId) {
  const vp = M.element(p, vpId), box = SM.viewportBox(p, ev, vpId), g = vp.geom, tv = M.typeValuesOf(p, vp.type);
  const a = [box[0] + g.titleAt[0], box[1] + g.titleAt[1]], text = SM.titleOf(p, g.placed);
  const len = g.titleLen > 0 ? g.titleLen : measure(text, { size: 3.5, bold: true }) + 3;
  return { anchor: a, square: [a[0], a[1] - 5, a[0] + 5, a[1]], text, len, line: tv.extLine ? [[a[0] + 5, a[1] - 5], [a[0] + 5 + len, a[1] - 5]] : null, end: [a[0] + 5 + len, a[1] - 5] };
}
export function viewTitleItems(p, ev, vpId, lang) {
  if (!SM.titleShown(p, vpId)) return [];
  const vp = M.element(p, vpId), tv = M.typeValuesOf(p, vp.type), T = titleGeometry(p, ev, vpId), a = T.anchor, el = vpId;
  const sc = effective(p, vp.geom.placed).scale, out = [];
  out.push({ el, layer: "vptitle", d: rectPath(T.square), stroke: INK, w: 2, cls: "vp-title-box" });
  out.push({ el, layer: "vptitle", text: { at: [a[0] + 2.5, a[1] - 2.5], lines: [String(vp.values.detailNumber || "")], size: 2.5, anchor: "middle", valign: "middle", bold: true }, stroke: INK, cls: "vp-title-no" });
  out.push({ el, layer: "vptitle", text: { at: [a[0] + 6.5, a[1] - 0.3], lines: [T.text], size: 3.5, bold: true, anchor: "start", valign: "top" }, stroke: INK, cls: "vp-title-text" });
  out.push({ el, layer: "vptitle", text: { at: [a[0] + 6.5, a[1] - 5.8], lines: ["1 : " + sc], size: 2.5, anchor: "start", valign: "top" }, stroke: INK, cls: "vp-title-scale" });
  if (T.line) out.push({ el, layer: "vptitle", d: line(T.line), stroke: tv.color || INK, w: tv.weight || 3, dash: tv.dash, cls: "vp-title-line" });
  void lang;
  return out;
}

// ---------- schedules on sheets (p2b-spec.md §4.5) ----------
export function scheduleItems(p, ev, el, lang) {
  const s = SC.schedule(p, el.geom.schedule); if (!s) return [];
  const R = SC.rows(p, ev, s.id, { lang }), tv = M.typeValuesOf(p, el.type), size = tv.textSize || 2.5, rh = tv.rowHeight || 6;
  const body = R.rows.filter(r => r.kind !== "blank").map(r => (r.kind === "header" ? [r.cells[0].text, ...R.head.slice(1).map(() => "")] : r.cells.map(c => c.text)));
  const widths = R.head.map((hd, i) => Math.max(measure(hd, { size, bold: true }), ...body.map(r => measure(r[i] || "", { size }))) + 2 * 1.5 + 2);
  const W = Math.max(widths.reduce((a, b) => a + b, 0), measure(s.name, { size: size * 1.2, bold: true }) + 4), [x0, y0] = el.geom.at, out = [], id = el.id;
  const n = body.length + 2, H = n * rh, xs = [x0]; for (const w of widths) xs.push(xs.at(-1) + w);
  out.push({ el: id, layer: "anno", d: rectPath([x0, y0 - H, x0 + W, y0]), fill: "white", stroke: INK, w: 4, cls: "sched-frame" });
  const rules = []; for (let i = 1; i < n; i++) rules.push(line([[x0, y0 - i * rh], [x0 + W, y0 - i * rh]]));
  for (let i = 1; i < xs.length - 1; i++) rules.push(line([[xs[i], y0 - rh], [xs[i], y0 - H]]));
  out.push({ el: id, layer: "anno", d: rules.join(""), stroke: INK, w: 2, cls: "sched-lines" });
  out.push({ el: id, layer: "anno", text: { at: [x0 + W / 2, y0 - rh / 2], lines: [s.name], size: size * 1.2, bold: true, anchor: "middle", valign: "middle" }, stroke: INK, cls: "sched-title" });
  R.head.forEach((hd, i) => out.push({ el: id, layer: "anno", text: { at: [xs[i] + 1.5, y0 - rh * 1.5], lines: [hd], size, bold: true, anchor: "start", valign: "middle" }, stroke: INK, cls: "sched-head" }));
  body.forEach((r, j) => r.forEach((c, i) => { if (c !== "" && c !== undefined) out.push({ el: id, layer: "anno", text: { at: [xs[i] + 1.5, y0 - rh * (j + 2.5)], lines: [c], size, anchor: "start", valign: "middle" }, stroke: INK, cls: "sched-cell" }); }));
  return out;
}

// ---------- the sheet ----------
function viewportItems(p, ev, vp, { lang, forExport }) {
  const vid = vp.geom.placed, v = VM.view(p, vid); if (!v) return [];
  const d = drawing(p, ev, vid, { lang, forExport: true, forSheet: true }); if (!d) return [];
  const k = 10 / d.scale, a = vp.geom.at, f = (q) => [a[0] + q[0] * k, a[1] + q[1] * k], clip = SM.viewportBox(p, ev, vp.id), out = [];
  const bySheet = RV.settings(p).by === "sheet";
  for (const it of d.items) {
    if (it.layer === "crop" || (forExport && it.screenOnly)) continue;
    let x = it;
    // (a revision tag shows the sheet's number for its cloud when clouds are numbered per sheet)
    if (bySheet && it.text && it.cls && it.cls.includes("revcloud-tag")) { const tag = M.element(p, it.el), host = tag && M.element(p, tag.geom.host); if (host) x = { ...it, text: { ...it.text, lines: [RV.numberOnSheet(p, ev, vp.geom.sheet, host.values.revision) || "?"] } }; }
    out.push(mapItem(x, f, k, { el: vp.id, src: it.el, vp: vp.id, clip, sel: false }));
  }
  return out;
}
function sheetOwnItems(p, ev, sheetId, lang) {
  const out = [], ctx = { mm: (x) => x, values: (id) => ev.values(id), lang, scale: 10, visible: () => true, resolve: () => null };
  const eff = { id: sheetId, drawAs: "drafting", scale: 10, annotHost: null };
  const tagDr = annotDrawer("tag");
  for (const e of p.elements) {
    if (!e.geom || e.geom.sheet !== sheetId) continue;
    if (e.category === "revcloud") out.push(...RV.cloudItems(p, e, 1).map(it => ({ ...it, layer: "anno" })));
    if (e.category === "tag" && tagDr) {
      const host = M.element(p, e.geom.host); if (!host || (RV.revision(p, host.values.revision)?.show === "none")) continue;
      let items; try { items = tagDr(p, ev, eff, e, ctx) || []; } catch { items = []; }
      const num = RV.numberOnSheet(p, ev, sheetId, host.values.revision);
      out.push(...items.map(it => (it.text ? { ...it, layer: "anno", text: { ...it.text, lines: [num || "?"] } } : { ...it, layer: "anno" })));
    }
    if (e.category === "schedview") out.push(...scheduleItems(p, ev, e, lang));
  }
  return out;
}
export function sheetDrawing(p, ev, sheetId, { lang = uiLang(), sel = [], forExport = false, active = null } = {}) {
  const s = SM.sheet(p, sheetId); if (!s) return null;
  const [W, H] = SM.paperOf(p, sheetId), chosen = new Set(sel), items = [];
  items.push({ el: null, layer: "sheet", d: rectPath([0, 0, W, H]), fill: "white", stroke: "#b9bec3", w: 1, cls: "paper", screenOnly: true, noHit: true });
  items.push(...titleblockItems(p, ev, sheetId, { lang, forExport }));
  for (const vp of SM.viewportsOf(p, sheetId)) { items.push(...viewportItems(p, ev, vp, { lang, forExport })); items.push(...viewTitleItems(p, ev, vp.id, lang).map(it => ({ ...it, vp: vp.id }))); }
  items.push(...sheetOwnItems(p, ev, sheetId, lang));
  for (const it of items) {
    if (forExport && it.screenOnly) continue;
    if (it.el && chosen.has(it.el)) it.sel = it.layer === "tb" ? false : true;
    if (active && it.vp !== active && it.layer !== "sheet") it.halftone = true;
  }
  // the selected viewports' boxes (screen only)
  if (!forExport) for (const vp of SM.viewportsOf(p, sheetId)) if (chosen.has(vp.id) || vp.id === active) items.push({ el: vp.id, layer: "sel", d: rectPath(SM.viewportBox(p, ev, vp.id)), stroke: MARK, w: 2, dash: "dash", cls: "vp-box", screenOnly: true });
  const out = forExport ? items.filter(it => !it.screenOnly) : items;
  return { viewId: sheetId, sheetId, frame: { drawAs: "sheet" }, scale: 10, extent: [0, 0, W, H], paper: [W, H], crop: { model: null, annot: null }, items: out };
}
// the rest of the sheet under an activated view, in that view's coordinates (cm), halftone, not pickable
export function sheetUnderlay(p, ev, sheetId, vpId, { lang = uiLang() } = {}) {
  const d = sheetDrawing(p, ev, sheetId, { lang, active: vpId }); if (!d) return [];
  const vp = M.element(p, vpId), k = 10 / effective(p, vp.geom.placed).scale, a = vp.geom.at, inv = (q) => [(q[0] - a[0]) / k, (q[1] - a[1]) / k];
  const out = [];
  for (const it of d.items) {
    if (it.vp === vpId && it.layer !== "vptitle") continue;
    if (it.layer === "sel") continue;
    const m = mapItem(it, inv, 1 / k, { el: undefined, halftone: it.layer !== "sheet", sel: false, noHit: true });
    if (m.clip) { const b0 = inv([m.clip[0], m.clip[1]]), b1 = inv([m.clip[2], m.clip[3]]); m.clip = [b0[0], b0[1], b1[0], b1[1]]; }
    delete m.box; out.push(m);
  }
  const b = SM.viewportBox(p, ev, vpId), lo = inv([b[0], b[1]]), hi = inv([b[2], b[3]]);
  out.push({ layer: "sel", d: ring([[lo[0], lo[1]], [hi[0], lo[1]], [hi[0], hi[1]], [lo[0], hi[1]]]), stroke: MARK, w: 1, cls: "vp-active-frame", noHit: true });
  return out;
}
void t;
