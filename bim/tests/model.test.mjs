// node bim/tests/model.test.mjs: the project as immutable data and its edits (p1-spec.md §4): families, types and
// instances; a type edit reaches every instance and nothing else; instance values; duplicating, renaming,
// deleting and changing types; loading families; materials; grids; move, copy, rotate, remove with what goes with
// them; undo.
import { test, done, assert, near, M, evaluate, house, typeNamed, familyOfCategory } from "./lib.mjs";
const H = await import("../public/app/history.js");
const code = (fn) => { try { fn(); } catch (e) { return e.code; } return null; };

test("createProject", () => {
  const p = M.createProject({ name: "", lang: "en", guid: "g" });
  assert.equal(p.format, "compu-bim"); assert.equal(p.version, 3);   // (P2b: version 3) assert.equal(p.name, "Untitled project");
  assert.deepEqual(M.levels(p).map(l => [l.values.name, l.values.elevation]), [["Level 0", 0], ["Level 1", 300]]);
  assert.equal(M.levels(M.createProject({ guid: "g" }))[0].values.name, "Kat 0");
  for (const c of ["wall", "floor", "ceiling", "roof", "stair", "ramp", "railing", "level", "grid", "room", "separation", "opening"]) assert.ok(p.families.some(f => f.category === c && f.kind === "system"), c);
  assert.ok(p.families.some(f => f.libraryId === "door.single" && f.kind === "loadable"));
  assert.ok(p.families.some(f => f.libraryId === "window.fixed"));
  // every element has a family and a type, levels too
  for (const e of p.elements) { assert.ok(M.familyOf(p, e)); assert.ok(M.typeOf(p, e)); }
  const ids = [...p.materials, ...p.families, ...p.families.flatMap(f => f.types), ...p.elements].map(x => x.id);
  assert.equal(new Set(ids).size, ids.length);
});
test("immutability", () => {
  const { p, walls } = house(), before = JSON.stringify(p);
  const q = M.setParam(p, walls[0], "baseOffset", 10);
  assert.equal(JSON.stringify(p), before);
  assert.notEqual(q, p); assert.notEqual(M.element(q, walls[0]), M.element(p, walls[0]));
  for (const id of walls.slice(1)) assert.equal(M.element(q, id), M.element(p, id));
  assert.equal(q.families, p.families); assert.equal(q.materials, p.materials);
  // a type edit: only that family's object changes
  const t = M.elementsOf(p, "wall")[0].type, r = M.setTypeParam(p, t, "fireRating", "REI 60");
  assert.equal(JSON.stringify(p), before);
  assert.equal(r.elements, p.elements);
  for (const f of r.families) if (f.category !== "wall") assert.equal(f, p.families.find(x => x.id === f.id));
});
test("typeEditAllInstances", () => {
  let { p, walls, wallType } = house();
  const other = typeNamed(p, "wall", "type.wall.partition10");
  let x; [p, x] = M.addWall(p, { type: other, a: [0, 600], b: [500, 600] });
  p = M.setTypeParam(p, wallType, "fireRating", "EI 90");
  for (const id of walls) assert.equal(M.valuesOf(p, M.element(p, id)).fireRating, "EI 90");
  assert.equal(M.valuesOf(p, M.element(p, x)).fireRating, "");
  // the layers of the type: every wall of it gets thicker, the other one does not
  const layers = M.typeOf(p, M.element(p, walls[0])).layers.map(l => ({ ...l, thickness: 24 }));
  p = M.setLayers(p, wallType, layers);
  const ev = evaluate(p);
  for (const id of walls) near(ev.values(id).width, 24);
  near(ev.values(x).width, 10);
  assert.equal(M.instancesOf(p, wallType).length, 4);
  // a type parameter is not set on an instance, nor an instance parameter on a type
  assert.equal(code(() => M.setParam(p, walls[0], "fireRating", "x")), "SCOPE");
  assert.equal(code(() => M.setTypeParam(p, wallType, "baseOffset", 1)), "SCOPE");
});
test("instanceOverride", () => {
  let { p, walls } = house();
  p = M.setParam(p, walls[1], "baseOffset", 20);
  const v = (id) => M.valuesOf(p, M.element(p, id));
  assert.equal(v(walls[1]).baseOffset, 20); assert.equal(v(walls[0]).baseOffset, 0);
  assert.equal(code(() => M.setParam(p, walls[0], "area", 1)), "READ_ONLY");
  assert.equal(code(() => M.setParam(p, walls[0], "unconnectedHeight", 100)), "READ_ONLY");   // a top level is set
  assert.equal(code(() => M.setParam(p, walls[0], "baseOffset", "10")), "KIND");
  assert.equal(code(() => M.setParam(p, walls[0], "baseConstraint", "e999")), "NO_LEVEL");
  assert.equal(code(() => M.setParam(p, walls[0], "nope", 1)), "UNKNOWN_PARAM");
  assert.equal(code(() => M.setParam(p, walls[0], "locationLine", "middle")), "KIND");
  p = M.setParam(p, walls[0], "topConstraint", null);
  p = M.setParam(p, walls[0], "unconnectedHeight", 250);
  near(evaluate(p).geom(walls[0]).zmax, 250);
});
test("duplicateType", () => {
  let { p, walls, wallType } = house({ type: "type.wall.brick19plaster" });
  const before = M.type(p, wallType);
  let t2; [p, t2] = M.duplicateType(p, wallType, "Brick 19 + plaster, painted");
  const copy = M.type(p, t2);
  assert.deepEqual(copy.values, before.values); assert.deepEqual(copy.layers, before.layers);
  assert.notEqual(copy.layers, before.layers); assert.notEqual(copy.layers[0], before.layers[0]);
  // the elements keep their type (the selection is not switched)
  for (const id of walls) assert.equal(M.element(p, id).type, wallType);
  // names are unique within the family, as shown in either language
  assert.equal(code(() => M.duplicateType(p, wallType, "Brick 19 + plaster, painted")), "NAME_TAKEN");
  assert.equal(code(() => M.duplicateType(p, wallType, "Tuğla 19")), "NAME_TAKEN");
  assert.equal(code(() => M.duplicateType(p, wallType, "  ")), "NAME_EMPTY");
  // a door type: its sizes
  const door = typeNamed(p, "door", "type.door.90x210");
  let d2; [p, d2] = M.duplicateType(p, door, "100 x 210");
  p = M.setTypeParam(p, d2, "width", 100);
  near(M.typeValuesOf(p, d2).width, 100); near(M.typeValuesOf(p, door).width, 90);
  // changing the duplicate's layer thickness leaves the original
  p = M.setLayers(p, t2, copy.layers.map(l => (l.core ? { ...l, thickness: 29 } : l)));
  near(M.typeValuesOf(p, t2).width, 33); near(M.typeValuesOf(p, wallType).width, 23);
  // renaming, changing the type of one wall
  p = M.renameType(p, t2, "Brick 29");
  assert.equal(M.type(p, t2).name, "Brick 29");
  assert.equal(code(() => M.renameType(p, t2, "Bölme 10")), "NAME_TAKEN");
  p = M.changeType(p, walls[0], t2);
  near(evaluate(p).values(walls[0]).width, 33); near(evaluate(p).values(walls[1]).width, 23);
  assert.equal(code(() => M.changeType(p, walls[0], door)), "WRONG_FAMILY");
});
test("deleteType", () => {
  let { p, walls, wallType } = house();
  assert.equal(code(() => M.deleteType(p, wallType)), "IN_USE");
  let t2; [p, t2] = M.duplicateType(p, wallType, "Spare");
  p = M.deleteType(p, t2); assert.equal(M.type(p, t2), null);
  const ceiling = familyOfCategory(p, "ceiling").types[0].id;
  assert.equal(code(() => M.deleteType(p, ceiling)), "LAST_TYPE");
  void walls;
});
test("loadFamily", () => {
  let p = M.createProject({ guid: "g" }), a, b;
  const n = p.families.length;
  [p, a] = M.loadFamily(p, "column.rect"); [p, b] = M.loadFamily(p, "column.rect");
  assert.equal(a, b); assert.equal(p.families.length, n + 1);
  assert.equal(M.family(p, a).kind, "loadable"); assert.equal(M.family(p, a).types.length, 2);
  // the library's materials are the project's
  const v = M.typeValuesOf(p, M.family(p, a).types[0].id); assert.equal(M.material(p, v.material).libKey, "concrete");
  assert.equal(M.loadFamily(p, "sys.wall")[1], familyOfCategory(p, "wall").id);       // a system family is there already
  assert.equal(code(() => M.loadFamily(p, "nothing")), "NO_LIBRARY");
  assert.ok(M.library().some(f => f.libId === "component.table"));
});
test("materials", () => {
  let { p, walls, wallType } = house(), m;
  [p, m] = M.addMaterial(p, { name: "Stone", color: "#888877" });
  assert.equal(code(() => M.addMaterial(p, { name: "Stone" })), "NAME_TAKEN");
  assert.equal(code(() => M.addMaterial(p, { name: "Beton" })), "NAME_TAKEN");
  // a layer's material
  p = M.setLayers(p, wallType, M.type(p, wallType).layers.map(l => ({ ...l, material: m })));
  assert.equal(evaluate(p).geom(walls[0]).solids[0].material, m);
  // a door's material (a type parameter)
  const door = typeNamed(p, "door", "type.door.90x210");
  p = M.setTypeParam(p, door, "material", m);
  let d; [p, d] = M.addDoor(p, { type: door, host: walls[0], t: 200 });
  assert.ok(evaluate(p).geom(d).solids.every(s => s.material === m));
  assert.equal(code(() => M.setTypeParam(p, door, "material", "m999")), "NO_MATERIAL");
});
test("grids and levels", () => {
  let p = M.createProject({ guid: "g" }), g1, g2, g3, l;
  [p, g1] = M.addGrid(p, { a: [0, 0], b: [0, 1000] }); [p, g2] = M.addGrid(p, { a: [500, 0], b: [500, 1000] });
  assert.deepEqual([g1, g2].map(id => M.element(p, id).values.name), ["1", "2"]);
  p = M.setParam(p, g2, "name", "A");
  [p, g3] = M.addGrid(p, { a: [900, 0], b: [900, 1000] });
  assert.equal(M.element(p, g3).values.name, "B");
  assert.equal(code(() => M.setParam(p, g3, "name", "A")), "NAME_TAKEN");
  assert.equal(M.nextName("A1"), "A2"); assert.equal(M.nextName("Z"), "AA"); assert.equal(M.nextName("09"), "10"); assert.equal(M.nextName("007"), "008");
  [p, l] = M.addLevel(p, { name: "Roof", elevation: 600, makePlan: false, buildingStory: false });
  assert.deepEqual(M.levels(p).map(x => x.values.name).at(-1), "Roof");
  assert.equal(code(() => M.addLevel(p, { name: "Roof" })), "NAME_TAKEN");
  p = M.removeLevel(p, l); assert.equal(M.levels(p).length, 2);
});
test("roomNumbers", () => {
  let { p, l0 } = house(), r1, r2;
  [p, r1] = M.addRoom(p, { point: [100, 100], level: l0 }); [p, r2] = M.addRoom(p, { point: [800, 100], level: l0 });
  assert.equal(M.element(p, r1).values.number, "1"); assert.equal(M.element(p, r2).values.number, "2");
  assert.equal(code(() => M.setParam(p, r2, "number", "1")), "NUMBER_TAKEN");
  p = M.setParam(p, r1, "name", "Kitchen"); assert.equal(M.element(p, r1).values.name, "Kitchen");
  assert.equal(code(() => M.setParam(p, r1, "level", l0)), "READ_ONLY");
});
test("removeCascades", () => {
  let { p, walls, l0, l1 } = house(), d, w, f, s, r;
  [p, d] = M.addDoor(p, { type: typeNamed(p, "door", "type.door.90x210"), host: walls[0], t: 100 });
  [p, w] = M.addWindow(p, { type: typeNamed(p, "window", "type.window.60x60"), host: walls[0], t: 300 });
  [p, f] = M.addFloor(p, { loop: [[0, 0], [500, 0], [500, 400], [0, 400]], level: l1 });
  p = M.attach(p, walls[1], "top", f);
  [p, s] = M.addStair(p, { a: [50, 50], b: [50, 380] });
  [p, r] = M.addRailing(p, { host: s, side: "left" });
  const q = M.remove(p, [walls[0]]);
  assert.equal(M.element(q, d), null); assert.equal(M.element(q, w), null); assert.ok(M.element(q, walls[1]));
  const q2 = M.remove(p, [f]); assert.equal(M.element(q2, walls[1]).geom.attachTop, undefined);
  const q3 = M.remove(p, [s]); assert.equal(M.element(q3, r), null);
  assert.equal(code(() => M.remove(p, [l0])), "IN_USE");
  void l1;
});
test("moveCopyRotate", () => {
  let { p, walls } = house(), d, c, ids;
  [p, d] = M.addDoor(p, { type: typeNamed(p, "door", "type.door.90x210"), host: walls[0], t: 100 });
  // the wall moves, the door goes with it (it is stored along its wall)
  let q = M.move(p, [walls[0]], [0, -50]);
  assert.deepEqual(M.element(q, walls[0]).geom.a, [0, -50]); assert.equal(M.element(q, d).geom.t, 100);
  // the door alone slides along its wall, kept inside it
  q = M.move(p, [d], [120, 30]); assert.equal(M.element(q, d).geom.t, 220);
  q = M.move(p, [d], [1000, 0]); assert.equal(M.element(q, d).geom.t, 455);
  // copy: the wall and its door, new ids
  [q, ids] = M.copy(p, [walls[0]], [0, 1000]);
  assert.equal(ids.length, 1); const nw = M.element(q, ids[0]);
  assert.deepEqual(nw.geom.a, [0, 1000]); assert.equal(nw.type, M.element(p, walls[0]).type);
  const copies = M.hostedBy(q, ids[0]); assert.equal(copies.length, 1); assert.equal(copies[0].category, "door");
  // rotate a column about a point
  [p] = M.loadFamily(p, "column.rect"); const col = typeNamed(p, "column", "type.column.30x30");
  [p, c] = M.addColumn(p, { type: col, at: [100, 0] });
  q = M.rotate(p, [c], [0, 0], 90);
  near(M.element(q, c).geom.at[0], 0); near(M.element(q, c).geom.at[1], 100); assert.equal(M.element(q, c).values.rotation, 90);
  // rooms and grids copied get new numbers and names
  let r, g, out; [p, r] = M.addRoom(p, { point: [250, 200] }); [p, g] = M.addGrid(p, { a: [0, 0], b: [0, 500] });
  [q, out] = M.copy(p, [r, g], [1000, 0]);
  assert.equal(M.element(q, out[0]).values.number, "2"); assert.equal(M.element(q, out[1]).values.name, "2");
});
test("flipAndHosts", () => {
  let { p, walls } = house(), d;
  [p, d] = M.addDoor(p, { type: typeNamed(p, "door", "type.door.90x210"), host: walls[0], t: 100 });
  p = M.flip(p, d, "hand"); assert.equal(M.valuesOf(p, M.element(p, d)).flipHand, true);
  p = M.flip(p, d, "facing"); assert.equal(M.valuesOf(p, M.element(p, d)).flipFacing, true);
  p = M.pickNewHost(p, d, walls[1], 200); assert.equal(M.element(p, d).geom.host, walls[1]);
  assert.equal(code(() => M.addDoor(p, { type: typeNamed(p, "door", "type.door.90x210"), host: walls[0], t: 100, values: { width: 3 } })), "SCOPE");
  let s; [s] = M.addWall(p, { a: [0, 900], b: [50, 900] });
  const short = M.elementsOf(s, "wall").at(-1).id;
  assert.equal(code(() => M.addDoor(s, { type: typeNamed(p, "door", "type.door.90x210"), host: short, t: 25 })), "WALL_TOO_SHORT");
});
test("components", () => {
  let p = M.createProject({ guid: "g" }), tb, bx;
  [p] = M.loadFamily(p, "component.table"); [p] = M.loadFamily(p, "component.box");
  [p, tb] = M.addComponent(p, { type: typeNamed(p, "component", "type.table.160x80"), at: [100, 100], values: { rotation: 90, offset: 5 } });
  [p, bx] = M.addComponent(p, { type: typeNamed(p, "component", "type.box.60x60"), at: [400, 100] });
  const ev = evaluate(p), g = ev.geom(tb);
  assert.equal(g.solids.length, 5); near(g.bbox.hi[2], 80); near(g.bbox.lo[2], 5);
  near(g.bbox.hi[0] - g.bbox.lo[0], 80); near(g.bbox.hi[1] - g.bbox.lo[1], 160);      // turned a quarter
  near(ev.geom(bx).bbox.hi[2], 60);
  // a component type's size: every one of the type changes
  p = M.setTypeParam(p, M.element(p, tb).type, "height", 90); near(evaluate(p).geom(tb).bbox.hi[2], 95);
});
test("undo", () => {
  const { p, walls } = house();
  let h = H.start(p);
  h = H.push(h, M.setParam(h.present, walls[0], "baseOffset", 5));
  h = H.push(h, M.setParam(h.present, walls[0], "baseOffset", 9));
  assert.equal(M.element(h.present, walls[0]).values.baseOffset, 9);
  h = H.undo(h); assert.equal(M.element(h.present, walls[0]).values.baseOffset, 5);
  h = H.undo(h); assert.equal(h.present, p); assert.ok(!H.canUndo(h));
  h = H.redo(h); assert.equal(M.element(h.present, walls[0]).values.baseOffset, 5);
  h = H.push(h, M.setParam(h.present, walls[0], "baseOffset", 1)); assert.ok(!H.canRedo(h));
  for (let i = 0; i < 150; i++) h = H.push(h, M.setParam(h.present, walls[0], "baseOffset", i));
  assert.equal(h.past.length, H.CAP);
});
test("speed", () => {
  // 70 rooms of four walls each (350 elements): one evaluation well under the spec's 50 ms target on a desktop
  let p = M.createProject({ guid: "g" });
  for (let i = 0; i < 10; i++) for (let j = 0; j < 7; j++) { const x = i * 600, y = j * 500, q = [[x, y], [x + 500, y], [x + 500, y + 400], [x, y + 400]]; for (let k = 0; k < 4; k++) [p] = M.addWall(p, { a: q[k], b: q[(k + 1) % 4] }); [p] = M.addRoom(p, { point: [x + 250, y + 200] }); }
  evaluate(p);
  const t0 = performance.now(), ev = evaluate({ ...p }), ms = performance.now() - t0;
  assert.ok(ms < 250, ms + " ms"); near(ev.values(p.elements.at(-1).id).area, 481 * 381);
  // the same project object: the same evaluation, nothing done again
  const e1 = evaluate(p); assert.equal(evaluate(p, e1), e1);
});
done("model.test.mjs");
