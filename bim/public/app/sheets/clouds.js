// Revision cloud geometry (p2b-spec.md §3.5; behaviour-map §31): arcs of about the arc length along each edge of a
// loop, bulging outwards (a loop is kept counter-clockwise), or inwards when flipped. Pure.
//   cloudPath(loop, arc, flip) -> SVG path data in the loop's units (arc: the arc length in the same units)
//   arcCount(loop, arc) -> how many arcs the path has
import * as G from "../geom/util.js";

const f3 = (x) => +x.toFixed(3);
const segments = (loop, arc) => loop.map((a, i) => { const b = loop[(i + 1) % loop.length], L = G.dist(a, b); return { a, b, n: Math.max(1, Math.round(L / Math.max(arc, 1e-6))) }; });
export const arcCount = (loop, arc) => segments(loop, arc).reduce((s, x) => s + x.n, 0);
export function cloudPath(loop, arc, flip = false) {
  if (!loop || loop.length < 3) return "";
  const ccw = G.area ? G.area(loop) >= 0 : true, out = ["M" + f3(loop[0][0]) + "," + f3(loop[0][1])];
  // (sweep 1 turns counter-clockwise in y-up coordinates: outwards on a counter-clockwise loop)
  const sweep = (ccw ? 1 : 0) ^ (flip ? 1 : 0);
  for (const { a, b, n } of segments(loop, arc)) {
    const step = G.dist(a, b) / n, r = step * 0.6;
    for (let i = 1; i <= n; i++) { const q = G.lerp(a, b, i / n); out.push(`A${f3(r)},${f3(r)} 0 0 ${sweep} ${f3(q[0])},${f3(q[1])}`); }
  }
  return out.join("") + "Z";
}
