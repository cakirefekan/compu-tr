// Dimension geometry (p2a-spec.md §5.3): what a dimension's references measure and where its lines go. Pure.
//   resolver(p, ev, viewId) -> (ref) -> {line} | {point} | {arc} | null     (views/refs.js, every reference once)
//   measure(p, ev, dim, R?) -> {kind, ok, m, t, s: [...], values: [...], feet, foot, at, ...} | {ok: false}
//     aligned and linear: m = the measuring direction (aligned: across parallel line references, or from the first
//     point to the last; linear: the view's horizontal "h" or vertical "v"), s = each reference's place along m,
//     values = s[i + 1] - s[i] (cm); feet[i] = where reference i's witness line meets the dimension line through `at`,
//     from[i] = the reference's point nearest that foot. Angular: two line references meeting at c; value in degrees
//     between the rays that look towards `at`. Radial / diameter: an arc reference; value r or 2r.
//   axisFor(geos, at) -> "h" | "v"  (a linear dimension's axis: across the line references, else from the placement)
import * as G from "../geom/util.js";
import { refsOf } from "../views/refs.js";

const PAR = 1e-3;
const CACHE = new WeakMap();
export function resolver(p, ev, viewId) {
  let per = CACHE.get(ev); if (!per || per.p !== p) { per = { p, views: new Map() }; CACHE.set(ev, per); }
  if (!per.views.has(viewId)) per.views.set(viewId, refsOf(p, ev, viewId));
  const list = per.views.get(viewId);
  return (ref) => { const hit = ref && list.find(x => same(x.ref, ref)); return hit ? hit.geo : null; };
}
export const same = (a, b) => a.el === b.el && a.kind === b.kind && (a.side ?? null) === (b.side ?? null) && (a.i ?? null) === (b.i ?? null);
const dirOf = (L) => G.unit(G.sub(L[1], L[0]));
const pointOf = (geo) => geo.point || (geo.line && geo.line[0]) || (geo.arc && geo.arc.c);
export function axisFor(geos, at) {
  const L = geos.find(g => g && g.line);
  if (L) { const d = dirOf(L.line); return Math.abs(d[0]) < Math.abs(d[1]) ? "h" : "v"; }
  const pts = geos.filter(Boolean).map(pointOf);
  if (!pts.length || !at) return "h";
  const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]);
  const out = at[1] > Math.max(...ys) || at[1] < Math.min(...ys), side = at[0] > Math.max(...xs) || at[0] < Math.min(...xs);
  return out || !side ? "h" : "v";
}
// the measuring direction of an aligned or linear dimension from its references' geometry
// (pointing right, or up when it is vertical: references then read left to right, bottom to top)
const canon = (m) => (m[0] < -1e-9 || (Math.abs(m[0]) <= 1e-9 && m[1] < 0) ? [-m[0], -m[1]] : m);
export function directionOf(kind, geos, axis) {
  if (kind === "linear") return axis === "v" ? [0, 1] : [1, 0];
  const L = geos.find(g => g && g.line);
  if (L) return canon(G.left(dirOf(L.line)));
  const pts = geos.map(pointOf);
  return canon(G.unit(G.sub(pts.at(-1), pts[0])));
}
export function measure(p, ev, dim, R = resolver(p, ev, dim.geom.view)) {
  const g = dim.geom, geos = g.refs.map(R);
  if (geos.some(x => !x)) return { ok: false, kind: g.kind, missing: geos.map((x, i) => (x ? -1 : i)).filter(i => i >= 0) };
  if (g.kind === "radial" || g.kind === "diameter") {
    const a = geos[0].arc; if (!a) return { ok: false, kind: g.kind };
    const u = G.dist(g.at, a.c) > 1e-6 ? G.unit(G.sub(g.at, a.c)) : [1, 0];
    const tip = G.add(a.c, G.mul(u, a.r)), from = g.kind === "diameter" ? G.sub(a.c, G.mul(u, a.r)) : a.c;
    return { ok: true, kind: g.kind, values: [g.kind === "diameter" ? 2 * a.r : a.r], c: a.c, r: a.r, u, tip, from, at: g.at };
  }
  if (g.kind === "angular") {
    const [A, B] = geos; if (!A.line || !B.line) return { ok: false, kind: g.kind };
    const da = dirOf(A.line), db = dirOf(B.line), c = G.lineX(A.line[0], da, B.line[0], db);
    if (!c) return { ok: false, kind: g.kind, parallel: true };
    const look = G.sub(g.at, c), ra = G.dot(da, look) >= 0 ? da : G.mul(da, -1), rb = G.dot(db, look) >= 0 ? db : G.mul(db, -1);
    const ang = Math.acos(Math.max(-1, Math.min(1, G.dot(ra, rb)))) * 180 / Math.PI;
    return { ok: true, kind: g.kind, values: [ang], c, r: Math.max(G.len(look), 1), ra, rb, at: g.at };
  }
  // (an aligned or linear dimension measures lines and points; a reference that has become an arc since it was placed,
  // a straight wall later made an arc wall, gives no value: the dimension is not drawn until it is straight again)
  if (geos.some(x => !x.line && !x.point)) return { ok: false, kind: g.kind, arc: true };
  const m = directionOf(g.kind, geos, g.axis), t = G.left(m);
  const s = geos.map(x => G.dot(pointOf(x), m)), base = G.dot(g.at, m);
  const feet = s.map(v => G.add(g.at, G.mul(m, v - base)));
  const from = geos.map((x, i) => {
    if (x.point) return x.point;
    const [a, b] = x.line, f = feet[i], d = dirOf(x.line), k = G.dot(G.sub(f, a), d), L = G.dist(a, b);
    return G.add(a, G.mul(d, Math.max(0, Math.min(L, k))));
  });
  const parallel = geos.every(x => !x.line || Math.abs(G.dot(dirOf(x.line), m)) < PAR);
  return { ok: parallel, kind: g.kind, parallel, m, t, s, feet, from, at: g.at, values: s.slice(1).map((v, i) => v - s[i]) };
}
