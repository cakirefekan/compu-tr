// Small plan (x, y) and solid helpers shared by the geometry modules. Pure; cm.
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
export const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
export const mul = (a, s) => [a[0] * s, a[1] * s];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
export const crs = (a, b) => a[0] * b[1] - a[1] * b[0];
export const len = (a) => Math.hypot(a[0], a[1]);
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l]; };
export const left = (d) => [-d[1], d[0]];
export const lerp = (a, b, s) => [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s];
export const area = (l) => l.reduce((s, a, i) => { const b = l[(i + 1) % l.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
export const perimeter = (l) => l.reduce((s, a, i) => s + dist(a, l[(i + 1) % l.length]), 0);
export const ccw = (l) => (area(l) < 0 ? l.slice().reverse() : l.slice());
export const rot = (p, c, deg) => { const r = deg * Math.PI / 180, s = Math.sin(r), k = Math.cos(r), x = p[0] - c[0], y = p[1] - c[1]; return [c[0] + x * k - y * s, c[1] + x * s + y * k]; };
// the crossing of the lines p + s d and q + t e, or null when they are parallel
export function lineX(p, d, q, e) {
  const den = crs(d, e); if (Math.abs(den) < 1e-12) return null;
  const s = crs(sub(q, p), e) / den; return [p[0] + d[0] * s, p[1] + d[1] * s];
}
// segments a-b and c-d: {s, t, p} where they cross (ends included), or null
export function segX(a, b, c, d, eps = 1e-9) {
  const r = sub(b, a), q = sub(d, c), den = crs(r, q); if (Math.abs(den) < 1e-12) return null;
  const s = crs(sub(c, a), q) / den, t = crs(sub(c, a), r) / den;
  return s >= -eps && s <= 1 + eps && t >= -eps && t <= 1 + eps ? { s, t, p: [a[0] + r[0] * s, a[1] + r[1] * s] } : null;
}
export function inside(p, l) {
  let on = false;
  for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const a = l[i], b = l[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) on = !on; }
  return on;
}
export function segDist(p, a, b) {
  const d = sub(b, a), l2 = dot(d, d), s = l2 ? Math.max(0, Math.min(1, dot(sub(p, a), d) / l2)) : 0;
  return dist(p, [a[0] + d[0] * s, a[1] + d[1] * s]);
}
// a closed sketch loop: null when fine, else the error code (SKETCH_OPEN, SKETCH_ZERO, SKETCH_CROSS)
export function loopProblem(l) {
  if (!Array.isArray(l) || l.length < 3 || l.some(p => !Array.isArray(p) || !Number.isFinite(p[0]) || !Number.isFinite(p[1]))) return "SKETCH_OPEN";
  if (l.some((p, i) => dist(p, l[(i + 1) % l.length]) < 0.1)) return "SKETCH_ZERO";
  const n = l.length;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    if (j === i + 1 || (i === 0 && j === n - 1)) continue;
    if (segX(l[i], l[(i + 1) % n], l[j], l[(j + 1) % n], 1e-9)) return "SKETCH_CROSS";
  }
  if (Math.abs(area(l)) < 1) return "SKETCH_ZERO";
  return null;
}
// clip a convex or any polygon by the half plane a x + b y + c <= 0 (Sutherland-Hodgman)
export function clipHalf(poly, [a, b, c]) {
  const f = (p) => a * p[0] + b * p[1] + c, out = [];
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length], fp = f(p), fq = f(q);
    if (fp <= 1e-9) out.push(p);
    if ((fp < -1e-9 && fq > 1e-9) || (fp > 1e-9 && fq < -1e-9)) { const s = fp / (fp - fq); out.push(lerp(p, q, s)); }
  });
  return out.filter((p, i) => dist(p, out[(i + 1) % out.length]) > 1e-7);
}
export const convex = (o) => o.every((a, i) => crs(sub(o[(i + 1) % o.length], a), sub(o[(i + 2) % o.length], o[(i + 1) % o.length])) > -1e-6);
// offset each edge of a CCW loop outwards by d[i] (its own distance); corners where the moved lines cross
export function offsetEdges(l, d) {
  const n = l.length, lines = l.map((a, i) => { const b = l[(i + 1) % n], u = unit(sub(b, a)), o = mul(left(u), -d[i]); return { p: add(a, o), u }; });
  return lines.map((L, i) => { const P = lines[(i + n - 1) % n]; return lineX(P.p, P.u, L.p, L.u) || L.p; });
}

// ---------- solids (core/mesh.js meshes: {v: [[x, y, z]], f: [[loop, hole, ...]]}) ----------
// a plan loop (CCW) with holes (any turn) pulled from z0 to z1
export function prismMesh(outer, holes, z0, z1) {
  const o = ccw(outer), hs = holes.map(h => ccw(h).reverse()), v = [], f = [];
  const put = (l, z) => l.map(p => v.push([p[0], p[1], z]) - 1);
  const lo = [o, ...hs].map(l => put(l, z0)), hi = [o, ...hs].map(l => put(l, z1));
  f.push(lo.map(l => l.slice().reverse()));
  f.push(hi.map(l => l.slice()));
  lo.forEach((l, k) => l.forEach((a, i) => { const b = l[(i + 1) % l.length]; f.push([[a, b, hi[k][(i + 1) % l.length], hi[k][i]]]); }));
  return { v, f };
}
// a block between two plan points on each of two faces: corners [p0, p1] on face A, [q0, q1] on face B, each with
// its bottom and top z: zb0 zb1 zt0 zt1 (at the 0 and 1 ends). Turned so that its faces look out.
export function blockMesh(p0, p1, q0, q1, zb0, zb1, zt0, zt1) {
  const v = [[...p0, zb0], [...p1, zb1], [...q1, zb1], [...q0, zb0], [...p0, zt0], [...p1, zt1], [...q1, zt1], [...q0, zt0]];
  let f = [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]];
  // (face A on the left of p0 -> p1 looking down: reversed when it is not)
  const turn = crs(sub(p1, p0), sub(q0, p0)) < 0;
  if (turn) f = f.map(l => l.slice().reverse());
  return { v, f: f.flatMap(l => flat(v, l) ? [[l]] : [[[l[0], l[1], l[2]]], [[l[0], l[2], l[3]]]]) };
}
function flat(v, l) {
  const [a, b, c, d] = l.map(i => v[i]), u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], x = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
  const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], nl = Math.hypot(...n) || 1;
  return Math.abs((n[0] * x[0] + n[1] * x[1] + n[2] * x[2]) / nl) < 1e-6;
}
// a straight bar of square section s from 3D point a to b
export function barMesh(a, b, s) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, z = d.map(x => x / l);
  const up = Math.abs(z[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
  let x = [up[1] * z[2] - up[2] * z[1], up[2] * z[0] - up[0] * z[2], up[0] * z[1] - up[1] * z[0]]; const xl = Math.hypot(...x); x = x.map(q => q / xl * s / 2);
  const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
  const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]], v = [];
  for (const P of [a, b]) for (const [i, j] of c) v.push([0, 1, 2].map(k => P[k] + x[k] * i + y[k] * j));
  return { v, f: [[[0, 3, 2, 1]], [[4, 5, 6, 7]], [[0, 1, 5, 4]], [[1, 2, 6, 5]], [[2, 3, 7, 6]], [[3, 0, 4, 7]]] };
}
// several meshes as one (no shared corners)
export function joinMeshes(list) {
  const v = [], f = [];
  for (const m of list) { const k = v.length; v.push(...m.v); f.push(...m.f.map(face => face.map(l => l.map(i => i + k)))); }
  return { v, f };
}
export function bboxOf(meshes) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const m of meshes) for (const p of m.v) for (let k = 0; k < 3; k++) { if (p[k] < lo[k]) lo[k] = p[k]; if (p[k] > hi[k]) hi[k] = p[k]; }
  return lo[0] === Infinity ? null : { lo, hi };
}
