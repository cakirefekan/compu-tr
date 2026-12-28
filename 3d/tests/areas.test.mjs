// node 3d/tests/areas.test.mjs: rooms by clicking inside walls, the mahal listesi, gross storey areas
// and the imar figures of a parcel (TAKS, KAKS, Hmax, setbacks), and their checks
import * as A from "../public/app/areas.js";
import * as R from "../public/app/recipes.js";
import * as M from "../public/core/mesh.js";
import { boolean } from "../public/core/boolean.js";
import { parseRules, evaluate, prepare } from "../public/app/checks.js";
import assert from "node:assert/strict";
const near = (a, b, e = 1e-3) => assert.ok(Math.abs(a - b) < e, a + " != " + b);
const m2 = 1e4;

// A 10 × 8 m parcel, its road on the south (edge 0); front 1.5 m, sides 2 m, rear 2.5 m:
// the buildable area is x 200..800, y 150..550. A 6 × 4 m house of 20 cm walls fills it exactly:
// its outer faces run x 200..800, y 150..550. Ground floor: four walls and a 10 cm partition at
// x = 500 (two rooms of 2.75 × 3.60); 1. Kat at +3.00: one closed-path wall (a ring) and a floor slab.
let n = 0;
const X = 200, Y = 150;
const obj = (kind, name, recipe, pos, parent = "", extra = {}) => ({ id: kind + (++n), name, kind, color: "#888888", pos, rot: [0, 0, 0],
  mesh: recipe ? R.make(recipe) : { v: [], f: [] }, type: "t" + n, parent, made: "", ...(recipe ? { recipe } : {}), ...extra });
const wall = (name, path, st, z, t = 20) => obj("wall", name, { type: "wall", params: { path, closed: false, thickness: t, height: 280 } }, [X, Y, z], st);
function house(parcelParams = {}) {
  n = 0;
  const parcel = obj("parcel", "Parsel", { type: "parcel", params: { outline: [[0, 0], [1000, 0], [1000, 800], [0, 800]], front: 150, side: 200, rear: 250, taks: 0.4, kaks: 1, hmax: 650, frontEdge: 0, ...parcelParams } }, [0, 0, 0]);
  parcel.mesh = M.mapVerts(M.plane(1000, 800), [0, 1, 2, 3], p => M.add(p, [500, 400, 0]));
  const g = obj("storey", "Zemin Kat", null, [0, 0, 0], "", { elevation: 0, height: 300 });
  const k1 = obj("storey", "1. Kat", null, [0, 0, 300], "", { elevation: 300, height: 300 });
  const objects = [parcel, g, k1,
    wall("Guney", [[0, 10], [600, 10]], g.id, 0),
    wall("Kuzey", [[0, 390], [600, 390]], g.id, 0),
    wall("Bati", [[10, 20], [10, 380]], g.id, 0),
    wall("Dogu", [[590, 20], [590, 380]], g.id, 0),
    wall("Bolme", [[300, 20], [300, 380]], g.id, 0, 10),
    obj("wall", "Kat duvari", { type: "wall", params: { path: [[10, 10], [590, 10], [590, 390], [10, 390]], closed: true, thickness: 20, height: 280 } }, [X, Y, 300], k1.id),
    obj("slab", "Doseme", { type: "slab", params: { outline: [[0, 0], [600, 0], [600, 400], [0, 400]], thickness: 20 } }, [X, Y, 280], k1.id),
    obj("plant", "Agac", null, [50, 50, 0]),
    obj("terrain", "Arazi", null, [0, 0, 0]),
  ];
  // a tree in the front garden and the terrain are not the building
  objects.find(o => o.kind === "plant").mesh = M.box(80, 80, 900);
  objects.find(o => o.kind === "terrain").mesh = M.plane(3000, 3000);
  return { unit: "m", objects };
}
const sc = house();
const st = (id) => sc.objects.find(o => o.name === id).id;
const G = st("Zemin Kat"), K1 = st("1. Kat");

// before the engine is loaded: the sums say so, the checks ask to try again
assert.throws(() => A.grossArea(sc, G), /not ready/);
assert.match(evaluate(parseRules("taks() <= 0,4"), { scene: sc, unit: "m", selected: [], views: new Set(), exported: new Set() }, "tr").results[0].text, /yükleniyor/);

// 1. footprints: each wall seen from above
const fp = A.wallFootprints(sc, G);
assert.equal(fp.length, 5);
near(fp.reduce((s, w) => s + w.polys.reduce((a, p) => a + A.polyArea(p[0]) - p.slice(1).reduce((h, l) => h + A.polyArea(l), 0), 0), 0), 2 * 600 * 20 + 2 * 360 * 20 + 360 * 10);
const ring = A.wallFootprints(sc, K1);
assert.equal(ring.length, 1); assert.equal(ring[0].polys[0].length, 2, "a closed wall: an outline and a hole");
near(A.polyArea(ring[0].polys[0][0]) - A.polyArea(ring[0].polys[0][1]), 600 * 400 - 560 * 360);
assert.deepEqual(A.wallFootprints(sc, ""), [], "nothing stands on no storey");

// 2. rooms by clicking inside the walls
const west = await A.roomAt(sc, [X + 100, Y + 200], G);
near(west.area, 275 * 360); assert.equal(west.holes.length, 0);
assert.deepEqual(M.bounds(west.outline.map(p => [...p, 0])).lo.slice(0, 2).map(Math.round), [X + 20, Y + 20]);
const east = await A.roomAt(sc, [X + 450, Y + 200], G);
near(east.area, 275 * 360);
assert.equal(await A.roomAt(sc, [X + 300, Y + 200], G), null, "inside a wall");
assert.equal(await A.roomAt(sc, [50, 50], G), null, "outside the house");
const up = await A.roomAt(sc, [X + 300, Y + 200], K1);
near(up.area, 560 * 360);
// a wall missing: the room is open
const open = { ...sc, objects: sc.objects.filter(o => o.name !== "Dogu") };
assert.equal(await A.roomAt(open, [X + 450, Y + 200], G), null);
near((await A.roomAt(open, [X + 100, Y + 200], G)).area, 275 * 360, 1e-3);
// a corner drawn 5 mm short still closes
const short = { ...sc, objects: sc.objects.map(o => (o.name === "Dogu" ? wall("Dogu", [[590, 20.5], [590, 380]], G, 0) : o)) };
near((await A.roomAt(short, [X + 450, Y + 200], G)).area, 275 * 360, 1);
// a door cut through the partition (a free wall now): it does not open the room
const part = sc.objects.find(o => o.name === "Bolme");
// (a box stands centred on its origin)
const doorBox = M.mapVerts(M.box(20, 90, 210), [...Array(8).keys()], p => M.add(p, [X + 300, Y + 145, -1]));
const cutMesh = await boolean("difference", [{ v: part.mesh.v.map(p => M.add(p, part.pos)), f: part.mesh.f }, doorBox]);
const cutWall = { ...part, recipe: undefined, pos: [0, 0, 0], mesh: cutMesh };
assert.equal(cutMesh.f.filter((f, i) => M.faceNormal(cutMesh, i)[2] < -0.999 && f[0].every(k => Math.abs(cutMesh.v[k][2]) < 1e-6)).length, 2, "the door splits the wall's foot in two");
const door = { ...sc, objects: sc.objects.map(o => (o === part ? cutWall : o)) };
near((await A.roomAt(door, [X + 100, Y + 200], G)).area, 275 * 360, 1e-2);
// a column inside a room is a hole in it
const col = obj("column", "Kolon", { type: "column", params: { width: 30, depth: 30, height: 280 } }, [X + 150, Y + 200, 0], G);
const withCol = { ...sc, objects: [...sc.objects, col] };
const wc = await A.roomAt(withCol, [X + 50, Y + 50], G);
assert.equal(wc.holes.length, 1); near(wc.area, 275 * 360 - 900);

// 3. the mahal listesi
const rooms = { ...sc, objects: [...sc.objects,
  obj("room", "Salon", { type: "room", params: { outline: west.outline.map(p => [p[0] - X, p[1] - Y]), height: 280 } }, [X, Y, 0], G),
  obj("room", "Mutfak", { type: "room", params: { outline: east.outline.map(p => [p[0] - X, p[1] - Y]), height: 280 } }, [X, Y, 0], G),
  obj("room", "Oda", { type: "room", params: { outline: up.outline.map(p => [p[0] - X, p[1] - Y]), height: 280 } }, [X, Y, 300], K1),
] };
const tb = A.roomTable(rooms);
assert.deepEqual(tb.rows.map(r => [r.name, r.storey]), [["Salon", "Zemin Kat"], ["Mutfak", "Zemin Kat"], ["Oda", "1. Kat"]]);
near(tb.rows[0].area / m2, 9.9); near(tb.rows[0].height, 280); near(tb.rows[0].volume / 1e6, 27.72);
assert.deepEqual(tb.storeys.map(s => [s.name, s.count]), [["Zemin Kat", 2], ["1. Kat", 1]]);
near(tb.storeys[0].area / m2, 19.8); near(tb.storeys[1].area / m2, 20.16); near(tb.storeys[1].volume / 1e6, 56.448);
near(tb.total.area / m2, 39.96); assert.equal(tb.total.count, 3);
// a free room shape: its floor and its volume
const box = { ...obj("room", "Depo", null, [0, 0, 0], G), mesh: M.box(200, 150, 250) };
const t2 = A.roomTable({ objects: [sc.objects[1], box] });
near(t2.rows[0].area, 30000); near(t2.rows[0].height, 250); near(t2.rows[0].volume, 30000 * 250);

// 4. gross storey areas: the outer faces of the walls; the slab adds nothing that is not in them
assert.ok(A.isReady(), "roomAt loaded the engine"); await A.ready();
near(A.grossArea(sc, G) / m2, 24);
near(A.grossArea(sc, K1) / m2, 24);
near(A.grossArea(sc, "") / m2, 0);
assert.equal(A.grossOutline(sc, G).length, 1);
// a balcony slab out past the walls adds its part; a massing box on no storey counts by itself
const balcony = { ...sc, objects: [...sc.objects, obj("slab", "Balkon", { type: "slab", params: { outline: [[0, 0], [300, 0], [300, 150], [0, 150]], thickness: 20 } }, [X, Y + 400, 280], K1)] };
near(A.grossArea(balcony, K1) / m2, 28.5);
near(A.grossArea({ objects: [{ ...obj("shape", "Kutle", null, [0, 0, 0]), mesh: M.box(1000, 500, 900) }] }, "") / m2, 50);

// 5. parcel and imar
const im = A.imar(sc);
near(im.parcelArea / m2, 80); near(im.footprint / m2, 24); near(im.taks, 0.3); near(im.kaks, 0.6);
near(im.height, 580, 1e-6); near(im.level, 0);
assert.deepEqual(im.edges, ["front", "side", "rear", "side"]);
assert.deepEqual(im.buildable.map(p => p.map(x => Math.round(x * 1e6) / 1e6)), [[200, 150], [800, 150], [800, 550], [200, 550]]);
assert.equal(im.setbacksOk, true, im.outside.join());
assert.deepEqual(im.limits, { taks: 0.4, kaks: 1, hmax: 650 });
assert.deepEqual(im.ok, { taks: true, kaks: true, hmax: true, setbacks: true });
assert.deepEqual(im.storeys.map(s => s.name), ["Zemin Kat", "1. Kat"]);
// tighter limits, a deeper front garden
const tight = A.imar(house({ taks: 0.25, kaks: 0.5, hmax: 550, front: 200 }));
assert.deepEqual(tight.ok, { taks: false, kaks: false, hmax: false, setbacks: false });
assert.deepEqual(tight.outside.sort(), ["Bati", "Bolme", "Doseme", "Dogu", "Guney", "Kat duvari"].sort(), "everything that crosses y = 200");
// a corner parcel: two fronts; and the parcel turned and moved does not change its numbers
assert.deepEqual(A.buildable([[0, 0], [1000, 0], [1000, 800], [0, 800]], { front: 300, side: 100, rear: 200, frontEdge: [0, 3] }).pts.map(p => p.map(Math.round)), [[300, 300], [900, 300], [900, 700], [300, 700]], "the other two edges are sides");
assert.deepEqual(A.buildable([[0, 0], [0, 800], [1000, 800], [1000, 0]], { front: 300, side: 100, rear: 200, frontEdge: 3 }).pts.map(p => p.map(Math.round)), [[100, 300], [100, 600], [900, 600], [900, 300]], "a clockwise outline");
// a basement does not count in KAKS
const base = house();
const b0 = obj("storey", "Bodrum", null, [0, 0, -300], "", { elevation: -300, height: 300 });
base.objects.push(b0, wall("Bodrum duvari", [[0, 10], [600, 10]], b0.id, -300));
near(A.imar(base).kaks, 0.6); near(A.imar(base).footprint / m2, 24);
assert.equal(A.imar({ objects: [] }), null);

// 6. the checks: in the lesson's unit, Turkish decimal comma
const state = (s, unit = "m") => ({ scene: s, unit, selected: [], view: "", views: new Set(), exported: new Set() });
const rules = parseRules('taks() <= 0,40\nkaks() = 0,6\nemsal <= 1\nhmax() <= 6,5\nbina_yüksekliği() = 5,8\nçekme() = evet\nsetbacks = yes\nbrut(kat = "1. Kat") = 24\nbrüt("Zemin Kat") = 24\ngross(storey = "Zemin Kat") = 24\nbrut() = 48\ntaban() = 24\nnetarea(Mekan "Salon") = 9,9\nnet_alan(Mekan "Oda") = 20,16\narea(Mekan "Mutfak") = 9.9');
await prepare(rules);
const res = evaluate(rules, state(rooms), "tr");
assert.ok(res.ok, JSON.stringify(res.results.filter(r => !r.ok)));
const bad = evaluate(parseRules('taks() <= 0,25\nkaks <= 0.5\nhmax <= 5.5\ncekme = evet\nbrut(kat = "1. Kat") >= 30'), state(house({ front: 200 })), "tr").results.map(r => r.text);
assert.deepEqual(bad, ["TAKS: 0,3, beklenen ≤ 0,25", "KAKS: 0,6, beklenen ≤ 0,5", "Bina yüksekliği (Hmax): 5,8 m, beklenen ≤ 5,5 m",
  "Çekme mesafeleri: hayır (Guney, Bati, Dogu, Bolme, Kat duvari, Doseme), beklenen evet", "Brüt alan (kat = \"1. Kat\"): 24 m², beklenen ≥ 30 m²"]);
const en = evaluate(parseRules("far() <= 0.5\ncoverage <= 0.4\nbuilding_height <= 6.5"), state(sc), "en").results.map(r => r.text);
assert.deepEqual(en, ["Floor area ratio: 0.6, expected ≤ 0.5", "Site coverage: 0.3", "Maximum height: 5.8 m"]);
// in centimetres
assert.ok(evaluate(parseRules("hmax() = 580\nbrut(kat = \"1. Kat\") = 240000"), state(sc, "cm"), "tr").ok);
// the limits the parcel itself sets: taks() <= parsel
assert.ok(evaluate(parseRules("taks() <= parsel\nkaks() <= parcel\nhmax() <= parsel"), state(sc), "tr").ok);
assert.ok(!evaluate(parseRules("taks() <= parsel"), state(house({ taks: 0.2 })), "tr").ok);
// no parcel, no storey of that name
assert.match(evaluate(parseRules("taks() <= 0.4"), state({ objects: [] }), "tr").results[0].text, /Parsel yok/);
assert.match(evaluate(parseRules('brut(kat = "Cati") = 1'), state(sc), "tr").results[0].text, /"Cati" adlı nesne yok/);
// the older rules still read
assert.ok(evaluate(parseRules("count(Mekan) = 3\nheight(Duvar \"Guney\") = 2.8"), state(rooms), "tr").ok);
// a slab to be laid: columns wider than the wall leave no teeth in it, a free end of a wall does
{
  n = 0; const col = (x, y) => obj("column", "K", { type: "column", params: { ...R.RECIPES.column.params, width: 30, depth: 30, height: 300 } }, [X + x, Y + y, 0], "z");
  const st = obj("storey", "Z", null, [0, 0, 0], "", { elevation: 0, height: 300 }); st.id = "z";
  const ring = obj("wall", "D", { type: "wall", params: { path: [[0, 0], [800, 0], [800, 400], [400, 400], [400, 800], [0, 800]], closed: true, thickness: 25, height: 280 } }, [X, Y, 0], "z");
  const cols = [[0, 0], [400, 0], [800, 0], [800, 400], [400, 400], [0, 400], [400, 800], [0, 800]].map(q => col(...q)), scT = { objects: [st, ring, ...cols] };
  assert.ok(A.grossOutline(scT, "z")[0].outline.length > 6); const f = A.floorOutline(scT, "z"); assert.equal(f.length, 1); assert.equal(f[0].outline.length, 6); near(A.polyArea(f[0].outline), A.grossArea({ objects: [st, ring] }, "z"), 1);
  const wing = wall("W", [[800, 200], [1000, 200]], "z", 0); near(A.floorOutline({ objects: [st, ring, wing] }, "z")[0].area, A.grossArea({ objects: [st, ring, wing] }, "z"), 1);
}
console.log("areas: all good");
