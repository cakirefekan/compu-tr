// node 3d/tests/recipes2.test.mjs: column height per piece and round columns, wall justification,
// wall joins (T and L), sized stairs, roofs
import * as M from "../public/app/mesh.js";
import * as R from "../public/app/recipes.js";
import { load } from "../public/app/boolean.js";
import assert from "node:assert/strict";
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, a + " != " + b);
const faceWith = (m, test) => m.f.findIndex((_, i) => test(M.faceNormal(m, i)));
const w = await load();
// the area of the union of polygons (manifold's CrossSection)
const unionArea = (polys) => { const cs = w.CrossSection.nonZero(polys); const a = cs.area(); cs.delete(); return a; };

// ---------- 1. columns: height per piece, a round option ----------
assert.deepEqual(R.RECIPES.column.perPiece, ["height"]);
assert.deepEqual(R.RECIPES.column.perType, ["width", "depth"]);
{
  const sq = R.make({ type: "column", params: { width: 30, depth: 50, height: 350 } });
  near(M.volume(sq), 30 * 50 * 350, 1e-3);
  const rc = { type: "column", params: { width: 40, depth: 40, height: 300, round: true } };
  const m = R.make(rc);
  assert.ok(M.isClosed(m)); near(M.bounds(m.v).hi[0] - M.bounds(m.v).lo[0], 40, 1e-6); near(M.bounds(m.v).hi[2], 300);
  near(M.volume(m), Math.PI * 400 * 300, Math.PI * 400 * 300 * 0.01);
  near(R.measures(rc).area, Math.PI * 400); near(R.measures(rc).depth, 40);
  const back = R.recognise("column", m); assert.ok(back && back.params.round); near(back.params.width, 40, 1e-3); near(back.params.height, 300);
  near(R.pushSizes(rc, m, faceWith(m, n => n[2] > 0.99), 20).height, 320);
  assert.equal(R.recognise("column", M.box(30, 40, 280)).params.round, undefined);
}

// ---------- 2. walls: the path as the axis, the left face or the right face ----------
{
  const base = { path: [[0, 0], [500, 0]], closed: false, thickness: 20, height: 280 };
  const yr = (j) => { const b = M.bounds(R.make({ type: "wall", params: { ...base, justify: j } }).v); return [b.lo[1], b.hi[1]]; };
  assert.deepEqual(yr(undefined), [-10, 10]); assert.deepEqual(yr("axis"), [-10, 10]);
  assert.deepEqual(yr("left"), [-20, 0]); assert.deepEqual(yr("right"), [0, 20]);
  near(M.volume(R.make({ type: "wall", params: { ...base, justify: "left" } })), 500 * 20 * 280, 1e-3);
  near(R.measures({ type: "wall", params: { ...base, justify: "left" } }).length, 500);
  // an L wall along its inner face (the line is its left face): the wall outside it
  const Lw = { path: [[0, 0], [500, 0], [500, 400]], thickness: 20, height: 100, justify: "left" };
  near(M.volume(R.make({ type: "wall", params: Lw })), (520 * 20 + 400 * 20) * 100, 1e-3);
  // a room's walls drawn round its inside face, counter-clockwise: the wall grows outwards
  const room = { path: [[0, 0], [500, 0], [500, 400], [0, 400]], closed: true, thickness: 20, height: 280 };
  near(M.volume(R.make({ type: "wall", params: { ...room, justify: "left" } })), (540 * 440 - 500 * 400) * 280, 1);
  near(M.volume(R.make({ type: "wall", params: { ...room, justify: "right" } })), (500 * 400 - 460 * 360) * 280, 1);
  near(M.volume(R.make({ type: "wall", params: room })), (520 * 420 - 480 * 380) * 280, 1);
  // drawn clockwise, the line as the right face puts the wall outside
  near(M.volume(R.make({ type: "wall", params: { ...room, path: room.path.slice().reverse(), justify: "right" } })), (540 * 440 - 500 * 400) * 280, 1);
  near(R.measures({ type: "wall", params: { ...room, justify: "left" } }).length, 1800);
  // thicker by pushing a side: the other side stays, the path goes with the face it is on
  const wl = { type: "wall", params: { ...base, justify: "left" } }, m = R.make(wl);
  const far = R.pushSizes(wl, m, faceWith(m, n => n[1] < -0.99), 10);
  near(far.thickness, 30); near(far.path[0][1], 0); assert.deepEqual(M.bounds(R.make({ type: "wall", params: far }).v).lo[1], -30);
  const own = R.pushSizes(wl, m, faceWith(m, n => n[1] > 0.99), 10);
  near(own.thickness, 30); near(own.path[0][1], 10); near(M.bounds(R.make({ type: "wall", params: own }).v).lo[1], -20);
  const wa = { type: "wall", params: base }, ma = R.make(wa), th = R.pushSizes(wa, ma, faceWith(ma, n => n[1] < -0.99), 10);
  near(th.path[0][1], -5); near(M.bounds(R.make({ type: "wall", params: th }).v).hi[1], 10);
}

// ---------- 3. wall joins ----------
{
  const T = 20;
  const prints = (walls, out) => walls.map((x, i) => R.wallFootprint({ ...x, path: out[i].path })[0]);
  const clean = (walls) => {
    const out = R.trimJoins(walls), ps = prints(walls, out);
    const sum = ps.reduce((s, p) => s + R.polyArea(p), 0);
    return { out, sum, union: unionArea(ps) };
  };
  // before: a T and an L overlap
  const tee = [{ path: [[0, 0], [1000, 0]], thickness: T }, { path: [[500, 0], [500, 400]], thickness: T }];
  const raw = prints(tee, tee);
  assert.ok(raw.reduce((s, p) => s + R.polyArea(p), 0) - unionArea(raw) > 100, "they overlapped before");
  // a T: the stem stops at the near face of the wall it meets
  let r = clean(tee);
  assert.deepEqual(r.out[0].path, [[0, 0], [1000, 0]]);
  near(r.out[1].path[0][1], 10); near(r.out[1].path[1][1], 400);
  near(r.sum, r.union, 1e-3); near(r.union, 1000 * 20 + 390 * 20, 1e-3);
  // the same T met from below, and drawn the other way
  r = clean([{ path: [[1000, 0], [0, 0]], thickness: T }, { path: [[500, -400], [500, 0]], thickness: T }]);
  near(r.out[1].path[1][1], -10); near(r.sum, r.union, 1e-3);
  // a T on a wall drawn along its face (justify left: the wall below the line)
  r = clean([{ path: [[0, 0], [1000, 0]], thickness: T, justify: "left" }, { path: [[500, -400], [500, 0]], thickness: T }]);
  near(r.out[1].path[1][1], -20); near(r.sum, r.union, 1e-3);
  // an L: the first runs on to the outer corner, the second stops at its inner face
  r = clean([{ path: [[0, 0], [500, 0]], thickness: T }, { path: [[500, 0], [500, 400]], thickness: T }]);
  assert.deepEqual(r.out[0].path.map(q => q.map(x => Math.round(x * 1e6) / 1e6)), [[0, 0], [510, 0]]);
  assert.deepEqual(r.out[1].path.map(q => q.map(x => Math.round(x * 1e6) / 1e6)), [[500, 10], [500, 400]]);
  near(r.sum, r.union, 1e-3);
  // a room of four walls on their axes: no corner counted twice, the ring's area
  const box4 = (j) => [[[0, 0], [500, 0]], [[500, 0], [500, 400]], [[500, 400], [0, 400]], [[0, 400], [0, 0]]].map(path => ({ path, thickness: T, justify: j }));
  r = clean(box4());
  near(r.sum, r.union, 1e-3); near(r.union, 520 * 420 - 480 * 380, 1e-3);
  // drawn on their inside faces (the walls outside the lines): the room is 500 x 400 inside
  r = clean(box4("left"));
  near(r.sum, r.union, 1e-3); near(r.union, 540 * 440 - 500 * 400, 1e-3);
  // an L with walls of two thicknesses
  r = clean([{ path: [[0, 0], [500, 0]], thickness: 30 }, { path: [[500, 0], [500, 400]], thickness: 10 }]);
  near(r.sum, r.union, 1e-3); near(r.union, 505 * 30 + 385 * 10, 1e-3);
  // a T on a ring of walls (a closed wall is never moved)
  const ring = { path: [[0, 0], [600, 0], [600, 400], [0, 400]], closed: true, thickness: T };
  r = R.trimJoins([ring, { path: [[300, 0], [300, 400]], thickness: 10 }]);
  assert.deepEqual(r[0].path, ring.path); near(r[1].path[0][1], 10); near(r[1].path[1][1], 390);
  // a slanted T leaves no gap: both corners of the end reach the face
  r = R.trimJoins([{ path: [[0, 0], [1000, 0]], thickness: T }, { path: [[500, 0], [700, 400]], thickness: T }]);
  const [e0, e1] = r[1].path, u = M.norm([e1[0] - e0[0], e1[1] - e0[1], 0]), nl = [-u[1], u[0]];
  const ys = [10, -10].map(s => e0[1] + nl[1] * s);
  near(Math.max(...ys), 10, 1e-9); assert.ok(Math.min(...ys) < 10 && Math.min(...ys) > -10, JSON.stringify(ys));
  // walls that do not touch stay; a wall's joined path is what its solid is made from
  r = R.trimJoins([{ path: [[0, 0], [100, 0]], thickness: T }, { path: [[0, 200], [100, 200]], thickness: T }]);
  assert.deepEqual(r.map(x => x.path), [[[0, 0], [100, 0]], [[0, 200], [100, 200]]]);
  const jw = { type: "wall", params: { path: [[0, 0], [500, 0]], joined: [[0, 0], [510, 0]], thickness: 20, height: 100 } };
  near(M.volume(R.make(jw)), 510 * 20 * 100, 1e-3); near(R.measures(jw).length, 500);
  const jm = R.make(jw);
  assert.equal(R.pushSizes(jw, jm, faceWith(jm, n => n[0] > 0.99), 10).joined, undefined, "a change drops the joins");
}

// ---------- 4. stairs ----------
{
  assert.ok(R.isSized({ type: "stairs", params: { rise: 300 } }));
  assert.ok(!R.isSized({ type: "stairs", params: { width: 100, rise: 300, run: 28, steps: 17 } }), "the library's stairs stay library items");
  // a 3.00 storey: 17 risers of 17.65, 16 treads of 28: 2r + g = 63.3
  const st = { type: "stairs", params: { rise: 300, width: 100, shape: "straight" } }, ms = R.measures(st);
  assert.equal(ms.risers, 17); near(ms.riser, 300 / 17); near(ms.tread, 28); near(ms.blondel, 600 / 17 + 28); assert.equal(ms.ok, true);
  const m = R.make(st);
  assert.ok(M.isClosed(m));
  const b = M.bounds(m.v);
  near(b.hi[1], 16 * 28); near(b.hi[2], 300 - 300 / 17); near(b.lo[0], -50); near(b.hi[0], 50);
  near(M.volume(m), 28 * (300 / 17) * 100 * (17 * 16 / 2), 1e-3);
  assert.deepEqual(ms.footprint, [[-50, 0], [50, 0], [50, 448], [-50, 448]]);
  // a steep one is red: run 16 x 22
  const steep = R.measures({ type: "stairs", params: { rise: 300, run: 16 * 22, width: 100 } });
  near(steep.tread, 22); assert.equal(steep.ok, false);
  assert.equal(R.measures({ type: "stairs", params: { rise: 400, run: 22 * 26 } }).ok, true);   // 23 risers of 17.4
  assert.equal(R.measures({ type: "stairs", params: { rise: 2000 } }).risers, 40);
  assert.equal(R.measures({ type: "stairs", params: { rise: 20 } }).risers, 2);
  // the volume of treads: sum of (tread length x height) x width
  const vol = (ts, w) => ts.reduce((s, [l, z]) => s + l * z, 0) * w;
  // straight with a landing: 9 + 8 risers, 15 treads, a 120 landing at 9 risers
  {
    const p = { rise: 300, run: 15 * 28, width: 100, landing: 120 }, mm = R.measures({ type: "stairs", params: p }), r = 300 / 17;
    near(mm.tread, 28); assert.equal(mm.landing, 120);
    const s = R.make({ type: "stairs", params: p });
    assert.ok(M.isClosed(s)); near(M.bounds(s.v).hi[1], 15 * 28 + 120);
    const ts = [...Array.from({ length: 8 }, (_, i) => [28, (i + 1) * r]), [120, 9 * r], ...Array.from({ length: 7 }, (_, i) => [28, (10 + i) * r])];
    near(M.volume(s), vol(ts, 100), 1e-2);
  }
  // L: 9 risers up to a 100 x 100 landing, then 8 to the right
  {
    const p = { rise: 300, width: 100, shape: "L" }, mm = R.measures({ type: "stairs", params: p }), r = 300 / 17;
    near(mm.tread, 28); assert.equal(mm.risers, 17);
    const s = R.make({ type: "stairs", params: p }), bb = M.bounds(s.v);
    assert.ok(M.isClosed(s));
    near(bb.hi[1], 8 * 28 + 100); near(bb.hi[0], 50 + 7 * 28); near(bb.hi[2], 16 * r);
    const v1 = vol([...Array.from({ length: 8 }, (_, i) => [28, (i + 1) * r]), [100, 9 * r]], 100), v2 = vol(Array.from({ length: 7 }, (_, i) => [28, (10 + i) * r]), 100);
    near(M.volume(s), v1 + v2, 1e-2);
    near(R.polyArea(mm.footprint), 100 * (8 * 28 + 100) + 7 * 28 * 100, 1e-6);
    near(mm.area, R.polyArea(mm.footprint));
  }
  // U: back along -y beside the first flight, the landing across both
  {
    const p = { rise: 300, width: 120, shape: "U", landing: 130 }, mm = R.measures({ type: "stairs", params: p }), r = 300 / 17;
    const s = R.make({ type: "stairs", params: p }), bb = M.bounds(s.v);
    assert.ok(M.isClosed(s));
    near(bb.lo[0], -60); near(bb.hi[0], 180); near(bb.hi[1], 8 * 28 + 130); near(bb.lo[1], 0);
    const v1 = vol([...Array.from({ length: 8 }, (_, i) => [28, (i + 1) * r]), [130, 9 * r]], 120), v2 = vol([[130, 9 * r], ...Array.from({ length: 7 }, (_, i) => [28, (10 + i) * r])], 120);
    near(M.volume(s), v1 + v2, 1e-2);
    near(R.polyArea(mm.footprint), 120 * (8 * 28 + 130) + 120 * (7 * 28 + 130), 1e-6);
    // an even count: both flights the same, the footprint a rectangle
    assert.equal(R.measures({ type: "stairs", params: { rise: 280, shape: "U" } }).footprint.length, 4);
  }
  assert.equal(R.pushSizes(st, m, faceWith(m, n => n[2] > 0.99), 10), null);
}

// ---------- 5. roofs ----------
{
  const rect = [[0, 0], [600, 0], [600, 400], [0, 400]], k = Math.tan(Math.PI / 6);
  const roof = (q) => ({ type: "roof", params: { outline: rect, pitch: 30, thickness: 20, overhang: 0, parapet: 0, ...q } });
  const check = (r, vol, faces) => {
    const m = R.make(r);
    assert.ok(M.isClosed(m), JSON.stringify(r.params.form)); assert.ok(M.openEdges(m).length === 0);
    near(M.bounds(m.v).lo[2], 0); near(M.volume(m), vol, vol * 1e-9 + 1e-3);
    if (faces) assert.equal(m.f.length, faces, r.params.form + " faces");
    near(R.measures(r).ridge, M.bounds(m.v).hi[2], 1e-6);
    return m;
  };
  // flat: a slab; with a parapet: the slab and a 20 wall round its edge, one solid
  check(roof({ form: "flat" }), 600 * 400 * 20, 6);
  const tp = roof({ form: "flat", parapet: 100 });
  check(tp, 600 * 400 * 20 + (600 * 400 - 560 * 360) * 100, 2 + 4 + 4 + 1);
  near(R.measures(tp).height, 120);
  // shed: rising along +y
  const shed = check(roof({ form: "shed" }), 600 * 400 * 20 + 600 * k * 400 * 400 / 2, 6);
  near(M.bounds(shed.v).hi[2], 20 + k * 400);
  // gable: the ridge along the long side (x here), at the middle
  check(roof({ form: "gable" }), 600 * (400 * 20 + k * 400 * 400 / 4), 7);
  near(R.measures(roof({ form: "gable" })).ridge, 20 + k * 200);
  const tall = check(roof({ form: "gable", outline: [[0, 0], [400, 0], [400, 600], [0, 600]] }), 600 * (400 * 20 + k * 400 * 400 / 4), 7);
  near(M.bounds(tall.v).hi[2], 20 + k * 200);
  // hip: four slopes (b h (3a - b) / 6 above the eaves)
  check(roof({ form: "hip" }), 600 * 400 * 20 + 400 * (200 * k) * (3 * 600 - 400) / 6, 9);
  check(roof({ form: "hip", outline: [[0, 0], [400, 0], [400, 400], [0, 400]] }), 400 * 400 * 20 + 400 * 400 * 200 * k / 3, 9);
  // an overhang: the outline 50 bigger all round
  const oh = roof({ form: "gable", overhang: 50 });
  near(R.measures(oh).area, 700 * 500); check(oh, 700 * (500 * 20 + k * 500 * 500 / 4), 7);
  near(R.measures(roof({ form: "gable" })).roofArea, 240000 / Math.cos(Math.PI / 6));
  // an L-shaped house: the bounding box's roof, cut to the outline (one closed solid)
  const L = [[0, 0], [800, 0], [800, 300], [300, 300], [300, 600], [0, 600]];
  for (const form of ["shed", "gable", "hip"]) {
    const r = roof({ form, outline: L }), m = R.make(r);
    assert.ok(M.isClosed(m), form + " on an L"); near(M.bounds(m.v).lo[2], 0);
    near(R.measures(r).ridge, M.bounds(m.v).hi[2], 1e-6);
    assert.ok(M.volume(m) > R.polyArea(L) * 20 && M.volume(m) < R.polyArea(L) * R.measures(r).ridge, form);
  }
  // pitch 0 is flat
  near(M.volume(R.make(roof({ form: "hip", pitch: 0 }))), 600 * 400 * 20, 1e-3);
  assert.equal(R.pushSizes(roof({}), R.make(roof({})), 0, 10), null);
}
console.log("recipes2: all good");
