// 3d.compu.tr: shapes made from other shapes. Pure functions on world coordinates (centimetres).
//   sweep:    a flat profile carried along a path (a handrail, a cornice, a pipe, a frame)
//   terrain:  a ground surface through contour lines or points (a site model)
//   faceFrom: a flat closed curve filled with a face
//   weld:     curves that meet end to end joined into one
// Each is written for this tool from the geometry itself (miter planes, Delaunay triangulation).
import * as M from "./mesh.js";

const project = (x, d, P, m) => { const den = M.dot(d, m); if (Math.abs(den) < 1e-9) return x.slice(); return M.add(x, M.mul(d, M.dot(M.sub(P, x), m) / den)); };
function newell(v, loop) {
  let x = 0, y = 0, z = 0;
  for (let i = 0; i < loop.length; i++) {
    const a = v[loop[i]], b = v[loop[(i + 1) % loop.length]];
    x += (a[1] - b[1]) * (a[2] + b[2]); y += (a[2] - b[2]) * (a[0] + b[0]); z += (a[0] - b[0]) * (a[1] + b[1]);
  }
  return [x, y, z];
}
const flip = (m) => ({ v: m.v, f: m.f.map(face => face.map(l => l.slice().reverse())) });

// ---------- sweep ----------
// profile: loops of points [outer, hole, ...] (a face, in the world); path: points (a curve or a
// face's outline); closed: the path comes back to its start. At every bend the profile is cut by
// the plane halfway between the two directions (a mitre), so the corners meet cleanly.
// -> a closed solid, or null
export function sweep(profile, path, closed) {
  const P = [];
  for (const p of path) if (!P.length || M.len(M.sub(p, P[P.length - 1])) > 1e-6) P.push(p);
  if (closed && P.length > 2 && M.len(M.sub(P[0], P[P.length - 1])) < 1e-6) P.pop();
  const n = P.length;
  if (n < 2 || (closed && n < 3) || !profile.length || profile[0].length < 3) return null;
  const segs = closed ? n : n - 1;
  const d = [];
  for (let i = 0; i < segs; i++) d.push(M.norm(M.sub(P[(i + 1) % n], P[i])));
  // the profile turned so that its face looks back along the path (the start cap faces out)
  const flat = profile.flat(), v0 = { v: flat, f: [] };
  let loops = [];
  let at = 0;
  for (const l of profile) { loops.push(l.map((_, k) => at + k)); at += l.length; }
  const np = M.norm(newell(flat, loops[0]));
  if (M.dot(np, d[0]) > 0) loops = loops.map(l => l.slice().reverse());
  const mitre = (j) => {
    if (!closed && j === 0) return d[0];
    if (!closed && j === n - 1) return d[n - 2];
    const a = d[(j - 1 + segs) % segs], b = d[j % segs], s = M.add(a, b);
    return M.len(s) < 1e-6 ? b : M.norm(s);
  };
  // the rings: the profile at every point of the path
  const rings = [];
  let cur = loops.map(l => l.map(i => project(v0.v[i], d[0], P[0], mitre(0))));
  rings.push(cur);
  for (let j = 1; j < n; j++) {
    cur = cur.map(l => l.map(x => project(x, d[j - 1], P[j], mitre(j))));
    rings.push(cur);
  }
  const v = [], idx = rings.map(r => r.map(l => l.map(p => { v.push(p); return v.length - 1; })));
  const f = [];
  const steps = closed ? n : n - 1;
  for (let j = 0; j < steps; j++) {
    const A = idx[j], B = idx[(j + 1) % n];
    A.forEach((loop, li) => loop.forEach((a, k) => {
      const b = loop[(k + 1) % loop.length], a2 = B[li][k], b2 = B[li][(k + 1) % loop.length];
      f.push([[b, a, a2, b2]]);
    }));
  }
  if (!closed) {
    f.push(idx[0].map(l => l.slice()));
    f.push(idx[n - 1].map(l => l.slice().reverse()));
  }
  let out = { v, f };
  if (M.volume(out) < 0) out = flip(out);
  if (M.isClosed(out)) { const c = M.cleanup(out); if (M.isClosed(c)) out = c; }
  return out;
}

// ---------- terrain ----------
// Delaunay triangulation of points in the plane (Bowyer-Watson): [[x, y], ...] -> [[i, j, k], ...]
// counter-clockwise. Simple and exact enough for the few thousand points of a site model.
export function delaunay(pts) {
  const n = pts.length;
  if (n < 3) return [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const [x, y] of pts) { minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y); }
  const dm = Math.max(maxX - minX, maxY - minY) || 1, mx = (minX + maxX) / 2, my = (minY + maxY) / 2;
  const P = pts.concat([[mx - 20 * dm, my - dm], [mx, my + 20 * dm], [mx + 20 * dm, my - dm]]);
  const circ = (a, b, c) => {
    const [ax, ay] = P[a], [bx, by] = P[b], [cx, cy] = P[c];
    const D = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
    if (Math.abs(D) < 1e-18) return { x: 0, y: 0, r2: Infinity };
    const a2 = ax * ax + ay * ay, b2 = bx * bx + by * by, c2 = cx * cx + cy * cy;
    const x = (a2 * (by - cy) + b2 * (cy - ay) + c2 * (ay - by)) / D, y = (a2 * (cx - bx) + b2 * (ax - cx) + c2 * (bx - ax)) / D;
    return { x, y, r2: (ax - x) ** 2 + (ay - y) ** 2 };
  };
  let tris = [{ v: [n, n + 1, n + 2], c: circ(n, n + 1, n + 2) }];
  for (let i = 0; i < n; i++) {
    const [px, py] = P[i], bad = [], keep = [];
    for (const t of tris) ((px - t.c.x) ** 2 + (py - t.c.y) ** 2 < t.c.r2 * (1 + 1e-12) ? bad : keep).push(t);
    const edgeCount = new Map();
    for (const t of bad) for (let k = 0; k < 3; k++) {
      const a = t.v[k], b = t.v[(k + 1) % 3], key = a < b ? a + "," + b : b + "," + a;
      const e = edgeCount.get(key);
      edgeCount.set(key, e ? { n: e.n + 1 } : { n: 1, a, b });
    }
    tris = keep;
    for (const e of edgeCount.values()) if (e.n === 1) tris.push({ v: [e.a, e.b, i], c: circ(e.a, e.b, i) });
  }
  const out = [];
  for (const t of tris) {
    if (t.v.some(k => k >= n)) continue;
    const [a, b, c] = t.v, cr = (P[b][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[b][1] - P[a][1]) * (P[c][0] - P[a][0]);
    if (Math.abs(cr) < 1e-12) continue;
    out.push(cr > 0 ? [a, b, c] : [a, c, b]);
  }
  return out;
}
// points (contour lines' points, survey points) -> a ground surface; base: the depth of the solid
// under its lowest point (a site model that can be printed), or 0 for the surface alone.
// maxEdge: triangles with a longer side are left out (the outline follows the points, not their hull).
export function terrain(points, { base = 0, maxEdge = 0 } = {}) {
  const tol = 1e-4, seen = new Map(), pts = [];
  for (const p of points) {
    const k = Math.round(p[0] / tol) + "," + Math.round(p[1] / tol);
    if (seen.has(k)) continue;
    seen.set(k, pts.length);
    pts.push(p.slice());
  }
  let tris = delaunay(pts.map(p => [p[0], p[1]]));
  if (maxEdge > 0) {
    const long = (a, b) => Math.hypot(pts[a][0] - pts[b][0], pts[a][1] - pts[b][1]) > maxEdge;
    tris = tris.filter(([a, b, c]) => !long(a, b) && !long(b, c) && !long(c, a));
  }
  if (!tris.length) return null;
  let mesh = { v: pts, f: tris.map(t => [t]) };
  if (base > 0) {
    // walls along the outline and a flat bottom
    const minZ = Math.min(...pts.map(p => p[2])) - base;
    const used = new Set();
    for (const t of tris) for (let k = 0; k < 3; k++) used.add(t[k] + ">" + t[(k + 1) % 3]);
    const next = new Map();
    for (const e of used) { const [a, b] = e.split(">").map(Number); if (!used.has(b + ">" + a)) next.set(a, b); }
    const start = next.keys().next().value, loop = [start];
    for (let x = next.get(start), g = 0; x !== start && x !== undefined && g < 100000; x = next.get(x), g++) loop.push(x);
    if (loop.length < 3 || loop.length !== next.size) return mesh;     // an outline in pieces: the surface alone
    const v = pts.slice(), low = new Map();
    for (const i of loop) { low.set(i, v.length); v.push([pts[i][0], pts[i][1], minZ]); }
    const f = mesh.f.slice();
    loop.forEach((a, k) => { const b = loop[(k + 1) % loop.length]; f.push([[b, a, low.get(a), low.get(b)]]); });
    f.push([loop.map(i => low.get(i)).reverse()]);
    mesh = { v, f };
    if (M.volume(mesh) < 0) mesh = flip(mesh);
  }
  return mesh;
}

// ---------- faces and joins ----------
// a flat closed curve's points -> one face (looking up when the curve lies flat), or null
export function faceFrom(points) {
  const ring = [];
  for (const p of points) if (!ring.length || M.len(M.sub(p, ring[ring.length - 1])) > 1e-6) ring.push(p);
  if (ring.length > 2 && M.len(M.sub(ring[0], ring[ring.length - 1])) < 1e-6) ring.pop();
  if (ring.length < 3) return null;
  const loop = ring.map((_, i) => i), n = newell(ring, loop);
  if (M.len(n) < 1e-9) return null;
  const nn = M.norm(n), d = M.dot(ring[0], nn), size = Math.max(1, ...ring.map(p => M.len(M.sub(p, ring[0]))));
  if (ring.some(p => Math.abs(M.dot(p, nn) - d) > 1e-4 * size)) return null;
  // flat on the ground or a table: the face looks up
  return { v: ring, f: [[nn[2] < -0.5 ? loop.reverse() : loop]] };
}
// curves (lists of points, open) that meet end to end -> one list ({pts, closed}), or null when
// they do not make a single chain
export function weld(lists, tol = 1e-3) {
  const left = lists.map(l => l.slice());
  if (!left.length) return null;
  let chain = left.shift();
  const same = (a, b) => M.len(M.sub(a, b)) < tol;
  while (left.length) {
    const head = chain[0], tail = chain[chain.length - 1];
    const i = left.findIndex(l => same(l[0], tail) || same(l[l.length - 1], tail) || same(l[0], head) || same(l[l.length - 1], head));
    if (i < 0) return null;
    const l = left.splice(i, 1)[0];
    if (same(l[0], tail)) chain = chain.concat(l.slice(1));
    else if (same(l[l.length - 1], tail)) chain = chain.concat(l.slice(0, -1).reverse());
    else if (same(l[l.length - 1], head)) chain = l.slice(0, -1).concat(chain);
    else chain = l.slice().reverse().slice(0, -1).concat(chain);
  }
  const closed = chain.length > 3 && same(chain[0], chain[chain.length - 1]);
  if (closed) chain.pop();
  return { pts: chain, closed };
}

// ---------- working on a ground surface ----------
// a flat surface of w x d in cells of about `cell` (each cell two triangles), centred, z = 0, looking up
export function grid(w, d, cell) {
  const nx = Math.max(1, Math.min(200, Math.round(w / cell))), ny = Math.max(1, Math.min(200, Math.round(d / cell)));
  const v = [], f = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) v.push([-w / 2 + (w * i) / nx, -d / 2 + (d * j) / ny, 0]);
  const at = (i, j) => j * (nx + 1) + i;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    f.push([[at(i, j), at(i + 1, j), at(i + 1, j + 1)]]);
    f.push([[at(i, j), at(i + 1, j + 1), at(i, j + 1)]]);
  }
  return { v, f };
}
// the surface's height over (x, y): the highest face there that looks up, or null outside it
export function heightAt(m, x, y, tris) {
  tris = tris || M.triangulate(m);
  let best = null;
  tris.tris.forEach(([a, b, c], k) => {
    const A = m.v[a], B = m.v[b], Cc = m.v[c];
    const det = (B[1] - Cc[1]) * (A[0] - Cc[0]) + (Cc[0] - B[0]) * (A[1] - Cc[1]);
    if (Math.abs(det) < 1e-12) return;
    const l1 = ((B[1] - Cc[1]) * (x - Cc[0]) + (Cc[0] - B[0]) * (y - Cc[1])) / det;
    const l2 = ((Cc[1] - A[1]) * (x - Cc[0]) + (A[0] - Cc[0]) * (y - Cc[1])) / det, l3 = 1 - l1 - l2;
    if (l1 < -1e-9 || l2 < -1e-9 || l3 < -1e-9) return;
    const z = l1 * A[2] + l2 * B[2] + l3 * Cc[2];
    if (best === null || z > best) best = z;
  });
  return best;
}
// points laid on the surface (a road, a path, a plot drawn from above): every `step` along the
// line, then lifted (or lowered) onto it; points off the surface keep their height
export function drape(points, closed, m, step, lift = 0) {
  const tris = M.triangulate(m), out = [];
  const n = points.length, spans = closed ? n : n - 1;
  for (let i = 0; i < spans; i++) {
    const a = points[i], b = points[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const k = Math.max(1, Math.ceil(L / step));
    for (let j = 0; j < k; j++) out.push(M.add(a, M.mul(M.sub(b, a), j / k)));
  }
  if (!closed) out.push(points[n - 1].slice());
  return out.map(p => { const z = heightAt(m, p[0], p[1], tris); return z === null ? p : [p[0], p[1], z + lift]; });
}
// the surface raised (dz > 0) or lowered around (x, y): fully at the centre, softly to nothing at
// radius r (a cosine bump)
export function sculpt(m, x, y, r, dz) {
  const out = M.clone(m);
  out.v = out.v.map(p => {
    const d = Math.hypot(p[0] - x, p[1] - y);
    return d >= r ? p : [p[0], p[1], p[2] + dz * (1 + Math.cos(Math.PI * d / r)) / 2];
  });
  return out;
}
// a polygon in the plane pushed out by d at every edge (mitred corners)
export function offset2(poly, d) {
  const n = poly.length;
  let area = 0;
  for (let i = 0; i < n; i++) { const a = poly[i], b = poly[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
  const s = area > 0 ? 1 : -1;
  return poly.map((c, i) => {
    const p = poly[(i - 1 + n) % n], q = poly[(i + 1) % n];
    const e1 = norm2([c[0] - p[0], c[1] - p[1]]), e2 = norm2([q[0] - c[0], q[1] - c[1]]);
    const n1 = [s * e1[1], -s * e1[0]], n2 = [s * e2[1], -s * e2[0]], k = 1 + n1[0] * n2[0] + n1[1] * n2[1];
    if (k < 1e-6) return [c[0] + n1[0] * d, c[1] + n1[1] * d];
    return [c[0] + (n1[0] + n2[0]) * d / k, c[1] + (n1[1] + n2[1]) * d / k];
  });
}
const norm2 = (a) => { const l = Math.hypot(a[0], a[1]) || 1; return [a[0] / l, a[1] / l]; };
function inPoly(poly, x, y) {
  let ins = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) ins = !ins;
  }
  return ins;
}
// a footprint (a building's outline, seen from above) pressed into the surface: flat at height z
// inside it, and sloping back to the ground over `margin` around it. step: how fine the new points
// are. base: the depth of the solid under it (0: a surface). -> a new surface
export function stamp(m, footprint, z, margin, step, base = 0) {
  const tris = M.triangulate(m);
  const top = new Set();
  m.f.forEach((f, i) => { if (M.faceNormal(m, i)[2] > 0.2) f.flat().forEach(k => top.add(k)); });
  const ring = offset2(footprint, margin);
  const pts = [...top].map(k => m.v[k]).filter(p => !inPoly(ring, p[0], p[1]));
  const dense = (poly) => {
    const out = [];
    poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.ceil(L / step)); for (let j = 0; j < k; j++) out.push([a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k]); });
    return out;
  };
  for (const [x, y] of dense(footprint)) pts.push([x, y, z]);
  for (const [x, y] of dense(ring)) { const h = heightAt(m, x, y, tris); if (h !== null) pts.push([x, y, h]); }
  // the pad's inside
  const xs = footprint.map(p => p[0]), ys = footprint.map(p => p[1]);
  for (let x = Math.min(...xs) + step; x < Math.max(...xs); x += step) for (let y = Math.min(...ys) + step; y < Math.max(...ys); y += step) if (inPoly(footprint, x, y)) pts.push([x, y, z]);
  return terrain(pts, { base });
}
// triangles split in four at their edges' middles (a finer surface where it is needed); the
// neighbours take the new points too, so that the surface stays whole
export function subdivide(m, faces) {
  const out = M.clone(m), mid = new Map(), fresh = new Set();
  const at = (a, b) => {
    const k = a < b ? a + "," + b : b + "," + a;
    if (!mid.has(k)) { out.v.push(M.mul(M.add(m.v[a], m.v[b]), 0.5)); mid.set(k, out.v.length - 1); fresh.add(out.v.length - 1); }
    return mid.get(k);
  };
  const keep = [], added = [];
  m.f.forEach((f, i) => {
    if (!faces.includes(i) || f.length !== 1 || f[0].length !== 3) { keep.push(f.map(l => l.slice())); return; }
    const [a, b, c] = f[0], ab = at(a, b), bc = at(b, c), ca = at(c, a);
    added.push([[a, ab, ca]], [[ab, b, bc]], [[ca, bc, c]], [[ab, bc, ca]]);
  });
  return M.weldTJunctions({ v: out.v, f: keep.concat(added) }, [...fresh]);
}
// the edge a-b between two triangles turned to join their other two corners, or null
export function flipEdge(m, a, b) {
  const i = m.f.findIndex(f => f.length === 1 && f[0].length === 3 && f[0].some((x, k) => x === a && f[0][(k + 1) % 3] === b));
  const j = m.f.findIndex(f => f.length === 1 && f[0].length === 3 && f[0].some((x, k) => x === b && f[0][(k + 1) % 3] === a));
  if (i < 0 || j < 0) return null;
  const c = m.f[i][0].find(x => x !== a && x !== b), d = m.f[j][0].find(x => x !== a && x !== b);
  const out = M.clone(m);
  out.f[i] = [[d, b, c]]; out.f[j] = [[c, a, d]];
  return out;
}
