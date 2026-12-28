// node bim/tests/review.test.mjs: what two independent reviews of P1 found, kept fixed. Formulas may not use worked-out
// values (DERIVED); numbers print without exponents and read back; unreadable formulas are reported, never silently
// skipped, also in an opened file; values are range-checked (sizes positive, roof slopes in [0°, 90°)); unit words
// are not parameter names; a roof's edges are set one by one (gable, shed); placed shapes are changed (reshape);
// IFC property names do not depend on the export language.
import { test, done, assert, near, M, evaluate, house, example, typeNamed, familyOfCategory } from "./lib.mjs";
const F = await import("../public/app/formula.js");
const PF = await import("../public/app/project-file.js");
const { ifc } = await import("../public/app/ifc.js");

const doorFam = (p) => p.families.find(f => f.libraryId === "door.single");
const code = (fn) => { try { fn(); } catch (e) { return e.code; } return null; };

test("a formula may not use a worked-out value", () => {
  const p = house().p, f = doorFam(p);
  assert.equal(code(() => M.setFormula(p, f.id, "sillHeight", "headHeight - 200 cm")), "DERIVED");
  const q = M.addParamDef(p, f.id, { name: "HH", kind: "length" });
  assert.equal(code(() => M.setFormula(q, f.id, "HH", "headHeight * 1")), "DERIVED");
  assert.equal(code(() => M.setFormula(q, f.id, "HH", "Lento yüksekliği * 1")), "DERIVED");
  M.setFormula(q, f.id, "HH", "height * 1");               // a stored value is fine
});
test("numbers print without an exponent and read back", () => {
  for (const [x, s] of [[1e-7, "0.0000001"], [2.5, "2.5"], [1e23, "99999999999999991611392"]]) { assert.equal(F.fmtNum(x), s); near(Number(s), x, Math.abs(x) * 1e-12); }
  const { p } = house(), f = doorFam(p), ty = f.types[0].id;
  const q = M.setFormula(p, f.id, "width", "1 m + 0.0000001 cm");
  const d = M.defOf(M.family(q, f.id), "width");
  assert.ok(!/e/i.test(d.formula), d.formula);
  near(M.typeValuesOf(q, ty).width, 100, 1e-6);
  assert.deepEqual(F.compile(d.formula, { names: new Map([["width", "width"]]) }).canonical, d.formula);
});
test("an unreadable formula in an opened file is refused; one in memory is reported", () => {
  const { p } = house(), f = doorFam(p);
  const bad = { ...p, families: p.families.map(x => (x.id === f.id ? { ...x, params: x.params.map(d => (d.key === "width" ? { ...d, formula: "1e-7 cm" } : d)) } : x)) };
  assert.equal(code(() => PF.fromJSON(PF.toJSON(bad))), "INVALID");
  const derived = { ...p, families: p.families.map(x => (x.id === f.id ? { ...x, params: x.params.map(d => (d.key === "sillHeight" ? { ...d, formula: "headHeight - 200 cm" } : d)) } : x)) };
  assert.equal(code(() => PF.fromJSON(PF.toJSON(derived))), "INVALID");
  // in memory (not through the model): the parameter keeps its value and carries an issue
  let [q, w] = [bad, null]; const wall = M.elementsOf(q, "wall")[0].id;
  [q, w] = M.addDoor(q, { type: f.types[0].id, host: wall, t: 200 });
  assert.ok(evaluate(q).issuesOf(w).some(i => i.key === "issue.FORMULA_BAD"));
  PF.fromJSON(PF.toJSON(p));                                // a good file still opens
});
test("values are range-checked", () => {
  const { p, walls } = house(), f = doorFam(p), ty = f.types[0].id;
  assert.equal(code(() => M.setTypeParam(p, ty, "width", -10)), "RANGE");
  assert.equal(code(() => M.setTypeParam(p, ty, "width", 0)), "RANGE");
  M.setTypeParam(p, ty, "frameWidth", 0);
  let [q, r] = M.addRoof(p, { edges: M.edgesFromLoop([[0, 0], [500, 0], [500, 400], [0, 400]], { slope: 30 }) });
  assert.equal(code(() => M.setParam(q, r, "slope", 90)), "RANGE");
  assert.equal(code(() => M.setParam(q, r, "slope", -30)), "RANGE");
  assert.equal(code(() => M.addRoof(p, { edges: M.edgesFromLoop([[0, 0], [500, 0], [500, 400], [0, 400]], { slope: 90 }) })), "RANGE");
  const col = M.loadFamily(p, "column.rect");
  assert.equal(code(() => M.setTypeParam(col[0], M.family(col[0], col[1]).types[0].id, "width", -30)), "RANGE");
  // a formula that gives a size out of range: the default and an error
  const s = M.setFormula(p, f.id, "width", "height - 300 cm");
  const [s2, d] = M.addDoor(M.setFormula(s, f.id, "width", null), { type: ty, host: walls[0], t: 200 });
  const s3 = M.setFormula(s2, f.id, "width", "height - 300 cm"), ev = evaluate(s3);
  assert.ok(ev.issuesOf(d).some(i => i.key === "issue.FORMULA_RANGE"));
  assert.equal(ev.values(d).width, 90);
  // an opened file with a negative width is refused
  const neg = { ...p, families: p.families.map(x => (x.id === f.id ? { ...x, types: x.types.map((t, i) => (i ? t : { ...t, values: { ...t.values, width: -10 } })) } : x)) };
  assert.equal(code(() => PF.fromJSON(PF.toJSON(neg))), "INVALID");
});
test("unit words are not parameter names", () => {
  const { p } = house(), f = doorFam(p);
  for (const n of ["m", "cm", "mm", "deg", "CM"]) assert.equal(M.paramNameProblem(f, n), "NAME_INVALID", n);
  assert.equal(M.paramNameProblem(f, "mx"), null);
});
test("a roof's edges set one by one: gable and shed", () => {
  const { p } = house();
  let [q, r] = M.addRoof(p, { edges: M.edgesFromLoop([[0, 0], [500, 0], [500, 400], [0, 400]], { slope: 30, overhang: 40 }) });
  assert.equal(evaluate(q).geom(r).roof.form, "hip");
  q = M.setRoofEdge(q, r, 1, { definesSlope: false }); q = M.setRoofEdge(q, r, 3, { definesSlope: false });
  assert.equal(evaluate(q).geom(r).roof.form, "gable");
  q = M.setRoofEdge(q, r, 2, { definesSlope: false });
  assert.equal(evaluate(q).geom(r).roof.form, "shed");
  q = M.setRoofEdge(q, r, 0, { slope: 20, overhang: 0 });
  assert.equal(M.element(q, r).values.slope, 20);
  assert.equal(M.element(q, r).geom.edges[0].overhang, 0);
  assert.equal(code(() => M.setRoofEdge(q, r, 0, { slope: 95 })), "RANGE");
  assert.equal(code(() => M.setRoofEdge(q, r, 9, { slope: 5 })), "NO_EDGE");
});
test("placed shapes change: wall ends, a floor's boundary, a railing's path, a roof's corners", () => {
  let { p, walls } = house(), id;
  const [q0, d] = M.addDoor(p, { type: doorFam(p).types[0].id, host: walls[0], t: 400 });
  // a shorter wall keeps its door on it
  let q = M.reshape(q0, walls[0], { b: [300, 0] });
  assert.deepEqual(M.element(q, walls[0]).geom.b, [300, 0]);
  assert.ok(M.element(q, d).geom.t <= 300 - M.valuesOf(q, M.element(q, d)).width / 2 + 1e-9);
  assert.equal(code(() => M.reshape(q0, walls[0], { b: [50, 0] })), "WALL_TOO_SHORT");
  [q, id] = M.addFloor(p, { loop: [[0, 0], [500, 0], [500, 400], [0, 400]] });
  q = M.reshape(q, id, { loop: [[0, 0], [600, 0], [600, 400], [300, 500], [0, 400]] });
  assert.equal(M.element(q, id).geom.loop.length, 5);
  assert.equal(code(() => M.reshape(q, id, { loop: [[0, 0], [100, 100], [100, 0], [0, 100]] })), "SKETCH_CROSS");
  [q, id] = M.addRailing(p, { path: [[0, 0], [100, 0]] });
  q = M.reshape(q, id, { path: [[0, 0], [100, 0], [100, 100]] });
  assert.equal(M.element(q, id).geom.path.length, 3);
  [q, id] = M.addRoof(p, { edges: M.edgesFromLoop([[0, 0], [500, 0], [500, 400], [0, 400]], { slope: 30, overhang: 40 }) });
  q = M.setRoofEdge(q, id, 1, { definesSlope: false });
  q = M.reshape(q, id, { loop: [[0, 0], [600, 0], [600, 400], [0, 400]] });
  assert.equal(M.element(q, id).geom.edges[1].definesSlope, false);   // the edges keep their settings
  near(M.element(q, id).geom.edges[0].b[0], 600);
});
test("IFC property names are the same in both languages", () => {
  const { p } = example(), ev = evaluate(p);
  const names = (lang) => [...ifc(p, ev, { lang, date: new Date(0) }).matchAll(/IFCPROPERTYSINGLEVALUE\('([^']*)'/g)].map(m => m[1]).sort();
  assert.deepEqual(names("tr"), names("en"));
});
done("review.test.mjs");
