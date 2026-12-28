// node 3d/tests/roofplan.test.mjs: sloped roofs over houses with inner corners: the surface, its valleys, one closed
// covering, nothing of the frame over it, gutters and downpipes along the real outline.
import * as M from "../public/core/mesh.js";
import * as R from "../public/app/recipes.js";
import * as RP from "../public/core/roofplan.js";
import assert from "node:assert/strict";
const near = (a, b, e = 1e-6, why = "") => assert.ok(Math.abs(a - b) < e, `${why} ${a} != ${b}`);
const HOUSES = {
  rect: [[0, 0], [1000, 0], [1000, 700], [0, 700]],
  L: [[0, 0], [1200, 0], [1200, 500], [600, 500], [600, 900], [0, 900]],
  T: [[0, 0], [1200, 0], [1200, 500], [800, 500], [800, 1000], [350, 1000], [350, 500], [0, 500]],
  U: [[0, 0], [1200, 0], [1200, 900], [800, 900], [800, 400], [400, 400], [400, 900], [0, 900]],
  plus: [[400, 0], [800, 0], [800, 400], [1200, 400], [1200, 800], [800, 800], [800, 1200], [400, 1200], [400, 800], [0, 800], [0, 400], [400, 400]],
  Z: [[0, 0], [800, 0], [800, 400], [1200, 400], [1200, 800], [400, 800], [400, 400], [0, 400]],
  notch: [[0, 0], [1200, 0], [1200, 800], [1100, 800], [1100, 900], [0, 900]],
};
const turn = (o, deg) => { const a = deg * Math.PI / 180; return o.map(([x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]); };
const inner = (o) => o.filter((a, i) => { const n = o.length, u = M.sub([...a, 0], [...o[(i + n - 1) % n], 0]), v = M.sub([...o[(i + 1) % n], 0], [...a, 0]); return u[0] * v[1] - u[1] * v[0] < 0; }).length;
// how far a point is from the outline, measured along the sides (the largest square round it that fits in)
const depth = (o, q) => { let d = 0; for (let s = 1; s <= 700; s++) { const c = [[-s, -s], [s, -s], [s, s], [-s, s], [0, -s], [s, 0], [0, s], [-s, 0], [-s / 2, -s], [s / 2, -s], [s, s / 2], [s, -s / 2], [-s / 2, s], [s / 2, s], [-s, s / 2], [-s, -s / 2]]; if (!c.every(k => M.inPoly([q[0] + k[0], q[1] + k[1]], o)) || o.some(p => Math.abs(p[0] - q[0]) < s && Math.abs(p[1] - q[1]) < s)) break; d = s; } return d; };

for (const [name, o] of Object.entries(HOUSES)) {
  // hipped: as high at each point as its depth in the house
  const S = RP.surface(RP.roofWings(o, "hip", 0.5, 0));
  for (let x = 25; x < 1200; x += 85) for (let y = 35; y < 1200; y += 95) if (M.inPoly([x, y], o)) near(S.z([x, y]), 0.5 * depth(o, [x, y]), 1.1, name + " " + [x, y]);
  assert.equal(S.creases.filter(c => c.kind === "valley").length >= inner(o), true, name + ": a valley at each inner corner");
  for (const form of ["hip", "gable", "shed"]) for (const deg of [0, 30]) for (const overhang of [0, 50]) {
    const out = turn(o, deg), p = { outline: out, form, pitch: 22, overhang, thickness: 8 }, m = R.make({ type: "roof", params: p }), ms = R.measures({ type: "roof", params: p }), why = [name, form, deg, overhang].join(" ");
    assert.ok(M.isClosed(m), why + " closed"); near(M.volume(m), ms.area * 8 / Math.cos(22 * Math.PI / 180), 1, why); near(ms.ridge, M.bounds(m.v).hi[2], 1e-3, why);
    // the covering is over every point of the house, and the frame is under it
    const T = RP.surface(RP.roofWings(ccw(grow(out, overhang)), form, Math.tan(22 * Math.PI / 180), ms.eaves)), D = 8 / Math.cos(22 * Math.PI / 180);
    for (const x of R.roofParts(p)) {
      assert.ok(M.isClosed(x.mesh), why + " " + x.part); assert.ok(M.volume(x.mesh) > 0, why + " " + x.part);
      if (!["ridgecap", "valley", "fascia", "gutter", "soffit", "boarding"].includes(x.part)) for (const v of x.mesh.v) assert.ok(v[2] <= T.z(v) - D + 0.01, why + " " + x.part + " under the covering " + (v[2] - T.z(v) + D));
    }
    // eaves all round a hipped roof, a downpipe side at each
    const sides = R.roofSides(p); assert.equal(sides.length, out.length);
    if (form === "hip") assert.ok(sides.every(s => s.eave), why); else assert.ok(sides.some(s => s.eave), why);
    if (form === "gable" && name === "L") assert.equal(sides.filter(s => !s.eave).length, 2, "an L: gables at its two free ends, one ridge turning into the other");
  }
}
function grow(o, d) { const n = o.length; return o.map((b, i) => { const a = o[(i + n - 1) % n], c = o[(i + 1) % n], f = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; }, u = f(a, b), v = f(b, c), k = 1 + u[0] * v[0] + u[1] * v[1]; return [b[0] + (u[0] + v[0]) / k * d, b[1] + (u[1] + v[1]) / k * d]; }); }
function ccw(o) { return o; }
// which outlines a form fits: corners that are not square need a flat or a shed roof, or no inner corner for a hipped one
const skew = [[0, 0], [1000, 0], [900, 700], [0, 600]], odd = [[0, 0], [1000, 0], [900, 700], [500, 300], [0, 600]];
assert.equal(R.roofFits({ outline: skew }, "hip"), true); assert.equal(R.roofFits({ outline: skew }, "gable"), false);
assert.equal(R.roofFits({ outline: odd }, "hip"), false); assert.equal(R.roofFits({ outline: odd }, "shed"), true); assert.equal(R.roofFits({ outline: HOUSES.L }, "gable"), true);
{ const p = { outline: skew, form: "hip", pitch: 20, overhang: 40, thickness: 8 }; assert.ok(M.isClosed(R.make({ type: "roof", params: p }))); assert.ok(R.roofSides(p).every(s => s.eave)); for (const x of R.roofParts(p)) assert.ok(M.isClosed(x.mesh), x.part); }
console.log("roofplan: ok");
