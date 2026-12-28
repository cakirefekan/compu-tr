// node 3d/tests/round.test.mjs: rounding and chamfering edges
import * as M from "../public/core/mesh.js";
import { roundEdges } from "../public/core/boolean.js";
import assert from "node:assert/strict";
const near = (a, b, e = 1e-2) => assert.ok(Math.abs(a - b) < e, a + " != " + b);
const b = M.box(100, 100, 100);       // x, y from -50 to 50, z from 0 to 100
// one top edge chamfered by 10: a triangle of 10 x 10 / 2 taken along 100
let r = await roundEdges(b, [[[-50, -50, 100], [50, -50, 100]]], 10, 1);
assert.equal(r.done, 1); assert.ok(M.isClosed(r.mesh)); near(M.volume(r.mesh), 1e6 - 50 * 100);
assert.equal(r.mesh.f.length, 7);
// rounded with radius 10: the corner outside a quarter circle (100 - 25 pi) x 100 taken
r = await roundEdges(b, [[[-50, -50, 100], [50, -50, 100]]], 10, 16);
assert.ok(M.isClosed(r.mesh)); near(M.volume(r.mesh), 1e6 - (100 - 25 * Math.PI) * 100, 20);
// all four top edges at once
const top = [[[-50, -50, 100], [50, -50, 100]], [[50, -50, 100], [50, 50, 100]], [[50, 50, 100], [-50, 50, 100]], [[-50, 50, 100], [-50, -50, 100]]];
r = await roundEdges(b, top, 10, 8);
assert.equal(r.done, 4); assert.ok(M.isClosed(r.mesh)); assert.ok(M.volume(r.mesh) < 1e6 - 4 * 2000);
// an edge that does not exist: skipped
r = await roundEdges(b, [[[0, 0, 0], [1, 1, 1]]], 10, 4);
assert.equal(r.done, 0); assert.equal(r.skipped, 1);
console.log("round: all good");
