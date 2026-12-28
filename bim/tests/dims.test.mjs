// node bim/tests/dims.test.mjs: dimensions (p2a-spec.md §5.3, behaviour-map §20): aligned, linear, angular, radial and
// diameter values; a typed value moves the selected referenced element only; LOCKED, NOT_REFERENCED; witness lines
// added, removed and moved; dimension types (ticks, units, digits) and how a dimension draws; in a section.
import { test, done, assert, near, M, evaluate, house } from "./lib.mjs";
const A = await import("../public/app/annot/model.js");
const R = await import("../public/app/views/render.js");
const VM = M.VM;
const code = (fn) => { try { fn(); } catch (e) { return e.code; } return null; };
const planOf = (p, l) => VM.views(p).find(v => v.kind === "plan" && v.level === l && !v.primary).id;
const C = (el) => ({ el, kind: "center" });
// walls standing in a row, centre lines at x = xs, 4 m long
export function row(xs = [0, 300, 600, 1000]) {
  let p = M.createProject({ guid: "g", date: new Date(0) }), id; const l0 = M.levels(p)[0].id, walls = [];
  for (const x of xs) { [p, id] = M.addWall(p, { a: [x, 0], b: [x, 400], level: l0 }); walls.push(id); }
  return { p, l0, walls, view: planOf(p, l0) };
}
const dimType = (p, name) => p.families.find(f => f.libraryId === "sys.dimension").types.find(x => x.name === name).id;

test("aligned and linear values", () => {
  let { p, walls, view } = row(), d, e;
  [p, d] = A.addDimension(p, evaluate(p), { view, kind: "aligned", refs: [C(walls[0]), C(walls[1]), C(walls[3])], at: [500, 500] });
  assert.deepEqual(A.dimValues(p, evaluate(p), d).map(Math.round), [300, 700]);
  // the faces of a wall: its thickness
  [p, e] = A.addDimension(p, evaluate(p), { view, kind: "aligned", refs: [{ el: walls[1], kind: "face", side: "ext" }, { el: walls[1], kind: "face", side: "int" }], at: [300, 450] });
  near(A.dimValues(p, evaluate(p), e)[0], 19, 1e-6);
  // references sorted along the dimension whatever the click order
  const [q, f] = A.addDimension(p, evaluate(p), { view, kind: "aligned", refs: [C(walls[3]), C(walls[0])], at: [0, 600] });
  assert.equal(M.element(q, f).geom.refs[0].el, walls[0]);
  // linear: column centres, measured horizontally and vertically
  [p] = M.loadFamily(p, "column.rect"); let c1, c2;
  const ct = p.families.find(x => x.libraryId === "column.rect").types[0].id;
  [p, c1] = M.addColumn(p, { type: ct, at: [100, 100] }); [p, c2] = M.addColumn(p, { type: ct, at: [400, 300] });
  let h, v;
  [p, h] = A.addDimension(p, evaluate(p), { view, kind: "linear", refs: [C(c1), C(c2)], at: [250, -100], axis: "h" });
  [p, v] = A.addDimension(p, evaluate(p), { view, kind: "linear", refs: [C(c1), C(c2)], at: [600, 200], axis: "v" });
  assert.deepEqual(A.dimValues(p, evaluate(p), h).map(Math.round), [300]); assert.deepEqual(A.dimValues(p, evaluate(p), v).map(Math.round), [200]);
  // aligned between the two points: the straight distance
  const [q2, al] = A.addDimension(p, evaluate(p), { view, kind: "aligned", refs: [C(c1), C(c2)], at: [0, 400] });
  near(A.dimValues(q2, evaluate(q2), al)[0], Math.hypot(300, 200), 1e-6);
  assert.equal(code(() => A.addDimension(p, evaluate(p), { view, kind: "aligned", refs: [C(walls[0])], at: [0, 0] })), "DIM_REFS");
  assert.equal(code(() => A.addDimension(p, evaluate(p), { view, kind: "aligned", refs: [C(walls[0]), C(walls[0])], at: [0, 0] })), "DIM_ZERO");
});
test("angular, radial and diameter values", () => {
  let { p, view, l0 } = row([0]), w2, a, rc, dl, r1, r2, d1;
  [p, w2] = M.addWall(p, { a: [0, 0], b: [400, 400], level: l0 });
  const w1 = M.elementsOf(p, "wall")[0].id;
  [p, a] = A.addDimension(p, evaluate(p), { view, kind: "angular", refs: [{ el: w1, kind: "axis" }, { el: w2, kind: "axis" }], at: [60, 150] });
  near(A.dimValues(p, evaluate(p), a)[0], 45, 1e-6);
  assert.equal(code(() => A.addDimension(p, evaluate(p), { view, kind: "angular", refs: [{ el: w1, kind: "axis" }, { el: w1, kind: "face", side: "ext" }], at: [60, 150] })), "NOT_PARALLEL");
  // a round column and a circle drawn as a detail line give arcs
  [p] = M.loadFamily(p, "column.round");
  [p, rc] = M.addColumn(p, { type: p.families.find(x => x.libraryId === "column.round").types[0].id, at: [800, 200] });
  [p, dl] = A.addDetailLine(p, { view, c: [1200, 200], r: 75 });
  [p, r1] = A.addDimension(p, evaluate(p), { view, kind: "radial", refs: [{ el: rc, kind: "arc" }], at: [900, 300] });
  [p, d1] = A.addDimension(p, evaluate(p), { view, kind: "diameter", refs: [{ el: dl, kind: "arc" }], at: [1300, 300] });
  [p, r2] = A.addDimension(p, evaluate(p), { view, kind: "radial", refs: [{ el: dl, kind: "arc" }], at: [1100, 100] });
  near(A.dimValues(p, evaluate(p), r1)[0], 15, 1e-6); near(A.dimValues(p, evaluate(p), d1)[0], 150, 1e-6); near(A.dimValues(p, evaluate(p), r2)[0], 75, 1e-6);
  assert.equal(code(() => A.addDimension(p, evaluate(p), { view, kind: "radial", refs: [{ el: w1, kind: "axis" }], at: [0, 0] })), "DIM_ARC");
  // the IFC of a round column is its 32-sided outline
  assert.equal(evaluate(p).geom(rc).plan.outline.length, 32);
});
test("setDimensionValue moves the selected referenced element only", () => {
  let { p, walls, view } = row(), d;
  [p, d] = A.addDimension(p, evaluate(p), { view, kind: "aligned", refs: [C(walls[0]), C(walls[1]), C(walls[2])], at: [300, 500] });
  p = A.setDimensionValue(p, evaluate(p), d, 0, 250, walls[1]);
  assert.deepEqual(M.element(p, walls[1]).geom.a, [250, 0]); assert.deepEqual(M.element(p, walls[0]).geom.a, [0, 0]); assert.deepEqual(M.element(p, walls[2]).geom.a, [600, 0]);
  assert.deepEqual(A.dimValues(p, evaluate(p), d).map(Math.round), [250, 350]);
  // the first reference selected: it moves the other way
  p = A.setDimensionValue(p, evaluate(p), d, 0, 200, walls[0]);
  assert.deepEqual(M.element(p, walls[0]).geom.a, [50, 0]);
  assert.equal(code(() => A.setDimensionValue(p, evaluate(p), d, 0, 300, walls[2])), "NOT_REFERENCED");
  p = A.setLock(p, evaluate(p), d, 1, true);
  assert.equal(code(() => A.setDimensionValue(p, evaluate(p), d, 1, 300, walls[2])), "LOCKED");
  assert.equal(code(() => A.setDimensionValue(p, evaluate(p), d, 0, -3, walls[1])), "RANGE");
});
test("witness lines added, removed and moved", () => {
  let { p, walls, view } = row(), d;
  [p, d] = A.addDimension(p, evaluate(p), { view, kind: "aligned", refs: [C(walls[0]), C(walls[3])], at: [300, 500] });
  p = A.addWitness(p, evaluate(p), d, C(walls[1]));
  assert.deepEqual(M.element(p, d).geom.refs.map(r => r.el), [walls[0], walls[1], walls[3]], "in its place along the string");
  assert.deepEqual(A.dimValues(p, evaluate(p), d).map(Math.round), [300, 700]);
  assert.equal(code(() => A.addWitness(p, evaluate(p), d, C(walls[1]))), "REF_TAKEN");
  p = A.moveWitness(p, evaluate(p), d, 1, C(walls[2]));
  assert.deepEqual(A.dimValues(p, evaluate(p), d).map(Math.round), [600, 400]);
  p = A.moveWitness(p, evaluate(p), d, 0, { el: walls[0], kind: "face", side: "int" });
  near(A.dimValues(p, evaluate(p), d)[0], 600 - 9.5, 1e-6);
  p = A.removeWitness(p, d, 1); assert.deepEqual(A.dimValues(p, evaluate(p), d).map(Math.round), [991]);
  p = A.removeWitness(p, d, 0); assert.equal(M.element(p, d), null, "a dimension left with one reference goes");
  // a referenced wall deleted: its witness line goes with it
  let { p: q, walls: w2, view: v2 } = row(), e;
  [q, e] = A.addDimension(q, evaluate(q), { view: v2, kind: "aligned", refs: [C(w2[0]), C(w2[1]), C(w2[2])], at: [300, 500] });
  q = M.remove(q, [w2[1]]); assert.deepEqual(M.element(q, e).geom.refs.map(r => r.el), [w2[0], w2[2]]);
  q = M.remove(q, [w2[2]]); assert.equal(M.element(q, e), null);
});
test("dimension types: ticks, units and digits, duplicated and changed", () => {
  let { p, walls, view } = row(), d, dup;
  const slash = dimType(p, "type.dim.slash"), arrow = dimType(p, "type.dim.arrow");
  [p, d] = A.addDimension(p, evaluate(p), { view, kind: "aligned", refs: [C(walls[0]), C(walls[1])], at: [150, 500], type: slash });
  const txt = (q) => R.drawing(q, evaluate(q), view, { lang: "en" }).items.filter(it => it.el === d && it.text).map(it => it.text.lines[0]);
  assert.deepEqual(txt(p), ["3"], "project units (m), no decimals");
  assert.ok(R.drawing(p, evaluate(p), view, {}).items.some(it => it.el === d && it.cls === "tick"));
  p = M.changeType(p, d, arrow);
  assert.deepEqual(txt(p), ["300"]);
  assert.ok(R.drawing(p, evaluate(p), view, {}).items.some(it => it.el === d && it.cls === "arrow"));
  [p, dup] = M.duplicateType(p, slash, "mm, 2 decimals"); p = M.setTypeParam(p, dup, "unit", "mm"); p = M.setTypeParam(p, dup, "tick", "dot"); p = M.setTypeParam(p, dup, "textSize", 3.5);
  p = M.changeType(p, d, dup);
  assert.deepEqual(txt(p), ["3000"]);
  const it = R.drawing(p, evaluate(p), view, {}).items.find(x => x.el === d && x.text);
  assert.equal(it.text.size, 3.5);
  assert.equal(code(() => M.setTypeParam(p, dup, "weight", 9)), "RANGE");
  // a witness line for every reference, the extension past the dimension line from the type
  assert.equal(R.drawing(p, evaluate(p), view, {}).items.filter(x => x.el === d && x.cls === "witness").length, 2);
});
test("a dimension in a section: levels and the walls the line crosses", () => {
  let { p, walls } = row([0, 500]), s, d;
  [p, s] = VM.addSection(p, { a: [-200, 200], b: [700, 200] });
  const ev = evaluate(p), [l0, l1] = M.levels(p).map(l => l.id);
  [p, d] = A.addDimension(p, ev, { view: s, kind: "aligned", refs: [{ el: l0, kind: "level" }, { el: l1, kind: "level" }], at: [-100, 150] });
  near(A.dimValues(p, evaluate(p), d)[0], 300, 1e-6);
  let w; [p, w] = A.addDimension(p, evaluate(p), { view: s, kind: "aligned", refs: [{ el: walls[0], kind: "face", side: "ext" }, { el: walls[1], kind: "face", side: "ext" }], at: [250, 350] });
  near(A.dimValues(p, evaluate(p), w)[0], 500, 1e-6);
  // a level's elevation typed through its dimension
  p = A.setDimensionValue(p, evaluate(p), d, 0, 320, l1);
  assert.equal(M.element(p, l1).values.elevation, 320);
});
done("dims.test.mjs");
