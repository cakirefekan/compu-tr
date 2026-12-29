// node bim/tests/lesson-a-kernel.test.mjs: the tutorials of lessons 01, 02 and 03 replayed through the kernel, with the
// same calls the interface makes (tools.js: a rectangle of walls goes clockwise, a new shaft starts 50 cm under its
// base level, a roof from walls sits on their top). Every number the tutorials print is checked here, and the tool's
// own IFC export of each finished model must pass the lesson file check (the expectations of
// public/app/check/lessons.js): what the student downloads in the last step is what the check page asks for.
import { test, done, assert, near, M, evaluate, typeNamed } from "./lib.mjs";
const { ifc } = await import("../public/app/ifc.js");
const { checkLesson, checkTask, report } = await import("../public/app/check/ifccheck.js");
const { EXPECT } = await import("../public/app/check/lessons.js");
const expectOf = (lesson) => EXPECT[lesson];
const m2 = (x) => x / 1e4;
const errors = (r) => r.results.filter(x => !x.ok && x.severity === "error").map(x => x.id);

// the start of both tutorials: New, four walls with one rectangle (0,0)-(800,600), a floor from the walls
function shell() {
  let p = M.createProject({ name: "L0x", guid: "lesson-a", date: new Date(0) });
  const [l0, l1] = M.levels(p).map(l => l.id), type = typeNamed(p, "wall", "type.wall.brick19plaster");
  const loop = [[0, 0], [0, 600], [800, 600], [800, 0]], walls = [];        // tools.js cwLoop of (0,0)-(800,600)
  for (let i = 0; i < 4; i++) { let id; [p, id] = M.addWall(p, { type, a: loop[i], b: loop[(i + 1) % 4], level: l0, values: { topConstraint: l1 } }); walls.push(id); }
  let f0; [p, f0] = M.addFloor(p, { loop: M.roofFromWalls(p, evaluate(p), { wallIds: walls }).map(e => e.a), level: l0 });
  const byLine = (x0, y0, x1, y1) => walls.find(w => { const g = M.element(p, w).geom; return (g.a[0] === x0 && g.a[1] === y0 && g.b[0] === x1 && g.b[1] === y1) || (g.b[0] === x0 && g.b[1] === y0 && g.a[0] === x1 && g.a[1] === y1); });
  return { p, l0, l1, walls, f0, south: byLine(0, 0, 800, 0), north: byLine(0, 600, 800, 600), east: byLine(800, 0, 800, 600), west: byLine(0, 0, 0, 600) };
}

// lesson 01: levels, grids, the layered type L01-EXT, four walls drawn clockwise on the grids, a floor from the walls,
// a door, a window of a duplicated type, a room, the type change (insulation 5 -> 8 cm) and the one wall to Parapet
test("lesson 01 tutorial", () => {
  let p = M.createProject({ name: "L01 House", guid: "lesson-01", date: new Date(0) }), par, id, wt, d, w, wy, r;
  const [l0, l1] = M.levels(p).map(l => l.id);
  assert.deepEqual(M.levels(p).map(l => l.values.elevation), [0, 300]);
  [p, par] = M.addLevel(p, { name: "Parapet", elevation: 360, buildingStory: false, makePlan: false });
  // 3. grids: 1, 2 by themselves, the third renamed A, the fourth B by itself
  const g = []; for (const [a, b] of [[[0, -100], [0, 700]], [[800, -100], [800, 700]], [[-100, 0], [900, 0]]]) { [p, id] = M.addGrid(p, { a, b }); g.push(id); }
  assert.deepEqual(g.map(x => M.element(p, x).values.name), ["1", "2", "3"]);
  p = M.setParam(p, g[2], "name", "A"); [p, id] = M.addGrid(p, { a: [-100, 600], b: [900, 600] });
  assert.equal(M.element(p, id).values.name, "B");
  // 4. the type: plaster 3 (finish 2), insulation 5, brick 19 (core), plaster 2
  [p, wt] = M.duplicateType(p, typeNamed(p, "wall", "type.wall.brick19plaster"), "L01-EXT");
  const mat = (k) => p.materials.find(m => m.libKey === k).id;
  const layers = (ins) => [{ function: "finish2", material: mat("plaster"), thickness: 3, core: false }, { function: "thermal", material: mat("insulation"), thickness: ins, core: false },
    { function: "structure", material: mat("brick"), thickness: 19, core: true }, { function: "finish1", material: mat("plaster"), thickness: 2, core: false }];
  p = M.setLayers(p, wt, layers(5)); assert.equal(M.type(p, wt).layers.reduce((s, l) => s + l.thickness, 0), 29);
  assert.throws(() => M.setLayers(p, wt, layers(0.2)), "a 0.2 cm layer is refused");
  // 5. four walls, A/1 -> B/1 -> B/2 -> A/2 (clockwise), Level 0 to Level 1
  const pts = [[0, 0], [0, 600], [800, 600], [800, 0]], walls = [];
  for (let i = 0; i < 4; i++) { [p, id] = M.addWall(p, { type: wt, a: pts[i], b: pts[(i + 1) % 4], level: l0, values: { topConstraint: l1 } }); walls.push(id); }
  const wall = (x0, y0, x1, y1) => walls.find(x => { const q = M.element(p, x).geom; return q.a[0] === x0 && q.a[1] === y0 && q.b[0] === x1 && q.b[1] === y1; });
  const onA = wall(800, 0, 0, 0), on2 = wall(800, 600, 800, 0), onB = wall(0, 600, 800, 600);
  assert.equal(evaluate(p).values(onA).unconnectedHeight, 300);
  // 6. the floor from the walls
  [p] = M.addFloor(p, { type: typeNamed(p, "floor", "type.floor.rc15"), loop: M.roofFromWalls(p, evaluate(p), { wallIds: walls }).map(e => e.a), level: l0 });
  // 7. the door on grid A, the window type 120 x 120 on grid 2, sill 90, head 210
  [p, d] = M.addDoor(p, { type: typeNamed(p, "door", "type.door.90x210"), host: onA, t: 400 });
  [p, wy] = M.duplicateType(p, typeNamed(p, "window", "type.window.120x150"), "120 × 120"); p = M.setTypeParam(p, wy, "height", 120);
  [p, w] = M.addWindow(p, { type: wy, host: on2, t: 300 }); p = M.setParam(p, w, "sillHeight", 90);
  assert.equal(evaluate(p).values(w).headHeight, 210);
  // 8. the room: about 44.02 m2 between the inner finish faces
  [p, r] = M.addRoom(p, { point: [400, 300], level: l0, values: { name: "Living" } });
  assert.equal(evaluate(p).values(r).number, "1"); near(evaluate(p).values(r).area, 771 * 571, 1e-6, "room 44.02");
  // 9. the type change: insulation 8 cm, all four walls 32 cm, the room 43.62 m2
  p = M.setLayers(p, wt, layers(8)); near(evaluate(p).values(r).area, 768 * 568, 1e-6, "room 43.62");
  // 10. one wall to Parapet
  p = M.setParam(p, onB, "topConstraint", par); assert.equal(evaluate(p).values(onB).unconnectedHeight, 360);
  // 12. the export passes the lesson file check, warnings included
  const res = checkTask(ifc(p, evaluate(p), { date: new Date(0), lang: "en" }));
  assert.ok(res.ok, report(res, "en")); assert.deepEqual(res.results.filter(x => !x.ok).map(x => x.id), [], report(res, "en"));
});

test("lesson 02 tutorial", () => {
  let { p, l0, l1, f0, south } = shell(), f1, op, sh, c, tb, bx, ev;
  ev = evaluate(p);
  near(ev.values(f0).area, 823 * 623, 1e-6, "floor from walls 51.27");
  [p, f1] = M.addFloor(p, { loop: [[0, 0], [800, 0], [800, 600], [0, 600]], level: l1 });
  near(evaluate(p).values(f1).area, 480000, 1e-6, "sketched floor 48.00");
  // 3. the wall opening
  near(evaluate(p).values(south).area, 240000, 1e-6, "south wall 24.00 before the opening");
  [p, op] = M.addWallOpening(p, { host: south, t: 600 });
  p = M.setParam(p, op, "width", 100); p = M.setParam(p, op, "height", 120); p = M.setParam(p, op, "sillHeight", 90);
  ev = evaluate(p); near(ev.values(south).area, 228000, 1e-6, "south wall 22.80"); assert.deepEqual(ev.issuesOf(op), []);
  assert.ok(evaluate(M.setParam(p, op, "height", 250)).issuesOf(op).some(i => i.key === "issue.OPENING_OUTSIDE"), "opening beyond the wall");
  // 4. the shaft
  [p, sh] = M.addShaft(p, { loop: [[500, 400], [600, 400], [600, 500], [500, 500]], values: { baseOffset: -50 } });
  ev = evaluate(p);
  assert.equal(ev.values(sh).baseConstraint, l0); assert.equal(ev.values(sh).topConstraint, l1); assert.equal(ev.values(sh).topOffset, 0);
  near(ev.values(f0).area, 823 * 623 - 10000, 1e-6, "lower floor 50.27"); near(ev.values(f1).area, 470000, 1e-6, "upper floor 47.00");
  near(evaluate(M.setParam(p, sh, "baseOffset", 0)).values(f0).area, 823 * 623, 1e-6, "a shaft starting on the floor's top face does not cut it");
  near(evaluate(M.setParam(p, sh, "topOffset", -30)).values(f1).area, 480000, 1e-6, "top at +270 misses the upper floor");
  // 5. the ceiling
  const loop = M.autoCeilingLoop(p, ev, { level: l0, point: [200, 300] }); assert.ok(loop);
  [p, c] = M.addCeiling(p, { type: typeNamed(p, "ceiling", "type.ceiling.suspended2"), loop, level: l0 });
  ev = evaluate(p);
  assert.equal(ev.values(c).heightOffset, 260); assert.equal(ev.values(c).thickness, 2);
  near(ev.values(c).area, 777 * 577 - 10000, 1e-6, "ceiling 43.83");
  const q = M.setParam(p, sh, "topOffset", -50), evq = evaluate(q);
  near(evq.values(c).area, 777 * 577, 1e-6, "shaft top at +250: ceiling whole"); near(evq.values(f1).area, 480000, 1e-6);
  // 6. the components
  p = M.loadFamily(p, "component.table")[0];
  [p, tb] = M.addComponent(p, { type: typeNamed(p, "component", "type.table.160x80"), at: [300, 300], level: l0 });
  p = M.setParam(p, tb, "rotation", 90);
  p = M.loadFamily(p, "component.box")[0];
  [p, bx] = M.addComponent(p, { type: typeNamed(p, "component", "type.box.60x60"), at: [200, 200], level: l1 });
  ev = evaluate(p);
  assert.equal(ev.values(tb).level, l0); assert.equal(ev.values(tb).offset, 0); assert.equal(ev.values(bx).level, l1);
  // 7. the export passes the task's checker, warnings included
  const r = checkLesson(ifc(p, ev, { date: new Date(0), lang: "en" }), expectOf("02-openings-ceilings-components"));
  assert.ok(r.ok, report(r, "en")); assert.deepEqual(r.results.filter(x => !x.ok).map(x => x.id), [], report(r, "en"));
});

test("lesson 02: the automatic ceiling ignores a room separation line (the tool's rule)", () => {
  let { p, l0 } = shell(), sep;
  [p, sep] = M.addSeparation(p, { a: [400, 0], b: [400, 600], level: l0 });
  const ev = evaluate(p), loop = M.autoCeilingLoop(p, ev, { level: l0, point: [200, 300] });
  const xs = loop.map(q => q[0]);
  near(Math.max(...xs) - Math.min(...xs), 777, 1e-6, "the automatic ceiling ignores the separation line");
  const room = ev.boundaryAt(l0, [200, 300]), rx = room.loop.map(q => q[0]);
  assert.ok(Math.max(...rx) - Math.min(...rx) < 700, "rooms still stop at the line");
});

test("lesson 03 tutorial", () => {
  let { p, l0, l1, f0, east, west, north } = shell(), r, ev = evaluate(p);
  // 2. the roof from the walls, overhang 50, slope 30, not to the core; and the core experiment
  const edgesCore = M.roofFromWalls(p, ev, { wallIds: [north, east, west].concat(p.elements.filter(e => e.category === "wall" && ![north, east, west].includes(e.id)).map(e => e.id)), overhang: 50, slope: 30, extendToCore: true });
  assert.ok(edgesCore.every(e => [809.5, -9.5, 609.5].includes(e.a[0]) && [809.5, -9.5, 609.5].includes(e.a[1])), "core corners at 809.5 / -9.5");
  const walls = p.elements.filter(e => e.category === "wall").map(e => e.id);
  const edges = M.roofFromWalls(p, ev, { wallIds: walls, overhang: 50, slope: 30 });
  const v = ev.values(walls[0]);
  [p, r] = M.addRoof(p, { type: typeNamed(p, "roof", "type.roof.timber20"), edges, level: v.topConstraint, values: { baseOffset: v.topOffset, slope: 30 } });
  ev = evaluate(p);
  assert.equal(ev.values(r).baseLevel, l1); assert.equal(ev.values(r).baseOffset, 0); assert.equal(ev.geom(r).roof.form, "hip");
  near(ev.values(r).area, 923 * 723 / Math.cos(Math.PI / 6), 1e-3, "roof 77.06");
  // 3. the gable: the edges that start at (811.5, -11.5) and (-11.5, 611.5)
  const at = (x, y) => M.element(p, r).geom.edges.findIndex(e => Math.abs(e.a[0] - x) < 1e-6 && Math.abs(e.a[1] - y) < 1e-6);
  const iE = at(811.5, -11.5), iW = at(-11.5, 611.5), iS = at(-11.5, -11.5);
  assert.ok(iE >= 0 && iW >= 0 && iS >= 0, "the corners the tutorial names");
  assert.equal(M.element(p, r).geom.edges[iE].b[0], 811.5, "the east edge runs north"); assert.equal(M.element(p, r).geom.edges[iW].b[0], -11.5, "the west edge runs south");
  p = M.setRoofEdge(p, r, iE, { definesSlope: false }); p = M.setRoofEdge(p, r, iW, { definesSlope: false });
  ev = evaluate(p); assert.equal(ev.geom(r).roof.form, "gable"); near(ev.values(r).area, 923 * 723 / Math.cos(Math.PI / 6), 1e-3, "gable area unchanged");
  assert.deepEqual(evaluate(M.setRoofEdge(p, r, iS, { slope: 45 })).issuesOf(r), [], "one edge at 45°");
  // 4. attach the gable walls' tops
  near(ev.values(east).area, 180000, 1e-6, "east wall 18.00 before");
  p = M.attach(p, east, "top", r); p = M.attach(p, west, "top", r); ev = evaluate(p);
  assert.equal(ev.values(east).topAttached, true);
  near(m2(ev.values(east).area), 23.94, 0.005, "east wall 23.94"); near(m2(ev.values(west).area), 23.94, 0.005);
  near(m2(ev.values(north).area), 24, 1e-9, "eaves wall 24.00");
  const eaves = evaluate(M.attach(p, north, "top", r));
  near(eaves.geom(north).zmax, 312, 0.5, "an attached eaves wall rises to about 312"); near(m2(eaves.values(north).area), 24.99, 0.005);
  const steeper = evaluate(M.setParam(p, r, "slope", 35));
  near(m2(steeper.values(east).area), 25.42, 0.005, "slope 35: 25.42");
  const det = evaluate(M.detach(p, east, "top"));
  near(det.geom(east).zmax, 300, 1e-9); assert.equal(det.values(east).topAttached, false); near(m2(det.values(east).area), 18, 1e-9);
  // 5. the base on the floor
  const based = evaluate(M.setParam(M.attach(p, north, "base", f0), f0, "heightOffset", 15));
  near(based.geom(north).zb, 15, 1e-9); assert.equal(based.values(north).baseAttached, true); near(m2(based.values(north).area), 22.8, 1e-9);
  assert.throws(() => M.attach(p, north, "base", r), (e) => e.code === "ATTACH_HOST", "a base attaches only to a floor");
  // 6. the export passes the task's checker
  const res = checkLesson(ifc(p, ev, { date: new Date(0), lang: "en" }), expectOf("03-roofs-attach"));
  assert.ok(res.ok, report(res, "en")); assert.deepEqual(res.results.filter(x => !x.ok).map(x => x.id), [], report(res, "en"));
  // and the model before the attach step fails it, with the hint
  const loose = M.detach(M.detach(p, east, "top"), west, "top");
  const before = checkLesson(ifc(loose, evaluate(loose), { date: new Date(0) }), expectOf("03-roofs-attach"));
  assert.ok(errors(before).includes("attached"));
});

done("lesson-a-kernel.test.mjs");
