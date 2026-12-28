// node 3d/tests/plan2d.test.mjs: from a 2D drawing to walls (single lines, double lines with an
// opening), outlines for slabs and rooms, and the drafting kit (offset, extend, trim, fillet)
import * as P from "../public/core/plan2d.js";
import * as R from "../public/app/recipes.js";
import assert from "node:assert/strict";
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, a + " != " + b);
const nearPt = (p, q, e = 1e-6) => { near(p[0], q[0], e); near(p[1], q[1], e); };
const bbox = (pts) => { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
const area = (p) => Math.abs(P.signedArea(p));
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

// ---------- 0. nothing in, nothing out; small helpers ----------
for (const bad of [undefined, null, [], [{}], [{ pts: [[0, 0]] }], "x", 5]) {
  assert.deepEqual(P.chains(bad), []);
  assert.deepEqual(P.wallsFromLines(bad), []);
  assert.deepEqual(P.wallsFromDoubleLines(bad), { walls: [], openings: [], rest: [] });
  assert.equal(P.outlineOf(bad), null);
}
assert.deepEqual(P.offset(null, 5), []);
assert.equal(P.extendTo(null, []), null);
assert.deepEqual(P.trimAt(null, [], [0, 0]), []);
assert.equal(P.fillet(null, null, 5), null);
nearPt(P.perpFoot([3, 7], [0, 0], [10, 0]), [3, 0]);
nearPt(P.lineX([0, 0], [1, 0], [5, -1], [5, 1]), [5, 0]);
assert.equal(P.lineX([0, 0], [1, 0], [0, 1], [1, 1]), null);

// ---------- 1. chains ----------
{
  // four loose segments of a square, one drawn backwards, a repeated point and a collinear midpoint
  const c = P.chains([
    { pts: [[0, 0], [50, 0], [100, 0]] }, { pts: [[100, 0.4], [100, 100], [100, 100]] },
    { pts: [[0, 100], [100, 100]] }, { a: [0, 100], b: [0, 0.5] },
  ]);
  assert.equal(c.length, 1); assert.equal(c[0].closed, true); assert.equal(c[0].pts.length, 4);
  near(area(c[0].pts), 100 * 100, 100);
  // an open polyline in two pieces, a zero-length piece dropped
  const o = P.chains([[[0, 0], [100, 0]], [[200, 0], [100, 0]], [[300, 300], [300, 300]]]);
  assert.equal(o.length, 1); assert.equal(o[0].closed, false);
  assert.deepEqual(o[0].pts.map(p => p[0]).sort((a, b) => a - b), [0, 200]);
  // a square with a partition starting at one of its corners: the square still closes
  const s = P.chains([...rect(0, 0, 400, 300).map((p, i, r) => ({ a: p, b: r[(i + 1) % 4] })), { a: [400, 0], b: [200, 150] }]);
  assert.ok(s.some(x => x.closed && Math.abs(area(x.pts) - 120000) < 1), JSON.stringify(s));
}

// ---------- 2. walls from single lines ----------
{
  // a 10 x 8 m outline, the line as the outer face: one closed ring, its centre line 12.5 inside
  const house = { pts: rect(0, 0, 1000, 800), closed: true };
  const w = P.wallsFromLines([house], { thickness: 25, side: "inside" });
  assert.equal(w.length, 1); assert.equal(w[0].closed, true); assert.equal(w[0].thickness, 25); assert.equal(w[0].justify, "axis");
  assert.deepEqual(bbox(w[0].path), [12.5, 12.5, 987.5, 787.5]); assert.equal(w[0].path.length, 4);
  assert.deepEqual(bbox(w[0].face), [0, 0, 1000, 800]);
  assert.ok(P.signedArea(w[0].path) > 0, "counter-clockwise");
  // the solid's outline is the drawn line outside, 25 inside it
  const [outer, inner] = R.wallFootprint({ ...w[0], thickness: 25 });
  near(area(outer), 1000 * 800, 1e-6); near(area(inner), 950 * 750, 1e-6);
  // drawn clockwise, the same ring; as the inner face, 12.5 outside; on the axis, the line itself
  assert.deepEqual(bbox(P.wallsFromLines([{ pts: rect(0, 0, 1000, 800).reverse(), closed: true }])[0].path), [12.5, 12.5, 987.5, 787.5]);
  assert.deepEqual(bbox(P.wallsFromLines([house], { side: "outside" })[0].path), [-12.5, -12.5, 1012.5, 812.5]);
  assert.deepEqual(bbox(P.wallsFromLines([house], { side: "center" })[0].path), [0, 0, 1000, 800]);

  // a partition drawn 6 cm short of the outer wall's line (the axis here) is extended to meet it
  let r = P.wallsFromLines([house, { pts: [[500, 6], [500, 794]] }], { thickness: 25, side: "center" });
  assert.equal(r.length, 2);
  const part = r.find(x => !x.closed);
  assert.deepEqual(part.path.map(p => p[1]).sort((a, b) => a - b), [0, 800]);
  assert.deepEqual(part.face, [[500, 6], [500, 794]]);
  // with the outline as the outer face: the partition (inside the outline: on its own axis) ends on
  // the outer wall's centre line, and trimJoins stops it at the wall's inner face
  r = P.wallsFromLines([house, { pts: [[500, 6], [500, 794]] }], { thickness: 25, side: "inside" });
  const p2 = r.find(x => !x.closed), ring = r.find(x => x.closed);
  assert.deepEqual(p2.path, [[500, 12.5], [500, 787.5]]);
  const j = R.trimJoins([ring, p2]);
  assert.deepEqual(j[1].path, [[500, 25], [500, 775]]);
  // drawn up to the inner face (25 short of the line): snapped all the same
  r = P.wallsFromLines([house, { pts: [[300, 25], [300, 775]] }], { thickness: 25 });
  assert.deepEqual(r.find(x => !x.closed).path, [[300, 12.5], [300, 787.5]]);
  // a partition that stops far from everything stays where it is
  r = P.wallsFromLines([house, { pts: [[500, 200], [500, 600]] }], { thickness: 25 });
  assert.deepEqual(r.find(x => !x.closed).path, [[500, 200], [500, 600]]);

  // an open L outline: the wall grows towards the drawing's centroid
  r = P.wallsFromLines([{ pts: [[0, 0], [1000, 0], [1000, 800]] }], { thickness: 20 });
  assert.equal(r.length, 1); assert.equal(r[0].closed, false);
  assert.deepEqual(r[0].path, [[0, 10], [990, 10], [990, 800]]);
  // the same L given as two loose lines with the T rule meeting at the corner: one chain
  r = P.wallsFromLines([{ pts: [[0, 0], [1000, 0]] }, { pts: [[1000, 800], [1000, 0]] }], { thickness: 20, side: "outside" });
  assert.equal(r.length, 1); assert.deepEqual(r[0].path, [[0, -10], [1010, -10], [1010, 800]]);
}

// ---------- 3. walls from double lines ----------
{
  // an L of 25 cm walls, 5 x 4 m to its outer faces, with a 90 cm door in the long leg (jambs drawn)
  const left = { pts: [[0, 0], [200, 0], [200, 25], [0, 25]], closed: true };
  const right = { pts: [[290, 0], [500, 0], [500, 400], [475, 400], [475, 25], [290, 25]], closed: true };
  const swing = { pts: [[290, 25], [290, 115]] }; // the door leaf, drawn open
  const r = P.wallsFromDoubleLines([left, right, swing], { min: 5, max: 60 });
  assert.equal(r.walls.length, 1, JSON.stringify(r.walls));
  const w = r.walls[0];
  assert.equal(w.thickness, 25); assert.equal(w.closed, false); assert.equal(w.path.length, 3);
  const path = w.path[0][0] < w.path[2][0] ? w.path : w.path.slice().reverse();
  nearPt(path[0], [0, 12.5]); nearPt(path[1], [487.5, 12.5]); nearPt(path[2], [487.5, 400]);
  assert.equal(r.openings.length, 1);
  const op = r.openings[0];
  near(op.width, 90); nearPt(op.at, [245, 12.5]); near(Math.abs(op.dir[0]), 1); near(op.dir[1], 0);
  assert.equal(op.wall, 0); assert.equal(op.kind, "door"); assert.equal(op.thickness, 25);
  // caps and jambs are used up, the door leaf is left over
  assert.equal(r.rest.length, 1); assert.deepEqual(bbox(r.rest[0].pts), [290, 25, 290, 115]);
  // the solid: the L's area less nothing (the door is cut later)
  near(area(R.wallFootprint({ path: w.path, thickness: 25 })[0]), 500 * 25 + 375 * 25, 1e-6);

  // a window: glazing lines inside the gap are used up and mark it as a window
  const glass = [{ pts: [[200, 10], [290, 10]] }, { pts: [[200, 15], [290, 15]] }];
  const rw = P.wallsFromDoubleLines([left, right, ...glass]);
  assert.equal(rw.walls.length, 1); assert.equal(rw.openings.length, 1); assert.equal(rw.openings[0].kind, "window");
  assert.equal(rw.rest.length, 0);

  // a room as two loops (outer and inner face): one closed ring on the axis
  const room = P.wallsFromDoubleLines([{ pts: rect(0, 0, 600, 400), closed: true }, { pts: rect(20, 20, 580, 380), closed: true }]);
  assert.equal(room.walls.length, 1); assert.equal(room.walls[0].closed, true); assert.equal(room.walls[0].thickness, 20);
  assert.deepEqual(bbox(room.walls[0].path), [10, 10, 590, 390]); assert.equal(room.walls[0].path.length, 4);
  assert.deepEqual(room.openings, []); assert.deepEqual(room.rest, []);

  // a T: a 10 cm partition meeting a 25 cm wall; the wall's far face goes on across the joint
  const T = P.wallsFromDoubleLines([
    { pts: [[0, 0], [1000, 0]] }, { pts: [[0, 25], [300, 25], [300, 400]] }, { pts: [[310, 400], [310, 25], [1000, 25]] },
  ]);
  assert.equal(T.walls.length, 2, JSON.stringify(T.walls));
  const main = T.walls.find(x => x.thickness === 25), stem = T.walls.find(x => x.thickness === 10);
  assert.deepEqual(bbox(main.path), [0, 12.5, 1000, 12.5]);
  const sp = stem.path.slice().sort((a, b) => a[1] - b[1]);
  nearPt(sp[0], [305, 12.5]); nearPt(sp[1], [305, 400]);
  assert.deepEqual(T.openings, []);
  // trimJoins stops the stem at the main wall's face
  near(Math.min(...R.trimJoins([main, stem])[1].path.map(p => p[1])), 25);

  // single lines alone pair with nothing: all of them are rest
  const lone = P.wallsFromDoubleLines([{ pts: [[0, 0], [100, 0]] }, { pts: [[0, 200], [100, 200]] }]);
  assert.deepEqual(lone.walls, []); assert.equal(lone.rest.length, 2);
}

// ---------- 4. outlines ----------
{
  const big = { pts: rect(0, 0, 1000, 800).reverse(), closed: true }, small = { pts: rect(100, 100, 300, 300), closed: true };
  const o = P.outlineOf([small, { pts: [[0, 0], [5, 5]] }, big]);
  assert.equal(o.length, 4); near(P.signedArea(o), 800000); assert.deepEqual(bbox(o), [0, 0, 1000, 800]);
  assert.equal(P.outlineOf([{ pts: [[0, 0], [100, 0], [100, 100]] }]), null);
  // loose lines with partitions meeting the outline at its corners still give the outline
  const segs = rect(0, 0, 600, 400).map((p, i, r) => ({ a: p, b: r[(i + 1) % 4] }));
  const o2 = P.outlineOf([...segs, { a: [600, 0], b: [300, 200] }, { a: [0, 400], b: [300, 200] }, { a: [600, 400], b: [400, 300] }]);
  near(P.signedArea(o2), 240000, 1e-6); assert.equal(o2.length, 4);
  // double-line walls: the slab is the outer face
  const o3 = P.outlineOf([{ pts: rect(0, 0, 600, 400), closed: true }, { pts: rect(20, 20, 580, 380), closed: true }]);
  near(P.signedArea(o3), 240000);
}

// ---------- 5. drafting ----------
{
  // offset: a square outwards and inwards (either way round), an open line to its left
  const sq = rect(0, 0, 100, 100);
  assert.deepEqual(bbox(P.offset(sq, 10, true)), [-10, -10, 110, 110]);
  assert.deepEqual(bbox(P.offset(sq.slice().reverse(), 10, true)), [-10, -10, 110, 110]);
  assert.deepEqual(bbox(P.offset(sq, -10, true)), [10, 10, 90, 90]);
  near(area(P.offset(sq, 10, true)), 120 * 120); assert.equal(P.offset(sq, 10, true).length, 4);
  assert.deepEqual(P.offset([[0, 0], [100, 0], [100, 100]], 10), [[0, 10], [90, 10], [90, 100]]);
  assert.deepEqual(P.offset([[0, 0], [100, 0], [100, 100]], -10), [[0, -10], [110, -10], [110, 100]]);
  // a very sharp outside corner is bevelled (mitre limit 4 d)
  const sharp = P.offset([[0, 0], [100, 0], [0, 5]], -10);
  assert.equal(sharp.length, 4);
  for (const p of sharp.slice(1, 3)) assert.ok(Math.hypot(p[0] - 100, p[1]) <= 40 + 1e-9, JSON.stringify(p));

  // extendTo: forward to the nearest wall, or back to one it overshoots
  const walls = [{ a: [0, 100], b: [200, 100] }, { a: [0, 300], b: [200, 300] }];
  nearPt(P.extendTo({ a: [50, 0], b: [50, 50] }, walls), [50, 100]);
  nearPt(P.extendTo({ a: [50, 0], b: [50, 120] }, walls), [50, 100]);
  nearPt(P.extendTo({ a: [50, 0], b: [50, 250] }, walls), [50, 300]);
  assert.equal(P.extendTo({ a: [500, 0], b: [500, 50] }, walls), null);
  nearPt(P.extendTo({ a: [50, 0], b: [50, 50] }, [{ pts: rect(0, 80, 200, 120), closed: true }]), [50, 80]);

  // trimAt: cut by two lines, the middle piece (where it was picked) goes
  const seg = { a: [0, 0], b: [300, 0] }, cut = [{ a: [100, -50], b: [100, 50] }, { a: [200, -50], b: [200, 50] }];
  const kept = P.trimAt(seg, cut, [150, 3]);
  assert.equal(kept.length, 2);
  assert.deepEqual(kept.map(s => [s.a[0], s.b[0]]), [[0, 100], [200, 300]]);
  assert.deepEqual(P.trimAt(seg, cut, [20, 0]).map(s => [s.a[0], s.b[0]]), [[100, 200], [200, 300]]);
  assert.deepEqual(P.trimAt(seg, cut, [290, 0]).map(s => [s.a[0], s.b[0]]), [[0, 100], [100, 200]]);
  assert.deepEqual(P.trimAt(seg, [], [150, 0]), []);

  // fillet r = 50 on a square corner: tangent points 50 back, an arc of radius 50
  const A = { a: [0, 0], b: [200, 0] }, B = { a: [200, 0], b: [200, 200] };
  const f = P.fillet(A, B, 50);
  nearPt(f.a.a, [0, 0]); nearPt(f.a.b, [150, 0]); nearPt(f.b.a, [200, 50]); nearPt(f.b.b, [200, 200]);
  nearPt(f.arc[0], [150, 0]); nearPt(f.arc.at(-1), [200, 50]);
  assert.ok(f.arc.length >= 5, "at least 4 pieces");
  for (const p of f.arc) near(Math.hypot(p[0] - 150, p[1] - 50), 50, 1e-9);
  for (let k = 0; k + 1 < f.arc.length; k++) {
    const m = [(f.arc[k][0] + f.arc[k + 1][0]) / 2, (f.arc[k][1] + f.arc[k + 1][1]) / 2];
    assert.ok(50 - Math.hypot(m[0] - 150, m[1] - 50) <= 1 + 1e-9, "chord error within 1 cm");
  }
  // a big radius: more pieces, still within 1 cm
  const fb = P.fillet({ a: [0, 0], b: [2000, 0] }, { a: [2000, 0], b: [2000, 2000] }, 1000);
  assert.ok(fb.arc.length - 1 >= 18, String(fb.arc.length));
  // r = 0: lines that stop short of each other both run to the corner
  const f0 = P.fillet({ a: [0, 0], b: [180, 0] }, { a: [200, 200], b: [200, 30] }, 0);
  assert.deepEqual(f0.a, { a: [0, 0], b: [200, 0] }); assert.deepEqual(f0.b, { a: [200, 200], b: [200, 0] }); assert.deepEqual(f0.arc, []);
  // too large for the segments, or parallel: null
  assert.equal(P.fillet(A, B, 500), null);
  assert.equal(P.fillet(A, { a: [0, 10], b: [200, 10] }, 5), null);
}

// the outline of a frame whose beams run whole along their lines: an L, a rectangle, a free end left out
{
  const S = (l) => l.map(([a, b]) => ({ a, b })), area = (r) => Math.abs(P.signedArea(r)) / 1e4;
  const L = S([[[0, 0], [1250, 0]], [[0, 350], [1250, 350]], [[0, 800], [800, 800]], [[0, 0], [0, 800]], [[400, 0], [400, 800]], [[800, 0], [800, 800]], [[1250, 0], [1250, 350]]]);
  const o = P.frameOutline(L); assert.equal(o.length, 6); assert.ok(Math.abs(area(o) - (12.5 * 3.5 + 8 * 4.5)) < 1e-6);
  assert.equal(P.frameOutline([...L, { a: [1250, 0], b: [1450, 0] }]).length, 6);
  assert.ok(Math.abs(area(P.frameOutline(S([[[-50, 0], [650, 0]], [[-50, 400], [650, 400]], [[0, -50], [0, 450]], [[600, -50], [600, 450]]]))) - 24) < 1e-6);
  assert.equal(P.frameOutline(S([[[0, 0], [500, 0]], [[500, 0], [500, 500]]])), null);
}

// a room's label: the freest spot, clear of the furniture; the middle of an empty room
{
  const room = [[[0, 0], [400, 0], [400, 300], [0, 300]]];
  const a = P.labelSpot(room); assert.ok(Math.abs(a.p[0] - 200) < 15 && Math.abs(a.p[1] - 150) < 15 && Math.abs(a.r - 150) < 5, JSON.stringify(a));
  // a table over the middle and a counter along the left: the label goes to the free right part
  const b = P.labelSpot(room, [[120, 90, 280, 210], [0, 0, 60, 300]]); assert.ok(b.p[0] > 280 && b.r > 30, JSON.stringify(b));
  // an L: not in the notch
  const L = [[[0, 0], [400, 0], [400, 100], [100, 100], [100, 300], [0, 300]]], c = P.labelSpot(L); assert.ok(!(c.p[0] > 100 && c.p[1] > 100), JSON.stringify(c));
  assert.deepEqual(P.labelSpot([]), { p: [0, 0], r: 0 });
}
console.log("plan2d: ok");
