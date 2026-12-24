// 3d.compu.tr: sized shapes (Ölçülü). A wall, a slab, a room, a column, a stair or a roof can be made
// from its sizes instead of a free mesh; its shape is made again whenever a size changes. Sizes split
// in two: per piece (where this one runs: a wall's path and height, a slab's outline, a column's
// height) and per type (what its twins share: a wall's thickness, a column's section). All in the
// object's own coordinates, centimetres, z up.
//   wall:   {path: [[x, y], ...], closed, thickness, height, justify?, joined?}
//           justify: "axis" (the path is the wall's centre line, the default), "left" or "right" (the
//           path is the wall's left or right face, seen walking along it); joined: the path with its
//           ends moved by trimJoins, used for the solid only (the path stays as drawn)
//   slab:   {outline: [[x, y], ...], thickness}
//   room:   {outline: [[x, y], ...], height}
//   column: {width, depth, height, round?}  (round: a circle, its diameter the width)
//   stairs: {rise, run, width, shape, landing}  (rise: floor to floor; run: the treads' total going,
//           landings left out; shape "straight" | "L" | "U"; landing: its depth, 0 = none on a straight
//           flight, the width on an L or a U)
//   roof:   {outline, pitch, form, overhang, thickness, parapet}  (pitch in degrees; form "flat" |
//           "shed" | "gable" | "hip"; thickness: the slab, or the eaves' height on a sloped roof)
//   beam:   {path: [[x, y], [x, y]], width, depth}  (kiriş: its top at the object's z, the slab's top
//           above it; it hangs depth under it, width across its axis)
//   footing: {outline, thickness}  (temel: a pad, a strip or a raft; its top at the object's z)
import * as M from "./mesh.js";

export const RECIPES = {
  wall: { perPiece: ["path", "closed", "height", "justify"], perType: ["thickness"] },
  slab: { perPiece: ["outline"], perType: ["thickness"] },
  room: { perPiece: ["outline", "height"], perType: [] },
  column: { perPiece: ["height"], perType: ["width", "depth"] },
  stairs: { perPiece: ["rise", "run", "width", "shape", "landing"], perType: [] },
  roof: { perPiece: ["outline", "pitch", "form", "overhang", "thickness", "parapet"], perType: [] },
  beam: { perPiece: ["path"], perType: ["width", "depth"] },
  footing: { perPiece: ["outline"], perType: ["thickness"] },
};
// (the library's stairs, an item with a step count, keep their own recipe: they are not sized)
export const isSized = (r) => !!(r && RECIPES[r.type] && !(r.type === "stairs" && r.params && r.params.steps != null));

const area2 = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
export const polyArea = (p) => Math.abs(area2(p));
const ccw = (p) => (area2(p) < 0 ? p.slice().reverse() : p.slice());
export function pathLength(path, closed) {
  let s = 0;
  for (let i = 0; i + 1 < path.length; i++) s += Math.hypot(path[i + 1][0] - path[i][0], path[i + 1][1] - path[i][1]);
  if (closed && path.length > 2) s += Math.hypot(path[0][0] - path.at(-1)[0], path[0][1] - path.at(-1)[1]);
  return s;
}
// a line of points moved d to its left (mitred at the bends); closed: a loop
function offsetLine(p, d, closed) {
  const n = p.length, out = [];
  const nrm = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; };
  for (let i = 0; i < n; i++) {
    const prev = closed ? p[(i - 1 + n) % n] : i > 0 ? p[i - 1] : null, next = closed ? p[(i + 1) % n] : i < n - 1 ? p[i + 1] : null;
    let m;
    if (prev && next) {
      const n1 = nrm(prev, p[i]), n2 = nrm(p[i], next), k = 1 + n1[0] * n2[0] + n1[1] * n2[1];
      m = k < 1e-6 ? n1 : [(n1[0] + n2[0]) / k, (n1[1] + n2[1]) / k];
    } else m = prev ? nrm(prev, p[i]) : nrm(p[i], next);
    out.push([p[i][0] + m[0] * d, p[i][1] + m[1] * d]);
  }
  return out;
}
// a flat outline (loops: outer, holes; in x, y) at z0 pulled up by h: a closed solid
function prism(loops, z0, h) {
  const v = [], f = [[]];
  loops.forEach((l, k) => {
    const ring = k === 0 ? ccw(l) : ccw(l).reverse();
    f[0].push(ring.map(([x, y]) => { v.push([x, y, z0]); return v.length - 1; }));
  });
  return M.pushPull({ v, f }, 0, h).mesh;
}
// solids side by side in one mesh (each closed on its own)
function join(list) {
  const v = [], f = [];
  for (const m of list) { const o = v.length; v.push(...m.v.map(p => p.slice())); f.push(...m.f.map(face => face.map(l => l.map(i => i + o)))); }
  return { v, f };
}
// points that come twice in a row, or lie on a straight line between their neighbours, go
function tidy(p, tol = 1e-6) {
  let out = p.filter((a, i) => Math.hypot(a[0] - p[(i + 1) % p.length][0], a[1] - p[(i + 1) % p.length][1]) > tol);
  out = out.filter((b, i) => {
    const a = out[(i + out.length - 1) % out.length], c = out[(i + 1) % out.length];
    return Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) > tol * Math.hypot(c[0] - a[0], c[1] - a[1]);
  });
  return out;
}
const sub2 = (a, b) => [a[0] - b[0], a[1] - b[1]], dot2 = (a, b) => a[0] * b[0] + a[1] * b[1];
const unit2 = (a) => { const l = Math.hypot(a[0], a[1]) || 1; return [a[0] / l, a[1] / l]; };

// ---------- walls ----------
// how far a wall reaches to the left and to the right of its path: [left, right]
export function wallSides(p) {
  const t = Math.max(0.1, p.thickness || 20);
  return p.justify === "left" ? [0, t] : p.justify === "right" ? [t, 0] : [t / 2, t / 2];
}
// a wall's outline from above, in its own coordinates: [outline] for an open path, [outer, inner]
// for a loop (joined, when it is there, stands in for the path)
export function wallFootprint(p) {
  const [a, b] = wallSides(p), drawn = p.path || [[0, 0], [100, 0]];
  const path = !p.closed && Array.isArray(p.joined) && p.joined.length === drawn.length ? p.joined : drawn;
  if (p.closed && path.length > 2) {
    const l = offsetLine(path, a, true), r = offsetLine(path, -b, true);
    return polyArea(l) >= polyArea(r) ? [l, r] : [r, l];
  }
  return [[...offsetLine(path, a, false), ...offsetLine(path, -b, false).reverse()]];
}
// Walls that meet, made to meet cleanly. walls: [{path, closed, thickness, justify}], all in one
// frame (world x, y). An open wall's end on another wall's end is an L corner: the first of the two
// runs on to the other's outer face, the second stops at the first one's inner face. An open wall's
// end inside another wall (a T) stops at that wall's near face. A corner that is not square leaves no
// gap (the end reaches the face with all of its width, so it can go a little into the other wall).
// -> [{path}] in the same order (the ends moved; walls that touch nothing as they were)
export function trimJoins(walls, tol = 0.5) {
  const W = walls.map(w => { const [a, b] = wallSides(w); return { path: (w.path || []).map(q => [q[0], q[1]]), closed: !!w.closed, a, b }; });
  const ends = [];
  W.forEach((w, i) => {
    if (w.closed || w.path.length < 2) return;
    for (const last of [false, true]) {
      const k = last ? w.path.length - 1 : 0, E = w.path[k], P = w.path[last ? k - 1 : 1];
      const u = unit2(sub2(E, P)), dir = last ? u : [-u[0], -u[1]];
      ends.push({ i, k, E, P, u, n: [-dir[1], dir[0]], a: w.a, b: w.b, len: Math.hypot(...sub2(E, P)) });
    }
  });
  // the end moved along itself until all of its width reaches the line dot(x - Q, N) = o
  const moves = new Map();
  const reach = (e, Q, N, o) => {
    const k = dot2(e.u, N);
    if (Math.abs(k) < 0.05) return;
    const t = Math.max(...[e.a, -e.b].map(s => (o - dot2(sub2(e.E, Q), N) - s * dot2(e.n, N)) / k));
    if (t <= -e.len + 1e-6) return;
    moves.set(e, [e.E[0] + e.u[0] * t, e.E[1] + e.u[1] * t]);
  };
  // L corners: two ends at one place
  const paired = new Set();
  for (const A of ends) for (const B of ends) {
    if (A.i >= B.i || paired.has(A) || paired.has(B)) continue;
    if (Math.hypot(...sub2(A.E, B.E)) > tol || Math.abs(dot2(A.u, B.n)) < 0.05) continue;
    paired.add(A); paired.add(B);
    // A runs on to B's face away from A; B stops at A's face towards B
    const sa = dot2(sub2(A.P, B.E), B.n) > (B.a - B.b) / 2, sb = dot2(sub2(B.P, A.E), A.n) > (A.a - A.b) / 2;
    reach(A, B.E, B.n, sa ? -B.b : B.a);
    reach(B, A.E, A.n, sb ? A.a : -A.b);
  }
  // T joints: an end inside another wall stops at its near face
  for (const e of ends) {
    if (paired.has(e)) continue;
    let best = null;
    W.forEach((w, j) => {
      if (j === e.i || w.path.length < 2) return;
      const n = w.path.length, segs = w.closed ? n : n - 1;
      for (let s = 0; s < segs; s++) {
        const S0 = w.path[s], S1 = w.path[(s + 1) % n], L = Math.hypot(...sub2(S1, S0));
        if (L < 1e-9) continue;
        const d = unit2(sub2(S1, S0)), N = [-d[1], d[0]], r = sub2(e.E, S0), along = dot2(r, d), side = dot2(r, N);
        if (along < -tol || along > L + tol || side < -w.b - tol || side > w.a + tol) continue;
        // where the wall comes from: outside this one, on one side
        const from = dot2(sub2(e.P, S0), N);
        if (from <= w.a + tol && from >= -w.b - tol) continue;
        if (Math.abs(dot2(e.u, N)) < 0.05) continue;
        const gap = Math.abs(side - (w.a - w.b) / 2);
        if (!best || gap < best.gap) best = { gap, Q: S0, N, o: from > (w.a - w.b) / 2 ? w.a : -w.b };
      }
    });
    if (best) reach(e, best.Q, best.N, best.o);
  }
  const out = W.map(w => ({ path: w.path.map(q => q.slice()) }));
  for (const [e, p] of moves) out[e.i].path[e.k] = p;
  return out;
}

// ---------- stairs ----------
// A stair from its sizes: n risers of r = rise / n (n from a 17.5 riser), treads of g = run / treads.
// Seen from above it starts at y = 0 and climbs along +y, x from -width/2 to width/2; an L turns to
// +x at its landing, a U comes back along -y beside the first flight (x from width/2 to 3 width/2).
// The last riser is the edge of the floor above: the top tread is one riser under it.
function stairPlan(p) {
  const shape = p.shape === "L" || p.shape === "U" ? p.shape : "straight";
  const rise = Math.max(1, p.rise || 300), w = Math.max(1, p.width || 100);
  const landed = shape !== "straight" || p.landing > 0;
  const n = Math.max(landed ? 4 : 2, Math.min(40, Math.round(rise / 17.5))), r = rise / n;
  const treads = landed ? n - 2 : n - 1, g = (p.run > 0 ? p.run : treads * 28) / treads;
  const n1 = Math.ceil(n / 2), n2 = n - n1;
  let ld = p.landing > 0 ? p.landing : w;
  if (shape === "L") ld = Math.max(ld, w);
  // the treads of one flight: [s0, s1, z]
  const flight = (s0, k0, count, step) => Array.from({ length: count }, (_, i) => [s0 + i * step, s0 + (i + 1) * step, (k0 + i) * r]);
  // the side outline of treads, down to the floor
  const ring = (ts) => [[ts[0][0], 0], ...ts.flatMap(([a, b, z]) => [[a, z], [b, z]]), [ts.at(-1)[1], 0]];
  const alongY = (s, z, c) => [c, s, z], alongX = (s, z, c) => [s, c, z];
  const pieces = [];   // [ring in (s, z), its point at (s, z, c), c0, c1]
  let footprint;
  if (shape === "straight") {
    const ts = landed
      ? [...flight(0, 1, n1 - 1, g), [(n1 - 1) * g, (n1 - 1) * g + ld, n1 * r], ...flight((n1 - 1) * g + ld, n1 + 1, n2 - 1, g)]
      : flight(0, 1, n - 1, g);
    pieces.push([ring(ts), alongY, -w / 2, w / 2]);
    const L = ts.at(-1)[1];
    footprint = [[-w / 2, 0], [w / 2, 0], [w / 2, L], [-w / 2, L]];
  } else {
    const y1 = (n1 - 1) * g + ld;
    pieces.push([ring([...flight(0, 1, n1 - 1, g), [(n1 - 1) * g, y1, n1 * r]]), alongY, -w / 2, w / 2]);
    if (shape === "L") {
      const x2 = w / 2 + (n2 - 1) * g;
      pieces.push([ring(flight(w / 2, n1 + 1, n2 - 1, g)), alongX, y1 - w, y1]);
      footprint = [[-w / 2, 0], [w / 2, 0], [w / 2, y1 - w], [x2, y1 - w], [x2, y1], [-w / 2, y1]];
    } else {
      // the landing's other half, then the second flight back along -y
      const s0 = (n1 - 1) * g, y2 = s0 - (n2 - 1) * g;
      pieces.push([ring([[y1, s0, n1 * r], ...flight(s0, n1 + 1, n2 - 1, -g)]), alongY, w / 2, 1.5 * w]);
      footprint = [[-w / 2, 0], [w / 2, 0], [w / 2, y2], [1.5 * w, y2], [1.5 * w, y1], [-w / 2, y1]];
    }
  }
  return { shape, rise, w, n, r, g, ld, landed, pieces, footprint: tidy(footprint) };
}
// a ring in an upright plane pulled across from c0 to c1: a closed solid
function sweep(ring, at, c0, c1) {
  const k = ring.length, v = [...ring.map(([s, z]) => at(s, z, c0)), ...ring.map(([s, z]) => at(s, z, c1))];
  const f = [[ring.map((_, i) => i)], [ring.map((_, i) => k + i).reverse()]];
  for (let i = 0; i < k; i++) { const j = (i + 1) % k; f.push([[i, k + i, k + j, j]]); }
  const m = { v, f };
  return M.volume(m) < 0 ? { v, f: f.map(face => face.map(l => l.slice().reverse())) } : m;
}

// ---------- roofs ----------
// a roof's planes, z = a x + b y + c each, from the outline's bounding rectangle; the roof's top is
// the lowest of them
function roofPlanes(o, form, k, t) {
  const xs = o.map(q => q[0]), ys = o.map(q => q[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const S = [0, k, t - k * y0], N = [0, -k, t + k * y1], W = [k, 0, t - k * x0], E = [-k, 0, t + k * x1];
  if (form === "shed") return [S];
  if (form === "gable") return x1 - x0 >= y1 - y0 ? [S, N] : [W, E];
  if (form === "hip") return [S, N, W, E];
  return [[0, 0, t]];
}
const zOf = (P, x, y) => Math.min(...P.map(([a, b, c]) => a * x + b * y + c));
// the outline after the overhang, counter-clockwise
function roofOutline(p) {
  const o = tidy(ccw(p.outline || [[0, 0], [600, 0], [600, 400], [0, 400]]));
  return p.overhang > 0 ? offsetLine(o, -p.overhang, true) : o;
}
const roofPitch = (p) => Math.max(0, Math.min(80, p.pitch == null ? 30 : p.pitch));
// the part of a convex polygon where f(x, y) <= 0 (f linear: [a, b, c])
function clipHalf(poly, [a, b, c]) {
  const out = [], f = (q) => a * q[0] + b * q[1] + c, eps = 1e-9 * (1 + Math.abs(c));
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length], fp = f(p), fq = f(q);
    if (fp <= eps) out.push(p);
    if ((fp < -eps && fq > eps) || (fp > eps && fq < -eps)) { const s = fp / (fp - fq); out.push([p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s]); }
  }
  return out;
}
// A roof as one closed solid: a flat bottom on z = 0 over the outline, upright sides, and a top made
// of the lowest of the planes. The outline is cut in triangles, each triangle into the parts where
// one plane is lowest; fromTriangles makes flat faces of them again.
function roofSolid(o, P) {
  const pts = [], at = new Map(), tris = [], q = 1e-4;
  const id = (x, y, z) => {
    const kx = Math.round(x / q), ky = Math.round(y / q), kz = Math.round(z / q);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let l = -1; l <= 1; l++) {
      const hit = at.get((kx + i) + "," + (ky + j) + "," + (kz + l));
      if (hit !== undefined && Math.hypot(pts[hit][0] - x, pts[hit][1] - y, pts[hit][2] - z) < 1e-6) return hit;
    }
    at.set(kx + "," + ky + "," + kz, pts.length); pts.push([x, y, z]); return pts.length - 1;
  };
  const top = (x, y) => id(x, y, zOf(P, x, y));
  // where along a -> b (0..1) the lowest plane changes
  const breaks = (a, b) => {
    const s = [];
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
      const f = (q) => (P[i][0] - P[j][0]) * q[0] + (P[i][1] - P[j][1]) * q[1] + P[i][2] - P[j][2], fa = f(a), fb = f(b);
      if ((fa < 0 && fb > 0) || (fa > 0 && fb < 0)) {
        const u = fa / (fa - fb), x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u, z = P[i][0] * x + P[i][1] * y + P[i][2];
        if (u > 1e-9 && u < 1 - 1e-9 && Math.abs(z - zOf(P, x, y)) < 1e-7 * (1 + Math.abs(z))) s.push(u);
      }
    }
    return s.sort((x, y) => x - y);
  };
  // the bottom (facing down) and the sides (facing out: the outline runs counter-clockwise)
  const flat = { v: o.map(([x, y]) => [x, y, 0]), f: [[o.map((_, i) => i)]] };
  const cut = M.triangulate(flat).tris;
  for (const [a, b, c] of cut) tris.push([id(...flat.v[a]), id(...flat.v[c]), id(...flat.v[b])]);
  o.forEach((a, i) => {
    const b = o[(i + 1) % o.length], a0 = id(a[0], a[1], 0), b0 = id(b[0], b[1], 0);
    const chain = [top(...b), ...breaks(a, b).reverse().map(u => top(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u)), top(...a)];
    tris.push([a0, b0, chain[0]]);
    for (let j = 0; j + 1 < chain.length; j++) tris.push([a0, chain[j], chain[j + 1]]);
  });
  // the top: each triangle where each plane is lowest, fanned round its middle
  for (const t of cut) {
    const tri = t.map(i => o[i]);
    P.forEach((pi, i) => {
      let piece = tri;
      P.forEach((pj, j) => { if (j !== i && piece.length) piece = clipHalf(piece, [pi[0] - pj[0], pi[1] - pj[1], pi[2] - pj[2]]); });
      piece = piece.filter((a, k) => Math.hypot(a[0] - piece[(k + 1) % piece.length][0], a[1] - piece[(k + 1) % piece.length][1]) > 1e-7);
      if (piece.length < 3 || polyArea(piece) < 1e-9) return;
      const ids = piece.map(([x, y]) => top(x, y));
      const cx = piece.reduce((s, a) => s + a[0], 0) / piece.length, cy = piece.reduce((s, a) => s + a[1], 0) / piece.length, mid = top(cx, cy);
      const up = area2(piece) > 0;
      ids.forEach((a, k) => { const b = ids[(k + 1) % ids.length]; tris.push(up ? [mid, a, b] : [mid, b, a]); });
    });
  }
  return M.fromTriangles(pts.flat(), tris.flat());
}
// a flat roof with a parapet round its edge (pw thick, h high): one solid, the slab's top inside it
function terrace(o, t, h, pw) {
  const inner = offsetLine(o, pw, true), k = o.length;
  if (area2(inner) <= 0 || inner.some((q, i) => dot2(sub2(inner[(i + 1) % k], q), sub2(o[(i + 1) % k], o[i])) <= 0)) return null;
  const v = [...o.map(([x, y]) => [x, y, 0]), ...o.map(([x, y]) => [x, y, t + h]), ...inner.map(([x, y]) => [x, y, t + h]), ...inner.map(([x, y]) => [x, y, t])];
  const ob = (i) => i % k, ot = (i) => k + (i % k), it = (i) => 2 * k + (i % k), is = (i) => 3 * k + (i % k);
  const f = [[o.map((_, i) => ob(i)).reverse()], [o.map((_, i) => ot(i)), o.map((_, i) => it(i)).reverse()], [o.map((_, i) => is(i))]];
  for (let i = 0; i < k; i++) { f.push([[ob(i), ob(i + 1), ot(i + 1), ot(i)]]); f.push([[it(i), it(i + 1), is(i + 1), is(i)]]); }
  return { v, f };
}

// ---------- making and reading ----------
// the shape a recipe makes
export function make(r) {
  const p = r.params || {};
  if (r.type === "wall") return prism(wallFootprint(p), 0, Math.max(0.1, p.height || 280));
  if (r.type === "slab") return prism([p.outline || [[0, 0], [100, 0], [100, 100], [0, 100]]], 0, Math.max(0.1, p.thickness || 20));
  if (r.type === "room") return prism([p.outline || [[0, 0], [100, 0], [100, 100], [0, 100]]], 0, Math.max(0.1, p.height || 280));
  if (r.type === "column") {
    const w = Math.max(0.1, p.width || 30), d = Math.max(0.1, p.depth || 30), h = Math.max(0.1, p.height || 280);
    if (p.round) return M.cylinder(w / 2, h, 32);
    return prism([[[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]]], 0, h);
  }
  if (r.type === "beam") {
    const [a, b] = (p.path && p.path.length >= 2 ? p.path : [[0, 0], [100, 0]]), w = Math.max(1, p.width || 25), d = Math.max(1, p.depth || 50);
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [-(b[1] - a[1]) / L * w / 2, (b[0] - a[0]) / L * w / 2];
    return prism([[[a[0] + n[0], a[1] + n[1]], [a[0] - n[0], a[1] - n[1]], [b[0] - n[0], b[1] - n[1]], [b[0] + n[0], b[1] + n[1]]]], -d, d);
  }
  if (r.type === "footing") return prism([p.outline || [[0, 0], [100, 0], [100, 100], [0, 100]]], -Math.max(1, p.thickness || 60), Math.max(1, p.thickness || 60));
  if (r.type === "stairs") return join(stairPlan(p).pieces.map(([ring, at, c0, c1]) => sweep(ring, at, c0, c1)));
  if (r.type === "roof") {
    const o = roofOutline(p), t = Math.max(0.1, p.thickness || 20), form = p.form || "flat";
    if (form === "flat" || !(roofPitch(p) > 0)) return (p.parapet > 0 && terrace(o, t, p.parapet, 20)) || prism([o], 0, t);
    return roofSolid(o, roofPlanes(o, form, Math.tan(roofPitch(p) * Math.PI / 180), t));
  }
  return null;
}
// the sizes of a free shape that is a straight prism standing on z = 0 (a box, a drawn outline
// pulled up): its outline and its height, or null
export function prismOf(m) {
  if (!M.isClosed(m)) return null;
  const b = M.bounds(m.v), h = b.hi[2] - b.lo[2], tol = 1e-3 * Math.max(1, h);
  if (Math.abs(b.lo[2]) > tol || h <= 0) return null;
  let bottom = -1, top = 0;
  for (let i = 0; i < m.f.length; i++) {
    const n = M.faceNormal(m, i);
    if (n[2] < -0.999) { if (bottom >= 0) return null; bottom = i; }
    else if (n[2] > 0.999) top++;
    else if (Math.abs(n[2]) > 1e-3) return null;
  }
  if (bottom < 0 || top !== 1 || m.f[bottom].length !== 1) return null;
  const outline = ccw(m.f[bottom][0].map(i => [m.v[i][0], m.v[i][1]]));
  return { outline, height: h };
}
// what a free shape is as a sized one of this kind, or null (it stays a free shape)
export function recognise(kind, m) {
  const pr = prismOf(m);
  if (!pr) return null;
  const o = pr.outline;
  const rect = o.length === 4 && o.every((a, i) => { const b = o[(i + 1) % 4], c = o[(i + 2) % 4]; return Math.abs((b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1])) < 1e-3 * Math.hypot(b[0] - a[0], b[1] - a[1]) * Math.hypot(c[0] - b[0], c[1] - b[1]); });
  if (kind === "slab") return { type: "slab", params: { outline: o, thickness: pr.height } };
  if (kind === "room") return { type: "room", params: { outline: o, height: pr.height } };
  if (kind === "column" && o.length >= 12) {
    // a round column: every corner as far from the middle (the origin)
    const rs = o.map(q => Math.hypot(q[0], q[1])), R = rs.reduce((s, x) => s + x, 0) / rs.length;
    if (R > 0 && rs.every(x => Math.abs(x - R) < 1e-3 * R)) return { type: "column", params: { width: 2 * R, depth: 2 * R, height: pr.height, round: true } };
  }
  if (!rect) return null;
  const e1 = [o[1][0] - o[0][0], o[1][1] - o[0][1]], e2 = [o[2][0] - o[1][0], o[2][1] - o[1][1]];
  const l1 = Math.hypot(...e1), l2 = Math.hypot(...e2);
  if (kind === "column") {
    // a column's width and depth along x and y: only when its sides run along them
    if (Math.abs(e1[0] * e1[1]) > 1e-6 * l1 * l1) return null;
    const c = [(o[0][0] + o[2][0]) / 2, (o[0][1] + o[2][1]) / 2];
    if (Math.hypot(...c) > 1e-3 * Math.max(l1, l2)) return null;
    return { type: "column", params: { width: Math.abs(e1[0]) + Math.abs(e2[0]), depth: Math.abs(e1[1]) + Math.abs(e2[1]), height: pr.height } };
  }
  if (kind === "wall") {
    // its path: through the middle of the long sides
    const [a, b, c, d] = l1 >= l2 ? [o[0], o[1], o[2], o[3]] : [o[1], o[2], o[3], o[0]];
    const p0 = [(a[0] + d[0]) / 2, (a[1] + d[1]) / 2], p1 = [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2];
    return { type: "wall", params: { path: [p0, p1], closed: false, thickness: Math.min(l1, l2), height: pr.height } };
  }
  return null;
}
// a push or pull of face fi by d expressed as a change of sizes -> new params, or null (it cannot)
export function pushSizes(r, m, fi, d) {
  const n = M.faceNormal(m, fi), p = r.params;
  const up = n[2] > 0.999, side = Math.abs(n[2]) < 1e-3;
  if (r.type === "wall") {
    if (up) return { ...p, height: Math.max(0.1, p.height + d) };
    if (!side || p.closed || p.path.length !== 2) return null;
    const [a, b] = p.path, dir = [b[0] - a[0], b[1] - a[1]], L = Math.hypot(...dir), u = [dir[0] / L, dir[1] / L], along = n[0] * u[0] + n[1] * u[1];
    const { joined, ...q } = p;   // (the joins are made again after this)
    // an end: longer or shorter
    if (Math.abs(along) > 0.999) return along > 0 ? { ...q, path: [a, [b[0] + u[0] * d, b[1] + u[1] * d]] } : { ...q, path: [[a[0] - u[0] * d, a[1] - u[1] * d], b] };
    // a side: thicker or thinner, the other side staying (the path moves with the face it is on)
    if (Math.abs(along) < 1e-3) {
      const left = -n[0] * u[1] + n[1] * u[0] > 0, j = p.justify;
      const k = j === "left" ? (left ? 1 : 0) : j === "right" ? (left ? 0 : 1) : 0.5, s = [n[0] * d * k, n[1] * d * k];
      return { ...q, thickness: Math.max(0.1, p.thickness + d), path: p.path.map(t => [t[0] + s[0], t[1] + s[1]]) };
    }
    return null;
  }
  if (r.type === "slab") return up ? { ...p, thickness: Math.max(0.1, p.thickness + d) } : null;
  if (r.type === "room" || r.type === "column") return up ? { ...p, height: Math.max(0.1, p.height + d) } : null;
  return null;
}
// what the panel and the checks read (numbers in cm, cm², cm³; a stair's ok and footprint too)
export function measures(r) {
  const p = r.params;
  if (r.type === "wall") return { length: pathLength(p.path, p.closed), thickness: p.thickness, height: p.height };
  if (r.type === "slab") return { area: polyArea(p.outline), thickness: p.thickness };
  if (r.type === "room") return { area: polyArea(p.outline), height: p.height, volume: polyArea(p.outline) * p.height };
  if (r.type === "column") {
    const w = p.width, d = p.round ? p.width : p.depth, a = p.round ? Math.PI * w * w / 4 : w * d;
    return { width: w, depth: d, height: p.height, area: a, volume: a * p.height };
  }
  if (r.type === "beam") {
    const [a, b] = p.path || [[0, 0], [100, 0]], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return { length: L, width: p.width, depth: p.depth, volume: L * p.width * p.depth };
  }
  if (r.type === "footing") { const A = polyArea(p.outline || []); return { area: A, thickness: p.thickness, volume: A * p.thickness }; }
  if (r.type === "stairs") {
    const s = stairPlan(p), blondel = 2 * s.r + s.g;
    return { risers: s.n, riser: s.r, tread: s.g, blondel, ok: blondel >= 60 && blondel <= 65 && s.r <= 19 && s.g >= 25,
      footprint: s.footprint, area: polyArea(s.footprint), height: s.rise, width: s.w, landing: s.landed ? s.ld : 0, run: s.g * (s.landed ? s.n - 2 : s.n - 1) };
  }
  if (r.type === "roof") {
    const o = roofOutline(p), t = Math.max(0.1, p.thickness || 20), pitch = roofPitch(p), form = p.form || "flat", area = polyArea(o);
    if (form === "flat" || !(pitch > 0)) { const h = t + (p.parapet > 0 ? p.parapet : 0); return { area, thickness: t, height: h, ridge: h, pitch: 0, roofArea: area }; }
    // the top's highest point: at a corner, where an edge crosses a crease, or where three planes meet
    const P = roofPlanes(o, form, Math.tan(pitch * Math.PI / 180), t), cand = o.slice();
    o.forEach((a, i) => {
      const b = o[(i + 1) % o.length];
      for (let x = 0; x < P.length; x++) for (let y = x + 1; y < P.length; y++) {
        const f = (q) => (P[x][0] - P[y][0]) * q[0] + (P[x][1] - P[y][1]) * q[1] + P[x][2] - P[y][2], fa = f(a), fb = f(b);
        if (fa * fb < 0) { const u = fa / (fa - fb); cand.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]); }
      }
    });
    for (let x = 0; x < P.length; x++) for (let y = x + 1; y < P.length; y++) for (let z = y + 1; z < P.length; z++) {
      const a1 = P[x][0] - P[y][0], b1 = P[x][1] - P[y][1], c1 = P[y][2] - P[x][2], a2 = P[x][0] - P[z][0], b2 = P[x][1] - P[z][1], c2 = P[z][2] - P[x][2], det = a1 * b2 - a2 * b1;
      if (Math.abs(det) > 1e-12) { const q = [(c1 * b2 - c2 * b1) / det, (a1 * c2 - a2 * c1) / det]; if (M.inPoly(q, o)) cand.push(q); }
    }
    const ridge = Math.max(...cand.map(q => zOf(P, q[0], q[1])));
    return { area, thickness: t, height: ridge, ridge, pitch, roofArea: area / Math.cos(pitch * Math.PI / 180) };
  }
  return {};
}
