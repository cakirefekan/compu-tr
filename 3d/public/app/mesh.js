// 3d.compu.tr: the editable mesh. A mesh is {v: [[x, y, z], ...], f: [face, ...]}; a face is a flat
// polygon given as loops of vertex indices, [outer, hole, hole, ...], the outer loop counter-clockwise
// seen from outside (its normal points out of the solid). Shared corners share an index, so a closed
// solid has every edge used once in each direction. Units: 1 = 1 cm; Z is up.
// Every operation returns a new mesh and leaves its input as it was (undo keeps old ones).
// The module has no state and no DOM, so that it can be tested alone or replaced by a faster one.
import { ShapeUtils, Vector2 } from "../vendor/three/three.module.js";

const EPS = 1e-9;
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a) => Math.hypot(a[0], a[1], a[2]);
export const norm = (a) => { const l = len(a); return l > EPS ? mul(a, 1 / l) : [0, 0, 0]; };

// (a curve's mesh has no faces, only free edges: e = [[a, b], ...])
export function clone(m) {
  const out = { v: m.v.map(p => p.slice()), f: m.f.map(face => face.map(loop => loop.slice())) };
  if (m.e) out.e = m.e.map(x => x.slice());
  return out;
}

// ---------- measures ----------
// Newell's normal of a loop (its length is twice the loop's area)
function newell(v, loop) {
  let x = 0, y = 0, z = 0;
  for (let i = 0; i < loop.length; i++) {
    const a = v[loop[i]], b = v[loop[(i + 1) % loop.length]];
    x += (a[1] - b[1]) * (a[2] + b[2]); y += (a[2] - b[2]) * (a[0] + b[0]); z += (a[0] - b[0]) * (a[1] + b[1]);
  }
  return [x, y, z];
}
export const faceNormal = (m, fi) => norm(newell(m.v, m.f[fi][0]));
export function faceArea(m, fi) {
  const n = faceNormal(m, fi);
  return m.f[fi].reduce((s, loop, i) => s + (i ? -1 : 1) * Math.abs(dot(newell(m.v, loop), n)) / 2, 0);
}
export function faceCenter(m, fi) {
  const loop = m.f[fi][0];
  return mul(loop.reduce((s, i) => add(s, m.v[i]), [0, 0, 0]), 1 / loop.length);
}
export function bounds(points) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const p of points) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k]); hi[k] = Math.max(hi[k], p[k]); }
  return { lo, hi };
}
// every edge once: {a, b, faces: [fi, ...]} with a < b
export function edges(m) {
  const map = new Map();
  m.f.forEach((face, fi) => face.forEach(loop => loop.forEach((a, i) => {
    const b = loop[(i + 1) % loop.length], key = a < b ? a + "," + b : b + "," + a;
    let e = map.get(key);
    if (!e) map.set(key, e = { a: Math.min(a, b), b: Math.max(a, b), faces: [] });
    e.faces.push(fi);
  })));
  for (const [a, b] of m.e || []) { const key = a < b ? a + "," + b : b + "," + a; if (!map.has(key)) map.set(key, { a: Math.min(a, b), b: Math.max(a, b), faces: [] }); }
  return [...map.values()];
}
// a closed solid: every directed edge has its opposite once
export function isClosed(m) {
  const count = new Map();
  for (const face of m.f) for (const loop of face) loop.forEach((a, i) => {
    const k = a + ">" + loop[(i + 1) % loop.length];
    count.set(k, (count.get(k) || 0) + 1);
  });
  for (const [k, c] of count) {
    const [a, b] = k.split(">");
    if (c !== 1 || count.get(b + ">" + a) !== 1) return false;
  }
  return m.f.length > 0;
}

// ---------- triangles ----------
// a basis (u, w) of the plane with normal n, u x w = n
export function basis(n) {
  const u = norm(Math.abs(n[2]) < 0.9 ? cross([0, 0, 1], n) : cross(n, [1, 0, 0]));
  return [u, cross(n, u)];
}
// [[a, b, c], ...] corner indices of m.v (no new points), with the face of each triangle
export function triangulate(m) {
  const tris = [], triFace = [];
  m.f.forEach((face, fi) => {
    const n = faceNormal(m, fi);
    if (face.length === 1 && face[0].length === 3) { tris.push(face[0].slice()); triFace.push(fi); return; }
    const [u, w] = basis(n), to2 = (i) => new Vector2(dot(m.v[i], u), dot(m.v[i], w));
    const all = face.flat();
    let out;
    try { out = ShapeUtils.triangulateShape(face[0].map(to2), face.slice(1).map(l => l.map(to2))); } catch { out = []; }
    for (const t of out) {
      let [a, b, c] = t.map(k => all[k]);
      if (dot(cross(sub(m.v[b], m.v[a]), sub(m.v[c], m.v[a])), n) < 0) [b, c] = [c, b];
      tris.push([a, b, c]); triFace.push(fi);
    }
  });
  return { tris, triFace };
}
export function volume(m) {
  let s = 0;
  for (const [a, b, c] of triangulate(m).tris) s += dot(m.v[a], cross(m.v[b], m.v[c]));
  return s / 6;
}

// ---------- shapes (each standing on z = 0, centred on x = y = 0) ----------
export function box(w, d, h) {
  const x = w / 2, y = d / 2;
  return {
    v: [[-x, -y, 0], [x, -y, 0], [x, y, 0], [-x, y, 0], [-x, -y, h], [x, -y, h], [x, y, h], [-x, y, h]],
    f: [[[0, 3, 2, 1]], [[4, 5, 6, 7]], [[0, 1, 5, 4]], [[1, 2, 6, 5]], [[2, 3, 7, 6]], [[3, 0, 4, 7]]],
  };
}
export function plane(w, d) {
  const x = w / 2, y = d / 2;
  return { v: [[-x, -y, 0], [x, -y, 0], [x, y, 0], [-x, y, 0]], f: [[[0, 1, 2, 3]]] };
}
export function cylinder(r, h, seg = 32) {
  const v = [], f = [], bottom = [], top = [];
  for (let i = 0; i < seg; i++) {
    const t = (i / seg) * Math.PI * 2, x = r * Math.cos(t), y = r * Math.sin(t);
    v.push([x, y, 0], [x, y, h]);
  }
  for (let i = 0; i < seg; i++) {
    const a = 2 * i, b = 2 * ((i + 1) % seg);
    f.push([[a, b, b + 1, a + 1]]);
    bottom.unshift(a); top.push(a + 1);
  }
  f.push([bottom], [top]);
  return { v, f };
}
export function sphere(r, seg = 32, rings = 16) {
  const v = [[0, 0, 0]], f = [];
  for (let j = 1; j < rings; j++) {
    const p = Math.PI * (1 - j / rings), z = r + r * Math.cos(p), s = r * Math.sin(p);
    for (let i = 0; i < seg; i++) { const t = (i / seg) * Math.PI * 2; v.push([s * Math.cos(t), s * Math.sin(t), z]); }
  }
  v.push([0, 0, 2 * r]);
  const at = (j, i) => 1 + (j - 1) * seg + (i % seg), topI = v.length - 1;
  for (let i = 0; i < seg; i++) {
    f.push([[0, at(1, i + 1), at(1, i)]]);
    for (let j = 1; j < rings - 1; j++) f.push([[at(j, i), at(j, i + 1), at(j + 1, i + 1), at(j + 1, i)]]);
    f.push([[at(rings - 1, i), at(rings - 1, i + 1), topI]]);
  }
  return { v, f };
}

// ---------- editing ----------
// the face's corners (all loops)
const cornersOf = (face) => [...new Set(face.flat())];
// a face that stands alone (no edge shared with another face): a plane, a drawn rectangle
function standsAlone(m, fi) {
  const mine = new Set();
  for (const loop of m.f[fi]) loop.forEach((a, i) => mine.add(a + ">" + loop[(i + 1) % loop.length]));
  for (let g = 0; g < m.f.length; g++) {
    if (g === fi) continue;
    for (const loop of m.f[g]) for (let i = 0; i < loop.length; i++) {
      if (mine.has(loop[(i + 1) % loop.length] + ">" + loop[i])) return false;
    }
  }
  return true;
}
// Push/pull: the face moves d along its normal. When every face around it runs along that
// direction (the sides of a box under its top), the face moves and the sides stretch: the face
// count stays. Otherwise (and for a face that stands alone) new side faces are made (extrude).
export function pushPull(m, fi, d) {
  const n = faceNormal(m, fi), corners = cornersOf(m.f[fi]);
  if (!standsAlone(m, fi)) {
    const set = new Set(corners);
    const along = m.f.every((face, g) => g === fi || !face.some(l => l.some(i => set.has(i))) || Math.abs(dot(faceNormal(m, g), n)) < 1e-6);
    if (along) {
      // no further in than the solid's far side (the face would turn inside out)
      const c = faceCenter(m, fi);
      let depth = Infinity;
      m.v.forEach((p, i) => { if (!set.has(i)) depth = Math.min(depth, dot(sub(p, c), n)); });
      if (depth < 0 && d <= depth + 1e-4) d = depth + 1e-3;
      const out = clone(m);
      for (const i of corners) out.v[i] = add(out.v[i], mul(n, d));
      return { mesh: out, made: "move", d };
    }
  }
  return { mesh: extrude(m, fi, d), made: "extrude", d };
}
// Extrude: a copy of the face d along its normal, joined to the old outline by new side faces. The
// face keeps its index (it is the moved copy). A face that stands alone keeps a back face, so a
// rectangle becomes a closed box.
export function extrude(m, fi, d) {
  const out = clone(m), n = faceNormal(m, fi), face = m.f[fi], alone = standsAlone(m, fi), to = new Map();
  for (const i of cornersOf(face)) { to.set(i, out.v.length); out.v.push(add(m.v[i], mul(n, d))); }
  const cap = face.map(loop => loop.map(i => to.get(i)));
  const sides = [];
  for (const loop of face) loop.forEach((a, i) => {
    const b = loop[(i + 1) % loop.length];
    sides.push([[a, b, to.get(b), to.get(a)]]);
  });
  const rev = (f) => f.map(loop => loop.slice().reverse());
  if (!alone) { out.f[fi] = cap; out.f.push(...sides); }
  else if (d >= 0) { out.f[fi] = cap; out.f.push(rev(face), ...sides); }
  else { out.f[fi] = rev(cap); out.f.push(face.map(l => l.slice()), ...sides.map(rev)); }
  return out;
}
// Inset: a smaller copy of the face t inside its outline, in the same plane, joined by a ring of
// faces. The face keeps its index (it is the inner one). A face with holes: null (not supported).
export function inset(m, fi, t) {
  const face = m.f[fi];
  if (face.length !== 1 || t <= 0) return null;
  const loop = face[0], n = faceNormal(m, fi), k = loop.length, out = clone(m), inner = [];
  for (let i = 0; i < k; i++) {
    const p = m.v[loop[(i + k - 1) % k]], c = m.v[loop[i]], q = m.v[loop[(i + 1) % k]];
    const in1 = norm(cross(n, sub(c, p))), in2 = norm(cross(n, sub(q, c)));
    const s = 1 + dot(in1, in2);
    if (s < 1e-6) return null;
    inner.push(out.v.length);
    out.v.push(add(c, mul(add(in1, in2), t / s)));
  }
  // the inner outline must still be the same way round (t not too big)
  if (dot(newell(out.v, inner), n) <= 1e-9) return null;
  for (let i = 0; i < k; i++) {
    const ab = sub(out.v[inner[(i + 1) % k]], out.v[inner[i]]), ref = sub(m.v[loop[(i + 1) % k]], m.v[loop[i]]);
    if (dot(ab, ref) <= 0) return null;
  }
  out.f[fi] = [inner];
  for (let i = 0; i < k; i++) out.f.push([[loop[i], loop[(i + 1) % k], inner[(i + 1) % k], inner[i]]]);
  return out;
}
// Points that lie inside an edge (a T-junction, after a face was split) go into that edge's loops,
// so that a closed solid stays closed. cand: the indices to look at (default: all).
export function weldTJunctions(m, cand, tol = 1e-6) {
  const pts = cand ? [...cand] : m.v.map((_, i) => i);
  let changed = false;
  const f = m.f.map(face => face.map(loop => {
    const out = [];
    loop.forEach((a, k) => {
      const b = loop[(k + 1) % loop.length], A = m.v[a], B = m.v[b], AB = sub(B, A), L2 = dot(AB, AB);
      out.push(a);
      if (L2 < 1e-18) return;
      const on = [];
      for (const c of pts) {
        if (c === a || c === b) continue;
        const t = dot(sub(m.v[c], A), AB) / L2;
        if (t <= 1e-7 || t >= 1 - 1e-7) continue;
        if (len(sub(m.v[c], add(A, mul(AB, t)))) < tol * Math.max(1, Math.sqrt(L2))) on.push([t, c]);
      }
      if (on.length) { changed = true; on.sort((x, y) => x[0] - y[0]).forEach(([, c]) => out.push(c)); }
    });
    return out;
  }));
  return changed ? { v: m.v, f } : m;
}
// points moved by a function (p, index) -> p
export function mapVerts(m, idxs, f) {
  const out = clone(m);
  for (const i of idxs) out.v[i] = f(out.v[i], i);
  return out;
}
// faces taken out (the solid is open after that)
export function deleteFaces(m, fis) {
  const drop = new Set(fis), out = { v: m.v.map(p => p.slice()), f: m.f.filter((_, i) => !drop.has(i)).map(f => f.map(l => l.slice())) };
  return compact(out);
}
// points no face uses go; the others are numbered again
export function compact(m) {
  const used = new Map(), v = [];
  const take = (i) => { if (!used.has(i)) { used.set(i, v.length); v.push(m.v[i].slice()); } };
  for (const face of m.f) for (const loop of face) for (const i of loop) take(i);
  for (const [a, b] of m.e || []) { take(a); take(b); }
  const out = { v, f: m.f.map(face => face.map(loop => loop.map(i => used.get(i)))) };
  if (m.e && m.e.length) out.e = m.e.map(([a, b]) => [used.get(a), used.get(b)]);
  return out;
}

// ---------- from triangles (a boolean's result) back to flat faces ----------
// pos: [x, y, z, x, y, z, ...]; tris: [a, b, c, a, b, c, ...]. Triangles side by side in one plane
// become one face (with holes where the plane has them); points in the middle of a straight edge go.
export function fromTriangles(pos, tris, tol = 1e-5) {
  // points at the same place are one
  const key = (x) => Math.round(x / tol);
  const where = new Map(), v = [], remap = [];
  for (let i = 0; i < pos.length / 3; i++) {
    const p = [pos[3 * i], pos[3 * i + 1], pos[3 * i + 2]], k = key(p[0]) + "," + key(p[1]) + "," + key(p[2]);
    if (!where.has(k)) { where.set(k, v.length); v.push(p); }
    remap.push(where.get(k));
  }
  const T = [];
  for (let i = 0; i < tris.length; i += 3) {
    const t = [remap[tris[i]], remap[tris[i + 1]], remap[tris[i + 2]]];
    if (t[0] !== t[1] && t[1] !== t[2] && t[0] !== t[2]) T.push(t);
  }
  const N = T.map(([a, b, c]) => norm(cross(sub(v[b], v[a]), sub(v[c], v[a]))));
  const D = T.map((t, i) => dot(N[i], v[t[0]]));
  // triangles that share an edge and a plane: one group
  const parent = T.map((_, i) => i), find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  const byEdge = new Map();
  T.forEach((t, i) => t.forEach((a, j) => byEdge.set(a + ">" + t[(j + 1) % 3], i)));
  const scale = Math.max(1, ...v.map(p => Math.max(Math.abs(p[0]), Math.abs(p[1]), Math.abs(p[2]))));
  T.forEach((t, i) => t.forEach((a, j) => {
    const o = byEdge.get(t[(j + 1) % 3] + ">" + a);
    if (o === undefined || find(o) === find(i)) return;
    if (dot(N[i], N[o]) > 1 - 1e-7 && Math.abs(D[i] - D[o]) < 1e-6 * scale) parent[find(o)] = find(i);
  }));
  const groups = new Map();
  T.forEach((t, i) => { const r = find(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(i); });
  const f = [];
  for (const [r, list] of groups) {
    const mine = new Set();
    for (const i of list) T[i].forEach((a, j) => mine.add(a + ">" + T[i][(j + 1) % 3]));
    // the outline: edges with no twin in the group, chained into loops
    const next = new Map();
    for (const e of mine) { const [a, b] = e.split(">").map(Number); if (!mine.has(b + ">" + a)) { if (!next.has(a)) next.set(a, []); next.get(a).push(b); } }
    const loops = [];
    for (const start of [...next.keys()]) {
      while (next.get(start)?.length) {
        const loop = [start];
        let at = next.get(start).pop();
        while (at !== start && loops.length < 10000) {
          loop.push(at);
          const nx = next.get(at);
          if (!nx || !nx.length) break;
          at = nx.pop();
        }
        if (loop.length >= 3) loops.push(loop);
      }
    }
    if (!loops.length) continue;
    const n = N[r];
    const area = (loop) => dot(newell(v, loop), n);
    loops.sort((a, b) => area(b) - area(a));
    f.push([loops[0], ...loops.slice(1).filter(l => area(l) < 0)]);
  }
  return dropStraightPoints(compact({ v, f }));
}
// a point in the middle of a straight edge, in every loop that has it, goes
function dropStraightPoints(m) {
  const straight = new Map();   // point -> still straight everywhere
  for (const face of m.f) for (const loop of face) loop.forEach((c, i) => {
    const p = m.v[loop[(i + loop.length - 1) % loop.length]], q = m.v[loop[(i + 1) % loop.length]];
    const a = norm(sub(m.v[c], p)), b = norm(sub(q, m.v[c]));
    const ok = len(cross(a, b)) < 1e-6 && dot(a, b) > 0;
    straight.set(c, (straight.has(c) ? straight.get(c) : true) && ok);
  });
  const out = { v: m.v, f: m.f.map(face => face.map(loop => loop.filter(c => !straight.get(c)))).filter(face => face[0].length >= 3) };
  return compact(out);
}

// ---------- the format kept in pages and links ----------
// points rounded (a link stays short, and 0.30000000000000004 reads 0.3)
const r6 = (x) => Math.round(x * 1e6) / 1e6 || 0;
export function toJSON(m) {
  return { v: m.v.map(p => p.map(r6)), f: m.f.map(face => (face.length === 1 ? face[0] : face)) };
}
// {v: [[x, y, z]...] or [x, y, z, ...], f: [[i, j, k], ...] or [[[outer], [hole]], ...]} -> a mesh, or null
export function fromJSON(j) {
  if (!j || !Array.isArray(j.v) || !Array.isArray(j.f)) return null;
  let v = j.v;
  if (v.length && typeof v[0] === "number") { const p = []; for (let i = 0; i + 2 < v.length; i += 3) p.push([v[i], v[i + 1], v[i + 2]]); v = p; }
  v = v.map(p => (Array.isArray(p) && p.length === 3 ? p.map(Number) : null));
  if (v.some(p => !p || p.some(x => !Number.isFinite(x)))) return null;
  const ok = (l) => Array.isArray(l) && l.length >= 3 && l.every(i => Number.isInteger(i) && i >= 0 && i < v.length);
  const f = [];
  for (const face of j.f) {
    if (ok(face)) f.push([face.slice()]);
    else if (Array.isArray(face) && face.length && face.every(ok)) f.push(face.map(l => l.slice()));
    else return null;
  }
  return { v, f };
}

// ---------- checking and repairing a solid (what Solid Inspector and CleanUp do in SketchUp) ----------
// edges used once only (holes in the solid) and edges used by more than two faces: [[a, b], ...]
export function openEdges(m) {
  const count = new Map();
  for (const face of m.f) for (const loop of face) loop.forEach((a, i) => {
    const k = a + ">" + loop[(i + 1) % loop.length];
    count.set(k, (count.get(k) || 0) + 1);
  });
  const out = [];
  for (const [k, c] of count) {
    const [a, b] = k.split(">").map(Number);
    if (c !== 1 || count.get(b + ">" + a) !== 1) out.push([a, b]);
  }
  return out;
}
// the same faces with no split in a plane: side by side faces of one plane become one, points in
// the middle of straight edges go
export function cleanup(m) {
  const { tris } = triangulate(m);
  return fromTriangles(m.v.flat(), tris.flat());
}
// faces turned the same way round as their neighbours (each shared edge run once each way), and
// a closed solid's faces all looking out -> {mesh, flipped: faces turned}
export function orient(m) {
  const out = clone(m), n = out.f.length, done = new Array(n).fill(false);
  const byEdge = new Map();
  out.f.forEach((face, fi) => face.forEach(loop => loop.forEach((a, k) => {
    const b = loop[(k + 1) % loop.length], key = a < b ? a + "," + b : b + "," + a;
    if (!byEdge.has(key)) byEdge.set(key, []);
    byEdge.get(key).push(fi);
  })));
  const dirOf = (fi, a, b) => out.f[fi].some(loop => loop.some((x, k) => x === a && loop[(k + 1) % loop.length] === b));
  let flipped = 0;
  const flip = (fi) => { out.f[fi] = out.f[fi].map(l => l.slice().reverse()); flipped++; };
  for (let s = 0; s < n; s++) {
    if (done[s]) continue;
    done[s] = true;
    const queue = [s], part = [s];
    while (queue.length) {
      const fi = queue.shift();
      for (const loop of out.f[fi]) loop.forEach((a, k) => {
        const b = loop[(k + 1) % loop.length], key = a < b ? a + "," + b : b + "," + a;
        for (const g of byEdge.get(key)) {
          if (g === fi || done[g]) continue;
          if (dirOf(g, a, b)) flip(g);       // runs the edge the same way: the wrong way round
          done[g] = true; queue.push(g); part.push(g);
        }
      });
    }
    // a closed piece looking in: all of it turned
    const piece = { v: out.v, f: part.map(i => out.f[i]) };
    if (isClosed(piece) && volume(piece) < 0) for (const i of part) flip(i);
  }
  return { mesh: out, flipped };
}
// points at the same place joined, points in the middle of edges put in them, flat holes filled
// with a face. -> {mesh, filled, left (open edges left)}
export function repair(m, tol = 1e-6) {
  const key = (p) => p.map(x => Math.round(x / (tol * 10))).join(",");
  const at = new Map(), map = m.v.map((p, i) => { const k = key(p); if (!at.has(k)) at.set(k, i); return at.get(k); });
  let out = compact({ v: m.v, f: m.f.map(face => face.map(loop => loop.map(i => map[i]).filter((x, k, a) => x !== a[(k + 1) % a.length]))).filter(face => face[0].length >= 3) });
  out = weldTJunctions(out, null, tol);
  out = { v: out.v, f: out.f.map(face => face.map(l => l.slice())) };
  const turned = orient(out);
  out = turned.mesh;
  // holes: chains of edges with no twin, closed with a face that runs the other way
  const twin = new Set(), next = new Map();
  for (const face of out.f) for (const loop of face) loop.forEach((a, i) => twin.add(a + ">" + loop[(i + 1) % loop.length]));
  for (const k of twin) { const [a, b] = k.split(">").map(Number); if (!twin.has(b + ">" + a)) next.set(b, a); }
  let filled = 0;
  const seen = new Set();
  for (const start of next.keys()) {
    if (seen.has(start)) continue;
    const loop = [start];
    seen.add(start);
    let at2 = next.get(start), guard = 0;
    while (at2 !== undefined && at2 !== start && !seen.has(at2) && guard++ < 100000) { loop.push(at2); seen.add(at2); at2 = next.get(at2); }
    if (at2 !== start || loop.length < 3) continue;
    const n = norm(newell(out.v, loop)), d = dot(out.v[loop[0]], n);
    if (!len(n) || loop.some(i => Math.abs(dot(out.v[i], n) - d) > tol * 1000)) continue;
    out.f.push([loop]);
    filled++;
  }
  const fin = orient(out);
  return { mesh: fin.mesh, filled, flipped: turned.flipped, left: openEdges(fin.mesh).length };
}
