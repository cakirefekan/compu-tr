// compu.tr core: curves. A curve is {type, pts, closed, seg}: its points (in the object's own
// coordinates) and how it runs through them:
//   "poly"    straight from point to point (a polyline)
//   "smooth"  a smooth curve through every point (centripetal Catmull-Rom: no loops, no overshoot)
//   "control" a smooth curve pulled by the points, touching the first and the last (uniform cubic B-spline)
// seg: the straight pieces drawn for each span (more: rounder). The curve is kept; the edges drawn
// are made from it, so moving a point redraws the whole curve.
// A curve object's mesh has no faces, only edges: {v, f: [], e: [[a, b], ...]}.
import * as M from "./mesh.js";

const lerp = (a, b, t) => M.add(a, M.mul(M.sub(b, a), t));

export function sample(c) {
  const p = c.pts, n = p.length, seg = Math.max(1, Math.min(64, Math.round(c.seg || 8)));
  if (n < 2 || c.type === "poly") return p.map(q => q.slice());
  if (c.type === "control") return bspline(p, c.closed, seg);
  return catmull(p, c.closed, seg);
}
// through the points; alpha 0.5 (centripetal), the Barry-Goldman form
function catmull(p, closed, seg) {
  const n = p.length, out = [];
  const at = (i) => (closed ? p[(i + n) % n] : i < 0 ? M.sub(M.mul(p[0], 2), p[1]) : i >= n ? M.sub(M.mul(p[n - 1], 2), p[n - 2]) : p[i]);
  const spans = closed ? n : n - 1;
  for (let i = 0; i < spans; i++) {
    const P0 = at(i - 1), P1 = at(i), P2 = at(i + 1), P3 = at(i + 2);
    const k = (a, b) => Math.max(1e-6, Math.sqrt(M.len(M.sub(b, a))));
    const t0 = 0, t1 = t0 + k(P0, P1), t2 = t1 + k(P1, P2), t3 = t2 + k(P2, P3);
    for (let j = 0; j < seg; j++) {
      const t = t1 + (t2 - t1) * (j / seg);
      const A1 = lerp(P0, P1, (t - t0) / (t1 - t0)), A2 = lerp(P1, P2, (t - t1) / (t2 - t1)), A3 = lerp(P2, P3, (t - t2) / (t3 - t2));
      const B1 = lerp(A1, A2, (t - t0) / (t2 - t0)), B2 = lerp(A2, A3, (t - t1) / (t3 - t1));
      out.push(lerp(B1, B2, (t - t1) / (t2 - t1)));
    }
  }
  if (!closed) out.push(p[n - 1].slice());
  return out;
}
// pulled by the points; an open one starts and ends on its end points (the ends repeated)
function bspline(p, closed, seg) {
  const n = p.length, out = [];
  const q = closed ? p : [p[0], p[0], ...p, p[n - 1], p[n - 1]];
  const m = q.length, spans = closed ? n : m - 3;
  const at = (i) => q[(i + m) % m];
  for (let i = 0; i < spans; i++) {
    const P0 = at(i), P1 = at(i + 1), P2 = at(i + 2), P3 = at(i + 3);
    for (let j = 0; j < seg; j++) {
      const t = j / seg, t2 = t * t, t3 = t2 * t;
      const b0 = (1 - 3 * t + 3 * t2 - t3) / 6, b1 = (4 - 6 * t2 + 3 * t3) / 6, b2 = (1 + 3 * t + 3 * t2 - 3 * t3) / 6, b3 = t3 / 6;
      out.push(M.add(M.add(M.mul(P0, b0), M.mul(P1, b1)), M.add(M.mul(P2, b2), M.mul(P3, b3))));
    }
  }
  if (!closed) out.push(p[n - 1].slice());
  return out;
}
export function toMesh(c) {
  const v = sample(c), e = [];
  for (let i = 0; i + 1 < v.length; i++) e.push([i, i + 1]);
  if (c.closed && v.length > 2) e.push([v.length - 1, 0]);
  return { v, f: [], e };
}
export function length(c) {
  const v = sample(c);
  let s = 0;
  for (let i = 0; i + 1 < v.length; i++) s += M.len(M.sub(v[i + 1], v[i]));
  if (c.closed && v.length > 2) s += M.len(M.sub(v[0], v[v.length - 1]));
  return s;
}
export const clone = (c) => ({ ...c, pts: c.pts.map(p => p.slice()) });
export function fromJSON(j) {
  if (!j || !Array.isArray(j.pts) || j.pts.length < 2) return null;
  const pts = j.pts.map(p => (Array.isArray(p) && p.length === 3 ? p.map(Number) : null));
  if (pts.some(p => !p || p.some(x => !Number.isFinite(x)))) return null;
  const type = ["poly", "smooth", "control"].includes(j.type) ? j.type : "poly";
  return { type, pts: pts.slice(0, 5000), closed: !!j.closed && pts.length > 2, seg: Math.max(1, Math.min(64, Math.round(Number(j.seg) || 8))) };
}
const r6 = (x) => Math.round(x * 1e6) / 1e6 || 0;
export function toJSON(c, k = 1) {
  const j = { type: c.type, pts: c.pts.map(p => p.map(x => r6(x / k))) };
  if (c.closed) j.closed = true;
  if (c.type !== "poly") j.seg = c.seg;
  return j;
}
// a flat closed curve's plane, or null when it is not flat
export function planeOf(c, tol = 1e-4) {
  const v = sample(c);
  if (v.length < 3) return null;
  let n = [0, 0, 0];
  for (let i = 0; i < v.length; i++) { const a = v[i], b = v[(i + 1) % v.length]; n = M.add(n, [(a[1] - b[1]) * (a[2] + b[2]), (a[2] - b[2]) * (a[0] + b[0]), (a[0] - b[0]) * (a[1] + b[1])]); }
  if (M.len(n) < 1e-12) return null;
  n = M.norm(n);
  const d = M.dot(v[0], n), size = Math.max(1, ...v.map(p => M.len(M.sub(p, v[0]))));
  return v.every(p => Math.abs(M.dot(p, n) - d) <= tol * size) ? { n, d } : null;
}
