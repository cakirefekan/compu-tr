// node bim/tests/dim-constraints.test.mjs: dimensions as constraints (p2a-spec.md §5.3, behaviour-map §20): a lock
// holds when one referenced wall moves (the other follows); EQ spaces the references evenly at once and keeps them so;
// a change no free element can satisfy is refused with nothing changed (a pinned element, contradicting constraints);
// a dimension holding a constraint is deleted only with Unconstrain; an alignment locked by the align tool holds.
import { test, done, assert, near, M, evaluate } from "./lib.mjs";
const A = await import("../public/app/annot/model.js");
const X = await import("../public/app/modify.js");
const VM = M.VM;
const RENDER = await import("../public/app/views/render.js");
const code = (fn) => { try { fn(); } catch (e) { return e.code; } return null; };
const C = (el) => ({ el, kind: "center" });
function row(xs = [0, 300, 600, 1000]) {
  let p = M.createProject({ guid: "g", date: new Date(0) }), id; const l0 = M.levels(p)[0].id, walls = [];
  for (const x of xs) { [p, id] = M.addWall(p, { a: [x, 0], b: [x, 400], level: l0 }); walls.push(id); }
  return { p, l0, walls, view: VM.views(p).find(v => v.kind === "plan" && v.level === l0).id };
}
const xOf = (p, id) => M.element(p, id).geom.a[0];

test("a lock holds: the other wall follows a moved one", () => {
  let { p, walls, view } = row(), d;
  [p, d] = A.addDimension(p, evaluate(p), { view, kind: "aligned", refs: [C(walls[0]), C(walls[1]), C(walls[2])], at: [300, 500] });
  p = A.setLock(p, evaluate(p), d, 0, true);
  assert.deepEqual(M.element(p, d).geom.locks, [true, false]);
  assert.equal(p.constraints.filter(c => c.dim === d && c.kind === "lock").length, 1, "the lock is a constraint of the project");
  p = M.move(p, [walls[0]], [-100, 0]);
  assert.equal(xOf(p, walls[0]), -100); assert.equal(xOf(p, walls[1]), 200, "it followed"); assert.equal(xOf(p, walls[2]), 600, "the unlocked segment's wall stays");
  // moving the other one carries the first along
  p = M.move(p, [walls[1]], [50, 0]); assert.equal(xOf(p, walls[0]), -50);
  // the modify tools end through the same hook
  p = X.offset(p, evaluate(p), { ids: [walls[1]], dist: 30, side: [400, 200] })[0];
  near(xOf(p, walls[0]) + 300, xOf(p, walls[1]), 1e-6);
  p = A.setLock(p, evaluate(p), d, 0, false); assert.deepEqual(M.element(p, d).geom.locks, [false, false]); assert.equal(p.constraints.length, 0);
});
test("EQ spaces the references at once and keeps them evenly spaced", () => {
  let { p, walls, view } = row(), d;
  [p, d] = A.addDimension(p, evaluate(p), { view, kind: "aligned", refs: walls.map(C), at: [500, 500] });
  p = A.setEq(p, evaluate(p), d, true);
  assert.equal(M.element(p, d).geom.eq, true);
  assert.deepEqual(A.dimValues(p, evaluate(p), d).map(v => Math.round(v * 100) / 100), [333.33, 333.33, 333.33]);
  assert.equal(xOf(p, walls[0]), 0); assert.equal(xOf(p, walls[3]), 1000, "the ends stay");
  // the last wall moved: the inner ones are spaced again between the first and the last
  p = M.move(p, [walls[3]], [200, 0]);
  assert.deepEqual(A.dimValues(p, evaluate(p), d).map(v => Math.round(v * 100) / 100), [400, 400, 400]);
  // an inner wall moved: the string moves with it
  p = M.move(p, [walls[1]], [50, 0]);
  assert.deepEqual(A.dimValues(p, evaluate(p), d).map(v => Math.round(v * 100) / 100), [400, 400, 400]); assert.equal(xOf(p, walls[1]), 450);
  // the dimension draws "EQ"
  const R = await_render();
  assert.ok(R.drawing(p, evaluate(p), view, {}).items.some(it => it.el === d && it.text && it.text.lines[0] === "EQ"));
  let { p: two, walls: w2, view: v2 } = row([0, 100]), d2;
  [two, d2] = A.addDimension(two, evaluate(two), { view: v2, kind: "aligned", refs: w2.map(C), at: [50, 500] });
  assert.equal(code(() => A.setEq(two, evaluate(two), d2, true)), "EQ_REFS");
  p = A.setEq(p, evaluate(p), d, false); assert.ok(!p.constraints.some(c => c.kind === "eq"));
});
test("CONSTRAINT_CONFLICT: refused, nothing changes", () => {
  let { p, walls, view } = row(), d;
  [p, d] = A.addDimension(p, evaluate(p), { view, kind: "aligned", refs: [C(walls[0]), C(walls[1])], at: [150, 500] });
  p = A.setLock(p, evaluate(p), d, 0, true);
  // the wall that would follow is pinned
  const pinned = X.pin(p, [walls[1]]);
  assert.equal(code(() => M.move(pinned, [walls[0]], [-10, 0])), "CONSTRAINT_CONFLICT");
  // both referenced walls moved by different amounts at once
  assert.equal(code(() => M.move(p, [walls[0], walls[1]], [10, 0])), null, "moved together the lock holds");
  // two constraints that contradict each other: locked at 300, and a second lock of the same pair at 200
  let q = A.addConstraintTo(p, { kind: "lock", refs: [C(walls[0]), C(walls[1])], view, value: 200 });
  assert.equal(code(() => M.move(q, [walls[0]], [-10, 0])), "CONSTRAINT_CONFLICT");
  // a typed value on a locked segment
  assert.equal(code(() => A.setDimensionValue(p, evaluate(p), d, 0, 250, walls[1])), "LOCKED");
});
test("the cycle guard: a chain of locks around a loop stops", () => {
  let { p, walls, view } = row([0, 100, 200]), d1, d2;
  [p, d1] = A.addDimension(p, evaluate(p), { view, kind: "aligned", refs: [C(walls[0]), C(walls[1])], at: [50, 500] });
  [p, d2] = A.addDimension(p, evaluate(p), { view, kind: "aligned", refs: [C(walls[1]), C(walls[2])], at: [150, 500] });
  p = A.setLock(p, evaluate(p), d1, 0, true); p = A.setLock(p, evaluate(p), d2, 0, true);
  // a third lock closing the loop with a different value can never hold
  const q = A.addConstraintTo(p, { kind: "lock", refs: [C(walls[0]), C(walls[2])], view, value: 150 });
  assert.equal(code(() => M.move(q, [walls[0]], [5, 0])), "CONSTRAINT_CONFLICT");
  // consistent: the chain moves together
  p = M.move(p, [walls[0]], [5, 0]); assert.deepEqual([xOf(p, walls[0]), xOf(p, walls[1]), xOf(p, walls[2])], [5, 105, 205]);
});
test("CONSTRAINED: a dimension with a lock or EQ is deleted only with Unconstrain", () => {
  let { p, walls, view } = row(), d;
  [p, d] = A.addDimension(p, evaluate(p), { view, kind: "aligned", refs: [C(walls[0]), C(walls[1])], at: [150, 500] });
  p = A.setLock(p, evaluate(p), d, 0, true);
  assert.equal(code(() => M.remove(p, [d])), "CONSTRAINED");
  const q = M.remove(p, [d], { unconstrain: true });
  assert.equal(M.element(q, d), null); assert.equal(q.constraints.length, 0);
  // after that, nothing holds the walls (no hidden constraint, our rule)
  const r = M.move(q, [walls[0]], [-100, 0]); assert.equal(xOf(r, walls[1]), 300);
  // a referenced wall deleted takes the constraints naming it
  const s = M.remove(p, [walls[1]]); assert.equal(s.constraints.length, 0); assert.equal(M.element(s, d), null);
});
test("an alignment locked by the align tool holds", () => {
  let { p, walls, view, l0 } = row([0, 300]), gr;
  [p, gr] = M.addGrid(p, { a: [100, -100], b: [100, 600] });
  p = X.align(p, evaluate(p), { view, reference: { el: gr, kind: "grid" }, target: { el: walls[1], kind: "center" }, lock: true });
  assert.equal(xOf(p, walls[1]), 100);
  assert.ok(p.constraints.some(c => c.kind === "align"));
  p = M.move(p, [gr], [50, 0]);
  assert.equal(xOf(p, walls[1]), 150, "the wall followed its grid"); void l0;
});
test("a copied or pasted dimension shows no lock or EQ: it carries no constraint (review P5)", () => {
  let { p, walls, view } = row(), d, e;
  [p, d] = A.addDimension(p, evaluate(p), { view, kind: "aligned", refs: [C(walls[0]), C(walls[1]), C(walls[2])], at: [300, 500] });
  p = A.setLock(p, evaluate(p), d, 0, true);
  let [q, made] = M.copy(p, [d], [0, 100]);
  assert.deepEqual(M.element(q, made[0]).geom.locks, [false, false]); assert.equal(M.element(q, made[0]).geom.eq, false);
  assert.equal(q.constraints.length, 1, "the original's lock only");
  const cb = X.clip(p, [d], view), [r, got] = X.pasteAligned(p, evaluate(p), cb, { mode: "same" });
  assert.deepEqual(M.element(r, got[0]).geom.locks, [false, false]);
  // an EQ whose reference is deleted is shown no more
  ({ p, walls, view } = row());
  [p, e] = A.addDimension(p, evaluate(p), { view, kind: "aligned", refs: walls.map(C), at: [500, 700] });
  p = A.setEq(p, evaluate(p), e, true);
  p = M.remove(p, [walls[3]], { unconstrain: true });
  assert.equal(M.element(p, e).geom.eq, (p.constraints || []).some(c => c.dim === e && c.kind === "eq"));
});
test("a level's elevation set as a parameter keeps a locked dimension to another level (builders' notes)", () => {
  let { p } = row([0, 500]), s, d;
  [p, s] = VM.addSection(p, { a: [-200, 200], b: [700, 200] });
  const [l0, l1] = M.levels(p).map(l => l.id);
  [p, d] = A.addDimension(p, evaluate(p), { view: s, kind: "aligned", refs: [{ el: l0, kind: "level" }, { el: l1, kind: "level" }], at: [-100, 150] });
  p = A.setLock(p, evaluate(p), d, 0, true);
  const q = M.setParamMoving(p, l0, "elevation", -50);
  assert.equal(M.element(q, l0).values.elevation, -50);
  assert.equal(M.element(q, l1).values.elevation, 250, "the locked 300 holds");
  assert.equal(M.element(M.setParam(p, l0, "elevation", -50), l1).values.elevation, 300, "setParam alone has no hooks");
});
done("dim-constraints.test.mjs");
function await_render() { return RENDER; }
