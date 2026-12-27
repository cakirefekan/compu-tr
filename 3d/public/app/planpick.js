// 3d.compu.tr: a plan read with the pointer, as plain geometry (world x, y, in cm; no three.js, no page):
// where on a wall an opening goes and how far it is from what stands beside it, how a door's leaf and swing
// are drawn, and what lies under a point of a cut plan. editor.js gives the outlines and draws the answers.
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]], dot = (a, b) => a[0] * b[0] + a[1] * b[1];
const unit = (d) => { const l = Math.hypot(d[0], d[1]) || 1; return [d[0] / l, d[1] / l]; };
const left = (u) => [-u[1], u[0]];

export function inRing(q, r) {
  let on = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const a = r[i], b = r[j];
    if ((a[1] > q[1]) !== (b[1] > q[1]) && q[0] < ((b[0] - a[0]) * (q[1] - a[1])) / (b[1] - a[1]) + a[0]) on = !on;
  }
  return on;
}
export function ringDist(q, r) {
  let best = Infinity;
  for (let i = 0; i < r.length; i++) {
    const a = r[i], d = sub(r[(i + 1) % r.length], a), l2 = dot(d, d), t = l2 ? Math.max(0, Math.min(1, dot(sub(q, a), d) / l2)) : 0;
    best = Math.min(best, Math.hypot(a[0] + d[0] * t - q[0], a[1] + d[1] * t - q[1]));
  }
  return best;
}

// ---------- a wall's straight runs ----------
// wall: {path, closed, left, right} (how far it reaches either side of its path) -> its runs: from a along u,
// the wall's ends at 0 and len; lo, hi: where both of its faces run (at a bend the inner face starts later)
export function runsOf(wall) {
  const p = wall.path, n = p.length, last = wall.closed && n > 2 ? n : n - 1, us = [], out = [];
  for (let i = 0; i < last; i++) us.push(unit(sub(p[(i + 1) % n], p[i])));
  // how far along u the face d to the left of the path meets the bend between two directions
  const bend = (u0, u1, u, d) => { const a = left(u0), b = left(u1), k = 1 + dot(a, b); return k < 1e-6 ? 0 : (d * dot([a[0] + b[0], a[1] + b[1]], u)) / k; };
  for (let i = 0; i < last; i++) {
    const a = p[i], b = p[(i + 1) % n], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 1e-6) continue;
    const u = us[i], before = wall.closed ? us[(i + last - 1) % last] : us[i - 1], after = wall.closed ? us[(i + 1) % last] : us[i + 1], faces = [wall.left, -wall.right];
    out.push({ a, u, n: left(u), len, left: wall.left, right: wall.right,
      lo: before ? Math.max(...faces.map(d => bend(before, u, u, d))) : 0, hi: len + (after ? Math.min(...faces.map(d => bend(u, after, u, d))) : 0) });
  }
  return out;
}
// a point as (t along the run, s to its left)
export const onRun = (r, q) => [dot(sub(q, r.a), r.u), dot(sub(q, r.a), r.n)];
export const atRun = (r, t, s) => [r.a[0] + r.u[0] * t + r.n[0] * s, r.a[1] + r.u[1] * t + r.n[1] * s];
// The run under q, or the nearest within reach: {wall, run, t, side} (side 1: q is on its left half, -1: on
// its right). Where two walls meet both hold q: the one with room there for an opening comes first, then the
// one whose middle line is nearer.
export function runUnder(walls, q, reach = 0) {
  let best = null;
  for (const wall of walls) for (const run of runsOf(wall)) {
    const [t, s] = onRun(run, q), d = Math.hypot(Math.max(0, s - run.left, -run.right - s), Math.max(0, Math.min(0, run.lo) - t, t - Math.max(run.len, run.hi)));
    if (d > reach + 1e-9) continue;
    const mid = (run.left - run.right) / 2, rank = [d, Math.max(0, run.lo - t, t - run.hi), Math.abs(s - mid)];
    const k = best ? rank.findIndex((x, i) => Math.abs(x - best.rank[i]) > 1e-6) : 0;
    if (k >= 0 && rank[k] < (best ? best.rank[k] : Infinity)) best = { wall, run, t, side: s >= mid ? 1 : -1, rank };
  }
  return best;
}

// ---------- a piece of furniture against a wall ----------
// Its back (the side at +y, half deep from its middle) goes to the wall's face when the point is near that face:
// within reach of where its middle would then stand. turn: the turn the reader gave it (deg), kept: then only a
// face it already has its back to counts; null: it is turned to the face. skin: what lies on the wall (plaster).
// -> {p, rot} or null
export function toWall(walls, q, half, { turn = null, reach = 40, skin = 0 } = {}) {
  let best = null;
  for (const w of walls) for (const run of runsOf(w)) for (const side of [1, -1]) {
    const face = (side > 0 ? run.left : run.right) + skin, [t, s] = onRun(run, q), out = s * side - face;
    if (t < run.lo - 1 || t > run.hi + 1 || out < -face || out > half + reach) continue;
    const rot = ((Math.atan2(run.n[0] * side, -run.n[1] * side) * 180 / Math.PI) % 360 + 360) % 360;
    if (turn != null && Math.abs(((rot - turn) % 360 + 540) % 360 - 180) > 1) continue;
    const d = Math.abs(out);
    if (!best || d < best.d - 1e-6) best = { d, p: atRun(run, t, side * (face + half)), rot };
  }
  return best && { p: best.p, rot: best.rot };
}

// ---------- what stands along a run ----------
// the part of an outline that lies in the wall (or against it, within near), as an interval along the run; null: none
export function spanOf(run, ring, near = 0) {
  let r = ring.map(q => onRun(run, q));
  for (const [sgn, lim] of [[1, run.left + near], [-1, run.right + near]]) {
    const out = [];
    r.forEach((a, i) => {
      const b = r[(i + 1) % r.length], ia = sgn * a[1] <= lim + 1e-9, ib = sgn * b[1] <= lim + 1e-9;
      if (ia) out.push(a);
      if (ia !== ib) { const k = (lim - sgn * a[1]) / (sgn * (b[1] - a[1])); out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); }
    });
    r = out;
    if (!r.length) return null;
  }
  const ts = r.map(q => q[0]), a = Math.min(...ts), b = Math.max(...ts);
  return b - a < 1e-6 || b <= run.lo + 1e-6 || a >= run.hi - 1e-6 ? null : [a, b];
}
// An opening half as wide as hw with its middle at t: spans [{a, b, pier?}] are taken; beside one with a pier
// (a column) the opening stands right against it or leaves that much wall (a thinner sliver cannot be laid).
const free = (run, spans, t, hw) => t - hw >= run.lo - 1e-6 && t + hw <= run.hi + 1e-6
  && spans.every(s => { const gap = Math.max(s.a - (t + hw), t - hw - s.b); return Math.abs(gap) <= 0.5 || gap >= (s.pier || 0) - 1e-6; });
// the free place nearest to t (null: none on this run)
export function slide(run, spans, t, hw) {
  if (free(run, spans, t, hw)) return t;
  const cand = [run.lo + hw, run.hi - hw];
  for (const s of spans) for (const p of [0, s.pier || 0]) cand.push(s.a - hw - p, s.b + hw + p);
  return cand.filter(x => free(run, spans, x, hw)).sort((x, y) => Math.abs(x - t) - Math.abs(y - t))[0] ?? null;
}
// the distances to what is next on either side: {a, b} back and forward along the run, from, to where they are measured to
export function gaps(run, spans, t, hw) {
  let from = run.lo, to = run.hi;
  for (const s of spans) { if (s.b <= t - hw + 0.5) from = Math.max(from, s.b); else if (s.a >= t + hw - 0.5) to = Math.min(to, s.a); }
  return { a: Math.max(0, t - hw - from), b: Math.max(0, to - t - hw), from, to };
}
// Where the pointer (at t) puts the opening. step: the nearer distance goes in whole steps of it (0: free).
// want: {side: "a" | "b" | null (the nearer), d}: that far from that side, exactly. side: the one measured from.
// -> {t, moved, a, b, from, to, near} or {err: "short" (longer than the wall) | "room" (nowhere free) | "typed" (not there)}
export function slotAt(run, spans, t, hw, { step = 0, want = null, side = null } = {}) {
  if (run.hi - run.lo < 2 * hw - 1e-6) return { err: "short" };
  const t0 = slide(run, spans, t, hw);
  if (t0 == null) return { err: "room" };
  let g = gaps(run, spans, t0, hw), near = side || (g.a <= g.b ? "a" : "b"), at = t0;
  const from = (side, d) => side === "a" ? g.from + d + hw : g.to - d - hw;
  if (want) {
    near = want.side || near; at = from(near, want.d);
    if (!free(run, spans, at, hw) || at - hw < g.from - 1e-6 || at + hw > g.to + 1e-6) return { err: "typed", near };
  } else if (step > 0) {
    const s = from(near, Math.round(g[near] / step) * step);
    if (free(run, spans, s, hw)) at = s;
  }
  g = gaps(run, spans, at, hw);
  return { t: at, moved: want ? 0 : t0 - t, ...g, near };
}

// ---------- symbols ----------
// A door as a plan draws it, in its own frame (x along the wall, y across it, "in" the side of +y): each leaf
// open and its swing, or a sliding leaf beside the wall -> polylines. D: the wall's thickness.
export function doorLines(p, D) {
  const w = p.width, t = p.frame, fd = D + 2 * (p.finish ?? 3), s = p.swing === "out" ? -1 : 1, hx = p.hinge === "right" ? -1 : 1, out = [];
  if (p.leaf === "sliding") { const y = D / 2 + 4, x0 = hx < 0 ? w / 2 - 2 : -w / 2 - w - 2, x1 = x0 + w + 4; return [[[x0, y], [x1, y], [x1, y + 4], [x0, y + 4], [x0, y]]]; }
  const leaves = p.leaf === "double" ? [[-1, (w - 2 * t) / 2], [1, (w - 2 * t) / 2]] : [[-hx, w - 2 * t]];
  for (const [side, lw] of leaves) {
    const H = [side * (w / 2 - t), (s * fd) / 2], arc = [];
    out.push([H, [H[0], H[1] + s * lw]]);
    // from the leaf shut (pointing at the other jamb) to the leaf open, the short way round
    const a0 = side < 0 ? 0 : Math.PI, a1 = s > 0 ? Math.PI / 2 : side < 0 ? -Math.PI / 2 : 1.5 * Math.PI;
    for (let i = 0; i <= 14; i++) { const a = a0 + ((a1 - a0) * i) / 14; arc.push([H[0] + lw * Math.cos(a), H[1] + lw * Math.sin(a)]); }
    out.push(arc);
  }
  return out;
}
// is q in what a plan cuts of a thing: rings as [[outer, ...holes]], a hole (a flue, a hollow wall) is not it
export const inCut = (q, rings) => rings.some(([o, ...hs]) => inRing(q, o) && !hs.some(h => inRing(q, h)));

// ---------- labels that do not lie on each other ----------
// tags: {x, y (its middle), area, full: {w, h}, short: {w, h}, room: {w, h} | null (what it may fill)}, in pixels
// -> for each "full", "short" (the name alone) or "" (hidden); the room with the bigger area has its say first
export function fitTags(tags) {
  const put = [], out = tags.map(() => "");
  for (const i of tags.map((_, i) => i).sort((a, b) => tags[b].area - tags[a].area)) {
    const t = tags[i];
    for (const how of ["full", "short"]) {
      const { w, h } = t[how];
      if (t.room && (w > t.room.w + 8 || h > t.room.h + 8)) continue;
      if (put.some(p => Math.abs(p.x - t.x) < (p.w + w) / 2 && Math.abs(p.y - t.y) < (p.h + h) / 2)) continue;
      put.push({ x: t.x, y: t.y, w, h }); out[i] = how; break;
    }
  }
  return out;
}
