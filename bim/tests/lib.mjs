// The bim tests' small harness: test(name, fn) runs fn at once and counts; done(file) prints the tally and fails the
// process when a test failed. Names are what bim/tests/coverage.json refers to ("model.test.mjs#duplicateType").
// fixture: a project of four walls round a 5 x 4 m room, two levels.
import assert from "node:assert/strict";
export { assert };
const A = new URL("../public/app/", import.meta.url);
export const M = await import(new URL("model.js", A));
export const { evaluate } = await import(new URL("evaluate.js", A));
let passed = 0, failed = 0;
export function test(name, fn) {
  try { fn(); passed++; } catch (e) { failed++; console.error("FAIL " + name + ": " + (e && e.stack || e)); }
}
export function done(file) { console.log(`${file}: ${passed} passed${failed ? ", " + failed + " FAILED" : ""}`); if (failed) process.exitCode = 1; }
export const near = (a, b, tol = 1e-6, what = "") => assert.ok(Math.abs(a - b) <= tol, `${what} ${a} != ${b}`);
export const typeNamed = (p, category, nameKey) => { for (const f of p.families) if (f.category === category) for (const t of f.types) if (t.name === nameKey) return t.id; throw new Error("no type " + nameKey); };
export const familyOfCategory = (p, category) => p.families.find(f => f.category === category);
// a box room (drawn clockwise with cw: then the walls' outer faces look out): four walls of a type (default the first wall type) on level 0, top at level 1
export function house({ type, w = 500, d = 400, values = {}, cw = false } = {}) {
  let p = M.createProject({ name: "Test", guid: "test-guid", date: new Date(0) });
  const [l0, l1] = M.levels(p).map(l => l.id), t = type ? typeNamed(p, "wall", type) : familyOfCategory(p, "wall").types[0].id;
  const pts = cw ? [[0, 0], [0, d], [w, d], [w, 0]] : [[0, 0], [w, 0], [w, d], [0, d]], walls = [];
  for (let i = 0; i < 4; i++) { let id; [p, id] = M.addWall(p, { type: t, a: pts[i], b: pts[(i + 1) % 4], level: l0, values: { topConstraint: l1, ...values } }); walls.push(id); }
  return { p, l0, l1, walls, pts, wallType: t };
}
// a project with one of everything P1 makes (the file and IFC tests): returns {p, ids}
export function example() {
  let { p, l0, l1, walls } = house({ type: "type.wall.brick19plaster", cw: true, w: 800, d: 600 }), id;
  const ids = { walls, l0, l1 };
  const add = (k, [q, x]) => { p = q; ids[k] = x; return x; };
  const door = typeNamed(p, "door", "type.door.90x210"), win = typeNamed(p, "window", "type.window.120x150");
  add("door", M.addDoor(p, { type: door, host: walls[0], t: 150 }));
  add("window", M.addWindow(p, { type: win, host: walls[1], t: 400 }));
  add("window2", M.addWindow(p, { type: win, host: walls[2], t: 300 }));
  add("hole", M.addWallOpening(p, { host: walls[3], t: 100, values: { width: 60, height: 60, sillHeight: 120 } }));
  add("inner", M.addWall(p, { type: typeNamed(p, "wall", "type.wall.partition10"), a: [400, 0], b: [400, 600] }));
  const RECT = [[0, 0], [800, 0], [800, 600], [0, 600]];
  add("floor", M.addFloor(p, { loop: RECT, level: l0 }));
  add("ceiling", M.addCeiling(p, { loop: [[20, 20], [380, 20], [380, 580], [20, 580]], level: l0 }));
  add("roof", M.addRoof(p, { edges: M.edgesFromLoop(RECT, { slope: 30, overhang: 40 }), level: l1 }));
  add("shaft", M.addShaft(p, { loop: [[250, 480], [330, 480], [330, 560], [250, 560]], values: { baseOffset: -50, topOffset: 200 } }));
  p = M.loadFamily(p, "column.rect")[0]; p = M.loadFamily(p, "component.table")[0];
  add("column", M.addColumn(p, { type: typeNamed(p, "column", "type.column.30x30"), at: [600, 150] }));
  add("table", M.addComponent(p, { type: typeNamed(p, "component", "type.table.160x80"), at: [200, 300], level: l0 }));
  add("stair", M.addStair(p, { a: [450, 50], b: [450, 550], values: { width: 100 } }));
  add("railing", M.addRailing(p, { host: ids.stair, side: "right" }));
  add("rail2", M.addRailing(p, { path: [[0, 0], [800, 0]], level: l1 }));
  add("ramp", M.addRamp(p, { a: [-200, 0], b: [-200, 3700], level: l0 }));
  add("room", M.addRoom(p, { point: [200, 300], level: l0, values: { name: "Salon" } }));
  add("room2", M.addRoom(p, { point: [600, 200], level: l0 }));
  add("sep", M.addSeparation(p, { a: [400, 300], b: [800, 300], level: l0 }));
  add("gridA", M.addGrid(p, { a: [0, -100], b: [0, 700] })); add("gridB", M.addGrid(p, { a: [-100, 0], b: [900, 0], name: "A" }));
  add("ref", M.addLevel(p, { name: "Parapet", elevation: 420, buildingStory: false, makePlan: false }));
  // a family parameter with a formula
  const fam = M.familyOf(p, M.element(p, ids.door)).id;
  p = M.addParamDef(p, fam, { name: "Clear width", kind: "length", scope: "type", group: "dimensions", formula: "width - 2 * frameWidth" });
  return { p, ids };
}
