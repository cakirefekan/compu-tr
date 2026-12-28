// node 3d/tests/recipes.test.mjs: sized walls, slabs, rooms, columns
import * as M from "../public/core/mesh.js";
import * as R from "../public/app/recipes.js";
import assert from "node:assert/strict";
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, a + " != " + b);
// a straight wall 500 long, 20 thick, 280 high
let w = { type: "wall", params: { path: [[0, 0], [500, 0]], closed: false, thickness: 20, height: 280 } };
let m = R.make(w); assert.ok(M.isClosed(m)); near(M.volume(m), 500 * 20 * 280); assert.equal(m.f.length, 6);
// an L wall: mitred corner, volume = centre line length x t x h
const L = R.make({ type: "wall", params: { path: [[0, 0], [500, 0], [500, 400]], thickness: 20, height: 280 } });
assert.ok(M.isClosed(L)); near(M.volume(L), 900 * 20 * 280, 1);
// a closed wall loop (a room's walls): a ring
const ring = R.make({ type: "wall", params: { path: [[0, 0], [500, 0], [500, 400], [0, 400]], closed: true, thickness: 20, height: 280 } });
assert.ok(M.isClosed(ring)); near(M.volume(ring), (520 * 420 - 480 * 380) * 280, 1);
// a box recognised as a wall: path along its long side, thickness its short side
const box = M.box(500, 20, 280);
const rw = R.recognise("wall", box); assert.ok(rw); near(R.measures(rw).length, 500); near(rw.params.thickness, 20); near(rw.params.height, 280);
near(M.volume(R.make(rw)), M.volume(box));
assert.equal(R.recognise("wall", M.sphere(50)), null, "a sphere stays free");
// slab and room from any upright outline; column from an x/y box
const rs = R.recognise("slab", M.box(400, 300, 20)); near(R.measures(rs).area, 120000); near(rs.params.thickness, 20);
const rr = R.recognise("room", M.box(400, 300, 280)); near(R.measures(rr).volume, 400 * 300 * 280);
const rc = R.recognise("column", M.box(30, 40, 280)); near(rc.params.width, 30); near(rc.params.depth, 40);
// push/pull as sizes: the top raises the height, an end lengthens, a side thickens (the other side stays)
const fTop = m.f.findIndex((_, i) => M.faceNormal(m, i)[2] > 0.99), fEnd = m.f.findIndex((_, i) => M.faceNormal(m, i)[0] > 0.99), fSide = m.f.findIndex((_, i) => M.faceNormal(m, i)[1] < -0.99);
near(R.pushSizes(w, m, fTop, 20).height, 300);
near(R.measures({ type: "wall", params: R.pushSizes(w, m, fEnd, 100) }).length, 600);
const th = R.pushSizes(w, m, fSide, 10); near(th.thickness, 30);
const m2 = R.make({ type: "wall", params: th }); near(M.bounds(m2.v).hi[1], 10, 1e-6);   // the far side stayed at +10
assert.equal(R.pushSizes({ type: "slab", params: rs.params }, R.make(rs), 2, 10), null, "a slab's side cannot");
console.log("recipes: all good");
// sized things through the scene JSON (metres) and the checks
{
  const SC = await import("../public/app/scene.js");
  const { parseRules, evaluate } = await import("../public/app/checks.js");
  const r = { type: "wall", params: { path: [[-250, 0], [250, 0]], closed: false, thickness: 20, height: 280 } };
  const sc = { unit: "m", objects: [
    { id: "w", name: "Kuzey Duvar", kind: "wall", pos: [250, 0, 0], rot: [0, 0, 0], mesh: R.make(r), type: "t1", parent: "", made: "", recipe: r },
    { id: "m", name: "Salon", kind: "room", pos: [0, 0, 0], rot: [0, 0, 0], mesh: R.make({ type: "room", params: { outline: [[0, 0], [400, 0], [400, 300], [0, 300]], height: 280 } }), type: "t2", parent: "", made: "",
      recipe: { type: "room", params: { outline: [[0, 0], [400, 0], [400, 300], [0, 300]], height: 280 } } },
  ] };
  const back = SC.parse(SC.toJSON(sc));
  const w = back.objects.find(o => o.kind === "wall");
  assert.deepEqual(w.recipe.params.path, [[-250, 0], [250, 0]]); assert.equal(w.recipe.params.thickness, 20); assert.equal(w.recipe.params.closed, false);
  const st = { scene: back, selected: [], view: "", views: new Set(), exported: new Set() };
  const res = evaluate(parseRules('length(Duvar "Kuzey Duvar") = 5\nthickness(Duvar) = 0.2\narea(Mekan "Salon") = 12\nvolume(Mekan "Salon") = 33.6\nheight(Duvar) = 2.8'), st, "tr");
  assert.ok(res.ok, JSON.stringify(res.results));
  assert.ok(!evaluate(parseRules('area(Mekan "Salon") >= 15'), st, "tr").ok);
  console.log("recipes (scene, checks): all good");
}
// a room over a stair well: its hole is out of its floor, its area and its volume; the hole goes through
// a change of unit with the outline
{
  const SC = await import("../public/app/scene.js");
  const p = { outline: [[0, 0], [600, 0], [600, 400], [0, 400]], holes: [[[100, 100], [300, 100], [300, 300], [100, 300]]], height: 280 };
  const r = { type: "room", params: p }, m = R.make(r);
  near(R.roomNetArea(p), 600 * 400 - 200 * 200);
  near(R.measures(r).area, 600 * 400 - 200 * 200);
  assert.ok(M.isClosed(m));
  near(Math.abs(M.volume(m)), (600 * 400 - 200 * 200) * 280, 1e-3);
  const inM = SC.scaleParams(p, 0.01);
  assert.deepEqual(inM.holes[0][2], [3, 3]); assert.deepEqual(inM.outline[1], [6, 0]);
  console.log("recipes (room with a well): all good");
}
