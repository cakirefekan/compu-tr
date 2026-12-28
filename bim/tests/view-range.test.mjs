// node bim/tests/view-range.test.mjs: a plan's view range (p2a-spec.md §3.3, behaviour-map §12): absolute heights,
// RANGE_ORDER, and how each element is drawn (cut, projection, beyond), with the 2 m wall rule and the 122 cm rule for
// floors, stairs and ramps; a ceiling plan looks up.
import { test, done, assert, M, evaluate, house } from "./lib.mjs";
const VM = M.VM;
const { effective } = await import("../public/app/views/effective.js");
const { rangeOf, classify } = await import("../public/app/views/range.js");
const code = (fn) => { try { fn(); } catch (e) { return e.code; } return null; };
const planOf = (p, level, kind = "plan") => VM.views(p).find(v => v.kind === kind && v.level === level).id;

test("rangeOf: absolute heights", () => {
  let { p, l0, l1 } = house();
  const id = planOf(p, l0);
  assert.deepEqual(rangeOf(p, effective(p, id)), { top: 300, cut: 120, bottom: 0, depth: 0, up: false, z: 0 });
  p = VM.setRange(p, id, { top: { level: l1, offset: -20 }, cut: { level: null, offset: 150 }, bottom: { level: null, offset: -10 }, depth: { level: null, offset: -50 } });
  assert.deepEqual(rangeOf(p, effective(p, id)), { top: 280, cut: 150, bottom: -10, depth: -50, up: false, z: 0 });
  const up = rangeOf(p, effective(p, planOf(p, l0, "ceiling")));
  assert.equal(up.up, true); assert.equal(up.depth, 300);
});
test("RANGE_ORDER", () => {
  const { p, l0 } = house(), id = planOf(p, l0), R = VM.view(p, id).range;
  assert.equal(code(() => VM.setRange(p, id, { ...R, cut: { level: null, offset: 400 } })), "RANGE_ORDER");
  assert.equal(code(() => VM.setRange(p, id, { ...R, depth: { level: null, offset: 50 } })), "RANGE_ORDER");
  const c = planOf(p, l0, "ceiling"), RC = VM.view(p, c).range;
  assert.equal(code(() => VM.setRange(p, c, { ...RC, depth: { level: null, offset: 100 } })), "RANGE_ORDER", "a ceiling plan: depth >= top");
});
test("classify: cut, projection, beyond", () => {
  let { p, l0, walls } = house(), low, fl, below;
  [p, low] = M.addWall(p, { a: [100, 100], b: [300, 100], level: l0, values: { unconnectedHeight: 150 } });
  [p, fl] = M.addFloor(p, { loop: [[0, 0], [500, 0], [500, 400], [0, 400]], level: l0 });
  [p, below] = M.addWall(p, { a: [100, 300], b: [300, 300], level: l0, values: { baseOffset: -250, unconnectedHeight: 200 } });
  const id = planOf(p, l0), ev = evaluate(p);
  const k = (q, x) => classify(q, evaluate(q), effective(q, id), M.element(q, x));
  assert.equal(k(p, walls[0]), "cut");
  assert.equal(k(p, low), "proj", "a wall lower than 2 m through the cut plane is projection (as quoted)");
  assert.equal(k(p, fl), "proj");
  assert.equal(k(p, below), null, "below the view range");
  p = VM.setRange(p, id, { ...VM.view(p, id).range, depth: { level: null, offset: -300 } });
  assert.equal(k(p, below), "beyond", "in the view depth");
  void ev;
});
test("the 122 cm rule for floors, stairs and ramps", () => {
  let { p, l0 } = house(), f1, f2;
  [p, f1] = M.addFloor(p, { loop: [[0, 0], [100, 0], [100, 100], [0, 100]], level: l0, values: { heightOffset: -100 } });
  [p, f2] = M.addFloor(p, { loop: [[200, 0], [300, 0], [300, 100], [200, 100]], level: l0, values: { heightOffset: -130 } });
  const id = planOf(p, l0), ev = evaluate(p), eff = effective(p, id);
  assert.equal(classify(p, ev, eff, M.element(p, f1)), "proj", "within 122 cm below the bottom");
  assert.equal(classify(p, ev, eff, M.element(p, f2)), null, "further down: not drawn");
});
test("a ceiling plan looks up", () => {
  let { p, l0 } = house(), c, comp;
  [p, c] = M.addCeiling(p, { loop: [[0, 0], [500, 0], [500, 400], [0, 400]], level: l0, values: { heightOffset: 260 } });
  p = M.loadFamily(p, "component.table")[0];
  [p, comp] = M.addComponent(p, { type: p.families.find(f => f.libraryId === "component.table").types[0].id, at: [100, 100], level: l0 });
  const ev = evaluate(p), up = effective(p, planOf(p, l0, "ceiling")), down = effective(p, planOf(p, l0));
  assert.equal(classify(p, ev, up, M.element(p, c)), "proj");
  assert.equal(classify(p, ev, down, M.element(p, c)), null);
  assert.equal(classify(p, ev, up, M.element(p, comp)), null, "below the cut: not in a ceiling plan");
});
done("view-range.test.mjs");
