// 3d.compu.tr: a host's openings (README "Nesne modeli": host + void). A window, a door or an opening (a guest: host,
// void) opens the solid it stands in (its host); what was cut is kept on the host (cut: [{guest, key, hole}]), so that
// when a guest moves, changes or goes the old holes are filled back and the new ones cut. A sized host (a wall, a slab
// of the tool's) is made again from its sizes and cut afresh. editor.js cuts them with every step, before the step is
// said; a scene opened with a host whose guest has no hole in it is cut on opening (torn, heal).
import { Vector3 } from "../vendor/three/three.module.js";
import * as M from "../core/mesh.js";
import * as SC from "./scene.js";
import * as R from "./recipes.js";
import { booleanNow } from "../core/boolean.js";

const r4 = (x) => Math.round(x * 1e4) / 1e4 || 0;
// a guest's void as a prism in its host's coordinates, extra deeper on either side (a cutter goes well through)
export function voidPrism(g, host, extra) {
  const Mg = SC.matrixOf(g), Hi = SC.matrixOf(host).invert(), d = g.void.depth / 2 + extra, poly = g.void.poly, n = poly.length;
  const ring = (y) => poly.map(([x, z]) => new Vector3(x, y, z).applyMatrix4(Mg).applyMatrix4(Hi).toArray().map(r4));
  const v = [...ring(-d), ...ring(d)], f = [[poly.map((_, i) => i)], [poly.map((_, i) => n + i).reverse()]];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; f.push([[i, j, n + j, n + i]]); }
  return M.orient({ v, f }).mesh;
}
export const meshKey = (m) => m.v.map(p => p.map(x => Math.round(x * 100)).join(",")).join(";");
// the guests of each host, in the scene's order: host id -> [guest]
export function guestsByHost(scene) {
  const out = new Map();
  for (const g of scene.objects) if (g.host && g.void) { const l = out.get(g.host); if (l) l.push(g); else out.set(g.host, [g]); }
  return out;
}
// what the host should have cut for these guests: {sized, want: [{guest, key, hole, cutter}], have, same (cut so
// already, by its list), engine (the cut needs the geometry engine)}
export function cutPlan(h, guests) {
  const sized = R.isSized(h.recipe), through = sized ? (h.recipe.params.thickness || h.recipe.params.height || 0) : 0;
  const want = guests.map(g => { const hole = voidPrism(g, h, 0); return { guest: g.id, key: meshKey(hole) + (sized ? "|" + JSON.stringify(h.recipe.params) : ""), hole, cutter: voidPrism(g, h, Math.max(0.5, g.void.depth * 0.05, through)) }; });
  const have = h.cut || [];
  return { sized, want, have, same: have.length === want.length && have.every((c, i) => c.key === want[i].key), engine: !!(want.length || (!sized && have.length)) };
}
// the host's mesh and list as the plan has them -> {mesh, cut}; throws when the solid cannot be cut (needs the engine
// loaded when plan.engine: boolean.js loaded())
export function cutMesh(h, plan) {
  let m = h.mesh;
  if (plan.sized) m = R.make(h.recipe);
  else if (plan.have.length) m = booleanNow("union", [m, ...plan.have.map(c => c.hole)]);
  if (plan.want.length) m = booleanNow("difference", [m, ...plan.want.map(c => c.cutter)]);
  return { mesh: { v: m.v.map(p => p.map(x => Math.round(x * 1e6) / 1e6)), f: m.f }, cut: plan.want.map(({ guest, key, hole }) => ({ guest, key, hole })) };
}
// a host whose guest has no hole in it: its list of what was cut leaves a guest out, or a sized host is as bare as its
// sizes make it while a guest's void runs into it (a scene saved while its walls were being cut again: the live build
// handed such scenes on)
export function torn(h, guests) {
  const listed = new Set((h.cut || []).map(c => c.guest));
  if (guests.some(g => !listed.has(g.id))) return true;
  if (!R.isSized(h.recipe)) return false;
  let bare = null; try { bare = R.make(h.recipe); } catch { return false; }
  if (!bare || bare.v.length !== h.mesh.v.length || bare.f.length !== h.mesh.f.length) return false;
  // (a guest left out of its host's solid opens nothing in it: that host is as it should be)
  const b = M.bounds(h.mesh.v), meet = (q) => [0, 1, 2].every(k => q.lo[k] < b.hi[k] - 1e-3 && q.hi[k] > b.lo[k] + 1e-3);
  return guests.some(g => meet(M.bounds(voidPrism(g, h, 0).v)));
}
