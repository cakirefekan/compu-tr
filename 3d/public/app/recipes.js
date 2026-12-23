// 3d.compu.tr: sized shapes (Ölçülü). A wall, a slab, a room or a column can be made from its sizes
// instead of a free mesh; its shape is made again whenever a size changes. Sizes split in two:
// per piece (where this one runs: a wall's path and height, a slab's outline) and per type (what
// its twins share: a wall's thickness). All in the object's own coordinates, centimetres, z up.
//   wall:   {path: [[x, y], ...], closed, thickness, height}
//   slab:   {outline: [[x, y], ...], thickness}
//   room:   {outline: [[x, y], ...], height}
//   column: {width, depth, height}
import * as M from "./mesh.js";

export const RECIPES = {
  wall: { perPiece: ["path", "closed", "height"], perType: ["thickness"] },
  slab: { perPiece: ["outline"], perType: ["thickness"] },
  room: { perPiece: ["outline", "height"], perType: [] },
  column: { perPiece: [], perType: ["width", "depth", "height"] },
};
export const isSized = (r) => !!(r && RECIPES[r.type]);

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
// the shape a recipe makes
export function make(r) {
  const p = r.params || {};
  if (r.type === "wall") {
    const t = Math.max(0.1, p.thickness || 20), h = Math.max(0.1, p.height || 280), path = p.path || [[0, 0], [100, 0]];
    // a loop: the left of a counter-clockwise line is its inside
    if (p.closed && path.length > 2) return prism([offsetLine(ccw(path), -t / 2, true), offsetLine(ccw(path), t / 2, true)], 0, h);
    const left = offsetLine(path, t / 2, false), right = offsetLine(path, -t / 2, false);
    return prism([[...left, ...right.reverse()]], 0, h);
  }
  if (r.type === "slab") return prism([p.outline || [[0, 0], [100, 0], [100, 100], [0, 100]]], 0, Math.max(0.1, p.thickness || 20));
  if (r.type === "room") return prism([p.outline || [[0, 0], [100, 0], [100, 100], [0, 100]]], 0, Math.max(0.1, p.height || 280));
  if (r.type === "column") {
    const w = Math.max(0.1, p.width || 30), d = Math.max(0.1, p.depth || 30);
    return prism([[[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]]], 0, Math.max(0.1, p.height || 280));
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
  const up = n[2] > 0.999, down = n[2] < -0.999, side = Math.abs(n[2]) < 1e-3;
  if (r.type === "wall") {
    if (up) return { ...p, height: Math.max(0.1, p.height + d) };
    if (!side || p.closed || p.path.length !== 2) return null;
    const [a, b] = p.path, dir = [b[0] - a[0], b[1] - a[1]], L = Math.hypot(...dir), u = [dir[0] / L, dir[1] / L], along = n[0] * u[0] + n[1] * u[1];
    // an end: longer or shorter
    if (Math.abs(along) > 0.999) return along > 0 ? { ...p, path: [a, [b[0] + u[0] * d, b[1] + u[1] * d]] } : { ...p, path: [[a[0] - u[0] * d, a[1] - u[1] * d], b] };
    // a side: thicker or thinner, the other side staying
    if (Math.abs(along) < 1e-3) {
      const s = [n[0] * d / 2, n[1] * d / 2];
      return { ...p, thickness: Math.max(0.1, p.thickness + d), path: p.path.map(q => [q[0] + s[0], q[1] + s[1]]) };
    }
    return null;
  }
  if (r.type === "slab") return up ? { ...p, thickness: Math.max(0.1, p.thickness + d) } : null;
  if (r.type === "room" || r.type === "column") return up ? { ...p, height: Math.max(0.1, p.height + d) } : null;
  return null;
}
// what the panel and the checks read
export function measures(r) {
  const p = r.params;
  if (r.type === "wall") return { length: pathLength(p.path, p.closed), thickness: p.thickness, height: p.height };
  if (r.type === "slab") return { area: polyArea(p.outline), thickness: p.thickness };
  if (r.type === "room") return { area: polyArea(p.outline), height: p.height, volume: polyArea(p.outline) * p.height };
  if (r.type === "column") return { width: p.width, depth: p.depth, height: p.height };
  return {};
}
