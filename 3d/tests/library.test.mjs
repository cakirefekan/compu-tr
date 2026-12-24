// node 3d/tests/library.test.mjs: every library item is made of closed solids, at its sizes; a door's
// threshold, a window's outer sill (with its drip) and inner sill
import * as M from "../public/app/mesh.js";
import * as L from "../public/app/library.js";
import assert from "node:assert/strict";
const near1 = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, a + " != " + b);
for (const type of L.TYPES) {
  const parts = L.make(type, {});
  assert.ok(parts.length >= 1, type);
  for (const p of parts) {
    assert.ok(M.isClosed(p.mesh), type + "/" + p.part + " closed");
    assert.ok(M.volume(p.mesh) > 0, type + "/" + p.part + " volume");
  }
}
const t = L.make("table", { width: 200, height: 90 });
const b = M.bounds(t.flatMap(p => p.mesh.v));
assert.equal(Math.round(b.hi[0] - b.lo[0]), 200); assert.equal(Math.round(b.hi[2]), 90);
const st = L.make("stairs", { steps: 10, rise: 200, run: 30 })[0].mesh;
assert.equal(Math.round(M.bounds(st.v).hi[2]), 200); assert.equal(Math.round(M.bounds(st.v).hi[1]), 300);
assert.equal(L.keyOf("chair", {}), L.keyOf("chair", { width: 45 }));
// a door's threshold (eşik): 2 cm of stone across the wall, between the frames; the leaf clears it
const r6 = (b) => [b.lo, b.hi].map(v => v.map(x => Math.round(x * 1e6) / 1e6));
for (const leaf of ["single", "double", "sliding"]) {
  const parts = L.make("door", { width: 90, frame: 5, depth: 25, leaf }), th = parts.find(p => p.part === "threshold");
  assert.ok(th, leaf + " threshold"); assert.equal(th.color, "#d9d4cb"); assert.equal(th.name.tr, "Eşik");
  assert.deepEqual(r6(M.bounds(th.mesh.v)), [[-40, -12.5, 0], [40, 12.5, 2]]);
  if (leaf !== "sliding") assert.ok(M.bounds(parts.find(p => p.part === "leaf").mesh.v).lo[2] >= 2, leaf + " leaf over the threshold");
  near1(M.bounds(parts.find(p => p.part === "leaf").mesh.v).hi[2], 210 - 5 - 0.5);
}
// a window's outer sill: 4 past the outer face (-y), 3 past each jamb, a drip groove under its nose;
// its inner sill 2 proud of the inner face
{
  const parts = L.make("window", { width: 120, depth: 20 }), sill = parts.find(p => p.part === "sill"), inner = parts.find(p => p.part === "innersill");
  assert.deepEqual(r6(M.bounds(sill.mesh.v)), [[-63, -14, -3], [63, 0, 0]]);
  near1(M.volume(sill.mesh), 126 * 14 * 3 - 126 * 1 * 1);
  assert.ok(sill.mesh.f.length === 10, "the groove's faces");
  // the groove is outside the wall face
  assert.ok(sill.mesh.v.filter(v => v[2] > -2.5 && v[2] < -1.5).every(v => v[1] < -10));
  assert.ok(inner && inner.name.tr === "İç denizlik");
  assert.deepEqual(r6(M.bounds(inner.mesh.v)), [[-62, 0, -2], [62, 12, 0]]);
}
assert.deepEqual(L.DOOR_OPTIONS, { leaf: ["single", "double", "sliding"], hinge: ["left", "right"], swing: ["in", "out"], form: ["round", "cone", "column"] });
// a tree: closed parts; its trunk runs up into the crown (no gap), the crown as wide as asked
for (const form of L.DOOR_OPTIONS.form) {
  const ps = L.make("tree", { height: 600, crown: 420, form }), trunk = ps.find(p => p.part === "trunk"), crown = M.bounds(ps.filter(p => p.part !== "trunk").flatMap(p => p.mesh.v));
  assert.ok(ps.every(p => M.isClosed(p.mesh) && M.volume(p.mesh) > 0), form);
  assert.ok(M.bounds(trunk.mesh.v).hi[2] > crown.lo[2] + 20, form + ": the trunk reaches into the crown");
  assert.ok(Math.abs(crown.hi[0] - crown.lo[0] - 420) < 30 && Math.abs(crown.hi[2] - 600) < 25, form + ": its size");
}
// a potted plant: the leaves come out of the soil
{ const ps = L.make("plant", {}), soil = M.bounds(ps.find(p => p.part === "soil").mesh.v), leaves = M.bounds(ps.find(p => p.part === "leaves").mesh.v); assert.ok(leaves.lo[2] < soil.hi[2]); }
console.log("library: all good (" + L.TYPES.join(", ") + ")");
