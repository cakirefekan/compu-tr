// node bim/tests/stairs.test.mjs: straight stairs, ramps and railings (p1-spec.md §5.6): risers from the height,
// the riser height warning, a landing, the ramp's slope error and landing warning, a railing on a stair following
// its pitch, and a sketched railing.
import { test, done, assert, near, M, evaluate } from "./lib.mjs";
const code = (fn) => { try { fn(); } catch (e) { return e.code; } return null; };

test("stair risers", () => {
  let p = M.createProject({ guid: "g" }), s;
  [p, s] = M.addStair(p, { a: [0, 0], b: [0, 600] });
  let ev = evaluate(p), v = ev.values(s);
  // 300 cm with risers of at most 18: 17 risers of 17.65, 16 treads of 28
  assert.equal(v.desiredRisers, 17); near(v.actualRiserHeight, 300 / 17); assert.equal(v.treads, 16); near(ev.geom(s).run.run, 16 * 28);
  assert.equal(ev.issuesOf(s).length, 0);
  // fewer risers than the height allows: a warning
  p = M.setParam(p, s, "desiredRisers", 15); ev = evaluate(p);
  near(ev.values(s).actualRiserHeight, 20); assert.ok(ev.issuesOf(s).some(i => i.key === "issue.STAIR_RISER" && i.severity === "warning"));
  // the solid: treads standing on the base, the top one a riser below the upper level
  const g = ev.geom(s); assert.equal(g.solids.length, 14); near(g.bbox.hi[2], 280); near(g.bbox.lo[2], 0);
  // a line shorter than the run
  let q; [q, s] = M.addStair(M.createProject({ guid: "g" }), { a: [0, 0], b: [0, 100] });
  assert.ok(evaluate(q).issuesOf(s).some(i => i.key === "issue.STAIR_SHORT"));
  assert.equal(code(() => M.addStair(M.createProject({ guid: "g" }), { a: [0, 0], b: [0, 100], level: M.levels(p)[1].id })), "NO_LEVEL_ABOVE");
});
test("stair landing", () => {
  let p = M.createProject({ guid: "g" }), s;
  [p, s] = M.addStair(p, { a: [0, 0], b: [0, 900], values: { landingAfter: 8, width: 110 } });
  const ev = evaluate(p), r = ev.geom(s).run;
  near(r.run, 16 * 28 + 110); assert.deepEqual(r.landing.map(x => Math.round(x)), [8 * 28, 8 * 28 + 110]);
  // flat over the landing
  const flat = r.pitch.filter(([x]) => x >= r.landing[0] - 1e-9 && x <= r.landing[1] + 1e-9);
  assert.equal(flat.length, 2); near(flat[0][1], flat[1][1]);
});
test("ramps", () => {
  let p = M.createProject({ guid: "g" }), r;
  const [l0] = M.levels(p).map(l => l.id);
  let l; [p, l] = M.addLevel(p, { name: "Step", elevation: 60 });
  [p, r] = M.addRamp(p, { a: [0, 0], b: [900, 0], level: l0, values: { topLevel: l } });
  let ev = evaluate(p);
  near(ev.values(r).slope, 60 / 900); near(ev.values(r).length, 900); assert.equal(ev.issuesOf(r).length, 0);
  // steeper than 1/12: an error
  const steep = M.setParam(p, l, "elevation", 80);      // 80 / 900 > 1 / 12
  ev = evaluate(steep); assert.ok(ev.issuesOf(r).some(i => i.key === "issue.RAMP_SLOPE" && i.severity === "error"));
  // more rise than one incline may take: a landing is needed (a warning)
  let longer; [longer, r] = M.addRamp(steep, { a: [0, 0], b: [1200, 0], level: l0, values: { topLevel: l } });
  ev = evaluate(longer); assert.ok(ev.issuesOf(r).some(i => i.key === "issue.RAMP_LANDING"));
  near(ev.geom(r).bbox.hi[2], 80);
});
test("railings", () => {
  let p = M.createProject({ guid: "g" }), s, rl, sk;
  [p, s] = M.addStair(p, { a: [0, 0], b: [0, 600], values: { width: 120 } });
  [p, rl] = M.addRailing(p, { host: s, side: "left" });
  let ev = evaluate(p), g = ev.geom(rl), path = g.path;
  // 5 cm in from the left side, from the bottom to the top of the run, rising with the stair
  assert.ok(path.every(q => Math.abs(q[0] - -55) < 1e-9));
  near(path[0][2], 0); near(path.at(-1)[2], 300); near(path.at(-1)[1], 16 * 28);
  near(g.bbox.hi[2], 300 + 100, 1);                      // the rail's top at the railing height
  assert.ok(g.solids.filter(x => x.part === "post").length >= Math.floor(16 * 28 / 12));
  // the stair's level moves, the railing follows
  ev = evaluate(M.setParam(p, M.levels(p)[1].id, "elevation", 320)); near(ev.geom(rl).path.at(-1)[2], 320);
  // a sketched one on a level, at its offset
  [p, sk] = M.addRailing(p, { path: [[0, 0], [300, 0], [300, 200]], level: M.levels(p)[1].id, values: { offset: 10 } });
  ev = evaluate(p); near(ev.geom(sk).bbox.lo[2], 310); near(ev.geom(sk).bbox.hi[2], 410);
  assert.equal(code(() => M.addRailing(p, { path: [[0, 0]] })), "SKETCH_OPEN");
  assert.equal(code(() => M.addRailing(p, { host: M.levels(p)[0].id })), "NO_HOST");
});
done("stairs.test.mjs");
