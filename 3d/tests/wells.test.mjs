// node 3d/tests/wells.test.mjs: the hole over a stair follows the stair: moved, turned, of another shape, taken
// away; other holes and the wells of other stairs stay.
import * as M from "../public/core/mesh.js";
import * as SC from "../public/app/scene.js";
import * as R from "../public/app/recipes.js";
import { boolean } from "../public/core/boolean.js";
import { wellChanges, slabOver, recut, ringOf, reach } from "../public/app/wells.js";
import assert from "node:assert/strict";

const obj = (id, kind, recipe, pos) => ({ id, name: id, kind, color: "#fff", type: "t" + id, pos, rot: [0, 0, 0], parent: "", recipe, mesh: R.make(recipe) });
const stair = (id, x, y, more = {}) => obj(id, "stairs", { type: "stairs", params: { ...R.RECIPES.stairs.params, rise: 300, ...more } }, [x, y, 0]);
const slab = () => obj("slab", "slab", { type: "slab", params: { ...(R.RECIPES.slab ? R.RECIPES.slab.params : {}), outline: [[0, 0], [1000, 0], [1000, 1000], [0, 1000]], thickness: 20 } }, [0, 0, 280]);
const make = (...st) => ({ unit: "cm", objects: [slab(), ...st] });
const change = (s, f) => { const n = SC.cloneScene(s); f(n); return n; };
const near = (a, b, e, why) => assert.ok(Math.abs(a - b) < e, `${why || ""} ${a} != ${b}`);
const area = (r) => Math.abs(r.reduce((s, a, i) => { const b = r[(i + 1) % r.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2);
const vol = (s) => Math.abs(M.volume(s.objects[0].mesh));
async function follow(before, now, add) {
  for (const c of wellChanges(before, now, { add })) {
    const others = now.objects.filter(o => o.kind === "stairs" && slabOver(now, o) === c.slab).map(o => ringOf(c.slab, o)), r = await recut(c.slab, c, others);
    if (!r) continue;
    c.slab.mesh = r.mesh; if (r.recipe) { c.slab.recipe = r.recipe; delete c.slab.wasSized; } else if (r.sized) { c.slab.wasSized = r.sized; delete c.slab.recipe; }
  }
  return now;
}
const FULL = 1000 * 1000 * 20, hole = (o) => area(reach(o).foot) * 20;

const s0 = make(stair("a", 300, 300)), a = s0.objects[1];
const s1 = await follow(s0, change(s0, () => { }), ["a"]);
near(vol(s1), FULL - hole(a), 5, "placed: the well is cut"); assert.ok(M.isClosed(s1.objects[0].mesh));
// moved: closed there, cut here
const s2 = await follow(s1, change(s1, n => { n.objects[1].pos = [600, 400, 0]; }));
near(vol(s2), FULL - hole(a), 50, "moved: one well"); assert.ok(M.isClosed(s2.objects[0].mesh));
near(M.volume(await boolean("intersection", [SC.worldMesh(s2.objects[0]), SC.worldMesh({ ...stair("p", 600, 400), mesh: M.mapVerts(M.box(20, 20, 400), M.box(20, 20, 400).v.map((_, i) => i), p => M.add(p, [reach(s2.objects[1]).foot.reduce((t, q) => t + q[0], 0) / 4 - 600, reach(s2.objects[1]).foot.reduce((t, q) => t + q[1], 0) / 4 - 400, 0])) })]).catch(() => ({ v: [], f: [] }))) || 0, 0, 1, "the hole is over the stair");
// turned, and another shape
const s3 = await follow(s2, change(s2, n => { n.objects[1].rot = [0, 0, 90]; }));
near(vol(s3), FULL - hole(a), 50, "turned");
const s4 = await follow(s3, change(s3, n => { const o = n.objects[1]; o.pos = [500, 500, 0]; o.recipe = { type: "stairs", params: { ...o.recipe.params, shape: "u" } }; o.mesh = R.make(o.recipe); }));
near(vol(s4), FULL - hole(s4.objects[1]), 60, "U");
// gone: whole again, with its sizes
const s5 = await follow(s4, change(s4, n => { n.objects.pop(); }));
near(vol(s5), FULL, 1e-3 * FULL, "closed"); assert.ok(R.isSized(s5.objects[0].recipe), "a slab from its sizes again");
// two stairs over each other's edge: one goes, the other keeps its whole well
const t0 = make(stair("a", 300, 300), stair("b", 350, 300)), t1 = await follow(t0, SC.cloneScene(t0), ["a", "b"]);
const t2 = await follow(t1, change(t1, n => { n.objects.pop(); }));
near(vol(t2), FULL - hole(a), 60, "the other's well stays");
// slab and stair moved together: nothing to do
assert.equal(wellChanges(s1, change(s1, n => { for (const o of n.objects) o.pos = M.add(o.pos, [50, 0, 0]); })).length, 0);
// a well drawn into the slab's own outline: the stair that fills it moves away, the notch is closed; an L's own
// corner, or a stair beside the slab, is left
{
  const f = reach(stair("a", 0, 0)).foot, w = Math.max(...f.map(q => q[0])) - Math.min(...f.map(q => q[0])), d = Math.max(...f.map(q => q[1]));
  const n0 = make(stair("a", 300 + w / 2, 0)); n0.objects[0].recipe.params.outline = [[0, 0], [300, 0], [300, d], [300 + w, d], [300 + w, 0], [1000, 0], [1000, 1000], [0, 1000]]; n0.objects[0].mesh = R.make(n0.objects[0].recipe);
  const n1 = await follow(n0, change(n0, n => { n.objects[1].pos = [700, 400, 0]; })); near(vol(n1), FULL - hole(a), 100, "the notch closed, one well");
  const n2 = await follow(n1, change(n1, n => { n.objects.pop(); })); near(vol(n2), FULL, 1e-3 * FULL, "none left"); assert.equal(n2.objects[0].recipe.params.outline.length, 4);
  const l0 = make(stair("a", 850, 100)); l0.objects[0].recipe.params.outline = [[0, 0], [600, 0], [600, 800], [1000, 800], [1000, 1000], [0, 1000]]; l0.objects[0].mesh = R.make(l0.objects[0].recipe);
  const v0 = vol(l0), l1 = await follow(l0, change(l0, n => { n.objects[1].pos = [300, 100, 0]; })); near(vol(l1), v0 - hole(a), 100, "the L stays an L");
}
console.log("wells: ok");
