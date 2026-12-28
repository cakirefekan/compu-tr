// node bim/tests/callouts.test.mjs: callouts (p2a-spec.md §3.1, behaviour-map §13): detail and view callouts draw
// as their parent's kind; deleting the parent deletes them; a reference callout points to a drafting view, a detail
// section or a detail callout, and to nothing else (REF_TARGET).
import { test, done, assert, M, house } from "./lib.mjs";
const VM = M.VM;
const { effective } = await import("../public/app/views/effective.js");
const code = (fn) => { try { fn(); } catch (e) { return e.code; } return null; };

test("detail and view callouts draw as their parent", () => {
  let { p } = house(), s, c1, c2, c3;
  const plan = VM.views(p).find(v => v.kind === "plan").id;
  [p, c1] = VM.addCallout(p, plan, { box: [0, 0, 200, 200], subtype: "detail", lang: "en" });
  [p, c2] = VM.addCallout(p, plan, { box: [200, 0, 400, 200], subtype: "view", lang: "en" });
  [p, s] = VM.addSection(p, { a: [-50, 200], b: [550, 200] });
  [p, c3] = VM.addCallout(p, s, { box: [0, 0, 100, 300] });
  assert.equal(effective(p, c1).drawAs, "plan"); assert.equal(effective(p, c2).drawAs, "plan"); assert.equal(effective(p, c3).drawAs, "section");
  assert.equal(VM.view(p, c1).scale, 20, "a detail callout: 1:20"); assert.equal(VM.view(p, c1).detail, "fine");
  assert.equal(VM.view(p, c2).scale, 50, "a view callout: half its parent's scale (our rule)");
  assert.equal(VM.view(p, c1).crop.annotation, true);
  assert.equal(VM.view(p, c1).name, "Detail 1"); assert.equal(VM.view(p, c2).name, "Callout 1");
  assert.equal(code(() => VM.addCallout(p, plan, { box: [0, 0, -5, 10] })), "VIEW_FIELD");
});
test("deleting the parent deletes its callouts", () => {
  let { p } = house(), c1;
  const plan = VM.views(p).find(v => v.kind === "plan").id;
  [p, c1] = VM.addCallout(p, plan, { box: [0, 0, 200, 200] });
  p = VM.removeView(p, plan);
  assert.equal(VM.view(p, c1), undefined);
});
test("reference callouts", () => {
  let { p } = house(), d, ds;
  const plan = VM.views(p).find(v => v.kind === "plan").id, other = VM.views(p).filter(v => v.kind === "plan")[1].id;
  [p, d] = VM.addDrafting(p, { name: "Sill detail" });
  [p, ds] = VM.addSection(p, { a: [0, 0], b: [100, 0], subtype: "detail" });
  p = VM.addRefCallout(p, plan, { box: [0, 0, 50, 50], target: d });
  p = VM.addRefCallout(p, plan, { box: [60, 0, 110, 50], target: ds });
  assert.deepEqual(VM.view(p, plan).refCallouts.map(r => r.target), [d, ds]);
  assert.equal(code(() => VM.addRefCallout(p, plan, { box: [0, 0, 50, 50], target: other })), "REF_TARGET");
});
done("callouts.test.mjs");
