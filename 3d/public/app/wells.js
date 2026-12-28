// The stair wells: the hole a stair makes in the slab it reaches follows the stair. When the stair is moved,
// turned, given other sizes or taken away, the place it has left is closed again (only as far as the slab was
// cast there) and the hole is cut over where it stands now. The slab's own other holes stay.
import * as M from "../core/mesh.js";
import * as SC from "./scene.js";
import * as R from "./recipes.js";
import { boolean, load } from "../core/boolean.js";

const r4 = (x) => Math.round(x * 1e4) / 1e4 || 0;
const at = (m, [x, y, z]) => { const e = m.elements; return [e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]]; };
// a stair's outline from above and the height it climbs to, in the world; null: not a stair made from its sizes
export function reach(o) {
  if (!o || o.kind !== "stairs" || !R.isSized(o.recipe)) return null;
  const f = R.measures(o.recipe).footprint; if (!f || f.length < 3) return null;
  const m = SC.matrixOf(o);
  return { foot: f.map(([x, y]) => at(m, [x, y, 0]).slice(0, 2)), top: o.pos[2] + (o.recipe.params.rise || 0) };
}
// the slab it reaches (its top where the stair ends, under some part of it)
export function slabOver(scene, o, off = () => false) {
  const s = reach(o); if (!s) return null;
  const f = M.bounds(s.foot.map(q => [q[0], q[1], 0]));
  return scene.objects.find(x => {
    if (x.kind !== "slab" || off(x) || !x.mesh.f.length) return false;
    const b = M.bounds(SC.worldPoints(x));
    return Math.abs(b.hi[2] - s.top) < 1 && [0, 1].every(k => b.lo[k] < f.hi[k] && b.hi[k] > f.lo[k]);
  }) || null;
}
// the stair's outline in the slab's own coordinates (a stair and a slab moved together leave it as it was)
const footIn = (slab, o) => { const s = reach(o), m = SC.matrixOf(slab).invert(); return s.foot.map(([x, y]) => at(m, [x, y, s.top]).slice(0, 2).map(r4)); };

// What changed between two scenes -> [{slab, heal: [ring], cut: [ring]}] (rings in the slab's coordinates).
// only stairs that were there before and changed or went; a new one is cut by the one who places it (add: its ids)
export function wellChanges(before, now, { add = [], off } = {}) {
  const was = new Map(before.objects.filter(o => o.kind === "stairs").map(o => [o.id, o])), is = new Map(now.objects.filter(o => o.kind === "stairs").map(o => [o.id, o]));
  const slabs = new Map(now.objects.filter(o => o.kind === "slab").map(o => [o.id, o])), out = new Map();
  const put = (slab, k, ring) => { if (!out.has(slab.id)) out.set(slab.id, { slab, heal: [], cut: [] }); out.get(slab.id)[k].push(ring); };
  const same = (a, b) => a.pos.every((x, i) => x === b.pos[i]) && a.rot.every((x, i) => x === b.rot[i]) && JSON.stringify(a.recipe) === JSON.stringify(b.recipe);
  for (const [id, a] of was) {
    const b = is.get(id); if (b && same(a, b)) continue;
    const s0 = slabOver(before, a, off), s1 = b && slabOver(now, b, off), kept = s0 && slabs.get(s0.id);
    const old = s0 && footIn(s0, a), ring = s1 && footIn(s1, b);
    if (kept && s1 && s1.id === s0.id && JSON.stringify(old) === JSON.stringify(ring)) continue;
    if (kept) put(kept, "heal", old);
    if (s1) put(s1, "cut", ring);
  }
  for (const id of add) { const b = is.get(id), s1 = b && slabOver(now, b, off); if (s1) put(s1, "cut", footIn(s1, b)); }
  return [...out.values()];
}
function prism(ring, z0, z1, grow = 0) {
  let p = ring; const n = p.length;
  if (grow) { const c = [p.reduce((s, q) => s + q[0], 0) / n, p.reduce((s, q) => s + q[1], 0) / n]; p = p.map(q => { const d = Math.hypot(q[0] - c[0], q[1] - c[1]) || 1; return [q[0] + (q[0] - c[0]) / d * grow, q[1] + (q[1] - c[1]) / d * grow]; }); }
  const v = [...p.map(q => [q[0], q[1], z0]), ...p.map(q => [q[0], q[1], z1])], f = [[p.map((_, i) => i).reverse()], [p.map((_, i) => n + i)]];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; f.push([[i, j, n + j, n + i]]); }
  return M.orient({ v, f }).mesh;
}
// A well drawn into the slab's own outline (a notch at its edge): when the stair that filled it leaves, the outline
// is closed there too -> {ring: the notch, outline: without it}, or null when the stair did not stand in such a notch
async function notchOf(outline, ring) {
  const w = await load(), made = [], keep = (x) => (made.push(x), x);
  try {
    const out = keep(w.CrossSection.evenOdd([outline])), foot = keep(w.CrossSection.evenOdd([ring])), b = out.bounds(), A = foot.area();
    if (keep(foot.intersect(out)).area() > 0.3 * A) return null;
    const box = keep(new w.CrossSection([[b.min, [b.max[0], b.min[1]], b.max, [b.min[0], b.max[1]]]]));
    for (const p of keep(box.subtract(out)).decompose()) {
      keep(p); if (keep(p.intersect(foot)).area() < 0.8 * p.area()) continue;
      const u = keep(keep(out.add(p)).simplify(0.01)).toPolygons(); if (u.length !== 1) continue;
      return { ring: p.toPolygons()[0].map(q => [q[0], q[1]]), outline: u[0].map(q => [r4(q[0]), r4(q[1])]) };
    }
    return null;
  } catch { return null; } finally { for (const x of made) try { x.delete(); } catch { /* gone */ } }
}
const vol = (m) => (m && m.f.length ? Math.abs(M.volume(m)) : 0);
// the slab made again -> {mesh, recipe?, sized?} (recipe: every hole closed, it is its sizes again; sized: the sizes
// it had, with a notch closed), or null: nothing to do.
// others: the outlines of the other stairs that go through this slab (their wells stay open)
export async function recut(slab, { heal = [], cut = [] }, others = []) {
  if (!M.isClosed(slab.mesh)) return null;
  let sized = R.isSized(slab.recipe) ? slab.recipe : slab.wasSized && slab.wasSized.type === "slab" ? slab.wasSized : null, whole = sized ? R.make(sized) : null;
  const b = M.bounds(slab.mesh.v); let m = slab.mesh, changed = false;
  for (let ring of heal) {
    const notch = sized && Array.isArray(sized.params.outline) ? await notchOf(sized.params.outline, ring) : null;
    if (notch) { ring = notch.ring; sized = { ...sized, params: { ...sized.params, outline: notch.outline } }; whole = R.make(sized); }
    let plug = prism(ring, b.lo[2], b.hi[2], 0.02);
    try {
      plug = await boolean("intersection", [plug, whole || prism([[b.lo[0], b.lo[1]], [b.hi[0], b.lo[1]], [b.hi[0], b.hi[1]], [b.lo[0], b.hi[1]]], b.lo[2], b.hi[2])]);
      // (closed there already, by hand or by an undo: it is left as it is)
      if (!vol(plug)) continue;
      let left = null; try { left = await boolean("intersection", [m, plug]); } catch { left = null; }
      if (vol(left) > 0.5 * vol(plug)) continue;
      m = await boolean("union", [m, plug]); changed = true;
    } catch { /* the hole stays */ }
  }
  if (changed) cut = [...cut, ...others];
  if (changed && whole && !cut.length && Math.abs(vol(m) - vol(whole)) < 1e-3 * vol(whole)) return { mesh: whole, recipe: sized };
  for (const ring of cut) { try { const next = await boolean("difference", [m, prism(ring, b.lo[2] - 5, b.hi[2] + 5)]); if (vol(m) - vol(next) > 1) { m = next; changed = true; } } catch { /* the slab stays whole there */ } }
  return changed ? { mesh: { v: m.v.map(p => p.map(r4)), f: m.f }, ...(sized ? { sized } : {}) } : null;
}
export const ringOf = footIn;
