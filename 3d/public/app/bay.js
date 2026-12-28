// 3d.compu.tr: a bay made wider or narrower with the building in it. What stands on the grid line that moves and
// past it goes with the line in one piece, what stands on the line before it stays, what lies between them (a
// partition, the edge of a well) keeps its place in proportion. A column, a stair, a chair is never stretched:
// it moves with its middle. No THREE scene, no page: plain figures in, the changed things out.
import * as M from "../core/mesh.js";
import * as R from "./recipes.js";
import * as SC from "./scene.js";
import { Vector3 } from "../vendor/three/three.module.js";

const r4 = (x) => Math.round(x * 1e4) / 1e4;
const EDGE = 60, SMALL = 150;     // how far from a line things still belong to it; what is never stretched (cm)
// where a place goes when the line at hi moves by `by`, the one before it standing at lo. whole: [[from, to], ...],
// what must stay as it is between them (a stair with its well): the rest of the bay takes the change
export function shiftOf(lo, hi, by, whole = []) {
  const m = Math.min(EDGE, (hi - lo) * 0.3), fixed = [[-Infinity, lo + m], ...whole.filter(w => w[1] > lo + m && w[0] < hi - m), [hi - m, Infinity]].sort((a, b) => a[0] - b[0]), flat = [];
  for (const w of fixed) { const z = flat.at(-1); if (z && w[0] <= z[1] + 1) z[1] = Math.max(z[1], w[1]); else flat.push(w.slice()); }
  const free = flat.slice(1).reduce((s, w, i) => s + w[0] - flat[i][1], 0);
  // (no room left between them to give or take: everything in proportion)
  if (whole.length && !(free > Math.max(30, 30 - by))) return shiftOf(lo, hi, by);
  return (x) => { let d = 0; for (let i = 1; i < flat.length; i++) { const a = flat[i - 1][1], b = flat[i][0]; if (x <= a) return d; const part = by * (b - a) / free; if (x < b) return d + part * (x - a) / (b - a); d += part; } return d; };
}
// what goes along: all that is in a storey, and the structure and the layers that are in none; the plot, the
// ground and what stands about the building stay
const LOOSE = new Set(["column", "beam", "foundation", "rebar", "roof", "layer", "railing", "stairs", "room"]);
const goes = (scene, o, storeys) => o.kind !== "storey" && o.kind !== "building" && !(o.data && o.data.site === true)
  && (!!SC.storeyOf(scene, o) || ((LOOSE.has(rootOf(scene, o).kind) || (!storeys && ["wall", "slab"].includes(rootOf(scene, o).kind))) && !o.data?.scale));
const rootOf = (scene, o) => { const up = SC.ancestors(scene, o).filter(a => a.kind !== "storey" && a.kind !== "building"); return up.at(-1) || o; };
// the thing o moves in one piece with: a chair's leg with the chair, a landing's beam with the stair
const RIGID = new Set(["column", "stairs", "window", "door", "opening", "furniture", "plant", "assembly", "rebar"]);
const carrier = (scene, o) => { const up = [o, ...SC.ancestors(scene, o)]; return up.filter(x => RIGID.has(x.kind) || x.host).at(-1) || null; };
const LISTS = ["path", "outline"];

// dir: "x" | "y"; the scene is changed in place, meshes and recipes by new ones -> {moved: ids, held: how many
// locked things stayed}
export function moveBay(scene, { dir, lo, hi, by, locked = () => false }) {
  const a = dir === "x" ? 0 : 1, f = shiftOf(lo, hi, by, scene.objects.filter(o => o.kind === "stairs" && o.mesh && o.mesh.v.length && goes(scene, o, true)).map(o => { const b = M.bounds(SC.worldPoints(o)); return [b.lo[a] - 40, b.hi[a] + 40]; })), storeys = scene.objects.some(o => o.kind === "storey"), moved = [], plan = [];
  let held = 0;
  const mid = (o) => { const all = SC.withAll(scene, [o.id]).filter(x => x.mesh && x.mesh.v.length), own = o.mesh && o.mesh.v.length ? [o] : all; if (!own.length) return o.pos[a]; const b = M.bounds(own.flatMap(SC.worldPoints)); return (b.lo[a] + b.hi[a]) / 2; };
  const push = (o, d) => { const p = o.pos.slice(); p[a] = r4(p[a] + d); return { pos: p }; };
  for (const o of scene.objects) {
    if (!goes(scene, o, storeys)) continue;
    if (locked(o)) { held++; continue; }
    const c = carrier(scene, o);
    if (c) { const d = f(mid(c)); if (Math.abs(d) > 1e-6) plan.push([o, push(o, d)]); continue; }
    if (!o.mesh || !o.mesh.v.length) continue;
    const W = SC.worldPoints(o), b = M.bounds(W), d0 = f(b.lo[a]), d1 = f(b.hi[a]);
    if (Math.abs(d0) < 1e-6 && Math.abs(d1) < 1e-6) continue;
    const pad = o.recipe && o.recipe.type === "footing" && b.hi[a] - b.lo[a] < Math.max(SMALL, Math.min(300, (hi - lo) * 0.7));
    if (Math.abs(d0 - d1) < 1e-6 || pad || (b.hi[a] - b.lo[a] < SMALL && !LISTS.some(k => Array.isArray(o.recipe?.params?.[k])))) { plan.push([o, push(o, Math.abs(d0 - d1) < 1e-6 ? d0 : f((b.lo[a] + b.hi[a]) / 2))]); continue; }
    // its corners one by one, in the world, and back into its own coordinates
    const T = SC.matrixOf(o), back = T.clone().invert(), go = (q) => { const w = new Vector3(q[0], q[1], q[2] || 0).applyMatrix4(T), k = f(w.getComponent(a)); w.setComponent(a, w.getComponent(a) + k); w.applyMatrix4(back); return [r4(w.x), r4(w.y), r4(w.z)]; };
    const key = R.isSized(o.recipe) && LISTS.find(k => Array.isArray(o.recipe.params[k]));
    if (key) {
      const params = { ...o.recipe.params, [key]: o.recipe.params[key].map(q => go(q).slice(0, 2)) };
      if (Array.isArray(params.holes)) params.holes = params.holes.map(h => h.map(q => go(q).slice(0, 2)));
      delete params.joined;
      plan.push([o, { recipe: { ...o.recipe, params }, make: true }]);
    } else plan.push([o, { mesh: { ...o.mesh, v: o.mesh.v.map(go) } }]);
  }
  for (const [o, ch] of plan) {
    if (o.seed) { const s = o.seed.slice(); s[a] = r4(s[a] + f(s[a])); o.seed = s; }
    if (ch.pos) o.pos = ch.pos;
    if (ch.recipe) { o.recipe = ch.recipe; o.mesh = R.make(o.recipe); o.cut = []; }
    if (ch.mesh) { o.mesh = ch.mesh; delete o.wasSized; }
    moved.push(o.id);
  }
  return { moved, held };
}
