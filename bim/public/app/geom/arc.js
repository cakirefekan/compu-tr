// (O-T, behaviour-map §34 T4) A wall's location line: straight from a to b, or a true circular arc. The arc is kept
// as one number, geom.bulge: the signed distance from the chord's middle to the arc's middle, positive on the left
// of a → b (so it does not change when the wall is moved or turned; a mirror swaps a and b and keeps it). Pure; cm.
//   arcOf(a, b, h) -> null (straight) | {c, R, dir (+1 counter-clockwise from a to b, -1 clockwise), th0 (angle of a
//     at c, radians), sweep (radians, > 0), L (arc length)}
//   pathOf(geom) -> {L, arc, at(t), u(t) (unit tangent towards b), nearest(q) -> {t, d, q}} for t = length from a
//   arcMid(a, b, h), bulgeThrough(a, b, q) (the bulge of the arc from a to b through q, or null: in line)
import * as G from "./util.js";

// the largest turn an arc wall may make, 270 degrees (our rule; no verified source gives a limit): past it the wall's faces
// come round towards each other and its ends nearly meet
export const MAX_SWEEP = 1.5 * Math.PI;
export const sweepOk = (a, b, h) => { const A = arcOf(a, b, h); return !A || A.sweep <= MAX_SWEEP + 1e-9; };
export function arcOf(a, b, h) {
  if (!Number.isFinite(h) || Math.abs(h) < 1e-6) return null;
  const c2 = G.dist(a, b) / 2; if (c2 < 1e-9) return null;
  const R = (c2 * c2 + h * h) / (2 * Math.abs(h)), n = G.left(G.unit(G.sub(b, a))), m = G.lerp(a, b, 0.5);
  const c = G.add(m, G.mul(n, h - Math.sign(h) * R)), dir = h > 0 ? -1 : 1, sweep = 4 * Math.atan(Math.abs(h) / c2);
  return { c, R, dir, th0: Math.atan2(a[1] - c[1], a[0] - c[0]), sweep, L: R * sweep };
}
export const arcMid = (a, b, h) => G.add(G.lerp(a, b, 0.5), G.mul(G.left(G.unit(G.sub(b, a))), h || 0));
export function bulgeThrough(a, b, q) {
  const d = G.dist(a, b); if (d < 1e-6) return null;
  const A = G.sub(b, a), side = G.crs(A, G.sub(q, a)); if (Math.abs(side) / d < 1e-6) return null;
  // the circle through a, b and q; the arc's middle is the circle's point on the chord's normal, on q's side
  const ax = a[0], ay = a[1], bx = b[0], by = b[1], cx = q[0], cy = q[1];
  const D = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by)); if (Math.abs(D) < 1e-9) return null;
  const a2 = ax * ax + ay * ay, b2 = bx * bx + by * by, c2 = cx * cx + cy * cy;
  const c = [(a2 * (by - cy) + b2 * (cy - ay) + c2 * (ay - by)) / D, (a2 * (cx - bx) + b2 * (ax - cx) + c2 * (bx - ax)) / D], R = G.dist(c, a);
  const n = G.left(G.unit(A)), m = G.lerp(a, b, 0.5), k = G.dot(G.sub(c, m), n);
  // (the arc's middle: the circle's point on the chord's normal on q's side, m + n h with |m + n h - c| = R)
  return side > 0 ? k + R : k - R;
}
export function pathOf(g) {
  const a = g.a, b = g.b, A = arcOf(a, b, g.bulge);
  if (!A) {
    const d = G.sub(b, a), L = G.len(d), u = G.unit(d);
    return { L, arc: null, at: (t) => G.add(a, G.mul(u, t)), u: () => u,
      nearest: (q) => { const t = Math.max(0, Math.min(L, G.dot(G.sub(q, a), u))), p = G.add(a, G.mul(u, t)); return { t, d: G.dist(q, p), q: p }; } };
  }
  const { c, R, dir, th0, sweep, L } = A, th = (t) => th0 + dir * t / R;
  const at = (t) => { const x = th(t); return [c[0] + R * Math.cos(x), c[1] + R * Math.sin(x)]; };
  const u = (t) => { const x = th(t); return [-dir * Math.sin(x), dir * Math.cos(x)]; };
  const nearest = (q) => {
    // the angle of q from a, along the arc's turn; outside the sweep, the nearer end
    let k = (Math.atan2(q[1] - c[1], q[0] - c[0]) - th0) * dir; k = ((k % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    let t = k * R; if (k > sweep) t = (k - sweep) < (2 * Math.PI - k) ? L : 0;
    const p = at(t); return { t, d: G.dist(q, p), q: p };
  };
  return { L, arc: A, at, u, nearest };
}
