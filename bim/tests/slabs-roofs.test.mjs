// node bim/tests/slabs-roofs.test.mjs: floors, ceilings and footprint roofs (p1-spec.md §5.2-5.3): heights,
// areas and volumes; shafts through them; flat, shed, gable and hip roofs on a rectangle; an L via core/roofplan.js;
// overhang; picking walls (outer face or core); the roof's slope setting its edges; shapes it cannot make.
import { test, done, assert, near, M, evaluate, house } from "./lib.mjs";
const code = (fn) => { try { fn(); } catch (e) { return e.code; } return null; };
const RECT = [[0, 0], [500, 0], [500, 400], [0, 400]];
const cos30 = Math.cos(Math.PI / 6), tan30 = Math.tan(Math.PI / 6);

test("floors and ceilings", () => {
  let p = M.createProject({ guid: "g" }), f, c;
  const [l0, l1] = M.levels(p).map(l => l.id);
  [p, f] = M.addFloor(p, { loop: RECT.slice().reverse(), level: l1, values: { heightOffset: 5 } });
  [p, c] = M.addCeiling(p, { loop: RECT, level: l0 });
  const ev = evaluate(p);
  near(ev.geom(f).z1, 305); near(ev.geom(f).z0, 305 - 20);                 // RC 15 + screed 5, from the top face down
  near(ev.values(f).area, 200000); near(ev.values(f).perimeter, 1800); near(ev.values(f).volume, 200000 * 20, 1e-3); near(ev.values(f).thickness, 20);
  near(ev.geom(c).z0, 260); near(ev.geom(c).z1, 262);                      // the ceiling's lower face at the offset
  near(ev.values(c).area, 200000);
  // the floor's layers, top to bottom
  const layers = ev.geom(f).solids; assert.equal(layers.length, 2); assert.equal(layers[0].part, "finish1");
  // the sketch must be a simple closed loop
  assert.equal(code(() => M.addFloor(p, { loop: [[0, 0], [100, 0]] })), "SKETCH_OPEN");
  assert.equal(code(() => M.addFloor(p, { loop: [[0, 0], [100, 100], [100, 0], [0, 100]] })), "SKETCH_CROSS");
  assert.equal(code(() => M.addFloor(p, { loop: [[0, 0], [100, 0], [200, 0]] })), "SKETCH_ZERO");
  // stored counter-clockwise
  assert.ok(M.element(p, f).geom.loop[1][0] > 0);
});
test("autoCeiling", () => {
  let { p, l0 } = house(), c;
  const ev = evaluate(p), loop = M.autoCeilingLoop(p, ev, { level: l0, point: [250, 200] });
  assert.ok(loop); [p, c] = M.addCeiling(p, { loop, level: l0 });
  near(evaluate(p).values(c).area, 481 * 381, 1e-6);
  assert.equal(M.autoCeilingLoop(p, ev, { level: l0, point: [900, 900] }), null);
});
test("shafts", () => {
  let p = M.createProject({ guid: "g" }), f, f2, s, edge, r;
  const [l0, l1] = M.levels(p).map(l => l.id);
  [p, f] = M.addFloor(p, { loop: RECT, level: l0 }); [p, f2] = M.addFloor(p, { loop: RECT, level: l1 });
  [p, s] = M.addShaft(p, { loop: [[100, 100], [200, 100], [200, 160], [100, 160]], values: { baseConstraint: l0, baseOffset: 50, topConstraint: l1, topOffset: 50 } });
  let ev = evaluate(p);
  near(ev.values(f).area, 200000);                                         // the shaft starts above the lower floor
  near(ev.values(f2).area, 200000 - 6000); near(ev.values(f2).volume, (200000 - 6000) * 20, 1e-3);
  // lower its base: both floors are cut
  ev = evaluate(M.setParam(p, s, "baseOffset", -30)); near(ev.values(f).area, 194000);
  // a shaft over a floor's edge: that floor is not cut, a warning says so
  [p, edge] = M.addShaft(p, { loop: [[450, 100], [550, 100], [550, 160], [450, 160]] });
  ev = evaluate(p); assert.ok(ev.issuesOf(edge).some(i => i.key === "issue.SHAFT_EDGE"));
  near(ev.values(f2).area, 194000);
  // and a roof's plane it falls inside
  [p, r] = M.addRoof(p, { edges: M.edgesFromLoop(RECT, { definesSlope: false }), level: l1, values: { baseOffset: 40 } });
  ev = evaluate(p); near(ev.values(r).area, 194000);
});
test("roofsOnRectangle", () => {
  let p = M.createProject({ guid: "g" }), r;
  const l1 = M.levels(p)[1].id, A = 200000;
  const make = (pattern) => { let q; [q, r] = M.addRoof(p, { edges: M.edgesFromLoop(RECT, { slope: 30 }).map((e, i) => ({ ...e, definesSlope: pattern[i] })), level: l1 }); return [q, r, evaluate(q)]; };
  // flat
  let [q, id, ev] = make([0, 0, 0, 0]); near(ev.values(id).area, A); near(ev.values(id).volume, A * 20, 1e-3); assert.equal(ev.geom(id).roof.form, "flat");
  // shed: one slope, rising away from the edge at y = 0
  [q, id, ev] = make([1, 0, 0, 0]); near(ev.values(id).area, A / cos30, 1e-3); near(ev.geom(id).roof.surface.top([250, 400]), 300 + 400 * tan30); assert.equal(ev.geom(id).roof.form, "shed");
  near(ev.values(id).volume, A * 20 / cos30, 1e-3);
  // gable: two opposite slopes, ridge in the middle
  [q, id, ev] = make([1, 0, 1, 0]); assert.equal(ev.geom(id).plan.cells.length, 2); near(ev.geom(id).roof.surface.top([250, 200]), 300 + 200 * tan30); assert.equal(ev.geom(id).roof.form, "gable");
  near(ev.values(id).area, A / cos30, 1e-3);
  // hip: four slopes
  [q, id, ev] = make([1, 1, 1, 1]); assert.equal(ev.geom(id).plan.cells.length, 4); near(ev.geom(id).roof.surface.top([250, 200]), 300 + 200 * tan30); assert.equal(ev.geom(id).roof.form, "hip");
  near(ev.values(id).volume, A * 20 / cos30, 1e-3);
  // the roof's slope sets every slope-defining edge
  q = M.setParam(q, id, "slope", 45);
  assert.ok(M.element(q, id).geom.edges.every(e => e.slope === 45));
  near(evaluate(q).geom(id).roof.surface.top([250, 200]), 300 + 200);
});
test("overhang", () => {
  let p = M.createProject({ guid: "g" }), r;
  [p, r] = M.addRoof(p, { edges: M.edgesFromLoop(RECT, { slope: 30, overhang: 50 }), level: M.levels(p)[1].id });
  const ev = evaluate(p), foot = ev.geom(r).plan.outline;
  near(Math.min(...foot.map(q => q[0])), -50); near(Math.max(...foot.map(q => q[1])), 450);
  near(ev.values(r).area, 600 * 500 / cos30, 1e-3);
  // the eave is at the plate height, so the roof is higher over the wall line
  near(ev.geom(r).roof.surface.top([250, 0]), 300 + 50 * tan30);
});
test("pickWalls", () => {
  const { p, walls, l1 } = house({ type: "type.wall.brick19plaster", cw: true });   // 2 + 19 + 2, on the centre line
  const ev = evaluate(p);
  const outer = M.roofFromWalls(p, ev, { wallIds: walls, overhang: 30, slope: 25 }), xs = outer.map(e => e.a[0]), ys = outer.map(e => e.a[1]);
  near(Math.min(...xs), -11.5); near(Math.max(...xs), 511.5); near(Math.max(...ys), 411.5);
  assert.ok(outer.every(e => e.overhang === 30 && e.slope === 25 && e.definesSlope));
  const core = M.roofFromWalls(p, ev, { wallIds: walls, extendToCore: true }), cx = core.map(e => e.a[0]);
  near(Math.min(...cx), -9.5); near(Math.max(...cx), 509.5);
  let q, r; [q, r] = M.addRoof(p, { edges: outer, level: l1 });
  near(evaluate(q).values(r).area, 583 * 483 / Math.cos(25 * Math.PI / 180), 1e-3);
  assert.equal(code(() => M.roofFromWalls(p, ev, { wallIds: walls.slice(0, 2) })), "SKETCH_OPEN");
});
test("roofShapes", () => {
  let p = M.createProject({ guid: "g" }), r;
  const l1 = M.levels(p)[1].id, L = [[0, 0], [600, 0], [600, 300], [300, 300], [300, 600], [0, 600]];
  [p, r] = M.addRoof(p, { edges: M.edgesFromLoop(L, { slope: 30 }), level: l1 });
  let ev = evaluate(p), g = ev.geom(r);
  assert.equal(ev.issuesOf(r).length, 0);
  const xy = g.roof.body.cells.reduce((s, c) => s + Math.abs(c.ring.reduce((a, q, i) => { const b = c.ring[(i + 1) % c.ring.length]; return a + q[0] * b[1] - b[0] * q[1]; }, 0) / 2), 0);
  near(xy, 270000, 1e-3); near(ev.values(r).area, 270000 / cos30, 1e-3);
  // a valley: the inner corner is lower than the ridges
  assert.ok(g.roof.surface.top([150, 450]) > 300 && g.roof.surface.top([150, 150]) > g.roof.surface.top([290, 290]) - 1e-9);
  // an L with a gable end, or a shape with no square corners and a dent: not made, said so
  let q, r2; [q, r2] = M.addRoof(p, { edges: M.edgesFromLoop(L, { slope: 30 }).map((e, i) => ({ ...e, definesSlope: i !== 1 })), level: l1 });
  assert.ok(evaluate(q).issuesOf(r2).some(i => i.key === "issue.ROOF_SHAPE" && i.severity === "error"));
  [q, r2] = M.addRoof(p, { edges: M.edgesFromLoop([[0, 0], [600, 0], [300, 200], [600, 600], [0, 600]], { slope: 30 }), level: l1 });
  assert.ok(evaluate(q).issuesOf(r2).some(i => i.key === "issue.ROOF_SHAPE"));

});
done("slabs-roofs.test.mjs");
