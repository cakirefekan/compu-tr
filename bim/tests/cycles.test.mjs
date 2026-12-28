// node bim/tests/cycles.test.mjs: formulas in a family (model.setFormula): a formula naming its own parameter, two-
// and three-parameter cycles with their path, a type formula that names an instance parameter, the evaluation
// order, and formula values reaching every type and instance.
import { test, done, assert, near, M, evaluate, house, familyOfCategory } from "./lib.mjs";
const F = await import("../public/app/formula.js");

const setup = () => {
  const h = house(); let p = h.p;
  const door = familyOfCategory(p, "door");
  p = M.addParamDef(p, door.id, { name: "Leaf", kind: "length", scope: "type", group: "dimensions", default: 70 });
  p = M.addParamDef(p, door.id, { name: "Gap", kind: "length", scope: "type", default: 1 });
  p = M.addParamDef(p, door.id, { name: "Lift", kind: "length", scope: "instance", default: 0 });
  return { ...h, p, door: door.id };
};
const code = (fn) => { try { fn(); } catch (e) { return e; } return null; };

test("self reference", () => {
  const { p, door } = setup();
  const e = code(() => M.setFormula(p, door, "Leaf", "Leaf + 1 cm")); assert.equal(e.code, "SELF");
});
test("two and three cycles with their path", () => {
  let { p, door } = setup();
  p = M.setFormula(p, door, "Leaf", "Gap * 2");
  let e = code(() => M.setFormula(p, door, "Gap", "Leaf / 2"));
  assert.ok(e instanceof F.FormulaError); assert.equal(e.code, "CYCLE"); assert.deepEqual(e.args.cycle, ["Leaf", "Gap", "Leaf"]);
  p = M.setFormula(p, door, "width", "Leaf + 2 * frameWidth");
  e = code(() => M.setFormula(p, door, "Gap", "width - 10 cm"));
  assert.equal(e.code, "CYCLE"); assert.equal(e.args.cycle.length, 4); assert.equal(e.args.cycle[0], e.args.cycle.at(-1));
  assert.deepEqual(new Set(e.args.cycle), new Set(["Leaf", "width", "Gap"]));
  assert.match(e.args.path, /→/);
  // the refused formula was not stored
  assert.equal(M.defOf(M.family(p, door), "Gap").formula, undefined);
});
test("scope", () => {
  const { p, door } = setup();
  assert.equal(code(() => M.setFormula(p, door, "Leaf", "Lift + 10 cm")).code, "SCOPE");
  // an instance formula may use type and instance parameters
  const q = M.setFormula(p, door, "sillHeight", "Lift + Gap");
  assert.equal(M.defOf(M.family(q, door), "sillHeight").formula, "Lift + Gap");
});
test("order is stable and values follow", () => {
  let { p, door, walls } = setup();
  p = M.setFormula(p, door, "width", "Leaf + 2 * frameWidth");
  p = M.setFormula(p, door, "Leaf", "80 cm - Gap");
  const defs = M.family(p, door).params.filter(d => d.formula).map(d => ({ key: d.key, deps: F.deps(F.parse(d.formula, { names: new Map(M.family(p, door).params.map(x => [x.key, x.key])) })) }));
  const o1 = F.order(defs), o2 = F.order(defs);
  assert.deepEqual(o1, o2); assert.deepEqual(o1.order, ["Leaf", "width"]);
  // two doors of the same type: both 89 cm (80 - 1 + 2 x 5)
  const ty = M.family(p, door).types[0].id;
  let d1, d2; [p, d1] = M.addDoor(p, { type: ty, host: walls[0], t: 150 }); [p, d2] = M.addDoor(p, { type: ty, host: walls[2], t: 150 });
  const ev = M.valuesOf(p, M.element(p, d1)); near(ev.width, 89); near(M.valuesOf(p, M.element(p, d2)).width, 89);
  // a formula-driven value cannot be typed
  assert.equal(code(() => M.setTypeParam(p, ty, "width", 100)).code, "FORMULA_DRIVEN");
  // editing what it depends on changes every instance
  p = M.setTypeParam(p, ty, "Gap", 5);
  near(M.valuesOf(p, M.element(p, d1)).width, 85); near(M.valuesOf(p, M.element(p, d2)).width, 85);
  // removing the formula gives the stored value back
  p = M.setFormula(p, door, "width", null);
  near(M.valuesOf(p, M.element(p, d1)).width, 80);
});
test("formula rules of the model", () => {
  const { p, door } = setup(), wall = familyOfCategory(p, "wall").id;
  assert.equal(code(() => M.setFormula(p, wall, "unconnectedHeight", "300 cm")).code, "SYSTEM_FAMILY");
  assert.equal(code(() => M.setFormula(p, door, "headHeight", "300 cm")).code, "NO_FORMULA");
  assert.equal(code(() => M.setFormula(p, door, "material", "1")).code, "NO_FORMULA");
  assert.equal(code(() => M.setFormula(p, door, "Leaf", "Lift2 * 2")).code, "UNKNOWN_NAME");
  assert.equal(code(() => M.setFormula(p, door, "Leaf", "Gap * 2 + 1")).code, "UNITS");
  assert.equal(code(() => M.addParamDef(p, door, { name: "Leaf", kind: "length" })).code, "NAME_TAKEN");
  assert.equal(code(() => M.addParamDef(p, door, { name: "Width", kind: "length" })).code, "NAME_TAKEN");     // a built-in's label
  assert.equal(code(() => M.addParamDef(p, door, { name: "Genişlik", kind: "length" })).code, "NAME_TAKEN");  // in Turkish too
  for (const n of ["a+b", "if", "2nd", "yes"]) assert.equal(code(() => M.addParamDef(p, door, { name: n, kind: "length" })).code, "NAME_INVALID", n);
  assert.equal(code(() => M.addParamDef(p, wall, { name: "X", kind: "length" })).code, "SYSTEM_FAMILY");
  // a parameter another formula uses cannot be removed
  const q = M.setFormula(p, door, "Leaf", "Gap * 2");
  assert.deepEqual(code(() => M.removeParamDef(q, door, "Gap")).args.list, ["Leaf"]);
  assert.equal(code(() => M.removeParamDef(q, door, "width")).code, "BUILTIN");
  const r = M.removeParamDef(M.setFormula(q, door, "Leaf", null), door, "Gap");
  assert.equal(M.defOf(M.family(r, door), "Gap"), null);
});
test("domain errors keep the default", () => {
  let { p, door, walls } = setup();
  p = M.setFormula(p, door, "Leaf", "sqrt(Gap * Gap - 4 cm * Gap)");     // negative for Gap = 1 cm
  let d; [p, d] = M.addDoor(p, { type: M.family(p, door).types[0].id, host: walls[0], t: 200 });
  const v = M.valuesOf(p, M.element(p, d)); assert.equal(v.Leaf, 70);
  assert.ok(evaluate(p).issuesOf(d).some(i => i.key === "issue.FORMULA_DOMAIN" && i.args.param === "Leaf"));
});
done("cycles.test.mjs");
