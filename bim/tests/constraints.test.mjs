// node bim/tests/constraints.test.mjs: level-based constraints (p1-spec.md §5.1, behaviour-map.md §4): a wall's
// base and top for each combination of base level, base offset, top level, top offset and free height; everything
// constrained to a level follows when its elevation changes; a level in use cannot be deleted; a reference level
// (not a building storey) is still a constraint.
import { test, done, assert, near, M, evaluate, house, typeNamed } from "./lib.mjs";
const code = (fn) => { try { fn(); } catch (e) { return e.code; } return null; };

test("wall base and top", () => {
  let { p, walls, l0, l1 } = house(), l2;
  [p, l2] = M.addLevel(p, { name: "Kat 2", elevation: 650 });
  const w = walls[0], z = (q) => { const g = evaluate(q).geom(w); return [g.zb, g.zmax]; };
  assert.deepEqual(z(p), [0, 300]);
  assert.deepEqual(z(M.setParam(p, w, "baseOffset", -20)), [-20, 300]);
  assert.deepEqual(z(M.setParam(p, w, "topOffset", 15)), [0, 315]);
  assert.deepEqual(z(M.setParam(p, w, "topConstraint", l2)), [0, 650]);
  let q = M.setParam(M.setParam(p, w, "baseConstraint", l1), w, "topConstraint", l2);
  assert.deepEqual(z(q), [300, 650]);
  // no top level: the free height from the base; the top offset does nothing then
  q = M.setParam(M.setParam(M.setParam(p, w, "topConstraint", null), w, "unconnectedHeight", 275), w, "baseOffset", 10);
  assert.deepEqual(z(q), [10, 285]);
  q = M.setParam(q, w, "topOffset", 99); assert.deepEqual(z(q), [10, 285]);
  // with a top level the free height is worked out
  near(evaluate(M.setParam(p, w, "topOffset", -40)).values(w).unconnectedHeight, 260);
  // a top under the base: no wall, an error
  const bad = evaluate(M.setParam(M.setParam(p, w, "baseConstraint", l1), w, "topConstraint", l0));
  assert.ok(bad.issuesOf(w).some(i => i.key === "issue.WALL_HEIGHT" && i.severity === "error")); assert.equal(bad.geom(w).solids.length, 0);
});
test("levelElevation", () => {
  let { p, walls, l0, l1 } = house(), f, s, d, c, col;
  [p, f] = M.addFloor(p, { loop: [[0, 0], [500, 0], [500, 400], [0, 400]], level: l1 });
  [p, s] = M.addStair(p, { a: [60, 60], b: [60, 390], level: l0 });
  [p, d] = M.addWindow(p, { type: typeNamed(p, "window", "type.window.60x60"), host: walls[2], t: 200 });
  [p] = M.loadFamily(p, "column.rect"); col = typeNamed(p, "column", "type.column.30x30");
  [p, c] = M.addColumn(p, { type: col, at: [250, 200] });
  const before = evaluate(p);
  near(before.geom(f).z1, 300); near(before.values(s).height, 300); near(before.geom(c).z1, 300);
  // raise level 1 by 20 cm and level 0 by 10 cm: tops, floors, stairs and columns follow, windows go with level 0
  let q = M.setParam(M.setParam(p, l1, "elevation", 320), l0, "elevation", 10);
  const ev = evaluate(q);
  for (const w of walls) { near(ev.geom(w).zb, 10); near(ev.geom(w).zmax, 320); }
  near(ev.geom(f).z1, 320); near(ev.values(s).height, 310); near(ev.geom(s).z0, 10); near(ev.geom(c).z0, 10); near(ev.geom(c).z1, 320);
  near(ev.geom(d).cuts[0].z0, 10 + 90);
  near(ev.values(s).actualRiserHeight, 310 / ev.values(s).desiredRisers);
});
test("removeLevel in use", () => {
  let { p, l1, walls } = house(), l2;
  const e = (() => { try { M.removeLevel(p, l1); } catch (x) { return x; } })();
  assert.equal(e.code, "IN_USE"); assert.deepEqual(new Set(e.args.list), new Set(walls));
  [p, l2] = M.addLevel(p, { name: "Spare", elevation: 900 });
  p = M.removeLevel(p, l2);
  const ls = M.levels(p);
  assert.equal(code(() => M.removeLevel(p, "e1")), "NO_LEVEL");
  assert.equal(ls.length, 2);
});
test("reference level", () => {
  let { p, walls } = house(), ref;
  [p, ref] = M.addLevel(p, { name: "Parapet", elevation: 410, buildingStory: false, makePlan: false });
  p = M.setParam(p, walls[0], "topConstraint", ref);
  near(evaluate(p).geom(walls[0]).zmax, 410);
  p = M.setParam(p, ref, "elevation", 430);
  near(evaluate(p).geom(walls[0]).zmax, 430);
});
test("attach top and base", () => {
  let { p, walls, l0, l1 } = house(), f, g;
  [p, f] = M.addFloor(p, { loop: [[0, 0], [500, 0], [500, 400], [0, 400]], level: l1, values: { heightOffset: 30 } });
  // free wall under it, attached: its top follows the floor's lower face (330 - 20)
  p = M.setParam(p, walls[1], "topConstraint", null);
  p = M.attach(p, walls[1], "top", f);
  let ev = evaluate(p);
  near(ev.geom(walls[1]).zmax, 310); assert.equal(ev.values(walls[1]).topAttached, true); assert.equal(ev.values(walls[0]).topAttached, false);
  // the floor moves up, the wall follows
  ev = evaluate(M.setParam(p, f, "heightOffset", 50)); near(ev.geom(walls[1]).zmax, 330);
  // detached: back to the free height
  ev = evaluate(M.detach(p, walls[1], "top")); near(ev.geom(walls[1]).zmax, 300);
  // base on a floor's top face
  [p, g] = M.addFloor(p, { loop: [[0, 0], [500, 0], [500, 400], [0, 400]], level: l0, values: { heightOffset: 12 } });
  p = M.attach(p, walls[2], "base", g);
  ev = evaluate(p); near(ev.geom(walls[2]).zb, 12); assert.equal(ev.values(walls[2]).baseAttached, true);
  assert.equal(code(() => M.attach(p, walls[2], "base", walls[0])), "ATTACH_HOST");
});
done("constraints.test.mjs");
