// 3d.compu.tr: what runs through a wall or a column. Pure (no DOM): the audit's rows (rules.js) and the notice
// when a stair or a piece of furniture is placed (editor.js) both ask here.
//   solids(scene, cls) -> what stands in the way: [{o, b, faces, voids}]  (walls, columns; nothing temporary)
//   through(scene, o, list) -> the ids of the solids that o (a sized stair, a piece of furniture) runs through
// Touching is no clash: a thing counts as in a wall when it is more than IN deep in it (cm).
import * as A from "./areas.js";
import * as M from "../core/mesh.js";
import * as R from "./recipes.js";
import { worldPoints, matrixOf } from "./scene.js";
import { Vector3 } from "../vendor/three/three.module.js";

const IN = 3;
const apart = (a, b, k) => a.lo[k] >= b.hi[k] || a.hi[k] <= b.lo[k];
const holds = (faces, q) => faces.some(l => A.inPoly(q, l[0]) && !l.slice(1).some(h => A.inPoly(q, h)));
// well inside an outline: so are the points IN away on all four sides
const deep = (faces, [x, y]) => [[0, 0], [IN, 0], [-IN, 0], [0, IN], [0, -IN]].every(([a, b]) => holds(faces, [x + a, y + b]));

export function solids(scene, cls) {
  const guests = new Map(); for (const g of scene.objects) if (g.host && g.void) guests.set(g.host, [...(guests.get(g.host) || []), g]);
  return scene.objects.filter(o => (o.kind === "wall" || o.kind === "column") && o.mesh.f.length && !(cls && (cls.get(o.id).temporary || cls.get(o.id).cat === "site"))).map(o => ({
    o, b: M.bounds(worldPoints(o)), faces: A.upFaces(o),
    // the openings in a wall: [its inverse place, half its width, its bottom, its top]
    voids: (guests.get(o.id) || []).map(g => { const m = matrixOf(g), xs = g.void.poly.map(p => p[0]), zs = g.void.poly.map(p => new Vector3(0, 0, p[1]).applyMatrix4(m).z); return { m: m.clone().invert(), x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) }; }),
  }));
}
// is the solid there at (x, y), somewhere between z0 and z1?
function solidAt(s, q, z0, z1) {
  if (Math.min(z1, s.b.hi[2]) - Math.max(z0, s.b.lo[2]) <= IN || !deep(s.faces, q)) return false;
  return !s.voids.some(h => { const p = new Vector3(q[0], q[1], h.z0).applyMatrix4(h.m); return p.x > h.x0 && p.x < h.x1 && z0 >= h.z0 - IN && z1 <= h.z1 + IN; });
}
// points of a box from above, no more than step apart (a 10 cm wall is 4 wide once IN is off both its faces: 3)
function grid(lo, hi, step) {
  const out = [], n = [0, 1].map(k => Math.max(1, Math.min(80, Math.ceil((hi[k] - lo[k]) / step))));
  for (let i = 0; i < n[0]; i++) for (let j = 0; j < n[1]; j++) out.push([lo[0] + (hi[0] - lo[0]) * (i + 0.5) / n[0], lo[1] + (hi[1] - lo[1]) * (j + 0.5) / n[1]]);
  return out;
}
// Where one walks on a stair: over each tread and landing, from ankle to head height, [{pts, z0, z1}]. (A wall
// under a flight, or one it leans on, is in nobody's way.)
function walked(o) {
  const m = matrixOf(o), v = new Vector3(), out = [];
  for (const [ring, at, c0, c1] of R.stairPlan(o.recipe.params).flights) for (let i = 0; i + 1 < ring.length; i++) {
    const [s0, z] = ring[i], [s1, z2] = ring[i + 1]; if (Math.abs(z - z2) > 0.01 || z <= 0.01 || Math.abs(s1 - s0) < 1) continue;
    const [a, b] = [Math.min(s0, s1), Math.max(s0, s1)], [c, d] = [Math.min(c0, c1), Math.max(c0, c1)];
    const pts = grid([a, c + 5], [b, d - 5], 3).map(([s, w]) => { const p = at(s, z, w); v.set(p[0], p[1], p[2]).applyMatrix4(m); return [v.x, v.y, v.z]; });
    out.push({ pts, z0: pts[0][2] + 10, z1: pts[0][2] + 180 });
  }
  return out;
}
export function through(scene, o, list = solids(scene)) {
  const hit = [];
  if (o.kind === "stairs" && R.isSized(o.recipe)) {
    const w = walked(o);
    for (const s of list) if (s.o.parent !== o.id && s.o.part !== "landing" && w.some(t => t.pts.some(q => q[0] > s.b.lo[0] && q[0] < s.b.hi[0] && q[1] > s.b.lo[1] && q[1] < s.b.hi[1] && solidAt(s, q, t.z0, t.z1)))) hit.push(s.o.id);
  } else if (o.kind === "furniture") {
    const parts = (o.mesh.f.length ? [o] : scene.objects.filter(x => x.parent === o.id && x.mesh.f.length)).map(x => ({ x, b: M.bounds(worldPoints(x)), faces: null }));
    for (const s of list) if (parts.some(p => {
      if ([0, 1, 2].some(k => apart(p.b, s.b, k))) return false;
      const lo = [0, 1].map(k => Math.max(p.b.lo[k], s.b.lo[k])), hi = [0, 1].map(k => Math.min(p.b.hi[k], s.b.hi[k])); if (hi[0] - lo[0] < 2 * IN || hi[1] - lo[1] < 2 * IN) return false;
      p.faces ||= A.upFaces(p.x);
      return grid(lo, hi, 3).some(q => solidAt(s, q, p.b.lo[2], p.b.hi[2]) && deep(p.faces, q));
    })) hit.push(s.o.id);
  }
  return hit;
}
