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
import * as M from "../core/mesh.js";
import * as RP from "../core/roofplan.js";

export const RECIPES = {
  wall: { perPiece: ["path", "closed", "height", "justify"], perType: ["thickness"] },
  slab: { perPiece: ["outline"], perType: ["thickness"] },
  room: { perPiece: ["outline", "holes", "height"], perType: [] },
  column: { perPiece: ["height"], perType: ["width", "depth"] },
  stairs: { perPiece: ["rise", "run", "width", "shape", "landing", "gap", "walls", "risers"], perType: [] },
  roof: { perPiece: ["outline", "pitch", "form", "overhang", "thickness", "parapet"], perType: [] },
  beam: { perPiece: ["path"], perType: ["width", "depth"] },
  footing: { perPiece: ["outline"], perType: ["thickness"] },
};
// (the library's stairs, an item with a step count, keep their own recipe: they are not sized)
export const isSized = (r) => !!(r && RECIPES[r.type] && !(r.type === "stairs" && r.params && r.params.steps != null));

// can this recipe be made and measured? (a file changed by hand or cut short may bring one with no path)
export function readable(r) {
  if (!r || !r.params) return false;
  if (!isSized(r)) return true;
  try { const m = measures(r); return Object.values(m).every(x => typeof x !== "number" || Number.isFinite(x)) && make(r).v.every(p => p.every(Number.isFinite)); } catch { return false; }
}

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
// What a stair is held to (cm). PAIY art. 31: a riser at most 16 in a building without a lift, 18 with one; 2R + G
// 60 to 64; a tread at least 27; a width of 100 in a dwelling (konut_ici), 120 where dwellings share it (ortak),
// 150 elsewhere (diger). Whether the 16 holds for a stair inside one dwelling is not settled: there it is advice
export const STAIR = { tread: 27, lo: 60, hi: 64, riser: 16, riserLift: 18, width: { konut_ici: 100, ortak: 120, diger: 150 } };
export function stairLimits(use = "konut_ici", lift = false) { return { ...STAIR, riser: lift ? STAIR.riserLift : STAIR.riser, soft: !lift && use === "konut_ici", width: STAIR.width[use] || STAIR.width.konut_ici }; }
// as few risers as the limit lets, treads so that 2R + G is 62 (27 at least)
export function stairFix(rise, lim) { const risers = Math.ceil(rise / lim.riser - 1e-9), r = rise / risers; return { act: "stairs", risers, tread: Math.max(lim.tread, Math.min(lim.hi - 2 * r, Math.max(lim.lo - 2 * r, Math.round(62 - 2 * r)))) }; }
// A stair given a number of risers (the panel's "Basamak sayısı" and the check's "{n} rıht yap"). The run is the
// room the stair has, so it is kept: its treads become run / treads -> {risers, run, riser, tread} when they are 27
// or more and 2R + G stays inside the limits. A run too long for them gets the longest treads that fit (the stair
// grows shorter, never into what is around it). A run too short changes nothing: {err: "run", need, have, risers,
// riser, tread, run: need} says the run the count needs (the tread it has, if that still fits, else the nearest that
// does, to half a centimetre), for the reader to choose it. {err: "risers", min,
// max} for a count whose risers would be under 14 or over 18 (stairPlan does not take those).
export function stairWith(p, n, lim = STAIR) {
  const rise = Math.max(1, p.rise || 300), landed = p.shape === "L" || p.shape === "U" || p.landing > 0;
  const min = Math.max(landed ? 4 : 2, Math.ceil(rise / 18 - 1e-9)), max = Math.min(40, Math.floor(rise / 14 + 1e-9));
  n = Math.round(Number(n));
  if (!(n >= min && n <= max)) return { err: "risers", min, max };
  const r = rise / n, treads = n - (landed ? 2 : 1), lo = Math.max(lim.tread, lim.lo - 2 * r), hi = Math.max(lo, lim.hi - 2 * r);
  const now = stairPlan(p), have = p.run > 0 ? p.run : now.g * (now.n - (now.landed ? 2 : 1)), g = have / treads;
  if (g >= lo - 1e-6 && g <= hi + 1e-6) return { risers: n, run: have, riser: r, tread: g };
  if (g > hi) { const tread = Math.floor(hi * 2 + 1e-6) / 2; return { risers: n, run: tread * treads, riser: r, tread }; }
  const tread = now.g >= lo - 1e-6 && now.g <= hi + 1e-6 ? now.g : Math.ceil(lo * 2 - 1e-6) / 2, need = tread * treads;
  return { err: "run", need, have, risers: n, riser: r, tread, run: need };
}
// A stair from its sizes: n risers of r = rise / n (n from a 17.5 riser, none over 18; risers: a number of them given, while it makes risers of 14 to 18), treads of g = run / treads.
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
  const n = Math.max(landed ? 4 : 2, Math.min(40, p.risers > 0 && rise / Math.round(p.risers) >= 14 && rise / Math.round(p.risers) <= 18.001 ? Math.round(p.risers) : Math.max(Math.round(rise / 17.5), Math.ceil(rise / 18 - 1e-9)))), r = rise / n;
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
// (its slopes over the outline, valleys at inner corners: roofplan.js)
// the outline after the overhang, counter-clockwise
function roofOutline(p) {
  const o = tidy(ccw(p.outline || [[0, 0], [600, 0], [600, 400], [0, 400]]));
  return p.overhang > 0 ? offsetLine(o, -p.overhang, true) : o;
}
export const roofEdge = roofOutline;
const roofPitch = (p) => Math.max(0, Math.min(80, p.pitch == null ? 30 : p.pitch));
// can a roof of this form be made over this outline? (its corners square, or a hipped one with no inner corner)
export const roofFits = (p, form = p.form) => RP.roofFits(roofOutline(p), form);
// A sloped roof's covering as one closed shell: its top the roof's surface S (roofplan.js) lifted by dz, its
// underside D under it (all the planes slope alike, so that is the covering's thickness measured square to
// each of them), upright edges. The outline is cut in triangles, each into the parts one plane is the top on;
// fromTriangles makes flat faces of them again.
function roofShell(o, S, D, dz = 0) {
  const pts = [], at = new Map(), tris = [], q = 1e-4;
  const id = (x, y, z) => {
    const kx = Math.round(x / q), ky = Math.round(y / q), kz = Math.round(z / q);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let l = -1; l <= 1; l++) {
      const hit = at.get((kx + i) + "," + (ky + j) + "," + (kz + l));
      if (hit !== undefined && Math.hypot(pts[hit][0] - x, pts[hit][1] - y, pts[hit][2] - z) < 1e-6) return hit;
    }
    at.set(kx + "," + ky + "," + kz, pts.length); pts.push([x, y, z]); return pts.length - 1;
  };
  const tri = (a, b, c) => { if (a !== b && b !== c && a !== c) tris.push([a, b, c]); };
  // the edges, upright from the underside to the top, facing out (the outline runs counter-clockwise)
  o.forEach((a, i) => {
    const b = o[(i + 1) % o.length], d = sub2(b, a), us = [0, 1];
    for (const c of S.creases) { const n = [-c.d[1], c.d[0]], fa = dot2(n, sub2(a, c.Q)), fb = dot2(n, sub2(b, c.Q)); if (Math.abs(fa) > 1e-7 && Math.abs(fb) > 1e-7 && fa * fb < 0) us.push(fa / (fa - fb)); }
    const qs = us.sort((x, y) => x - y).map(u => [a[0] + d[0] * u, a[1] + d[1] * u]);
    for (let j = 0; j + 1 < qs.length; j++) {
      const [p, r] = [qs[j], qs[j + 1]], zp = S.z(p) + dz, zr = S.z(r) + dz, p0 = id(...p, zp - D), r0 = id(...r, zr - D), r1 = id(...r, zr), p1 = id(...p, zp);
      tri(p0, r0, r1); tri(p0, r1, p1);
    }
  });
  // the top and the underside, each part fanned round its middle
  const flat = { v: o.map(([x, y]) => [x, y, 0]), f: [[o.map((_, i) => i)]] };
  // (corners of the outline that stand on a triangle's side, in line with two others, are its corners too)
  const between = (a, b) => { const d = sub2(b, a), l = Math.hypot(...d) || 1; return o.map(q => ({ q, t: dot2(sub2(q, a), d) / l, h: Math.abs(d[0] * (q[1] - a[1]) - d[1] * (q[0] - a[0])) / l })).filter(x => x.h < 1e-6 && x.t > 1e-6 && x.t < l - 1e-6).sort((x, y) => x.t - y.t).map(x => x.q); };
  for (const t of M.triangulate(flat).tris) for (const { ring, i } of RP.cells(S, t.flatMap((k, j) => [o[k], ...between(o[k], o[t[(j + 1) % 3]])]))) {
    const piece = ring.filter((a, k) => Math.hypot(a[0] - ring[(k + 1) % ring.length][0], a[1] - ring[(k + 1) % ring.length][1]) > 1e-7), pl = S.P[i];
    if (piece.length < 3 || polyArea(piece) < 1e-9) continue;
    const cx = piece.reduce((s, a) => s + a[0], 0) / piece.length, cy = piece.reduce((s, a) => s + a[1], 0) / piece.length, up = area2(piece) > 0;
    for (const [drop, flip] of [[0, false], [D, true]]) {
      const z = (x, y) => id(x, y, pl[0] * x + pl[1] * y + pl[2] + dz - drop), ids = piece.map(([x, y]) => z(x, y)), mid = z(cx, cy);
      ids.forEach((a, k) => { const b = ids[(k + 1) % ids.length]; if (up !== flip) tri(mid, a, b); else tri(mid, b, a); });
    }
  }
  return M.fromTriangles(pts.flat(), tris.flat());
}
// How a sloped roof is built on its slab (z = 0), from the inside out: insulation on the slab, a wall
// plate (taban) 10 x 10 along the outline 15 in, rafters (mertek) 5 x 10 resting on its top outer edge
// and on the ridge purlin, the covering (thickness) on the rafters. That fixes the planes: the covering's
// top is e over the eaves (the outline with its overhang). -> null for a flat roof
export const GABLE = 15;
const BOARD = 2.4, PLATE = { inset: 15, w: 10, h: 10 }, RAFTER = { w: 5, h: 10, step: 50 }, PURLIN = { w: 10, h: 14 }, POST = { w: 10, step: 200 }, INSUL = 8, CAP = { w: 18, h: 6 };
function roofGeom(p) {
  const o = roofOutline(p), t = Math.max(0.1, p.thickness || 20), form = p.form || "flat", pitch = roofPitch(p);
  if (form === "flat" || !(pitch > 0)) return null;
  const a = pitch * Math.PI / 180, k = Math.tan(a), cos = Math.cos(a), oh = p.overhang > 0 ? p.overhang : 0;
  // under the covering (tiles, battens): the boarding with its underlay (OSB and a breathable membrane), BOARD thick
  const D = t / cos, B = BOARD / cos, hv = RAFTER.h / cos, e = PLATE.h + D + B + hv - k * (oh + PLATE.inset);
  return { o, t, form, pitch, k, D, B, hv, e, base: tidy(ccw(p.outline || [[0, 0], [600, 0], [600, 400], [0, 400]])), S: RP.surface(RP.roofWings(o, form, k, e)) };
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
// is corner i of a counter-clockwise outline an inner one?
const innerAt = (o) => (i) => { const n = o.length, u = sub2(o[i % n], o[(i + n - 1) % n]), v = sub2(o[(i + 1) % n], o[i % n]); return u[0] * v[1] - u[1] * v[0] < 0; };
// the sides of a sloped roof, for its downpipes: [{a, b (the outline without its overhang), eave (a gutter runs
// along it), innerA, innerB (the corner at a, at b is an inner one)}]
export function roofSides(p) {
  const G = roofGeom(p); if (!G || G.base.length !== G.o.length) return [];
  const { o, S, e, base } = G, n = o.length, atE = (q) => Math.abs(S.z(q) - e) < 1, inner = innerAt(base);
  return base.map((a, i) => { const c = o[i], d = o[(i + 1) % n]; return { a, b: base[(i + 1) % n], eave: atE(c) && atE(d) && atE([(c[0] + d[0]) / 2, (c[1] + d[1]) / 2]), innerA: inner(i), innerB: inner(i + 1) }; });
}
// What a sloped roof is made of under and round its covering, in its own frame (as make): [{part, name:
// {tr, en}, color, mesh}]; [] for a flat roof. "gablewall" the walls that close its ends, up to the boarding; "insulation" 8 on the slab inside the wall plate (holes for
// the posts); "wallplate" 10 x 10 along the outline 15 in; "valley" a metal lining along each valley; "ridge" the ridge purlin 10 x 14 under the
// rafters along the ridge (a shed: along its high side); "posts" 10 x 10 from the slab up to it, at its
// ends and at most every 200 (a pyramid: one king post); "rafters" 5 x 10 at most 50 apart in each plane
// under the covering, from the fascia up to the ridge or the hips (shorter on a hip's planes), and a hip
// rafter 10 x 14 under each hip; "fascia" 2 x 20 along the eaves under the covering's edge; "gutter"
// 12 x 10 outside the eaves, just under the fascia's top
const TIMBER = "#a9825a";
export function roofParts(p) {
  const G = roofGeom(p);
  if (!G) return [];
  const { o, S, k, D, B: DB, hv, e, base } = G, { P } = S, zTopAt = (q) => S.z(q), zU = (x, y) => S.z([x, y]) - D - DB;
  const plateOut = offsetLine(base, PLATE.inset, true), plateIn = offsetLine(base, PLATE.inset + PLATE.w, true), back = offsetLine(o, 7, true);
  const postIn = offsetLine(base, PLATE.inset + PLATE.w + POST.w / 2 + 5, true);
  const grad = (i) => [P[i][0], P[i][1]];
  const at = (Q, d, t) => [Q[0] + d[0] * t, Q[1] + d[1] * t];
  // the lines the surface bends on; a ridge shorter than 1 is a point (a pyramid)
  const ridgeLines = S.creases.filter(c => c.kind === "ridge" && c.hi - c.lo >= 1), hipLines = S.creases.filter(c => c.kind === "hip"), valleyLines = S.creases.filter(c => c.kind === "valley");
  // across such a line: how much the surface falls to either side over w, and along it over 1
  const across = (c, w) => w * Math.abs(dot2(grad(c.i), [-c.d[1], c.d[0]])), along = (c) => Math.abs(dot2(grad(c.i), c.d));
  const rafters = [], hips = [], ridges = [], posts = [];
  // the hips: a hip rafter under each, its top level across and touching the covering's underside
  const hipDrop = (c) => across(c, PURLIN.w / 2), hipDeep = (c) => PURLIN.h * Math.hypot(1, along(c)), apexes = [];
  for (const c of hipLines) {
    const { Q, d } = c;
    for (let [ta, tb] of within(lineIn(back, Q, d), c.lo, c.hi)) {
      const up = zU(...at(Q, d, ta)) < zU(...at(Q, d, tb)), peak = up ? tb : ta;
      // its foot cut back so that its corners stay inside the fascia
      if (up) ta += PURLIN.w; else tb -= PURLIN.w;
      if (tb - ta < 10) continue;
      const A = at(Q, d, ta), B = at(Q, d, tb), drop = hipDrop(c);
      hips.push(timber(A, B, PURLIN.w / 2, zU(...A) - drop, zU(...B) - drop, hipDeep(c)));
      apexes.push({ q: at(Q, d, peak), z: zU(...at(Q, d, peak)) - drop - hipDeep(c) });
    }
  }
  // a valley rafter (dere merteği) under each valley, the jack rafters of both slopes coming down onto it
  for (const c of valleyLines) for (let [ta, tb] of within(lineIn(back, c.Q, c.d), c.lo, c.hi)) {
    if (zU(...at(c.Q, c.d, ta)) < zU(...at(c.Q, c.d, tb))) ta += PURLIN.w / 2; else tb -= PURLIN.w / 2;
    if (tb - ta < 10) continue;
    const A = at(c.Q, c.d, ta), B = at(c.Q, c.d, tb);
    hips.push(timber(A, B, PURLIN.w / 2, zU(...A), zU(...B), hipDeep(c)));
  }
  // the ridge: where two opposite planes meet; a shed's high side
  const lines = ridgeLines.slice();
  if (P.length === 1) {
    const g = unit2(grad(0)), sMax = Math.max(...base.map(q => dot2(g, q)));
    lines.push({ Q: [g[0] * (sMax - PLATE.inset - PLATE.w - POST.w / 2 - 5), g[1] * (sMax - PLATE.inset - PLATE.w - POST.w / 2 - 5)], d: [-g[1], g[0]], lo: -Infinity, hi: Infinity });
  }
  const postsAt = (Q, d, ta, tb, zTop) => {
    const L = tb - ta, m = L < 1 ? 0 : Math.ceil(L / POST.step - 1e-6);
    for (let j = 0; j <= m; j++) { const q = at(Q, d, m ? ta + L * j / m : (ta + tb) / 2); if (!posts.some(o => Math.hypot(o.q[0] - q[0], o.q[1] - q[1]) < 5)) posts.push({ q, z: zTop(q) }); }
  };
  // where hips meet with no ridge (a pyramid): one king post under them
  const ridgeEnds = ridgeLines.flatMap(({ Q, d, lo, hi }) => [lo, hi].filter(Number.isFinite).map(t => at(Q, d, t)));
  for (const { q, z } of apexes) if (M.inPoly(q, postIn) && !ridgeEnds.some(r => Math.hypot(r[0] - q[0], r[1] - q[1]) < 2) && apexes.filter(a => Math.hypot(a.q[0] - q[0], a.q[1] - q[1]) < 2).length > 1 && !posts.some(a => Math.hypot(a.q[0] - q[0], a.q[1] - q[1]) < 5)) posts.push({ q, z });
  for (const { Q, d, lo, hi } of lines) {
    const zTop = (q) => zU(...q) - hv - PURLIN.w / 2 * k;
    for (const [ta, tb] of within(lineIn(plateOut, Q, d), lo, hi)) ridges.push(timber(at(Q, d, ta), at(Q, d, tb), PURLIN.w / 2, zTop(at(Q, d, ta)), zTop(at(Q, d, tb)), PURLIN.h));
    for (const [ta, tb] of within(lineIn(postIn, Q, d), lo, hi)) postsAt(Q, d, ta, tb, (q) => zTop(q) - PURLIN.h);
  }
  // the purlins (aşık): one along each plane halfway up between the eaves and the top, under its rafters,
  // meeting the others at the hips; posts under them (on the slab) at most every 200
  const purlins = [], caps = [], soles = [], linings = [];
  {
    const oh = p.overhang > 0 ? p.overhang : 0, zPlate = e + k * (oh + PLATE.inset);
    // each slope's highest point: at an end of a line it bends on, or at a corner
    const peak = P.map((pl, i) => Math.max(...[...S.creases.filter(c => c.i === i || c.j === i).flatMap(c => within(lineIn(o, c.Q, c.d), c.lo, c.hi).flat().map(t => at(c.Q, c.d, t))), ...(P.length > 1 ? o.filter(q => S.on(q) === i) : lines.flatMap(({ Q, d }) => lineIn(o, Q, d).flat().map(t => at(Q, d, t))))].map(zTopAt)));
    P.forEach((pl, i) => {
      const gl = Math.hypot(pl[0], pl[1]), zPeak = peak[i]; if (!(gl > 0) || !(zPeak - zPlate >= 60)) return;
      // halfway between the wall plate and the top (the rafters' two spans equal)
      const g = [pl[0] / gl, pl[1] / gl], c = [-g[1], g[0]], zm = (zPlate + zPeak) / 2, Q = [g[0] * (zm - pl[2]) / gl, g[1] * (zm - pl[2]) / gl];
      const top = zm - D - DB - hv - PURLIN.w / 2 * k;
      for (const lw of S.alive(i, Q, c)) for (const [ta, tb] of within(lineIn(back, Q, c), lw.lo, lw.hi)) {
        if (tb - ta < 30) continue;
        purlins.push(timber(at(Q, c, ta), at(Q, c, tb), PURLIN.w / 2, top, top, PURLIN.h));
        for (const [pa, pb] of within(lineIn(postIn, Q, c), ta, tb)) {
          if (!(pb > pa)) continue;
          postsAt(Q, c, pa, pb, () => top - PURLIN.h);
          // a sole plate on the slab under the row of posts: their load spread along it, not on one point
          soles.push(timber(at(Q, c, pa - 10), at(Q, c, pb + 10), PLATE.w / 2, PLATE.h, PLATE.h, PLATE.h));
        }
      }
    });
    // a sole plate under the ridge purlin's posts too
    for (const { Q, d, lo, hi } of lines) { for (const [ta, tb] of within(lineIn(postIn, Q, d), lo, hi)) soles.push(timber(at(Q, d, ta - 10), at(Q, d, tb + 10), PLATE.w / 2, PLATE.h, PLATE.h, PLATE.h)); }
    // the ridge's and the hips' cappings (mahya kiremidi): a rounded row on the covering along each crease
    // a rounded row (a half-round tile, its centre a little under the crease, so it sits on both slopes)
    const capOn = (A, B) => rod([A[0], A[1], zTopAt(A) - 3], [B[0], B[1], zTopAt(B) - 3], CAP.w / 2, 12);
    for (const c of S.creases) {
      if (c.kind === "valley") continue;
      const { Q, d } = c;
      // a hip's capping stops short of the corner (its width inside the covering's edges)
      for (let [ta, tb] of within(lineIn(o, Q, d), c.lo, c.hi)) {
        if (c.kind === "hip") { if (zTopAt(at(Q, d, ta)) < zTopAt(at(Q, d, tb))) ta += CAP.w * 0.5; else tb -= CAP.w * 0.5; }
        if (tb - ta > 5) caps.push(capOn(at(Q, d, ta), at(Q, d, tb)));
      }
    }
    // the valleys' lining (dere sacı): a metal sheet 20 to either side of the line, on the covering, cut along the eaves
    for (const c of valleyLines) for (const [ta, tb] of within(lineIn(o, c.Q, c.d), c.lo, c.hi)) {
      if (tb - ta < 30) continue;
      const w = 20, up = zTopAt(at(c.Q, c.d, ta)) < zTopAt(at(c.Q, c.d, tb)), A = at(c.Q, c.d, up ? ta : tb), B = at(c.Q, c.d, up ? tb : ta), u = unit2(sub2(B, A)), n = [-u[1], u[0]];
      for (const sd of [1, -1]) {
        const pl = P[S.on([(A[0] + B[0]) / 2 + n[0] * sd * 0.01, (A[1] + B[1]) / 2 + n[1] * sd * 0.01])], zp = (q) => pl[0] * q[0] + pl[1] * q[1] + pl[2], ev = Math.abs(zTopAt(A) - e) < 1 ? w : 0;
        const ring = [A, B, [B[0] + n[0] * sd * w, B[1] + n[1] * sd * w], [A[0] + n[0] * sd * w - u[0] * ev, A[1] + n[1] * sd * w - u[1] * ev]];
        const v = [...ring.map(q => [q[0], q[1], zp(q)]), ...ring.map(q => [q[0], q[1], zp(q) + 0.4])], f = [[[3, 2, 1, 0]], [[4, 5, 6, 7]]];
        for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; f.push([[i, j, 4 + j, 4 + i]]); }
        linings.push(M.orient({ v, f }).mesh);
      }
    }
  }
  // the rafters of each plane, straight up its slope, at most 50 apart across it; both its sides stay
  // where the plane is the top, and a jack rafter stops at the hip's or the valley's rafter
  P.forEach((pl, i) => {
    const g = unit2(grad(i)), c = [-g[1], g[0]], cs = back.map(q => dot2(c, q)), c0 = Math.min(...cs) + RAFTER.w / 2, c1 = Math.max(...cs) - RAFTER.w / 2;
    const m = Math.max(1, Math.ceil((c1 - c0) / RAFTER.step));
    // the clear way to the side of the rafter on the line where plane j takes over (none at a ridge)
    const clear = (j) => { if (j < 0) return 0; const q = grad(j), w = [grad(i)[0] - q[0], grad(i)[1] - q[1]], l = Math.hypot(...w), cr = Math.abs(dot2(g, w)) / (l || 1); return Math.abs(grad(i)[0] + q[0]) + Math.abs(grad(i)[1] + q[1]) < 1e-9 || cr < 1e-6 ? 0 : PURLIN.w / 2 / cr; };
    for (let j = 0; j <= m; j++) {
      const Q = [c[0] * (c0 + (c1 - c0) * j / m), c[1] * (c0 + (c1 - c0) * j / m)];
      for (const lw of S.alive(i, Q, g, RAFTER.w / 2)) for (let [ta, tb] of within(lineIn(back, Q, g), lw.lo, lw.hi)) {
        if (lw.by >= 0 && tb >= lw.hi - 1e-6) tb -= clear(lw.by);
        if (lw.before >= 0 && ta <= lw.lo + 1e-6) ta += clear(lw.before);
        if (tb - ta < 15) continue;
        const A = at(Q, g, ta), B = at(Q, g, tb), zp = (q) => pl[0] * q[0] + pl[1] * q[1] + pl[2] - D - DB;
        rafters.push(timber(A, B, RAFTER.w / 2, zp(A), zp(B), hv));
      }
    }
  });
  // the eaves: the edges of the outline where the covering's top is e all along
  const atE = (q) => Math.abs(zTopAt(q) - e) < 1;
  const eave = o.map((a, i) => { const b = o[(i + 1) % o.length]; return atE(a) && atE(b) && atE([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]); });
  // an inner corner of the outline: there the eaves of its two sides meet the other way round
  const inner = innerAt(o);
  const fascia = [], gutter = [], uE = e - D;
  o.forEach((a, i) => {
    if (!eave[i]) return;
    const b = o[(i + 1) % o.length], u = unit2(sub2(b, a)), nIn = [-u[1], u[0]], more = eave[(i + 1) % o.length] ? 12 : 0, inA = inner(i), inB = inner(i + 1);
    // the fascia (alin tahtasi) on the rafters' ends, under the boarding, its face 5 in from the tiles' edge
    // (the tiles reach out over it); at a corner it stops at the next one's face, the two meeting there
    const fa = more ? (inB ? 5 : -5) : 0, fs = eave[(i + o.length - 1) % o.length] ? (inA ? 5 : -5) : 0;
    fascia.push(timber([a[0] + nIn[0] * 6 - u[0] * fs, a[1] + nIn[1] * 6 - u[1] * fs], [b[0] + nIn[0] * 6 + u[0] * fa, b[1] + nIn[1] * 6 + u[1] * fa], 1, uE - DB, uE - DB, 20));
    // the gutter hung on the fascia, its back against it, the tiles' edge reaching 5 into it (about half of
    // its 11), its back lip 1 under the boarding and its front lip 1 lower (an overflow goes out, not in);
    // falling 3 per thousand from the middle of the eave to its ends, where the downpipes are (from an inner
    // corner all the way to the other end); at a corner
    // it runs on round it (mitred into the next)
    const gs = inA ? 0 : eave[(i + o.length - 1) % o.length] ? 6 : 0, ge = inB ? 0 : more ? 6 : 0;
    const ga = [a[0] - nIn[0] * 0.5 - u[0] * gs, a[1] - nIn[1] * 0.5 - u[1] * gs], gb = [b[0] - nIn[0] * 0.5 + u[0] * ge, b[1] - nIn[1] * 0.5 + u[1] * ge], high = inA && !inB ? 0 : inB && !inA ? 1 : 0.5, gm = [ga[0] + (gb[0] - ga[0]) * high, ga[1] + (gb[1] - ga[1]) * high];
    const L = Math.hypot(gb[0] - ga[0], gb[1] - ga[1]), fallA = 0.003 * L * high, fallB = 0.003 * L * (1 - high), gz = uE - DB - 1;
    // (a U: its bottom and its two sides, open at the top)
    const off = (P, s) => [P[0] + nIn[0] * s, P[1] + nIn[1] * s];
    // (round a corner the bottoms and the outer lips run on to meet, the back lips stop where they meet: no
    // lip across the other arm's channel)
    // (at an inner corner the outer lips stop where they meet, 12 out from it)
    const la = inA ? 12 : 0, lb = inB ? 12 : 0, bs = gs ? 5 : 0, be = ge ? 5 : 0, ba = [a[0] - nIn[0] * 0.5 + u[0] * bs, a[1] - nIn[1] * 0.5 + u[1] * bs], bb = [b[0] - nIn[0] * 0.5 - u[0] * be, b[1] - nIn[1] * 0.5 - u[1] * be];
    const to = (P, s) => [P[0] + u[0] * s, P[1] + u[1] * s];
    for (const [A, Bq, zA, zB, BA, BB, sa, sb] of [[ga, gm, gz - fallA, gz, ba, gm, la, high === 1 ? lb : 0], [gm, gb, gz, gz - fallB, gm, bb, high === 0 ? la : 0, lb]]) if (Math.hypot(...sub2(Bq, A)) > 13) gutter.push(timber(A, Bq, 6, zA - 10.5, zB - 10.5, 1.5), timber(off(BA, 5.5), off(BB, 5.5), 0.5, zA, zB, 12), timber(off(to(A, sa), -5.5), off(to(Bq, -sb), -5.5), 0.5, zA - 1, zB - 1, 11));
  });
  // The gable walls (kalkan duvarı): over each side of the house no eave runs along, from the slab up to the
  // underside of the boarding, GABLE thick, outside the wall plate. A shed's high side has one all along, and one
  // on its two slopes; without them the roof's ends stand open.
  const gables = [], away = offsetLine(base, GABLE, true), low = PLATE.h + hv + k * GABLE + 5;
  if (base.length === o.length && away.length === base.length) base.forEach((a, i) => {
    if (eave[i]) return;
    const n = base.length, b = base[(i + 1) % n], d = sub2(b, a), L = Math.hypot(...d), u = [d[0] / L, d[1] / L], nIn = [-u[1], u[0]], ts = [0, L];
    for (const c of S.creases) { const m = [-c.d[1], c.d[0]], fa = dot2(m, sub2(a, c.Q)), fb = dot2(m, sub2(b, c.Q)); if (fa * fb < 0) { const t = L * fa / (fa - fb), q = at(a, u, t); if (within([[dot2(sub2(q, c.Q), c.d), dot2(sub2(q, c.Q), c.d)]], c.lo - 1, c.hi + 1).length) ts.push(t); } }
    ts.sort((x, y) => x - y);
    if (!(Math.max(...ts.map(t => zU(...at(a, u, t)))) > low)) return;
    // where the next side has a gable wall too they meet on the corner's half line, else this one runs to the corner
    const tall = (j) => !eave[(j + n) % n], ends = [tall(i - 1) ? dot2(sub2(away[i], a), u) : 0, tall(i + 1) ? dot2(sub2(away[(i + 1) % n], a), u) : L], rows = ts.map((t, j) => [at(a, u, t), at(at(a, u, j === 0 ? ends[0] : j === ts.length - 1 ? ends[1] : t), nIn, GABLE)]), m = rows.length;
    const v = [0, 1].flatMap(s => rows.flatMap(r => [[...r[s], 0], [...r[s], Math.max(1, zU(...r[s]))]])), id = (s, j, top) => s * 2 * m + 2 * j + top, J = rows.map((_, j) => j), back2 = J.slice().reverse();
    const f = [[[...J.map(j => id(0, j, 0)), ...back2.map(j => id(0, j, 1))]], [[...back2.map(j => id(1, j, 0)), ...J.map(j => id(1, j, 1))]], [[...J.map(j => id(1, j, 0)), ...back2.map(j => id(0, j, 0))]], [[id(0, 0, 0), id(0, 0, 1), id(1, 0, 1), id(1, 0, 0)]], [[id(0, m - 1, 1), id(0, m - 1, 0), id(1, m - 1, 0), id(1, m - 1, 1)]]];
    for (let j = 0; j + 1 < m; j++) f.push([[id(0, j, 1), id(0, j + 1, 1), id(1, j + 1, 1), id(1, j, 1)]]);
    gables.push(M.orient({ v, f }).mesh);
  });
  // the insulation inside the wall plate, the posts through it
  const holes = posts.map(({ q }) => [[q[0] - POST.w / 2, q[1] - POST.w / 2], [q[0] + POST.w / 2, q[1] - POST.w / 2], [q[0] + POST.w / 2, q[1] + POST.w / 2], [q[0] - POST.w / 2, q[1] + POST.w / 2]])
    .filter(h => h.every(c => M.inPoly(c, plateIn)));
  const out = [];
  const add = (part, tr, en, color, list) => { list = list.filter(Boolean); if (list.length) out.push({ part, name: { tr, en }, color, mesh: join(list) }); };
  add("gablewall", "Kalkan duvarı", "Gable wall", "#e4ded2", gables);
  add("insulation", "Isı yalıtımı", "Thermal insulation", "#efe3a8", [prism([plateIn, ...holes], 0, INSUL)]);
  add("wallplate", "Taban / yastık", "Wall plate", TIMBER, [prism([plateOut, plateIn], 0, PLATE.h)]);
  add("ridge", "Mahya aşığı", "Ridge purlin", TIMBER, ridges);
  add("purlins", "Aşıklar", "Purlins", TIMBER, purlins);
  add("soleplates", "Dikme altı taban tahtaları", "Sole plates", TIMBER, soles);
  add("valley", "Dere sacı", "Valley lining", "#8a8f99", linings);
  add("ridgecap", "Mahya ve kırma kiremidi", "Ridge and hip tiles", "#9a4f3c", caps);
  add("posts", "Dikmeler", "Posts", TIMBER, posts.map(({ q, z }) => upright(q[0], q[1], 0, z, POST.w)));
  add("rafters", "Mertekler", "Rafters", TIMBER, [...rafters, ...hips]);
  // (the boarding 1 in from the tiles' edge: their faces apart)
  add("boarding", "Çatı tahtası ve su yalıtım örtüsü", "Boarding and underlay", "#c8ad7f", [roofShell(offsetLine(o, 1, true), S, DB, -D)]);
  add("fascia", "Alın tahtası", "Fascia", "#f1ede4", fascia);
  // under the eaves: a soffit board from the fascia back to the wall, level with the fascia's bottom (none along a
  // gable: it would lie across the gable wall like a shelf)
  if (eave.some(Boolean) && (p.overhang || 0) > 9) { try { add("soffit", "Saçak altı kaplaması", "Soffit", "#f1ede4", eave.every(Boolean) || base.length !== o.length ? [prism([offsetLine(o, 7, true), base], uE - DB - 21.5, 1.5)] : eave.map((on, i) => { const q = offsetLine(o, 7, true), j = (i + 1) % o.length; return on && prism([[q[i], q[j], base[j], base[i]]], uE - DB - 21.5, 1.5); })); } catch { /* an odd outline */ } }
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
    if (G) return roofShell(G.o, G.S, G.D);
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
    return { risers: s.n, riser: s.r, tread: s.g, blondel, ok: blondel >= STAIR.lo - 0.05 && blondel <= STAIR.hi + 0.05 && s.r <= STAIR.riserLift + 1e-9 && s.g >= STAIR.tread - 0.05 && s.w >= STAIR.width.konut_ici - 0.05,
      footprint: s.footprint, area: polyArea(s.footprint), height: s.rise, width: s.w, landing: s.landed ? s.ld : 0, run: s.g * (s.landed ? s.n - 2 : s.n - 1) };
  }
  if (r.type === "roof") {
    const o = roofOutline(p), t = Math.max(0.1, p.thickness || 20), G = roofGeom(p), area = polyArea(o);
    if (!G) { const h = t + (p.parapet > 0 ? p.parapet : 0); return { area, thickness: t, height: h, ridge: h, pitch: 0, roofArea: area }; }
    // the top's highest point: at a corner or at an end of a line it bends on
    const { S, pitch } = G, ridge = Math.max(...[...o, ...S.creases.flatMap(c => within(lineIn(o, c.Q, c.d), c.lo, c.hi).flat().map(t => S.at(c.Q, c.d, t)))].map(S.z));
    return { area, thickness: t, height: ridge, ridge, eaves: G.e, pitch, roofArea: area / Math.cos(pitch * Math.PI / 180) };
  }
  return {};
}
