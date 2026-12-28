// node 3d/tests/shape.test.mjs: curves, sweeps, terrain, faces from curves, welds
import * as M from "../public/core/mesh.js";
import * as C from "../public/core/curve.js";
import * as S from "../public/core/shape.js";
import assert from "node:assert/strict";
const near = (a, b, e = 1e-3) => assert.ok(Math.abs(a - b) < e, a + " != " + b);
// curves: through their points (smooth), pulled by them (control), straight (poly)
const pts = [[0, 0, 0], [10, 0, 0], [10, 10, 0], [0, 10, 0]];
const sm = C.sample({ type: "smooth", pts, closed: false, seg: 8 });
assert.equal(sm.length, 3 * 8 + 1); assert.deepEqual(sm[8].map(Math.round), [10, 0, 0], "passes through its points");
const cp = C.sample({ type: "control", pts, closed: false, seg: 8 });
assert.deepEqual(cp[0], [0, 0, 0]); assert.deepEqual(cp.at(-1), [0, 10, 0]);
const loop = C.toMesh({ type: "smooth", pts, closed: true, seg: 6 });
assert.equal(loop.e.length, loop.v.length); assert.equal(loop.f.length, 0);
near(C.length({ type: "poly", pts, closed: true }), 40);
assert.ok(C.planeOf({ type: "poly", pts, closed: true }));
// a square profile 2 x 2 swept along an L path: a closed solid with mitred corner
const prof = [[[0, -1, -1], [0, 1, -1], [0, 1, 1], [0, -1, 1]]];
const L = S.sweep(prof, [[0, 0, 0], [10, 0, 0], [10, 10, 0]], false);
assert.ok(L && M.isClosed(L), "sweep closed"); near(M.volume(L), 4 * 20, 1e-6);
// round a closed square path (a frame): volume = profile area x centre-line length
const frame = S.sweep([[[ -1, -11, -1], [1, -11, -1], [1, -11, 1], [-1, -11, 1]].map(p => p)], [[-10, -10, 0], [10, -10, 0], [10, 10, 0], [-10, 10, 0]], true);
assert.ok(frame && M.isClosed(frame), "frame closed");
// a circle swept along a straight line: a cylinder
const circ = []; for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; circ.push([0, Math.cos(a), Math.sin(a)]); }
const cyl = S.sweep([circ], [[0, 0, 0], [5, 0, 0]], false);
assert.ok(M.isClosed(cyl)); near(M.volume(cyl), 5 * 24 / 2 * Math.sin(2 * Math.PI / 24), 1e-6);
// terrain: four contour squares at heights 0, 1, 2 (a small hill)
const tp = [];
for (const [r, z] of [[30, 0], [20, 100], [10, 200]]) for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; tp.push([r * Math.cos(a), r * Math.sin(a), z / 10]); }
const surf = S.terrain(tp);
assert.ok(surf.f.length > 30); assert.ok(surf.f.every((f, i) => M.faceNormal(surf, i)[2] > 0), "surface looks up");
const solid = S.terrain(tp, { base: 5 });
assert.ok(M.isClosed(solid), "site model closed"); assert.ok(M.volume(solid) > 0);
// delaunay: a grid of 100 points: 2 * 81 triangles
const g = []; for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) g.push([i + Math.sin(i * 7 + j) * 1e-3, j]);
assert.equal(S.delaunay(g).length, 162);
// a face from a flat closed curve; none from a twisted one
const fc = S.faceFrom(pts); assert.equal(fc.f.length, 1); assert.ok(M.faceNormal(fc, 0)[2] > 0.99);
assert.equal(S.faceFrom([[0, 0, 0], [1, 0, 0], [1, 1, 1], [0, 1, 0]]), null);
// welds: three pieces, one of them reversed, into a closed square
const w = S.weld([[[0, 0, 0], [10, 0, 0]], [[10, 10, 0], [10, 0, 0]], [[10, 10, 0], [0, 10, 0], [0, 0, 0]]]);
assert.ok(w && w.closed); assert.equal(w.pts.length, 4);
assert.equal(S.weld([[[0, 0, 0], [1, 0, 0]], [[5, 5, 0], [6, 5, 0]]]), null);
console.log("shape: all good");
// ---- ground surface tools ----
{
  const g = S.grid(1000, 800, 100);
  assert.equal(g.f.length, 10 * 8 * 2); assert.ok(g.f.every((f, i) => M.faceNormal(g, i)[2] > 0.99));
  near(S.heightAt(g, 123, -45), 0); assert.equal(S.heightAt(g, 2000, 0), null);
  const hill = S.sculpt(g, 0, 0, 300, 150);
  near(S.heightAt(hill, 0, 0), 150); near(S.heightAt(hill, 400, 0), 0);
  // a road laid on the hill follows it
  const road = S.drape([[-450, 0, 0], [450, 0, 0]], false, hill, 25, 0);
  assert.ok(road.length > 30); near(Math.max(...road.map(p => p[2])), 150, 1);
  // a 200 x 200 footprint stamped at 100 on the hill: flat there
  const st = S.stamp(hill, [[-100, -100], [100, -100], [100, 100], [-100, 100]], 100, 100, 50);
  near(S.heightAt(st, 0, 0), 100, 1e-6); near(S.heightAt(st, 50, -60), 100, 1e-6); near(S.heightAt(st, -480, 380), 0, 1);
  const st2 = S.stamp(hill, [[-100, -100], [100, -100], [100, 100], [-100, 100]], 100, 100, 50, 50);
  assert.ok(M.isClosed(st2), "stamped site model closed");
  // finer triangles where asked; the surface stays whole (no new open edges inside)
  const fine = S.subdivide(g, [0, 1, 2]);
  assert.equal(fine.f.length, g.f.length - 3 + 12);
  assert.equal(M.openEdges(fine).length, M.openEdges(g).length + 3, "three outer edges split in two");
  // the diagonal of a cell turned
  const fl = S.flipEdge(g, 0, 12);
  assert.ok(fl); assert.notDeepEqual(fl.f[0], g.f[0]); near(S.heightAt(fl, 10, 10), 0);
}
console.log("shape (ground): all good");
