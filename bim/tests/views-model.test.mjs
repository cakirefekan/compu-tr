// node bim/tests/views-model.test.mjs: views as data (p2a-spec.md §3.1, §3.2): each kind made with its defaults and
// names, names unique, setView validated (CONTROLLED, DEPENDENT), removeView's cascade, levels making and removing
// their plans, the view API B builds on (§8.1).
import { test, done, assert, M, evaluate, house, example } from "./lib.mjs";
const VM = M.VM;
const code = (fn) => { try { fn(); } catch (e) { return e.code; } return null; };

test("a new project's views", () => {
  const p = M.createProject({ lang: "en", guid: "g" }), vs = VM.views(p);
  assert.deepEqual(vs.map(v => v.kind), ["plan", "plan", "ceiling", "ceiling", "elevation", "elevation", "elevation", "elevation", "3d"]);
  assert.deepEqual(vs.filter(v => v.kind === "elevation").map(v => v.name).sort(), ["East", "North", "South", "West"]);
  assert.deepEqual(vs.filter(v => v.kind === "ceiling").map(v => v.name), ["Level 0 (ceiling)", "Level 1 (ceiling)"]);
  const plan = vs[0];
  assert.equal(plan.scale, 100); assert.equal(plan.detail, "medium"); assert.equal(plan.style, "hidden"); assert.equal(plan.display, "normal");
  assert.deepEqual(plan.range.cut, { level: null, offset: 120 }); assert.deepEqual(plan.range.depth, plan.range.bottom);
  assert.equal(plan.range.top.level, M.levels(p)[1].id, "top: the next level up");
  assert.equal(plan.crop.on, false);
  const ceil = vs.find(v => v.kind === "ceiling");
  assert.deepEqual(ceil.range.depth, ceil.range.top, "a ceiling plan looks up: depth = top");
  assert.equal(vs.at(-1).name, "3D");
  assert.equal(M.createProject({ guid: "g" }).views.find(v => v.kind === "3d").name, "3B");
});
test("addPlan, names and the scale's detail level", () => {
  let { p, l0 } = house(), id, id2, c;
  [p, id] = VM.addPlan(p, { level: l0, scale: 50, lang: "en" });
  assert.equal(VM.view(p, id).name, "Kat 0 (2)", "a second plan of a level");
  assert.equal(VM.view(p, id).detail, "medium");
  [p, id2] = VM.addPlan(p, { level: l0, scale: 20, name: "Fine plan" });
  assert.equal(VM.view(p, id2).detail, "fine");
  [p, c] = VM.addPlan(p, { level: l0, kind: "ceiling", scale: 200, lang: "en" });
  assert.equal(VM.view(p, c).detail, "coarse");
  assert.equal(code(() => VM.addPlan(p, { level: l0, name: "Fine plan" })), "NAME_TAKEN");
  assert.equal(code(() => VM.renameView(p, id, "  ")), "NAME_EMPTY");
  assert.equal(code(() => VM.addPlan(p, { level: "e999" })), "NO_LEVEL");
  assert.equal(code(() => VM.addPlan(p, { level: l0, scale: 0 })), "VIEW_FIELD");
});
test("sections and elevations", () => {
  let { p } = house(), s, e;
  [p, s] = VM.addSection(p, { a: [-100, 200], b: [600, 200], lang: "en" });
  const v = VM.view(p, s);
  assert.equal(v.name, "Section 1"); assert.equal(v.kind, "section"); assert.equal(v.crop.on, true); assert.equal(v.farClip, "clipLine");
  assert.equal(v.section.z0, -100); assert.equal(v.section.z1, 700, "lowest level - 1 m to the highest + 4 m");
  [p, e] = VM.addElevation(p, { at: [250, -500], dir: 90, lang: "en" });
  assert.match(VM.view(p, e).name, /^Elevation \d+$/);
  assert.equal(code(() => VM.addSection(p, { a: [0, 0], b: [0, 0.5] })), "TOO_SHORT");
  [p] = VM.addSection(p, { a: [0, 0], b: [100, 0], subtype: "detail" });
  assert.equal(VM.views(p).filter(x => x.subtype === "detail")[0].scale, 20, "a detail section: 1:20");
});
test("drafting and 3D views", () => {
  let { p } = house(), d, c, c2;
  [p, d] = VM.addDrafting(p, { name: "Parapet detail" });
  assert.equal(VM.view(p, d).scale, 10); assert.equal(VM.canAnnotate(VM.view(p, d)), true);
  assert.equal(code(() => VM.addDrafting(p, { name: "" })), "NAME_EMPTY");
  const [q, again] = VM.add3D(p);
  assert.equal(q, p, "the default 3D view is reused"); assert.equal(VM.view(p, again).subtype, "default");
  [p, c] = VM.add3D(p, { camera: { eye: [-800, -800, 170], target: [250, 200, 120] }, lang: "en" });
  [p, c2] = VM.add3D(p, { camera: { eye: [900, -800, 170], target: [250, 200, 120] }, lang: "en" });
  assert.equal(VM.view(p, c).subtype, "camera"); assert.equal(VM.view(p, c).camera.persp, true);
  assert.equal(VM.view(p, c).name, "3D 1"); assert.equal(VM.view(p, c2).name, "3D 2");
  assert.equal(VM.canAnnotate(VM.view(p, c)), false); assert.equal(VM.annotHost(p, c), null);
});
test("setView validation", () => {
  let { p } = house();
  const id = VM.views(p)[0].id;
  p = VM.setView(p, id, { scale: 50, detail: "fine", style: "shaded", display: "halftone" });
  assert.deepEqual([VM.view(p, id).scale, VM.view(p, id).detail, VM.view(p, id).style, VM.view(p, id).display], [50, "fine", "shaded", "halftone"]);
  assert.equal(code(() => VM.setView(p, id, { scale: 1.5 })), "VIEW_FIELD");
  assert.equal(code(() => VM.setView(p, id, { detail: "high" })), "VIEW_FIELD");
  assert.equal(code(() => VM.setView(p, id, { kind: "section" })), "VIEW_FIELD");
  assert.equal(code(() => VM.setView(p, id, { crop: { on: true, visible: true, annotation: false, box: [0, 0, -1, 5], pad: 10 } })), "VIEW_FIELD");
  assert.equal(code(() => VM.setView(p, "v9999", { scale: 50 })), "NO_VIEW");
});
test("removeView cascades", () => {
  let { p } = house(), plan = null, cal, cal2, dep, d, s;
  plan = VM.views(p)[0].id;
  [p, cal] = VM.addCallout(p, plan, { box: [0, 0, 200, 200] });
  [p, cal2] = VM.addCallout(p, cal, { box: [10, 10, 100, 100] });
  [p, dep] = VM.duplicateView(p, plan, "dependent");
  [p, d] = VM.addDrafting(p, { name: "D" });
  [p, s] = VM.addSection(p, { a: [0, 0], b: [100, 0], subtype: "detail" });
  p = VM.addRefCallout(p, plan, { box: [300, 0, 400, 100], target: d });
  let room, tag; [p, room] = M.addRoom(p, { point: [250, 200], level: M.levels(p)[0].id });
  [p, tag] = VM.placeTag(p, { view: plan, host: room });
  p = { ...p, constraints: [{ id: "c900", kind: "lock", refs: [], view: plan }], next: 1000 };
  let q = VM.removeView(p, plan);
  for (const id of [plan, cal, cal2, dep]) assert.equal(VM.view(q, id), undefined, id);
  assert.ok(VM.view(q, d) && VM.view(q, s), "other views stay");
  assert.equal(M.element(q, tag), null, "its annotations go"); assert.ok(M.element(q, room), "the model stays");
  assert.equal(q.constraints.length, 0, "the constraints drawn in it go");
  q = VM.removeView(p, d);
  assert.equal(VM.view(q, plan).refCallouts.length, 0, "a reference callout to a removed view goes");
});
test("levels make and remove their plans", () => {
  let { p } = house(), l2;
  [p, l2] = M.addLevel(p, { name: "Roof", elevation: 600 });
  const mine = VM.views(p).filter(v => v.level === l2);
  assert.deepEqual(mine.map(v => v.kind).sort(), ["ceiling", "plan"]);
  const below = VM.views(p).find(v => v.kind === "plan" && v.level === M.levels(p)[1].id);
  [p] = M.addLevel(p, { name: "Ref", elevation: 800, makePlan: false });
  assert.equal(VM.views(p).filter(v => v.level === M.levels(p).at(-1).id).length, 0, "Make plan view off: no plans");
  let q = M.removeLevel(p, l2);
  assert.equal(VM.views(q).filter(v => v.level === l2).length, 0);
  assert.ok(VM.view(q, below.id));
  void evaluate;
});
test("the view API (p2a-spec §8.1)", () => {
  const { p } = example(), vs = VM.views(p);
  assert.ok(vs.length >= 9);
  const order = ["plan", "ceiling", "section", "elevation", "callout", "drafting", "3d"];
  for (let i = 1; i < vs.length; i++) assert.ok(order.indexOf(vs[i - 1].kind) <= order.indexOf(vs[i].kind));
  for (const v of vs) { assert.equal(VM.view(p, v.id), v); assert.equal(VM.canAnnotate(v), v.kind !== "3d"); }
});
test("the automatic elevations grow round a larger model; edited ones stay (review P9)", () => {
  let p = M.createProject({ lang: "en", guid: "g" });
  const l0 = M.levels(p)[0].id;
  assert.equal(VM.growElevations(p, evaluate(p)), p, "an empty model: nothing moves");
  [p] = M.addWall(p, { a: [100, 100], b: [800, 100], level: l0 });
  assert.equal(VM.growElevations(p, evaluate(p)), p, "inside the ring: nothing moves");
  [p] = M.addWall(p, { a: [0, 0], b: [2800, 0], level: l0 });
  [p] = M.addWall(p, { a: [2800, 0], b: [2800, 1500], level: l0 });
  const q = VM.growElevations(p, evaluate(p)), at = (x, dir) => VM.views(x).find(v => v.kind === "elevation" && v.section.dir === dir).section.at;
  assert.notEqual(q, p);
  assert.ok(at(q, 180)[0] > 2800, "East stands beyond the model: " + at(q, 180)[0]);
  assert.ok(at(q, -90)[1] > 1500 && at(q, 90)[1] < 0 && at(q, 0)[0] < 0);
  assert.equal(VM.growElevations(q, evaluate(q)), q, "once round it, they stay");
  // an elevation that was edited is not automatic any more: none move
  const east = VM.views(p).find(v => v.kind === "elevation" && v.section.dir === 180);
  const ed = VM.setView(p, east.id, { section: { ...east.section, far: 5000 } });
  assert.equal(VM.view(ed, east.id).section.fit, undefined, "an edited elevation is not fitted any more");
  assert.equal(VM.growElevations(ed, evaluate(ed)), ed);
  // a fifth elevation placed by the user is never moved by Fit
  let [r, mine] = VM.addElevation(p, { at: [400, 400], dir: 180 });
  r = VM.fitElevations(r, evaluate(r));
  assert.deepEqual(VM.view(r, mine).section.at, [400, 400]);
});
done("views-model.test.mjs");
