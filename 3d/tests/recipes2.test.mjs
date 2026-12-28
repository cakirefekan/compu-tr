// node 3d/tests/recipes2.test.mjs: column height per piece and round columns, wall justification,
// wall joins (T and L), sized stairs (a U's gap), roofs (a covering over an empty attic) and what they are
// made of, stair rails and wells
import * as M from "../public/core/mesh.js";
import * as R from "../public/app/recipes.js";
import { load } from "../public/core/boolean.js";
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
  // cast in concrete: the treads on a 15 cm waist slab, open underneath, the last riser up to the floor above
  const m = R.make(st);
  assert.ok(M.isClosed(m));
  const b = M.bounds(m.v);
  near(b.hi[1], 16 * 28); near(b.hi[2], 300); near(b.lo[0], -50); near(b.hi[0], 50); near(b.lo[2], 0);
  const solid = 28 * (300 / 17) * 100 * (17 * 16 / 2);
  assert.ok(M.volume(m) > 0.1 * solid && M.volume(m) < 0.4 * solid, "a waist slab, not a solid wedge: " + M.volume(m) / solid);
  assert.deepEqual(ms.footprint, [[-50, 0], [50, 0], [50, 448], [-50, 448]]);
  // the plan still reads the treads (16 of them, the top one a riser under the floor)
  const sp0 = R.stairPlan(st.params), ring0 = sp0.flights[0][0];
  assert.equal((ring0.length - 2) / 2, 16); near(ring0.at(-2)[1], 300 - 300 / 17);
  console.log("ok - a straight stair on its waist slab, up to the floor above");
  // a steep one is red: run 16 x 22
  const steep = R.measures({ type: "stairs", params: { rise: 300, run: 16 * 22, width: 100 } });
  near(steep.tread, 22); assert.equal(steep.ok, false);
  assert.equal(R.measures({ type: "stairs", params: { rise: 400, run: 22 * 27 } }).ok, true);   // 23 risers of 17.4
  assert.equal(R.measures({ type: "stairs", params: { rise: 400, run: 22 * 26 } }).ok, false, "a tread under 27");
  assert.equal(R.measures({ type: "stairs", params: { rise: 300, width: 60 } }).ok, false, "a stair 60 wide");
  // a number of risers given (the audit's fix) holds while its risers are 14 to 18 high
  assert.equal(R.measures({ type: "stairs", params: { rise: 300, risers: 19 } }).risers, 19); assert.equal(R.measures({ type: "stairs", params: { rise: 200, risers: 19 } }).risers, 12);
  assert.equal(R.measures({ type: "stairs", params: { rise: 2000 } }).risers, 40);
  assert.equal(R.measures({ type: "stairs", params: { rise: 20 } }).risers, 2);
  // straight with a landing: a 120 landing plate 15 cm thick at 9 risers, between two flights
  {
    const p = { rise: 300, run: 15 * 28, width: 100, landing: 120 }, mm = R.measures({ type: "stairs", params: p }), r = 300 / 17;
    near(mm.tread, 28); assert.equal(mm.landing, 120);
    const s = R.make({ type: "stairs", params: p });
    assert.ok(M.isClosed(s)); near(M.bounds(s.v).hi[1], 15 * 28 + 120); near(M.bounds(s.v).hi[2], 300);
    const plate = R.stairPlan(p).pieces[1][0], zs = plate.map(q => q[1]);
    near(Math.max(...zs) - Math.min(...zs), 15); near(Math.max(...zs), 9 * r);
  }
  // L: 9 risers up to a 100 x 100 landing, then 8 to the right
  {
    const p = { rise: 300, width: 100, shape: "L" }, mm = R.measures({ type: "stairs", params: p });
    near(mm.tread, 28); assert.equal(mm.risers, 17);
    const s = R.make({ type: "stairs", params: p }), bb = M.bounds(s.v);
    assert.ok(M.isClosed(s));
    near(bb.hi[1], 8 * 28 + 100); near(bb.hi[0], 50 + 7 * 28); near(bb.hi[2], 300);
    near(R.polyArea(mm.footprint), 100 * (8 * 28 + 100) + 7 * 28 * 100, 1e-6);
    near(mm.area, R.polyArea(mm.footprint));
  }
  // U: back along -y beside the first flight, the landing plate across both (gap 0: side by side)
  {
    const p = { rise: 300, width: 120, shape: "U", landing: 130, gap: 0 }, mm = R.measures({ type: "stairs", params: p });
    const s = R.make({ type: "stairs", params: p }), bb = M.bounds(s.v);
    assert.ok(M.isClosed(s));
    near(bb.lo[0], -60); near(bb.hi[0], 180); near(bb.hi[1], 8 * 28 + 130); near(bb.lo[1], 0); near(bb.hi[2], 300);
    near(R.polyArea(mm.footprint), 120 * (8 * 28 + 130) + 120 * (7 * 28 + 130), 1e-6);
    // an even count: both flights the same, the footprint a rectangle
    assert.equal(R.measures({ type: "stairs", params: { rise: 280, shape: "U", gap: 0 } }).footprint.length, 4);
  }
  // U with its gap (15 by default): the second flight 15 further, the landing across both and the gap
  {
    const p = { rise: 300, width: 120, shape: "U", landing: 130 }, sp = R.stairPlan(p), mm = R.measures({ type: "stairs", params: p });
    const s = R.make({ type: "stairs", params: p }), bb = M.bounds(s.v);
    assert.ok(M.isClosed(s)); near(sp.gap, 15);
    near(bb.lo[0], -60); near(bb.hi[0], 195); near(bb.hi[2], 300);
    // the cast pieces: flight, landing plate (-60..195), flight (75..195); the plan's flights the same
    assert.deepEqual(sp.pieces.map(x => [x[2], x[3]]), [[-60, 60], [-60, 195], [75, 195]]);
    assert.deepEqual(sp.flights.map(x => [x[2], x[3]]), [[-60, 60], [75, 195]]);
    // the footprint holds the gap (the well the floor above needs): 135 x 28, then 255 x 326
    near(R.polyArea(mm.footprint), 135 * 28 + 255 * 326, 1e-6);
    // nothing of the stair in the gap below the landing
    const inGap = s.v.filter(q => q[0] > 60 + 1e-6 && q[0] < 75 - 1e-6);
    assert.equal(inGap.length, 0);
    assert.equal(R.measures({ type: "stairs", params: { rise: 280, shape: "U" } }).footprint.length, 4);
    near(M.bounds(R.make({ type: "stairs", params: { ...p, gap: 20 } }).v).hi[0], 200);
    // a straight or an L stair has no gap
    assert.equal(R.stairPlan({ rise: 300, shape: "L", gap: 30 }).gap, 0);
  }
  assert.equal(R.pushSizes(st, m, faceWith(m, n => n[2] > 0.99), 10), null);
}

// ---------- 5. roofs ----------
{
  const rect = [[0, 0], [600, 0], [600, 400], [0, 400]], k = Math.tan(Math.PI / 6), c = Math.cos(Math.PI / 6);
  const roof = (q) => ({ type: "roof", params: { outline: rect, pitch: 30, thickness: 20, overhang: 0, parapet: 0, ...q } });
  // flat: a slab; with a parapet: the slab and a 20 wall round its edge, one solid
  const flat = (r, vol, faces) => {
    const m = R.make(r);
    assert.ok(M.isClosed(m)); near(M.bounds(m.v).lo[2], 0); near(M.volume(m), vol, vol * 1e-9 + 1e-3);
    assert.equal(m.f.length, faces); near(R.measures(r).ridge, M.bounds(m.v).hi[2], 1e-6);
  };
  flat(roof({ form: "flat" }), 600 * 400 * 20, 6);
  const tp = roof({ form: "flat", parapet: 100 });
  flat(tp, 600 * 400 * 20 + (600 * 400 - 560 * 360) * 100, 2 + 4 + 4 + 1);
  near(R.measures(tp).height, 120);
  // sloped: the covering only (20 square to its planes: 20 / cos 30 plumb), over an empty attic. It rests
  // on rafters 10 deep that sit on the wall plate's top outer edge (10 up, 15 in): its top over the eaves e
  // (and under it the boarding with its underlay, 2.4 square to the planes)
  const D = 20 / c, e = 10 + D + 2.4 / c + 10 / c - 15 * k;
  const check = (r, faces) => {
    const m = R.make(r), b = M.bounds(m.v), ms = R.measures(r);
    assert.ok(M.isClosed(m), JSON.stringify(r.params.form)); assert.ok(M.openEdges(m).length === 0);
    // the shell's volume: its plumb thickness over the outline (a solid roof would be far more)
    near(M.volume(m), ms.area * D, ms.area * D * 1e-9);
    if (faces) assert.equal(m.f.length, faces, r.params.form + " faces");
    near(ms.ridge, b.hi[2], 1e-6); near(ms.eaves - D, b.lo[2], 1e-6);
    return m;
  };
  const shed = check(roof({ form: "shed" }), 6);
  near(M.bounds(shed.v).hi[2], e + k * 400); near(R.measures(roof({ form: "shed" })).eaves, e);
  // gable: the ridge along the long side (x here), at the middle; top 2, underside 2, 4 edges
  check(roof({ form: "gable" }), 8);
  near(R.measures(roof({ form: "gable" })).ridge, e + k * 200);
  const tall = check(roof({ form: "gable", outline: [[0, 0], [400, 0], [400, 600], [0, 600]] }), 8);
  near(M.bounds(tall.v).hi[2], e + k * 200);
  // hip: four slopes; a square one is a pyramid
  check(roof({ form: "hip" }), 12);
  check(roof({ form: "hip", outline: [[0, 0], [400, 0], [400, 400], [0, 400]] }), 12);
  // an overhang: the outline 50 bigger all round, the eaves lower, the ridge where it was
  const oh = roof({ form: "gable", overhang: 50 });
  near(R.measures(oh).area, 700 * 500); check(oh, 8);
  near(R.measures(oh).eaves, e - 50 * k); near(R.measures(oh).ridge, e + 200 * k);
  near(R.measures(roof({ form: "gable" })).roofArea, 240000 / Math.cos(Math.PI / 6));
  // the attic is empty: the middle of the outline is covered only near the ridge
  {
    const m = R.make(roof({ form: "gable" })), mid = m.v.filter(q => Math.abs(q[1] - 200) < 1);
    assert.ok(mid.length && mid.every(q => q[2] > e + 200 * k - D - 1e-6), "only the covering at the ridge");
  }
  // an L-shaped house: the bounding box's roof, cut to the outline (one closed shell)
  const L = [[0, 0], [800, 0], [800, 300], [300, 300], [300, 600], [0, 600]];
  for (const form of ["shed", "gable", "hip"]) check(roof({ form, outline: L }));
  // pitch 0 is flat
  near(M.volume(R.make(roof({ form: "hip", pitch: 0 }))), 600 * 400 * 20, 1e-3);
  assert.equal(R.pushSizes(roof({}), R.make(roof({})), 0, 10), null);
  console.log("ok - sloped roofs are a covering over an empty attic");
}

// ---------- 6. what a sloped roof is made of ----------
{
  const rect = [[0, 0], [600, 0], [600, 400], [0, 400]], k = Math.tan(Math.PI / 6), c = Math.cos(Math.PI / 6), D = 20 / c, hv = 10 / c;
  const Bd = 2.4 / c, e = 10 + D + Bd + 10 / c - 15 * k;
  const P = (q) => ({ outline: rect, pitch: 30, thickness: 20, overhang: 0, form: "gable", ...q });
  assert.deepEqual(R.roofParts(P({ form: "flat" })), []);
  assert.deepEqual(R.roofParts(P({ pitch: 0 })), []);
  const parts = R.roofParts(P({})), by = Object.fromEntries(parts.map(x => [x.part, x]));
  assert.deepEqual(parts.map(x => x.part), ["gablewall", "insulation", "wallplate", "ridge", "purlins", "soleplates", "ridgecap", "posts", "rafters", "boarding", "fascia", "gutter"]);
  // the gable walls: two, 15 thick, on the short sides, from the slab to the underside of the boarding
  { const g = by.gablewall.mesh, b = M.bounds(g.v), h0 = 10 + hv - 15 * k; near(M.volume(g), 2 * 15 * 400 * (h0 + 100 * k), 5); near(b.hi[2], h0 + 200 * k, 0.05); near(b.lo[2], 0); assert.ok(g.v.every(q => q[0] < 15.01 || q[0] > 584.99)); }
  assert.ok(!R.roofParts(P({ form: "hip" })).some(x => x.part === "gablewall"), "a hipped roof has none");
  { const s = R.roofParts(P({ form: "shed" })).find(x => x.part === "gablewall"); assert.ok(s && M.isClosed(s.mesh)); }
  for (const x of parts) {
    assert.ok(M.isClosed(x.mesh) && M.volume(x.mesh) > 0, x.part);
    assert.ok(x.name.tr && x.name.en && /^#[0-9a-f]{6}$/.test(x.color), x.part);
    assert.ok(!/[âîûÂÎÛ]/.test(x.name.tr), x.name.tr);
  }
  assert.equal(by.insulation.name.tr, "Isı yalıtımı"); assert.equal(by.insulation.color, "#efe3a8");
  for (const q of ["wallplate", "ridge", "purlins", "posts", "rafters"]) assert.equal(by[q].color, "#a9825a");
  assert.equal(by.fascia.color, "#f1ede4"); assert.equal(by.gutter.color, "#8a8f99");
  const B = (q) => M.bounds(by[q].mesh.v), r6 = (b) => [b.lo, b.hi].map(v => v.map(x => Math.round(x * 1e6) / 1e6));
  // the wall plate 10 x 10 along the outline 15 in, the insulation 8 on the slab inside it (the posts through it)
  assert.deepEqual(r6(B("wallplate")), [[15, 15, 0], [585, 385, 10]]);
  near(M.volume(by.wallplate.mesh), (570 * 370 - 550 * 350) * 10, 1e-3);
  assert.deepEqual(r6(B("insulation")), [[25, 25, 0], [575, 375, 8]]);
  near(M.volume(by.insulation.mesh), (550 * 350 - 12 * 100) * 8, 1e-3);
  // all of it under the covering's underside (the top less D)
  const top = (x, y) => e + k * Math.min(y, 400 - y);
  for (const q of ["insulation", "wallplate", "ridge", "purlins", "posts", "rafters"]) assert.ok(by[q].mesh.v.every(v => v[2] <= top(v[0], v[1]) - D + 1e-6), q + " under the covering");
  // 13 rafters a side (596 across, at most 50 apart), their tops on the underside; at the eaves they pass
  // over the plate's top outer edge (10 up at y = 15)
  assert.equal(by.rafters.mesh.v.length, 26 * 8);
  assert.equal(by.rafters.mesh.v.filter(v => Math.abs(v[2] - (top(v[0], v[1]) - D - Bd)) < 1e-6).length, 26 * 4);
  const tail = Math.min(...by.rafters.mesh.v.filter(v => v[1] < 10).map(v => v[2]));
  // (they stop at the fascia's back, 7 in from the covering's edge)
  near(tail + 8 * k, 10, 1e-6);
  // the ridge purlin under the rafters, inside the walls; 4 posts from the slab up to it (at most 200 apart)
  near(B("ridge").hi[2], e + 200 * k - D - Bd - hv - 5 * k, 1e-6); near(B("ridge").lo[0], 15); near(B("ridge").hi[0], 585);
  near(B("ridge").lo[1], 195); near(B("ridge").hi[1], 205);
  // and a purlin halfway up each side (under the rafters), on 4 posts of its own
  assert.equal(by.posts.mesh.v.length, 12 * 8); near(B("posts").lo[2], 0); near(B("posts").hi[2], B("ridge").lo[2], 1e-6);
  assert.equal(by.purlins.mesh.v.length, 2 * 8);
  for (const y of [100, 300]) assert.ok(by.purlins.mesh.v.some(v => Math.abs(v[1] - y) < 6), "a purlin at y " + y);
  // the cappings along the ridge, on the covering
  // (a half-round row 18 across: its centre just under the crease, its top 6 over the tiles)
  assert.ok(B("ridgecap").lo[2] > e + 200 * k - 16 && B("ridgecap").hi[2] > e + 200 * k + 5);
  const px = [...new Set(by.posts.mesh.v.map(v => Math.round(v[0])))].sort((a, b) => a - b);
  for (let i = 2; i < px.length; i += 2) assert.ok(px[i] - px[i - 2] <= 200 + 1e-6);
  // the fascia along the two eaves under the covering's edge, the gutter outside them
  assert.equal(by.fascia.mesh.v.length, 2 * 8); assert.equal(by.gutter.mesh.v.length, 12 * 8);
  // the boarding just under the covering; the soffit under the eaves, level with the fascia's bottom
  near(B("boarding").hi[2], e + 200 * k - D, 1e-6);
  { const so = R.roofParts(P({ overhang: 50 })).find(x => x.part === "soffit"); assert.ok(so && M.isClosed(so.mesh) && M.volume(so.mesh) > 0, "a soffit under an overhang"); near(M.bounds(so.mesh.v).lo[2], e - 50 * k - D - Bd - 21.5, 1e-6); }
  // (the fascia's face 5 in from the tiles' edge, under the boarding; the gutter's back against it, its
  // middle 0.5 out, 13 across; its back lip 1 under the boarding)
  near(B("fascia").lo[1], 5); near(B("fascia").hi[2], e - D - Bd); near(B("fascia").lo[2], e - D - Bd - 20);
  near(B("gutter").lo[1], -6.5); near(B("gutter").hi[1], 406.5); near(B("gutter").hi[2], e - D - Bd - 1);
  // falling to the ends: 3 per thousand over half the eave
  near(B("gutter").lo[2], e - D - Bd - 1 - 12 - 0.003 * 600 / 2, 1e-6);
  // with an overhang the eaves go out with it
  const ob = M.bounds(R.roofParts(P({ overhang: 50 })).find(x => x.part === "gutter").mesh.v);
  near(ob.lo[1], -56.5); near(ob.lo[0], -50);
  // hip: rafters (shorter on the hip planes) and hip rafters, all under the covering; a ridge purlin, 2 posts
  {
    const hp = R.roofParts(P({ form: "hip" })), hb = Object.fromEntries(hp.map(x => [x.part, x]));
    const topH = (x, y) => e + k * Math.min(y, 400 - y, x, 600 - x);
    for (const x of hp) if (x.part !== "fascia" && x.part !== "gutter" && x.part !== "ridgecap") assert.ok(x.mesh.v.every(v => v[2] <= topH(v[0], v[1]) - D + 1e-6), "hip " + x.part);
    assert.equal(hb.posts.mesh.v.length, 8 * 8); assert.equal(hb.fascia.mesh.v.length, 4 * 8);
    // the purlins go round, meeting at the hips (one post where two meet); 4 rows of cappings (ridge and hips)
    assert.equal(hb.purlins.mesh.v.length, 4 * 8); assert.equal(hb.ridgecap.mesh.v.length, 5 * 24);
    const rb = M.bounds(hb.ridge.mesh.v); near(rb.lo[0], 200); near(rb.hi[0], 400);
    // the rafters of an end (hip) plane are no longer than its depth to the hip
    const jacks = [], n = hb.rafters.mesh.v.length / 8;
    for (let i = 0; i < n; i++) { const vs = hb.rafters.mesh.v.slice(8 * i, 8 * i + 8), b = M.bounds(vs); jacks.push(b); }
    const west = jacks.filter(b => b.hi[0] < 200 && b.hi[0] - b.lo[0] > b.hi[1] - b.lo[1]);
    assert.ok(west.length >= 5 && west.every(b => b.hi[0] <= 200 + 1e-6), "jack rafters stop at the hips");
    // a pyramid: one king post, no ridge purlin
    const py = R.roofParts(P({ form: "hip", outline: [[0, 0], [400, 0], [400, 400], [0, 400]] }));
    assert.ok(!py.some(x => x.part === "ridge")); assert.equal(py.find(x => x.part === "posts").mesh.v.length, 5 * 8);
  }
  // shed: the purlin along the high side (35 in, over its posts), the eaves only along the low one
  {
    const sp = Object.fromEntries(R.roofParts(P({ form: "shed" })).map(x => [x.part, x]));
    const rb = M.bounds(sp.ridge.mesh.v); near((rb.lo[1] + rb.hi[1]) / 2, 400 - 35);
    assert.equal(sp.fascia.mesh.v.length, 8); near(M.bounds(sp.gutter.mesh.v).lo[1], -6.5);
  }
  // an L-shaped house: closed parts all the same
  for (const form of ["shed", "gable", "hip"]) for (const x of R.roofParts(P({ form, overhang: 30, outline: [[0, 0], [800, 0], [800, 300], [300, 300], [300, 600], [0, 600]] })))
    assert.ok(M.isClosed(x.mesh) && M.volume(x.mesh) > 0, form + " L " + x.part);
  console.log("ok - a roof's insulation, plate, purlin, posts, rafters, fascia and gutter");
}

// ---------- 7. stair rails and the well ----------
{
  const r17 = 300 / 17, slope = Math.hypot(1, r17 / 28);
  const parts = (p) => Object.fromEntries(R.stairRails(p).map(x => [x.part, x]));
  // centres of the upright bars (8 points each) and their widths
  const bars = (m) => Array.from({ length: m.v.length / 8 }, (_, i) => M.bounds(m.v.slice(8 * i, 8 * i + 8)));
  // a straight stair, a wall on its left: the rail on +x, 90 over the nosings, posts at most 120 apart
  // along it, balusters 12 clear at most
  {
    const st = parts({ rise: 300, width: 100 });
    assert.deepEqual(Object.keys(st), ["handrail", "posts", "balusters"]);
    for (const x of Object.values(st)) {
      assert.ok(M.isClosed(x.mesh) && M.volume(x.mesh) > 0, x.part); assert.equal(x.color, "#4a4f57");
      assert.ok(M.bounds(x.mesh.v).lo[0] > 40, x.part + " on the open side");
    }
    assert.equal(st.handrail.name.tr, "Küpeşte"); assert.equal(st.posts.name.tr, "Dikmeler"); assert.equal(st.balusters.name.tr, "Korkuluk");
    // the handrail's top: 90 over the nosing line (at the top nosing: the floor above at 300)
    near(M.bounds(st.handrail.mesh.v).hi[2], 390, 1);
    near(M.bounds(st.handrail.mesh.v).lo[2], r17 + 90 - 5, 1);
    const ps = bars(st.posts.mesh).map(b => (b.lo[1] + b.hi[1]) / 2).sort((a, b) => a - b);
    for (let i = 1; i < ps.length; i++) assert.ok((ps[i] - ps[i - 1]) * slope <= 120 + 1e-6);
    near(ps[0], 3); near(ps.at(-1), 16 * 28 - 3);
    const all = [...bars(st.posts.mesh), ...bars(st.balusters.mesh)].map(b => ({ y: (b.lo[1] + b.hi[1]) / 2, w: b.hi[1] - b.lo[1] })).sort((a, b) => a.y - b.y);
    for (let i = 1; i < all.length; i++) assert.ok(all[i].y - all[i - 1].y - (all[i].w + all[i - 1].w) / 2 <= 12 + 1e-6, "12 clear");
    // a post stands on its tread and reaches the rail
    const p0 = bars(st.posts.mesh)[0]; near(p0.lo[2], r17); near(p0.hi[2], r17 + 3 * r17 / 28 + 87.5, 1e-6);
    // on finished treads (7 cm): the rail 90 over the finished nosings, the posts on the finish
    const fin = Object.fromEntries(R.stairRails({ rise: 300, width: 100 }, { fin: 7 }).map(x => [x.part, x]));
    near(M.bounds(fin.handrail.mesh.v).hi[2], 397, 1); near(bars(fin.posts.mesh)[0].lo[2], r17 + 7);
    // the walls as they stand decide: none beside it (a wall test that finds none) -> rails on both sides;
    // walls on both sides -> none
    const both = R.stairRails({ rise: 300, width: 100 }, { wallAt: () => false }), xs = M.bounds(both.find(x => x.part === "handrail").mesh.v);
    assert.ok(xs.lo[0] < -40 && xs.hi[0] > 40, "a rail on each open side");
    assert.equal(R.stairRails({ rise: 300, width: 100 }, { wallAt: () => true }).length, 0);
  }
  // the wall on the right: the rail on -x; no walls: both sides
  assert.ok(Object.values(parts({ rise: 300, walls: "right" })).every(x => M.bounds(x.mesh.v).hi[0] < -40));
  {
    const b = M.bounds(parts({ rise: 300, walls: "none" }).handrail.mesh.v);
    assert.ok(b.lo[0] < -40 && b.hi[0] > 40);
  }
  // a straight stair with a landing: a guard 110 over it on the open side
  {
    const p = { rise: 300, run: 15 * 28, width: 100, landing: 120 }, st = parts(p);
    const g = bars(st.posts.mesh).filter(b => Math.abs(b.hi[2] - (9 * r17 + 107.5)) < 1e-6);
    assert.ok(g.length >= 2 && g.every(b => b.lo[0] > 40 && b.lo[1] >= 8 * 28 - 1e-6 && b.hi[1] <= 8 * 28 + 120 + 1e-6), "landing guard");
  }
  // a U, walls on its outer sides: the rails on the inner edges along the gap, a guard across the gap
  {
    const p = { rise: 300, width: 120, shape: "U", landing: 130 }, st = parts(p);
    for (const x of Object.values(st)) { const b = M.bounds(x.mesh.v); assert.ok(b.lo[0] > 50 && b.hi[0] < 85, x.part + " along the gap"); }
    const g = bars(st.posts.mesh).filter(b => Math.abs(b.hi[2] - (9 * r17 + 107.5)) < 1e-6);
    assert.ok(g.length >= 2 && g.every(b => Math.abs(b.lo[1] - (8 * 28 + 2)) < 1e-6), "the guard across the gap at the landing's edge");
    // walls on the inner side: the rails round the outside, the landing's three outer edges guarded
    const out = parts({ ...p, walls: "right" }), ob = M.bounds(out.handrail.mesh.v);
    near(ob.lo[0], -60, 1); near(ob.hi[0], 195, 1); near(ob.hi[1], 8 * 28 + 130, 1);
  }
  // an L, the walls on its outer sides: rails on the inner sides only, no guard on its landing
  {
    const st = parts({ rise: 300, width: 100, shape: "L" });
    assert.ok(!bars(st.posts.mesh).some(b => Math.abs(b.hi[2] - (9 * r17 + 107.5)) < 1e-6));
    const b = M.bounds(st.handrail.mesh.v); assert.ok(b.lo[0] > 40 && b.hi[1] < 8 * 28 + 10);
  }
  // the well: the footprint's edges, the one the top flight arrives on marked
  const we = (p) => R.wellEdges(p).map(x => [x.a.map(v => Math.round(v * 1e6) / 1e6), x.b.map(v => Math.round(v * 1e6) / 1e6), x.arrival]);
  assert.deepEqual(we({ rise: 300, width: 100 }), [[[-50, 0], [50, 0], false], [[50, 0], [50, 448], false], [[50, 448], [-50, 448], true], [[-50, 448], [-50, 0], false]]);
  assert.deepEqual(we({ rise: 300, width: 100, shape: "L" }).filter(x => x[2]), [[[246, 224], [246, 324], true]]);
  assert.deepEqual(we({ rise: 300, width: 120, shape: "U", landing: 130 }).filter(x => x[2]), [[[75, 28], [195, 28], true]]);
  // an even U: the near edge split, the arrival part of it marked
  assert.deepEqual(we({ rise: 280, width: 100, shape: "U" }).slice(0, 2), [[[-50, 0], [65, 0], false], [[65, 0], [165, 0], true]]);
  const tot = (p) => R.wellEdges(p).reduce((s, x) => s + Math.hypot(x.b[0] - x.a[0], x.b[1] - x.a[1]), 0);
  near(tot({ rise: 280, width: 100, shape: "U" }), 2 * (215 + 296), 1e-6);
  console.log("ok - stair rails on the open sides, guards on the landings, the well's edges");
}
console.log("recipes2: all good");
