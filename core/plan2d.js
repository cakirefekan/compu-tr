// compu.tr core: plan geometry, the bridge from a 2D drawing to walls, slabs and rooms. An architect
// draws or imports lines (the outline of a house, partition lines, or walls as double lines the way
// AutoCAD plans are drawn), selects them and asks for walls, a slab or a room; and the 2D drafting
// kit's offset, extend, trim and fillet. Everything is in the plan (x, y), centimetres; a point is
// [x, y], a polyline {pts: [[x, y], ...], closed}, a segment {a: [x, y], b: [x, y]}. Wall paths come
// out as centre lines (justify "axis", recipes.js), in world x, y, ready for recipes.trimJoins.
// Every function is pure (its input stays as it was), never throws, and returns [] (or null where one
// thing is asked for) when there is nothing to make.

const EPS = 1e-9;
const DEG = Math.PI / 180;

// ---------- small plane geometry ----------
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const mul = (a, s) => [a[0] * s, a[1] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
const cross = (a, b) => a[0] * b[1] - a[1] * b[0];
const len = (a) => Math.hypot(a[0], a[1]);
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const unit = (a) => { const l = len(a); return l > EPS ? [a[0] / l, a[1] / l] : [0, 0]; };
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const left = (d) => [-d[1], d[0]];
const isPt = (p) => Array.isArray(p) && p.length >= 2 && Number.isFinite(p[0]) && Number.isFinite(p[1]);
const pt = (p) => [+p[0], +p[1]];
const num = (x, d) => (Number.isFinite(x) ? x : d);

// twice the signed area: > 0 for a counter-clockwise polygon
const area2 = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0);
export const signedArea = (p) => (Array.isArray(p) && p.length > 2 ? area2(p) / 2 : 0);
export const ccw = (p) => (area2(p) < 0 ? p.map(pt).reverse() : p.map(pt));

// the foot of the perpendicular from p on the (infinite) line through a and b
export function perpFoot(p, a, b) {
  if (!isPt(p) || !isPt(a) || !isPt(b)) return null;
  const d = sub(b, a), L2 = dot(d, d);
  if (L2 < EPS) return pt(a);
  return add(a, mul(d, dot(sub(p, a), d) / L2));
}
// where the infinite lines a1-a2 and b1-b2 cross, or null when they are parallel (or a line is a point)
export function lineX(a1, a2, b1, b2) {
  if (![a1, a2, b1, b2].every(isPt)) return null;
  const r = sub(a2, a1), s = sub(b2, b1), den = cross(r, s);
  if (Math.abs(den) <= 1e-12 * len(r) * len(s) || len(r) < EPS || len(s) < EPS) return null;
  return add(a1, mul(r, cross(sub(b1, a1), s) / den));
}
// where segments a1-a2 and b1-b2 cross: {p, t, u} (t along a, u along b, both in 0..1), or null
export function segX(a1, a2, b1, b2, eps = 1e-9) {
  if (![a1, a2, b1, b2].every(isPt)) return null;
  const r = sub(a2, a1), s = sub(b2, b1), den = cross(r, s);
  if (Math.abs(den) <= 1e-12 * len(r) * len(s) || len(r) < EPS || len(s) < EPS) return null;
  const q = sub(b1, a1), t = cross(q, s) / den, u = cross(q, r) / den;
  if (t < -eps || t > 1 + eps || u < -eps || u > 1 + eps) return null;
  return { p: add(a1, mul(r, t)), t, u };
}
// the distance from p to the segment a-b
export function pointSegDist(p, a, b) {
  const d = sub(b, a), L2 = dot(d, d);
  const t = L2 > EPS ? Math.max(0, Math.min(1, dot(sub(p, a), d) / L2)) : 0;
  return dist(p, add(a, mul(d, t)));
}
function inside(p, poly) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}
const nearPoly = (p, poly, tol) => inside(p, poly) || poly.some((a, i) => pointSegDist(p, a, poly[(i + 1) % poly.length]) <= tol);

// ---------- input ----------
// anything that reads as lines: {pts, closed}, a bare list of points, or a segment {a, b}
function asPoly(x) {
  if (!x) return null;
  if (Array.isArray(x)) return x.every(isPt) ? { pts: x.map(pt), closed: false } : null;
  if (Array.isArray(x.pts)) return { pts: x.pts.filter(isPt).map(pt), closed: !!x.closed };
  if (Array.isArray(x.path)) return { pts: x.path.filter(isPt).map(pt), closed: !!x.closed };
  if (isPt(x.a) && isPt(x.b)) return { pts: [pt(x.a), pt(x.b)], closed: false };
  return null;
}
const asPolys = (list) => (Array.isArray(list) ? list.map(asPoly).filter(Boolean) : []);
function asSeg(s) {
  if (!s) return null;
  if (isPt(s.a) && isPt(s.b)) return { a: pt(s.a), b: pt(s.b) };
  if (Array.isArray(s) && s.length >= 2 && isPt(s[0]) && isPt(s[1])) return { a: pt(s[0]), b: pt(s[1]) };
  return null;
}
// cutters / targets: segments, or every piece of polylines
function asSegs(list) {
  const out = [];
  for (const x of Array.isArray(list) ? list : []) {
    const s = asSeg(x);
    if (s) { out.push(s); continue; }
    const p = asPoly(x);
    if (!p) continue;
    const n = p.pts.length, m = p.closed && n > 2 ? n : n - 1;
    for (let i = 0; i < m; i++) out.push({ a: p.pts[i], b: p.pts[(i + 1) % n] });
  }
  return out.filter(s => dist(s.a, s.b) > EPS);
}

// ---------- tidying ----------
// points closer than eps to the one before go (and the last, on a loop, if it is the first again)
function dedupe(p, closed, eps) {
  const out = [];
  for (const q of p) if (!out.length || dist(out.at(-1), q) > eps) out.push(q);
  if (closed) while (out.length > 1 && dist(out[0], out.at(-1)) <= eps) out.pop();
  return out;
}
// points where the line goes on straight (turning less than maxTurn) go
function straighten(p, closed, maxTurn = 0.5 * DEG) {
  const c = Math.cos(maxTurn);
  let out = p.slice();
  for (let pass = 0; pass < 2; pass++) {
    const kept = [];
    for (let i = 0; i < out.length; i++) {
      const isEnd = !closed && (i === 0 || i === out.length - 1);
      if (isEnd) { kept.push(out[i]); continue; }
      const a = kept.length ? kept.at(-1) : out[(i - 1 + out.length) % out.length], b = out[i], nx = out[(i + 1) % out.length];
      const u = unit(sub(b, a)), v = unit(sub(nx, b));
      if (len(u) && len(v) && dot(u, v) > c) continue;
      kept.push(b);
    }
    out = kept;
    if (!closed || out.length < 3) break;
    // on a loop the first point is looked at again with its real neighbours (rotate by one)
    out = [...out.slice(1), out[0]];
  }
  return out;
}

// ---------- 1. chains ----------
// merge open lines whose ends meet within tol, as long as they go: at a point where only two lines
// meet first, then at the junctions (three or more), there preferring the line that closes a loop,
// then the one that goes on straightest
function mergeOpen(items, tol, strict) {
  const cell = Math.max(tol, 1e-6), grid = new Map(), ends = [];
  const key = (x, y) => x + "," + y;
  items.forEach((p, i) => [false, true].forEach(last => {
    const q = last ? p.at(-1) : p[0], e = { i, last, p: q };
    ends.push(e);
    const k = key(Math.floor(q[0] / cell), Math.floor(q[1] / cell));
    if (!grid.has(k)) grid.set(k, []);
    grid.get(k).push(e);
  }));
  const near = (q) => {
    const gx = Math.floor(q[0] / cell), gy = Math.floor(q[1] / cell), out = [];
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++)
      for (const e of grid.get(key(gx + dx, gy + dy)) || []) if (dist(e.p, q) <= tol) out.push(e);
    return out;
  };
  const used = new Array(items.length).fill(false), out = [];
  for (let i = 0; i < items.length; i++) {
    if (used[i]) continue;
    used[i] = true;
    let pts = items[i].slice();
    for (const atTail of [true, false]) {
      if (!atTail) pts.reverse();
      for (let guard = 0; guard < items.length; guard++) {
        const tail = pts.at(-1), head = pts[0];
        if (pts.length > 2 && dist(tail, head) <= tol) break;
        const all = near(tail);
        if (strict && all.length !== 2) break;
        const cands = all.filter(e => !used[e.i]);
        if (!cands.length) break;
        const dirT = unit(sub(tail, pts.at(-2)));
        const score = (e) => {
          const q = items[e.i], far = e.last ? q[0] : q.at(-1), next = e.last ? q.at(-2) : q[1];
          if (dist(far, head) <= tol) return -10; // closes the loop
          return -dot(dirT, unit(sub(next, e.p)));
        };
        cands.sort((x, y) => score(x) - score(y));
        const c = cands[0];
        used[c.i] = true;
        const q = c.last ? items[c.i].slice().reverse() : items[c.i].slice();
        pts.push(...q.slice(1));
      }
      if (!atTail) pts.reverse();
    }
    out.push(pts);
  }
  return out;
}
// lines (polylines, point lists or segments) -> [{pts, closed}]: lines whose ends meet within tol
// joined into chains, a chain whose ends meet closed, repeated points, pieces of no length and points
// on a straight run (turning less than half a degree) dropped
export function chains(segs, tol = 1) {
  tol = num(tol, 1) > 0 ? num(tol, 1) : 1e-6;
  const eps = Math.min(0.01, tol / 10), closed = [], open = [];
  for (const p of asPolys(segs)) {
    const q = dedupe(p.pts, p.closed, eps);
    if (q.length < 2) continue;
    if (p.closed && q.length > 2) closed.push(q);
    else open.push(q);
  }
  let merged = mergeOpen(open, tol, true);
  merged = mergeOpen(merged, tol, false);
  for (const q of merged) {
    if (q.length > 3 && dist(q[0], q.at(-1)) <= tol) {
      const ring = q.slice(0, -1);
      if (Math.abs(area2(ring)) > tol * tol) closed.push(ring);
    }
  }
  const out = [];
  for (const q of closed) {
    const s = straighten(dedupe(q, true, eps), true);
    if (s.length > 2) out.push({ pts: s, closed: true });
    else if (s.length === 2) out.push({ pts: s, closed: false });
  }
  for (const q of merged) {
    if (q.length > 3 && dist(q[0], q.at(-1)) <= tol && Math.abs(area2(q.slice(0, -1))) > tol * tol) continue;
    const s = straighten(dedupe(q, false, eps), false);
    if (s.length > 1 && (s.length > 2 || dist(s[0], s[1]) > eps)) out.push({ pts: s, closed: false });
  }
  return out;
}

// ---------- 5. drafting: offset ----------
// a parallel copy at distance d: open, d > 0 to the left of travel; closed, d > 0 outwards (whichever
// way the loop was drawn; the copy keeps its order). Mitred bends; where a mitre would reach more than
// 4 |d| from its corner (an outside corner sharper than about 29 degrees, or a line turning back) it
// is bevelled with two points. Large inward offsets of a loop can cross themselves (not cleaned).
export function offset(pts, d, closed = false) {
  const p0 = asPoly(pts);
  d = num(d, 0);
  if (!p0) return [];
  const p = dedupe(p0.pts, !!closed, 1e-9);
  if (p.length < 2 || (closed && p.length < 3)) return closed && p.length === 2 ? offset(p, d, false) : [];
  const s = closed ? (area2(p) >= 0 ? -d : d) : d;
  if (!s) return p.map(pt);
  const n = p.length, out = [];
  for (let i = 0; i < n; i++) {
    const prev = closed ? p[(i - 1 + n) % n] : i > 0 ? p[i - 1] : null;
    const next = closed ? p[(i + 1) % n] : i < n - 1 ? p[i + 1] : null;
    if (!prev || !next) { const nn = left(unit(prev ? sub(p[i], prev) : sub(next, p[i]))); out.push(add(p[i], mul(nn, s))); continue; }
    const d1 = unit(sub(p[i], prev)), d2 = unit(sub(next, p[i])), n1 = left(d1), n2 = left(d2);
    const k = 1 + dot(n1, n2), turn = cross(d1, d2);
    // the offset side is the inner side of this bend when it turns towards it: the mitre point is right
    const innerSide = (turn > 1e-12 && s > 0) || (turn < -1e-12 && s < 0);
    const m = k > 1e-9 ? [(n1[0] + n2[0]) / k, (n1[1] + n2[1]) / k] : null;
    if (m && (innerSide || len(m) <= 4)) out.push(add(p[i], mul(m, s)));
    else out.push(add(p[i], mul(n1, s)), add(p[i], mul(n2, s)));
  }
  return out;
}

// ---------- 2. walls from single lines ----------
// lines -> [{path, closed, thickness, justify: "axis", face}]: path is the wall's centre line in world
// x, y, face the line as drawn (tidied; a loop counter-clockwise). side "inside": the line is the
// wall's outer face (a loop's wall grows inwards; an open line's towards the drawing's centroid);
// "outside": the inner face; "center": the axis. An open line lying within a loop of the same drawing
// is a partition and always stays on its axis. Open ends that stop within tol + thickness of another
// wall's centre line (short or past it) are moved onto it along their own line (T and L joins);
// recipes.trimJoins then stops them at the near face.
export function wallsFromLines(polys, opts = {}) {
  const o = opts || {};
  const t = num(o.thickness, 25) > 0 ? num(o.thickness, 25) : 25;
  const side = o.side === "outside" || o.side === "center" ? o.side : "inside";
  const tol = num(o.tol, 2) >= 0 ? num(o.tol, 2) : 2;
  const cs = chains(polys, Math.max(tol, 1e-6));
  if (!cs.length) return [];
  // the drawing's centroid (along its lines)
  let cx = 0, cy = 0, W = 0;
  for (const c of cs) {
    const n = c.pts.length, m = c.closed ? n : n - 1;
    for (let i = 0; i < m; i++) { const a = c.pts[i], b = c.pts[(i + 1) % n], l = dist(a, b); cx += (a[0] + b[0]) / 2 * l; cy += (a[1] + b[1]) / 2 * l; W += l; }
  }
  const C = W > 0 ? [cx / W, cy / W] : c0(cs);
  const loops = cs.filter(c => c.closed).map(c => ccw(c.pts));
  const walls = cs.map(c => {
    if (c.closed) {
      const face = ccw(c.pts), d = side === "inside" ? -t / 2 : side === "outside" ? t / 2 : 0;
      return { path: d ? offset(face, d, true) : face.map(pt), closed: true, thickness: t, justify: "axis", face };
    }
    const face = c.pts.map(pt);
    let s = 0;
    if (side !== "center" && !loops.some(L => face.every(q => nearPoly(q, L, tol + t)))) {
      let sum = 0, tot = 0;
      for (let i = 0; i + 1 < face.length; i++) { sum += cross(sub(face[i + 1], face[i]), sub(C, face[i])); tot += dist(face[i], face[i + 1]); }
      s = Math.abs(sum) > tol * tot ? Math.sign(sum) : 0;
    }
    const dl = side === "inside" ? s * t / 2 : -s * t / 2;
    return { path: dl ? offset(face, dl, false) : face.map(pt), closed: false, thickness: t, justify: "axis", face };
  });
  // T / L joins: each open end onto the nearest other centre line along its own line
  const orig = walls.map(w => w.path.map(pt));
  walls.forEach((w, i) => {
    if (w.closed || w.path.length < 2) return;
    for (const last of [false, true]) {
      const k = last ? w.path.length - 1 : 0, E = orig[i][k], P = orig[i][last ? k - 1 : 1];
      const u = unit(sub(E, P)), segLen = dist(E, P);
      let best = null;
      orig.forEach((q, j) => {
        if (j === i || q.length < 2) return;
        const reach = tol + Math.max(t, walls[j].thickness), n = q.length, m = walls[j].closed ? n : n - 1;
        for (let s = 0; s < m; s++) {
          const S0 = q[s], S1 = q[(s + 1) % n], Ls = dist(S0, S1);
          if (Ls < EPS) continue;
          const sd = unit(sub(S1, S0));
          if (Math.abs(cross(u, sd)) < 0.1) continue;
          const X = lineX(P, E, S0, S1);
          if (!X) continue;
          const along = dot(sub(X, E), u), v = dot(sub(X, S0), sd), margin = tol + walls[j].thickness / 2;
          if (Math.abs(along) > reach || along <= -(segLen - tol) || v < -margin || v > Ls + margin) continue;
          if (!best || Math.abs(along) < Math.abs(best.along)) best = { along, X };
        }
      });
      if (best && Math.abs(best.along) > 1e-9) w.path[k] = best.X;
    }
  });
  return walls;
}
function c0(cs) { const p = cs[0].pts[0]; return [p[0], p[1]]; }

// ---------- 3. walls from double lines ----------
// lines drawn as the two faces of each wall -> {walls: [{path, closed, thickness, justify: "axis"}],
// openings: [{at, width, dir, thickness, wall, kind}], rest: [{pts, closed}]}. Two segments pair when
// they are parallel (within 1 degree), min..max apart and overlap along their length; closest pairs
// first, each part of a line used once. The centre pieces on one line and of one thickness join
// along it where one face goes on (a partition meeting the other face) or where both faces stop
// together for open.min..open.max (an opening: at its middle on the axis, width, dir the wall's unit
// direction, wall the index in walls, kind "window" if lines run along the wall inside it, else
// "door"); then pieces meeting at a corner are cut to the crossing of their axes when both ends are
// within the thickness of it (an L, one path when the two are as thick), and an end within the
// thickness of another wall's axis goes onto it (a T). End caps, jambs and glazing lines inside a
// wall are used up; rest is what was not used, chained.
export function wallsFromDoubleLines(polys, opts = {}) {
  const o = opts || {};
  const min = Math.max(0, num(o.min, 5)), max = num(o.max, 60), tol = num(o.tol, 1) > 0 ? num(o.tol, 1) : 1;
  const omin = num(o.open && o.open.min, 40), omax = num(o.open && o.open.max, 400);
  const empty = { walls: [], openings: [], rest: [] };
  const cs = chains(polys, tol);
  const S = [];
  for (const c of cs) {
    const n = c.pts.length, m = c.closed ? n : n - 1;
    for (let i = 0; i < m; i++) {
      const a = c.pts[i], b = c.pts[(i + 1) % n], L = dist(a, b);
      if (L > EPS) S.push({ a, b, L, d: unit(sub(b, a)) });
    }
  }
  if (!S.length) return empty;
  const par = Math.cos(1 * DEG);
  // candidate pairs
  const cands = [];
  for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) {
    const A = S[i], B = S[j];
    if (Math.abs(dot(A.d, B.d)) < par) continue;
    const gap = Math.abs(cross(A.d, sub(mid(B.a, B.b), A.a)));
    if (gap < min - 1e-9 || gap > max + 1e-9) continue;
    const s0 = dot(sub(B.a, A.a), A.d), s1 = dot(sub(B.b, A.a), A.d);
    const lo = Math.max(0, Math.min(s0, s1)), hi = Math.min(A.L, Math.max(s0, s1));
    if (hi - lo <= tol) continue;
    cands.push({ i, j, gap, lo, hi });
  }
  cands.sort((x, y) => x.gap - y.gap || (y.hi - y.lo) - (x.hi - x.lo));
  const cov = S.map(() => []), used = new Set(), eaten = new Set();
  let pieces = [];
  const inBand = (s, P) => [s.a, s.b].every(q => {
    const r = sub(q, P.a), al = dot(r, P.d);
    return Math.abs(cross(P.d, r)) <= P.t / 2 + tol && al >= -tol && al <= P.L + tol;
  });
  const covered = (k) => pieces.some(P => inBand(S[k], P));
  for (const c of cands) {
    if (eaten.has(c.i) || eaten.has(c.j)) continue;
    if (!used.has(c.i) && covered(c.i)) { eaten.add(c.i); continue; }
    if (!used.has(c.j) && covered(c.j)) { eaten.add(c.j); continue; }
    const A = S[c.i], B = S[c.j];
    // what is already used of either line, in A's own measure
    const toA = (u) => dot(sub(add(B.a, mul(B.d, u)), A.a), A.d);
    const busy = [...cov[c.i], ...cov[c.j].map(([u0, u1]) => [toA(u0), toA(u1)].sort((x, y) => x - y))];
    for (const [x0, x1] of freeParts(c.lo, c.hi, busy)) {
      if (x1 - x0 <= tol) continue;
      const pa = add(A.a, mul(A.d, x0)), pb = add(A.a, mul(A.d, x1));
      const fa = perpFoot(pa, B.a, B.b), fb = perpFoot(pb, B.a, B.b);
      const a = mid(pa, fa), b = mid(pb, fb), L = dist(a, b);
      if (L <= tol) continue;
      const t = Math.round((dist(pa, fa) + dist(pb, fb)) / 2 * 100) / 100;
      pieces.push({ a, b, L, d: unit(sub(b, a)), t, segs: [c.i, c.j] });
      cov[c.i].push([x0, x1]);
      const u0 = dot(sub(pa, B.a), B.d), u1 = dot(sub(pb, B.a), B.d);
      cov[c.j].push([Math.min(u0, u1), Math.max(u0, u1)]);
      used.add(c.i); used.add(c.j);
    }
  }
  if (!pieces.length) return { walls: [], openings: [], rest: chains(cs, tol) };
  // along one line: join pieces where a face goes on, or bridge an opening
  const openings = [];
  const sideCover = (P0, d, t, g0, g1, sgn) => {
    const base = add(P0, mul(left(d), sgn * t / 2));
    let c = 0;
    for (const s of S) {
      if (Math.abs(dot(s.d, d)) < par) continue;
      if (Math.abs(cross(d, sub(s.a, base))) > tol || Math.abs(cross(d, sub(s.b, base))) > tol) continue;
      const u0 = dot(sub(s.a, P0), d), u1 = dot(sub(s.b, P0), d);
      c += Math.max(0, Math.min(g1, Math.max(u0, u1)) - Math.max(g0, Math.min(u0, u1)));
    }
    return c;
  };
  const groups = [], done = new Set();
  pieces.forEach((P, i) => {
    if (done.has(i)) return;
    const g = [i];
    done.add(i);
    pieces.forEach((Q, j) => {
      if (done.has(j) || Math.abs(P.t - Q.t) > tol || Math.abs(dot(P.d, Q.d)) < par) return;
      if (Math.abs(cross(P.d, sub(Q.a, P.a))) > tol || Math.abs(cross(P.d, sub(Q.b, P.a))) > tol) return;
      g.push(j); done.add(j);
    });
    groups.push(g);
  });
  const merged = [];
  for (const g of groups) {
    const P0 = pieces[g[0]].a, d = pieces[g[0]].d;
    const iv = g.map(k => { const Q = pieces[k], u0 = dot(sub(Q.a, P0), d), u1 = dot(sub(Q.b, P0), d); return { lo: Math.min(u0, u1), hi: Math.max(u0, u1), Q }; })
      .sort((x, y) => x.lo - y.lo);
    const t = iv.reduce((s, x) => s + x.Q.t * (x.hi - x.lo), 0) / iv.reduce((s, x) => s + (x.hi - x.lo), 0);
    let cur = { lo: iv[0].lo, hi: iv[0].hi, segs: [...iv[0].Q.segs], open: [] };
    const flush = () => {
      const a = add(P0, mul(d, cur.lo)), b = add(P0, mul(d, cur.hi));
      merged.push({ a, b, L: dist(a, b), d, t: Math.round(t * 100) / 100, segs: cur.segs, open: cur.open });
    };
    for (const x of iv.slice(1)) {
      const g0 = cur.hi, g1 = x.lo, gap = g1 - g0;
      let join = gap <= tol;
      if (!join) {
        const cl = sideCover(P0, d, t, g0, g1, 1), cr = sideCover(P0, d, t, g0, g1, -1);
        if (Math.max(cl, cr) >= gap / 2) join = true;
        else if (gap >= omin - tol && gap <= omax + tol && cl <= tol && cr <= tol) {
          join = true;
          cur.open.push({ at: add(P0, mul(d, (g0 + g1) / 2)), width: Math.round(gap * 100) / 100, dir: d.slice(), thickness: Math.round(t * 100) / 100, g0, g1, P0 });
        }
      }
      if (join) { cur.hi = Math.max(cur.hi, x.hi); cur.segs.push(...x.Q.segs); }
      else { flush(); cur = { lo: x.lo, hi: x.hi, segs: [...x.Q.segs], open: [] }; }
    }
    flush();
  }
  // a thinner piece lying inside a wall (glazing in an opening) is used up
  pieces = merged.filter((Q, k) => !merged.some((P, m) => m !== k && P.t >= Q.t && (P.t > Q.t || P.L > Q.L) && inBand({ a: Q.a, b: Q.b }, { ...P, t: P.t + 2 * tol })));
  // corners: L joins (both ends near the crossing of the axes), then T joins
  const ends = [];
  pieces.forEach((P, i) => { ends.push({ i, e: 0 }, { i, e: 1 }); });
  const endPt = (x) => (x.e ? pieces[x.i].b : pieces[x.i].a);
  const other = (x) => (x.e ? pieces[x.i].a : pieces[x.i].b);
  const setEnd = (x, p) => { if (x.e) pieces[x.i].b = p; else pieces[x.i].a = p; };
  const links = new Map(), lk = (x) => x.i + ":" + x.e;
  const Ls = [];
  for (let p = 0; p < ends.length; p++) for (let q = p + 1; q < ends.length; q++) {
    const A = ends[p], B = ends[q];
    if (A.i === B.i) continue;
    const PA = pieces[A.i], PB = pieces[B.i];
    if (Math.abs(cross(PA.d, PB.d)) < 0.1) continue;
    const X = lineX(PA.a, PA.b, PB.a, PB.b);
    if (!X) continue;
    const reach = Math.max(PA.t, PB.t) + tol, ea = endPt(A), eb = endPt(B);
    const da = dist(ea, X), db = dist(eb, X);
    if (da > reach || db > reach) continue;
    const ua = unit(sub(ea, other(A))), ub = unit(sub(eb, other(B)));
    if (dot(sub(X, ea), ua) <= -(PA.L - tol) || dot(sub(X, eb), ub) <= -(PB.L - tol)) continue;
    Ls.push({ A, B, X, score: da + db });
  }
  Ls.sort((x, y) => x.score - y.score);
  const taken = new Set();
  for (const c of Ls) {
    if (taken.has(lk(c.A)) || taken.has(lk(c.B))) continue;
    taken.add(lk(c.A)); taken.add(lk(c.B));
    setEnd(c.A, c.X.slice()); setEnd(c.B, c.X.slice());
    if (Math.abs(pieces[c.A.i].t - pieces[c.B.i].t) <= tol) { links.set(lk(c.A), c.B); links.set(lk(c.B), c.A); }
  }
  for (const A of ends) {
    if (taken.has(lk(A))) continue;
    const PA = pieces[A.i], ea = endPt(A), ua = unit(sub(ea, other(A))), La = dist(ea, other(A));
    let best = null;
    pieces.forEach((PB, j) => {
      if (j === A.i || Math.abs(cross(ua, PB.d)) < 0.1) return;
      const X = lineX(ea, other(A), PB.a, PB.b);
      if (!X) return;
      const v = dot(sub(X, PB.a), unit(sub(PB.b, PB.a))), Lb = dist(PB.a, PB.b);
      if (v < -tol || v > Lb + tol) return;
      const dd = dist(ea, X);
      if (dd > Math.max(PA.t, PB.t) + tol || dot(sub(X, ea), ua) <= -(La - tol)) return;
      if (!best || dd < best.dd) best = { dd, X };
    });
    if (best) setEnd(A, best.X.slice());
  }
  // paths: walk the linked pieces
  const walls = [], wallOf = new Map(), seen = new Set();
  const walk = (i, e) => {
    const pts = [e ? pieces[i].b : pieces[i].a], members = [];
    let cur = { i, e }, closed = false;
    for (let guard = 0; guard <= pieces.length; guard++) {
      seen.add(cur.i); members.push(cur.i);
      const far = { i: cur.i, e: 1 - cur.e };
      pts.push(endPt(far));
      const nx = links.get(lk(far));
      if (!nx) break;
      if (seen.has(nx.i)) { closed = nx.i === i; break; }
      cur = nx;
    }
    let path = dedupe(pts, closed, 1e-6);
    path = straighten(path, closed);
    if (path.length < 2 || (closed && path.length < 3)) return;
    const k = walls.length;
    members.forEach(m => wallOf.set(m, k));
    walls.push({ path, closed: closed && path.length > 2, thickness: pieces[i].t, justify: "axis" });
  };
  pieces.forEach((P, i) => {
    if (seen.has(i)) return;
    if (!links.has(i + ":0")) walk(i, 0);
    else if (!links.has(i + ":1")) walk(i, 1);
  });
  pieces.forEach((P, i) => { if (!seen.has(i)) walk(i, 0); });
  // the openings, with what is drawn inside them
  pieces.forEach((P, i) => {
    for (const op of P.open || []) {
      if (!wallOf.has(i)) continue;
      const glazing = S.some((s) => {
        if (Math.abs(dot(s.d, op.dir)) < par) return false;
        const m = mid(s.a, s.b), r = sub(m, op.P0), al = dot(r, op.dir);
        return al > op.g0 + tol && al < op.g1 - tol && Math.abs(cross(op.dir, sub(m, op.at))) < op.thickness / 2 + tol;
      });
      openings.push({ at: op.at, width: op.width, dir: op.dir, thickness: op.thickness, wall: wallOf.get(i), kind: glazing ? "window" : "door" });
    }
  });
  // used up: every line inside a wall's band (caps, jambs, glazing)
  const bands = pieces.map(P => ({ a: P.a, b: P.b, L: dist(P.a, P.b), d: unit(sub(P.b, P.a)), t: P.t }));
  const restSegs = [];
  S.forEach((s, k) => {
    // paired lines (also those whose piece was dropped as glazing) are used up
    if (used.has(k) || eaten.has(k) || bands.some(P => inBand(s, P))) return;
    restSegs.push({ pts: [s.a, s.b], closed: false });
  });
  return { walls, openings, rest: chains(restSegs, tol) };
}
// [lo, hi] less the intervals in busy
function freeParts(lo, hi, busy) {
  let parts = [[lo, hi]];
  for (const [b0, b1] of busy) {
    const next = [];
    for (const [x0, x1] of parts) {
      if (b1 <= x0 || b0 >= x1) { next.push([x0, x1]); continue; }
      if (b0 > x0) next.push([x0, b0]);
      if (b1 < x1) next.push([b1, x1]);
    }
    parts = next;
  }
  return parts;
}

// ---------- 4. outline ----------
// the largest closed outline in the lines, counter-clockwise and tidied (for a slab or a room), or
// null. Besides the closed chains it walks the outer boundary of each connected drawing, so an
// outline with partitions meeting it at its corners is still found. Lines that cross without a shared
// point are not split there.
export function outlineOf(polys, tol = 1) {
  tol = num(tol, 1) > 0 ? num(tol, 1) : 1;
  const cs = chains(polys, tol);
  const loops = cs.filter(c => c.closed && c.pts.length > 2).map(c => ccw(c.pts));
  return largest([...loops, ...outerFaces(cs, tol)], tol);
}
function largest(loops, tol) {
  let best = null, ba = 0;
  for (const L of loops) {
    const q = straighten(dedupe(L, true, Math.min(0.01, tol / 10)), true), a = area2(q) / 2;
    if (q.length > 2 && a > ba + 1e-9) { best = q; ba = a; }
  }
  return best;
}
// The outline of a frame: beams run whole along their grid lines, so they cross and meet between their ends. Each
// is split where another meets it, what ends free (a cantilever) is left out, and the rest walked round: an L or a
// U is found as well as a rectangle. segs: [{a, b}]
export function frameOutline(segs, tol = 1) {
  const S = segs.filter(s => dist(s.a, s.b) > tol), parts = [];
  for (const s of S) {
    const d = sub(s.b, s.a), L2 = dot(d, d), at = [0, 1];
    for (const o of S) if (o !== s) {
      const x = segX(s.a, s.b, o.a, o.b, tol / Math.sqrt(L2)); if (x) at.push(x.t);
      for (const q of [o.a, o.b]) if (pointSegDist(q, s.a, s.b) <= tol) at.push(dot(sub(q, s.a), d) / L2);
    }
    const ts = at.map(t => Math.max(0, Math.min(1, t))).sort((a, b) => a - b).filter((t, i, l) => !i || (t - l[i - 1]) * Math.sqrt(L2) > tol);
    if (ts.at(-1) < 1) ts[ts.length - 1] = 1;
    for (let i = 0; i + 1 < ts.length; i++) parts.push([add(s.a, mul(d, ts[i])), add(s.a, mul(d, ts[i + 1]))]);
  }
  let kept = parts, n;
  do { n = kept.length; kept = kept.filter((q, i, l) => q.every(e => l.some((o, j) => j !== i && o.some(r => dist(e, r) <= 2 * tol)))); } while (kept.length < n);
  // (not through chains(): it would join the pieces again and drop the points where beams meet)
  return largest(outerFaces(kept.map(pts => ({ pts, closed: false })), tol), tol);
}
// the outer boundary of each connected graph of lines (nodes: ends and corners within tol)
function outerFaces(cs, tol) {
  const nodes = [], adj = [], cell = tol, grid = new Map();
  const node = (p) => {
    const gx = Math.floor(p[0] / cell), gy = Math.floor(p[1] / cell);
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++)
      for (const k of grid.get((gx + dx) + "," + (gy + dy)) || []) if (dist(nodes[k], p) <= tol) return k;
    nodes.push(p); adj.push(new Set());
    const key = gx + "," + gy;
    if (!grid.has(key)) grid.set(key, []);
    grid.get(key).push(nodes.length - 1);
    return nodes.length - 1;
  };
  for (const c of cs) {
    const ids = c.pts.map(node), n = ids.length, m = c.closed ? n : n - 1;
    for (let i = 0; i < m; i++) { const a = ids[i], b = ids[(i + 1) % n]; if (a !== b) { adj[a].add(b); adj[b].add(a); } }
  }
  const comp = new Array(nodes.length).fill(-1), out = [];
  for (let s = 0; s < nodes.length; s++) {
    if (comp[s] >= 0) continue;
    const list = [s];
    comp[s] = s;
    for (let k = 0; k < list.length; k++) for (const v of adj[list[k]]) if (comp[v] < 0) { comp[v] = s; list.push(v); }
    if (list.length < 3) continue;
    let st = list[0];
    for (const v of list) if (nodes[v][0] < nodes[st][0] - 1e-12 || (Math.abs(nodes[v][0] - nodes[st][0]) <= 1e-12 && nodes[v][1] < nodes[st][1])) st = v;
    // walk keeping the outside on the right: at each node the rightmost turn
    const ang = (a, b) => Math.atan2(nodes[b][1] - nodes[a][1], nodes[b][0] - nodes[a][0]);
    const pick = (v, back) => {
      let best = -1, ba = Infinity;
      for (const w of adj[v]) {
        let a = ang(v, w) - back;
        while (a <= 1e-12) a += 2 * Math.PI;
        while (a > 2 * Math.PI + 1e-12) a -= 2 * Math.PI;
        if (a < ba) { ba = a; best = w; }
      }
      return best;
    };
    const first = pick(st, Math.PI);
    if (first < 0) continue;
    const ring = [st];
    let u = st, v = first;
    const limit = 2 * list.reduce((s, k) => s + adj[k].size, 0) + 4;
    for (let g = 0; g < limit; g++) {
      if (v === st && pick(st, ang(st, u)) === first) break;
      ring.push(v);
      const w = pick(v, ang(v, u));
      u = v; v = w;
    }
    if (ring.length > 2) {
      const poly = ring.map(k => nodes[k].slice());
      if (area2(poly) > tol * tol) out.push(poly);
    }
  }
  return out;
}

// ---------- 5. drafting: extend, trim, fillet ----------
// the end b of seg {a, b} moved along its line to the nearest crossing with any of targets (segments
// or polylines), forward (extend) or back (trim); null when its line meets none of them ahead of a
export function extendTo(seg, targets) {
  const s = asSeg(seg);
  if (!s) return null;
  const d = sub(s.b, s.a), L = len(d);
  if (L < EPS) return null;
  let best = null;
  for (const T of asSegs(targets)) {
    const X = lineX(s.a, s.b, T.a, T.b);
    if (!X) continue;
    const td = sub(T.b, T.a), u = dot(sub(X, T.a), td) / dot(td, td);
    if (u < -1e-9 || u > 1 + 1e-9) continue;
    const t = dot(sub(X, s.a), d) / (L * L);
    if (t <= 1e-9) continue;
    const off = Math.abs(t - 1) * L;
    if (!best || off < best.off) best = { off, X };
  }
  return best ? best.X : null;
}
// seg {a, b} cut where cutters (segments or polylines) cross it, the piece nearest to pick dropped:
// -> the pieces kept [{a, b}], in order from a. Nothing crossing it: the whole segment is the picked
// piece, so [] (as AutoCAD's quick trim deletes a line with no cutting edge).
export function trimAt(seg, cutters, pick) {
  const s = asSeg(seg);
  if (!s) return [];
  const d = sub(s.b, s.a), L2 = dot(d, d);
  if (L2 < EPS) return [];
  const ts = [];
  for (const C of asSegs(cutters)) {
    const x = segX(s.a, s.b, C.a, C.b, 1e-9);
    if (x && x.t > 1e-9 && x.t < 1 - 1e-9 && !ts.some(t => Math.abs(t - x.t) * Math.sqrt(L2) < 1e-6)) ts.push(x.t);
  }
  ts.sort((x, y) => x - y);
  const cuts = [0, ...ts, 1];
  const tp = isPt(pick) ? Math.max(0, Math.min(1, dot(sub(pick, s.a), d) / L2)) : 0.5;
  let drop = 0;
  while (drop < cuts.length - 2 && tp > cuts[drop + 1]) drop++;
  const out = [];
  for (let k = 0; k + 1 < cuts.length; k++) if (k !== drop) out.push({ a: add(s.a, mul(d, cuts[k])), b: add(s.a, mul(d, cuts[k + 1])) });
  return out;
}
// two segments meeting at a corner (or whose lines meet): each cut back to where an arc of radius r
// touches it -> {a, b, arc}: a and b the segments (their corner end moved, orientation kept), arc the
// points from a's tangent point to b's, about 1 cm chord error and at least 4 pieces. r = 0: both run
// to the crossing (a sharp corner) and arc is []. null when the lines are parallel or r is too large
// for the segments.
export function fillet(segA, segB, r = 0) {
  const A = asSeg(segA), B = asSeg(segB);
  if (!A || !B) return null;
  r = Math.max(0, num(r, 0));
  const X = lineX(A.a, A.b, B.a, B.b);
  if (!X) return null;
  const aEnd = dist(A.b, X) <= dist(A.a, X) ? "b" : "a", bEnd = dist(B.b, X) <= dist(B.a, X) ? "b" : "a";
  const FA = aEnd === "b" ? A.a : A.b, FB = bEnd === "b" ? B.a : B.b;
  const uA = unit(sub(FA, X)), uB = unit(sub(FB, X));
  if (!len(uA) || !len(uB)) return null;
  const th = Math.acos(Math.max(-1, Math.min(1, dot(uA, uB))));
  if (th < 1e-6 || th > Math.PI - 1e-6) return null;
  const put = (S, end, p) => (end === "b" ? { a: S.a.slice(), b: p.slice() } : { a: p.slice(), b: S.b.slice() });
  if (r === 0) return { a: put(A, aEnd, X), b: put(B, bEnd, X), arc: [] };
  const td = r / Math.tan(th / 2);
  if (td > dist(FA, X) + 1e-9 || td > dist(FB, X) + 1e-9) return null;
  const TA = add(X, mul(uA, td)), TB = add(X, mul(uB, td));
  const C = add(X, mul(unit(add(uA, uB)), r / Math.sin(th / 2)));
  const sweep = Math.PI - th, step = 2 * Math.acos(Math.max(0, 1 - 1 / r));
  const n = Math.max(4, Math.ceil(sweep / step - 1e-9));
  const a0 = Math.atan2(TA[1] - C[1], TA[0] - C[0]), sg = Math.sign(cross(sub(TA, C), sub(TB, C))) || 1;
  const arc = [];
  for (let k = 0; k <= n; k++) {
    if (k === 0) { arc.push(TA.slice()); continue; }
    if (k === n) { arc.push(TB.slice()); continue; }
    const a = a0 + sg * sweep * k / n;
    arc.push([C[0] + r * Math.cos(a), C[1] + r * Math.sin(a)]);
  }
  return { a: put(A, aEnd, TA), b: put(B, bEnd, TB), arc };
}

// ---------- where a room's label goes ----------
// The free spot of a room farthest from its walls and from what stands in it (furniture as boxes): the pole of
// inaccessibility of the outline minus the boxes, found on a grid and refined around the best cell twice.
// loops: [outer, ...holes] ([[x, y], ...]); boxes: [[x0, y0, x1, y1], ...] -> {p: [x, y], r} (r: the free radius; 0
// when nothing is free, p then the outline's middle)
export function labelSpot(loops, boxes = []) {
  const O = loops && loops[0]; if (!O || O.length < 3) return { p: [0, 0], r: 0 };
  let lo = [Infinity, Infinity], hi = [-Infinity, -Infinity];
  for (const q of O) { lo = [Math.min(lo[0], q[0]), Math.min(lo[1], q[1])]; hi = [Math.max(hi[0], q[0]), Math.max(hi[1], q[1])]; }
  const inside = (p) => { let k = false; for (const l of loops) for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const a = l[i], b = l[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) k = !k; } return k; };
  const edge = (p) => { let d = Infinity; for (const l of loops) for (let i = 0; i < l.length; i++) d = Math.min(d, pointSegDist(p, l[i], l[(i + 1) % l.length])); return d; };
  const boxD = (p) => { let d = Infinity; for (const [x0, y0, x1, y1] of boxes) { const dx = Math.max(x0 - p[0], 0, p[0] - x1), dy = Math.max(y0 - p[1], 0, p[1] - y1); d = Math.min(d, dx || dy ? Math.hypot(dx, dy) : -Math.min(p[0] - x0, x1 - p[0], p[1] - y0, y1 - p[1])); } return d; };
  const score = (p) => (inside(p) ? Math.min(edge(p), boxD(p)) : -Infinity);
  const mid = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2];
  let best = { p: mid, r: score(mid) }, span = [hi[0] - lo[0], hi[1] - lo[1]], c = mid;
  for (let pass = 0; pass < 3; pass++) {
    const n = pass ? 8 : 20;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
      const p = [c[0] - span[0] / 2 + span[0] * i / n, c[1] - span[1] / 2 + span[1] * j / n], r = score(p);
      if (r > best.r + 1e-6) best = { p, r };
    }
    c = best.p; span = [span[0] / (pass ? 4 : 5), span[1] / (pass ? 4 : 5)];
  }
  return best.r > 0 ? best : { p: mid, r: 0 };
}
