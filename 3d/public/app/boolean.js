// 3d.compu.tr: booleans (union, difference, intersection) with manifold-3d (WebAssembly, Apache-2.0).
// The engine is loaded the first time it is needed, so that a page of lessons opens without it.
// Meshes go in and come out in world coordinates; the result's triangles become flat faces again
// (mesh.js fromTriangles), so that a box with a hole has one top face with a hole in it.
import * as M from "./mesh.js";

let engine = null;
export function load() {
  if (!engine) engine = import("../vendor/manifold/manifold.js").then(m => m.default()).then(w => { w.setup(); return w; });
  return engine;
}

function toManifold(w, m) {
  const { tris } = M.triangulate(m);
  const opts = { numProp: 3, vertProperties: new Float64Array(m.v.flat()), triVerts: new Uint32Array(tris.flat()) };
  const mesh = w.Mesh64 ? new w.Mesh64(opts) : new w.Mesh({ ...opts, vertProperties: new Float32Array(opts.vertProperties) });
  mesh.merge?.();
  return new w.Manifold(mesh);
}

// op: "union" | "difference" | "intersection"; meshes: [first, ...others] (others are added to, or
// cut from, the first). Throws Error("open") when one is not a closed solid, Error("empty") when
// nothing is left.
export async function boolean(op, meshes) {
  for (const m of meshes) if (!M.isClosed(m)) throw new Error("open");
  const w = await load();
  const made = [];
  try {
    const parts = meshes.map(m => { const x = toManifold(w, m); made.push(x); return x; });
    let r = parts[0];
    for (const p of parts.slice(1)) {
      r = op === "union" ? r.add(p) : op === "difference" ? r.subtract(p) : r.intersect(p);
      made.push(r);
    }
    const out = r.getMesh64 ? r.getMesh64() : r.getMesh();
    const n = out.numProp, pos = [];
    for (let i = 0; i < out.vertProperties.length; i += n) pos.push(out.vertProperties[i], out.vertProperties[i + 1], out.vertProperties[i + 2]);
    if (!out.triVerts.length) throw new Error("empty");
    return M.fromTriangles(pos, Array.from(out.triVerts));
  } finally {
    for (const x of made) try { x.delete(); } catch { }
  }
}

// ---------- drawing on a face ----------
const area2 = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
// The face fi split by an outline drawn on it (poly: points in the mesh's coordinates, on the face's
// plane): the part inside the outline becomes faces of its own, the rest keeps the face's index.
// A window drawn in a wall becomes a face with a hole and a face in the hole; a door that touches
// the wall's bottom edge cuts the outline itself. -> {mesh, inside: [face indices]}, or null when
// the outline does not cut the face (outside it, or all of it).
export async function splitFace(m, fi, poly) {
  const w = await load();
  const n = M.faceNormal(m, fi), [u, v] = M.basis(n), d0 = M.dot(m.v[m.f[fi][0][0]], n);
  const to2 = (p) => [M.dot(p, u), M.dot(p, v)];
  const scale = Math.max(1, ...m.v.map(p => Math.max(Math.abs(p[0]), Math.abs(p[1]), Math.abs(p[2])))), tol = 1e-6 * scale;
  let p2 = poly.map(to2);
  if (area2(p2) < 0) p2 = p2.reverse();
  const made = [];
  const cs = (x) => { made.push(x); return x; };
  try {
    const F = cs(new w.CrossSection(m.f[fi].map(l => l.map(i => to2(m.v[i]))))), P = cs(new w.CrossSection([p2]));
    const inside = cs(F.intersect(P)), outside = cs(F.subtract(P));
    const tiny = tol * tol * 100;
    if (inside.isEmpty() || inside.area() < tiny || outside.isEmpty() || outside.area() < tiny) return null;
    const out = M.clone(m), fresh = new Set();
    // a point of the plane: an existing corner when one is there
    const onPlane = out.v.map((p, i) => i).filter(i => Math.abs(M.dot(out.v[i], n) - d0) < tol * 10);
    const at = ([x, y]) => {
      const p = M.add(M.add(M.mul(u, x), M.mul(v, y)), M.mul(n, d0));
      for (const i of onPlane) if (M.len(M.sub(out.v[i], p)) < tol * 10) return i;
      out.v.push(p); onPlane.push(out.v.length - 1); fresh.add(out.v.length - 1);
      return out.v.length - 1;
    };
    const faces = (section) => section.decompose().map(part => {
      made.push(part);
      const loops = part.toPolygons().map(pl => pl.map(at).filter((x, k, a) => x !== a[(k + 1) % a.length])).filter(l => l.length >= 3);
      const ar = (l) => M.dot(newellOf(out.v, l), n);
      loops.sort((a, b) => Math.abs(ar(b)) - Math.abs(ar(a)));
      return loops.map((l, k) => ((k === 0) === (ar(l) > 0) ? l : l.slice().reverse()));
    }).filter(f => f.length);
    const outs = faces(outside), ins = faces(inside);
    out.f[fi] = outs[0];
    out.f.push(...outs.slice(1));
    const first = out.f.length;
    out.f.push(...ins);
    const welded = M.weldTJunctions(out, onPlane, 1e-6);
    return { mesh: { v: welded.v, f: welded.f }, inside: ins.map((_, k) => first + k), fresh: [...fresh] };
  } finally {
    for (const x of made) try { x.delete(); } catch { }
  }
}
function newellOf(v, loop) {
  let x = 0, y = 0, z = 0;
  for (let i = 0; i < loop.length; i++) {
    const a = v[loop[i]], b = v[loop[(i + 1) % loop.length]];
    x += (a[1] - b[1]) * (a[2] + b[2]); y += (a[2] - b[2]) * (a[0] + b[0]); z += (a[0] - b[0]) * (a[1] + b[1]);
  }
  return [x, y, z];
}
// A face pushed in until it lies on the solid's far side (a window pushed through a wall): the two
// meet and both go, leaving an opening. -> the new mesh, or null when the face reaches no far side.
export async function punchThrough(m, fi) {
  const n = M.faceNormal(m, fi), c = M.faceCenter(m, fi), d = M.dot(c, n);
  const scale = Math.max(1, ...m.v.map(p => Math.max(Math.abs(p[0]), Math.abs(p[1]), Math.abs(p[2])))), tol = 1e-6 * scale;
  for (let g = 0; g < m.f.length; g++) {
    if (g === fi) continue;
    const ng = M.faceNormal(m, g);
    if (M.dot(ng, n) > -1 + 1e-6 || Math.abs(M.dot(m.v[m.f[g][0][0]], n) - d) > tol * 10) continue;
    if (!insideFace(m, g, c, ng)) continue;
    const poly = m.f[fi][0].map(i => m.v[i]);
    const r = await splitFace(m, g, poly);
    let out;
    if (r) out = { v: r.mesh.v, f: r.mesh.f.filter((_, k) => k !== fi && !r.inside.includes(k)) };
    else out = { v: m.v, f: m.f.filter((_, k) => k !== fi && k !== g) };   // the face was all of the far side
    return M.compact(out);
  }
  return null;
}
// the point p (on the face's plane) inside the face (in its outline, not in a hole)
function insideFace(m, g, p, n) {
  const [u, v] = M.basis(n), q = [M.dot(p, u), M.dot(p, v)];
  const inLoop = (loop) => {
    let ins = false;
    for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
      const a = [M.dot(m.v[loop[i]], u), M.dot(m.v[loop[i]], v)], b = [M.dot(m.v[loop[j]], u), M.dot(m.v[loop[j]], v)];
      if ((a[1] > q[1]) !== (b[1] > q[1]) && q[0] < (b[0] - a[0]) * (q[1] - a[1]) / (b[1] - a[1]) + a[0]) ins = !ins;
    }
    return ins;
  };
  return inLoop(m.f[g][0]) && !m.f[g].slice(1).some(inLoop);
}

// ---------- rounding and chamfering edges ----------
// For each edge (given by its two ends, in the mesh's coordinates) a cutter is made: a prism along
// the edge whose cross-section is the corner between the edge and the rounding arc (or the
// chamfer's straight cut); all of them are taken away from the solid at once. Only edges where the
// solid is convex (the corner points out) can be rounded this way: others are skipped.
// r: radius (or the chamfer's distance along each face); seg: pieces of the arc (1: a chamfer).
// -> {mesh, done, skipped}
export async function roundEdges(m, ends, r, seg = 6) {
  const cutters = [];
  let skipped = 0;
  const near = (p, q) => M.len(M.sub(p, q)) < 1e-6 * Math.max(1, M.len(p));
  for (const [A, B] of ends) {
    // the edge now in the mesh: its two faces
    const e = M.edges(m).find(x => (near(m.v[x.a], A) && near(m.v[x.b], B)) || (near(m.v[x.a], B) && near(m.v[x.b], A)));
    if (!e || e.faces.length !== 2) { skipped++; continue; }
    const dir = M.norm(M.sub(B, A)), L = M.len(M.sub(B, A));
    const n1 = M.faceNormal(m, e.faces[0]), n2 = M.faceNormal(m, e.faces[1]);
    const into = (n, fi) => {
      let u = M.norm(M.cross(n, dir));
      const c = M.faceCenter(m, fi), w = M.sub(M.sub(c, A), M.mul(dir, M.dot(M.sub(c, A), dir)));
      return M.dot(u, w) < 0 ? M.mul(u, -1) : u;
    };
    const u1 = into(n1, e.faces[0]), u2 = into(n2, e.faces[1]);
    // convex: going along the second face takes you under the first one
    if (M.dot(n1, u2) > -1e-6 || M.dot(n2, u1) > -1e-6) { skipped++; continue; }
    const phi = Math.acos(Math.max(-1, Math.min(1, M.dot(u1, u2))));
    const eps = r * 0.02, out = M.norm(M.add(n1, n2));
    const sec = [M.add(A, M.mul(out, eps))];
    if (seg <= 1) {
      // the cut's line itself, a little longer at both ends (out of the solid)
      const T1 = M.add(A, M.mul(u1, r)), T2 = M.add(A, M.mul(u2, r)), d12 = M.norm(M.sub(T1, T2));
      sec.push(M.add(T1, M.mul(d12, eps)), M.add(T2, M.mul(d12, -eps)));
    } else {
      const t = r / Math.tan(phi / 2), T1 = M.add(A, M.mul(u1, t)), T2 = M.add(A, M.mul(u2, t));
      const C = M.add(A, M.mul(M.norm(M.add(u1, u2)), r / Math.sin(phi / 2)));
      const a1 = M.sub(T1, C), a2 = M.sub(T2, C), beta = Math.PI - phi, sb = Math.sin(beta);
      sec.push(M.add(T1, M.mul(n1, eps)));
      for (let k = 1; k < seg; k++) { const s = k / seg; sec.push(M.add(C, M.mul(M.add(M.mul(a1, Math.sin((1 - s) * beta)), M.mul(a2, Math.sin(s * beta))), 1 / sb))); }
      sec.push(M.add(T2, M.mul(n2, eps)));
    }
    cutters.push(prism(sec, dir, -r - eps, L + r + eps));
  }
  if (!cutters.length) return { mesh: m, done: 0, skipped };
  const res = await boolean("difference", [m, ...cutters]);
  return { mesh: res, done: cutters.length, skipped };
}
// a polygon (points in a plane across dir) stretched from s0 to s1 along dir: a closed solid
function prism(sec, dir, s0, s1) {
  const n = sec.length, v = [...sec.map(p => M.add(p, M.mul(dir, s0))), ...sec.map(p => M.add(p, M.mul(dir, s1)))];
  const f = [[sec.map((_, i) => i).reverse()], [sec.map((_, i) => n + i)]];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; f.push([[i, j, n + j, n + i]]); }
  let out = { v, f };
  if (M.volume(out) < 0) out = { v, f: f.map(face => face.map(l => l.slice().reverse())) };
  return out;
}
