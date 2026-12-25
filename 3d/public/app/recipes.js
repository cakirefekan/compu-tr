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
//   room:   {outline: [[x, y], ...], holes?: [[[x, y], ...], ...], height} (holes: a stair well over the room's floor)
//   column: {width, depth, height, round?}  (round: a circle, its diameter the width)
//   stairs: {rise, run, width, shape, landing, gap?, walls?}  (rise: floor to floor; run: the treads'
//           total going, landings left out; shape "straight" | "L" | "U"; landing: its depth, 0 = none on
//           a straight flight, the width on an L or a U; gap: the well between a U's two flights, 15 by
//           default; walls: where the walls are, "outer" (a U's default: its outer sides), "left" (the
//           default of the others: on the left going up), "right" or "none"; the rails go on the open sides)
//   roof:   {outline, pitch, form, overhang, thickness, parapet}  (pitch in degrees; form "flat" |
//           "shed" | "gable" | "hip"; thickness: the slab of a flat roof, or on a sloped one the covering
//           (tiles, battens, membrane, boarding, rafters) measured square to the roof's planes; a sloped
//           roof is that covering only, over an empty attic, standing on a roof slab at z = 0)
//   beam:   {path: [[x, y], [x, y]], width, depth}  (kiriş: its top at the object's z, the slab's top
//           above it; it hangs depth under it, width across its axis)
//   footing: {outline, thickness}  (temel: a pad, a strip or a raft; its top at the object's z)
import * as M from "./mesh.js";

export const RECIPES = {
  wall: { perPiece: ["path", "closed", "height", "justify"], perType: ["thickness"] },
  slab: { perPiece: ["outline"], perType: ["thickness"] },
  room: { perPiece: ["outline", "holes", "height"], perType: [] },
  column: { perPiece: ["height"], perType: ["width", "depth"] },
  stairs: { perPiece: ["rise", "run", "width", "shape", "landing", "gap", "walls"], perType: [] },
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
// a room's holes (its stair well): rings of 3 points or more
const roomHoles = (p) => (Array.isArray(p.holes) ? p.holes.filter(h => Array.isArray(h) && h.length >= 3) : []);
// a room's net floor area: its outline less its holes
export const roomNetArea = (p) => Math.max(0, polyArea(p.outline || []) - roomHoles(p).reduce((a, h) => a + polyArea(h), 0));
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
// A stair from its sizes: n risers of r = rise / n (n from a 17.5 riser, none over 18), treads of g = run / treads.
// Seen from above it starts at y = 0 and climbs along +y, x from -width/2 to width/2; an L turns to
// +x at its landing, a U comes back along -y beside the first flight, a gap away (x from width/2 + gap
// to 3 width/2 + gap; the landing runs across both and the gap). The last riser is the edge of the floor
// above: the top tread is one riser under it. The footprint is the stair's outline seen from above, the
// gap between a U's flights inside it (the well it needs in the floor above).
export function stairPlan(p) {
  const shape = p.shape === "L" || p.shape === "U" ? p.shape : "straight";
  const rise = Math.max(1, p.rise || 300), w = Math.max(1, p.width || 100);
  const gap = shape === "U" ? Math.max(0, p.gap == null || !Number.isFinite(+p.gap) ? 15 : +p.gap) : 0;
  const landed = shape !== "straight" || p.landing > 0;
  // (never a riser over 18: a rise just short of a whole number of 17.5s would make one)
  const n = Math.max(landed ? 4 : 2, Math.min(40, Math.max(Math.round(rise / 17.5), Math.ceil(rise / 18 - 1e-9)))), r = rise / n;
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
      const s0 = (n1 - 1) * g, y2 = s0 - (n2 - 1) * g, xa = w / 2 + gap, xb = 1.5 * w + gap;
      pieces.push([ring([[y1, s0, n1 * r], ...flight(s0, n1 + 1, n2 - 1, -g)]), alongY, xa, xb]);
      footprint = [[-w / 2, 0], [xa, 0], [xa, y2], [xb, y2], [xb, y1], [-w / 2, y1]];
    }
  }
  return { shape, rise, w, n, r, g, ld, landed, gap, flights: pieces, pieces: castPieces(shape, { n, n1, n2, r, g, ld, w, gap, landed }), footprint: tidy(footprint) };
}
// The stair as it is cast in reinforced concrete: each flight's treads on an inclined waist slab (WAIST
// thick, measured square to its soffit, from the steps' inner corners), each landing a slab of its own;
// the space under them open. The flight that arrives at the floor above gets its last riser up to that
// floor (the slab's edge stands behind it). -> [ring in (s, z), at, c0, c1] like the sweeps above
const WAIST = 15;
function castPieces(shape, { n, n1, n2, r, g, ld, w, gap = 0, landed }) {
  const alongY = (s, z, c) => [c, s, z], alongX = (s, z, c) => [s, c, z];
  const flight = (s0, k0, count, step) => Array.from({ length: count }, (_, i) => [s0 + i * step, s0 + (i + 1) * step, (k0 + i) * r]);
  const slope = r / g, tv = WAIST * Math.sqrt(1 + slope * slope), rise = n * r;
  // a flight's side outline: from its support (the floor, or a landing whose top is base) up the steps, down
  // its head, and back along the soffit to the support's underside
  const waist = (ts, base, top) => {
    if (!ts.length) return null;
    const d = Math.sign(ts[0][1] - ts[0][0]) || 1, a0 = ts[0][0], z0 = ts[0][2], [, bL, zL] = ts.at(-1), zb = base > 0 ? base - WAIST : 0;
    // up the first riser, then the steps (a tread, the riser to the next...)
    const pts = [[a0, zb], ...ts.flatMap(([a, b, z]) => [[a, z], [b, z]])];
    if (top) {
      // the last riser up to the floor above: a plate 2 cm thick at the back of the top tread
      pts.pop(); pts.push([bL - d * 2, zL], [bL - d * 2, rise], [bL, rise]);
    }
    // down the head to the soffit, which runs tv under the line of the steps' inner corners
    pts.push([bL, zL - tv]);
    const sf = a0 + d * (zb - (z0 - r - tv)) / slope;
    if (d * (sf - a0) > 0.01) pts.push([sf, zb]);
    return pts;
  };
  const plate = (sA, sB, z) => [[sA, z - WAIST], [sB, z - WAIST], [sB, z], [sA, z]];
  const out = [];
  if (shape === "straight") {
    if (!landed) { out.push([waist(flight(0, 1, n - 1, g), 0, true), alongY, -w / 2, w / 2]); return out.filter(x => x[0]); }
    const s1 = (n1 - 1) * g;
    out.push([waist(flight(0, 1, n1 - 1, g), 0, false), alongY, -w / 2, w / 2]);
    out.push([plate(s1, s1 + ld, n1 * r), alongY, -w / 2, w / 2]);
    out.push([waist(flight(s1 + ld, n1 + 1, n2 - 1, g), n1 * r, true), alongY, -w / 2, w / 2]);
  } else {
    const s1 = (n1 - 1) * g, y1 = s1 + ld;
    out.push([waist(flight(0, 1, n1 - 1, g), 0, false), alongY, -w / 2, w / 2]);
    if (shape === "L") {
      out.push([plate(s1, y1, n1 * r), alongY, -w / 2, w / 2]);
      out.push([waist(flight(w / 2, n1 + 1, n2 - 1, g), n1 * r, true), alongX, y1 - w, y1]);
    } else {
      out.push([plate(s1, y1, n1 * r), alongY, -w / 2, 1.5 * w + gap]);
      out.push([waist(flight(s1, n1 + 1, n2 - 1, -g), n1 * r, true), alongY, w / 2 + gap, 1.5 * w + gap]);
    }
  }
  return out.filter(x => x[0] && x[0].length >= 3);
}
// a ring in an upright plane pulled across from c0 to c1: a closed solid
function sweep(ring, at, c0, c1) {
  const k = ring.length, v = [...ring.map(([s, z]) => at(s, z, c0)), ...ring.map(([s, z]) => at(s, z, c1))];
  const f = [[ring.map((_, i) => i)], [ring.map((_, i) => k + i).reverse()]];
  for (let i = 0; i < k; i++) { const j = (i + 1) % k; f.push([[i, k + i, k + j, j]]); }
  const m = { v, f };
  return M.volume(m) < 0 ? { v, f: f.map(face => face.map(l => l.slice().reverse())) } : m;
}
// a round bar (seg sides, radius rad) from A to B, points in space: a closed solid
function rod(A, B, rad, seg = 8) {
  const d = M.sub(B, A), L = M.len(d);
  if (L < 1e-6) return null;
  const u = M.mul(d, 1 / L), e1 = M.norm(M.cross(u, Math.abs(u[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])), e2 = M.cross(u, e1);
  const ring = Array.from({ length: seg }, (_, i) => { const t = (2 * i + 1) * Math.PI / seg; return [rad * Math.cos(t), rad * Math.sin(t)]; });
  return sweep(ring, (x, y, c) => M.add(A, M.add(M.add(M.mul(e1, x), M.mul(e2, y)), M.mul(u, c))), 0, L);
}
// an upright square bar s wide round (x, y), from z0 to z1
const upright = (x, y, z0, z1, s) => (z1 - z0 > 0.01 ? prism([[[x - s / 2, y - s / 2], [x + s / 2, y - s / 2], [x + s / 2, y + s / 2], [x - s / 2, y + s / 2]]], z0, z1 - z0) : null);

// A stair's flights and landings, for its rails: each flight's treads [s0, s1, z] (at: (s, z, c) ->
// [x, y, z]), its sides c0, c1, the side on the right going up; each landing's edges that no flight
// crosses: [P, Q] with the normal into the landing, its top z, and the side ("left" or "right" going up)
function stairRuns(p) {
  const sp = stairPlan(p), { shape, n, r, g, ld, w, gap } = sp, n1 = Math.ceil(n / 2), n2 = n - n1;
  const flight = (s0, k0, count, step) => Array.from({ length: count }, (_, i) => [s0 + i * step, s0 + (i + 1) * step, (k0 + i) * r]);
  const alongY = (s, z, c) => [c, s, z], alongX = (s, z, c) => [s, c, z];
  const F = [], E = [], fl = (ts, at, c0, c1, right) => F.push({ ts, at, c0, c1, right });
  const edge = (P, Q, nIn, z, side) => E.push({ P, Q, n: nIn, z, side });
  const s1 = (n1 - 1) * g, z = n1 * r;
  if (shape === "straight" && !sp.landed) fl(flight(0, 1, n - 1, g), alongY, -w / 2, w / 2, w / 2);
  else if (shape === "straight") {
    fl(flight(0, 1, n1 - 1, g), alongY, -w / 2, w / 2, w / 2);
    fl(flight(s1 + ld, n1 + 1, n2 - 1, g), alongY, -w / 2, w / 2, w / 2);
    edge([w / 2, s1], [w / 2, s1 + ld], [-1, 0], z, "right");
    edge([-w / 2, s1], [-w / 2, s1 + ld], [1, 0], z, "left");
  } else {
    const y1 = s1 + ld;
    fl(flight(0, 1, n1 - 1, g), alongY, -w / 2, w / 2, w / 2);
    if (shape === "L") {
      // the second flight goes along +x: its right is -y
      fl(flight(w / 2, n1 + 1, n2 - 1, g), alongX, y1 - w, y1, y1 - w);
      edge([-w / 2, s1], [-w / 2, y1], [1, 0], z, "left");
      edge([-w / 2, y1], [w / 2, y1], [0, -1], z, "left");
      if (ld > w + 0.5) edge([w / 2, s1], [w / 2, y1 - w], [-1, 0], z, "right");
    } else {
      // the second flight comes back along -y: its right is -x, the gap
      const xa = w / 2 + gap, xb = 1.5 * w + gap;
      fl(flight(s1, n1 + 1, n2 - 1, -g), alongY, xa, xb, xa);
      edge([-w / 2, s1], [-w / 2, y1], [1, 0], z, "left");
      edge([-w / 2, y1], [xb, y1], [0, -1], z, "left");
      edge([xb, s1], [xb, y1], [-1, 0], z, "left");
      if (gap > 0.5) edge([w / 2, s1], [xa, s1], [0, 1], z, "right");
    }
  }
  return { sp, F, E };
}
const RAIL_COLOR = "#4a4f57";
// A stair's rails, in its own frame: on the open side of each flight a handrail (küpeşte, a round bar 5
// across) with its top 90 over the line of the nosings, posts (dikme) at its ends and at most every 120
// along it, and balusters (korkuluk) between them, 12 clear at most; along the open edges of a landing
// the same, its top 110 over the landing. walls says where the walls are (see stairs above).
// -> [{part, name: {tr, en}, color, mesh}]: "handrail", "posts", "balusters"
// opt.fin: the finish on the treads and landings (the heights are over the finished nosings); opt.wallAt(x, y):
// is there a wall at this point (the stair's frame)? Given, it decides which sides are open: a side with
// no wall just beside it gets a rail, whatever walls says.
export function stairRails(p, opt = {}) {
  const { sp, F, E } = stairRuns(p), { r, g } = sp, fin = opt.fin || 0, wallAt = opt.wallAt;
  const walls = ["outer", "left", "right", "none"].includes(p.walls) ? p.walls : sp.shape === "U" ? "outer" : "left";
  const agreed = walls === "none" ? ["left", "right"] : walls === "right" ? ["left"] : ["right"];
  // a side is open where no wall stands 8 beyond it (at its middle and near both ends)
  const openAt = (side, pts) => wallAt ? !pts.every(q => wallAt(q[0], q[1])) : agreed.includes(side);
  // rail: "bars" (posts and balusters) or "glass" (a toughened glass panel under the handrail, held at its foot)
  const glassy = p.rail === "glass", RAD = 2.5, IN = 4, bars = [], posts = [], bal = [], panes = [];
  // posts at both ends of a run (u from 0 to L) and at most every 120 along it (f: the rail's length
  // per unit of u), balusters between them at most 14 apart (12 clear)
  const run = (L, f, xy, zBase, zRail) => {
    if (L < 8) return;
    // a glass panel 1.2 thick from 5 over the nosing line to just under the rail (no posts, no balusters)
    if (glassy) { const a = xy(3), b = xy(L - 3), za = zRail(3) - RAD - 2, zb = zRail(L - 3) - RAD - 2, h = Math.max(20, za - (zBase(3) + 5)); panes.push(timber(a, b, 0.6, za, zb, h)); return; }
    const m = Math.max(1, Math.ceil((L - 6) * f / 120)), us = Array.from({ length: m + 1 }, (_, j) => 3 + (L - 6) * j / m);
    for (const u of us) posts.push(upright(...xy(u), zBase(u), zRail(u), 4));
    for (let j = 0; j < m; j++) {
      const d = us[j + 1] - us[j], q = Math.max(0, Math.ceil(d / 14) - 1);
      for (let i = 1; i <= q; i++) { const u = us[j] + d * i / (q + 1); bal.push(upright(...xy(u), zBase(u), zRail(u) - RAD, 2)); }
    }
  };
  // each handrail's ends: it runs on 30 level past the first and the last step (TS 9111), and on a landing
  // the rails of two flights on the same side are joined (one rail round the turn)
  const ends = [];
  F.forEach((fl, fi) => {
    const { ts, at, c0, c1, right } = fl, a0 = ts[0][0], z0 = ts[0][2], bL = ts.at(-1)[1], d = Math.sign(bL - a0) || 1, L = Math.abs(bL - a0);
    for (const side of ["left", "right"]) {
      const c = side === "right" ? right : right === c1 ? c0 : c1, cr = c === c1 ? c1 - IN : c0 + IN, out = c === c1 ? c1 + 8 : c0 - 8;
      if (!openAt(side, [0.15, 0.5, 0.85].map(k => at(a0 + d * L * k, 0, out)))) continue;
      const zRail = (u) => z0 + fin + u * r / g + 90 - RAD, s = (u) => a0 + d * u;
      const zBase = (u) => ts[Math.max(0, Math.min(ts.length - 1, Math.floor(u / g)))][2] + fin;
      bars.push(rod(at(a0, zRail(0), cr), at(bL, zRail(L), cr), RAD));
      run(L, Math.hypot(1, r / g), (u) => at(s(u), 0, cr).slice(0, 2), zBase, zRail);
      // (at the foot the rail ends on its post, over the first nosing: a run on into the hall would cut its way)
      if (fi === F.length - 1) bars.push(rod(at(bL, zRail(L), cr), at(bL + d * 30, zRail(L), cr), RAD));
      ends.push({ fi, side, start: at(a0, zRail(0), cr), end: at(bL, zRail(L), cr) });
    }
  });
  // (on a U stair the outer sides are 2 m apart across the landing: only the inner rails, along the gap, meet)
  for (const e of ends) { if (sp.shape === "U" && e.side !== "right") continue; const n = ends.find(x => x.fi === e.fi + 1 && x.side === e.side); if (n) bars.push(rod(e.end, n.start, RAD)); }
  for (const e of E) {
    const L = Math.hypot(e.Q[0] - e.P[0], e.Q[1] - e.P[1]), t = [(e.Q[0] - e.P[0]) / L, (e.Q[1] - e.P[1]) / L];
    if (!openAt(e.side, [0.15, 0.5, 0.85].map(k => [e.P[0] + t[0] * L * k - e.n[0] * 8, e.P[1] + t[1] * L * k - e.n[1] * 8]))) continue;
    const xy = (u) => [e.P[0] + t[0] * u + e.n[0] * IN, e.P[1] + t[1] * u + e.n[1] * IN], zr = e.z + fin + 110 - RAD;
    bars.push(rod([...xy(0), zr], [...xy(L), zr], RAD));
    run(L, 1, xy, () => e.z + fin, () => zr);
  }
  const out = [];
  const add = (part, tr, en, list) => { list = list.filter(Boolean); if (list.length) out.push({ part, name: { tr, en }, color: RAIL_COLOR, mesh: join(list) }); };
  add("handrail", "Küpeşte", "Handrail", bars);
  add("posts", "Dikmeler", "Posts", posts);
  add("balusters", "Korkuluk", "Balusters", bal);
  { const list = panes.filter(Boolean); if (list.length) out.push({ part: "glass", name: { tr: "Cam korkuluk", en: "Glass balustrade" }, color: "#bcd6e6", opacity: 0.35, mesh: join(list) }); }
  return out;
}
// The well a stair needs in the floor above: its footprint's edges in the stair's frame, [{a: [x, y],
// b: [x, y], arrival}], counter-clockwise; arrival marks the edge the top flight arrives on (its last
// riser stands there: no guard on it; the others want a 110 guard at the floor above)
export function wellEdges(p) {
  const sp = stairPlan(p), { shape, n, g, w, gap, ld } = sp, n1 = Math.ceil(n / 2), n2 = n - n1, fp = sp.footprint;
  let A, B;
  if (shape === "straight") { const L = Math.max(...fp.map(q => q[1])); A = [w / 2, L]; B = [-w / 2, L]; }
  else if (shape === "L") { const y1 = (n1 - 1) * g + ld, x2 = w / 2 + (n2 - 1) * g; A = [x2, y1 - w]; B = [x2, y1]; }
  else { const y2 = (n1 - 1) * g - (n2 - 1) * g; A = [w / 2 + gap, y2]; B = [1.5 * w + gap, y2]; }
  const out = [];
  fp.forEach((a, i) => {
    const b = fp[(i + 1) % fp.length], d = sub2(b, a), L = Math.hypot(...d), u = [d[0] / L, d[1] / L];
    const along = (q) => dot2(sub2(q, a), u), off = (q) => Math.abs(d[0] * (q[1] - a[1]) - d[1] * (q[0] - a[0])) / L;
    const ta = along(A), tb = along(B);
    if (off(A) > 1e-6 || off(B) > 1e-6 || Math.min(ta, tb) < -1e-6 || Math.max(ta, tb) > L + 1e-6) { out.push({ a, b, arrival: false }); return; }
    const t0 = Math.max(0, Math.min(ta, tb)), t1 = Math.min(L, Math.max(ta, tb)), pt = (t) => [a[0] + u[0] * t, a[1] + u[1] * t];
    if (t0 > 1e-6) out.push({ a, b: pt(t0), arrival: false });
    out.push({ a: t0 > 1e-6 ? pt(t0) : a, b: t1 < L - 1e-6 ? pt(t1) : b, arrival: true });
    if (t1 < L - 1e-6) out.push({ a: pt(t1), b, arrival: false });
  });
  return out;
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
// A sloped roof's covering as one closed shell: its top the lowest of the planes over the outline, its
// underside D under it (all the planes slope alike, so that is the covering's thickness measured square
// to each of them), upright edges. The outline is cut in triangles, each triangle into the parts where
// one plane is lowest; fromTriangles makes flat faces of them again.
function roofShell(o, P, D) {
  const pts = [], at = new Map(), tris = [], q = 1e-4;
  const id = (x, y, z) => {
    const kx = Math.round(x / q), ky = Math.round(y / q), kz = Math.round(z / q);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let l = -1; l <= 1; l++) {
      const hit = at.get((kx + i) + "," + (ky + j) + "," + (kz + l));
      if (hit !== undefined && Math.hypot(pts[hit][0] - x, pts[hit][1] - y, pts[hit][2] - z) < 1e-6) return hit;
    }
    at.set(kx + "," + ky + "," + kz, pts.length); pts.push([x, y, z]); return pts.length - 1;
  };
  const top = (x, y) => id(x, y, zOf(P, x, y)), bot = (x, y) => id(x, y, zOf(P, x, y) - D);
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
  // the edges, upright from the underside to the top, facing out (the outline runs counter-clockwise)
  o.forEach((a, i) => {
    const b = o[(i + 1) % o.length], us = [0, ...breaks(a, b), 1].map(u => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]);
    for (let j = 0; j + 1 < us.length; j++) {
      const [p, r] = [us[j], us[j + 1]], p0 = bot(...p), r0 = bot(...r), r1 = top(...r), p1 = top(...p);
      tris.push([p0, r0, r1], [p0, r1, p1]);
    }
  });
  // the top and the underside: each triangle where each plane is lowest, fanned round its middle
  const flat = { v: o.map(([x, y]) => [x, y, 0]), f: [[o.map((_, i) => i)]] };
  for (const t of M.triangulate(flat).tris) {
    const tri = t.map(i => o[i]);
    P.forEach((pi, i) => {
      let piece = tri;
      P.forEach((pj, j) => { if (j !== i && piece.length) piece = clipHalf(piece, [pi[0] - pj[0], pi[1] - pj[1], pi[2] - pj[2]]); });
      piece = piece.filter((a, k) => Math.hypot(a[0] - piece[(k + 1) % piece.length][0], a[1] - piece[(k + 1) % piece.length][1]) > 1e-7);
      if (piece.length < 3 || polyArea(piece) < 1e-9) return;
      const cx = piece.reduce((s, a) => s + a[0], 0) / piece.length, cy = piece.reduce((s, a) => s + a[1], 0) / piece.length, up = area2(piece) > 0;
      for (const [f, flip] of [[top, false], [bot, true]]) {
        const ids = piece.map(([x, y]) => f(x, y)), mid = f(cx, cy);
        ids.forEach((a, k) => { const b = ids[(k + 1) % ids.length]; tris.push(up !== flip ? [mid, a, b] : [mid, b, a]); });
      }
    });
  }
  return M.fromTriangles(pts.flat(), tris.flat());
}
// How a sloped roof is built on its slab (z = 0), from the inside out: insulation on the slab, a wall
// plate (taban) 10 x 10 along the outline 15 in, rafters (mertek) 5 x 10 resting on its top outer edge
// and on the ridge purlin, the covering (thickness) on the rafters. That fixes the planes: the covering's
// top is e over the eaves (the outline with its overhang). -> null for a flat roof
const BOARD = 2.4, PLATE = { inset: 15, w: 10, h: 10 }, RAFTER = { w: 5, h: 10, step: 50 }, PURLIN = { w: 10, h: 14 }, POST = { w: 10, step: 200 }, INSUL = 8, CAP = { w: 18, h: 6 };
function roofGeom(p) {
  const o = roofOutline(p), t = Math.max(0.1, p.thickness || 20), form = p.form || "flat", pitch = roofPitch(p);
  if (form === "flat" || !(pitch > 0)) return null;
  const a = pitch * Math.PI / 180, k = Math.tan(a), cos = Math.cos(a), oh = p.overhang > 0 ? p.overhang : 0;
  // under the covering (tiles, battens): the boarding with its underlay (OSB and a breathable membrane), BOARD thick
  const D = t / cos, B = BOARD / cos, hv = RAFTER.h / cos, e = PLATE.h + D + B + hv - k * (oh + PLATE.inset);
  return { o, t, form, pitch, k, D, B, hv, e, base: tidy(ccw(p.outline || [[0, 0], [600, 0], [600, 400], [0, 400]])), P: roofPlanes(o, form, k, e) };
}
// where the line Q + t d is inside the polygon: [[t0, t1], ...]
function lineIn(poly, Q, d) {
  const ts = [], cr = (a, b) => a[0] * b[1] - a[1] * b[0];
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length], fa = cr(d, sub2(a, Q)), fb = cr(d, sub2(b, Q));
    if ((fa > 0) !== (fb > 0)) { const e = sub2(b, a), den = cr(d, e); if (Math.abs(den) > 1e-12) ts.push(cr(sub2(a, Q), e) / den); }
  });
  ts.sort((x, y) => x - y);
  const out = [];
  for (let i = 0; i + 1 < ts.length; i += 2) out.push([ts[i], ts[i + 1]]);
  return out;
}
const within = (list, lo, hi) => list.map(([a, b]) => [Math.max(a, lo), Math.min(b, hi)]).filter(([a, b]) => b >= a - 1e-9);
// a straight timber from A to B (plan points), hw either side of that line, its top at zA, zB (level
// across), h deep, its ends and sides upright: a closed solid
function timber(A, B, hw, zA, zB, h) {
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]);
  if (L < 1e-6) return null;
  const u = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], n = [-u[1], u[0]];
  return sweep([[0, zA - h], [L, zB - h], [L, zB], [0, zA]], (s, z, c) => [A[0] + u[0] * s + n[0] * c, A[1] + u[1] * s + n[1] * c, z], -hw, hw);
}
// What a sloped roof is made of under and round its covering, in its own frame (as make): [{part, name:
// {tr, en}, color, mesh}]; [] for a flat roof. "insulation" 8 on the slab inside the wall plate (holes for
// the posts); "wallplate" 10 x 10 along the outline 15 in; "ridge" the ridge purlin 10 x 14 under the
// rafters along the ridge (a shed: along its high side); "posts" 10 x 10 from the slab up to it, at its
// ends and at most every 200 (a pyramid: one king post); "rafters" 5 x 10 at most 50 apart in each plane
// under the covering, from the fascia up to the ridge or the hips (shorter on a hip's planes), and a hip
// rafter 10 x 14 under each hip; "fascia" 2 x 20 along the eaves under the covering's edge; "gutter"
// 12 x 10 outside the eaves, just under the fascia's top
const TIMBER = "#a9825a";
export function roofParts(p) {
  const G = roofGeom(p);
  if (!G) return [];
  const { o, P, k, D, B: DB, hv, e, base } = G, zU = (x, y) => zOf(P, x, y) - D - DB;
  const plateOut = offsetLine(base, PLATE.inset, true), plateIn = offsetLine(base, PLATE.inset + PLATE.w, true), back = offsetLine(o, 7, true);
  const postIn = offsetLine(base, PLATE.inset + PLATE.w + POST.w / 2 + 5, true);
  const grad = (i) => [P[i][0], P[i][1]], opp = (i, j) => Math.abs(P[i][0] + P[j][0]) + Math.abs(P[i][1] + P[j][1]) < 1e-12;
  const perp = (i, j) => Math.abs(dot2(grad(i), grad(j))) < 1e-12 && Math.hypot(...grad(j)) > 0;
  const at = (Q, d, t) => [Q[0] + d[0] * t, Q[1] + d[1] * t];
  // along Q + t d: where plane i is lowest [lo, hi], and the plane that ends it at hi
  const lowest = (i, Q, d, skip = -1) => {
    let lo = -Infinity, hi = Infinity, by = -1;
    P.forEach((pm, m) => {
      if (m === i || m === skip) return;
      const al = (P[i][0] - pm[0]) * d[0] + (P[i][1] - pm[1]) * d[1], be = (P[i][0] - pm[0]) * Q[0] + (P[i][1] - pm[1]) * Q[1] + P[i][2] - pm[2];
      if (Math.abs(al) < 1e-12) { if (be > 1e-9 * (1 + Math.abs(P[i][2]))) lo = Infinity; return; }
      const t = -be / al;
      if (al > 0) { if (t < hi) { hi = t; by = m; } } else if (t > lo) lo = t;
    });
    return { lo, hi, by };
  };
  // a crease: the line where planes i and j meet
  const crease = (i, j) => {
    const A = P[i][0] - P[j][0], B = P[i][1] - P[j][1], C = P[i][2] - P[j][2], l2 = A * A + B * B;
    return { Q: [-A * C / l2, -B * C / l2], d: unit2([-B, A]) };
  };
  const rafters = [], hips = [], ridges = [], posts = [];
  // the hips: a hip rafter under each, its top level across and touching the covering's underside
  const hipDrop = PURLIN.w / 2 * k / Math.SQRT2, hipDeep = PURLIN.h * Math.hypot(1, k / Math.SQRT2);
  let apex = null;
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
    if (!perp(i, j)) continue;
    const { Q, d } = crease(i, j), lw = lowest(i, Q, d, j);
    for (let [ta, tb] of within(lineIn(back, Q, d), lw.lo, lw.hi)) {
      // its foot cut back so that its corners stay inside the fascia
      if (zU(...at(Q, d, ta)) < zU(...at(Q, d, tb))) ta += PURLIN.w; else tb -= PURLIN.w;
      if (tb - ta < 10) continue;
      const A = at(Q, d, ta), B = at(Q, d, tb);
      hips.push(timber(A, B, PURLIN.w / 2, zU(...A) - hipDrop, zU(...B) - hipDrop, hipDeep));
    }
  }
  // the ridge: where two opposite planes meet; a shed's high side
  const lines = [];
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) if (opp(i, j)) { const c = crease(i, j), lw = lowest(i, c.Q, c.d, j); lines.push({ ...c, lo: lw.lo, hi: lw.hi }); }
  if (P.length === 1) {
    const g = unit2(grad(0)), sMax = Math.max(...base.map(q => dot2(g, q)));
    lines.push({ Q: [g[0] * (sMax - PLATE.inset - PLATE.w - POST.w / 2 - 5), g[1] * (sMax - PLATE.inset - PLATE.w - POST.w / 2 - 5)], d: [-g[1], g[0]], lo: -Infinity, hi: Infinity });
  }
  const postsAt = (Q, d, ta, tb, zTop) => {
    const L = tb - ta, m = L < 1 ? 0 : Math.ceil(L / POST.step - 1e-6);
    for (let j = 0; j <= m; j++) { const q = at(Q, d, m ? ta + L * j / m : (ta + tb) / 2); if (!posts.some(o => Math.hypot(o.q[0] - q[0], o.q[1] - q[1]) < 5)) posts.push({ q, z: zTop(q) }); }
  };
  for (const { Q, d, lo, hi } of lines) {
    if (!(hi > lo - 1e-6)) continue;
    if (hi - lo < 1) {
      // a pyramid: one king post under the hips' meeting
      const q = at(Q, d, (lo + hi) / 2);
      if (!apex && M.inPoly(q, postIn)) { apex = q; posts.push({ q, z: zU(...q) - hipDrop - hipDeep }); }
      continue;
    }
    const zTop = (q) => zU(...q) - hv - PURLIN.w / 2 * k;
    for (const [ta, tb] of within(lineIn(plateOut, Q, d), lo, hi)) ridges.push(timber(at(Q, d, ta), at(Q, d, tb), PURLIN.w / 2, zTop(at(Q, d, ta)), zTop(at(Q, d, tb)), PURLIN.h));
    for (const [ta, tb] of within(lineIn(postIn, Q, d), lo, hi)) postsAt(Q, d, ta, tb, (q) => zTop(q) - PURLIN.h);
  }
  // the purlins (aşık): one along each plane halfway up between the eaves and the top, under its rafters,
  // meeting the others at the hips; posts under them (on the slab) at most every 200
  const purlins = [], caps = [], soles = [];
  {
    const peaks = [];
    for (const { Q, d, lo, hi } of lines) for (const [ta, tb] of within(lineIn(o, Q, d), lo, hi)) peaks.push(at(Q, d, ta), at(Q, d, tb));
    if (apex) peaks.push(apex);
    if (!peaks.length) peaks.push(...o);
    const zPeak = Math.max(...peaks.map(q => zOf(P, q[0], q[1]))), oh = p.overhang > 0 ? p.overhang : 0, zPlate = e + k * (oh + PLATE.inset);
    P.forEach((pl, i) => {
      const gl = Math.hypot(pl[0], pl[1]); if (!(gl > 0) || zPeak - zPlate < 60) return;
      // halfway between the wall plate and the top (the rafters' two spans equal)
      const g = [pl[0] / gl, pl[1] / gl], c = [-g[1], g[0]], zm = (zPlate + zPeak) / 2, Q = [g[0] * (zm - pl[2]) / gl, g[1] * (zm - pl[2]) / gl];
      const lw = lowest(i, Q, c), top = zm - D - DB - hv - PURLIN.w / 2 * k;
      for (const [ta, tb] of within(lineIn(back, Q, c), lw.lo, lw.hi)) {
        if (tb - ta < 30) continue;
        purlins.push(timber(at(Q, c, ta), at(Q, c, tb), PURLIN.w / 2, top, top, PURLIN.h));
        const [pa, pb] = within(lineIn(postIn, Q, c), lw.lo, lw.hi).reduce((acc, r) => [Math.min(acc[0], r[0]), Math.max(acc[1], r[1])], [Infinity, -Infinity]);
        if (pb > pa) {
          postsAt(Q, c, Math.max(pa, ta), Math.min(pb, tb), () => top - PURLIN.h);
          // a sole plate on the slab under the row of posts: their load spread along it, not on one point
          soles.push(timber(at(Q, c, Math.max(pa, ta) - 10), at(Q, c, Math.min(pb, tb) + 10), PLATE.w / 2, PLATE.h, PLATE.h, PLATE.h));
        }
      }
    });
    // a sole plate under the ridge purlin's posts too
    for (const { Q, d, lo, hi } of lines) { if (!(hi - lo >= 1)) continue; for (const [ta, tb] of within(lineIn(postIn, Q, d), lo, hi)) soles.push(timber(at(Q, d, ta - 10), at(Q, d, tb + 10), PLATE.w / 2, PLATE.h, PLATE.h, PLATE.h)); }
    // the ridge's and the hips' cappings (mahya kiremidi): a rounded row on the covering along each crease
    // a rounded row (a half-round tile, its centre a little under the crease, so it sits on both slopes)
    const capOn = (A, B) => { const zA = zOf(P, A[0], A[1]), zB = zOf(P, B[0], B[1]); return rod([A[0], A[1], zA - 3], [B[0], B[1], zB - 3], CAP.w / 2, 12); };
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
      if (!perp(i, j) && !opp(i, j)) continue;
      const { Q, d } = crease(i, j), lw = lowest(i, Q, d, j);
      // a hip's capping stops short of the corner (its width inside the covering's edges)
      for (let [ta, tb] of within(lineIn(o, Q, d), lw.lo, lw.hi)) {
        if (perp(i, j)) { if (zOf(P, ...at(Q, d, ta)) < zOf(P, ...at(Q, d, tb))) ta += CAP.w * 0.5; else tb -= CAP.w * 0.5; }
        if (tb - ta > 5) caps.push(capOn(at(Q, d, ta), at(Q, d, tb)));
      }
    }
  }
  // the rafters of each plane, straight up its slope, at most 50 apart across it; both its sides stay
  // where the plane is lowest, and a jack rafter stops at the hip rafter's side
  const hipClear = PURLIN.w / 2 * Math.SQRT2;
  P.forEach((pl, i) => {
    const g = unit2(grad(i)), c = [-g[1], g[0]], cs = back.map(q => dot2(c, q)), c0 = Math.min(...cs) + RAFTER.w / 2, c1 = Math.max(...cs) - RAFTER.w / 2;
    const m = Math.max(1, Math.ceil((c1 - c0) / RAFTER.step));
    for (let j = 0; j <= m; j++) {
      const Q = [c[0] * (c0 + (c1 - c0) * j / m), c[1] * (c0 + (c1 - c0) * j / m)];
      const lw = [-1, 1].map(sd => lowest(i, [Q[0] + c[0] * sd * RAFTER.w / 2, Q[1] + c[1] * sd * RAFTER.w / 2], g)).reduce((a, b) => (b.hi < a.hi ? { ...b, lo: Math.max(a.lo, b.lo) } : { ...a, lo: Math.max(a.lo, b.lo) }));
      for (let [ta, tb] of within(lineIn(back, Q, g), lw.lo, lw.hi)) {
        if (lw.by >= 0 && tb >= lw.hi - 1e-6 && perp(i, lw.by)) tb -= hipClear;
        if (tb - ta < 15) continue;
        const A = at(Q, g, ta), B = at(Q, g, tb), zp = (q) => pl[0] * q[0] + pl[1] * q[1] + pl[2] - D - DB;
        rafters.push(timber(A, B, RAFTER.w / 2, zp(A), zp(B), hv));
      }
    }
  });
  // the eaves: the edges of the outline where the covering's top is e all along
  const atE = (q) => Math.abs(zOf(P, q[0], q[1]) - e) < 1e-6 * (1 + Math.abs(e));
  const eave = o.map((a, i) => { const b = o[(i + 1) % o.length]; return atE(a) && atE(b) && atE([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]); });
  const fascia = [], gutter = [], uE = e - D;
  o.forEach((a, i) => {
    if (!eave[i]) return;
    const b = o[(i + 1) % o.length], u = unit2(sub2(b, a)), nIn = [-u[1], u[0]], more = eave[(i + 1) % o.length] ? 12 : 0;
    // the fascia (alin tahtasi) on the rafters' ends, under the boarding, its face 5 in from the tiles' edge
    // (the tiles reach out over it); at a corner it stops at the next one's face, the two meeting there
    const fa = more ? -5 : 0, fs = eave[(i + o.length - 1) % o.length] ? -5 : 0;
    fascia.push(timber([a[0] + nIn[0] * 6 - u[0] * fs, a[1] + nIn[1] * 6 - u[1] * fs], [b[0] + nIn[0] * 6 + u[0] * fa, b[1] + nIn[1] * 6 + u[1] * fa], 1, uE - DB, uE - DB, 20));
    // the gutter hung on the fascia, its back against it, the tiles' edge reaching 5 into it (about half of
    // its 11), its back lip 1 under the boarding and its front lip 1 lower (an overflow goes out, not in);
    // falling 3 per thousand from the middle of the eave to its ends, where the downpipes are; at a corner
    // it runs on round it (mitred into the next)
    const gs = eave[(i + o.length - 1) % o.length] ? 6 : 0, ge = more ? 6 : 0;
    const ga = [a[0] - nIn[0] * 0.5 - u[0] * gs, a[1] - nIn[1] * 0.5 - u[1] * gs], gb = [b[0] - nIn[0] * 0.5 + u[0] * ge, b[1] - nIn[1] * 0.5 + u[1] * ge], gm = [(ga[0] + gb[0]) / 2, (ga[1] + gb[1]) / 2];
    const fall = 0.003 * Math.hypot(gb[0] - ga[0], gb[1] - ga[1]) / 2, gz = uE - DB - 1;
    // (a U: its bottom and its two sides, open at the top)
    const off = (P, s) => [P[0] + nIn[0] * s, P[1] + nIn[1] * s];
    // (round a corner the bottoms and the outer lips run on to meet, the back lips stop where they meet: no
    // lip across the other arm's channel)
    const bs = gs ? 5 : 0, be = ge ? 5 : 0, ba = [a[0] - nIn[0] * 0.5 + u[0] * bs, a[1] - nIn[1] * 0.5 + u[1] * bs], bb = [b[0] - nIn[0] * 0.5 - u[0] * be, b[1] - nIn[1] * 0.5 - u[1] * be];
    for (const [A, Bq, zA, zB, BA, BB] of [[ga, gm, gz - fall, gz, ba, gm], [gm, gb, gz, gz - fall, gm, bb]]) gutter.push(timber(A, Bq, 6, zA - 10.5, zB - 10.5, 1.5), timber(off(BA, 5.5), off(BB, 5.5), 0.5, zA, zB, 12), timber(off(A, -5.5), off(Bq, -5.5), 0.5, zA - 1, zB - 1, 11));
  });
  // the insulation inside the wall plate, the posts through it
  const holes = posts.map(({ q }) => [[q[0] - POST.w / 2, q[1] - POST.w / 2], [q[0] + POST.w / 2, q[1] - POST.w / 2], [q[0] + POST.w / 2, q[1] + POST.w / 2], [q[0] - POST.w / 2, q[1] + POST.w / 2]])
    .filter(h => h.every(c => M.inPoly(c, plateIn)));
  const out = [];
  const add = (part, tr, en, color, list) => { list = list.filter(Boolean); if (list.length) out.push({ part, name: { tr, en }, color, mesh: join(list) }); };
  add("insulation", "Isı yalıtımı", "Thermal insulation", "#efe3a8", [prism([plateIn, ...holes], 0, INSUL)]);
  add("wallplate", "Taban / yastık", "Wall plate", TIMBER, [prism([plateOut, plateIn], 0, PLATE.h)]);
  add("ridge", "Mahya aşığı", "Ridge purlin", TIMBER, ridges);
  add("purlins", "Aşıklar", "Purlins", TIMBER, purlins);
  add("soleplates", "Dikme altı taban tahtaları", "Sole plates", TIMBER, soles);
  add("ridgecap", "Mahya ve kırma kiremidi", "Ridge and hip tiles", "#9a4f3c", caps);
  add("posts", "Dikmeler", "Posts", TIMBER, posts.map(({ q, z }) => upright(q[0], q[1], 0, z, POST.w)));
  add("rafters", "Mertekler", "Rafters", TIMBER, [...rafters, ...hips]);
  // (the boarding 1 in from the tiles' edge: their faces apart)
  add("boarding", "Çatı tahtası ve su yalıtım örtüsü", "Boarding and underlay", "#c8ad7f", [roofShell(offsetLine(o, 1, true), P.map(pl => [pl[0], pl[1], pl[2] - D]), DB)]);
  add("fascia", "Alın tahtası", "Fascia", "#f1ede4", fascia);
  // under the eaves: a soffit board from the fascia back to the wall, level with the fascia's bottom
  if (eave.some(Boolean) && (p.overhang || 0) > 9) { try { add("soffit", "Saçak altı kaplaması", "Soffit", "#f1ede4", [prism([offsetLine(o, 7, true), base], uE - DB - 21.5, 1.5)]); } catch { /* an odd outline */ } }
  add("gutter", "Oluk", "Gutter", "#8a8f99", gutter);
  return out;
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
  if (r.type === "room") return prism([p.outline || [[0, 0], [100, 0], [100, 100], [0, 100]], ...roomHoles(p)], 0, Math.max(0.1, p.height || 280));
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
    const G = roofGeom(p);
    if (G) return roofShell(G.o, G.P, G.D);
    const o = roofOutline(p), t = Math.max(0.1, p.thickness || 20);
    return (p.parapet > 0 && terrace(o, t, p.parapet, 20)) || prism([o], 0, t);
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
  if (r.type === "room") { const a = roomNetArea(p); return { area: a, height: p.height, volume: a * p.height }; }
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
    return { risers: s.n, riser: s.r, tread: s.g, blondel, ok: blondel >= 60 && blondel <= 65 && s.r <= 18 + 1e-9 && s.g >= 25,
      footprint: s.footprint, area: polyArea(s.footprint), height: s.rise, width: s.w, landing: s.landed ? s.ld : 0, run: s.g * (s.landed ? s.n - 2 : s.n - 1) };
  }
  if (r.type === "roof") {
    const o = roofOutline(p), t = Math.max(0.1, p.thickness || 20), G = roofGeom(p), area = polyArea(o);
    if (!G) { const h = t + (p.parapet > 0 ? p.parapet : 0); return { area, thickness: t, height: h, ridge: h, pitch: 0, roofArea: area }; }
    // the top's highest point: at a corner, where an edge crosses a crease, or where three planes meet
    const { P, pitch } = G, cand = o.slice();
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
    return { area, thickness: t, height: ridge, ridge, eaves: G.e, pitch, roofArea: area / Math.cos(pitch * Math.PI / 180) };
  }
  return {};
}
