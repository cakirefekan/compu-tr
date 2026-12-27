// node 3d/tests/d-stairs.test.mjs: a stair's riser count keeps the run it has (the room around it); a run that
// cannot hold the count changes nothing and says the run it would need
import assert from "node:assert/strict";
import * as R from "../public/app/recipes.js";
const lim = R.stairLimits("konut_ici", false), u = { rise: 300, run: 420, width: 100, shape: "U" };
const inside = (r) => r.tread >= lim.tread - 1e-6 && 2 * r.riser + r.tread >= lim.lo - 1e-6 && 2 * r.riser + r.tread <= lim.hi + 1e-6;
// the count it has: the same run, the same treads
{ const r = R.stairWith(u, 17, lim); assert.equal(r.err, undefined); assert.equal(r.run, 420); assert.equal(r.tread, 28); assert.ok(inside(r)); }
// the example's U stair: 19 risers in 4,20 m would be treads of 24,7: refused, with the run they need (17 × 28,5)
{
  const r = R.stairWith(u, 19, lim);
  assert.equal(r.err, "run"); assert.equal(r.have, 420); assert.equal(r.need, 484.5); assert.equal(r.risers, 19); assert.equal(r.tread, 28.5);
  assert.ok(r.need > r.have); assert.ok(inside(r), "the longer stair it offers is inside the limits");
  // the offer is a stair stairPlan makes as said
  const q = R.stairPlan({ ...u, risers: r.risers, run: r.run }); assert.equal(q.n, 19); assert.ok(Math.abs(q.g - r.tread) < 1e-9);
}
// a run long enough for the new count keeps its length
{ const p = { ...u, run: 17 * 28.5 }, r = R.stairWith(p, 19, lim); assert.equal(r.err, undefined); assert.equal(r.run, p.run); assert.ok(inside(r)); }
// a run too long for the count's treads (2R + G over 64) gets the longest treads that fit: it grows shorter, never longer
{ const p = { ...u, run: 600 }, r = R.stairWith(p, 17, lim); assert.equal(r.err, undefined); assert.ok(r.run < 600); assert.ok(inside(r)); }
// a stair with no run given (28 cm treads) is measured as stairPlan draws it
{ const r = R.stairWith({ rise: 300, shape: "U" }, 17, lim); assert.equal(r.run, 15 * 28); }
// the risers' own limits keep their meaning
assert.deepEqual(R.stairWith(u, 16, lim), { err: "risers", min: 17, max: 21 });
// a straight flight: one tread fewer than its risers
{ const r = R.stairWith({ rise: 280, run: 16 * 28 }, 17, lim); assert.equal(r.err, undefined); assert.equal(r.run, 16 * 28); }
console.log("d-stairs ok");
