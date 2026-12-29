// How annotation elements draw (p2a-spec.md §4.6, §5): drawers registered into views/render.js at import. Pure.
// Items are render.js Items in view coordinates; sizes on paper (mm) become cm through ctx.mm. Our own graphics.
//   text: the laid-out lines (annot/text.js), an opaque background and a border when the type says, leaders with
//     their arrowheads, an underline; the box goes on the item (it.box) for the annotation crop
//   tag: the host's values (annot/model.js tagLines), turned when vertical, with a leader to the host or a free end
//   dimension: the dimension line, witness lines (a gap at the reference, the type's extension past the line), ticks
//     (slash, arrow, dot), each segment's value or "EQ", a small lock where a segment is locked
//   detailline, region (solid fill, hatch lines, masking white), detail (library shapes at model size), insulation
//   (a looped line between its two edges), modeltext (in plans of its level, at model size)
import * as M from "../model.js";
import * as G from "../geom/util.js";
import { registerAnnot, ring, line, circle, INK } from "../views/render.js";
import { layout, anchorOf, readable, corners, boxOf } from "./text.js";
import { tagLines, labelPoint, dimText, shapeOf } from "./model.js";
import { measure } from "./dims.js";

const colorOf = (v) => (/^#[0-9a-f]{6}$/i.test(String(v || "")) ? v : INK);
const arc = (c, r, a0, a1) => {
  if (Math.abs(a1 - a0) >= 360 - 1e-9) return circle(c, r);
  const p0 = [c[0] + r * Math.cos(a0 * Math.PI / 180), c[1] + r * Math.sin(a0 * Math.PI / 180)], p1 = [c[0] + r * Math.cos(a1 * Math.PI / 180), c[1] + r * Math.sin(a1 * Math.PI / 180)];
  const sweep = a1 > a0 ? 1 : 0, large = Math.abs(a1 - a0) > 180 ? 1 : 0, f = (x) => +x.toFixed(3);
  return `M${f(p0[0])},${f(p0[1])}A${f(r)},${f(r)} 0 ${large} ${sweep} ${f(p1[0])},${f(p1[1])}`;
};
// an arrowhead at tip pointing from `from` (size cm), or a dot
function head(el, tip, from, size, kind, stroke) {
  if (kind === "none") return [];
  if (kind === "dot") return [{ el, d: circle(tip, size * 0.25), fill: stroke, stroke: null, cls: "arrow" }];
  const u = G.unit(G.sub(tip, from)), n = G.left(u), b = G.sub(tip, G.mul(u, size));
  return [{ el, d: ring([tip, G.add(b, G.mul(n, size * 0.3)), G.sub(b, G.mul(n, size * 0.3))]), fill: stroke, stroke: null, cls: "arrow" }];
}

// ---------- text ----------
export function textItems(p, el, ctx, v = ctx.values(el.id) || {}) {
  const g = el.geom, mm = ctx.mm, stroke = colorOf(v.color), size = v.size || 2.5;
  const L = layout(v.text, { size, width: g.width || 0, widthFactor: v.widthFactor || 1, bold: !!v.bold });
  const rot = readable(v.rotation || 0, v.keepReadable !== false), hA = v.hAlign || "left", vA = v.vAlign || "top";
  const box = corners(g.at, L, { hAlign: hA, vAlign: vA, rotation: rot }, mm), out = [];
  const pad = mm(0.8), r = rot * Math.PI / 180, ux = [Math.cos(r), Math.sin(r)], uy = G.left(ux);
  const grown = [G.add(box[0], G.add(G.mul(ux, -pad), G.mul(uy, -pad))), G.add(box[1], G.add(G.mul(ux, pad), G.mul(uy, -pad))), G.add(box[2], G.add(G.mul(ux, pad), G.mul(uy, pad))), G.add(box[3], G.add(G.mul(ux, -pad), G.mul(uy, pad)))];
  if (v.background === "opaque" || v.border) out.push({ el: el.id, d: ring(grown), fill: v.background === "opaque" ? "white" : null, stroke: v.border ? stroke : null, w: 2, cls: "text-box" });
  // leaders: from the box's left or right side (top, middle or bottom), through their points; the arrow at the end
  for (const ld of g.leaders || []) {
    const side = ld.side === "right" ? 1 : 0, ya = ld.attach === "top" ? 3 : ld.attach === "bottom" ? 0 : null;
    const s0 = side ? box[1] : box[0], s1 = side ? box[2] : box[3];
    const start = ya === null ? G.lerp(s0, s1, 0.5) : ya === 3 ? s1 : s0;
    const pts = [G.add(start, G.mul(ux, side ? pad : -pad)), ...ld.pts];
    out.push({ el: el.id, d: line(pts), stroke, w: 2, cls: "leader" });
    out.push(...head(el.id, pts.at(-1), pts.at(-2), mm(2.5), v.arrow || "arrow", stroke));
  }
  const all = [...grown, ...(g.leaders || []).flatMap(ld => ld.pts)];
  out.push({ el: el.id, text: { at: g.at, lines: L.lines, size, rot, anchor: anchorOf(hA), valign: vA, font: v.font || "sans", bold: !!v.bold, italic: !!v.italic, underline: !!v.underline, widthFactor: v.widthFactor || 1 }, stroke, box: boxOf(all), cls: "text" });
  if (v.underline) {
    const h = mm(L.lineH), top = box[3];
    L.lines.forEach((s, i) => {
      const w = mm(L.widths[i]), x0 = hA === "center" ? (mm(L.w) - w) / 2 : hA === "right" ? mm(L.w) - w : 0, y = -(i + 1) * h + h * 0.12;
      const a = G.add(top, G.add(G.mul(ux, x0), G.mul(uy, y))), b = G.add(a, G.mul(ux, w));
      if (w > 0) out.push({ el: el.id, d: line([a, b]), stroke, w: 1, cls: "underline" });
    });
  }
  return out;
}
registerAnnot("text", (p, ev, eff, el, ctx) => textItems(p, el, ctx));

// ---------- tags ----------
registerAnnot("tag", (p, ev, eff, el, ctx) => {
  const host = M.element(p, el.geom.host); if (!host) return [];
  const v = ctx.values(el.id) || {}, lines = tagLines(p, ev, el.id, ctx.lang), size = v.size || 2.5, rot = v.orientation === "vertical" ? 90 : 0;
  const L = layout(lines.join("\n"), { size }), at = el.geom.at;
  const box = corners(at, L, { hAlign: "center", vAlign: "middle", rotation: rot }, ctx.mm), out = [];
  out.push({ el: el.id, layer: "anno", text: { at, lines: L.lines, size, rot, anchor: "middle", valign: "middle" }, box: boxOf(box), cls: "tag " + host.category + "-tag", host: host.id });
  if (v.leader) {
    let end = el.geom.end;
    if (v.leaderEnd !== "free" || !end) { try { end = labelPoint(p, ev, eff.id, host.id, { centre: true }); } catch { end = null; } }
    if (end && !G.inside(end, box)) {
      const c = G.lerp(box[0], box[2], 0.5), pts = el.geom.elbow ? [el.geom.elbow, end] : [end];
      // from the box's edge towards the first point
      const toward = pts[0], hw = ctx.mm(L.w) / 2 + ctx.mm(0.6), hh = ctx.mm(L.h) / 2 + ctx.mm(0.6), d = G.sub(toward, c);
      const k = Math.min(Math.abs(d[0]) > 1e-9 ? (rot ? hh : hw) / Math.abs(d[0]) : Infinity, Math.abs(d[1]) > 1e-9 ? (rot ? hw : hh) / Math.abs(d[1]) : Infinity);
      const start = G.add(c, G.mul(d, Math.min(1, k)));
      out.push({ el: el.id, layer: "anno", d: line([start, ...pts]), stroke: INK, w: 2, cls: "leader" });
      out.push(...head(el.id, pts.at(-1), [start, ...pts].at(-2), ctx.mm(2), v.arrow || "none", INK));
    }
  }
  return out;
});

// ---------- dimensions ----------
function tick(el, q, m, kind, size, w) {
  if (kind === "dot") return [{ el, d: circle(q, size * 0.25), fill: INK, stroke: null, cls: "tick" }];
  if (kind === "arrow") return [];
  const d = G.unit(G.add(m, G.left(m)));
  return [{ el, d: line([G.sub(q, G.mul(d, size / 2)), G.add(q, G.mul(d, size / 2))]), stroke: INK, w: Math.min(8, w + 2), cls: "tick" }];
}
function lockMark(el, q, s) {
  const w = s, h = s * 0.8;
  return [{ el, d: ring([[q[0] - w / 2, q[1] - h], [q[0] + w / 2, q[1] - h], [q[0] + w / 2, q[1]], [q[0] - w / 2, q[1]]]), fill: null, stroke: INK, w: 1, cls: "lock" },
    { el, d: arc([q[0], q[1]], w * 0.32, 0, 180), stroke: INK, w: 1, cls: "lock" }];
}
registerAnnot("dimension", (p, ev, eff, el, ctx) => {
  const r = measure(p, ev, el); if (!r.ok) return [];
  const tv = ctx.values(el.id) || {}, mm = ctx.mm, w = tv.weight || 2, ts = tv.textSize || 2.5, out = [], id = el.id;
  const label = (val) => dimText(p, ev, id, val, ctx.lang);
  // (a segment's text dragged away from its place keeps its offset, geom.textOff, until reset)
  const offs = el.geom.textOff || [], moved = (q, i) => (offs[i] ? G.add(q, offs[i]) : q);
  const txt = (at, s, rot, i = 0) => out.push({ el: id, text: { at: moved(at, i), lines: [s], size: ts, rot, anchor: "middle", valign: "bottom" }, cls: "dim-text", ...(offs[i] ? { seg: i } : {}) });
  if (r.kind === "radial" || r.kind === "diameter") {
    out.push({ el: id, d: line([r.from, r.tip]), stroke: INK, w, cls: "dim-line" });
    out.push(...head(id, r.tip, r.c, mm(2.5), "arrow", INK));
    if (r.kind === "diameter") out.push(...head(id, r.from, r.c, mm(2.5), "arrow", INK));
    const ang = readable(Math.atan2(r.u[1], r.u[0]) * 180 / Math.PI, true);
    txt(G.add(G.lerp(r.c, r.tip, 0.55), G.mul(G.left(r.u), mm(0.8))), label(r.values[0]), ang);
    return out;
  }
  if (r.kind === "angular") {
    const a0 = Math.atan2(r.ra[1], r.ra[0]) * 180 / Math.PI; let a1 = Math.atan2(r.rb[1], r.rb[0]) * 180 / Math.PI;
    let from = a0, to = a1; if (((to - from) % 360 + 360) % 360 > 180) [from, to] = [to, from];
    if (to < from) to += 360;
    out.push({ el: id, d: arc(r.c, r.r, from, to), stroke: INK, w, cls: "dim-line" });
    for (const [ray, q] of [[r.ra, G.add(r.c, G.mul(r.ra, r.r))], [r.rb, G.add(r.c, G.mul(r.rb, r.r))]]) out.push(...tick(id, q, G.left(ray), tv.tick || "slash", mm(2.5), w));
    const mid = (from + to) / 2 * Math.PI / 180, q = G.add(r.c, G.mul([Math.cos(mid), Math.sin(mid)], r.r + mm(0.8)));
    txt(q, label(r.values[0]), readable(mid * 180 / Math.PI - 90, true));
    return out;
  }
  const { m, feet, from } = r, n = feet.length, ext = mm(tv.extension ?? 2), gap = mm(1);
  out.push({ el: id, d: line([G.sub(feet[0], G.mul(m, mm(tv.tick === "arrow" ? 0 : 1.5))), G.add(feet[n - 1], G.mul(m, mm(tv.tick === "arrow" ? 0 : 1.5)))]), stroke: INK, w, cls: "dim-line" });
  for (let i = 0; i < n; i++) {
    const f = feet[i], o = from[i], d = G.dist(o, f), u = d > 1e-6 ? G.unit(G.sub(f, o)) : G.left(m);
    const s = d > gap ? G.add(o, G.mul(u, gap)) : G.sub(f, G.mul(u, mm(1)));
    out.push({ el: id, d: line([s, G.add(f, G.mul(u, ext))]), stroke: INK, w: Math.max(1, w - 1), cls: "witness", wi: i });
    out.push(...tick(id, f, m, tv.tick || "slash", mm(2.5), w));
  }
  if (tv.tick === "arrow") for (let i = 0; i + 1 < n; i++) { out.push(...head(id, feet[i], feet[i + 1], mm(2.5), "arrow", INK), ...head(id, feet[i + 1], feet[i], mm(2.5), "arrow", INK)); }
  const ang = readable(Math.atan2(m[1], m[0]) * 180 / Math.PI, true), up = G.left([Math.cos(ang * Math.PI / 180), Math.sin(ang * Math.PI / 180)]);
  const locks = el.geom.locks || [];
  for (let i = 0; i + 1 < n; i++) {
    const mid = G.lerp(feet[i], feet[i + 1], 0.5);
    txt(G.add(mid, G.mul(up, mm(0.6))), el.geom.eq ? (tv.eqText || "EQ") : label(r.values[i]), ang, i);
    if (locks[i]) out.push(...lockMark(id, G.sub(mid, G.mul(up, mm(1.2))), mm(1.6)));
  }
  return out;
});

// ---------- detail items ----------
registerAnnot("detailline", (p, ev, eff, el, ctx) => {
  const v = ctx.values(el.id) || {}, g = el.geom;
  const d = g.c ? arc(g.c, g.r, g.a0 ?? 0, g.a1 ?? 360) : line([g.a, g.b]);
  return [{ el: el.id, d, stroke: colorOf(v.color), w: v.weight || 1, dash: v.dash || "solid", cls: "detail-line" }];
});
// hatch lines through loops with holes (even-odd), as one path
export function hatchLoops(loops, step, angle) {
  const r = angle * Math.PI / 180, dir = [Math.cos(r), Math.sin(r)], nrm = [-dir[1], dir[0]];
  const ps = loops.flat().map(q => q[0] * nrm[0] + q[1] * nrm[1]), lo = Math.min(...ps), hi = Math.max(...ps);
  let d = "";
  for (let c = Math.ceil(lo / step) * step; c <= hi && step > 0; c += step) {
    const xs = [];
    for (const loop of loops) for (let i = 0; i < loop.length; i++) {
      const a = loop[i], b = loop[(i + 1) % loop.length], fa = a[0] * nrm[0] + a[1] * nrm[1] - c, fb = b[0] * nrm[0] + b[1] * nrm[1] - c;
      if ((fa < 0) !== (fb < 0)) { const s = fa / (fa - fb); xs.push([a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s]); }
    }
    xs.sort((P, Q) => (P[0] * dir[0] + P[1] * dir[1]) - (Q[0] * dir[0] + Q[1] * dir[1]));
    for (let i = 0; i + 1 < xs.length; i += 2) d += line([xs[i], xs[i + 1]]);
  }
  return d;
}
registerAnnot("region", (p, ev, eff, el, ctx) => {
  const v = ctx.values(el.id) || {}, loops = el.geom.loops, color = colorOf(v.color), id = el.id, out = [];
  const d = loops.map(ring).join("");
  if (v.masking) return [{ el: id, d, fill: "white", stroke: ctx.chosen && ctx.chosen.has && ctx.chosen.has(id) ? INK : null, w: 1, evenodd: true, cls: "region masking" }];
  out.push({ el: id, d, fill: v.pattern === "solid" ? color : "white", stroke: null, evenodd: true, alpha: v.pattern === "solid" ? 1 : 0.01, cls: "region" });
  const step = ctx.mm(2);
  if (v.pattern === "diagonal" || v.pattern === "cross") out.push({ el: id, d: hatchLoops(loops, step, 45), stroke: color, w: 1, cls: "hatch" });
  if (v.pattern === "cross") out.push({ el: id, d: hatchLoops(loops, step, -45), stroke: color, w: 1, cls: "hatch" });
  if (v.pattern === "dots") out.push({ el: id, d: hatchLoops(loops, step, 0), stroke: color, w: 2, dash: "dot", cls: "hatch" });
  out.push({ el: id, d, fill: null, stroke: color, w: v.weight || 2, evenodd: true, cls: "region-edge" });
  return out;
});
registerAnnot("detail", (p, ev, eff, el, ctx) => {
  const v = ctx.values(el.id) || {}, g = el.geom, shape = shapeOf(p, el);
  let f;
  if (g.a && g.b) { const L = G.dist(g.a, g.b), u = G.unit(G.sub(g.b, g.a)), n = G.left(u), D = v.depth || 20; f = (q) => G.add(g.a, G.add(G.mul(u, q[0] * L), G.mul(n, q[1] * D))); }
  else { const r = (v.rotation || 0) * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), W = v.width || 20, D = v.depth || 10; f = (q) => [g.at[0] + q[0] * W * c - q[1] * D * s, g.at[1] + q[0] * W * s + q[1] * D * c]; }
  return [{ el: el.id, d: shape.map(pl => line(pl.map(f))).join(""), stroke: INK, w: 3, fill: null, cls: "detail-component" }];
});
registerAnnot("insulation", (p, ev, eff, el, ctx) => {
  const v = ctx.values(el.id) || {}, g = el.geom, L = G.dist(g.a, g.b), u = G.unit(G.sub(g.b, g.a)), n = G.left(u);
  // a looped line between the two edges, one loop per width / bulge along the path (our drawing: a trochoid)
  const W = v.width || 10, s = W / (v.bulge || 3), loops = Math.max(1, Math.round(L / s)), step = L / loops, b = step * 0.35, pts = [];
  for (let k = 0; k <= loops * 16; k++) {
    const a = k / 16 * 2 * Math.PI, x = Math.min(L, Math.max(0, a * step / (2 * Math.PI) - b * Math.sin(a))), y = -Math.cos(a) * W / 2;
    pts.push(G.add(g.a, G.add(G.mul(u, x), G.mul(n, y))));
  }
  return [{ el: el.id, d: line(pts), stroke: INK, w: 2, cls: "insulation" },
    { el: el.id, d: line([G.add(g.a, G.mul(n, W / 2)), G.add(g.b, G.mul(n, W / 2))]) + line([G.sub(g.a, G.mul(n, W / 2)), G.sub(g.b, G.mul(n, W / 2))]), stroke: INK, w: 1, dash: "dot", cls: "insulation-edge" }];
});
// model text: in floor plans of its level, at its size in the model
registerAnnot("modeltext", (p, ev, eff, el, ctx) => {
  const v = ctx.values(el.id) || {}; if (v.level !== eff.level) return [];
  const size = (v.textHeight || 30) * 10 / eff.scale;
  return [{ el: el.id, text: { at: el.geom.at, lines: String(v.text || "").split("\n"), size, rot: v.rotation || 0, anchor: anchorOf(v.hAlign), valign: "bottom", bold: true }, stroke: INK, cls: "model-text" }];
});
