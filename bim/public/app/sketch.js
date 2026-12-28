// Pure helpers of the sketch tools (tools.js), DOM-free so node tests can run them (bim/tests/sketch.test.mjs):
//   arcThrough(A, B, C)          the arc from A to B that passes through C, as points after A up to B (B exact)
//   arcByRadius(A, B, r, toward) the shorter arc from A to B of radius r that bulges toward the point `toward`
//   loopFromLines(lines)         a closed boundary from picked lines: line i meets line i+1 (the last meets the first)
//   constrainOrtho(q, ref)       q moved onto the horizontal or the vertical through ref (whichever is nearer)
// Arcs are kept as straight pieces (at most STEP_DEG degrees each): the kernel's walls, boundaries and paths are
// straight, so a curved wall is a chain of short straight walls (bim/README.md, not done: true curves).
import * as G from "./geom/util.js";

export const STEP_DEG = 15;
const TAU = Math.PI * 2;
const norm = (a) => ((a % TAU) + TAU) % TAU;

// the circle through three points: {c, r}, or null when they are on one line
export function circle3(A, B, C) {
  const d = 2 * (A[0] * (B[1] - C[1]) + B[0] * (C[1] - A[1]) + C[0] * (A[1] - B[1]));
  if (Math.abs(d) < 1e-9) return null;
  const a2 = G.dot(A, A), b2 = G.dot(B, B), c2 = G.dot(C, C);
  const c = [(a2 * (B[1] - C[1]) + b2 * (C[1] - A[1]) + c2 * (A[1] - B[1])) / d, (a2 * (C[0] - B[0]) + b2 * (A[0] - C[0]) + c2 * (B[0] - A[0])) / d];
  return { c, r: G.dist(c, A) };
}
export function arcThrough(A, B, C, step = STEP_DEG) {
  const k = circle3(A, B, C);
  if (!k || G.dist(A, B) < 1e-6) return null;
  const { c, r } = k, aA = Math.atan2(A[1] - c[1], A[0] - c[0]);
  const sAB = norm(Math.atan2(B[1] - c[1], B[0] - c[0]) - aA), sAC = norm(Math.atan2(C[1] - c[1], C[0] - c[0]) - aA);
  const sweep = sAC < sAB ? sAB : -(TAU - sAB);
  const n = Math.max(2, Math.ceil(Math.abs(sweep) / (step * Math.PI / 180)));
  const out = [];
  for (let i = 1; i < n; i++) { const a = aA + sweep * i / n; out.push([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]); }
  out.push([B[0], B[1]]);
  return { points: out, center: c, radius: r, sweep: sweep * 180 / Math.PI };
}
export function arcByRadius(A, B, r, toward, step = STEP_DEG) {
  const d = G.dist(A, B);
  if (!(r > 0) || d < 1e-6 || r < d / 2 - 1e-9) return null;
  const s = Math.sign(G.crs(G.sub(B, A), G.sub(toward, A))) || 1, n = G.left(G.unit(G.sub(B, A))), M = G.lerp(A, B, 0.5);
  const h = Math.sqrt(Math.max(0, r * r - d * d / 4));
  return arcThrough(A, B, G.add(M, G.mul(n, s * (r - h))), step);
}
// lines: [[a, b], ...] in the order picked; null when two following lines are parallel or the loop is not simple
export function loopFromLines(lines) {
  if (!Array.isArray(lines) || lines.length < 3) return null;
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const [a, b] = lines[(i + lines.length - 1) % lines.length], [c, d] = lines[i];
    const x = G.lineX(a, G.sub(b, a), c, G.sub(d, c));
    if (!x) return null;
    out.push([+x[0].toFixed(6), +x[1].toFixed(6)]);
  }
  return G.loopProblem(out) ? null : out;
}
export function constrainOrtho(q, ref) {
  if (!ref) return q;
  return Math.abs(q[0] - ref[0]) >= Math.abs(q[1] - ref[1]) ? [q[0], ref[1]] : [ref[0], q[1]];
}
