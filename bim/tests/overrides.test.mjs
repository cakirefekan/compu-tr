// node bim/tests/overrides.test.mjs: visibility and graphics (p2a-spec.md §3.4, behaviour-map §17): category and
// element overrides and their precedence, hide/unhide, temporary hide/isolate and reveal hidden through visibility(),
// temporary view properties, applyTemp, annotations of hidden hosts.
import { test, done, assert, M, evaluate, house } from "./lib.mjs";
const VM = M.VM;
const { effective, visibility } = await import("../public/app/views/effective.js");
const code = (fn) => { try { fn(); } catch (e) { return e.code; } return null; };
const vis = (p, id, el, temp) => visibility(p, evaluate(p), effective(p, id, temp), M.element(p, el), temp);
const planOf = (p) => VM.views(p).find(v => v.kind === "plan").id;

test("category and element overrides, precedence", () => {
  let { p, walls } = house();
  const id = planOf(p);
  p = VM.setOverride(p, id, { cat: "wall" }, { halftone: true, proj: { color: "#ff0000", weight: 5 } });
  p = VM.setOverride(p, id, { el: walls[0] }, { halftone: false, proj: { weight: 7 } });
  const a = vis(p, id, walls[0]), b = vis(p, id, walls[1]);
  assert.equal(a.halftone, false, "the element's override wins"); assert.deepEqual(a.proj, { color: "#ff0000", weight: 7 });
  assert.equal(b.halftone, true); assert.equal(b.proj.weight, 5);
  assert.equal(code(() => VM.setOverride(p, id, { cat: "wall" }, { proj: { weight: 9 } })), "VIEW_FIELD");
  assert.equal(code(() => VM.setOverride(p, id, { cat: "wall" }, { fill: { color: "red" } })), "VIEW_FIELD");
  p = VM.setOverride(p, id, { cat: "wall" }, null);
  assert.equal(vis(p, id, walls[1]).halftone, false, "cleared");
});
test("hide and unhide in a view", () => {
  let { p, walls } = house();
  const id = planOf(p), other = VM.views(p).filter(v => v.kind === "plan")[1].id;
  p = VM.hide(p, id, { cats: ["wall"] });
  assert.equal(vis(p, id, walls[0]).visible, false); assert.equal(vis(p, id, walls[0]).hiddenBy, "category");
  assert.equal(vis(p, other, walls[0]).visible, true, "only in that view");
  p = VM.unhide(p, id, { cats: ["wall"] });
  p = VM.hide(p, id, { els: [walls[1]] });
  assert.equal(vis(p, id, walls[0]).visible, true); assert.equal(vis(p, id, walls[1]).hiddenBy, "element");
  p = VM.unhide(p, id, { els: [walls[1]] });
  assert.deepEqual(VM.view(p, id).overrides, { cat: {}, el: {} }, "empty overrides go");
});
test("temporary hide, isolate and reveal hidden", () => {
  let { p, walls } = house();
  const id = planOf(p);
  assert.equal(vis(p, id, walls[0], { hide: { cats: [], els: [walls[0]] } }).visible, false);
  assert.equal(vis(p, id, walls[1], { hide: { cats: [], els: [walls[0]] } }).visible, true);
  const iso = { isolate: { cats: [], els: [walls[2]] } };
  assert.equal(vis(p, id, walls[0], iso).visible, false); assert.equal(vis(p, id, walls[2], iso).visible, true);
  assert.equal(VM.view(p, id).overrides.el[walls[0]], undefined, "temporary: nothing in the project");
  p = VM.hide(p, id, { els: [walls[3]] });
  const r = { reveal: true };
  const h = vis(p, id, walls[3], r), o = vis(p, id, walls[0], r);
  assert.equal(h.visible, true); assert.equal(h.revealed, true); assert.equal(h.hiddenBy, "element");
  assert.equal(o.halftone, true, "the others in halftone while revealing");
});
test("temporary view properties", () => {
  const { p } = house(), id = planOf(p);
  const e = effective(p, id, { props: { scale: 20, detail: "fine" } });
  assert.equal(e.scale, 20); assert.equal(e.detail, "fine");
  assert.equal(VM.view(p, id).scale, 100, "the view itself is unchanged");
});
test("applyTemp makes a temporary state permanent", () => {
  let { p, walls } = house();
  const id = planOf(p);
  p = VM.applyTemp(p, id, { hide: { cats: ["door"], els: [walls[0]] } });
  assert.equal(VM.view(p, id).overrides.cat.door.visible, false);
  assert.equal(VM.view(p, id).overrides.el[walls[0]].visible, false);
  p = VM.applyTemp(p, id, { isolate: { cats: [], els: [walls[1]] } });
  assert.equal(vis(p, id, walls[2]).visible, false); assert.equal(vis(p, id, walls[1]).visible, true);
});
test("annotations of hidden hosts are not visible", () => {
  let { p, l0 } = house(), room, tag;
  const id = planOf(p);
  [p, room] = M.addRoom(p, { point: [250, 200], level: l0 });
  [p, tag] = VM.placeTag(p, { view: id, host: room });
  assert.equal(vis(p, id, tag).visible, true);
  p = VM.hide(p, id, { els: [room] });
  assert.equal(vis(p, id, tag).visible, false);
  assert.equal(vis(p, id, tag).hiddenBy, "host");
});
done("overrides.test.mjs");
