// node 3d/tests/boolean.test.mjs: booleans through manifold-3d
import * as M from "../public/core/mesh.js";
import { boolean, bandOutside, bandInside } from "../public/core/boolean.js";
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
// a coat's plan: round an L of a wall and a column (holes filled), 2.5 wide; inside a room, 3 wide
const area = (r) => r.reduce((s, a, i) => { const b = r[(i + 1) % r.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
const out = await bandOutside([[[0, 0], [1000, 0], [1000, 25], [0, 25]], [[0, 0], [30, 0], [30, 30], [0, 30]]], 2.5);
assert.equal(out.length, 1);
const ring = out[0].reduce((s, r) => s + area(r), 0);
// the outline's length times 2.5, and a 2.5 square for each outer corner less the inner one (mitred)
near(ring, 2 * (1000 + 30) * 2.5 + (5 - 1) * 2.5 * 2.5);
const inside = await bandInside([[0, 0], [400, 0], [400, 300], [0, 300]], 3);
near(inside.band.reduce((s, g) => s + g.reduce((a, r) => a + area(r), 0), 0), 400 * 300 - 394 * 294);
near(area(inside.inner[0][0]), 394 * 294);
console.log("boolean: all good");
