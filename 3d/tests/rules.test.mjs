// node 3d/tests/rules.test.mjs: the zoning figures say what the regulation measures (no garden wall in the
// setbacks, no limit is no "fits", a plot on the ground), and the audit's rules
import * as A from "../public/app/areas.js";
import * as SC from "../public/app/scene.js";
import * as M from "../public/core/mesh.js";
import * as R from "../public/app/recipes.js";
import * as MK from "../public/app/make.js";
import * as Q from "../public/app/rules.js";
import { existsSync, readFileSync } from "node:fs";
import assert from "node:assert/strict";
await A.ready();
const near = (a, b, e = 1e-3, m = "") => assert.ok(Math.abs(a - b) < e, m + " " + a + " != " + b);
let n = 0;
export const obj = (kind, name, recipe, pos, parent = "", extra = {}) => ({ id: kind + (++n), name, kind, color: "#888888", pos, rot: [0, 0, 0], mesh: recipe ? R.make(recipe) : { v: [], f: [] }, type: "t" + n, parent, made: "", ...(recipe ? { recipe } : {}), ...extra });
export const storey = (name, elevation, height = 300, extra = {}) => obj("storey", name, null, [0, 0, elevation], "", { elevation, height, ...extra });
const ring = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
export const walls = (name, st, z, box, h = 280, extra = {}) => obj("wall", name, { type: "wall", params: { path: ring(...box), closed: true, thickness: 20, height: h, ...extra } }, [0, 0, z], st);
export const slab = (name, st, z, box, t = 15) => obj("slab", name, { type: "slab", params: { outline: ring(...box), thickness: t } }, [0, 0, z], st);
export const plot = (params = {}, z = 0) => MK.parcelObj({ name: "Parsel", outline: ring(0, 0, 2000, 2000), z, params: { frontEdge: 0, assumed: null, ...params } });
// a two storey block, 600 x 600, in the middle of a 20 x 20 m plot, a roof slab over it
export function block(params = {}, level = 0) {
  const g = storey("Zemin Kat", 0), k = storey("1. Kat", 300);
  return { unit: "m", objects: [plot(params, level), g, k, walls("Dış duvar", g.id, 0, [710, 710, 1290, 1290]), walls("Dış duvar 2", k.id, 300, [710, 710, 1290, 1290]), slab("Kat döşemesi", k.id, 285, [700, 700, 1300, 1300]), slab("Çatı döşemesi", k.id, 585, [700, 700, 1300, 1300])] };
}

// 1. a garden wall, a road on the plot's edge are not the building; a loose box without storeys is
{
  const sc = block(), wall = obj("wall", "Bahçe duvarı", { type: "wall", params: { path: [[0, 5], [2000, 5]], closed: false, thickness: 10, height: 100 } }, [0, 0, 0]);
  sc.objects.push(wall, { ...obj("shape", "Yol", null, [1000, -100, 0]), mesh: M.box(2000, 300, 5) });
  let im = A.imar(sc);
  assert.deepEqual([im.outside, im.setbacksOk, im.state.setbacks], [[], true, "ok"]); near(im.footprint / 1e4, 36); near(im.kaks, 0.18);
  assert.deepEqual(im.left.map(x => x.name), ["Bahçe duvarı", "Yol"], "what was left out is known by name");
  assert.deepEqual(im.sides.map(e => [e.side, e.need, Math.round(e.measured)]), [["front", 500, 700], ["side", 300, 700], ["rear", 300, 700], ["side", 300, 700]]);
  // said to be the building's, it counts again; and a thing on a storey can be said to be site works
  wall.data = { site: false }; im = A.imar(sc);
  assert.deepEqual(im.outside, ["Bahçe duvarı"]); assert.equal(im.state.setbacks, "bad"); assert.equal(im.over[0].edge, 0); near(im.over[0].measured, 0); near(im.over[0].by, 500);
  wall.data = { site: true }; assert.deepEqual(A.imar(sc).left.map(x => x.name), ["Yol"], "said by the reader: no guess to tell of");
  assert.deepEqual(A.imar({ objects: [plot(), { ...obj("shape", "Kütle", null, [100, 100, 0]), mesh: M.box(200, 200, 900) }] }).outside, ["Kütle"], "a mass model without storeys is the building");
}
// 2. a window's parts say their window
{
  const sc = block({ front: 700 }), g = sc.objects[1], win = obj("window", "Pencere 3", { type: "window", params: { width: 100 } }, [1000, 700, 90], g.id, { host: sc.objects[3].id });
  win.mesh = { v: [], f: [] };
  sc.objects.push(win, { ...obj("shape", "Denizlik", null, [1000, 695, 90], win.id, { part: "sill" }), mesh: M.box(110, 30, 3) });
  assert.deepEqual(A.imar(sc).outside, ["Pencere 3"]);
}
// 3. no limit, an empty one or 0: none, in no case "ok"
for (const v of [null, "", 0, undefined]) { const im = A.imar(block({ taks: v, kaks: v, hmax: v })); assert.deepEqual([im.state.taks, im.state.kaks, im.state.hmax], ["none", "none", "none"]); assert.deepEqual(im.limits, { taks: null, kaks: null, hmax: null }); }
assert.deepEqual([MK.PARCEL.taks, MK.PARCEL.kaks, MK.PARCEL.hmax, MK.PARCEL.kot], [null, null, null, null], "a new plot has no limits nobody typed");
assert.deepEqual(Object.values(A.imar(block({ taks: 0.05, kaks: 0.2, hmax: 550 })).state), ["bad", "ok", "bad", "ok"]);
// 4. the height: from the kot to the top of the last ceiling slab; the ridge over it by itself
{
  const sc = block({ hmax: 650, kot: -45 }, -45), k = sc.objects[2];
  sc.objects.push(obj("roof", "Çatı", { type: "roof", params: { outline: ring(700, 700, 1300, 1300), pitch: 30, form: "gable", overhang: 50, thickness: 8, parapet: 0 } }, [0, 0, 600], k.id));
  const im = A.imar(sc);
  near(im.heightSlab, 645); assert.equal(im.state.hmax, "ok"); assert.ok(im.ridge > 150 && im.ridge < 260, im.ridge); assert.ok(im.height > 795); assert.equal(im.ok.hmax, false, "a lesson's hmax() still reads the highest point");
  assert.equal(im.kotFrom, "param"); assert.equal(A.imar(block({}, -45)).kotFrom, "level"); near(A.imar(block({}, -45)).heightSlab, 645);
  // from the ground at the middle of the road's edge
  const t = { ...obj("terrain", "Arazi", null, [1000, 1000, -80]), mesh: M.plane(4000, 4000) }, s2 = block({}, -45); s2.objects.push(t);
  assert.equal(A.imar(s2).kotFrom, "ground"); near(A.imar(s2).kot, -80);
  near(A.plotLevel(s2, ring(0, 0, 2000, 2000)), -80); assert.equal(A.plotLevel(block(), ring(0, 0, 2000, 2000)), 0);
}
// 5. which storeys count: a basement under the plot does not; a plot 5 cm over the ground floor drops nothing; said otherwise, as said
{
  const sc = block({}, 5), b = storey("Bodrum", -300); sc.objects.push(b, walls("Perde", b.id, -300, [710, 710, 1290, 1290]));
  let im = A.imar(sc);
  assert.deepEqual(im.all.map(x => [x.name, x.counted, x.why]), [["Bodrum", false, "under"], ["Zemin Kat", true, "over"], ["1. Kat", true, "over"]]); near(im.gross / 1e4, 72);
  b.data = { emsal: "evet" }; sc.objects[2].data = { emsal: "hayır" }; im = A.imar(sc);
  assert.deepEqual(im.storeys.map(x => x.name), ["Bodrum", "Zemin Kat"]); assert.deepEqual(im.all.map(x => x.why), ["evet", "over", "hayir"]);
}
// 6. eaves 50 past the line at the front are a projection the regulation lets by; a wall is not
{
  const sc = block({ front: 700 }), k = sc.objects[2];
  sc.objects.push(slab("Balkon", k.id, 285, [900, 600, 1100, 700]));
  let im = A.imar(sc); assert.deepEqual([im.over[0].name, im.over[0].projection, im.over[0].allowed, im.state.setbacks], ["Balkon", true, true, "ok"]);
  sc.objects.push(slab("Balkon 2", k.id, 285, [900, 500, 1100, 700])); im = A.imar(sc); assert.equal(im.state.setbacks, "warn");
  sc.objects.push(slab("Teras", sc.objects[1].id, -15, [900, 500, 1100, 700])); assert.equal(A.imar(sc).state.setbacks, "bad");
}
// 7. edges: their way, a corner plot, an inward corner measured from the edge itself, setbacks that cross
assert.deepEqual([0, 1, 2, 3].map(i => A.FACING.tr[A.edgeFacing(ring(0, 0, 9, 9), i)]), ["güney", "doğu", "kuzey", "batı"]);
assert.equal(A.FACING.en[A.edgeFacing(ring(0, 0, 9, 9), 0, 90)], "east", "north turned to +x: what looks to -y looks east");
{ const L = [[0, 0], [10, 0], [10, 5], [5, 5], [5, 10], [0, 10]], d = A.edgeDistances(L, [[2, 8]]); near(d[3], 3); assert.ok(d[2] > 3); assert.ok(A.edgeDistances(L, [[8, 8]]).every(x => x < 0)); }
assert.deepEqual(A.imar(block({ frontEdge: [0, 3] })).sides.map(e => e.side), ["front", "side", "side", "front"]);
assert.equal(A.imar(block({ front: 1500, rear: 1500 })).state.setbacks, "bad", "setbacks that cross leave nothing to build on");
// 8. the example: its garden walls, road and pavement are not its setbacks
{
  const f = new URL("../public/examples/iki-katli-ev.json", import.meta.url), ex = SC.parse(JSON.parse(readFileSync(f, "utf8")), {}), im = A.imar(ex);
  assert.deepEqual(im.outside, []); assert.ok(im.sides.every(e => e.measured > e.need)); assert.equal(im.storeys.length, 2);
  ex.objects.find(o => o.kind === "parcel").recipe.params.kot = -45; near(A.imar(ex).heightSlab, 645);
}

// ---------- the rules ----------
const of = (sc, rule, env = {}) => Q.audit(sc, { lang: "tr", ...env }).filter(r => r.rule === rule);
const col = (name, st, x, y, z, w = 30, d = 30, extra = {}) => obj("column", name, { type: "column", params: { width: w, depth: d, height: 300 } }, [x, y, z], st, extra);
const room = (name, st, z, outline, extra = {}) => obj("room", name, { type: "room", params: { outline, height: 285 } }, [0, 0, z], st, extra);
// 9. the words: both languages, a title and a source for every rule, ids once
{
  assert.deepEqual(Object.keys(Q.WORDS.tr).sort(), Object.keys(Q.WORDS.en).sort());
  const holes = (t) => (t.match(/\{\w+\}/g) || []).sort().join(); for (const k of Object.keys(Q.WORDS.tr)) assert.equal(holes(Q.WORDS.tr[k]), holes(Q.WORDS.en[k]), k);
  assert.equal(new Set(Q.RULES.map(r => r.id)).size, Q.RULES.length);
  for (const r of Q.RULES) { assert.ok(Q.GROUPS.includes(r.group)); assert.equal(typeof r.verified, "boolean"); for (const l of ["tr", "en"]) { assert.ok(Q.WORDS[l][r.id], r.id); assert.ok(Q.sourceText(r, l) && !/undefined|\{/.test(Q.sourceText(r, l)), r.id); } }
}
// 10. a scene with nothing in it: no frame to look at, no made-up failures
{ const c = Q.check({ objects: [] }, {}); assert.deepEqual([c.frame, c.counts.engel, c.counts.uyari, c.rows.map(r => r.rule)], [false, 0, 0, ["plot"]]); }
// 11. a column 10 x 10 is named with what it is and what it must be; its twins are one row
{
  const sc = block(), [, g, k] = sc.objects, a = [col("Kolon", g.id, 720, 720, 0, 10, 10), col("Kolon 2", g.id, 1280, 720, 0, 10, 10), col("Kolon 3", k.id, 720, 720, 300, 10, 10)]; a.forEach(c => { c.type = "twin"; }); sc.objects.push(...a, col("Kolon 4", g.id, 1280, 1280, 0), col("Yuvarlak", g.id, 720, 1280, 0, 32, 32));
  sc.objects.at(-1).recipe.params.round = true;
  const r = of(sc, "col_size"); assert.equal(r.length, 2); assert.deepEqual([r[0].level, r[0].ids.length, r[0].measured, r[0].limit, r[0].storeyId, r[0].storeys.length], ["engel", 3, 10, 30, "", 2]); assert.match(r[0].text, /10 x 10 cm.*30 cm/); assert.equal(r[0].source, "TBDY 2018 md. 7.3.1.1"); assert.equal(r[1].limit, 35);
  assert.deepEqual(of(sc, "frame"), []);
  // no columns: the storeys with slabs have no frame; brick or concrete walls carry
  const bare = block(); assert.deepEqual(of(bare, "frame").map(x => bare.objects.find(o => o.id === x.ids[0]).name), ["Zemin Kat", "1. Kat"]);
  for (const o of bare.objects) if (o.kind === "wall") o.recipe.params.material = "betonarme"; assert.deepEqual(of(bare, "frame"), []);
  // a slab in the air
  const air = block(); air.objects.push(slab("Uçan", air.objects[2].id, 400, [100, 100, 300, 300])); assert.deepEqual(of(air, "slab_bare").map(x => [x.level, air.objects.find(o => o.id === x.ids[0]).name]), [["engel", "Uçan"]]);
}
// 12. rooms: what they are for, read from the name; the shorter side of an L is its wider arm's, not its box's
assert.deepEqual(["Salon", "Yatak odası 2", "Mutfak", "Banyo", "Misafir WC", "Giriş holü", "Depo", "Mekan 3", "Bedroom", "Living room", "Hall"].map(name => Q.roomUse({ name })), ["salon", "yatak", "mutfak", "banyo", "wc", "hol", "diger", "", "yatak", "salon", "hol"]);
assert.equal(Q.roomUse({ name: "Depo", data: { use: "yatak" } }), "yatak");
near(Q.largestRect([[[0, 0], [600, 0], [600, 110], [110, 110], [110, 500], [0, 500]]]).side, 110);
near(Q.largestRect([ring(0, 0, 400, 300), ring(180, 0.1, 220, 299.9)]).side, 180, 1);
{ const t = (a) => ring(0, 0, 500, 200).map(([x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]); near(Q.largestRect([t(0.6)]).side, 200, 0.5, "turned"); }
{
  const sc = block(), g = sc.objects[1].id, w = sc.objects[3], add = (...x) => sc.objects.push(...x);
  const win = obj("window", "Pencere", { type: "window", params: { width: 120, height: 120, sill: 90 } }, [900, 710, 90], g, { host: w.id });
  add(room("Yatak odası", g, 0, ring(720, 720, 960, 1100)), room("Salon", g, 0, ring(970, 720, 1280, 1100)), room("Mutfak", g, 0, ring(720, 1110, 1000, 1280)), room("Mekan 4", g, 0, ring(1010, 1110, 1280, 1280)), win);
  const all = Q.audit(sc, {}), name = (r) => sc.objects.find(o => o.id === r.ids[0]).name;
  assert.deepEqual(all.filter(r => r.rule === "room_side").map(r => [name(r), r.level, r.measured, r.limit, r.source]), [["Yatak odası", "engel", 240, 250, "PAİY md. 29"]]);
  assert.deepEqual(all.filter(r => r.rule === "room_area").map(r => [name(r), r.text]), [["Salon", "net alan 11,78 m², en az 12,00 m²"]]);
  assert.deepEqual(all.filter(r => r.rule === "room_light").map(name), ["Salon"], "the bedroom has a window, the kitchen needs none by this rule");
  assert.deepEqual(all.filter(r => r.rule === "room_name").map(name), ["Mekan 4"]);
  assert.deepEqual(all.filter(r => r.rule === "room_height"), [], "285 under the slab");
  add({ ...obj("layer", "Kaplama", null, [1000, 1000, 0], g, { part: "floor" }), mesh: M.box(560, 560, 30) }); assert.equal(of(sc, "room_height").length, 3, "255 over a finished floor 30 up");
  // the window: 60 under its sill on the ground floor to be looked at, on the upper floor against the rule; a guard answers it
  sc.objects.pop(); win.pos[2] = 60; let s1 = of(sc, "sill"); assert.deepEqual([s1.length, s1[0].level, s1[0].measured, s1[0].verified], [1, "uyari", 60, false]); assert.deepEqual([s1[0].fix.sill, s1[0].fix.height], [90, 90]);
  win.pos[2] = 360; win.parent = sc.objects[2].id; win.host = sc.objects[4].id; s1 = of(sc, "sill"); assert.deepEqual([s1[0].level, s1[0].verified], ["engel", true]);
  add({ ...obj("railing", "Korkuluk", null, [900, 730, 300], sc.objects[2].id), mesh: M.box(120, 4, 110) }); assert.deepEqual(of(sc, "sill"), []);
}
// 13. doors: the clear width, the place guessed from the wall; the fix's width gives the clear width asked
{
  const sc = block(), g = sc.objects[1].id, door = (name, x, y, params, extra) => obj("door", name, { type: "door", params }, [x, y, 0], g, { host: sc.objects[3].id, ...extra });
  sc.objects.push(door("Dış kapı", 1000, 710, { width: 105 }), door("İç kapı", 1000, 1000, { width: 70 }, { host: "" }), door("Bina kapısı", 800, 710, { width: 160, height: 200 }, { data: { use: "bina" } }));
  const r = of(sc, "door_width"); assert.deepEqual(r.map(x => x.text), ["net geçiş 0,95 m, en az 1,00 m (daire girişi)", "net geçiş 0,60 m, en az 0,90 m (iç kapı)"]); assert.ok(r.every(x => x.level === "uyari" && !x.verified)); assert.deepEqual(r[1].fix.params, { width: 100 });
  assert.equal(of(sc, "door_height").length, 1);
}
// 14. stairs: 16 without a lift is advice inside a dwelling, a rule elsewhere; 60 wide, treads of 20; the fix answers all three
{
  const sc = block(), st = obj("stairs", "Merdiven", { type: "stairs", params: { rise: 300, width: 60, run: 320, shape: "straight" } }, [1000, 800, 0], sc.objects[1].id); sc.objects.push(st);
  const got = (k) => { const r = of(sc, k)[0]; return r && [r.level, r.verified]; };
  assert.deepEqual([got("stair_riser"), got("stair_tread"), got("stair_step"), got("stair_width")], [["uyari", false], ["engel", true], ["engel", true], ["engel", true]]);
  assert.match(of(sc, "stair_width")[0].text, /0,60 m, en az 1,00 m/);
  st.data = { use: "ortak" }; assert.deepEqual(got("stair_riser"), ["engel", true]); assert.equal(of(sc, "stair_width")[0].limit, 120);
  sc.doc = { audit: { lift: true } }; assert.equal(got("stair_riser"), undefined, "17,6 is right with a lift"); delete sc.doc;
  const f = of(sc, "stair_riser")[0].fix; st.recipe.params = { ...st.recipe.params, risers: f.risers, run: f.tread * (f.risers - 1), width: 120 };
  assert.deepEqual([got("stair_riser"), got("stair_tread"), got("stair_step"), got("stair_width")], [undefined, undefined, undefined, undefined]);
  assert.deepEqual(R.measures(MK.parcelObj ? { type: "stairs", params: { rise: 300 } } : null).ok, true, "a new stair is right as it comes");
  // what the editor saw comes in with its ids and sizes
  const head = of(sc, "stair_head", { structure: [{ key: "chk_headroom", names: [st.name], items: [{ id: st.id, measured: 185, limit: 210 }] }] })[0]; assert.deepEqual([head.ids, head.measured, head.level], [[st.id], 185, "uyari"]);
}
// 15. a balcony 3 m up without a guard, with one, and one 40 cm over the ground
{
  const sc = block(), k = sc.objects[2].id; sc.objects.push(slab("Balkon", k, 285, [900, 550, 1100, 700]));
  const r = of(sc, "edge"); assert.equal(r.length, 1); assert.equal(sc.objects.find(o => o.id === r[0].ids[0]).name, "Balkon"); near(r[0].measured, 300, 1); assert.equal(r[0].level, "uyari");
  const rail = (x, y, w, d) => ({ ...obj("railing", "Korkuluk", null, [x, y, 300], k), mesh: M.box(w, d, 110) }); sc.objects.push(rail(1000, 555, 200, 5), rail(905, 625, 5, 150), rail(1095, 625, 5, 150)); assert.deepEqual(of(sc, "edge"), []);
}
// 16. zoning: over, no limit, nothing; the drawing's gaps; two copies in one place
{
  const lv = (sc) => Object.fromEntries(Q.audit(sc, {}).filter(r => r.group === "imar").map(r => [r.rule, r.level])); assert.deepEqual(lv(block({ taks: 0.05, hmax: 550 })), { taks: "engel", hmax: "engel", kaks: "veri" });
  const sc = block({ frontEdge: null, front: 900 }), r = of(sc, "setback"); assert.equal(r.length, 1); assert.equal(of(sc, "projection").length, 0, "the upper wall over it is not told twice"); assert.match(r[0].text, /ön \(güney\) kenar: sınırdan 7,00 m, en az 9,00 m; 2,00 m aşıyor/); assert.equal(of(sc, "road")[0].level, "veri"); assert.equal(of(sc, "project").length, 1);
  sc.doc = { project: { name: "Ev", ada: "12" } }; assert.equal(of(sc, "project").length, 0); assert.match(of(sc, "parcel_no")[0].text, /boş: parsel/);
  sc.objects.push({ ...sc.objects[3], id: "copy", name: "Dış duvar 3" }); assert.equal(of(sc, "twice")[0].ids.length, 2);
}
// 16b. one foundation over another: a raft laid over pads is told, pads side by side are not
{
  const sc = block(), foot = (id, x, y, w, d) => ({ ...obj("foundation", id, null, [x, y, -160]), id, recipe: { type: "footing", params: {} }, mesh: M.box(w, d, 60) });
  sc.objects.push(foot("p1", 0, 0, 130, 130), foot("p2", 300, 0, 130, 130)); assert.deepEqual(of(sc, "twice"), []);
  sc.objects.push(foot("raft", 0, 0, 1000, 800)); const r = of(sc, "twice"); assert.equal(r.length, 1); assert.deepEqual(r[0].ids.slice().sort(), ["p1", "p2", "raft"]);
}
// 17. accepted with a note: gone from the list while it is no worse; one more twin or a smaller size brings it back
{
  const sc = block(), c = col("Kolon", sc.objects[1].id, 720, 720, 0, 25, 25); sc.objects.push(c);
  sc.doc = { audit: { accepted: [{ rule: "col_size", id: c.id, note: "yalnız süs", was: 25 }] } };
  let k = Q.check(sc, {}); assert.equal(k.rows.filter(r => r.rule === "col_size").length, 0); assert.deepEqual(k.accepted.map(r => r.note), ["yalnız süs"]);
  c.recipe.params.width = 20; assert.equal(of(sc, "col_size").length, 1); c.recipe.params.width = 28; c.recipe.params.depth = 28; assert.equal(of(sc, "col_size").length, 0);
  sc.objects.push({ ...c, id: "c2", name: "Kolon 2", pos: [1280, 720, 0] }); assert.deepEqual(of(sc, "col_size").map(r => r.ids), [["c2"]]);
  // broken data in the file is stepped over
  sc.doc = { audit: { accepted: [null, 3, { rule: "col_size" }] } }; assert.equal(of(sc, "col_size").length, 1); sc.doc = { audit: "x" }; assert.equal(of(sc, "col_size").length, 1);
}
// 18. the example: nothing against a rule, every row with its source; an unsettled rule never says "engel"
{
  const ex = SC.parse(JSON.parse(readFileSync(new URL("../public/examples/iki-katli-ev.json", import.meta.url), "utf8")), {}), t = performance.now(), k = Q.check(ex, {}), ms = performance.now() - t;
  assert.deepEqual(k.failed, []); assert.ok(k.ran.length >= 30, k.ran.length); assert.ok(ms < 1500, ms + " ms"); assert.equal(k.counts.engel, 0);
  for (const r of k.rows) { assert.ok(r.source && r.text && !/undefined|NaN|\{/.test(r.text), r.rule + ": " + r.text); assert.ok(r.verified || r.level !== "engel"); }
  const en = Q.audit(ex, { lang: "en" }); assert.equal(en.length, k.rows.length); assert.ok(en.every(r => !/[ığşİŞĞ]/.test(r.text)), en.map(r => r.text).join());
}
// 19. what the reviewers met: names of open-air rooms, north said to be 0, an accepted failure needs its reason
assert.deepEqual(["Mutfak balkonu", "Yatak odası balkonu", "Salon terası", "Teras", "Veranda", "Balkonlu salon", "Teraslı yatak odası", "Ebeveyn banyosu", "Yatak odası holü", "Salon + mutfak", "Mutfaklı salon", "KITCHEN", "Living room terrace", "Holding ofisi", "Mahal 2"].map(name => Q.roomUse({ name })), ["diger", "diger", "diger", "diger", "diger", "salon", "yatak", "banyo", "hol", "salon", "salon", "mutfak", "diger", "diger", ""]);
{
  const sc = block(); assert.equal(of(sc, "north").length, 1); sc.north = 0; assert.equal(of(sc, "north").length, 0, "0 is an answer");
  const back = SC.parse(JSON.parse(JSON.stringify(SC.toJSON(sc)))); assert.equal(back.north, 0); assert.equal(SC.cloneScene(back).north, 0); assert.ok(!("north" in SC.parse(SC.toJSON(block()))), "nobody said: still not given");
  const c = col("Kolon", sc.objects[1].id, 720, 720, 0, 10, 10); sc.objects.push(c); sc.doc = { audit: { accepted: [{ rule: "col_size", id: c.id, note: " ", was: 10 }] } };
  let k = Q.check(sc, {}); assert.deepEqual([k.rows.some(r => r.rule === "col_size"), k.counts.kept], [true, 0], "an empty note accepts nothing that is against a rule");
  sc.doc.audit.accepted[0].note = "süs"; k = Q.check(sc, {}); assert.deepEqual([k.rows.some(r => r.rule === "col_size"), k.counts.kept], [false, 1]);
}
// 20. a shell with no way in, up or a cover; each answered in turn
{
  const sc = block(), [, g, k] = sc.objects, has = (r) => of(sc, r).map(x => sc.objects.find(o => o.id === x.ids[0]).name);
  assert.deepEqual([has("stair_reach"), has("entrance"), has("cover"), has("walls")], [["1. Kat"], ["Zemin Kat"], [], []]);
  sc.objects.push(obj("door", "Dış kapı", { type: "door", params: { width: 110 } }, [1000, 710, 0], g.id, { host: sc.objects[3].id })); assert.deepEqual(has("entrance"), []);
  const st = obj("stairs", "Merdiven", { type: "stairs", params: { rise: 300, width: 100, run: 540, risers: 19, shape: "straight" } }, [900, 730, 0], g.id); sc.objects.push(st); assert.deepEqual([has("stair_reach"), has("stair_clash")], [[], []], "from wall to wall inside, it touches them only");
  sc.objects.push(storey("2. Kat", 600), walls("Dış duvar 3", "", 600, [710, 710, 1290, 1290])); sc.objects.at(-1).parent = sc.objects.at(-2).id; assert.deepEqual([has("stair_reach"), has("cover")], [["2. Kat"], ["2. Kat"]], "a storey copied on top has no stair and nothing over it");
  sc.objects.push(storey("3. Kat", 900), col("Kolon", "", 720, 720, 900)); sc.objects.at(-1).parent = sc.objects.at(-2).id; assert.deepEqual(has("walls"), ["3. Kat"]);
  // out through the wall; into a column; over a low wall it is free; a door's opening lets through what is in it
  st.pos = [900, 900, 0]; assert.deepEqual([of(sc, "stair_clash")[0].level, of(sc, "stair_clash")[0].text], ["engel", "içinden geçiyor: Dış duvar, Dış duvar 2"]);
  st.pos = [900, 730, 0]; sc.objects.push(col("Kolon B2", g.id, 900, 1000, 0)); assert.match(of(sc, "stair_clash")[0].text, /Kolon B2/); sc.objects.pop();
  sc.objects.push(obj("wall", "Merdiven altı", { type: "wall", params: { path: [[850, 1200], [950, 1200]], closed: false, thickness: 10, height: 180 } }, [0, 0, 0], g.id)); assert.deepEqual(has("stair_clash"), [], "a wall under the flight");
  const tv = obj("furniture", "TV ünitesi", null, [1000, 720, 0], g.id), part = (x, y) => ({ ...obj("shape", "Gövde", null, [x, y, 0], tv.id, { part: "top" }), mesh: M.box(180, 40, 50) });
  sc.objects.push(tv, part(1100, 745)); assert.deepEqual(has("furn_clash"), [], "against the wall"); sc.objects.at(-1).pos = [1200, 710, 0]; assert.deepEqual(of(sc, "furn_clash").map(x => [x.level, x.text]), [["uyari", "içinden geçiyor: Dış duvar"]]);
}
// 21. as few risers as the limit lets: what the tool places passes its own check
for (const [rise, lift] of [[300, false], [300, true], [280, false], [350, false]]) { const lim = R.stairLimits("konut_ici", lift), f = R.stairFix(rise, lim), ms = R.measures({ type: "stairs", params: { rise, width: lim.width, risers: f.risers, run: f.tread * (f.risers - 1), shape: "straight" } }); assert.ok(ms.riser <= lim.riser + 0.05 && ms.ok, `${rise}: ${ms.riser} ${ms.tread}`); }
// 22. a wall turned into a room that did not follow it is said; walls that stand round their rooms are not
{
  const ex = SC.parse(JSON.parse(readFileSync(new URL("../public/examples/iki-katli-ev.json", import.meta.url), "utf8")), {}); assert.deepEqual(of(ex, "room_walls"), []);
  const w = ex.objects.find(o => o.name === "Duvar 15"); w.rot = [0, 0, 20]; const l = of(ex, "room_walls"); assert.ok(l.length >= 1 && l.every(r => r.ids[1] === w.id && r.level === "uyari" && r.text.includes("Duvar 15")), JSON.stringify(l));
}
// 20. names that say what a room serves, and a bathroom with a toilet in it
assert.deepEqual(["Banyo/WC", "WC / Banyo", "Banyo-WC", "WC + duş", "Ebeveyn giyinme odası", "Yatak odası dolabı", "Mutfak kileri", "Salon merdiveni", "Çamaşır odası", "Merdiven holü", "Giyinmeli yatak odası", "Mutfak ve kiler", "Kiler", "Bedroom closet"].map(name => Q.roomUse({ name })), ["banyo", "banyo", "banyo", "banyo", "diger", "diger", "diger", "diger", "diger", "hol", "yatak", "mutfak", "diger", "diger"]);
// 21. setbacks: one row an edge with the least distance and all that is past it; outside the plot said so; assumed figures only warn
{
  const sc = block({ front: 900 }), r = of(sc, "setback"); assert.equal(r.length, 1); assert.ok(r[0].ids.length >= 1); assert.equal(r[0].limit, 900);
  const far = block({ front: 900 }), pl = far.objects.find(o => o.kind === "parcel"); pl.pos = [pl.pos[0], pl.pos[1] + 1500, pl.pos[2]];
  const f = of(far, "setback").find(x => /dışında/.test(x.text)); assert.ok(f, "outside the plot is said in words"); assert.doesNotMatch(f.text, /-|−/); assert.ok(f.measured < 0);
  const im = Q.check(far, {}).im; for (const s of im.sides) if (s.body < s.need - 0.5) assert.ok(im.crosses.some(x => x.edge === s.i), "every edge that is passed has its row");
  const as = block({ front: 900, assumed: true }); assert.ok(of(as, "setback").every(x => x.level === "uyari" && /genel/.test(x.source))); assert.equal(of(as, "setback_given")[0].level, "veri"); assert.equal(of(sc, "setback_given").length, 0);
}
// 22. a frame alone gets no verdict on areas; a building on no storey is told
{
  const sc = block({ taks: 0.4, kaks: 1 }); sc.objects = sc.objects.filter(o => o.kind === "storey" || o.kind === "parcel"); const im = Q.check(sc, {}).im; assert.equal(im.state.taks, "empty"); assert.equal(of(sc, "taks")[0].level, "veri");
  const no = block(); no.objects = no.objects.filter(o => o.kind !== "storey"); for (const o of no.objects) o.parent = ""; const r = of(no, "no_storey"); assert.equal(r.length, 1); assert.equal(r[0].fix.act, "storey"); assert.equal(of(block(), "no_storey").length, 0);
}
// 23. an open floor at the ground outside the walls is asked about, once
{
  const sc = block(), g = sc.objects[1].id; assert.equal(of(sc, "terrace").length, 0); const t = slab("Teras", g, -15, [1300, 700, 1600, 1100]); sc.objects.push(t);
  const b = Q.check(sc, {}).im.footprint, r = of(sc, "terrace"); assert.deepEqual(r.map(x => x.ids), [[t.id]]); t.data = { site: true }; assert.equal(of(sc, "terrace").length, 0); assert.ok(Q.check(sc, {}).im.footprint < b - 1e4, "left out of the footprint");
}
// a breach of the zoning says by how much, in m², and is mended (the zoning values), not waived; the storeys allowed
{
  const sc = block({ taks: 0.05, kaks: 0.2, hmax: 550 }), t = of(sc, "taks")[0], h = of(sc, "hmax")[0];
  assert.match(t.text, /^\d+ m² fazla taban alanı \(\d+ \/ 20 m²\)/, t.text); assert.equal(t.fix.act, "imar"); assert.equal(t.fix.field, "taks"); assert.equal(t.level, "engel");
  assert.match(h.text, /fazla yükseklik/); assert.equal(h.fix.act, "imar");
  assert.equal(Q.WORDS.tr.taks, "Taban alanı katsayısı (TAKS)"); assert.ok(!/kat sayısı/.test(Q.WORDS.tr.kaks)); assert.equal(Q.WORDS.tr.n_scene, "Bina");
  assert.deepEqual(of(block({ floors: 2 }), "floors"), []); const f = of(block({ floors: 1 }), "floors"); assert.equal(f.length, 1); assert.equal(f[0].text, "2 kat, en çok 1 kat"); assert.equal(f[0].level, "engel");
  assert.equal(of(block(), "floors").length, 0, "no number of storeys given: nothing to say");
}
console.log("rules: all good");
