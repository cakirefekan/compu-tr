// A view drawn from the evaluated model as a display list (p2a-spec.md §4). Pure: no DOM, runs in node; svg.js turns
// a Drawing into SVG nodes (screen) or an SVG string in paper mm (PDF).
//   drawing(p, ev, viewId, {temp, lang, sel, forExport}) -> Drawing {viewId, frame, scale, extent, fit (a plan's
//     extent without its elevation markers, or null), crop: {model, annot},
//     items: Item[], eff}
//   registerAnnot(category, drawer)  drawer(p, ev, eff, el, ctx) -> Item[] (engineer B's annot/draw.js registers its
//     categories at import; a minimal room/door/window tag drawer is registered here until then)
//   WEIGHTS: line weights 1..8 as paper widths in mm (our table)
// Item = {el, layer, d, fill, hatch, stroke, w, dash, halftone, hidden, sel, text, cls, alpha, evenodd}: d is SVG path
// data in view coordinates (u right, v up: svg.js flips v); cls, alpha and evenodd are our additions to §4.1 (a class
// name for the screen, the opacity a transparency override gives, the even-odd fill rule for loops with holes), and
// so is the layer "over": plan symbols drawn over the cut walls (doors, windows, openings, stairs, ramps, railings,
// roofs, separation lines), as P1's plan drew them.
// Plans and ceiling plans follow P1's drawing rules with the view range in place of P1's fixed cut (range.js
// classify); sections and elevations slice and project the elements' solids (cut.js) and draw them far to near (the
// painter's order); drafting views draw only their annotations and detail items.
import * as M from "../model.js";
import * as G from "../geom/util.js";
import * as VM from "./model.js";
import { effective, visibility, ANNOTATION, DETAIL_ITEMS } from "./effective.js";
import { frameOf } from "./frame.js";
import { rangeOf, classify } from "./range.js";
import { toFrame, clipFaces, slice, clipPoly, newell } from "./cut.js";
import { t, say, lang as uiLang } from "../i18n.js";
import { show } from "../../core/units.js";

export const WEIGHTS = [0.09, 0.13, 0.18, 0.25, 0.35, 0.5, 0.7, 1.0];
export const INK = "#2b2f33", CUT_FILL = "#3a3f44", ROOM_FILL = "#eef3ef", MARK = "#2f7d6d";
const DRAWERS = new Map();
export function registerAnnot(category, drawer) { DRAWERS.set(category, drawer); }
export const annotDrawer = (category) => DRAWERS.get(category) || null;

// ---------- path data and the extent ----------
const f2 = (x) => +x.toFixed(3);
export const ring = (l) => (l && l.length ? "M" + l.map(q => f2(q[0]) + "," + f2(q[1])).join("L") + "Z" : "");
export const line = (l) => (l && l.length ? "M" + l.map(q => f2(q[0]) + "," + f2(q[1])).join("L") : "");
export const circle = (c, r) => `M${f2(c[0] - r)},${f2(c[1])}A${f2(r)},${f2(r)} 0 1 0 ${f2(c[0] + r)},${f2(c[1])}A${f2(r)},${f2(r)} 0 1 0 ${f2(c[0] - r)},${f2(c[1])}Z`;
export const rectPath = (b) => ring([[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]]);
const NUM = /(-?[\d.]+(?:e-?\d+)?),(-?[\d.]+(?:e-?\d+)?)/g;
export function pointsOf(d) { const out = []; for (const m of String(d || "").matchAll(NUM)) out.push([+m[1], +m[2]]); return out; }
function extentOfItems(items) {
  const lo = [Infinity, Infinity], hi = [-Infinity, -Infinity];
  const add = (u, v) => { if (u < lo[0]) lo[0] = u; if (v < lo[1]) lo[1] = v; if (u > hi[0]) hi[0] = u; if (v > hi[1]) hi[1] = v; };
  for (const it of items) {
    if (it.layer === "crop") continue;
    if (it.d) for (const q of pointsOf(it.d)) add(q[0], q[1]);
    if (it.text) add(it.text.at[0], it.text.at[1]);
  }
  return lo[0] === Infinity ? [-500, -500, 1500, 1000] : [lo[0], lo[1], hi[0], hi[1]];
}
const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const hexOf = (c) => "#" + c.map(x => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, "0")).join("");
export const lighten = (hex, k = 0.55) => hexOf(rgb(hex).map(x => x + (255 - x) * k));
const shade = (hex, k) => hexOf(rgb(hex).map(x => x * (0.45 + 0.55 * k)));
const FALLBACK = { wall: "#d9d4c7", floor: "#bdb8ae", ceiling: "#efece6", roof: "#9c7e62", door: "#b48a5a", window: "#9cc7d8", column: "#b8b5ad", component: "#b48a5a", stair: "#b8b5ad", ramp: "#b8b5ad", railing: "#7c858c" };
const colorOf = (p, e, sd) => { const m = sd && sd.material && M.material(p, sd.material); return m ? m.color : FALLBACK[e.category] || "#cccccc"; };

// ---------- the drawing ----------
export function drawing(p, ev, viewId, { temp = null, lang = uiLang(), sel = [], forExport = false, forSheet = false } = {}) {
  const eff = effective(p, viewId, temp); if (!eff) return null;
  const frame = frameOf(p, eff), chosen = new Set(sel), items = [];
  const ctx = { p, ev, eff, frame, temp, lang, chosen, scale: eff.scale, mm: (x) => x * eff.scale / 10, forSheet };
  const vis = new Map();
  ctx.vis = (el) => { if (!vis.has(el.id)) vis.set(el.id, visibility(p, ev, eff, el, temp)); return vis.get(el.id); };
  const as = eff.drawAs;
  if (as === "plan" || as === "ceiling") {
    if (eff.underlay && eff.underlay.base && M.element(p, eff.underlay.base)) items.push(...underlayItems(ctx));
    items.push(...planItems(ctx));
  } else if (as === "section" || as === "elevation") items.push(...sectionItems(ctx));
  if (as !== "3d") { items.push(...markerItems(ctx)); items.push(...annotationItems(ctx)); }
  // overrides (projection lines, cut lines, fill), halftone, reveal, transparency, the selection
  for (const it of items) {
    if (!it.el || it.layer === "marker" || it.layer === "crop" || it.layer === "underlay") continue;
    const el = M.element(p, it.el); if (!el) continue;
    const v = ctx.vis(el), o = it.layer === "cut" ? v.cut : v.proj;
    if (o) { if (o.color && it.stroke) it.stroke = o.color; if (o.weight && it.w) it.w = o.weight; if (o.dash && it.stroke) it.dash = o.dash; }
    if (v.fill && v.fill.color && it.fill && it.fill !== "white") it.fill = v.fill.color;
    if (v.halftone) it.halftone = true;
    if (v.revealed) it.revealed = true;
    if (v.transparency && it.fill) it.alpha = 1 - v.transparency / 100;
    if (chosen.has(it.el)) it.sel = true;
  }
  // the crop: the model crop clips model and detail items (svg.js, a clip path); the annotation crop drops a text, tag
  // or dimension whose box is not wholly inside it (behaviour-map §15)
  let model = null, annot = null;
  if (eff.crop && eff.crop.on && eff.crop.box) {
    model = eff.crop.box.slice();
    if (eff.crop.annotation) { const g = ctx.mm(eff.crop.pad || 0); annot = [model[0] - g, model[1] - g, model[2] + g, model[3] + g]; }
  }
  let out = annot ? items.filter(it => it.layer !== "anno" || insideBox(itemBox(it, ctx), annot)) : items;
  if (eff.crop && eff.crop.on && eff.crop.visible && eff.crop.box && !forExport && !forSheet) {
    out.push({ el: viewId, layer: "crop", d: rectPath(eff.crop.box), stroke: MARK, w: 2, dash: "dash", cls: "crop-box" });
    if (annot) out.push({ el: viewId, layer: "crop", d: rectPath(annot), stroke: MARK, w: 1, dash: "dot", cls: "annot-crop" });
  }
  const extent = model ? model.slice() : extentOfItems(out);
  // (what a plan is fitted to: the model and its notes without the elevation markers that stand far round it; an
  // empty plan: a room-sized area at the markers' middle, so the first walls are drawn at a readable size)
  let fit = null;
  if (!model && (as === "plan" || as === "ceiling")) {
    const body = out.filter(it => it.layer !== "marker" && it.layer !== "crop");
    // (never smaller than 12 × 8 m round what there is: a lone stair on an upper level is not blown up to fill the pane)
    if (body.length) {
      const b = extentOfItems(body), c = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], hw = Math.max(600, (b[2] - b[0]) / 2), hh = Math.max(400, (b[3] - b[1]) / 2); fit = [c[0] - hw, c[1] - hh, c[0] + hw, c[1] + hh];
      // (a marker standing close to the model is taken in on its own side, so it is not cut at the pane's edge; one
      // that stands far, more than a third of the box beyond it, stays out and the model keeps a readable size)
      const W0 = fit[2] - fit[0], H0 = fit[3] - fit[1], f2 = fit.slice();
      for (const it of out) {
        if (it.layer !== "marker") continue;
        const m = extentOfItems([it]);
        if (!m || !m.every(Number.isFinite)) continue;
        if (m[0] < f2[0] && fit[0] - m[0] <= W0 / 3) f2[0] = m[0];
        if (m[2] > f2[2] && m[2] - fit[2] <= W0 / 3) f2[2] = m[2];
        if (m[1] < f2[1] && fit[1] - m[1] <= H0 / 3) f2[1] = m[1];
        if (m[3] > f2[3] && m[3] - fit[3] <= H0 / 3) f2[3] = m[3];
      }
      fit = f2;
    }
    else { const c = [(extent[0] + extent[2]) / 2, (extent[1] + extent[3]) / 2], hw = Math.min(1200, (extent[2] - extent[0]) / 2), hh = Math.min(800, (extent[3] - extent[1]) / 2); fit = [c[0] - hw, c[1] - hh, c[0] + hw, c[1] + hh]; }
  }
  return { viewId, frame, scale: eff.scale, extent, fit, crop: { model, annot }, items: out, eff };
}
const insideBox = (b, box) => !!b && b[0] >= box[0] - 1e-6 && b[1] >= box[1] - 1e-6 && b[2] <= box[2] + 1e-6 && b[3] <= box[3] + 1e-6;
// an item's box in view coordinates; a text's from an estimate of 0.6 of its size per letter (B's annot/text.js has
// the widths and may set it.box, which is used when there)
export function itemBox(it, ctx) {
  if (it.box) return it.box;
  const pts = pointsOf(it.d);
  if (it.text) {
    const T = it.text, h = ctx.mm(T.size), n = Math.max(...T.lines.map(s => String(s).length), 1), w = n * h * 0.6 * (T.widthFactor || 1), H = T.lines.length * h * 1.2;
    const x0 = T.anchor === "middle" ? -w / 2 : T.anchor === "end" ? -w : 0, y1 = T.valign === "top" ? 0 : T.valign === "middle" ? H / 2 : H, r = (T.rot || 0) * Math.PI / 180;
    for (const [x, y] of [[x0, y1 - H], [x0 + w, y1 - H], [x0 + w, y1], [x0, y1]]) pts.push([T.at[0] + x * Math.cos(r) - y * Math.sin(r), T.at[1] + x * Math.sin(r) + y * Math.cos(r)]);
  }
  if (!pts.length) return null;
  return [Math.min(...pts.map(q => q[0])), Math.min(...pts.map(q => q[1])), Math.max(...pts.map(q => q[0])), Math.max(...pts.map(q => q[1]))];
}

// ---------- plans and ceiling plans (p2a-spec.md §4.2) ----------
const isModel = (e) => !ANNOTATION.has(e.category) && e.category !== "level" && e.category !== "modeltext" && !(e.geom && e.geom.view);
function planItems(ctx, R = rangeOf(ctx.p, ctx.eff), { underlay = false } = {}) {
  const { p, ev, eff } = ctx, up = R.up, out = [], push = (x) => out.push(x), known = new Map();
  const cls = (e) => { if (!known.has(e.id)) known.set(e.id, classify(p, ev, eff, e, R)); return known.get(e.id); };
  for (const e of p.elements) {
    if (!isModel(e)) continue;
    const v = underlay ? { visible: true } : ctx.vis(e);
    if (!v.visible) continue;
    const g = ev.geom(e.id), id = e.id, c = cls(e), vals = ev.values(id) || {}, det = v.detail || eff.detail;
    switch (e.category) {
      case "wall": {
        if (!g.plan.outline || !c) break;
        if (c === "cut") {
          if (det === "coarse") push({ el: id, layer: "cut", d: ring(g.plan.outline), fill: CUT_FILL, stroke: INK, w: 6, cls: "wall cut" });
          else {
            push({ el: id, layer: "cut", d: ring(g.plan.outline), fill: "#f4f1ea", stroke: null, cls: "wall cut" });
            for (const [i, l] of (g.plan.layers || []).entries()) if (!g.layers[i].core) push({ el: id, layer: "cut", d: ring(l), stroke: INK, w: det === "fine" ? 2 : 3, cls: "wall-layer" });
            push({ el: id, layer: "cut", d: ring(g.plan.core), stroke: INK, w: det === "fine" ? 3 : 4, cls: "wall-core" });
          }
          for (const k of g.cuts) if (k.z0 <= R.cut && R.cut <= k.z1) {
            const F = g.frame;
            push({ el: id, layer: "cut", d: ring([F.at(k.t0, -0.5), F.at(k.t1, -0.5), F.at(k.t1, F.W + 0.5), F.at(k.t0, F.W + 0.5)]), fill: "white", stroke: null, cls: "wall-gap" });
            push({ el: id, layer: "cut", d: line([F.at(k.t0, 0), F.at(k.t0, F.W)]) + line([F.at(k.t1, 0), F.at(k.t1, F.W)]), stroke: INK, w: 3, cls: "wall-jamb" });
          }
          if (det !== "coarse") push({ el: id, layer: "cut", d: ring(g.plan.outline), stroke: INK, w: 6, cls: "wall-edge" });
        } else push({ el: id, layer: c === "beyond" ? "beyond" : "proj", d: ring(g.plan.outline), fill: "white", stroke: INK, w: c === "beyond" ? 2 : 3, dash: c === "beyond" ? "dash" : undefined, cls: "wall " + c });
        break;
      }
      case "door": case "window": case "opening": {
        if (e.category === "opening" && e.geom.loop) {
          if (c !== "cut") break;
          const l = e.geom.loop;
          push({ el: id, layer: "over", d: ring(l), fill: "white", stroke: INK, w: 3, cls: "shaft" });
          push({ el: id, layer: "over", d: line([l[0], l[2]]) + (l[3] ? line([l[1], l[3]]) : ""), stroke: INK, w: 2 });
          break;
        }
        if (!e.geom.host) break;
        const host = M.element(p, e.geom.host); if (!host || cls(host) !== "cut" || !(underlay || ctx.vis(host).visible)) break;
        const k = g.cuts[0]; if (!k) break;
        const F = g.frame;
        push({ el: id, layer: "over", d: ring([F.at(k.t0, 0), F.at(k.t1, 0), F.at(k.t1, F.W), F.at(k.t0, F.W)]), fill: "white", stroke: null, cls: "insert " + e.category });
        if (up) break;   // a ceiling plan: the wall's gap only (our rule)
        if (k.z0 > R.cut || R.cut > k.z1) push({ el: id, layer: "over", d: line([F.at(k.t0, F.W / 2), F.at(k.t1, F.W / 2)]), stroke: INK, w: 2, dash: "dash" });
        if (det !== "coarse" || e.category === "door") for (const l of g.plan.lines || []) push({ el: id, layer: "over", d: line(l), stroke: INK, w: e.category === "door" ? 3 : 2, cls: e.category === "door" ? "leaf" : "glass" });
        for (const a of g.plan.arcs || []) {
          const sweep = G.crs(G.sub(a.from, a.c), G.sub(a.to, a.c)) > 0 ? 1 : 0;
          push({ el: id, layer: "over", d: `M${f2(a.from[0])},${f2(a.from[1])}A${f2(a.r)},${f2(a.r)} 0 0 ${sweep} ${f2(a.to[0])},${f2(a.to[1])}`, stroke: INK, w: 1, cls: "swing" });
        }
        if (e.category === "opening") push({ el: id, layer: "over", d: line([F.at(k.t0, 0), F.at(k.t1, F.W)]) + line([F.at(k.t1, 0), F.at(k.t0, F.W)]), stroke: INK, w: 2 });
        break;
      }
      case "floor":
        if (up || !c) break;
        push({ el: id, layer: c === "cut" ? "cut" : "fill", d: ring(g.plan.outline) + (g.plan.holes || []).map(ring).join(""), fill: "#ece8df", stroke: INK, w: c === "cut" ? 6 : 2, dash: c === "beyond" ? "dash" : undefined, evenodd: true, cls: "floor" });
        break;
      case "ceiling":
        if (!up || !c) break;
        push({ el: id, layer: "proj", d: ring(g.plan.outline), fill: "#f3f1ec", stroke: INK, w: 3, cls: "ceiling" });
        break;
      case "roof": {
        if (!c || !g.plan.outline) break;
        push({ el: id, layer: c === "cut" ? "cut" : "over", d: ring(g.plan.outline), stroke: INK, w: c === "cut" ? 6 : 3, dash: c === "beyond" ? "dash" : undefined, cls: "roof" });
        for (const k of g.plan.cells || []) push({ el: id, layer: "over", d: ring(k), stroke: INK, w: 1 });
        break;
      }
      case "column":
        if (!g.plan.outline || !c) break;
        if (c === "cut") push({ el: id, layer: "cut", d: ring(g.plan.outline), fill: det === "coarse" ? CUT_FILL : "#bdb9b1", stroke: INK, w: 6, cls: "column" });
        else push({ el: id, layer: c === "beyond" ? "beyond" : "proj", d: ring(g.plan.outline), stroke: INK, w: 3, dash: c === "beyond" ? "dash" : undefined, cls: "column" });
        break;
      case "component":
        if (up || !c || !g.plan.outline) break;
        push({ el: id, layer: "proj", d: ring(g.plan.outline), fill: "white", stroke: INK, w: 2, cls: "component" });
        break;
      case "stair": case "ramp": {
        if (up || !c || !g.plan.outline) break;
        const r = g.run;
        push({ el: id, layer: "over", d: ring(g.plan.outline), fill: "white", stroke: INK, w: 2, cls: e.category });
        if (e.category === "stair") {
          const dd = vals.actualTreadDepth, w = r.frame.w; let x = 0, d = "";
          for (let k = 1; k < r.treads; k++) { x += dd + (r.landing && k === vals.landingAfter ? w : 0); d += line([r.frame.at(x, -w / 2), r.frame.at(x, w / 2)]); }
          if (d) push({ el: id, layer: "over", d, stroke: INK, w: 1 });
        }
        const a = r.frame.at(0, 0), b = r.frame.at(r.run, 0), u = r.frame.u, n = r.frame.n, hs = Math.min(25, r.frame.w / 3);
        push({ el: id, layer: "over", d: line([a, b]) + line([G.add(G.sub(b, G.mul(u, hs)), G.mul(n, hs / 2)), b, G.sub(G.sub(b, G.mul(u, hs)), G.mul(n, hs / 2))]), stroke: INK, w: 2, cls: "run" });
        break;
      }
      case "railing":
        if (up || !c || !g.plan.path) break;
        push({ el: id, layer: "over", d: line(g.plan.path), stroke: INK, w: 3, cls: "railing" });
        break;
      case "room": {
        if (up || !c) break;
        const r = ev.room(id); if (!r || !r.loop) break;
        push({ el: id, layer: "fill", d: ring(r.loop) + (r.holes || []).map(ring).join(""), fill: ROOM_FILL, stroke: null, evenodd: true, cls: "room" });
        break;
      }
      case "separation":
        if (!c) break;
        push({ el: id, layer: "over", d: line(g.plan.line), stroke: INK, w: 2, dash: "dash", cls: "separation" });
        break;
      case "grid": {
        if (underlay) break;
        const [a, b] = g.plan.line, u = G.unit(G.sub(b, a)), Rb = ctx.mm(4);
        push({ el: id, layer: "datum", d: line([a, b]), stroke: INK, w: 2, dash: "dashdot", cls: "grid" });
        const bubble = (q, dir) => {
          const cc = G.add(q, G.mul(dir, Rb));
          push({ el: id, layer: "datum", d: circle(cc, Rb), fill: "white", stroke: INK, w: 2, cls: "bubble" });
          push({ el: id, layer: "datum", text: { at: cc, lines: [String(vals.name)], size: 3.5, rot: 0, anchor: "middle", valign: "middle" }, cls: "bubble-text" });
        };
        if (vals.bubbleStart) bubble(a, G.mul(u, -1));
        if (vals.bubbleEnd !== false) bubble(b, u);
        break;
      }
    }
  }
  return out;
}
// an underlay (K11.b): the base level's plan (orient down) or ceiling plan (up), halftone, without annotations
function underlayItems(ctx) {
  const { p, eff } = ctx, base = eff.underlay.base, up = eff.underlay.orient === "up", z = M.elevationOf(p, base);
  const top = eff.underlay.top ? M.elevationOf(p, eff.underlay.top) : z + 300;
  const R = { top, cut: z + 120, bottom: z, depth: up ? top : z, up, z };
  const fake = { ...ctx, eff: { ...eff, level: base, drawAs: up ? "ceiling" : "plan" } };
  return planItems(fake, R, { underlay: true }).map(it => ({ ...it, layer: "underlay", halftone: true }));
}

// ---------- sections and elevations (p2a-spec.md §4.3) ----------
function sectionItems(ctx) {
  const { p, ev, eff, frame } = ctx, s = eff.section, out = [], cutting = eff.drawAs === "section";
  if (!s) return out;
  const far = eff.farClip === "none" ? Infinity : s.far;
  const side = [{ n: [0, -1, 0], k: -s.z0 }, { n: [0, 1, 0], k: s.z1 }];
  const box = eff.crop && eff.crop.on && eff.crop.box;
  if (box) side.push({ n: [-1, 0, 0], k: -box[0] }, { n: [1, 0, 0], k: box[2] }, { n: [0, -1, 0], k: -box[1] }, { n: [0, 1, 0], k: box[3] });
  else side.push({ n: [-1, 0, 0], k: Math.min(...frame.ends) }, { n: [1, 0, 0], k: Math.max(...frame.ends) });
  const planes = [{ n: [0, 0, -1], k: 0 }, ...side];
  if (far < Infinity) planes.push({ n: [0, 0, 1], k: far });
  const faces = [], cuts = [], wv = frame.w, style = eff.style;
  for (const e of p.elements) {
    if (!isModel(e)) continue;
    const v = ctx.vis(e); if (!v.visible) continue;
    const g = ev.geom(e.id); if (!g.solids || !g.solids.length || !g.bbox || !bboxMeets(g.bbox, frame, far, s)) continue;
    const det = v.detail || eff.detail;
    for (const sd of g.solids) {
      if (!sd.mesh || !sd.mesh.f.length) continue;
      const vm = toFrame(sd.mesh, frame), col = colorOf(p, e, sd);
      for (let k = 0; k < sd.mesh.f.length; k++) {
        const n = newell(sd.mesh.f[k][0].map(i => sd.mesh.v[i])), facing = n[0] * wv[0] + n[1] * wv[1] + n[2] * wv[2];
        if (style !== "wireframe" && facing <= 1e-6) continue;
        const fc = clipFaces({ v: vm.v, f: [sd.mesh.f[k]] }, planes)[0]; if (!fc) continue;
        faces.push({ el: e.id, rings: fc.rings, depth: fc.depth, facing: Math.abs(facing), col, det });
      }
      if (cutting) for (const loop of slice(vm, { n: [0, 0, 1], k: 0 })) {
        const L = clipPoly(loop.map(q => [q[0], q[1], 0]), side);
        if (L.length >= 3) cuts.push({ el: e.id, loop: L.map(q => [q[0], q[1]]), col, part: sd.part, det });
      }
    }
  }
  faces.sort((a, b) => b.depth - a.depth);
  for (const f of faces) {
    const d = f.rings.map(r => ring(r)).join("");
    if (style === "wireframe") out.push({ el: f.el, layer: "proj", d, fill: null, stroke: INK, w: 1, cls: "face" });
    else out.push({ el: f.el, layer: "proj", d, fill: style === "hidden" ? "white" : style === "consistent" ? f.col : shade(f.col, f.facing), stroke: INK, w: f.det === "coarse" ? 2 : 3, evenodd: true, cls: "face" });
    if (eff.farClip === "clipLine" && far < Infinity) for (const r of f.rings) for (let i = 0; i < r.length; i++) {
      const a = r[i], b = r[(i + 1) % r.length];
      if (Math.abs(a[2] - far) < 0.05 && Math.abs(b[2] - far) < 0.05) out.push({ el: f.el, layer: "beyond", d: line([a, b]), stroke: INK, w: 2, cls: "far-line" });
    }
  }
  // the cut: outlines (weight 6) under the fills, so that only the outer half of each thick line shows
  for (const k of cuts) out.push({ el: k.el, layer: "cut", d: ring(k.loop), stroke: INK, w: 6, fill: null, cls: "cut-edge" });
  for (const k of cuts) {
    out.push({ el: k.el, layer: "cut", d: ring(k.loop), fill: k.det === "coarse" ? CUT_FILL : lighten(k.col, 0.45), stroke: k.det === "coarse" ? CUT_FILL : INK, w: 2, cls: "cut", loop: k.loop });
    if (k.det === "fine" && k.part === "structure") out.push(...hatch(k.el, k.loop, ctx.mm(2), "cut"));
  }
  out.push(...datumItems(ctx));
  return out;
}
function bboxMeets(b, frame, far, s) {
  let dmin = Infinity, dmax = -Infinity;
  for (const x of [b.lo[0], b.hi[0]]) for (const y of [b.lo[1], b.hi[1]]) for (const z of [b.lo[2], b.hi[2]]) { const d = frame.toView([x, y, z])[2]; dmin = Math.min(dmin, d); dmax = Math.max(dmax, d); }
  return dmax >= 0 && dmin <= far && b.hi[2] >= s.z0 && b.lo[2] <= s.z1;
}
// diagonal hatch lines inside a loop, as line items (core/pdf.js draws no pattern fills)
export function hatch(el, loop, step, layer, angle = 45) {
  const r = angle * Math.PI / 180, dir = [Math.cos(r), Math.sin(r)], nrm = [-dir[1], dir[0]];
  const ps = loop.map(q => q[0] * nrm[0] + q[1] * nrm[1]), lo = Math.min(...ps), hi = Math.max(...ps);
  let d = "";
  for (let c = Math.ceil(lo / step) * step; c <= hi && step > 0; c += step) {
    const xs = [];
    for (let i = 0; i < loop.length; i++) {
      const a = loop[i], b = loop[(i + 1) % loop.length], fa = a[0] * nrm[0] + a[1] * nrm[1] - c, fb = b[0] * nrm[0] + b[1] * nrm[1] - c;
      if ((fa < 0) !== (fb < 0)) { const s = fa / (fa - fb); xs.push([a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s]); }
    }
    xs.sort((P, Q) => (P[0] * dir[0] + P[1] * dir[1]) - (Q[0] * dir[0] + Q[1] * dir[1]));
    for (let i = 0; i + 1 < xs.length; i += 2) d += line([xs[i], xs[i + 1]]);
  }
  return d ? [{ el, layer, d, stroke: INK, w: 1, cls: "hatch" }] : [];
}
// levels as horizontal lines across the view with their name and elevation; grids the section line crosses as
// vertical lines with their bubble (p2a-spec.md §3.7)
function datumItems(ctx) {
  const { p, ev, eff, frame } = ctx, out = [], s = eff.section;
  const box = eff.crop && eff.crop.on && eff.crop.box;
  const u0 = box ? box[0] : Math.min(...frame.ends), u1 = box ? box[2] : Math.max(...frame.ends);
  for (const l of M.levels(p)) {
    if (!ctx.vis(l).visible) continue;
    const z = l.values.elevation; if (z < s.z0 - 1e-6 || z > s.z1 + 1e-6) continue;
    out.push({ el: l.id, layer: "datum", d: line([[u0, z], [u1, z]]), stroke: INK, w: 2, dash: "dashdot", cls: "level-line" });
    out.push({ el: l.id, layer: "datum", text: { at: [u1 + ctx.mm(2), z], lines: [say(l.values.name, ctx.lang), show(z / 100, "cm", ctx.lang, 2) + " m"], size: 2.5, rot: 0, anchor: "start", valign: "middle" }, cls: "level-text" });
  }
  for (const gr of M.elementsOf(p, "grid")) {
    if (!ctx.vis(gr).visible) continue;
    const q = G.lineX(s.a, G.sub(s.b, s.a), gr.geom.a, G.sub(gr.geom.b, gr.geom.a)); if (!q) continue;
    const onGrid = G.segDist(q, gr.geom.a, gr.geom.b) < 0.5; if (!onGrid) continue;
    const u = frame.toView([q[0], q[1], 0])[0]; if (u < u0 - 1e-6 || u > u1 + 1e-6) continue;
    const Rb = ctx.mm(4);
    out.push({ el: gr.id, layer: "datum", d: line([[u, s.z0], [u, s.z1]]), stroke: INK, w: 2, dash: "dashdot", cls: "grid" });
    out.push({ el: gr.id, layer: "datum", d: circle([u, s.z1 + Rb], Rb), fill: "white", stroke: INK, w: 2, cls: "bubble" });
    out.push({ el: gr.id, layer: "datum", text: { at: [u, s.z1 + Rb], lines: [String(ev.values(gr.id).name)], size: 3.5, rot: 0, anchor: "middle", valign: "middle" }, cls: "bubble-text" });
  }
  return out;
}

// ---------- markers of other views (p2a-spec.md §3.6, our own graphics) ----------
// (P2b, p2b-spec.md §4.1) on a sheet: only the markers of views placed on a sheet, each naming its detail number and
// sheet number ("1 / A101", our view-reference format); elsewhere every marker with the view's name
export function placedRef(p, viewId) {
  const vp = p.elements.find(e => e.category === "viewport" && e.geom && e.geom.placed === viewId); if (!vp) return null;
  const sh = (p.sheets || []).find(s => s.id === vp.geom.sheet); return sh ? `${(vp.values && vp.values.detailNumber) || "?"} / ${sh.number}` : null;
}
function markerItems(ctx) {
  const { p, eff } = ctx, out = [], as = eff.drawAs, me = eff.annotHost;
  const name = (v) => (ctx.forSheet ? placedRef(p, v.id) : v.name);
  const label = (at, text, valign = "middle") => ({ at, lines: [text], size: 2.5, rot: 0, anchor: "middle", valign });
  const raw = out.push.bind(out);
  out.push = (...its) => raw(...its.filter(it => !ctx.forSheet || !VM.view(p, it.el) || placedRef(p, it.el)).map(it => (it.text && ctx.forSheet && VM.view(p, it.el) ? { ...it, text: { ...it.text, lines: [name(VM.view(p, it.el))] } } : it)));
  if (as === "plan" || as === "ceiling") {
    // section lines and elevation marks, while the other view's height range meets this view's range (behaviour-map §13)
    const R = rangeOf(p, eff), lo = Math.min(R.bottom, R.depth, R.cut), hi = Math.max(R.top, R.cut, R.depth);
    for (const v of VM.views(p)) {
      if ((v.kind !== "section" && v.kind !== "elevation") || v.primary) continue;
      const s = effective(p, v.id).section; if (!s || s.z1 < lo || s.z0 > hi) continue;
      const along = G.unit(G.sub(s.b, s.a)), look = G.mul(G.left(along), s.look), hs = ctx.mm(3);
      if (v.kind === "section") {
        out.push({ el: v.id, layer: "marker", d: line([s.a, s.b]), stroke: MARK, w: 3, dash: "dashdot", cls: "marker section-line" });
        for (const [q, dir] of [[s.a, along], [s.b, G.mul(along, -1)]]) out.push({ el: v.id, layer: "marker", d: ring([q, G.add(q, G.mul(look, hs * 1.6)), G.add(q, G.mul(dir, hs))]), fill: MARK, stroke: null, cls: "marker" });
        out.push({ el: v.id, layer: "marker", text: label(G.sub(s.a, G.mul(along, hs * 1.5)), v.name), cls: "marker-text" });
      } else {
        const at = s.at || G.lerp(s.a, s.b, 0.5), r = ctx.mm(4), tip = G.add(at, G.mul(look, r * 1.9)), side = G.left(look);
        out.push({ el: v.id, layer: "marker", d: circle(at, r), fill: "white", stroke: MARK, w: 3, cls: "marker elevation-mark" });
        out.push({ el: v.id, layer: "marker", d: ring([tip, G.add(at, G.mul(side, r)), G.sub(at, G.mul(side, r))]), fill: MARK, stroke: null, cls: "marker" });
        out.push({ el: v.id, layer: "marker", text: label(G.sub(at, G.mul(look, r * 1.8)), v.name), cls: "marker-text" });
      }
    }
  }
  if (as === "section" || as === "elevation") {
    const s0 = eff.section;
    for (const v of VM.views(p)) {
      if (v.kind !== "section" || v.primary || v.id === eff.id || v.id === me) continue;
      const s = effective(p, v.id).section, x = s && G.segX(s0.a, s0.b, s.a, s.b); if (!x) continue;
      const q = G.lerp(s0.a, s0.b, x.s), u = ctx.frame.toView([q[0], q[1], 0])[0];
      out.push({ el: v.id, layer: "marker", d: line([[u, s0.z0], [u, s0.z1]]), stroke: MARK, w: 3, dash: "dashdot", cls: "marker section-line" });
      out.push({ el: v.id, layer: "marker", text: label([u, s0.z1 + ctx.mm(3)], v.name), cls: "marker-text" });
    }
  }
  // callouts drawn in this view (shown in its dependents too); reference callouts this view owns
  for (const v of VM.views(p)) {
    if (v.kind !== "callout" || v.parent !== me || !v.crop.box) continue;
    out.push({ el: v.id, layer: "marker", d: rectPath(v.crop.box), stroke: MARK, w: 3, dash: "dash", cls: "marker callout-box" });
    out.push({ el: v.id, layer: "marker", text: label([v.crop.box[2], v.crop.box[3] + ctx.mm(2)], v.name, "bottom"), cls: "marker-text" });
  }
  const own = VM.view(p, me);
  for (const rc of (own && own.refCallouts) || []) {
    const tv = VM.view(p, rc.target); if (!tv) continue;
    out.push({ el: rc.target, layer: "marker", d: rectPath(rc.box), stroke: MARK, w: 2, dash: "dot", cls: "marker ref-callout" });
    out.push({ el: rc.target, layer: "marker", text: label([rc.box[2], rc.box[3] + ctx.mm(2)], tv.name, "bottom"), cls: "marker-text" });
  }
  return out;
}

// ---------- annotations (p2a-spec.md §4.6) ----------
function annotationItems(ctx) {
  const { p, ev, eff, frame } = ctx, out = [], host = eff.annotHost;
  const dctx = { frame, scale: eff.scale, mm: ctx.mm, values: (id) => ev.values(id), visible: (id) => { const e = M.element(p, id); return !!e && ctx.vis(e).visible; }, resolve: (ref) => (RESOLVE ? RESOLVE(p, ev, eff.id, ref) : null), lang: ctx.lang };
  for (const e of p.elements) {
    if (!e.geom || e.geom.view !== host) continue;
    const dr = DRAWERS.get(e.category); if (!dr) continue;
    if (!ctx.vis(e).visible) continue;
    const layer = DETAIL_ITEMS.has(e.category) ? "detail" : "anno";
    for (const it of dr(p, ev, eff, e, dctx) || []) out.push({ layer, ...it, el: it.el || e.id });
  }
  // model text on the plan's level: a model element, drawn by its drawer when engineer B registers one
  const mt = DRAWERS.get("modeltext");
  if (mt && eff.drawAs === "plan") for (const e of p.elements) if (e.category === "modeltext" && ctx.vis(e).visible) for (const it of mt(p, ev, eff, e, dctx) || []) out.push({ layer: "proj", ...it, el: it.el || e.id });
  return out;
}
// refs.js sets how a reference resolves (so that render.js does not import refs.js)
let RESOLVE = null;
export const setResolver = (fn) => { RESOLVE = fn; };

// a minimal tag drawer (engineer B's annot/draw.js replaces it): a room's name and number (and area), else the
// family's label keys of the host, as lines at the tag's point
registerAnnot("tag", (p, ev, eff, el, ctx) => {
  const host = M.element(p, el.geom.host); if (!host) return [];
  const fam = M.familyOf(p, el), keys = (fam && fam.label) || ["mark"], v = ctx.values(host.id) || {}, tv = ctx.values(el.id) || {};
  const lines = [];
  if (host.category === "room") {
    lines.push([say(v.name, ctx.lang), v.number].filter(x => x !== undefined && x !== "").join(" "));
    if (tv.showArea !== false) { const r = ev.room(host.id); lines.push(r && r.redundant ? t("ui.redundantRoom", {}, ctx.lang) : r && r.enclosed ? show(r.area / 1e4, "cm", ctx.lang, 2) + " m²" : t("ui.notEnclosed", {}, ctx.lang)); }
  } else lines.push(keys.map(k => String(v[k] ?? "")).join(" "));
  return [{ el: el.id, layer: "anno", text: { at: el.geom.at, lines, size: tv.size || 2.5, rot: tv.orientation === "vertical" ? 90 : 0, anchor: "middle", valign: "middle" }, cls: "tag " + host.category + "-tag", host: host.id }];
});
