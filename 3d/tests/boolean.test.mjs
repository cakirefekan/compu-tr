// node 3d/tests/boolean.test.mjs: booleans through manifold-3d
import * as M from "../public/app/mesh.js";
import { boolean } from "../public/app/boolean.js";
import assert from "node:assert/strict";
const near = (a, b, e = 1e-4) => assert.ok(Math.abs(a - b) < e, a + " != " + b);
const move = (m, d) => M.mapVerts(m, m.v.map((_, i) => i), p => M.add(p, d));
const a = M.box(4, 4, 2), cyl = move(M.cylinder(1, 4, 32), [0, 0, -1]);
const d = await boolean("difference", [a, cyl]);
assert.ok(M.isClosed(d)); near(M.volume(d), 32 - M.volume(M.cylinder(1, 2, 32)));
// top and bottom: one face each, with a hole
const holed = d.f.filter(f => f.length === 2); assert.equal(holed.length, 2);
assert.equal(d.f.length, 2 + 4 + 32);
const u = await boolean("union", [M.box(2, 2, 2), move(M.box(2, 2, 2), [1, 0, 0])]);
near(M.volume(u), 12); assert.equal(u.f.length, 6, "union of two boxes side by side is one box: " + u.f.length);
await assert.rejects(boolean("union", [M.plane(1, 1), a]), /open/);
console.log("boolean: all good");
