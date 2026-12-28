// Places a deleted face left (mesh.js gaps, fillGaps): found, filled facing the right way, islands kept
// as holes, a flat sheet's own outline left alone, a solid's open top closed.
import assert from "node:assert/strict";
import * as M from "../public/core/mesh.js";

// a 10 x 10 sheet facing up, with a 4 x 4 place in it made of two faces
const sheet = { v: [[0,0,0],[10,0,0],[10,10,0],[0,10,0],[3,3,0],[7,3,0],[7,7,0],[3,7,0],[5,3,0],[5,7,0]],
  f: [[[0,1,2,3],[4,7,9,6,5,8]], [[4,8,9,7]], [[8,5,6,9]]] };
assert.equal(M.gaps(sheet).length, 0, "a whole sheet has no empty place (its outline is not one)");

const one = M.deleteFaces(sheet, [2]);
assert.equal(M.gaps(one).length, 1);
const f1 = M.fillGaps(one);
assert.equal(f1.filled, 1);
assert.equal(M.gaps(f1.mesh).length, 0);
assert.ok(M.faceNormal(f1.mesh, f1.mesh.f.length - 1)[2] > 0.99, "the new face faces the way the sheet does");
assert.equal(M.faceArea(f1.mesh, f1.mesh.f.length - 1), 8);

const two = M.deleteFaces(sheet, [1, 2]);
assert.equal(M.gaps(two).length, 1, "two deleted faces side by side leave one place");
assert.equal(M.faceArea(M.fillGaps(two).mesh, 1), 16);

// a ring deleted round a face left in the middle: the island is a hole of the new face
const isl = { v: [[0,0,0],[10,0,0],[10,10,0],[0,10,0],[2,2,0],[8,2,0],[8,8,0],[2,8,0],[4,4,0],[6,4,0],[6,6,0],[4,6,0]],
  f: [[[0,1,2,3],[4,7,6,5]], [[4,5,6,7],[8,11,10,9]], [[8,9,10,11]]] };
const ring = M.deleteFaces(isl, [1]), g = M.gaps(ring);
assert.equal(g.length, 1);
assert.equal(g[0].holes.length, 1);
assert.equal(M.faceArea(M.fillGaps(ring).mesh, 2), 32);

// a sheet facing down: the same
const down = { v: one.v, f: one.f.map(face => face.map(l => l.slice().reverse())) };
const fd = M.fillGaps(down);
assert.equal(fd.filled, 1);
assert.ok(M.faceNormal(fd.mesh, fd.mesh.f.length - 1)[2] < -0.99);

// a box with its top taken away: one place, closed again into a solid
const box = M.box(10, 10, 10), top = box.f.findIndex((_, i) => M.faceNormal(box, i)[2] > 0.9);
const open = M.deleteFaces(box, [top]);
assert.equal(M.gaps(open).length, 1);
assert.ok(M.isClosed(M.fillGaps(open).mesh));

// want() picks which places are filled
const twoHoles = M.deleteFaces({ v: [...sheet.v, [8,8,0],[9,8,0],[9,9,0],[8,9,0]], f: [[[0,1,2,3],[4,7,9,6,5,8],[10,13,12,11]], [[4,8,9,7]], [[8,5,6,9]], [[10,11,12,13]]] }, [2, 3]);
assert.equal(M.gaps(twoHoles).length, 2);
assert.equal(M.fillGaps(twoHoles, (x) => x.loop.includes(10)).filled, 1);

console.log("gaps: all good");
