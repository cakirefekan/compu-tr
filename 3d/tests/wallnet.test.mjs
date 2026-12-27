// node 3d/tests/wallnet.test.mjs: the walls that follow a moved wall: its neighbours of its own storey, never
// the walls over or under it, never a locked one.
import * as SC from "../public/app/scene.js";
import * as R from "../public/app/recipes.js";
import { followers } from "../public/app/wallnet.js";
import assert from "node:assert/strict";

const wall = (id, parent, a, b, z) => { const recipe = { type: "wall", params: { path: [[0, 0], [b[0] - a[0], b[1] - a[1]]], closed: false, thickness: 20, height: 280 } }; return { id, name: id, kind: "wall", color: "#fff", pos: [a[0], a[1], z], rot: [0, 0, 0], parent, recipe, mesh: R.make(recipe) }; };
const storey = (id, elevation) => ({ id, name: id, kind: "storey", elevation, height: 300, pos: [0, 0, 0], rot: [0, 0, 0], parent: "", mesh: { v: [], f: [] } });
// two storeys one over the other, each: a wall along x, an L at its end, a T in its middle
const make = () => ({ unit: "cm", objects: [storey("g", 0), storey("u", 300), ...["g", "u"].flatMap((s, k) => [wall(s + "1", s, [0, 0], [600, 0], k * 300), wall(s + "L", s, [600, 0], [600, 400], k * 300), wall(s + "T", s, [300, 0], [300, 400], k * 300)])] });
const shift = (s, id, d) => { const n = SC.cloneScene(s), o = n.objects.find(x => x.id === id); o.pos = o.pos.map((x, i) => x + d[i]); return n; };

for (const [s, other] of [["g", "u"], ["u", "g"]]) {
  const a = make(), b = shift(a, s + "1", [0, 50, 0]), r = followers(a, b);
  assert.deepEqual(r.follow.map(x => x.o.id).sort(), [s + "L", s + "T"], "only the storey's own neighbours follow, not " + other);
  assert.deepEqual(r.follow.find(x => x.o.id === s + "L").path[0], [0, 50], "the L's end goes with it");
  assert.deepEqual(r.follow.find(x => x.o.id === s + "T").path[0], [0, 50], "the T's end runs to the wall's new axis");
}
{ // a locked neighbour stays, and is counted so that it can be said
  const a = make(), b = shift(a, "g1", [0, 50, 0]), r = followers(a, b, { locked: o => o.id === "gL" });
  assert.deepEqual(r.follow.map(x => x.o.id), ["gT"]); assert.equal(r.held, 1);
}
{ // moved only in height, or not a wall's own move: nothing follows
  const a = make(); assert.equal(followers(a, shift(a, "g1", [0, 0, 20])).follow.length, 0);
  assert.equal(followers(a, SC.cloneScene(a)).moved.length, 0);
}
{ // two walls in one line: the one moved out of it leaves the other straight where it is; the wall that crosses there follows
  const a = make(); a.objects.push(wall("gR", "g", [600, 0], [1200, 0], 0)); const r = followers(a, shift(a, "g1", [0, 50, 0]));
  assert.deepEqual(r.follow.map(x => x.o.id).sort(), ["gL", "gT"]); assert.equal(r.apart, 1);
  const s = followers(a, shift(a, "g1", [30, 0, 0])); assert.deepEqual(s.follow.find(x => x.o.id === "gR").path[0], [30, 0], "moved along the line: its end goes with it"); assert.equal(s.apart, 0);
}
console.log("wallnet: ok");
// a wall turned about its middle between two walls that stay runs on along its new line to both of them
{
  const w = (id, path) => ({ id, name: id, kind: "wall", color: "#fff", pos: [0, 0, 0], rot: [0, 0, 0], recipe: { type: "wall", params: { path, closed: false, thickness: 20, height: 300 } }, mesh: { v: [], f: [] }, parent: "s" });
  const scene = (pos, rot, path) => ({ objects: [{ id: "s", kind: "storey", elevation: 0, height: 300, mesh: { v: [], f: [] } }, w("low", [[-500, 0], [500, 0]]), w("high", [[-500, 400], [500, 400]]), { ...w("mid", path), pos, rot }] });
  const a = scene([0, 200, 0], [0, 0, 0], [[0, -200], [0, 200]]), b = scene([0, 200, 0], [0, 0, 30], [[0, -200], [0, 200]]), r = followers(a, b);
  assert.equal(r.follow.length, 0); assert.equal(r.grew.length, 1);
  for (const q of r.grew[0].path) assert.ok(Math.abs(Math.hypot(...q) - 200 / Math.cos(Math.PI / 6)) < 0.01 && Math.abs(q[0]) < 0.01, JSON.stringify(q));
}
