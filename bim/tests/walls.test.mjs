// node bim/tests/walls.test.mjs: layered walls (p1-spec.md §5.1, behaviour-map.md §4 and §7): the layer rules,
// the six location lines, flip, a type change keeping the line, L and T joins, hosted cuts (the volume is the full
// wall less its openings), a wall opening, an opening that leaves the wall, a top attached to a sloped roof.
import { test, done, assert, near, M, evaluate, house, typeNamed } from "./lib.mjs";
const code = (fn) => { try { fn(); } catch (e) { return e.code; } return null; };

test("layers", () => {
  const { p, wallType } = house(), mat = p.materials[0].id, L = (fn, th, core = false) => ({ function: fn, material: mat, thickness: th, core });
  const ok = [L("finish1", 2), L("structure", 19, true), L("finish2", 2)];
  assert.equal(M.layersProblem(p, ok), null);
  assert.equal(M.layersProblem(p, [L("finish1", 2), L("thermal", 5), L("structure", 19, true), L("membrane", 0), L("finish1", 1.5)]), null);
  const cases = {
    LAYERS_NO_CORE: [L("structure", 19)],
    LAYERS_CORE_SPLIT: [L("structure", 10, true), L("thermal", 5), L("structure", 10, true)],
    LAYERS_CORE_ZERO: [L("membrane", 0, true), L("structure", 10)],
    LAYERS_MEMBRANE: [L("membrane", 1), L("structure", 19, true)],
    LAYERS_THIN: [L("finish1", 0.3), L("structure", 19, true)],
    LAYERS_ORDER: [L("structure", 2), L("finish1", 2), L("thermal", 19, true)],
    LAYERS_MATERIAL: [{ function: "structure", material: "m999", thickness: 10, core: true }],
    LAYERS_FUNCTION: [{ function: "paint", material: mat, thickness: 10, core: true }],
  };
  for (const [want, layers] of Object.entries(cases)) assert.equal(M.layersProblem(p, layers), want, want);
  // finishes may sit outside the core in rising order only
  assert.equal(M.layersProblem(p, [L("finish2", 1), L("finish1", 2), L("structure", 19, true), L("substrate", 2), L("finish1", 1)]), null);
  assert.equal(M.layersProblem(p, [L("finish1", 1), L("finish2", 2), L("structure", 19, true)]), "LAYERS_ORDER");
  // a refused change keeps the old layers
  assert.equal(code(() => M.setLayers(p, wallType, cases.LAYERS_MEMBRANE)), "LAYERS_MEMBRANE");
  assert.equal(code(() => M.setLayers(p, typeNamed(p, "door", "type.door.90x210"), ok)), "NO_LAYERS");
});
test("locationLine", () => {
  let p = M.createProject({ guid: "g" }), w;
  const t = typeNamed(p, "wall", "type.wall.brick19plaster");           // 2 + 19 + 2: core from 2 to 21
  [p, w] = M.addWall(p, { type: t, a: [0, 0], b: [500, 0] });
  const want = { wallCenter: 11.5, coreCenter: 11.5, finishExterior: 0, finishInterior: 23, coreExterior: 2, coreInterior: 21 };
  for (const [k, e] of Object.entries(want)) {
    const f = evaluate(M.setParam(p, w, "locationLine", k)).faces(w);
    // the outer face is on the left of a -> b (+y here), e away from the line
    near(f.ext[0][1], e, 1e-9, k); near(f.int[0][1], e - 23, 1e-9, k); near(f.coreExt[0][1], e - 2, 1e-9, k);
  }
  // flip: mirrored about the location line
  const q = M.setParam(p, w, "locationLine", "finishInterior"), flipped = evaluate(M.flip(q, w)).faces(w);
  near(flipped.ext[0][1], -23); near(flipped.int[0][1], 0);
  // a type change keeps the location line where it is, the layers move round it
  const thin = typeNamed(p, "wall", "type.wall.partition10"), r = M.changeType(q, w, thin), f = evaluate(r).faces(w);
  assert.deepEqual(M.element(r, w).geom.a, [0, 0]); near(f.ext[0][1], 10); near(f.int[0][1], 0);
});
test("joins", () => {
  const { p, walls } = house();                     // brick 19 on the centre line: a 500 x 400 box
  const ev = evaluate(p);
  // L corners: each wall's faces run on to the corner, so the four bodies fill the ring exactly
  const total = walls.reduce((s, id) => s + ev.values(id).volume, 0);
  near(total, (519 * 419 - 481 * 381) * 300, 1e-3);
  const xs = ev.geom(walls[0]).plan.outline.map(q => q[0]).sort((a, b) => a - b);
  near(xs[0], -9.5); near(xs[3], 509.5); near(xs[1], 9.5); near(xs[2], 490.5);
  // T: a wall from one long wall to the other stops at their faces
  let q = p, t; [q, t] = M.addWall(q, { type: M.element(p, walls[0]).type, a: [250, 0], b: [250, 400] });
  const e2 = evaluate(q), o = e2.geom(t).plan.outline.map(x => x[1]);
  near(Math.min(...o), 9.5); near(Math.max(...o), 390.5); near(e2.values(t).volume, 381 * 19 * 300, 1e-3);
  // three walls at one end: square ends and a note
  let r = q; [r] = M.addWall(r, { a: [0, 0], b: [-300, -300] });
  assert.ok(evaluate(r).issues.some(i => i.key === "issue.WALL_JOIN_MANY"));

});
test("hostedCuts", () => {
  let p = M.createProject({ guid: "g" }), w, d, wi;
  const t = typeNamed(p, "wall", "type.wall.brick19");
  [p, w] = M.addWall(p, { type: t, a: [0, 0], b: [600, 0], values: { topConstraint: M.levels(p)[1].id } });
  const full = 600 * 19 * 300;
  near(evaluate(p).values(w).volume, full, 1e-3);
  [p, d] = M.addDoor(p, { type: typeNamed(p, "door", "type.door.90x210"), host: w, t: 100 });
  [p, wi] = M.addWindow(p, { type: typeNamed(p, "window", "type.window.120x150"), host: w, t: 350 });
  [p] = M.addWallOpening(p, { host: w, t: 530, values: { width: 60, height: 40, sillHeight: 200 } });
  const ev = evaluate(p);
  near(ev.values(w).volume, full - (90 * 210 + 120 * 150 + 60 * 40) * 19, 1e-3);
  near(ev.values(w).area, 600 * 300 - (90 * 210 + 120 * 150 + 60 * 40), 1e-3);
  // door: on the wall's level, its head from sill + height; window at its sill
  assert.equal(ev.values(d).level, M.levels(p)[0].id); near(ev.values(d).headHeight, 210); near(ev.values(wi).headHeight, 240);
  near(ev.geom(wi).cuts[0].z0, 90);
  assert.ok(ev.geom(d).solids.some(s => s.part === "leaf")); assert.ok(ev.geom(wi).solids.some(s => s.part === "glass"));
  assert.equal(ev.geom(d).plan.arcs.length, 1);
  // a sill that takes the window above the wall's top: an error on the window
  const bad = evaluate(M.setParam(p, wi, "sillHeight", 200));
  assert.ok(bad.issuesOf(wi).some(i => i.key === "issue.OPENING_OUTSIDE"));
  // the opening keeps its place when the wall moves (it is measured along the wall)
  const moved = evaluate(M.move(p, [w], [0, 100]));
  near(moved.values(w).volume, ev.values(w).volume, 1e-3); near(moved.geom(d).cuts[0].t0, 55);

});
test("attachTopToRoof", () => {
  let { p, walls, l1 } = house(), r;
  // a gable: the long sides slope at 30°, the short ones do not
  const loop = [[0, 0], [500, 0], [500, 400], [0, 400]];
  const edges = M.edgesFromLoop(loop, { slope: 30 }).map((e, i) => ({ ...e, definesSlope: i % 2 === 0 }));
  [p, r] = M.addRoof(p, { edges, level: l1 });
  for (const w of walls) p = M.setParam(p, w, "topConstraint", null);
  p = M.attach(p, walls[1], "top", r); p = M.attach(p, walls[0], "top", r);
  const ev = evaluate(p), g = ev.geom(walls[1]), k = Math.tan(30 * Math.PI / 180), dz = 20 / Math.cos(30 * Math.PI / 180);
  near(g.zmin, 300 - dz, 1e-6); near(g.zmax, 300 + 200 * k - dz, 1e-6);
  assert.ok(g.top.some(([t, z]) => Math.abs(t - 200) < 1e-6 && Math.abs(z - g.zmax) < 1e-6));
  // its elevation area: a rectangle and a triangle
  near(ev.values(walls[1]).area, 400 * (300 - dz) + 400 * 200 * k / 2, 1e-3);
  // a wall along an eave: flat at the eave's underside
  near(ev.geom(walls[0]).zmax, 300 - dz, 1e-6); near(ev.geom(walls[0]).zmin, 300 - dz, 1e-6);
  assert.equal(ev.values(walls[1]).topAttached, true);
});
done("walls.test.mjs");
