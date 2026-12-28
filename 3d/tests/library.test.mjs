// node 3d/tests/library.test.mjs: every library item is made of closed solids, at its sizes; a door's
// threshold, a window's outer sill (with its drip) and inner sill
import * as M from "../public/core/mesh.js";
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
  // a sliding leaf covers the opening (wider than it, up to the rail); a hinged one clears the frame's head
  if (leaf === "sliding") { const lb = M.bounds(parts.find(p => p.part === "leaf").mesh.v); near1(lb.hi[2], 211.5); assert.ok(lb.hi[0] - lb.lo[0] >= 94, "the leaf covers the opening"); assert.ok(lb.lo[1] >= 12.5 + 3.5, "the leaf clear of the wall's plaster"); }
  else near1(M.bounds(parts.find(p => p.part === "leaf").mesh.v).hi[2], 210 - 5 - 0.5);
}
// a door on a laid floor (7 cm over the slab): the threshold's top is the finished floor, the frame stands on
// the screed, the leaf and the handle go up with it (the opening itself stays from the slab)
{
  const parts = L.make("door", { width: 90, frame: 5, depth: 25, floor: 7 }), b = (k) => M.bounds(parts.find(p => p.part === k).mesh.v);
  assert.deepEqual(r6(b("threshold")), [[-40, -12.5, 5], [40, 12.5, 7]]);
  near1(b("frame").lo[2], 5); near1(b("frame").hi[2], 210);
  near1(b("leaf").lo[2], 7.5); near1((b("handle").lo[2] + b("handle").hi[2]) / 2, 107);
  assert.equal(L.keyOf("door", {}), L.keyOf("door", { floor: 0 }));
}
// a window's outer sill: 4 past the outer face (-y), 3 past each jamb, a drip groove under its nose;
// its inner sill 2 proud of the inner face
{
  const parts = L.make("window", { width: 120, depth: 20 }), sill = parts.find(p => p.part === "sill"), inner = parts.find(p => p.part === "innersill");
  assert.deepEqual(r6(M.bounds(sill.mesh.v)), [[-63, -20, -3], [63, 0, 0]]);
  near1(M.volume(sill.mesh), 126 * 20 * 3 - 126 * 1 * 1);
  assert.ok(sill.mesh.f.length === 10, "the groove's faces");
  // the groove is outside the wall face
  assert.ok(sill.mesh.v.filter(v => v[2] > -2.5 && v[2] < -1.5).every(v => v[1] < -10));
  assert.ok(inner && inner.name.tr === "İç denizlik");
  assert.deepEqual(r6(M.bounds(inner.mesh.v)), [[-62, 0, -2], [62, 15, 0]]);
}
assert.deepEqual(L.DOOR_OPTIONS, { leaf: ["single", "double", "sliding"], hinge: ["left", "right"], swing: ["in", "out"], form: ["round", "spread", "column", "cone", "ball", "hedge", "panel", "towel"] });
// a tree: closed parts; its trunk runs up into the crown (no gap), the crown as wide as asked
for (const form of L.DOOR_OPTIONS.form) {
  const ps = L.make("tree", { height: 600, crown: 420, form }), trunk = ps.find(p => p.part === "trunk"), crown = M.bounds(ps.filter(p => p.part !== "trunk").flatMap(p => p.mesh.v));
  assert.ok(ps.every(p => M.isClosed(p.mesh) && M.volume(p.mesh) > 0), form);
  assert.ok(M.bounds(trunk.mesh.v).hi[2] > crown.lo[2] + 20, form + ": the trunk reaches into the crown");
  assert.ok(Math.abs(crown.hi[0] - crown.lo[0] - 420) < 30 && Math.abs(crown.hi[2] - 600) < 25, form + ": its size");
  // another seed: another tree of the same size
  const other = L.make("tree", { height: 600, crown: 420, form, seed: 3 }).find(p => p.part === "crown").mesh.v;
  assert.notDeepEqual(other, ps.find(p => p.part === "crown").mesh.v, form + ": the seed changes it");
}
// a conifer's tiers come down near the ground (no long bare trunk)
{ const c = M.bounds(L.make("tree", { height: 800, crown: 350, form: "cone" }).filter(p => p.part !== "trunk").flatMap(p => p.mesh.v)); assert.ok(c.lo[2] < 80, "low branches"); }
// a potted plant: the leaves come out of the soil
// a potted plant: stems come out of the soil, the leaves on them; as tall as asked
{ const ps = L.make("plant", {}), soil = M.bounds(ps.find(p => p.part === "soil").mesh.v), stems = M.bounds(ps.find(p => p.part === "trunk").mesh.v), leaves = M.bounds(ps.filter(p => p.part === "leaves" || p.part === "crown_light").flatMap(p => p.mesh.v));
  assert.ok(stems.lo[2] < soil.hi[2] && leaves.lo[2] < stems.hi[2]); assert.ok(Math.abs(leaves.hi[2] - 120) < 20, "its height " + leaves.hi[2]); }
console.log("library: all good (" + L.TYPES.join(", ") + ")");
