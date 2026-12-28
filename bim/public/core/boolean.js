// compu.tr core: booleans (union, difference, intersection) with manifold-3d (WebAssembly, Apache-2.0).
// The engine is loaded the first time it is needed, so that a page of lessons opens without it.
// Meshes go in and come out in world coordinates; the result's triangles become flat faces again
// (mesh.js fromTriangles), so that a box with a hole has one top face with a hole in it.
import * as M from "./mesh.js";

let engine = null, ready = null;
export function load() {
  if (!engine) engine = import("../vendor/manifold/manifold.js").then(m => m.default()).then(w => { w.setup(); ready = w; return w; });
  return engine;
}
// the engine is there: booleanNow can run (a step that has to be whole when it is handed on: its openings, editor.js)
export const loaded = () => !!ready;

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
  return booleanNow(op, meshes, await load(), true);
}
// the same at once, when the engine is loaded (loaded()); else it throws Error("not loaded")
export function booleanNow(op, meshes, w = ready, closed = false) {
  if (!w) throw new Error("not loaded");
  if (!closed) for (const m of meshes) if (!M.isClosed(m)) throw new Error("open");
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
  const n = M.faceNormal(m, fi), [u, v] = M.basis(n), d0 = planeOf(m, fi, n);
  const to2 = (p) => [M.dot(p, u), M.dot(p, v)];
  const tol = 1e-6 * M.scaleOf(m.v);
  let p2 = poly.map(to2);
  if (area2(p2) < 0) p2 = p2.reverse();
  const made = [];
  const cs = (x) => { made.push(x); return x; };
  try {
    const F = cs(new w.CrossSection(m.f[fi].map(l => l.map(i => to2(m.v[i]))))), P = cs(new w.CrossSection([p2]));
    const inside = cs(F.intersect(P)), outside = cs(F.subtract(P));
    const tiny = tol * tol * 100;
    if (inside.isEmpty() || inside.area() < tiny || outside.isEmpty() || outside.area() < tiny) return null;
    const out = M.clone(m);
    const pts = pointMaker(out, n, u, v, d0, tol, m.f[fi]);
    const outs = facesOf(pts.at, out.v, outside, n, made), ins = facesOf(pts.at, out.v, inside, n, made);
    out.f[fi] = outs[0];
    out.f.push(...outs.slice(1));
    const first = out.f.length;
    out.f.push(...ins);
    const welded = M.weldTJunctions(out, pts.onPlane, 1e-6);
    return { mesh: { v: welded.v, f: welded.f }, inside: ins.map((_, k) => first + k), fresh: [...pts.fresh] };
  } finally {
    for (const x of made) try { x.delete(); } catch { }
  }
}
// the face's plane: its normal's offset, the mean of its corners (a face that is not quite flat
// gets the plane in the middle)
function planeOf(m, fi, n) {
  const pts = [...new Set(m.f[fi].flat())];
  return pts.reduce((s, i) => s + M.dot(m.v[i], n), 0) / pts.length;
}
// Points of a plane (normal n, basis u v, offset d0) from 2D: the face's own corners when they are
// there (even off the plane, so that the faces next to it still meet them), a point on one of the
// face's edges where it lies on one, an existing point of the plane, or a new point.
// -> {at([x, y]) -> index, onPlane: indices, fresh: new indices}
function pointMaker(out, n, u, v, d0, tol, loops = []) {
  const onPlane = out.v.map((_, i) => i).filter(i => Math.abs(M.dot(out.v[i], n) - d0) < tol * 10);
  const own = [...new Set(loops.flat())], fresh = new Set();
  for (const i of own) if (!onPlane.includes(i)) onPlane.push(i);
  const to2 = (p) => [M.dot(p, u), M.dot(p, v)], own2 = own.map(i => to2(out.v[i]));
  const at = ([x, y]) => {
    for (let k = 0; k < own.length; k++) if (Math.hypot(own2[k][0] - x, own2[k][1] - y) < tol * 10) return own[k];
    let p = null;
    for (const loop of loops) for (let k = 0; k < loop.length && !p; k++) {
      const A = out.v[loop[k]], B = out.v[loop[(k + 1) % loop.length]], a = to2(A), b = to2(B);
      const ab = [b[0] - a[0], b[1] - a[1]], L2 = ab[0] * ab[0] + ab[1] * ab[1];
      if (L2 < 1e-18) continue;
      const t = ((x - a[0]) * ab[0] + (y - a[1]) * ab[1]) / L2;
      if (t > 0 && t < 1 && Math.hypot(a[0] + ab[0] * t - x, a[1] + ab[1] * t - y) < tol * 10) p = M.add(A, M.mul(M.sub(B, A), t));
    }
    if (!p) p = M.add(M.add(M.mul(u, x), M.mul(v, y)), M.mul(n, d0));
    for (const i of onPlane) if (M.len(M.sub(out.v[i], p)) < tol * 10) return i;
    out.v.push(p); onPlane.push(out.v.length - 1); fresh.add(out.v.length - 1);
    return out.v.length - 1;
  };
  return { at, onPlane, fresh };
}
// a CrossSection's pieces as faces facing n: [[outline, hole, ...], ...]
function facesOf(at, V, section, n, made) {
  return section.decompose().map(part => {
    made.push(part);
    const loops = part.toPolygons().map(pl => pl.map(at).filter((x, k, a) => x !== a[(k + 1) % a.length])).filter(l => l.length >= 3);
    const ar = (l) => M.dot(newellOf(V, l), n);
    loops.sort((a, b) => Math.abs(ar(b)) - Math.abs(ar(a)));
    return loops.map((l, k) => ((k === 0) === (ar(l) > 0) ? l : l.slice().reverse()));
  }).filter(f => f.length);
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
  if (!m.f[fi]) return null;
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

// ---------- faces that cancel ----------
// Two faces in one plane, facing opposite ways, that overlap (a step pushed down at a face's edge:
// its new side lies on the old side face; a face pushed down onto the bottom): the part they share
// is not there in the solid, so it is taken out of both. A face with nothing left goes, and the
// points where the cut meets other edges go into them, so a closed solid stays closed.
// -> the new mesh, or m itself when no faces overlap like that.
export async function cancelOpposite(m) {
  const tol = 1e-6 * M.scaleOf(m.v), tiny = tol * tol * 100;
  let cur = M.clone(m), w = null, any = false;
  const box = (fi) => M.bounds([...new Set(cur.f[fi].flat())].map(i => cur.v[i]));
  const meets = (a, b) => [0, 1, 2].every(k => a.lo[k] <= b.hi[k] + tol && b.lo[k] <= a.hi[k] + tol);
  for (let guard = 0; guard < 500; guard++) {
    const N = cur.f.map((_, g) => M.faceNormal(cur, g)), D = cur.f.map((_, g) => planeOf(cur, g, N[g])), B = cur.f.map((_, g) => box(g));
    // faces sorted by their plane's offset: a face's partners have the opposite offset
    const byD = cur.f.map((_, g) => g).sort((a, b) => D[a] - D[b]);
    const partners = (g) => {
      const want = -D[g];
      let lo = 0, hi = byD.length;
      while (lo < hi) { const mid = (lo + hi) >> 1; if (D[byD[mid]] < want - tol * 10) lo = mid + 1; else hi = mid; }
      const out = [];
      for (let k = lo; k < byD.length && D[byD[k]] <= want + tol * 10; k++) if (byD[k] > g) out.push(byD[k]);
      return out;
    };
    let done = false;
    for (let g = 0; g < cur.f.length && !done; g++) for (const h of partners(g)) {
      if (done) break;
      if (M.dot(N[g], N[h]) > -1 + 1e-6 || !meets(B[g], B[h])) continue;
      w = w || await load();
      const n = N[g], [u, v] = M.basis(n), to2 = (p) => [M.dot(p, u), M.dot(p, v)], made = [];
      const cs = (x) => { made.push(x); return x; };
      try {
        // h seen from g's side runs the other way round: its loops are turned so that both fill
        const G = cs(new w.CrossSection(cur.f[g].map(l => l.map(i => to2(cur.v[i]))))), H = cs(new w.CrossSection(cur.f[h].map(l => l.map(i => to2(cur.v[i])).reverse())));
        const both = cs(G.intersect(H));
        if (both.isEmpty() || both.area() < tiny) continue;
        const out = { v: cur.v.map(p => p.slice()), f: cur.f.map(face => face.map(l => l.slice())) };
        const pts = pointMaker(out, n, u, v, D[g], tol, [...cur.f[g], ...cur.f[h]]);
        const gLeft = cs(G.subtract(H)), hLeft = cs(H.subtract(G));
        const gf = gLeft.isEmpty() || gLeft.area() < tiny ? [] : facesOf(pts.at, out.v, gLeft, n, made);
        const hf = hLeft.isEmpty() || hLeft.area() < tiny ? [] : facesOf(pts.at, out.v, hLeft, N[h], made);
        const extra = [];
        out.f[g] = gf[0] || null; extra.push(...gf.slice(1));
        out.f[h] = hf[0] || null; extra.push(...hf.slice(1));
        out.f = [...out.f.filter(Boolean), ...extra];
        const welded = M.weldTJunctions(out, pts.onPlane, 1e-6);
        cur = M.compact({ v: welded.v, f: welded.f, ...(m.e ? { e: m.e } : {}) });
        done = any = true;
      } finally {
        for (const x of made) try { x.delete(); } catch { }
      }
    }
    if (!done) break;
  }
  return any ? cur : m;
}

// ---------- a line across a face ----------
// The face fi cut in two by a straight line from a to b (points in the mesh's coordinates, on the
// face's plane). Both ends must lie on the face's outline (or both on the same hole's edge), and the
// line must run inside the face all the way. New points at the ends go into the edges next to them
// too, so a closed solid stays closed. -> {mesh, faces: [fi, the new face]}, or null when the line
// does not cut the face in two.
export async function splitFaceByLine(m, fi, a, b) {
  const face = m.f[fi];
  if (!face) return null;
  const n = M.faceNormal(m, fi), [u, v] = M.basis(n), to2 = (p) => [M.dot(p, u), M.dot(p, v)];
  const tol = 1e-6 * M.scaleOf(m.v), A = to2(a), B = to2(b);
  if (Math.hypot(A[0] - B[0], A[1] - B[1]) < tol * 10) return null;
  // where an end lies: {li: loop, k: edge, t: how far along it}
  const where = (P) => {
    for (let li = 0; li < face.length; li++) {
      const loop = face[li];
      for (let k = 0; k < loop.length; k++) {
        const p = to2(m.v[loop[k]]), q = to2(m.v[loop[(k + 1) % loop.length]]), d = [q[0] - p[0], q[1] - p[1]], L2 = d[0] * d[0] + d[1] * d[1];
        if (L2 < 1e-18) continue;
        const t = Math.max(0, Math.min(1, ((P[0] - p[0]) * d[0] + (P[1] - p[1]) * d[1]) / L2));
        if (Math.hypot(p[0] + d[0] * t - P[0], p[1] + d[1] * t - P[1]) < tol * 10) return { li, k, t };
      }
    }
    return null;
  };
  const wa = where(A), wb = where(B);
  if (!wa || !wb || wa.li !== wb.li) return null;
  // the line runs inside: it crosses no edge on the way, and its middle is in the face
  const side = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]), e = tol * 10 * L;
  for (const loop of face) for (let k = 0; k < loop.length; k++) {
    const p = to2(m.v[loop[k]]), q = to2(m.v[loop[(k + 1) % loop.length]]);
    const s1 = side(A, B, p), s2 = side(A, B, q), s3 = side(p, q, A), s4 = side(p, q, B);
    if (((s1 > e && s2 < -e) || (s1 < -e && s2 > e)) && ((s3 > e && s4 < -e) || (s3 < -e && s4 > e))) return null;
    // a corner of the face on the line, between its ends
    const t = ((p[0] - A[0]) * (B[0] - A[0]) + (p[1] - A[1]) * (B[1] - A[1])) / (L * L);
    if (t > 1e-6 && t < 1 - 1e-6 && Math.abs(side(A, B, p)) / L < tol * 10) return null;
  }
  const mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], ring = (l) => l.map(i => to2(m.v[i]));
  if (!M.inPoly(mid, ring(face[0])) || face.slice(1).some(h => M.inPoly(mid, ring(h)))) return null;
  // the two ends as points of the loop: a corner, or a new point on its edge
  const out = M.clone(m), loop = face[wa.li].slice(), fresh = [];
  const pointAt = (wh) => {
    const i = loop[wh.k], j = loop[(wh.k + 1) % loop.length];
    if (wh.t < 1e-6 || M.len(M.sub(m.v[i], M.add(m.v[i], M.mul(M.sub(m.v[j], m.v[i]), wh.t)))) < tol * 10) return i;
    if (wh.t > 1 - 1e-6 || M.len(M.sub(m.v[j], M.add(m.v[i], M.mul(M.sub(m.v[j], m.v[i]), wh.t)))) < tol * 10) return j;
    out.v.push(M.add(m.v[i], M.mul(M.sub(m.v[j], m.v[i]), wh.t)));
    fresh.push(out.v.length - 1);
    return { at: out.v.length - 1, k: wh.k, t: wh.t };
  };
  const pa = pointAt(wa), pb = pointAt(wb);
  // new points into the loop (the later edge first, so that the earlier index stays right)
  const ins = [pa, pb].filter(x => typeof x === "object").sort((x, y) => y.k - x.k || y.t - x.t);
  for (const x of ins) loop.splice(x.k + 1, 0, x.at);
  const ia = typeof pa === "object" ? pa.at : pa, ib = typeof pb === "object" ? pb.at : pb;
  const ka = loop.indexOf(ia), kb = loop.indexOf(ib), nl = loop.length;
  if (ia === ib || (ka + 1) % nl === kb || (kb + 1) % nl === ka) return null;
  const chain = (from, to) => { const c = []; for (let k = from; ; k = (k + 1) % nl) { c.push(loop[k]); if (k === to) break; } return c; };
  const one = chain(ka, kb), two = chain(kb, ka);
  // the two loops: outlines (or, on a hole, one outline and the hole that is left), and the
  // face's other holes in whichever outline has them
  const area = (l) => M.dot(newellOf(out.v, l), n), rest = face.filter((_, li) => li !== wa.li);
  let outs, holes;
  if (wa.li === 0) {
    // across the outline: two outlines, the holes in whichever has them
    if (area(one) <= 0 || area(two) <= 0) return null;
    outs = [[one], [two]]; holes = rest;
  } else {
    // across a bay of a hole: a new face in the bay, and the hole (with the bay) left in the face
    const pos = [one, two].filter(l => area(l) > 0), neg = [one, two].filter(l => area(l) <= 0);
    if (pos.length !== 1 || neg.length !== 1) return null;
    outs = [[face[0], neg[0]], [pos[0]]]; holes = rest.slice(1);
  }
  for (const h of holes) {
    const p = to2(out.v[h[0]]), host = outs.slice().reverse().find(o => M.inPoly(p, o[0].map(i => to2(out.v[i])))) || outs[0];
    host.push(h);
  }
  out.f[fi] = outs[0];
  out.f.push(...outs.slice(1));
  const welded = fresh.length ? M.weldTJunctions(out, fresh, 1e-6) : out;
  const mesh = { v: welded.v, f: welded.f, ...(m.e ? { e: m.e } : {}) };
  return { mesh, faces: [fi, ...outs.slice(1).map((_, k) => m.f.length + k)] };
}

// ---------- plan bands: a coat's outline from above ----------
// Rings of [x, y] in plan go in; each comes out as [outer, ...holes] (outer counter-clockwise).
const groupsOf = (cs) => cs.decompose().map(part => { const ps = part.toPolygons(); part.delete(); const outer = ps.filter(r => area2(r) > 0), holes = ps.filter(r => area2(r) < 0); return outer.length ? [outer[0], ...holes] : null; }).filter(Boolean);
const ccwRing = (r) => (area2(r) < 0 ? r.slice().reverse() : r.slice());
// the band round a group of shapes seen from above (their union, its holes filled), d wide outwards:
// a facade's render round the walls and columns of a storey
export async function bandOutside(rings, d) {
  const w = await load(), made = [], k = (x) => { made.push(x); return x; };
  try {
    const all = k(new w.CrossSection(rings.map(ccwRing), "NonZero"));
    const outers = all.toPolygons().filter(r => area2(r) > 0);
    if (!outers.length) return [];
    const filled = k(new w.CrossSection(outers, "NonZero")), grown = k(filled.offset(d, "Miter", 2));
    return groupsOf(k(grown.subtract(filled)));
  } finally { for (const x of made) try { x.delete(); } catch { } }
}
// the band inside one outline (rings: the outer one, then holes), d wide (a room's wall plaster), and what
// is left inside it; with near (rings: the walls and columns round it), only along them (not along a
// stair well's open edge)
export async function bandInside(rings, d, near, beams, reach = 1) {
  const w = await load(), made = [], k = (x) => { made.push(x); return x; };
  try {
    const list = Array.isArray(rings[0][0]) ? rings : [rings];
    const room = k(new w.CrossSection(list.map((r, i) => (i ? ccwRing(r).reverse() : ccwRing(r))), "Positive"));
    let band = k(room.subtract(k(room.offset(-d, "Miter", 2))));
    if (near && near.length) band = k(band.intersect(k(k(new w.CrossSection(near.map(ccwRing), "NonZero")).offset(d + reach, "Miter", 2))));
    const out = { band: groupsOf(band), inner: groupsOf(k(room.subtract(band))), soffit: [], sides: [] };
    // beams under the ceiling (rings seen from above): the coat wraps them, d thick, inside the room and
    // clear of the walls' band (soffit: under the beam; sides: up its faces to the ceiling)
    if (beams && beams.length) {
      const B = k(k(new w.CrossSection(beams.map(ccwRing), "NonZero")).intersect(room));
      if (B.area() > 1) {
        const S = k(k(k(B.offset(d, "Miter", 2)).intersect(room)).subtract(band));
        out.soffit = groupsOf(S);
        out.sides = groupsOf(k(S.subtract(B)));
      }
    }
    return out;
  } finally { for (const x of made) try { x.delete(); } catch { } }
}
// a room's floor as it is: the room (ring) less where no floor stands under it (floors: groups of rings
// read even-odd, a slab's top with its holes, a beam's top; strips narrower than 2 r dropped) and less
// the stairs' footprints (stairs: rings). -> {net: [[outer, ...holes]...], cut: the area taken out}
export async function roomFloor(ring, floors, stairs, r = 10) {
  const w = await load(), made = [], k = (x) => { made.push(x); return x; };
  const areaOf = (cs) => cs.toPolygons().reduce((a, p) => a + area2(p), 0);
  try {
    const room = k(new w.CrossSection([ccwRing(ring)], "NonZero"));
    let floor = null;
    for (const g of floors) { const cs = k(new w.CrossSection(g.map(ccwRing), "EvenOdd")); floor = floor ? k(floor.add(cs)) : cs; }
    let holes = floor ? k(k(k(room.subtract(floor)).offset(-r, "Miter", 2)).offset(r, "Miter", 2)) : null;
    if (stairs.length) { const st = k(k(new w.CrossSection(stairs.map(ccwRing), "NonZero")).intersect(room)); holes = holes ? k(holes.add(st)) : st; }
    if (!holes) return { net: groupsOf(room), cut: 0 };
    holes = k(holes.intersect(room));
    return { net: groupsOf(k(room.subtract(holes))), cut: areaOf(holes) };
  } finally { for (const x of made) try { x.delete(); } catch { } }
}
