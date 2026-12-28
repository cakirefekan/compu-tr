// node bim/tests/modify.test.mjs: the modify tools (p2a-spec.md §6, behaviour-map §23): trim/extend, align, offset,
// mirror, split, arrays, scale, pin/unpin, copy and paste aligned.
import { test, done, assert, near, M, evaluate, house, typeNamed } from "./lib.mjs";
const VM = M.VM;
const X = await import("../public/app/modify.js");
const code = (fn) => { try { fn(); } catch (e) { return e.code; } return null; };
const g = (p, id) => M.element(p, id).geom;
const same = (a, b, tol = 1e-6) => { near(a[0], b[0], tol); near(a[1], b[1], tol); };
const planOf = (p, l) => VM.views(p).find(v => v.kind === "plan" && v.level === l).id;
function two() {
  let p = M.createProject({ guid: "g", date: new Date(0) }), a, b;
  const l0 = M.levels(p)[0].id;
  [p, a] = M.addWall(p, { a: [0, 0], b: [400, 0], level: l0 });
  [p, b] = M.addWall(p, { a: [500, 100], b: [500, 500], level: l0 });
  return { p, a, b, l0 };
}

test("trim/extend to a corner", () => {
  const { p, a, b } = two();
  const q = X.trimExtend(p, evaluate(p), { mode: "corner", a: { id: a, keep: [100, 0] }, b: { id: b, keep: [500, 300] } });
  same(g(q, a).b, [500, 0]); same(g(q, a).a, [0, 0]); same(g(q, b).a, [500, 0], 1e-6);
  // a trim: the part on the kept side stays
  const { p: p2, a: a2, b: b2 } = two(), long = M.reshape(p2, a2, { b: [700, 0] });
  const q2 = X.trimExtend(long, evaluate(long), { mode: "corner", a: { id: a2, keep: [100, 0] }, b: { id: b2, keep: [500, 300] } });
  same(g(q2, a2).b, [500, 0], 1e-6);
  const par = M.addWall(p, { a: [0, 100], b: [400, 100] });
  assert.equal(code(() => X.trimExtend(par[0], evaluate(par[0]), { mode: "corner", a: { id: a, keep: [1, 0] }, b: { id: par[1], keep: [1, 100] } })), "NO_INTERSECTION");
});
test("trim/extend to one or several elements", () => {
  let { p, a, b, l0 } = two(), c, d;
  [p, c] = M.addWall(p, { a: [0, 200], b: [300, 200], level: l0 });
  [p, d] = M.addSeparation(p, { a: [0, 300], b: [700, 300], level: l0 });
  let q = X.trimExtend(p, evaluate(p), { mode: "single", boundary: b, target: { id: a, keep: [10, 0] } });
  same(g(q, a).b, [500, 0]); same(g(q, b).a, [500, 100], 1e-6, "the boundary does not change");
  q = X.trimExtend(p, evaluate(p), { mode: "multiple", boundary: b, targets: [{ id: a, keep: [10, 0] }, { id: c, keep: [10, 200] }, { id: d, keep: [10, 300] }] });
  same(g(q, a).b, [500, 0]); same(g(q, c).b, [500, 200]); same(g(q, d).b, [500, 300], 1e-6, "a separation line trimmed");
  // a box: the parts on the side where the box started are kept
  q = X.trimExtend(p, evaluate(p), { mode: "multiple", boundary: b, box: [[450, 250], [750, 350]], start: [450, 250] });
  same(g(q, d).a, [0, 300]); same(g(q, d).b, [500, 300]);
});
test("align: centres move, ends extend, lock", () => {
  let { p, a, l0 } = two(), w2, gr;
  [p, w2] = M.addWall(p, { a: [0, 300], b: [400, 300], level: l0 });
  [p, gr] = M.addGrid(p, { a: [-100, 50], b: [600, 50] });
  const plan = planOf(p, l0);
  let q = X.align(p, evaluate(p), { view: plan, reference: { el: gr, kind: "grid" }, target: { el: w2, kind: "face", side: "ext" } });
  const f = evaluate(q).faces(w2);
  near(Math.min(f.ext[0][1], f.ext[1][1]), 50, 1e-6, "the wall's face on the grid");
  // a wall end extends to a perpendicular grid
  let v; [q, v] = M.addGrid(p, { a: [600, -100], b: [600, 500], name: "Z" });
  const r = X.align(q, evaluate(q), { view: plan, reference: { el: v, kind: "grid" }, target: { el: a, kind: "end", side: "b" } });
  same(g(r, a).b, [600, 0], 1e-6); same(g(r, a).a, [0, 0]);
  const locked = X.align(p, evaluate(p), { view: plan, reference: { el: gr, kind: "grid" }, target: { el: w2, kind: "center" }, lock: true });
  assert.equal(locked.constraints.at(-1).kind, "align");
});
test("offset: numerical, copy, chain", () => {
  let { p, walls } = house({ w: 500, d: 400, cw: true });
  // the south wall (y = 0) moved 200 cm out (toward -y)
  let [q] = X.offset(p, evaluate(p), { ids: [walls[3]], dist: 200, side: [250, -10] });
  near(g(q, walls[3]).a[1], -200); near(g(q, walls[3]).b[1], -200);
  let made; [q, made] = X.offset(p, evaluate(p), { ids: [walls[3]], dist: 200, side: [250, 10], copy: true });
  assert.equal(made.length, 1); assert.notEqual(made[0], walls[3]);
  near(g(q, made[0]).a[1], 200); near(g(q, walls[3]).a[1], 0, 1e-9, "the original stays");
  [q, made] = X.offset(p, evaluate(p), { ids: [walls[0]], dist: 50, side: [-10, 200], copy: true, chain: true });
  assert.equal(made.length, 4, "the whole closed chain");
  const pts = made.flatMap(id => [g(q, id).a, g(q, id).b]);
  near(Math.min(...pts.map(x => x[0])), -50); near(Math.max(...pts.map(x => x[0])), 550); near(Math.max(...pts.map(x => x[1])), 450);
  for (const id of made) { const w = g(q, id); assert.ok(made.some(o => o !== id && (Math.hypot(g(q, o).a[0] - w.b[0], g(q, o).a[1] - w.b[1]) < 1e-6 || Math.hypot(g(q, o).b[0] - w.b[0], g(q, o).b[1] - w.b[1]) < 1e-6)), "joins kept"); }
});
test("mirror keeps exteriors outside and flips door hands", () => {
  let { p, walls } = house({ w: 500, d: 400, cw: true }), door;
  [p, door] = M.addDoor(p, { type: typeNamed(p, "door", "type.door.90x210"), host: walls[0], t: 100 });
  const ev = evaluate(p), axis = { a: [600, -100], b: [600, 500] };
  const [q, made] = X.mirror(p, ev, walls, axis);
  assert.equal(made.length, 4);
  const evq = evaluate(q);
  // the copy of the west wall (x = 0) stands at x = 1200, its exterior face outside the mirrored room (x > 1200)
  const west = made[0], fw = evq.faces(west), fo = evq.faces(walls[0]);
  assert.ok(Math.max(fw.ext[0][0], fw.ext[1][0]) > 1200, "the copy's exterior faces east, away from its room");
  assert.ok(Math.min(fo.ext[0][0], fo.ext[1][0]) < 0, "the original's exterior faces west");
  const copyDoor = q.elements.find(e => e.category === "door" && e.geom.host === west);
  assert.ok(copyDoor, "the door goes with its wall"); assert.equal(evq.values(copyDoor.id).flipHand, !ev.values(door).flipHand, "its hand flipped");
  const L = Math.hypot(g(q, west).b[0] - g(q, west).a[0], g(q, west).b[1] - g(q, west).a[1]);
  near(copyDoor.geom.t, L - 100);
  const [r] = X.mirror(p, ev, [walls[0]], axis, { copy: false });
  near(g(r, walls[0]).a[0], 1200);
});
test("split with and without a gap", () => {
  let { p, a, l0 } = two(), win;
  [p, win] = M.addWindow(p, { type: typeNamed(p, "window", "type.window.60x60"), host: a, t: 300 });
  let [q, [w1, w2]] = X.split(p, evaluate(p), a, [200, 0]);
  same(g(q, w1).b, [200, 0]); same(g(q, w2).a, [200, 0]); same(g(q, w2).b, [400, 0]);
  assert.equal(g(q, win).host, w2, "the window goes to the part that holds it"); near(g(q, win).t, 100);
  [q, [w1, w2]] = X.split(p, evaluate(p), a, [150, 0], { gap: 2 });
  same(g(q, w1).b, [149, 0]); same(g(q, w2).a, [151, 0]);
  assert.equal(code(() => X.split(p, evaluate(p), a, [150, 0], { gap: 40 })), "GAP_RANGE");
  assert.equal(code(() => X.split(p, evaluate(p), a, [150, 0], { gap: 0.1 })), "GAP_RANGE");
  assert.equal(code(() => X.split(p, evaluate(p), a, [300, 0])), "SPLIT_THROUGH_INSERT");
  let s; [p, s] = M.addSeparation(p, { a: [0, 50], b: [100, 50], level: l0 });
  [q] = X.split(p, evaluate(p), s, [40, 50]);
  assert.equal(q.elements.filter(e => e.category === "separation").length, 2);
});
test("arrays: linear and radial, second and last", () => {
  let p = M.createProject({ guid: "g" }), c;
  p = M.loadFamily(p, "column.rect")[0];
  const ty = typeNamed(p, "column", "type.column.30x30");
  [p, c] = M.addColumn(p, { type: ty, at: [0, 0] });
  let [q, made] = X.array(p, evaluate(p), [c], { kind: "linear", vector: [300, 0], count: 5, moveTo: "second" });
  assert.equal(made.length, 4, "count includes the original");
  assert.deepEqual(made.map(id => g(q, id).at[0]), [300, 600, 900, 1200]);
  [q, made] = X.array(p, evaluate(p), [c], { kind: "linear", vector: [1200, 0], count: 5, moveTo: "last" });
  assert.deepEqual(made.map(id => g(q, id).at[0]), [300, 600, 900, 1200]);
  [q, made] = X.array(p, evaluate(p), [c], { kind: "radial", center: [0, 500], angle: 360, count: 6, moveTo: "last" });
  assert.equal(made.length, 5);
  [q, made] = X.array(p, evaluate(p), [c], { kind: "radial", center: [0, 500], angle: 60, count: 6, moveTo: "second" });
  same(g(q, made[2]).at, [0, 1000], 1e-6);   // 180° round the centre
  assert.equal(code(() => X.array(p, evaluate(p), [c], { kind: "linear", vector: [100, 0], count: 1 })), "COUNT");
  // review P1: a whole turn with Last is shared by count steps, so no member lands on the original
  [q, made] = X.array(p, evaluate(p), [c], { kind: "radial", center: [0, 500], angle: 360, count: 4, moveTo: "last" });
  const at = [[0, 0], ...made.map(id => g(q, id).at)].map(a => a.map(x => Math.round(x)).join(","));
  assert.equal(new Set(at).size, 4, "four distinct places: " + at.join(" "));
  // a step of a whole turn (2nd, 360°) or one that comes back onto the original is refused
  assert.equal(code(() => X.array(p, evaluate(p), [c], { kind: "radial", center: [0, 500], angle: 360, count: 3, moveTo: "second" })), "ARRAY_OVERLAP");
  assert.equal(code(() => X.array(p, evaluate(p), [c], { kind: "radial", center: [0, 500], angle: 180, count: 3, moveTo: "second" })), "ARRAY_OVERLAP");
});
test("trim, extend and align of a wall's start keep its doors in place (review P3)", () => {
  let p = M.createProject({ guid: "g", date: new Date(0) }), w, cut, d;
  const l0 = M.levels(p)[0].id;
  [p, w] = M.addWall(p, { a: [0, 0], b: [400, 0], level: l0 });
  [p, cut] = M.addWall(p, { a: [100, -100], b: [100, 100], level: l0 });
  [p, d] = M.addDoor(p, { type: typeNamed(p, "door", "type.door.90x210"), host: w, t: 300 });
  const xOf = (q) => { const e = M.element(q, d), W = M.element(q, w).geom, u = [(W.b[0] - W.a[0]) / Math.hypot(W.b[0] - W.a[0], W.b[1] - W.a[1]), 0]; return W.a[0] + u[0] * e.geom.t; };
  near(xOf(p), 300);
  const q = X.trimExtend(p, evaluate(p), { mode: "corner", a: { id: w, keep: [350, 0] }, b: { id: cut, keep: [100, 50] } });
  same(g(q, w).a, [100, 0]); near(xOf(q), 300, 1e-6, "trim: the door stays at x = 300");
  const q2 = X.trimExtend(p, evaluate(p), { mode: "single", boundary: cut, target: { id: w, keep: [350, 0] } });
  near(xOf(q2), 300, 1e-6, "single trim");
  // extend the start back out to a wall at x = -200
  let [p3, far] = M.addWall(q, { a: [-200, -100], b: [-200, 100], level: l0 });
  const q3 = X.trimExtend(p3, evaluate(p3), { mode: "single", boundary: far, target: { id: w, keep: [350, 0] } });
  same(g(q3, w).a, [-200, 0]); near(xOf(q3), 300, 1e-6, "extend");
});
test("scale walls and lines", () => {
  let { p, a, b, l0 } = two(), s, other;
  [p, s] = M.addSeparation(p, { a: [0, 50], b: [100, 50], level: l0 });
  const q = X.scale(p, evaluate(p), [a, s], [0, 0], 2);
  same(g(q, a).b, [800, 0]); same(g(q, s).a, [0, 100]); same(g(q, s).b, [200, 100]);
  assert.equal(evaluate(q).faces(a).ext[0][1] - evaluate(q).faces(a).int[0][1], evaluate(p).faces(a).ext[0][1] - evaluate(p).faces(a).int[0][1], "thickness kept");
  let col; p = M.loadFamily(p, "column.rect")[0]; [p, col] = M.addColumn(p, { type: typeNamed(p, "column", "type.column.30x30"), at: [0, 0] });
  assert.equal(code(() => X.scale(p, evaluate(p), [col], [0, 0], 2)), "SCALE_KIND");
  [p, other] = M.addWall(p, { a: [0, 0], b: [0, 300], level: M.levels(p)[1].id });
  assert.equal(code(() => X.scale(p, evaluate(p), [a, other], [0, 0], 2)), "SCALE_LEVELS");
  assert.equal(code(() => X.scale(p, evaluate(p), [a], [0, 0], 0)), "SCALE_FACTOR");
  void b;
});
test("pin refuses move, rotate and delete; columns with grids still move", () => {
  let { p, a, l0 } = two(), gr, col;
  p = X.pin(p, [a]);
  assert.equal(code(() => M.move(p, [a], [10, 0])), "PINNED");
  assert.equal(code(() => M.rotate(p, [a], [0, 0], 90)), "PINNED");
  assert.equal(code(() => M.remove(p, [a])), "PINNED");
  assert.equal(code(() => M.reshape(p, a, { b: [300, 0] })), "PINNED");
  assert.equal(code(() => X.split(p, evaluate(p), a, [100, 0])), "PINNED");
  const [c1] = M.copy(p, [a], [0, 100]);
  assert.ok(!c1.elements.at(-1).pinned, "a copy is not pinned");
  p = X.unpin(p, [a]);
  assert.ok(M.move(p, [a], [10, 0]));
  [p, gr] = M.addGrid(p, { a: [0, -100], b: [0, 500] });
  p = M.loadFamily(p, "column.rect")[0];
  [p, col] = M.addColumn(p, { type: typeNamed(p, "column", "type.column.30x30"), at: [0, 200], level: l0 });
  p = X.pin(p, [col]);
  const q = M.move(p, [gr], [50, 0]);
  near(g(q, col).at[0], 50, 1e-9, "a pinned column that moves with its grids still follows them");
});
test("copy and paste aligned", () => {
  let { p, l0, l1, walls } = house(), l2, door, room, tag;
  [p, l2] = M.addLevel(p, { name: "2", elevation: 600 });
  [p, door] = M.addDoor(p, { type: typeNamed(p, "door", "type.door.90x210"), host: walls[0], t: 100 });
  const plan = planOf(p, l0);
  const cb = X.clip(p, walls, plan);
  assert.equal(cb.elements.length, 5, "the walls and the door they host");
  let [q, made] = X.pasteAligned(p, evaluate(p), cb, { mode: "levels", levels: [l1] });
  const up = made.map(id => M.element(q, id)).filter(e => e.category === "wall");
  assert.equal(up.length, 4);
  assert.ok(up.every(w => w.values.baseConstraint === l1 && w.values.topConstraint === l2), "base and top shifted by the levels' difference");
  same(up[0].geom.a, M.element(p, walls[0]).geom.a);
  assert.ok(made.some(id => M.element(q, id).category === "door"), "the door with its wall");
  [q, made] = X.pasteAligned(p, evaluate(p), cb, { mode: "levels", levels: [l2] });
  const top = M.element(q, made[0]);
  assert.equal(top.values.topConstraint, null, "no level 3 m above: unconnected"); near(top.values.unconnectedHeight, 300);
  [q, made] = X.pasteAligned(p, evaluate(p), cb, { mode: "same" });
  assert.equal(made.length, 5);
  // annotations only into views
  [p, room] = M.addRoom(p, { point: [250, 200], level: l0 });
  [p, tag] = VM.placeTag(p, { view: plan, host: room });
  const cbt = X.clip(p, [tag], plan);
  assert.equal(code(() => X.pasteAligned(p, evaluate(p), cbt, { mode: "levels", levels: [l1] })), "VIEW_SPECIFIC");
  assert.equal(code(() => X.pasteAligned(p, evaluate(p), cb, { mode: "current", view: plan })), "MODEL_ELEMENTS");
  let dup; [p, dup] = VM.duplicateView(p, plan, "plain");
  [q, made] = X.pasteAligned(p, evaluate(p), cbt, { mode: "views", views: [dup] });
  assert.equal(M.element(q, made[0]).geom.view, dup);
  const hid = VM.hide(p, dup, { els: [room] }), [, none, rep] = X.pasteAligned(hid, evaluate(hid), cbt, { mode: "views", views: [dup] });
  assert.equal(none.length, 0); assert.equal(rep.dropped, 1, "a tag whose host is not visible there is dropped");
});
test("pasted doors and windows take the next mark, as copies do (review P10)", () => {
  let { p, walls } = house({ w: 500, d: 400, cw: true }), door;
  [p, door] = M.addDoor(p, { type: typeNamed(p, "door", "type.door.90x210"), host: walls[0], t: 100 });
  let l1; [p, l1] = M.addLevel(p, { elevation: 300 });
  const cb = X.clip(p, [walls[0]], null), [q, got] = X.pasteAligned(p, evaluate(p), cb, { mode: "levels", levels: [l1] });
  const marks = M.elementsOf(q, "door").map(e => e.values.mark);
  assert.equal(new Set(marks).size, marks.length, "marks are unique: " + marks.join(","));
  assert.ok(marks.every(m => m !== ""), "no empty mark");
  void got;
});
done("modify.test.mjs");
