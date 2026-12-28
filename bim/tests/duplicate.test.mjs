// node bim/tests/duplicate.test.mjs: duplicating views in three ways (p2a-spec.md §3.8, behaviour-map §16): plain
// (no annotations), with detailing (annotations copied with new ids, tags keep their hosts, constraints of copied
// dimensions copied), dependent (shares the primary's properties and annotations, own crop; refused for a dependent).
import { test, done, assert, M, house } from "./lib.mjs";
const VM = M.VM;
const { effective } = await import("../public/app/views/effective.js");
const code = (fn) => { try { fn(); } catch (e) { return e.code; } return null; };
function setup() {
  let { p, l0 } = house(), room, tag;
  const plan = VM.views(p).find(v => v.kind === "plan" && v.level === l0).id;
  [p, room] = M.addRoom(p, { point: [250, 200], level: l0 });
  [p, tag] = VM.placeTag(p, { view: plan, host: room });
  p = VM.setView(p, plan, { scale: 50 });
  return { p, plan, room, tag };
}
const annotsOf = (p, v) => p.elements.filter(e => e.geom && e.geom.view === v);

test("plain duplicate: no annotations", () => {
  let { p, plan } = setup(), d;
  [p, d] = VM.duplicateView(p, plan, "plain");
  assert.equal(VM.view(p, d).name, "Kat 0 (2)");
  assert.equal(VM.view(p, d).scale, 50, "its own copy of the properties");
  assert.equal(annotsOf(p, d).length, 0);
  p = VM.setView(p, d, { scale: 100 });
  assert.equal(VM.view(p, plan).scale, 50, "independent");
});
test("duplicate with detailing", () => {
  let { p, plan, room, tag } = setup(), d;
  p = { ...p, constraints: [{ id: "c500", kind: "lock", refs: [], view: plan, dim: tag }], next: 600 };
  [p, d] = VM.duplicateView(p, plan, "detailing");
  const copies = annotsOf(p, d);
  assert.equal(copies.length, 1); assert.notEqual(copies[0].id, tag); assert.equal(copies[0].geom.host, room, "the tag keeps its host");
  assert.equal(p.constraints.length, 2); assert.equal(p.constraints[1].view, d); assert.equal(p.constraints[1].dim, copies[0].id);
});
test("dependent views", () => {
  let { p, plan, room } = setup(), d, t2;
  [p, d] = VM.duplicateView(p, plan, "dependent");
  const e = effective(p, d);
  assert.equal(e.scale, 50, "the primary's properties"); assert.equal(e.dependent, true); assert.equal(e.annotHost, plan);
  assert.equal(code(() => VM.setView(p, d, { scale: 100 })), "DEPENDENT");
  p = VM.setView(p, d, { crop: { on: true, visible: true, annotation: true, box: [0, 0, 250, 400], pad: 10 } });
  assert.deepEqual(effective(p, d).crop.box, [0, 0, 250, 400], "its own crop");
  assert.equal(effective(p, plan).crop.on, false);
  p = VM.setView(p, plan, { scale: 20 });
  assert.equal(effective(p, d).scale, 20, "follows its primary");
  [p, t2] = VM.placeTag(p, { view: d, host: room });
  assert.equal(M.element(p, t2).geom.view, plan, "an annotation drawn in a dependent lands on the primary");
  assert.equal(code(() => VM.duplicateView(p, d, "dependent")), "DEPENDENT_OF_DEPENDENT");
  const draft = VM.addDrafting(p, { name: "D" });
  assert.equal(code(() => VM.duplicateView(draft[0], draft[1], "dependent")), "VIEW_KIND");
});
done("duplicate.test.mjs");
