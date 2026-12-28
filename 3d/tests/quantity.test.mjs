// node 3d/tests/quantity.test.mjs: quantities (quantity.js) against figures worked out by hand
import * as SC from "../public/app/scene.js";
import * as M from "../public/core/mesh.js";
import * as R from "../public/app/recipes.js";
import * as Q from "../public/app/quantity.js";
import { classify } from "../public/app/classify.js";
import { load, boolean, bandInside, bandOutside } from "../public/core/boolean.js";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const w = await load();
const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} is not ${b}`);

// ---------- a room of 5 x 4 m outside, 3 m from slab to slab ----------
// Four 30/30 columns at the corners, 30/50 beams between them, a 15 cm slab over all (its top at +3,00), 25 cm
// walls from column to column up to the beams (2,50), outer faces flush; a door 90/210 in the south wall, a
// window 120/120 at 90 in the north wall. Inside the walls 4,50 x 3,50, the columns 5 cm proud in its corners.
let n = 0;
const obj = (kind, name, pos, mesh, more = {}) => ({ id: "t" + ++n, kind, name, color: "#888888", pos, rot: [0, 0, 0], mesh, type: "y" + n, parent: "s0", made: "", ...more });
const sized = (kind, name, pos, recipe, more) => obj(kind, name, pos, R.make(recipe), { recipe, ...more });
const prism = (rings, z, h) => { const v = [], f = [rings.map(r => r.map(([x, y]) => { v.push([x, y, z]); return v.length - 1; }))]; const m = M.pushPull({ v, f }, 0, h).mesh; return M.volume(m) < 0 ? { v: m.v, f: m.f.map(a => a.map(l => l.slice().reverse())) } : m; };
const joined = (list) => list.reduce((a, m) => ({ v: [...a.v, ...m.v], f: [...a.f, ...m.f.map(face => face.map(l => l.map(i => i + a.v.length)))] }), { v: [], f: [] });
const DOOR = { v: M.box(90, 200, 210).v.map(q => [q[0] + 200, q[1], q[2]]), f: M.box(90, 200, 210).f }, WIN = { v: M.box(120, 200, 120).v.map(q => [q[0] + 300, q[1] + 387.5, q[2] + 90]), f: M.box(1, 1, 1).f };
const OUTLINE = [[30, 25], [470, 25], [470, 30], [475, 30], [475, 370], [470, 370], [470, 375], [30, 375], [30, 370], [25, 370], [25, 30], [30, 30]];
async function room({ finishIn = "kaba,alci,saten,boya", finishOut = "kaba,ince,boya", east = finishIn } = {}) {
  n = 0;
  const s = { unit: "m", objects: [{ id: "s0", kind: "storey", name: "Zemin Kat", color: "#888888", pos: [0, 0, 0], rot: [0, 0, 0], mesh: { v: [], f: [] }, type: "s", parent: "", made: "", elevation: 0, height: 300 }] };
  const wall = (name, at, path, outSide, fin = finishIn) => sized("wall", name, at, { type: "wall", params: { path, closed: false, thickness: 25, height: 250, material: "gazbeton", finishIn: fin, finishOut, outSide } });
  const S = wall("G", [250, 12.5, 0], [[-220, 0], [220, 0]], "right"), N = wall("K", [250, 387.5, 0], [[-220, 0], [220, 0]], "left"), W = wall("B", [12.5, 200, 0], [[0, -170], [0, 170]], "left"), E = wall("D", [487.5, 200, 0], [[0, -170], [0, 170]], "right", east);
  const cut = async (o, c) => { const m = await boolean("difference", [{ v: SC.worldPoints(o), f: o.mesh.f }, c]); o.mesh = { v: m.v.map(q => M.sub(q, o.pos)), f: m.f }; };
  await cut(S, DOOR); await cut(N, WIN);
  s.objects.push(S, N, W, E);
  for (const [x, y] of [[15, 15], [485, 15], [15, 385], [485, 385]]) s.objects.push(sized("column", "Kolon", [x, y, 0], { type: "column", params: { width: 30, depth: 30, height: 300 } }));
  const beam = (at, path) => s.objects.push(sized("beam", "Kiriş", at, { type: "beam", params: { path, width: 30, depth: 50 } }));
  // (drawn from column axis to column axis: what runs into the columns must not be counted again)
  beam([250, 15, 300], [[-235, 0], [235, 0]]); beam([250, 385, 300], [[-235, 0], [235, 0]]); beam([15, 200, 300], [[0, -185], [0, 185]]); beam([485, 200, 300], [[0, -185], [0, 185]]);
  s.objects.push(sized("slab", "Döşeme", [250, 200, 285], { type: "slab", params: { outline: [[-250, -200], [250, -200], [250, 200], [-250, 200]], thickness: 15 } }));
  s.objects.push(sized("room", "Oda", [0, 0, 0], { type: "room", params: { outline: OUTLINE, height: 285 } }, { id: "oda" }));
  s.objects.push(obj("door", "Kapı", [200, 12.5, 0], { v: [], f: [] }, { host: S.id, void: { poly: [[-45, 0], [45, 0], [45, 210], [-45, 210]], depth: 25 }, recipe: { type: "door", params: { width: 90, height: 210, frame: 5, depth: 25, leaf: "single", hinge: "left" } } }));
  s.objects.push(obj("window", "Pencere", [300, 387.5, 90], { v: [], f: [] }, { host: N.id, void: { poly: [[-60, 0], [60, 0], [60, 120], [-60, 120]], depth: 25 }, recipe: { type: "window", params: { width: 120, height: 120, sill: 90, frame: 6, depth: 25, panes: 2 } } }));
  return s;
}
// the coats and the floor's layers, as the tool lays them: 3,25 of plaster, 5 of screed, 2 of finish, 8 x 1,2 skirting
const T = 3.25;
async function coat(s, part = "wallplaster") {
  const rings = s.objects.filter(o => o.kind === "wall" || o.kind === "column").map(o => (o.kind === "wall" ? Q.wallRings(o)[0] : Q.footRing(o))), beams = s.objects.filter(o => o.kind === "beam").map(Q.footRing);
  const band = await bandInside([OUTLINE], T, rings), wrap = await bandInside([OUTLINE], T, rings, beams), cuts = [DOOR, WIN];
  const wallCoat = await boolean("difference", [prism(band.band[0], 0, 283), ...cuts]), floor = band.inner[0];
  const layer = (part, name, mesh, more = {}) => s.objects.push(obj("layer", name, [0, 0, 0], mesh, { part, parent: "oda", ...more }));
  layer(part, "İç sıva", joined([wallCoat, ...wrap.soffit.map(g => prism(g, 250 - T, T)), ...wrap.sides.map(g => prism(g, 250, 33))]));
  layer("screed", "Şap", prism(floor, 0, 5)); layer("floor", "Döşeme kaplaması", prism(floor, 5, 2), { color: "#b48c63" }); layer("plaster", "Tavan sıvası", prism([OUTLINE], 283, 2));
  const sk = await bandInside(floor, 1.2, rings, null, T + 1);
  layer("skirting", "Süpürgelik", await boolean("difference", [prism(sk.band[0], 7, 8), DOOR]));
  layer("render", "Dış cephe sıvası", await boolean("difference", [prism((await bandOutside(rings, 2.55))[0], 0, 300), ...cuts]), { parent: "" });
  // the window's reveal, inside: two jambs and a head, 3,25 thick, from the frame (4 from the middle) to the plaster's face
  const jamb = (x) => ({ v: M.box(T, 11.75, 120 - T).v.map(q => [q[0] + x, q[1] + 377.625, q[2] + 90]), f: M.box(1, 1, 1).f }), head = { v: M.box(120, 11.75, T).v.map(q => [q[0] + 300, q[1] + 377.625, q[2] + 210 - T]), f: M.box(1, 1, 1).f };
  layer("wallplaster", "İç sıva - Oda (Pencere)", joined([jamb(300 - 60 + T / 2), jamb(300 + 60 - T / 2), head]));
  return s;
}
const read = async (s, lang) => { const q = await Q.quantities(s, lang), get = (trade, name, unit) => q.rows.filter(r => r.trade === trade && r.name === name && r.unit === unit).reduce((a, r) => a + r.qty, 0); return { ...q, get, total: (t, u) => q.rows.filter(r => r.trade === t && r.unit === u).reduce((a, r) => a + r.qty, 0) }; };

// by hand:
//   openings       0,90 x 2,10 = 1,89    1,20 x 1,20 = 1,44    together 3,33 m²
//   walls          2 x (4,40 + 3,40) x 2,50 - 3,33 = 35,67 m²; x 0,25 = 8,9175 m³
//   slab           5 x 4 x 0,15 = 3,00
//   columns        4 x 0,30 x 0,30 x 2,85 (to the underside of the slab) = 1,026
//   beams          2 x (4,40 + 3,40) x 0,30 x 0,35 (under the slab) = 1,638
//   concrete       5,664 m³
{
  const s = await room(), q = await read(s);
  near(q.get("walls", "Gazbeton 25 cm", "m²"), 35.67, 1e-3, "walls m²"); near(q.get("walls", "Gazbeton 25 cm", "m³"), 8.9175, 1e-3, "walls m³");
  near(q.get("concrete", "Döşeme", "m³"), 3, 1e-4, "slab"); near(q.get("concrete", "Kolon", "m³"), 1.026, 1e-4, "columns"); near(q.get("concrete", "Kiriş", "m³"), 1.638, 1e-4, "beams"); near(q.total("concrete", "m³"), 5.664, 1e-3, "concrete");
  // no coats: both faces from the walls' lists, 35,67 m² each; nothing on the floor is invented
  for (const k of ["Kaba sıva (iç)", "Alçı sıva (iç)", "Saten alçı (iç)", "Kaba sıva (dış)", "İnce sıva (dış)"]) near(q.get("plaster", k, "m²"), 35.67, 1e-3, k);
  near(q.get("paint", "İç cephe boyası", "m²"), 35.67, 1e-3, "paint in"); near(q.get("paint", "Dış cephe boyası", "m²"), 35.67, 1e-3, "paint out");
  assert.equal(q.total("floor", "m²"), 0); assert.equal(q.total("tiles", "m²"), 0);
  assert.equal(q.get("openings", "Kapı", "adet"), 1); near(q.get("openings", "Pencere", "m²"), 1.44, 1e-6, "window");
  // the reveals: (1,20 + 1,20 + 1,20) x (25 - 8) / 2 = 0,306 m² each side
  assert.deepEqual(q.rows.filter(r => /söveleri/.test(r.name)).map(r => Math.round(r.qty * 1000)), [306, 306]);
  assert.ok(q.rows.every(r => r.rule && r.storeyId === "s0" && r.ids.length), "every row says how it was measured, where and what");
}
// a lintel over the window (1,60 x 0,25 x 0,20 = 0,08 m³) is concrete, not wall
{
  const s = await room(); s.objects.push(obj("lintel", "Lento", [300, 387.5, 210], M.box(160, 25, 20), { parent: s.objects[2].id }));
  const q = await read(s); near(q.get("concrete", "Lento ve hatıl", "m³"), 0.08, 1e-4, "lintel"); near(q.get("walls", "Gazbeton 25 cm", "m²"), 35.35, 1e-3, "walls less the lintel");
}
// one wall of concrete goes to the concrete, its openings deducted: 4,40 x 2,50 x 0,25 - 1,89 x 0,25 = 2,2775
{ const s = await room(); s.objects[1].recipe.params.material = "betonarme"; const q = await read(s); near(q.get("concrete", "Perde", "m³"), 2.2775, 1e-4, "concrete wall"); near(q.total("walls", "m²"), 35.67 - 9.11, 1e-3, "the walls without it"); }

// with the coats:
//   inside   walls under the beams 35,67; the columns' two 5 cm faces, 4 x 0,10 x 2,50 = 1,00; the beams' undersides,
//            2 x (4,40 + 3,40) x 0,05 = 0,78; their sides 2 x (4,40 + 3,40) x 0,33 = 5,148; together 42,598 m²
//   outside  2 x (5 + 4) x 3,00 - 3,33 = 50,67 m²
//   floor    (4,50 - 0,065) x (3,50 - 0,065) - 4 x 0,05 x 0,05 = 15,2242 m²; ceiling 4,50 x 3,50 - 0,01 = 15,74 m²
//   skirting 2 x (4,435 + 3,435) - 0,90 = 14,84 m
const INSIDE = 42.598;
{
  const q = await read(await coat(await room()));
  for (const k of ["Kaba sıva (iç)", "Alçı sıva (iç)", "Saten alçı (iç)"]) near(q.get("plaster", k, "m²"), INSIDE, 0.01, k);
  near(q.get("paint", "İç cephe boyası", "m²"), INSIDE, 0.01, "paint in"); near(q.get("paint", "Dış cephe boyası", "m²"), 50.67, 0.01, "paint out");
  near(q.get("floor", "Ahşap döşeme", "m²"), 15.2242, 1e-3, "floor"); near(q.get("floor", "Şap", "m²"), 15.2242, 1e-3, "screed"); near(q.get("floor", "Süpürgelik", "m"), 14.84, 1e-3, "skirting"); near(q.get("ceiling", "Tavan sıvası", "m²"), 15.74, 1e-3, "ceiling");
  // the reveal as laid: jambs and head, 11,75 deep: (2 x 1,1675 + 1,20) x 0,1175 = 0,415
  near(q.rows.find(r => /söveleri, iç/.test(r.name)).qty, 0.4154, 1e-3, "reveal");
}
// tiles on the east wall's inner face (3,40 x 2,50 = 8,50 m²): they come off the plaster and the paint, once
for (const [laid, tile] of [[false, 8.5], [true, 8.5]]) {
  const plain = await room(), tiled = await room({ east: "kaba,seramik" });
  if (laid) { await coat(plain); await coat(tiled); }
  const a = await read(plain), b = await read(tiled);
  near(b.get("tiles", "Duvar seramiği", "m²"), tile, 0.01, "tiles"); near(a.get("paint", "İç cephe boyası", "m²") - b.get("paint", "İç cephe boyası", "m²"), tile, 0.01, "paint gone");
  near(a.get("plaster", "Alçı sıva (iç)", "m²") - b.get("plaster", "Alçı sıva (iç)", "m²"), tile, 0.01, "gypsum gone"); near(a.get("plaster", "Kaba sıva (iç)", "m²"), b.get("plaster", "Kaba sıva (iç)", "m²"), 0.01, "the base coat stays");
}
// what does not count: temporary works, the site, hidden things (said how many)
{
  const s = await room(), a = await read(s);
  s.objects.push(obj("railing", "İskele", [0, 0, 0], M.box(50, 50, 500), { part: "scaffold", parent: "" }), sized("wall", "Bahçe duvarı", [0, 900, 0], { type: "wall", params: { path: [[0, 0], [900, 0]], thickness: 20, height: 80 } }, { parent: "" }));
  const b = await read(s); assert.deepEqual(b.rows, a.rows); assert.equal(b.hidden, 0);
  const col = s.objects.find(o => o.kind === "column"); col.hidden = true;
  const c = await read(s, "en"); assert.equal(c.hidden, 1); near(c.get("concrete", "Column", "m³"), 1.026 * 3 / 4, 1e-4, "three columns"); assert.ok(c.notes.some(x => x.startsWith("1 hidden")));
}
// two windows with their sills on one line: the wall is still a closed solid (the example's south wall)
// a free-shaped wall is counted from its solid and marked
{ const s = await room(), o = s.objects[3]; delete o.recipe; const q = await read(s), r = q.rows.find(x => x.name === "Serbest biçimli duvar" && x.unit === "m³"); assert.ok(r.approx); near(r.qty, 2.125, 1e-3, "free wall"); }
// nothing at all
assert.deepEqual((await Q.quantities({ unit: "m", objects: [] }, "tr")).rows, []);

// ---------- the example house ----------
{
  const s = SC.parse(JSON.parse(readFileSync(new URL("../public/examples/iki-katli-ev.json", import.meta.url), "utf8"))), q = await read(s), c = classify(s);
  // the concrete rows add up to the volume of all of it joined
  const solids = s.objects.filter(o => o.mesh.f.length && ["slab", "foundation", "column", "beam", "lintel", "stairs"].includes(o.kind) && c.get(o.id).cat !== "site" && !c.get(o.id).temporary).flatMap(o => Q.piecesOf(Q.worldMeshOf(o))).map(m => { const { tris } = M.triangulate(m), x = new w.Mesh64({ numProp: 3, vertProperties: new Float64Array(m.v.flat()), triVerts: new Uint32Array(tris.flat()) }); x.merge(); return new w.Manifold(x); });
  const union = w.Manifold.union(solids).volume() / 1e6;
  near(q.total("concrete", "m³") / union, 1, 0.01, "concrete against the joined solids");
  assert.ok(q.rows.every(r => !r.approx), "every solid of the example can be measured exactly");
  const ids = new Set(q.rows.flatMap(r => r.ids)), bad = s.objects.filter(o => ids.has(o.id) && (c.get(o.id).temporary || c.get(o.id).cat === "site"));
  assert.deepEqual(bad.map(o => o.name), [], "no scaffold, props or garden walls");
  assert.equal(q.get("openings", "Kapı", "adet"), 7); assert.equal(q.get("openings", "Pencere", "adet"), 14);
  // the facade: 2 x (10 + 8) x (6,00 - 0,30 over the plinth) = 205,20 less its openings over +0,30
  const open = s.objects.filter(o => (o.kind === "window" || o.kind === "door") && s.objects.find(x => x.id === o.host)?.recipe.params.outSide && !/Duvar (3|16)$/.test(s.objects.find(x => x.id === o.host).name)).reduce((a, o) => { const p = o.recipe.params, z = o.pos[2]; return a + p.width * (z + p.height - Math.max(z, 30)) / 1e4; }, 0);
  near(q.get("paint", "Dış cephe boyası", "m²"), 205.2 - open, 0.05, "facade");
  // the roof: 11 x 9 m seen from above, at 18°
  near(q.get("roof", "Çatı örtüsü", "m²"), 99 / Math.cos(18 * Math.PI / 180), 0.01, "roof");
}
// a hidden wall goes out whole: its blocks, and the plaster and paint on both its faces
{
  const load1 = () => SC.parse(JSON.parse(readFileSync(new URL("../public/examples/iki-katli-ev.json", import.meta.url), "utf8")), {}), s = load1(), a = await read(s);
  s.objects.find(o => o.name === "Duvar 15").hidden = true; const b = await read(s), d = (g, n) => a.get(g, n, "m²") - b.get(g, n, "m²");
  // 5,55 x 2,50 between the columns and under the beam, both faces
  for (const [g, n] of [["paint", "İç cephe boyası"], ["plaster", "Kaba sıva (iç)"], ["plaster", "Alçı sıva (iç)"]]) near(d(g, n), 27.75, 0.01, n);
  near(d("walls", "Gazbeton 15 cm"), 13.875, 0.01, "blocks"); near(d("paint", "Dış cephe boyası"), 0, 1e-6, "the facade is not touched");
  const o = load1(); o.objects.find(x => x.name === "Duvar 14").hidden = true; const c = await read(o); assert.ok(a.get("paint", "Dış cephe boyası", "m²") - c.get("paint", "Dış cephe boyası", "m²") > 5, "an outer wall's facade paint with it");
}
// the same words in both languages
assert.deepEqual(Object.keys(Q.WORDS.tr).sort(), Object.keys(Q.WORDS.en).sort());
console.log("quantity ok");
