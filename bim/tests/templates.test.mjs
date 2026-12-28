// node bim/tests/templates.test.mjs: view templates (p2a-spec.md §3.4, behaviour-map §17): applying copies once,
// assigning links and makes the included fields read-only, Include off leaves a field editable, element overrides
// are never part of a template, removing a template leaves the values in the views.
import { test, done, assert, M, house } from "./lib.mjs";
const VM = M.VM;
const { effective } = await import("../public/app/views/effective.js");
const code = (fn) => { try { fn(); } catch (e) { return e.code; } return null; };
const plans = (p) => VM.views(p).filter(v => v.kind === "plan");

test("apply copies once", () => {
  let { p } = house(), tp;
  const [a, b] = plans(p).map(v => v.id);
  [p, tp] = VM.addTemplate(p, { name: "Fine 1:50", for: "plan" });
  p = VM.setTemplate(p, tp, { values: { scale: 50, detail: "fine" } });
  p = VM.applyTemplate(p, a, tp);
  assert.equal(VM.view(p, a).scale, 50); assert.equal(VM.view(p, a).detail, "fine"); assert.equal(VM.view(p, a).template, null, "no link");
  p = VM.setTemplate(p, tp, { values: { scale: 20 } });
  assert.equal(VM.view(p, a).scale, 50, "a later template change does not reach an applied view");
  assert.equal(VM.view(p, b).scale, 100);
  p = VM.setView(p, a, { scale: 200 });
  assert.equal(VM.view(p, a).scale, 200, "still editable");
});
test("assign links and controls", () => {
  let { p } = house(), tp;
  const [a, b] = plans(p).map(v => v.id);
  [p, tp] = VM.addTemplate(p, { name: "T", for: "plan" });
  p = VM.setTemplate(p, tp, { values: { scale: 50, style: "shaded" } });
  p = VM.assignTemplate(p, [a, b], tp);
  assert.equal(VM.view(p, a).template, tp); assert.equal(VM.view(p, b).scale, 50);
  assert.ok(effective(p, a).controlled.has("scale"));
  assert.equal(code(() => VM.setView(p, a, { scale: 100 })), "CONTROLLED");
  p = VM.setTemplate(p, tp, { values: { scale: 20 } });
  assert.equal(VM.view(p, a).scale, 20, "assigned views take template changes");
  p = VM.assignTemplate(p, [a], null);
  p = VM.setView(p, a, { scale: 100 });
  assert.equal(VM.view(p, a).scale, 100, "taken off: editable again");
});
test("Include off leaves a field editable", () => {
  let { p } = house(), tp;
  const a = plans(p)[0].id;
  [p, tp] = VM.addTemplate(p, { name: "T", for: "plan" });
  p = VM.setTemplate(p, tp, { include: { detail: false }, values: { detail: "coarse", scale: 50 } });
  p = VM.setView(p, a, { detail: "fine" });
  p = VM.assignTemplate(p, [a], tp);
  assert.equal(VM.view(p, a).detail, "fine", "not set by the template");
  assert.ok(!effective(p, a).controlled.has("detail"));
  p = VM.setView(p, a, { detail: "medium" });
  assert.equal(VM.view(p, a).detail, "medium");
});
test("element overrides are never in a template", () => {
  let { p, walls } = house(), tp;
  const a = plans(p)[0].id, b = plans(p)[1].id;
  p = VM.setOverride(p, a, { el: walls[0] }, { halftone: true });
  p = VM.setOverride(p, a, { cat: "door" }, { visible: false });
  [p, tp] = VM.addTemplate(p, { name: "From plan", for: "plan", from: a });
  const T = VM.template(p, tp);
  assert.deepEqual(Object.keys(T.values.catOverrides), ["door"]);
  assert.ok(!JSON.stringify(T).includes(walls[0]), "no element override in it");
  p = VM.applyTemplate(p, b, tp);
  assert.equal(VM.view(p, b).overrides.cat.door.visible, false);
  assert.deepEqual(VM.view(p, b).overrides.el, {});
  assert.equal(code(() => VM.addTemplate(p, { name: "From plan", for: "plan" })), "NAME_TAKEN");
  assert.equal(code(() => VM.addTemplate(p, { name: "X", for: "drafting" })), "TEMPLATE_FOR");
});
test("removeTemplate keeps the values", () => {
  let { p } = house(), tp;
  const a = plans(p)[0].id;
  [p, tp] = VM.addTemplate(p, { name: "T", for: "plan" });
  p = VM.setTemplate(p, tp, { values: { scale: 50 } });
  p = VM.assignTemplate(p, [a], tp);
  p = VM.removeTemplate(p, tp);
  assert.equal(VM.template(p, tp), undefined);
  assert.equal(VM.view(p, a).template, null); assert.equal(VM.view(p, a).scale, 50);
  p = VM.setView(p, a, { scale: 100 });
  assert.equal(VM.view(p, a).scale, 100);
});
done("templates.test.mjs");
