// The modify tools (p2a-spec.md §6, behaviour-map §23): trim/extend, align, offset, mirror, split (with a gap),
// arrays (linear, radial), scale, pin/unpin, the clipboard and paste aligned. Pure, like model.js: every operation
// returns a new project (or [project, ids]); a refusal throws ModelError and changes nothing. Pinned elements are
// refused (PINNED); hosted elements stay with their hosts; every operation that moves elements ends through
// model.js afterMove (engineer B's constraints).
//   registerLinear(category, {get(e) -> [a, b], set(p, e, [a, b]) -> p, space: "plan" | "view"})   linear elements
//     (wall location lines, room separation lines, grids, two-point sketched railings here; B registers detail lines
//     and insulation)
//   trimExtend(p, ev, {mode: "corner", a: {id, keep}, b: {id, keep}} | {mode: "single", boundary, target: {id, keep}}
//              | {mode: "multiple", boundary, targets: [{id, keep}]} | {mode: "multiple", boundary, box, start}) -> p
//   align(p, ev, {view, reference, target, lock}) -> p
//   offset(p, ev, {ids, dist, side, copy, chain}) -> [p, ids]
//   mirror(p, ev, ids, {a, b}, {copy = true}) -> [p, ids]
//   split(p, ev, id, at, {gap = 0}) -> [p, [id1, id2]]
//   array(p, ev, ids, {kind: "linear", vector, count, moveTo} | {kind: "radial", center, angle, count, moveTo}) -> [p, ids]
//   scale(p, ev, ids, origin, factor) -> p
//   pin(p, ids), unpin(p, ids) -> p
//   clip(p, ids, viewId) -> Clip;  pasteAligned(p, ev, clip, {mode, ...}) -> [p, ids, {dropped}]
import * as M from "./model.js";
import * as G from "./geom/util.js";
import { pathOf } from "./geom/arc.js";
import * as VM from "./views/model.js";
import { effective, visibility, ANNOTATION } from "./views/effective.js";
import { frameOf } from "./views/frame.js";
import { resolve } from "./views/refs.js";

const fail = (code, args) => { throw new M.ModelError(code, args); };
const take = (p, prefix) => [{ ...p, next: p.next + 1 }, prefix + p.next];
const putEl = (p, el) => ({ ...p, elements: p.elements.map(e => (e.id === el.id ? el : e)) });
const el = (p, id) => { const e = M.element(p, id); if (!e) fail("NO_ELEMENT", { id }); return e; };
const isView = (e) => !!(e.geom && e.geom.view);
const clone = (x) => JSON.parse(JSON.stringify(x));

// ---------- linear elements ----------
const LINEAR = new Map();
export function registerLinear(category, def) { LINEAR.set(category, def); }
export const linearOf = (e) => (e && LINEAR.get(e.category)) || null;
const ab = { get: (e) => [e.geom.a, e.geom.b], set: (p, e, [a, b]) => M.reshape(p, e.id, { a, b }), space: "plan" };
// (an arc wall is not a straight element: trim/extend, offset and align refuse it, ARC_WALL; split cuts the arc)
registerLinear("wall", { ...ab, get: (e) => (e.geom.bulge ? null : [e.geom.a, e.geom.b]) });
registerLinear("separation", ab);
registerLinear("grid", ab);
registerLinear("railing", {
  get: (e) => (e.geom.path && e.geom.path.length === 2 ? [e.geom.path[0], e.geom.path[1]] : null),
  set: (p, e, [a, b]) => M.reshape(p, e.id, { path: [a, b] }), space: "plan",
});
function lineOf(p, id) {
  const e = el(p, id), L = linearOf(e), seg = L && L.get(e);
  if (e.category === "wall" && e.geom.bulge) fail("ARC_WALL");
  if (!seg) fail("NOT_LINEAR", { id });
  return { e, L, a: seg[0], b: seg[1] };
}
// the crossing of two elements' infinite lines
function crossing(A, B) {
  const x = G.lineX(A.a, G.sub(A.b, A.a), B.a, G.sub(B.b, B.a));
  if (!x || !x.every(Number.isFinite)) fail("NO_INTERSECTION");
  return x;
}
// the end that moves to the crossing x: the one beyond x from the kept side; else (the line stops short of x) the
// nearer end, which extends
function endTo(A, x, keep) {
  const u = G.unit(G.sub(A.b, A.a)), s = (q) => G.dot(G.sub(q, x), u), sk = s(keep), sa = s(A.a), sb = s(A.b);
  const beyond = (v) => (sk >= 0 ? v < -1e-6 : v > 1e-6);
  if (beyond(sa) && !beyond(sb)) return [x, A.b];
  if (beyond(sb) && !beyond(sa)) return [A.a, x];
  return Math.abs(sa) <= Math.abs(sb) ? [x, A.b] : [A.a, x];
}
function setLine(p, A, seg) { if (G.dist(seg[0], seg[1]) < 1) fail("TOO_SHORT"); const e = M.element(p, A.e.id); return A.L.set(e.category === "wall" ? keepInserts(p, e, seg) : p, e, seg); }
// a wall's doors, windows and openings keep their place in the plan when its ends move along its line (trim, extend,
// align of an end): their distance from the start is measured again from the new start (model.js reshape keeps it
// inside the wall)
function keepInserts(p, w, [a1, b1]) {
  const a0 = w.geom.a, u0 = G.unit(G.sub(w.geom.b, a0)), u1 = G.unit(G.sub(b1, a1));
  return { ...p, elements: p.elements.map(x => (x.geom && x.geom.host === w.id && x.geom.t !== undefined ? { ...x, geom: { ...x.geom, t: G.dot(G.sub(G.add(a0, G.mul(u0, x.geom.t)), a1), u1) } } : x)) };
}

// ---------- trim / extend ----------
export function trimExtend(p, ev, o = {}) {
  const prev = p;
  if (o.mode === "corner") {
    const A = lineOf(p, o.a.id), B = lineOf(p, o.b.id); M.refusePinned(p, [A.e.id, B.e.id]);
    const x = crossing(A, B);
    p = setLine(p, A, endTo(A, x, o.a.keep));
    p = setLine(p, lineOf(p, o.b.id), endTo(B, x, o.b.keep));
    return M.afterMove(p, prev);
  }
  const Bd = lineOf(p, o.boundary);
  let targets = o.target ? [o.target] : o.targets || [];
  if (o.box) {
    // every linear element the box touches; the part on the side where the box started is kept (behaviour-map §23).
    // (O-T, §34 T3) inside: only the elements wholly in the box (a box drawn left to right), else every one it
    // touches (right to left); among: the ids that may be taken (the tool's: the elements of the active view)
    const [q0, q1] = o.box, lo = [Math.min(q0[0], q1[0]), Math.min(q0[1], q1[1])], hi = [Math.max(q0[0], q1[0]), Math.max(q0[1], q1[1])];
    const inBox = (q) => q[0] >= lo[0] && q[0] <= hi[0] && q[1] >= lo[1] && q[1] <= hi[1];
    const corners = [lo, [hi[0], lo[1]], hi, [lo[0], hi[1]]];
    const touches = (a, b) => inBox(a) || inBox(b) || corners.some((c, i) => G.segX(a, b, c, corners[(i + 1) % 4]));
    const side = Math.sign(G.crs(G.sub(Bd.b, Bd.a), G.sub(o.start, Bd.a))) || 1;
    targets = [];
    for (const e of p.elements) {
      if (e.id === o.boundary || isView(e) && linearOf(e)?.space !== "view") continue;
      if (o.among && !o.among.includes(e.id)) continue;
      const L = linearOf(e), seg = L && L.get(e); if (!seg || !(o.inside ? inBox(seg[0]) && inBox(seg[1]) : touches(seg[0], seg[1]))) continue;
      const u = G.unit(G.sub(Bd.b, Bd.a)), du = G.unit(G.sub(seg[1], seg[0]));
      if (Math.abs(G.crs(u, du)) < 1e-9) continue;
      const sa = Math.sign(G.crs(G.sub(Bd.b, Bd.a), G.sub(seg[0], Bd.a))), keep = sa === side ? seg[0] : seg[1];
      targets.push({ id: e.id, keep });
    }
  }
  M.refusePinned(p, targets.map(x => x.id));
  for (const tg of targets) { const A = lineOf(p, tg.id), x = crossing(A, Bd); p = setLine(p, A, endTo(A, x, tg.keep)); }
  return M.afterMove(p, prev);
}

// ---------- align ----------
// the target moves along the reference's normal until its reference lies on it; a wall end extends (or shortens)
// the wall instead (behaviour-map §23). Lock adds an "align" constraint (engineer B's annot/constraints.js keeps it).
export function align(p, ev, { view, reference, target, lock = false } = {}) {
  const prev = p, R = resolve(p, ev, view, reference), T = resolve(p, ev, view, target);
  if (!R || !T) fail("NO_REF");
  const eff = effective(p, view), fr = frameOf(p, eff), plan = eff.drawAs === "plan" || eff.drawAs === "ceiling";
  const tEl = el(p, target.el); M.refusePinned(p, [tEl.id]);
  if (R.arc || T.arc) fail("ARC_WALL");   // (an arc's face has no one line to align to)
  const rl = R.line || (R.point && null); if (!rl && !R.point) fail("NO_REF");
  // the move in view coordinates
  let d;
  if (R.line) {
    const u = G.unit(G.sub(R.line[1], R.line[0])), n = G.left(u);
    const at = T.point || (T.line && T.line[0]);
    if (T.line && Math.abs(G.crs(u, G.unit(G.sub(T.line[1], T.line[0])))) > 1e-3 && target.kind !== "end") fail("NOT_PARALLEL");
    if (target.kind === "end" && tEl.category === "wall" && plan) {
      // the wall's end moves along the wall to where its location line meets the reference
      const w = tEl.geom, x = G.lineX(w.a, G.sub(w.b, w.a), R.line[0], u); if (!x) fail("NO_INTERSECTION");
      const mid = G.lerp(T.line[0], T.line[1], 0.5), axisEnd = target.side === "a" ? w.a : w.b;
      const along = G.unit(G.sub(w.b, w.a)), shift = G.dot(G.sub(x, G.add(axisEnd, G.mul(along, G.dot(G.sub(mid, axisEnd), along)))), along);
      const q = G.add(axisEnd, G.mul(along, shift));
      const shape = target.side === "a" ? { a: q } : { b: q };
      p = M.reshape(keepInserts(p, tEl, [shape.a || w.a, shape.b || w.b]), tEl.id, shape);
      return finishAlign(M.afterMove(p, prev), view, reference, target, lock);
    }
    d = G.mul(n, G.dot(G.sub(R.line[0], at), n));
  } else {
    const at = T.point || (T.line && G.lerp(T.line[0], T.line[1], 0.5));
    d = G.sub(R.point, at);
  }
  if (Math.hypot(d[0], d[1]) < 1e-9) return finishAlign(p, view, reference, target, lock);
  if (plan || isView(tEl)) p = M.move(p, [tEl.id], d);
  else if (tEl.category === "level") p = M.setParam(p, tEl.id, "elevation", tEl.values.elevation + d[1]);
  else {
    // a section or elevation: the horizontal part moves the element in plan along the view's u axis
    const md = [fr.u[0] * d[0], fr.u[1] * d[0]];
    p = M.move(p, [tEl.id], md);
  }
  return finishAlign(M.afterMove(p, prev), view, reference, target, lock);
}
function finishAlign(p, view, reference, target, lock) {
  if (!lock) return p;
  let id; [p, id] = take(p, "c");
  return { ...p, constraints: [...(p.constraints || []), { id, kind: "align", refs: [clone(reference), clone(target)], view, value: 0 }] };
}

// ---------- offset ----------
export function offset(p, ev, { ids = [], dist, side, copy = false, chain = false } = {}) {
  if (!Number.isFinite(dist) || dist <= 0) fail("RANGE", { param: "dist", range: "> 0" });
  if (!ids.length) fail("NOTHING");
  const prev = p;
  let list = ids.slice();
  if (chain) list = chainOf(p, ids[0]) || ids.slice();
  if (!copy) M.refusePinned(p, list);
  const lines = list.map(id => lineOf(p, id));
  // the side: the picked element's normal toward the side point; along a chain each one keeps the same hand
  const first = lines[0], n0 = G.left(G.unit(G.sub(first.b, first.a))), sign = G.dot(G.sub(side || G.add(first.a, n0), first.a), n0) >= 0 ? 1 : -1;
  const ordered = chain ? orient(lines) : lines.map(L => ({ ...L, flip: false }));
  const k = ordered.findIndex(L => L.e.id === ids[0]), sgn = sign * (k >= 0 && ordered[k].flip ? -1 : 1);
  const moved = ordered.map((L) => {
    const a = L.flip ? L.b : L.a, b = L.flip ? L.a : L.b, n = G.left(G.unit(G.sub(b, a)));
    const s = chain ? sgn : (G.dot(G.sub(side || G.add(a, n), a), n) >= 0 ? 1 : -1);
    return { L, a: G.add(a, G.mul(n, s * dist)), b: G.add(b, G.mul(n, s * dist)), a0: a, b0: b };
  });
  if (chain && moved.length > 1) {
    // the joints kept: each pair of neighbours meets where their offset lines cross
    const closed = G.dist(moved[0].a0, moved.at(-1).b0) < 1, joints = closed ? moved.length : moved.length - 1;
    for (let i = 0; i < joints; i++) { const A = moved[i], B = moved[(i + 1) % moved.length], x = G.lineX(A.a, G.sub(A.b, A.a), B.a, G.sub(B.b, B.a)); if (x) { A.b = x; B.a = x; } }
  }
  const out = [];
  for (const m of moved) {
    let id = m.L.e.id;
    if (copy) { let made; [p, made] = M.copy(p, [id], [0, 0]); id = made[0]; }
    const seg = m.L.flip ? [m.b, m.a] : [m.a, m.b];
    p = m.L.L.set(p, M.element(p, id), seg);
    out.push(id);
  }
  return [M.afterMove(p, prev), out];
}
// walls joined end to end with this one (both ways), as long as each joint meets exactly one other wall of its level
export function chainOf(p, id) {
  const w0 = M.element(p, id); if (!w0 || w0.category !== "wall") return null;
  const walls = M.elementsOf(p, "wall").filter(w => w.values.baseConstraint === w0.values.baseConstraint);
  const near = (q, w) => G.dist(w.geom.a, q) < 1 || G.dist(w.geom.b, q) < 1, other = (q, w) => (G.dist(w.geom.a, q) < 1 ? w.geom.b : w.geom.a);
  const fwd = [], back = [];
  for (const [start, acc] of [[w0.geom.b, fwd], [w0.geom.a, back]]) {
    let end = start, seen = new Set([w0.id, ...fwd.map(w => w.id)]);
    for (let g = 0; g < walls.length; g++) {
      const next = walls.filter(w => !seen.has(w.id) && near(end, w)); if (next.length !== 1) break;
      acc.push(next[0]); seen.add(next[0].id); end = other(end, next[0]);
      if (next[0].id === w0.id) break;
    }
    if (acc === fwd && fwd.length && near(w0.geom.a, fwd.at(-1)) && fwd.length >= 2) return [w0, ...fwd].map(w => w.id);   // closed
  }
  return [...back.reverse(), w0, ...fwd].map(w => w.id);
}
// lines of a chain in order, each with flip so that a -> b runs along the chain
function orient(lines) {
  const out = lines.map(L => ({ ...L, flip: false }));
  if (out.length < 2) return out;
  const n1 = (q) => Math.min(G.dist(q, out[1].a), G.dist(q, out[1].b));
  out[0].flip = n1(out[0].a) < n1(out[0].b);
  for (let i = 1; i < out.length; i++) { const P = out[i - 1], end = P.flip ? P.a : P.b; out[i].flip = G.dist(out[i].b, end) < G.dist(out[i].a, end); }
  return out;
}

// ---------- mirror ----------
function reflector(a, b) {
  const u = G.unit(G.sub(b, a)), ang = Math.atan2(u[1], u[0]) * 180 / Math.PI;
  return { f: (q) => { const r = G.sub(q, a), s = G.dot(r, u); return G.sub(G.add(a, G.mul(u, 2 * s)), r); }, ang };
}
// one element's geometry and values reflected (walls swap their ends so the exterior stays outside; their inserts'
// distances from the start follow; loops keep their turn; rotations r -> 2·axis - r; door/window hands flip)
function reflectEl(p, e, R) {
  const g = e.geom, out = { ...g };
  for (const k of ["a", "b", "at", "point", "c", "elbow", "end"]) if (Array.isArray(g[k])) out[k] = R.f(g[k]);
  if (g.loop) out.loop = g.loop.map(R.f).reverse();
  if (g.loops) out.loops = g.loops.map(l => l.map(R.f).reverse());
  if (g.path) out.path = g.path.map(R.f);
  if (g.pts) out.pts = g.pts.map(R.f);
  if (g.edges) out.edges = g.edges.map(x => ({ ...x, a: R.f(x.b), b: R.f(x.a) })).reverse();
  if (e.category === "wall") { const A = out.a; out.a = out.b; out.b = A; }
  if (g.side === "left" || g.side === "right") out.side = g.side === "left" ? "right" : "left";
  let values = e.values;
  if (values && Number.isFinite(values.rotation)) values = { ...values, rotation: (((2 * R.ang - values.rotation) % 360) + 360) % 360 };
  if (e.category === "door" || e.category === "window") {
    const v = M.valuesOf(p, e); if (M.defOf(M.familyOf(p, e), "flipHand")) values = { ...values, flipHand: !v.flipHand };
  }
  return { ...e, geom: out, values };
}
export function mirror(p, ev, ids, { a, b } = {}, { copy = true } = {}) {
  if (!ids || !ids.length) fail("NOTHING");
  if (!a || !b || G.dist(a, b) < 1e-6) fail("TOO_SHORT");
  const prev = p, R = reflector(a, b);
  let targets = ids.slice();
  if (copy) [p, targets] = M.copy(p, ids, [0, 0]); else M.refusePinned(p, ids);
  const set = new Set(targets);
  // the hosted elements of the mirrored walls go with them: their distance from the (new) start is L - t
  for (const e of p.elements) if (e.geom && e.geom.host && set.has(e.geom.host) && e.geom.t !== undefined) set.add(e.id);
  for (const id of [...set]) {
    const e = M.element(p, id); if (!e || e.category === "level") continue;
    if (e.geom.host && e.geom.t !== undefined) {
      const w = M.element(prev, e.geom.host) || M.element(p, e.geom.host), L = M.wallLength(w);
      p = putEl(p, reflectEl(p, { ...e, geom: { ...e.geom, t: L - e.geom.t } }, R));
      continue;
    }
    if (e.geom.host && !e.geom.view && e.category === "railing") { p = putEl(p, { ...e, geom: { ...e.geom, side: e.geom.side === "left" ? "right" : "left" } }); continue; }
    p = putEl(p, reflectEl(p, e, R));
  }
  return [M.afterMove(p, prev), targets];
}

// ---------- split ----------
// the quoted gap range, 1/16 in to 1 ft, converted to cm (behaviour-map §23)
export const GAP_MIN = 0.15875, GAP_MAX = 30.48;
export function split(p, ev, id, at, { gap = 0 } = {}) {
  if (!(gap === 0 || (gap >= GAP_MIN - 1e-6 && gap <= GAP_MAX + 1e-6))) fail("GAP_RANGE");
  const prev = p, e = el(p, id); M.refusePinned(p, [id]);
  if (e.category === "railing" && e.geom.path && !e.geom.host && e.geom.path.length > 2) return splitPath(p, e, at, gap, prev);
  if (e.category === "wall" && e.geom.bulge) return splitArc(p, e, at, gap, prev);
  const A = lineOf(p, id), L = G.dist(A.a, A.b), u = G.unit(G.sub(A.b, A.a)), s = G.dot(G.sub(at, A.a), u);
  if (s <= gap / 2 + 1 || s >= L - gap / 2 - 1) fail("SPLIT_END");
  const x0 = G.add(A.a, G.mul(u, s - gap / 2)), x1 = G.add(A.a, G.mul(u, s + gap / 2));
  // a wall's inserts go to the part that holds them; one across the point refuses the split
  const guests = e.category === "wall" ? M.hostedBy(p, id).filter(h => h.geom.t !== undefined) : [];
  for (const h of guests) { const w = (M.valuesOf(p, h).width || 0) / 2; if (h.geom.t + w > s - gap / 2 - 1e-6 && h.geom.t - w < s + gap / 2 + 1e-6) fail("SPLIT_THROUGH_INSERT", { list: [h.id] }); }
  let nid; [p, nid] = take(p, "e");
  const twin = { ...clone(e), id: nid }; delete twin.pinned;
  if (twin.values && twin.values.mark) twin.values.mark = "";
  p = { ...p, elements: [...p.elements, twin] };
  // the first part keeps the element's id (and its inserts before the point)
  const later = guests.filter(h => h.geom.t > s);
  p = { ...p, elements: p.elements.map(x => (later.some(h => h.id === x.id) ? { ...x, geom: { ...x.geom, host: nid, t: x.geom.t - (s + gap / 2) } } : x)) };
  p = A.L.set(p, M.element(p, nid), [x1, A.b]);
  p = A.L.set(p, M.element(p, id), [A.a, x0]);
  return [M.afterMove(p, prev), [id, nid]];
}
// (O-T) an arc wall split at the point of its arc nearest `at`: two arcs on the same circle, the gap measured along it
function splitArc(p, e, at, gap, prev) {
  const P = pathOf(e.geom), A = P.arc, L = P.L, s = P.nearest(at).t;
  if (s <= gap / 2 + 1 || s >= L - gap / 2 - 1) fail("SPLIT_END");
  const guests = M.hostedBy(p, e.id).filter(h => h.geom.t !== undefined);
  for (const h of guests) { const w = (M.valuesOf(p, h).width || 0) / 2; if (h.geom.t + w > s - gap / 2 - 1e-6 && h.geom.t - w < s + gap / 2 + 1e-6) fail("SPLIT_THROUGH_INSERT", { list: [h.id] }); }
  const x0 = P.at(s - gap / 2), x1 = P.at(s + gap / 2), sag = (len) => Math.sign(e.geom.bulge) * A.R * (1 - Math.cos(len / A.R / 2));
  let nid; [p, nid] = take(p, "e");
  const twin = { ...clone(e), id: nid }; delete twin.pinned;
  p = { ...p, elements: [...p.elements, twin] };
  const later = guests.filter(h => h.geom.t > s);
  p = { ...p, elements: p.elements.map(x => (later.some(h => h.id === x.id) ? { ...x, geom: { ...x.geom, host: nid, t: x.geom.t - (s + gap / 2) } } : x)) };
  p = M.reshape(p, nid, { a: x1, b: e.geom.b, bulge: sag(L - s - gap / 2) });
  p = M.reshape(p, e.id, { a: e.geom.a, b: x0, bulge: sag(s - gap / 2) });
  return [M.afterMove(p, prev), [e.id, nid]];
}
function splitPath(p, e, at, gap, prev) {
  const P = e.geom.path; let best = null;
  for (let i = 0; i + 1 < P.length; i++) { const d = G.segDist(at, P[i], P[i + 1]); if (!best || d < best.d) best = { i, d }; }
  const a = P[best.i], b = P[best.i + 1], u = G.unit(G.sub(b, a)), s = G.dot(G.sub(at, a), u), L = G.dist(a, b);
  if (s <= gap / 2 || s >= L - gap / 2) fail("SPLIT_END");
  const x0 = G.add(a, G.mul(u, s - gap / 2)), x1 = G.add(a, G.mul(u, s + gap / 2));
  let nid; [p, nid] = take(p, "e");
  const twin = { ...clone(e), id: nid, geom: { ...clone(e.geom), path: [x1, ...P.slice(best.i + 1)] } }; delete twin.pinned;
  p = { ...p, elements: [...p.elements, twin] };
  p = M.reshape(p, e.id, { path: [...P.slice(0, best.i + 1), x0] });
  return [M.afterMove(p, prev), [e.id, nid]];
}

// ---------- arrays ----------
// count: the members including the original (our rule; behaviour-map §23 UNVERIFIED); second: the vector or angle is
// one step; last: the whole span over count - 1 steps. The copies are not grouped (groups OUT).
export function array(p, ev, ids, o = {}) {
  if (!ids || !ids.length) fail("NOTHING");
  const n = o.count; if (!Number.isInteger(n) || n < 2 || n > 200) fail("COUNT");
  const prev = p, steps = o.moveTo === "last" ? n - 1 : 1, made = [];
  if (o.kind === "linear") {
    if (!Array.isArray(o.vector) || Math.hypot(o.vector[0], o.vector[1]) < 1e-6) fail("TOO_SHORT");
    const step = G.mul(o.vector, 1 / steps);
    for (let k = 1; k < n; k++) { let got; [p, got] = M.copy(p, ids, G.mul(step, k)); made.push(...got); }
  } else if (o.kind === "radial") {
    if (!Array.isArray(o.center) || !Number.isFinite(o.angle) || Math.abs(o.angle) < 1e-6) fail("RANGE", { param: "angle", range: "≠ 0" });
    // our rules: with Last, a whole turn is shared by count steps (the last member does not land on the first);
    // a step that brings a member back onto the original is refused (ARRAY_OVERLAP)
    const full = Math.abs(Math.abs(o.angle) - 360) < 1e-6, step = o.angle / (o.moveTo === "last" && full ? n : steps);
    for (let k = 1; k < n; k++) { const a = ((step * k) % 360 + 360) % 360; if (a < 1e-6 || 360 - a < 1e-6) fail("ARRAY_OVERLAP"); }
    for (let k = 1; k < n; k++) { let got; [p, got] = M.copy(p, ids, [0, 0]); p = M.rotate(p, got, o.center, step * k); made.push(...got); }
  } else fail("KIND", { param: "kind" });
  return [M.afterMove(p, prev), made];
}

// ---------- scale ----------
export const SCALABLE = new Set(["wall", "separation", "detailline"]);
export function scale(p, ev, ids, origin, factor) {
  if (!ids || !ids.length) fail("NOTHING");
  if (!(Number.isFinite(factor) && factor > 0)) fail("SCALE_FACTOR");
  const list = ids.map(id => el(p, id));
  if (list.some(e => !SCALABLE.has(e.category) || (e.category === "detailline" && !e.geom.a))) fail("SCALE_KIND");
  const bases = new Set(list.filter(e => e.category === "wall").map(e => e.values.baseConstraint)); if (bases.size > 1) fail("SCALE_LEVELS");
  M.refusePinned(p, ids);
  const prev = p, f = (q) => G.add(origin, G.mul(G.sub(q, origin), factor));
  for (const e of list) {
    const cur = M.element(p, e.id);
    if (e.category === "wall") {
      // the inserts keep their place along the scaled wall
      p = { ...p, elements: p.elements.map(x => (x.geom && x.geom.host === e.id && x.geom.t !== undefined ? { ...x, geom: { ...x.geom, t: x.geom.t * factor } } : x)) };
      p = M.reshape(p, e.id, { a: f(cur.geom.a), b: f(cur.geom.b), ...(cur.geom.bulge ? { bulge: cur.geom.bulge * factor } : {}) });
    } else if (linearOf(cur)) p = linearOf(cur).set(p, cur, [f(cur.geom.a), f(cur.geom.b)]);
    else p = putEl(p, { ...cur, geom: { ...cur.geom, a: f(cur.geom.a), b: f(cur.geom.b) } });
  }
  return M.afterMove(p, prev);
}

// ---------- pins ----------
export function pin(p, ids) { for (const id of ids) el(p, id); return { ...p, elements: p.elements.map(e => (ids.includes(e.id) && e.category !== "level" ? { ...e, pinned: true } : e)) }; }
export function unpin(p, ids) { for (const id of ids) el(p, id); return { ...p, elements: p.elements.map(e => { if (!ids.includes(e.id) || !e.pinned) return e; const c = { ...e }; delete c.pinned; return c; }) }; }

// ---------- the clipboard and paste aligned ----------
// a JSON copy of the elements (with what they host), their source level and view
export function clip(p, ids, viewId) {
  if (!ids || !ids.length) fail("NOTHING");
  if (ids.some(id => M.SHEET_PARTS.has(M.element(p, id)?.category))) fail("SHEET_PART_COPY");   // (review P2)
  const set = new Set(ids);
  for (const e of p.elements) if (e.geom && e.geom.host && set.has(e.geom.host) && !e.geom.view) set.add(e.id);
  const els = p.elements.filter(e => set.has(e.id) && e.category !== "level");
  const v = viewId ? VM.view(p, viewId) : null, eff = v ? effective(p, viewId) : null;
  const lvl = sourceLevel(p, els) ?? (eff && eff.level) ?? M.levels(p)[0].id;
  return { elements: clone(els), level: lvl, levelZ: M.elevationOf(p, lvl), view: viewId || null, drawAs: eff ? eff.drawAs : null, roots: ids.filter(id => set.has(id)) };
}
const BASE_KEYS = ["baseConstraint", "baseLevel", "level"];
function sourceLevel(p, els) {
  for (const e of els) for (const k of BASE_KEYS) if (e.values && e.values[k] && M.element(p, e.values[k])?.category === "level") return e.values[k];
  return null;
}
const levelAt = (p, z) => M.levels(p).find(l => Math.abs(l.values.elevation - z) < 0.5) || null;
// new copies of clipboard elements, with new ids, hosts and attachments mapped among them, room numbers, grid names
// and marks made free (as M.copy)
function insertCopies(p, list, map) {
  list = list.filter(e => !M.SHEET_PARTS.has(e.category));   // (a clipboard made before P2b's rule: review P2)
  const ids = new Map();
  for (const e of list) { let nid; [p, nid] = take(p, "e"); ids.set(e.id, nid); }
  const rooms = new Set(M.elementsOf(p, "room").map(r => String(r.values.number))), out = [];
  for (const e of list) {
    let x = { ...clone(e), id: ids.get(e.id) }; delete x.pinned;
    if (x.geom.host) { if (ids.has(x.geom.host)) x.geom.host = ids.get(x.geom.host); else if (!x.geom.view) continue; }
    for (const k of ["attachTop", "attachBase"]) if (x.geom[k]) { if (ids.has(x.geom[k])) x.geom[k] = ids.get(x.geom[k]); else delete x.geom[k]; }
    if (x.geom.attachTopAlso) { const keep = x.geom.attachTopAlso.filter(h => ids.has(h)).map(h => ids.get(h)); if (!x.geom.attachTop && keep.length) x.geom.attachTop = keep.shift(); if (keep.length) x.geom.attachTopAlso = keep; else delete x.geom.attachTopAlso; }
    if (x.category === "room") { let n = String(x.values.number); n = /\d$/.test(n) ? n : n + "1"; while (rooms.has(n)) n = M.nextName(n); rooms.add(n); x.values.number = n; }
    // (a pasted door or window takes the next number, as M.copy does, review P10; other marks are emptied; a pasted
    // dimension carries no constraint, review P5)
    if ((x.category === "door" || x.category === "window") && x.values && x.values.mark !== undefined) x.values.mark = M.nextMark(p, x.category, out.filter(m => m.category === x.category).map(m => m.values.mark));
    else if (x.values && x.values.mark) x.values.mark = "";
    if (x.category === "dimension") x.geom = M.unlockedDim(x.geom);
    x = map(x);
    if (x) out.push(x);
  }
  // (a hosted element whose host was dropped goes too)
  const kept = new Set(out.map(x => x.id));
  const final = out.filter(x => !x.geom.host || x.geom.view || kept.has(x.geom.host));
  return [{ ...p, elements: [...p.elements, ...final] }, final.map(x => x.id)];
}
// level parameters moved by dz: the source level becomes the target; another level becomes the one at the same
// height difference, else (a top) the element is unconnected with the same height
function shiftLevels(p, x, src, target, dz) {
  const fam = M.familyOf(p, x); if (!fam) return x;
  const v = { ...x.values };
  for (const d of fam.params) {
    if (d.kind !== "level" || !v[d.key]) continue;
    if (v[d.key] === src) { v[d.key] = target; continue; }
    const z = M.elevationOf(p, v[d.key]), to = levelAt(p, z + dz);
    if (to) { v[d.key] = to.id; continue; }
    if (x.category === "wall" && d.key === "topConstraint") { v.unconnectedHeight = z + (v.topOffset || 0) - (M.elevationOf(p, src) + (v.baseOffset || 0)); v.topConstraint = null; v.topOffset = 0; }
    else if (d.key === "topLevel" && "topOffset" in (M.valuesOf(p, x) || {})) { v.topOffset = (v.topOffset || 0) + z - M.elevationOf(p, src); v[d.key] = target; }
    else if (d.key === "upperLimit") { v.limitOffset = (v.limitOffset || 0) + z - M.elevationOf(p, src); v[d.key] = target; }
    else return null;   // (a stair whose top level has no counterpart: not pasted)
  }
  return { ...x, values: v };
}
export function pasteAligned(p, ev, cb, o = {}) {
  if (!cb || !cb.elements || !cb.elements.length) fail("NOTHING");
  const viewEls = cb.elements.filter(isView), modelEls = cb.elements.filter(e => !isView(e));
  const prev = p;
  if (o.mode === "levels" || o.mode === "pickedLevel") {
    if (viewEls.length) fail("VIEW_SPECIFIC");
    const levels = o.mode === "levels" ? o.levels || [] : [o.level];
    const out = [];
    for (const L of levels) {
      if (M.element(p, L)?.category !== "level") fail("NO_LEVEL", { id: L });
      const dz = M.elevationOf(p, L) - cb.levelZ;
      const list = modelEls.filter(e => e.category !== "grid");
      let got; [p, got] = insertCopies(p, list, (x) => shiftLevels(p, x, cb.level, L, dz));
      out.push(...got);
    }
    return [M.afterMove(p, prev), out, { dropped: 0 }];
  }
  if (o.mode === "same") { let got; [p, got] = insertCopies(p, cb.elements.filter(e => !isView(e) || VM.view(p, e.geom.view)), (x) => x); return [M.afterMove(p, prev), got, { dropped: 0 }]; }
  if (o.mode === "current" || o.mode === "views") {
    if (modelEls.length) fail("MODEL_ELEMENTS");
    const targets = o.mode === "current" ? [o.view] : o.views || [];
    const out = []; let dropped = 0;
    for (const vid of targets) {
      const v = VM.view(p, vid); if (!v) fail("NO_VIEW", { id: vid });
      if (!VM.canAnnotate(v)) fail("CANNOT_ANNOTATE", { id: vid });
      const eff = effective(p, vid);
      if (cb.drawAs && eff.drawAs !== cb.drawAs) fail("VIEW_KIND", { kind: v.kind });
      const host = VM.annotHost(p, vid);
      let got; [p, got] = insertCopies(p, viewEls, (x) => {
        if (x.category === "tag") { const h = M.element(p, x.geom.host); if (!h || !visibility(p, ev, eff, h).visible) { dropped++; return null; } }
        return { ...x, geom: { ...x.geom, view: host } };
      });
      out.push(...got);
    }
    return [p, out, { dropped }];
  }
  fail("KIND", { param: "mode" });
}
export { ANNOTATION };
