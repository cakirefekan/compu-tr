// Room boundaries (p1-spec.md §5.7): the planar arrangement of the bounding outlines (walls' finish faces,
// columns) and separation lines, split where they cross, walked face by face; a room is the smallest face around
// its point that is not inside a wall or column body. Faces of other outlines inside it are its holes. Pure; cm.
import * as G from "./util.js";

const TOL = 0.1;
// bodies: [ring] (wall and column outlines); lines: [[a, b]] (separation lines)
// -> {loop, holes, area, perimeter} or null (not enclosed, or the point is inside a body)
export function roomLoop(point, bodies, lines) { return plan(bodies, lines).find(point); }
// the arrangement of a level's outlines, made once: {faces, find(point)}
export function plan(bodies, lines) {
  const segs = [];
  for (const r of bodies) r.forEach((a, i) => segs.push([a, r[(i + 1) % r.length]]));
  for (const l of lines) segs.push([l[0], l[1]]);
  const faces = arrangement(segs).map(f => ({ f, A: G.area(f), box: boxOf(f) }));
  const pos = faces.filter(x => x.A > 1e-6), neg = faces.filter(x => x.A < -1e-6);
  const within = (b, q) => q[0] >= b[0] - TOL && q[0] <= b[2] + TOL && q[1] >= b[1] - TOL && q[1] <= b[3] + TOL;
  function find(point) {
    if (bodies.some(r => G.inside(point, r))) return null;
    let best = null;
    for (const x of pos) if (within(x.box, point) && (!best || x.A < best.A) && G.inside(point, x.f)) best = x;
    if (!best) return null;
    // holes: the outer boundaries (clockwise faces) of the pieces standing inside it
    const holes = neg.filter(x => within(best.box, x.box.slice(0, 2)) && within(best.box, x.box.slice(2)) && x.f.every(q => G.inside(q, best.f) || onRing(q, best.f)) && !x.f.every(q => onRing(q, best.f)) && !G.inside(point, x.f)).map(x => x.f);
    const keep = holes.filter(h => !holes.some(o => o !== h && Math.abs(G.area(o)) > Math.abs(G.area(h)) && h.every(q => G.inside(q, o) || onRing(q, o))));
    const area = best.A - keep.reduce((s, h) => s + Math.abs(G.area(h)), 0);
    return { loop: best.f, holes: keep.map(h => h.slice().reverse()), area, perimeter: G.perimeter(best.f) + keep.reduce((s, h) => s + G.perimeter(h), 0) };
  }
  return { faces: faces.map(x => x.f), find };
}
const boxOf = (l) => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const q of l) { if (q[0] < a) a = q[0]; if (q[1] < b) b = q[1]; if (q[0] > c) c = q[0]; if (q[1] > d) d = q[1]; } return [a, b, c, d]; };
const onRing = (q, r) => r.some((a, i) => G.segDist(q, a, r[(i + 1) % r.length]) < TOL * 2);

// segments -> the faces of their arrangement, each a loop with the face on its left (CCW: bounded faces)
export function arrangement(segs) {
  // split every segment where others cross or touch it
  const cuts = segs.map(() => [0, 1]), boxes = segs.map(([a, b]) => [Math.min(a[0], b[0]) - TOL, Math.min(a[1], b[1]) - TOL, Math.max(a[0], b[0]) + TOL, Math.max(a[1], b[1]) + TOL]);
  // (sorted by their left edge, a pair is looked at only when their boxes meet)
  const order = segs.map((_, i) => i).sort((i, j) => boxes[i][0] - boxes[j][0]);
  for (let oi = 0; oi < order.length; oi++) for (let oj = oi + 1; oj < order.length; oj++) {
    const i = order[oi], j = order[oj], bi = boxes[i], bj = boxes[j];
    if (bj[0] > bi[2]) break;
    if (bj[1] > bi[3] || bj[3] < bi[1]) continue;
    const [a, b] = segs[i], [c, d] = segs[j], x = G.segX(a, b, c, d, 1e-9);
    if (x) { cuts[i].push(x.s); cuts[j].push(x.t); continue; }
    // touching: an end on the other segment (also when they are parallel)
    for (const [k, p, s0, s1] of [[i, c, a, b], [i, d, a, b], [j, a, c, d], [j, b, c, d]]) {
      if (G.segDist(p, s0, s1) < TOL) { const dd = G.sub(s1, s0), l2 = G.dot(dd, dd); cuts[k].push(G.dot(G.sub(p, s0), dd) / l2); }
    }
  }
  const verts = [], key = new Map(), vid = (p) => {
    const k = Math.round(p[0] / TOL) + "," + Math.round(p[1] / TOL);
    let i = key.get(k); if (i === undefined) { for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const k2 = (Math.round(p[0] / TOL) + dx) + "," + (Math.round(p[1] / TOL) + dy), j = key.get(k2); if (j !== undefined && G.dist(verts[j], p) < TOL) { i = j; break; } } }
    if (i === undefined) { i = verts.push(p) - 1; } key.set(k, i); return i;
  };
  const edges = new Set();
  segs.forEach(([a, b], i) => {
    const ts = [...new Set(cuts[i].map(s => Math.min(1, Math.max(0, s))))].sort((x, y) => x - y), pts = ts.map(s => vid(G.lerp(a, b, s)));
    for (let k = 1; k < pts.length; k++) if (pts[k] !== pts[k - 1]) edges.add(Math.min(pts[k], pts[k - 1]) + ":" + Math.max(pts[k], pts[k - 1]));
  });
  // half-edges; at each vertex the outgoing ones sorted by angle
  const out = new Map();
  for (const e of edges) { const [u, v] = e.split(":").map(Number); for (const [x, y] of [[u, v], [v, u]]) { if (!out.has(x)) out.set(x, []); out.get(x).push(y); } }
  const ang = (x, y) => Math.atan2(verts[y][1] - verts[x][1], verts[y][0] - verts[x][0]);
  for (const [x, list] of out) list.sort((p, q) => ang(x, p) - ang(x, q));
  const used = new Set(), faces = [];
  for (const [x, list] of out) for (const y of list) {
    if (used.has(x + ">" + y)) continue;
    const loop = []; let u = x, v = y, guard = 0;
    while (!used.has(u + ">" + v) && guard++ < 100000) {
      used.add(u + ">" + v); loop.push(verts[u]);
      // next: at v, the edge just clockwise from the way back (v -> u), which keeps the face on the left
      const l = out.get(v), back = l.indexOf(u), w = l[(back - 1 + l.length) % l.length];
      u = v; v = w;
    }
    if (loop.length >= 3) faces.push(loop);
  }
  return faces;
}
