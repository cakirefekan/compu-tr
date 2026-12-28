// node bim/tests/rooms.test.mjs: rooms (p1-spec.md §5.7, behaviour-map.md §6): the area inside four walls, a
// wall that stops bounding opens the room, a separation line splits it, columns take their area out, the level's
// measuring height, a room-bounding ceiling cutting the volume, unique numbers, a room that is not enclosed.
import { test, done, assert, near, M, evaluate, house, typeNamed } from "./lib.mjs";

test("roomArea", () => {
  let { p, l0 } = house(), r;
  [p, r] = M.addRoom(p, { point: [250, 200], level: l0 });
  const ev = evaluate(p), v = ev.values(r);
  near(v.area, 481 * 381); near(v.perimeter, 2 * (481 + 381)); assert.equal(v.enclosed, true);
  near(v.unboundedHeight, 300); near(v.volume, 481 * 381 * 300, 1e-3);
  assert.equal(ev.room(r).loop.length, 4); assert.equal(ev.issuesOf(r).length, 0);
  // a thicker wall type: the room gets smaller
  const t = M.elementsOf(p, "wall")[0].type, layers = M.type(p, t).layers.map(l => ({ ...l, thickness: 29 }));
  near(evaluate(M.setLayers(p, t, layers)).values(r).area, 471 * 371);
  // the walls move together: the room's area follows them; one wall moved away (its joins left behind) opens it
  near(evaluate(M.move(p, M.elementsOf(p, "wall").map(w => w.id), [100, 50])).values(r).area, 481 * 381);
  assert.equal(evaluate(M.move(p, [M.elementsOf(p, "wall")[1].id], [100, 0])).values(r).enclosed, false);
});
test("roomBounding", () => {
  let { p, l0, walls } = house(), r;
  [p, r] = M.addRoom(p, { point: [250, 200], level: l0 });
  const open = M.setParam(p, walls[2], "roomBounding", false), ev = evaluate(open);
  assert.equal(ev.values(r).enclosed, false); assert.equal(ev.values(r).area, 0);
  assert.ok(ev.issuesOf(r).some(i => i.key === "issue.NOT_ENCLOSED" && i.severity === "warning"));
  // back on: closed again; the room kept its point all along
  assert.equal(evaluate(M.setParam(open, walls[2], "roomBounding", true)).values(r).enclosed, true);
  assert.deepEqual(M.element(open, r).geom.point, [250, 200]);
});
test("separationLines", () => {
  let { p, l0, l1 } = house(), a, b, s;
  [p, a] = M.addRoom(p, { point: [100, 200], level: l0 }); [p, b] = M.addRoom(p, { point: [400, 200], level: l0 });
  [p, s] = M.addSeparation(p, { a: [300, 0], b: [300, 400], level: l0 });
  let ev = evaluate(p);
  near(ev.values(a).area, (300 - 9.5) * 381); near(ev.values(b).area, (490.5 - 300) * 381);
  near(ev.values(a).area + ev.values(b).area, 481 * 381);
  // a line on another level does nothing here
  ev = evaluate(M.setParam(p, s, "level", l1)); near(ev.values(a).area, 481 * 381);
  // a separation line that pokes in from a wall without closing anything changes no area
  let q; [q] = M.addSeparation(M.remove(p, [s]), { a: [250, 0], b: [250, 100], level: l0 });
  near(evaluate(q).values(a).area, 481 * 381);
});
test("columnsCutArea", () => {
  let { p, l0 } = house(), r, c1;
  [p] = M.loadFamily(p, "column.rect"); const t = typeNamed(p, "column", "type.column.40x40");
  [p, r] = M.addRoom(p, { point: [100, 100], level: l0 });
  [p, c1] = M.addColumn(p, { type: t, at: [250, 200] });               // free standing in the room
  [p] = M.addColumn(p, { type: t, at: [9.5 + 20, 9.5 + 20] });     // in the corner
  const ev = evaluate(p);
  near(ev.values(r).area, 481 * 381 - 2 * 1600, 1e-6);
  assert.equal(ev.room(r).holes.length, 1);
  // a column that does not bound rooms leaves the area
  near(evaluate(M.setParam(p, c1, "roomBounding", false)).values(r).area, 481 * 381 - 1600, 1e-6);
  // the room point inside a column: no room
  let q, inside; [q, inside] = M.addRoom(p, { point: [250, 200], level: l0 });
  assert.equal(evaluate(q).values(inside).enclosed, false);

});
test("computationHeight", () => {
  let { p, l0, walls } = house(), r;
  [p, r] = M.addRoom(p, { point: [250, 200], level: l0 });
  // a wall raised 150 cm off its level no longer bounds at the level's measuring height (0 + 1 cm) ...
  const raised = M.setParam(p, walls[0], "baseOffset", 150);
  assert.equal(evaluate(raised).values(r).enclosed, false);
  // ... until the level measures higher
  assert.equal(evaluate(M.setParam(raised, l0, "computationHeight", 200)).values(r).enclosed, true);
});
test("roomVolume", () => {
  let { p, l0, l1 } = house(), r, c;
  [p, r] = M.addRoom(p, { point: [250, 200], level: l0, values: { upperLimit: l1, limitOffset: -20 } });
  near(evaluate(p).values(r).volume, 481 * 381 * 280, 1e-3);
  [p, c] = M.addCeiling(p, { loop: [[0, 0], [500, 0], [500, 400], [0, 400]], level: l0, values: { heightOffset: 250 } });
  const ev = evaluate(p); near(ev.values(r).volume, 481 * 381 * 250, 1e-3); near(ev.values(r).unboundedHeight, 280);
  near(evaluate(M.setParam(p, c, "roomBounding", false)).values(r).volume, 481 * 381 * 280, 1e-3);
});
test("notEnclosedAndNumbers", () => {
  let p = M.createProject({ guid: "g" }), r1, r2;
  [p, r1] = M.addRoom(p, { point: [0, 0] }); [p, r2] = M.addRoom(p, { point: [500, 0] });
  const ev = evaluate(p); assert.equal(ev.values(r1).enclosed, false); assert.equal(ev.values(r1).area, 0);
  assert.notEqual(M.element(p, r1).values.number, M.element(p, r2).values.number);
  p = M.setParam(p, r1, "number", "101");
  let r3; [p, r3] = M.addRoom(p, { point: [900, 0] }); assert.equal(M.element(p, r3).values.number, "102");
});
done("rooms.test.mjs");
