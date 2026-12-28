// node bim/tests/tags.test.mjs: tags (p2a-spec.md §5.2, behaviour-map §19): a tag family must be loaded first; tag by
// category (horizontal, vertical, leader); what a door and a room tag show; a value typed into a tag writes its host
// (instance and type parameters); Tag all: only untagged elements drawn in the view, several categories, only the
// selected; room tags by a click in the room (one room); tags go with their host; door and window marks numbered and
// a duplicate mark warned.
import { test, done, assert, M, evaluate, house, typeNamed } from "./lib.mjs";
const A = await import("../public/app/annot/model.js");
const R = await import("../public/app/views/render.js");
const VM = M.VM;
const { say } = await import("../public/app/i18n.js");
const await_say = (k) => say(k, "en");
const code = (fn) => { try { fn(); } catch (e) { return e.code; } return null; };
const planOf = (p, l) => VM.views(p).find(v => v.kind === "plan" && v.level === l && !v.primary).id;
function rooms() {
  let { p, l0, l1, walls } = house({ w: 600, d: 400 }), d1, d2, w1, r1, sep, r2;
  const door = typeNamed(p, "door", "type.door.90x210"), win = typeNamed(p, "window", "type.window.60x60");
  [p, d1] = M.addDoor(p, { type: door, host: walls[0], t: 150 });
  [p, d2] = M.addDoor(p, { type: door, host: walls[0], t: 450 });
  [p, w1] = M.addWindow(p, { type: win, host: walls[1], t: 200 });
  [p, sep] = M.addSeparation(p, { a: [300, 0], b: [300, 400], level: l0 });
  [p, r1] = M.addRoom(p, { point: [150, 200], level: l0, values: { name: "Salon" } });
  [p, r2] = M.addRoom(p, { point: [450, 200], level: l0, values: { name: "Mutfak" } });
  return { p, l0, l1, walls, d1, d2, w1, r1, r2, sep, door, view: planOf(p, l0) };
}
const drawn = (p, view, id) => R.drawing(p, evaluate(p), view, {}).items.filter(it => it.el === id);

test("NO_TAG_FAMILY: a category's tag family is loaded first", () => {
  let { p, view, walls } = rooms();
  assert.equal(code(() => A.addTag(p, evaluate(p), { view, host: walls[0] })), "NO_TAG_FAMILY");
  assert.equal(code(() => A.tagAll(p, evaluate(p), { view, categories: ["wall"] })), "NO_TAG_FAMILY");
  [p] = M.loadFamily(p, "tag.wall");
  const [q, id] = A.addTag(p, evaluate(p), { view, host: walls[0] });
  // a wall tag shows its type's name
  const ty = M.typeOf(q, M.element(q, walls[0]));
  assert.equal(A.tagText(q, evaluate(q), id, "en"), (await_say(ty.name)));
  // a new project has the door, window and room tags (our rule)
  for (const c of ["door", "window", "room"]) assert.ok(A.tagFamily(M.createProject(), c), c);
  assert.equal(code(() => A.addTag(p, evaluate(p), { view, host: M.levels(p)[0].id })), "NO_TAG_FAMILY");
});
test("tag by category: at the label point, horizontal or vertical, with a leader", () => {
  let { p, view, d1, r1 } = rooms(), a, b;
  const ev = evaluate(p);
  [p, a] = A.addTag(p, ev, { view, host: d1 });
  const tg = M.element(p, a);
  assert.equal(tg.category, "tag"); assert.equal(tg.geom.host, d1); assert.equal(tg.geom.view, view);
  assert.ok(Math.abs(tg.geom.at[1]) > 19 / 2 + 1, "a door tag beside the wall, not on it: " + tg.geom.at);
  [p, b] = A.addTag(p, evaluate(p), { view, host: r1, values: { orientation: "vertical", leader: true }, at: [150, 300] });
  const it = drawn(p, view, b);
  assert.equal(it.find(x => x.text).text.rot, 90);
  assert.ok(it.some(x => x.cls === "leader"), "a leader to the room");
  assert.equal(code(() => A.addTag(p, evaluate(p), { view, host: d1, values: { orientation: "diagonal" } })), "KIND");
});
test("tagText: a door's mark, a room's name and number", () => {
  let { p, view, d1, r1 } = rooms(), a, b;
  [p, a] = A.addTag(p, evaluate(p), { view, host: d1 });
  [p, b] = A.addTag(p, evaluate(p), { view, host: r1 });
  const ev = evaluate(p);
  assert.equal(A.tagText(p, ev, a, "tr"), "1");
  const lines = A.tagLines(p, ev, b, "tr");
  assert.equal(lines[0], "Salon 1"); assert.match(lines[1], /m²$/, "the room tag's type shows the area");
  const ty = M.element(p, b).type; p = M.setTypeParam(p, ty, "showArea", false);
  assert.deepEqual(A.tagLines(p, evaluate(p), b, "en"), ["Salon 1"]);
});
test("setTagValue: a door's mark and a room's number typed in the tag change the element", () => {
  let { p, view, d1, r1, r2 } = rooms(), a, b;
  [p, a] = A.addTag(p, evaluate(p), { view, host: d1 });
  [p, b] = A.addTag(p, evaluate(p), { view, host: r1 });
  p = A.setTagValue(p, evaluate(p), a, "mark", "K-101");
  assert.equal(M.element(p, d1).values.mark, "K-101"); assert.equal(A.tagText(p, evaluate(p), a, "tr"), "K-101");
  p = A.setTagValue(p, evaluate(p), b, "number", "101"); p = A.setTagValue(p, evaluate(p), b, "name", "Oturma");
  assert.equal(M.element(p, r1).values.number, "101"); assert.equal(M.element(p, r1).values.name, "Oturma");
  // room numbers stay unique (P1's rule)
  assert.equal(code(() => A.setTagValue(p, evaluate(p), b, "number", M.element(p, r2).values.number)), "NUMBER_TAKEN");
  // a type parameter: every element of the type changes, and the interface is told how many
  assert.equal(A.tagReach(p, a, "mark"), 1); assert.equal(A.tagReach(p, a, "width"), 2);
  p = A.setTagValue(p, evaluate(p), a, "width", "1");
  const ev2 = evaluate(p); assert.equal(ev2.values(d1).width, 100);
  assert.equal(M.instancesOf(p, M.element(p, d1).type).filter(e => ev2.values(e.id).width === 100).length, 2, "both doors of the type");
});
test("tagAll: only untagged elements drawn in the view; several categories; only the selected", () => {
  let { p, view, d1, d2, w1, r1, r2, l1 } = rooms(), ids;
  [p] = A.addTag(p, evaluate(p), { view, host: d1 });
  [p, ids] = A.tagAll(p, evaluate(p), { view, categories: ["door", "window"] });
  assert.deepEqual(ids.map(id => M.element(p, id).geom.host).sort(), [d2, w1].sort());
  [p, ids] = A.tagAll(p, evaluate(p), { view, categories: ["door", "window"] });
  assert.equal(ids.length, 0, "nothing left untagged");
  [p, ids] = A.tagAll(p, evaluate(p), { view, categories: ["room"], only: [r2], leader: true, length: 10 });
  assert.deepEqual(ids.map(id => M.element(p, id).geom.host), [r2]);
  assert.equal(evaluate(p).values(ids[0]).leader, true);
  // a door hidden in the view is not tagged; another view's tags do not count
  let q = VM.hide(rooms().p, view, { cats: ["door"] });
  [q, ids] = A.tagAll(q, evaluate(q), { view, categories: ["door", "room"] });
  assert.ok(ids.every(id => M.element(q, id).geom.host !== d1 && M.element(q, id).geom.host !== d2));
  const upper = planOf(p, l1); [q, ids] = A.tagAll(p, evaluate(p), { view: upper, categories: ["room"] });
  assert.equal(ids.length, 0, "the rooms are not in the upper plan"); void r1;
});
test("tagRoom: a click in a room tags that room only", () => {
  let { p, view, r1, r2 } = rooms(), a;
  [p, a] = A.tagRoom(p, evaluate(p), { view, point: [400, 100] });
  assert.equal(M.element(p, a).geom.host, r2); assert.deepEqual(M.element(p, a).geom.at, [400, 100]);
  assert.equal(code(() => A.tagRoom(p, evaluate(p), { view, point: [2000, 2000] })), "NO_ROOM");
  void r1;
});
test("tags go with their host; a hidden host hides its tag", () => {
  let { p, view, d1 } = rooms(), a;
  [p, a] = A.addTag(p, evaluate(p), { view, host: d1 });
  const hid = VM.hide(p, view, { els: [d1] });
  assert.equal(drawn(hid, view, a).length, 0);
  p = M.remove(p, [d1]); assert.equal(M.element(p, a), null);
});
test("marks: the next number of the category; a duplicate is a warning", () => {
  let { p, d1, d2, w1, door, walls } = rooms(), d3;
  assert.equal(M.element(p, d1).values.mark, "1"); assert.equal(M.element(p, d2).values.mark, "2"); assert.equal(M.element(p, w1).values.mark, "1");
  p = M.setParam(p, d2, "mark", "7");
  [p, d3] = M.addDoor(p, { type: door, host: walls[2], t: 300 });
  assert.equal(M.element(p, d3).values.mark, "8");
  const [q, copies] = M.copy(p, [d3], [100, 0]); assert.equal(M.element(q, copies[0]).values.mark, "9");
  p = M.setParam(p, d3, "mark", "1");
  const ev = evaluate(p);
  assert.ok(ev.issuesOf(d1).some(i => i.key === "issue.MARK_TAKEN") && ev.issuesOf(d3).some(i => i.key === "issue.MARK_TAKEN"));
  assert.ok(!ev.issuesOf(w1).some(i => i.key === "issue.MARK_TAKEN"), "a window may share a door's mark");
});
done("tags.test.mjs");
