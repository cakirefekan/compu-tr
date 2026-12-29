// References in a view: what dimensions measure to and what align lines up (p2a-spec.md §8.4). Pure.
//   Ref = {el, kind: "face" | "center" | "core" | "end" | "axis" | "point" | "arc" | "level" | "grid" | "line", side?, i?}
//   refsOf(p, ev, viewId) -> [{ref, geo}]          every reference the view shows, geo as resolve() gives it
//   refsAt(p, ev, viewId, [u, v], tolCm) -> Ref[]  nearest first, within tol
//   resolve(p, ev, viewId, ref) -> {line: [[u,v],[u,v]]} | {point: [u,v]} | {arc: {c, r, a0, a1}} | null
//   describe(p, ref, lang) -> "Duvar: Tuğla 19 — dış yüz"
// Plans: wall finish faces (side ext/int), core faces (core, ext/int), the wall's centre (center), its location line
// (axis), its ends (end, a/b); grids; separation lines; column and component centres and outline faces (face, i);
// door and window centres; detail lines of the view (line, or arc for an arc). Sections and elevations: levels, grids
// the line crosses, wall faces the line crosses (vertical lines), floor and ceiling tops and bottoms (face, top/bottom).
import * as M from "../model.js";
import * as G from "../geom/util.js";
import * as VM from "./model.js";
import { effective, visibility } from "./effective.js";
import { frameOf } from "./frame.js";
import { setResolver } from "./render.js";
import { t, say } from "../i18n.js";

const segPoint = (q, [a, b]) => G.segDist(q, a, b);
export function refsOf(p, ev, viewId) {
  const eff = effective(p, viewId); if (!eff) return [];
  const out = [], add = (ref, geo) => { if (geo) out.push({ ref, geo }); };
  const visible = (e) => visibility(p, ev, eff, e).visible;
  const as = eff.drawAs;
  if (as === "plan" || as === "ceiling") {
    for (const e of p.elements) {
      if (!visible(e)) continue;
      const g = ev.geom(e.id), id = e.id;
      switch (e.category) {
        case "wall": {
          const f = ev.faces(id), F = g.frame; if (!f || !F) break;
          if (f.arcs) {
            // (O-T) an arc wall's faces, centre and location line are arcs (radial and diameter dimensions take them)
            const A = (k) => { const x = f.arcs[k]; return { arc: { c: x.c, r: x.r, a0: x.a0, a1: x.a1 < x.a0 ? x.a1 + 360 : x.a1 } }; };
            add({ el: id, kind: "face", side: "ext" }, A("ext")); add({ el: id, kind: "face", side: "int" }, A("int"));
            add({ el: id, kind: "core", side: "ext" }, A("coreExt")); add({ el: id, kind: "core", side: "int" }, A("coreInt"));
            add({ el: id, kind: "center" }, A("center")); add({ el: id, kind: "axis" }, A("axis"));
            add({ el: id, kind: "end", side: "a" }, { line: [F.at(0, 0), F.at(0, F.W)] });
            add({ el: id, kind: "end", side: "b" }, { line: [F.at(F.L, 0), F.at(F.L, F.W)] });
            break;
          }
          add({ el: id, kind: "face", side: "ext" }, { line: f.ext });
          add({ el: id, kind: "face", side: "int" }, { line: f.int });
          add({ el: id, kind: "core", side: "ext" }, { line: f.coreExt });
          add({ el: id, kind: "core", side: "int" }, { line: f.coreInt });
          add({ el: id, kind: "center" }, { line: [G.lerp(f.ext[0], f.int[0], 0.5), G.lerp(f.ext[1], f.int[1], 0.5)] });
          add({ el: id, kind: "axis" }, { line: [e.geom.a, e.geom.b] });
          add({ el: id, kind: "end", side: "a" }, { line: [F.at(0, 0), F.at(0, F.W)] });
          add({ el: id, kind: "end", side: "b" }, { line: [F.at(F.L, 0), F.at(F.L, F.W)] });
          break;
        }
        case "grid": add({ el: id, kind: "grid" }, { line: [e.geom.a, e.geom.b] }); break;
        case "separation": add({ el: id, kind: "line" }, { line: [e.geom.a, e.geom.b] }); break;
        case "column": case "component": {
          if (!e.geom.at) break;
          add({ el: id, kind: "center" }, { point: e.geom.at });
          const o = g.plan && g.plan.outline;
          if (o) o.forEach((q, i) => add({ el: id, kind: "face", i }, { line: [q, o[(i + 1) % o.length]] }));
          if (g.plan && g.plan.arc) add({ el: id, kind: "arc" }, { arc: g.plan.arc });
          break;
        }
        case "door": case "window": { const F = g.frame, k = g.cuts && g.cuts[0]; if (F && k) add({ el: id, kind: "center" }, { point: F.at((k.t0 + k.t1) / 2, F.W / 2) }); break; }
      }
      if (e.geom && e.geom.view === eff.annotHost) viewLine(e, add);
    }
  } else if (as === "section" || as === "elevation") {
    const s = eff.section, fr = frameOf(p, eff), u0 = Math.min(...fr.ends), u1 = Math.max(...fr.ends);
    for (const l of M.levels(p)) if (visible(l)) add({ el: l.id, kind: "level" }, { line: [[u0, l.values.elevation], [u1, l.values.elevation]] });
    for (const e of p.elements) {
      if (!visible(e)) continue;
      const g = ev.geom(e.id);
      if (e.category === "grid") {
        const q = G.lineX(s.a, G.sub(s.b, s.a), e.geom.a, G.sub(e.geom.b, e.geom.a));
        if (q && G.segDist(q, e.geom.a, e.geom.b) < 0.5) { const u = fr.toView([q[0], q[1], 0])[0]; add({ el: e.id, kind: "grid" }, { line: [[u, s.z0], [u, s.z1]] }); }
      } else if (e.category === "wall") {
        const f = ev.faces(e.id); if (!f) continue;
        const P = f.polys || {};
        for (const [kind, side, L, poly] of [["face", "ext", f.ext, P.ext], ["face", "int", f.int, P.int], ["core", "ext", f.coreExt, P.coreExt], ["core", "int", f.coreInt, P.coreInt]]) {
          // (an arc wall's face by its pieces: the first crossing along the section line)
          const segs = poly ? poly.slice(1).map((q, i) => [poly[i], q]) : [L];
          const hits = segs.map(([a, b]) => G.segX(s.a, s.b, a, b)).filter(Boolean).sort((x, y) => x.s - y.s); if (!hits.length) continue;
          const q = G.lerp(s.a, s.b, hits[0].s), u = fr.toView([q[0], q[1], 0])[0];
          add({ el: e.id, kind, side }, { line: [[u, g.zb], [u, g.zmax]] });
        }
      } else if ((e.category === "floor" || e.category === "ceiling") && g.plan && g.plan.outline) {
        const us = [];
        const o = g.plan.outline;
        for (let i = 0; i < o.length; i++) { const x = G.segX(s.a, s.b, o[i], o[(i + 1) % o.length]); if (x) us.push(fr.toView([...G.lerp(s.a, s.b, x.s), 0])[0]); }
        if (us.length >= 2) { const a = Math.min(...us), b = Math.max(...us); add({ el: e.id, kind: "face", side: "top" }, { line: [[a, g.z1], [b, g.z1]] }); add({ el: e.id, kind: "face", side: "bottom" }, { line: [[a, g.z0], [b, g.z0]] }); }
      }
      if (e.geom && e.geom.view === eff.annotHost) viewLine(e, add);
    }
  } else if (as === "drafting") {
    for (const e of p.elements) if (e.geom && e.geom.view === eff.annotHost && visible(e)) viewLine(e, add);
  }
  return out;
}
// a detail line (or any view element with a, b or an arc) of the view
function viewLine(e, add) {
  const g = e.geom;
  if (e.category === "dimension" || e.category === "tag" || e.category === "text") return;
  if (Array.isArray(g.a) && Array.isArray(g.b)) add({ el: e.id, kind: "line" }, { line: [g.a, g.b] });
  else if (Array.isArray(g.c) && Number.isFinite(g.r)) add({ el: e.id, kind: "arc" }, { arc: { c: g.c, r: g.r, a0: g.a0 ?? 0, a1: g.a1 ?? 360 } });
}
const sameRef = (a, b) => a.el === b.el && a.kind === b.kind && (a.side ?? null) === (b.side ?? null) && (a.i ?? null) === (b.i ?? null);
export function resolve(p, ev, viewId, ref) {
  if (!ref || !M.element(p, ref.el)) return null;
  const hit = refsOf(p, ev, viewId).find(x => sameRef(x.ref, ref));
  return hit ? hit.geo : null;
}
function distTo(q, geo) {
  if (geo.point) return G.dist(q, geo.point);
  if (geo.line) return segPoint(q, geo.line);
  if (geo.arc) {
    // (within the arc's angles: the distance to its circle; outside them, to the nearer end)
    const A = geo.arc, ang = Math.atan2(q[1] - A.c[1], q[0] - A.c[0]) * 180 / Math.PI, k = (((ang - A.a0) % 360) + 360) % 360;
    if (A.a1 - A.a0 >= 360 - 1e-9 || k <= A.a1 - A.a0 + 1e-9) return Math.abs(G.dist(q, A.c) - A.r);
    const end = (a) => [A.c[0] + A.r * Math.cos(a * Math.PI / 180), A.c[1] + A.r * Math.sin(a * Math.PI / 180)];
    return Math.min(G.dist(q, end(A.a0)), G.dist(q, end(A.a1)));
  }
  return Infinity;
}
// points come before lines at the same distance (a centre over the face it sits on)
export function refsAt(p, ev, viewId, q, tol = 10) {
  return refsOf(p, ev, viewId).map(x => ({ ...x, d: distTo(q, x.geo) - (x.geo.point ? 0.01 : 0) })).filter(x => x.d <= tol).sort((a, b) => a.d - b.d).map(x => x.ref);
}
export function describe(p, ref, lang) {
  const el = M.element(p, ref.el); if (!el) return "";
  const ty = M.typeOf(p, el), name = el.category === "level" || el.category === "grid" ? say(el.values.name, lang) : ty ? say(ty.name, lang) : "";
  const part = t("ref." + ref.kind + (ref.side ? "." + ref.side : ""), { i: (ref.i ?? 0) + 1 }, lang);
  return `${t("cat." + el.category, {}, lang)}: ${name} — ${part}`;
}
setResolver(resolve);
export { VM };
