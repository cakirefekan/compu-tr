// node 3d/tests/draw.test.mjs: drawing on faces, windows and doors pushed through a wall
import * as M from "../public/core/mesh.js";
import { splitFace, punchThrough, boolean } from "../public/core/boolean.js";
import assert from "node:assert/strict";
const near = (a, b, e = 1e-3) => assert.ok(Math.abs(a - b) < e, a + " != " + b);
// a wall 400 x 20 x 280 (cm), its front face looks to -y
const wall = M.box(400, 20, 280);
const front = wall.f.findIndex((_, i) => M.faceNormal(wall, i)[1] < -0.9);
// a window 120 x 120, 90 cm above the floor: a face with a hole, and a face in it
const win = [[-60, -10, 90], [60, -10, 90], [60, -10, 210], [-60, -10, 210]];
let r = await splitFace(wall, front, win);
assert.equal(r.inside.length, 1); assert.equal(r.mesh.f[front].length, 2, "front face has a hole");
assert.ok(M.isClosed(r.mesh)); near(M.volume(r.mesh), 400 * 20 * 280);
// pushed in by 20: through the wall
let pushed = M.pushPull(r.mesh, r.inside[0], -20).mesh;
let open = await punchThrough(pushed, r.inside[0]);
assert.ok(open, "punched"); assert.ok(M.isClosed(open), "closed after the opening");
near(M.volume(open), 400 * 20 * 280 - 120 * 120 * 20);
assert.equal(open.f.length, 6 + 4, "6 faces + 4 reveals");
// a door 90 x 210 that touches the floor: the front face's outline changes, the bottom face gets corners
const door = [[100, -10, 0], [190, -10, 0], [190, -10, 210], [100, -10, 210]];
r = await splitFace(open, open.f.findIndex((_, i) => M.faceNormal(open, i)[1] < -0.9), door);
assert.ok(r && M.isClosed(r.mesh), "door split keeps it closed");
pushed = M.pushPull(r.mesh, r.inside[0], -20).mesh;
const both = await punchThrough(pushed, r.inside[0]);
assert.ok(both && M.isClosed(both), "door opening closed");
near(M.volume(both), 400 * 20 * 280 - 120 * 120 * 20 - 90 * 210 * 20);
// a rectangle drawn outside the face: nothing
assert.equal(await splitFace(wall, front, [[500, -10, 0], [600, -10, 0], [600, -10, 100], [500, -10, 100]]), null);
// a recess (not through): stays closed, volume smaller
r = await splitFace(wall, front, win);
const recess = M.pushPull(r.mesh, r.inside[0], -5).mesh;
assert.ok(M.isClosed(recess)); near(M.volume(recess), 400 * 20 * 280 - 120 * 120 * 5);
assert.equal(await punchThrough(recess, r.inside[0]), null);
// booleans still take the result
const u = await boolean("difference", [both, M.mapVerts(M.box(10, 40, 10), [0,1,2,3,4,5,6,7], p => M.add(p, [-150, 0, 100]))]);
assert.ok(M.isClosed(u));
// a run of walls: Escape ends it and keeps what was drawn (it is asked before a line's own way, which takes a
// point back), Backspace takes back a point and never ends the run
{
  const { readFileSync } = await import("node:fs"), src = readFileSync(new URL("../public/app/editor.js", import.meta.url), "utf8");
  const f = src.slice(src.indexOf("  function cancel() {"), src.indexOf("    if (!drag) {", src.indexOf("  function cancel() {")));
  const keep = f.indexOf('drawing.make === "wall" && drawing.pts.length > 1) { finishCurve('), back = f.indexOf("drawing.pts.pop()");
  if (keep < 0 || back < keep) throw new Error("Escape loses the walls drawn");
  const b = src.split("\n").find(l => l.includes('e.key === "Backspace"') && l.includes("drawing"));
  if (!/pts\.pop\(\)/.test(b) || /cancel\(\)/.test(b)) throw new Error("Backspace ends the run");
}
console.log("draw: all good");
