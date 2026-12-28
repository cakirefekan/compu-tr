// node 3d/tests/mesh.test.mjs: the mesh operations on small shapes
import * as M from "../public/core/mesh.js";
import assert from "node:assert/strict";
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, a + " != " + b);
let b = M.box(2, 2, 1);
assert.ok(M.isClosed(b)); near(M.volume(b), 4); assert.equal(b.f.length, 6);
// top face is index 1, normal +z
assert.deepEqual(M.faceNormal(b, 1), [0, 0, 1]);
let r = M.pushPull(b, 1, 1);
assert.equal(r.made, "move"); assert.equal(r.mesh.f.length, 6); near(M.volume(r.mesh), 8);
r = M.pushPull(b, 1, -5); assert.equal(r.made, "flat"); assert.equal(r.mesh.f.length, 1); near(M.bounds(r.mesh.v).hi[2], 0);
const ins = M.inset(b, 1, 0.2); assert.equal(ins.f.length, 10); assert.ok(M.isClosed(ins)); near(M.volume(ins), 4);
const ex = M.extrude(ins, 1, 0.5); assert.equal(ex.f.length, 14); assert.ok(M.isClosed(ex)); near(M.volume(ex), 4 + 1.6 * 1.6 * 0.5);
const pp = M.pushPull(ins, 1, -0.5); assert.equal(pp.made, "extrude"); near(M.volume(pp.mesh), 4 - 1.6 * 1.6 * 0.5); assert.ok(M.isClosed(pp.mesh));
// a plane pulled up is a closed box; pulled down too
let p = M.plane(2, 3); r = M.pushPull(p, 0, 2); assert.ok(M.isClosed(r.mesh)); near(M.volume(r.mesh), 12); assert.equal(r.mesh.f.length, 6);
r = M.pushPull(p, 0, -2); assert.ok(M.isClosed(r.mesh)); near(M.volume(r.mesh), 12);
const c = M.cylinder(1, 2, 64); assert.ok(M.isClosed(c)); near(M.volume(c), Math.PI * 2, 0.02);
const s = M.sphere(1, 32, 16); assert.ok(M.isClosed(s)); near(M.volume(s), 4 / 3 * Math.PI, 0.1);
// back from triangles: a box is 6 faces again
const t = M.triangulate(b); const pos = b.v.flat(), tri = t.tris.flat();
const back = M.fromTriangles(pos, tri); assert.equal(back.f.length, 6); assert.ok(M.isClosed(back)); near(M.volume(back), 4);
// a face with a hole: triangulated and back
const holed = { v: [[0,0,0],[4,0,0],[4,4,0],[0,4,0],[1,1,0],[1,3,0],[3,3,0],[3,1,0]], f: [[[0,1,2,3],[4,5,6,7]]] };
const ht = M.triangulate(holed); near(ht.tris.reduce((a, [x, y, z]) => a + M.len(M.cross(M.sub(holed.v[y], holed.v[x]), M.sub(holed.v[z], holed.v[x]))) / 2, 0), 12);
const hb = M.fromTriangles(holed.v.flat(), ht.tris.flat()); assert.equal(hb.f.length, 1); assert.equal(hb.f[0].length, 2);
// a holed face pulled up: a closed ring
const ring = M.pushPull(holed, 0, 1).mesh; assert.ok(M.isClosed(ring)); near(M.volume(ring), 12);
assert.deepEqual(M.fromJSON(M.toJSON(ex)).f.length, 14);
console.log("mesh: all good");
// a box with its top taken out: two open edges per side; repair fills it back
const holedBox = M.deleteFaces(M.box(2, 2, 2), [1]);
assert.equal(M.openEdges(holedBox).length, 4);
const fixed = M.repair(holedBox);
assert.equal(fixed.filled, 1); assert.equal(fixed.left, 0); assert.ok(M.isClosed(fixed.mesh)); near(M.volume(fixed.mesh), 8);
// cleanup: an inset face with no change in height is one face again
const flat = M.inset(M.box(2, 2, 2), 1, 0.3);
assert.equal(flat.f.length, 10); assert.equal(M.cleanup(flat).f.length, 6);
console.log("mesh (repair, cleanup): all good");
// faces turned the wrong way: put right by repair (orient)
{
  const bad = M.box(2, 2, 2); bad.f[2] = bad.f[2].map(l => l.slice().reverse()); bad.f[4] = bad.f[4].map(l => l.slice().reverse());
  assert.ok(!M.isClosed(bad));
  const r = M.repair(bad); assert.ok(M.isClosed(r.mesh)); near(M.volume(r.mesh), 8); assert.ok(r.flipped >= 2);
  const inside = { v: M.box(2, 2, 2).v, f: M.box(2, 2, 2).f.map(f => f.map(l => l.slice().reverse())) };
  const o = M.orient(inside); near(M.volume(o.mesh), 8);
  console.log("mesh (orient): all good");
}
