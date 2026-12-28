// Mesh slicing and clipping for sections and elevations (p2a-spec.md §4.3). Pure geometry; meshes are core/mesh.js
// meshes {v: [[x, y, z]], f: [[loop, hole, ...]]} already in view coordinates [u, v, d] when the callers use them.
//   toFrame(mesh, frame) -> mesh in [u, v, d]
//   slice(mesh, plane) -> loops [[u, v], ...]: the mesh cut by plane {n, k} (points with n·x = k), segments chained
//   segmentsAt(mesh, plane) -> [[a, b], ...]: the raw face/plane segments (3D points)
//   clipPoly(poly, planes) -> poly: a planar polygon (3D) kept where n·x <= k for each plane (Sutherland-Hodgman)
//   clipFaces(mesh, planes) -> [{rings: [outer, ...holes], normal, depth}] faces clipped to the volume
//   chain(segs, tol) -> loops: segments joined end to end (closed loops only)
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const lerp = (a, b, s) => [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s];
export function toFrame(mesh, frame) { return { v: mesh.v.map(frame.toView), f: mesh.f }; }
export function newell(pts) {
  const n = [0, 0, 0];
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; n[0] += (a[1] - b[1]) * (a[2] + b[2]); n[1] += (a[2] - b[2]) * (a[0] + b[0]); n[2] += (a[0] - b[0]) * (a[1] + b[1]); }
  const l = Math.hypot(n[0], n[1], n[2]); return l > 1e-12 ? [n[0] / l, n[1] / l, n[2] / l] : [0, 0, 0];
}
export function clipPoly(poly, planes) {
  let out = poly;
  for (const { n, k } of planes) {
    if (!out.length) break;
    const next = [];
    for (let i = 0; i < out.length; i++) {
      const a = out[i], b = out[(i + 1) % out.length], fa = dot(n, a) - k, fb = dot(n, b) - k;
      if (fa <= 1e-9) next.push(a);
      if ((fa < -1e-9 && fb > 1e-9) || (fa > 1e-9 && fb < -1e-9)) next.push(lerp(a, b, fa / (fa - fb)));
    }
    out = next;
  }
  return out.length >= 3 ? out : [];
}
// the faces of a mesh (in view coordinates) clipped to planes; holes clipped on their own
export function clipFaces(mesh, planes) {
  const out = [];
  for (const face of mesh.f) {
    const outer = face[0].map(i => mesh.v[i]); if (outer.length < 3) continue;
    const normal = newell(outer), r0 = clipPoly(outer, planes); if (!r0.length) continue;
    const rings = [r0];
    for (const h of face.slice(1)) { const r = clipPoly(h.map(i => mesh.v[i]), planes); if (r.length) rings.push(r); }
    let depth = 0; for (const q of r0) depth += q[2]; depth /= r0.length;
    out.push({ rings, normal, depth });
  }
  return out;
}
// the segments where a mesh meets a plane (n·x = k)
export function segmentsAt(mesh, { n, k }) {
  const segs = [];
  for (const face of mesh.f) for (const loop of face) {
    const pts = loop.map(i => mesh.v[i]), hits = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], fa = dot(n, a) - k, fb = dot(n, b) - k;
      if (Math.abs(fa) < 1e-9 && Math.abs(fb) < 1e-9) continue;          // an edge in the plane: the faces either side give it
      if (Math.abs(fa) < 1e-9) hits.push(a);
      else if ((fa < 0 && fb > 1e-9) || (fa > 0 && fb < -1e-9)) hits.push(lerp(a, b, fa / (fa - fb)));
    }
    // a convex face gives two points; a concave one pairs them along the line
    if (hits.length < 2) continue;
    if (hits.length === 2) { segs.push([hits[0], hits[1]]); continue; }
    const dir = cross(n, newell(pts)), s = hits.map(h => ({ h, t: dot(h, dir) })).sort((x, y) => x.t - y.t);
    for (let i = 0; i + 1 < s.length; i += 2) segs.push([s[i].h, s[i + 1].h]);
  }
  return segs;
}
const key = (q) => `${Math.round(q[0] * 20)},${Math.round(q[1] * 20)}`;
// 2D segments joined into closed loops (open chains are dropped)
export function chain(segs, tol = 0.05) {
  const left = segs.filter(s => Math.hypot(s[0][0] - s[1][0], s[0][1] - s[1][1]) > 1e-6).map(s => [s[0], s[1]]), loops = [];
  const near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) <= tol;
  while (left.length) {
    const first = left.pop(), loop = [first[0], first[1]];
    for (let guard = 0; guard < 100000 && left.length; guard++) {
      const end = loop.at(-1); let i = left.findIndex(s => near(s[0], end) || near(s[1], end));
      if (i < 0) break;
      const s = left.splice(i, 1)[0]; loop.push(near(s[0], end) ? s[1] : s[0]);
      if (near(loop.at(-1), loop[0])) break;
    }
    if (loop.length > 3 && near(loop.at(-1), loop[0])) { loop.pop(); loops.push(loop); }
  }
  return loops;
}
// the loops where a mesh (view coordinates) meets the plane d = k, as [u, v] rings
export function slice(mesh, plane = { n: [0, 0, 1], k: 0 }) {
  return chain(segmentsAt(mesh, plane).map(([a, b]) => [[a[0], a[1]], [b[0], b[1]]]));
}
export { key as pointKey };
