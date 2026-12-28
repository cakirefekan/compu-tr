// node bim/tests/sketch.test.mjs: the sketch tools' pure parts (public/app/sketch.js): a start-end-radius arc
// (through a point, or of a radius bulging toward the cursor) kept as straight pieces; a boundary from picked lines;
// Shift's horizontal / vertical constraint; and a room placed without its tag (the room's Tag parameter).
import { test, done, assert, near, M, evaluate, house } from "./lib.mjs";
const K = await import("../public/app/sketch.js");

test("arcThrough", () => {
  const r = K.arcThrough([0, 0], [0, 400], [200, 200]);
  assert.ok(r && r.points.length >= 6, "pieces of at most 15°");
  near(r.radius, 200, 1e-9, "radius"); near(r.center[0], 0, 1e-9); near(r.center[1], 200, 1e-9);
  for (const q of r.points) near(Math.hypot(q[0], q[1] - 200), 200, 1e-9, "on the circle");
  assert.deepEqual(r.points.at(-1), [0, 400], "ends exactly on its end");
  assert.ok(r.points.every(q => q[0] >= -1e-9), "on the side of the third point");
  near(Math.abs(r.sweep), 180, 1e-9, "a half circle");
  // the other side, and a point that makes the long way round
  assert.ok(K.arcThrough([0, 0], [0, 400], [-100, 200]).points.every(q => q[0] <= 1e-9));
  const big = K.arcThrough([0, 0], [100, 0], [50, -300]);
  assert.ok(Math.abs(big.sweep) > 180, "through a far point: the long arc");
  assert.equal(K.arcThrough([0, 0], [100, 0], [50, 0]), null, "three points on a line: no arc");
});
test("arcByRadius", () => {
  const r = K.arcByRadius([0, 0], [400, 0], 250, [200, 100]);
  near(r.radius, 250, 1e-9);
  near(Math.max(...r.points.map(q => q[1])), 100, 1e-9, "sagitta 250 - 150 toward the cursor");
  assert.ok(Math.abs(r.sweep) < 180, "the shorter arc");
  assert.ok(K.arcByRadius([0, 0], [400, 0], 250, [200, -50]).points.every(q => q[1] <= 1e-9), "bulges toward the cursor's side");
  assert.equal(K.arcByRadius([0, 0], [400, 0], 150, [0, 1]), null, "a radius under half the chord");
});
test("loopFromLines", () => {
  // grids A x = 0, 1 y = 0, B x = 1000, 2 y = 600, picked in that order (each meets the next)
  const loop = K.loopFromLines([[[0, -100], [0, 700]], [[-100, 0], [1100, 0]], [[1000, -100], [1000, 700]], [[-100, 600], [1100, 600]]]);
  assert.deepEqual(loop, [[0, 600], [0, 0], [1000, 0], [1000, 600]]);
  assert.equal(K.loopFromLines([[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, 0], [1, 0]]]), null, "two parallel lines in a row");
  assert.equal(K.loopFromLines([[[0, 0], [0, 1]], [[0, 0], [1, 0]]]), null, "fewer than three");
});
test("constrainOrtho", () => {
  assert.deepEqual(K.constrainOrtho([300, 40], [0, 0]), [300, 0]);
  assert.deepEqual(K.constrainOrtho([30, -400], [0, 0]), [0, -400]);
  assert.deepEqual(K.constrainOrtho([5, 5], null), [5, 5]);
});
test("room tag", () => {
  // P2a: a room's tag is an element in a view (p2a-spec.md §2.6); the room tool's "tag on placement" adds one
  const VM = M.VM;
  let { p, l0 } = house(), a, b, tag;
  [p, a] = M.addRoom(p, { point: [250, 200], level: l0 });
  [p, b] = M.addRoom(p, { point: [100, 100], level: l0 });
  const plan = VM.views(p).find(v => v.kind === "plan" && v.level === l0).id;
  [p, tag] = VM.placeTag(p, { view: plan, host: a, at: [250, 200] });
  assert.equal(VM.tagsOf(p, a).length, 1, "tagged on placement");
  assert.equal(VM.tagsOf(p, b).length, 0, "placed without its tag");
  [p] = VM.placeTag(p, { view: plan, host: b });
  assert.equal(VM.tagsOf(p, b).length, 1, "the tag added afterwards");
  assert.equal(M.remove(p, [a]).elements.some(e => e.id === tag), false, "a tag goes with its room");
});
done("sketch.test.mjs");
