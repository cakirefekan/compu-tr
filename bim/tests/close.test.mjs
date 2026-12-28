// node bim/tests/close.test.mjs: the tool gaps the P1 lessons found, closed in the kernel (bim/lessons/README.md,
// "Tool gaps"): Moves With Grids, a wall opening's place along its wall, project materials duplicated and renamed, a
// material parameter made an instance parameter (geometry and IFC follow), two rooms in one region, attaching
// several walls at once, and the automatic ceiling that ignores separation lines.
import { test, done, assert, near, M, evaluate, house, typeNamed } from "./lib.mjs";
const { ifc } = await import("../public/app/ifc.js");

function gridsAndColumn() {
  let p = M.createProject({ name: "T", guid: "g", date: new Date(0) }), A, B, c, free;
  [p, A] = M.addGrid(p, { a: [0, -100], b: [0, 700] });          // x = 0
  [p, B] = M.addGrid(p, { a: [-100, 0], b: [900, 0] });          // y = 0
  p = M.loadFamily(p, "column.rect")[0];
  const ty = p.families.find(f => f.category === "column").types[0].id;
  [p, c] = M.addColumn(p, { type: ty, at: [0, 0] });
  [p, free] = M.addColumn(p, { type: ty, at: [300, 300] });
  return { p, A, B, c, free, ty };
}
test("Moves With Grids: a column on a grid crossing follows a moved grid", () => {
  let { p, A, B, c, free } = gridsAndColumn();
  assert.equal(evaluate(p).values(c).movesWithGrids, true, "on by default");
  p = M.move(p, [A], [250, 0]);
  assert.deepEqual(M.element(p, c).geom.at, [250, 0]);
  assert.deepEqual(M.element(p, free).geom.at, [300, 300], "a column on no grid stays");
  p = M.reshape(p, B, { a: [-100, 100], b: [900, 100] });
  near(M.element(p, c).geom.at[1], 100, 1e-9, "dragging a grid's ends moves it too"); near(M.element(p, c).geom.at[0], 250, 1e-9);
  p = M.rotate(p, [A], [250, 100], 90);                            // A now lies along y = 100: parallel to B
  assert.ok(M.element(p, c).geom.at.every(Number.isFinite), "parallel grids: the column stays on the one it can");
});
test("Moves With Grids off: the column stays", () => {
  let { p, A, c } = gridsAndColumn();
  p = M.setParam(p, c, "movesWithGrids", false);
  p = M.move(p, [A], [250, 0]);
  assert.deepEqual(M.element(p, c).geom.at, [0, 0]);
});
test("Moves With Grids: grid and column moved together move once", () => {
  let { p, A, c } = gridsAndColumn();
  p = M.move(p, [A, c], [100, 0]);
  assert.deepEqual(M.element(p, c).geom.at, [100, 0]);
});
test("a column on one grid keeps its place along it", () => {
  let { p, A, ty } = gridsAndColumn(), k;
  [p, k] = M.addColumn(p, { type: ty, at: [0, 300] });
  p = M.move(p, [A], [50, 0]);
  near(M.element(p, k).geom.at[0], 50, 1e-9); near(M.element(p, k).geom.at[1], 300, 1e-9);
});
test("a wall opening's place along its wall (reshape t)", () => {
  let { p, walls } = house(), op;
  [p, op] = M.addWallOpening(p, { host: walls[0], t: 100, values: { width: 100, height: 120, sillHeight: 90 } });
  p = M.reshape(p, op, { t: 250 });
  assert.equal(M.element(p, op).geom.t, 250);
  assert.throws(() => M.reshape(p, op, { t: 20 }), /RANGE/, "the opening would leave its wall");
  assert.throws(() => M.reshape(p, op, { t: "x" }), /KIND/);
});
test("materials: duplicate, rename, colour", () => {
  let p = M.createProject({ name: "T", guid: "g", date: new Date(0) }), id;
  const m0 = p.materials[0];
  [p, id] = M.duplicateMaterial(p, m0.id, "L07-GYPSUM");
  assert.equal(M.material(p, id).color, m0.color);
  p = M.renameMaterial(p, id, "L07-GYPSUM-2");
  assert.equal(M.material(p, id).name, "L07-GYPSUM-2");
  assert.throws(() => M.renameMaterial(p, id, ""), /NAME_EMPTY/);
  assert.throws(() => M.duplicateMaterial(p, id, "L07-GYPSUM-2"), /NAME_TAKEN/);
  p = M.setMaterialColor(p, id, "#112233"); assert.equal(M.material(p, id).color, "#112233");
});
test("a material parameter made an instance parameter: elements differ, geometry and IFC follow", () => {
  let { p, walls } = house({ type: "type.wall.brick19plaster", w: 800 }), d1, d2, wood;
  const door = typeNamed(p, "door", "type.door.90x210"), fam = M.familyOf(p, M.type(p, door));
  [p, d1] = M.addDoor(p, { type: door, host: walls[0], t: 150 });
  [p, d2] = M.addDoor(p, { type: door, host: walls[0], t: 500 });
  [p, wood] = M.duplicateMaterial(p, p.materials[0].id, "L07-WOOD");
  const before = evaluate(p).values(d1).material;
  p = M.setParamScope(p, fam.id, "material", "instance");
  assert.equal(evaluate(p).values(d1).material, before, "each element keeps its type's value");
  p = M.setParam(p, d2, "material", wood);
  const ev = evaluate(p);
  assert.equal(ev.values(d2).material, wood); assert.equal(ev.values(d1).material, before);
  assert.ok(ev.geom(d2).solids.some(s => s.material === wood), "the leaf uses the element's material");
  const text = ifc(p, ev, { date: new Date(0), lang: "en" });
  assert.ok(text.includes("'L07-WOOD'"), "the occurrence's material in the IFC");
  assert.throws(() => M.setParamScope(p, M.familyOf(p, M.element(p, walls[0])).id, "material", "instance"), /SYSTEM_FAMILY|UNKNOWN_PARAM/);
  p = M.setParamScope(p, fam.id, "material", "type");
  assert.equal(evaluate(p).values(d1).material, before, "back to type: the type takes its first element's value");
});
test("two rooms in one enclosed region: a warning on each", () => {
  let { p, l0 } = house(), r1, r2;
  [p, r1] = M.addRoom(p, { point: [100, 100], level: l0 });
  [p, r2] = M.addRoom(p, { point: [400, 300], level: l0 });
  const ev = evaluate(p);
  assert.ok(ev.issuesOf(r1).some(i => i.key === "issue.ROOM_SHARED")); assert.ok(ev.issuesOf(r2).some(i => i.key === "issue.ROOM_SHARED"));
  let q; [q] = M.addSeparation(p, { a: [250, 0], b: [250, 400], level: l0 });
  assert.ok(!evaluate(q).issuesOf(r1).some(i => i.key === "issue.ROOM_SHARED"), "a separation line between them: no warning");
});
test("attach several walls to a roof at once (the properties panel reduces over the selection)", () => {
  let { p, l1, walls } = house(), roof;
  [p, roof] = M.addRoof(p, { edges: M.edgesFromLoop([[0, 0], [500, 0], [500, 400], [0, 400]], { slope: 30, overhang: 0 }), level: l1 });
  p = walls.reduce((r, w) => M.attach(r, w, "top", roof), p);
  assert.ok(walls.every(w => M.element(p, w).geom.attachTop === roof));
});
test("automatic ceiling ignores a separation line, rooms do not", () => {
  let { p, l0 } = house();
  [p] = M.addSeparation(p, { a: [250, 0], b: [250, 400], level: l0 });
  const ev = evaluate(p), loop = M.autoCeilingLoop(p, ev, { level: l0, point: [100, 100] }), xs = loop.map(q => q[0]);
  assert.ok(Math.max(...xs) - Math.min(...xs) > 400);
  const r = ev.boundaryAt(l0, [100, 100]).loop.map(q => q[0]); assert.ok(Math.max(...r) - Math.min(...r) < 260);
});
done("close.test.mjs");
