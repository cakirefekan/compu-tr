// node 3d/tests/checks-section-limit.test.mjs: the section rule (section = y, section(y) = 1), the parcel limit rule
// (limit(taks) = 0,20) and the building's height read alike by the parcel's panel and hmax() (the ridge over Hmax,
// the slab under it)
import * as A from "../public/app/areas.js";
import * as R from "../public/app/recipes.js";
import * as M from "../public/core/mesh.js";
import { parse } from "../public/app/scene.js";
import { parseRules, evaluate, prepare } from "../public/app/checks.js";
import assert from "node:assert/strict";

const base = { selected: [], view: "", views: new Set(), exported: new Set() };
const run = (rules, state, ui = "tr") => evaluate(parseRules(rules), { ...base, ...state }, ui);
const pass = (rules, state, ui) => { const r = run(rules, state, ui); assert.ok(r.ok, rules + " -> " + JSON.stringify(r.results)); return r; };
const fail = (rules, state, ui) => { const r = run(rules, state, ui); assert.ok(!r.ok, rules + " should fail"); return r.results.find(x => !x.ok).text; };

// ---------- 1. the section ----------
const box = parse({ unit: "m", objects: [{ name: "Kutu", box: [4, 4, 3] }] });
// as the editor gives it (sectionInfo: axis x | y | z | null, pos in cm as the bar shows it)
const secY = { scene: box, unit: "m", section: { axis: "y", pos: 100, n: [0, -1, 0], plan: false } };
pass("section = y", secY);
pass("kesit = y\nsection(y) = 1\nsection(y) = 1 ± 0.05\nsection() = 1\nsection(y) >= 0,5", secY);
pass("section(y) = 1 ± 0,05", { ...secY, section: { ...secY.section, pos: 104 } });
assert.equal(fail("section(y) = 1", { ...secY, section: { ...secY.section, pos: 104 } }), "Kesit (y): 1,04 m, beklenen 1 m");
assert.equal(fail("section(y) = 1 ± 0.03", { ...secY, section: { ...secY.section, pos: 104 } }), "Kesit (y): 1,04 m, beklenen 1 m");
assert.equal(fail("section = x", secY), "Kesit: y, beklenen x");
assert.equal(fail("section(x) = 1", secY), "Kesit (x): kesit y yönünde");
assert.equal(fail("section(x) = 1", secY, "en"), "Section (x): the section runs along y");
// no section
const none = { scene: box, unit: "m", section: null };
pass("section = none\nsection = yok\nkesit = Yok", none);
assert.equal(fail("section(y) = 1", none), "Kesit (y): kesit yok");
assert.equal(fail("section(y) = 1", none, "en"), "Section (y): there is no section");
assert.equal(fail("section = y", none), "Kesit: yok, beklenen y");
assert.equal(fail("section = y", none, "en"), "Section: none, expected y");
assert.equal(fail("section = none", secY), "Kesit: y, beklenen yok");
// a level cut (the section tool's z): the height over the floor of the storey it cuts through, wherever the reader is
const twoUp = parse({ unit: "m", objects: [{ name: "Kutu", box: [4, 4, 3] }] });
twoUp.objects.push({ id: "st0", name: "Zemin Kat", kind: "storey", elevation: 0, height: 300, pos: [0, 0, 0], rot: [0, 0, 0], mesh: { v: [], f: [] }, parent: "", made: "" },
  { id: "st1", name: "1. Kat", kind: "storey", elevation: 300, height: 300, pos: [0, 0, 0], rot: [0, 0, 0], mesh: { v: [], f: [] }, parent: "", made: "" });
const cutAt = (z, i) => { const sc = { ...twoUp, view: { section: { n: [0, 0, 1], p: [0, 0, z] } } }; return { scene: sc, unit: "m", section: i }; };
// inside 1. Kat the bar shows 1,20; outside it, 4,20: the rule reads 1,2 both times, and so does the scene sent alone
const inKat = cutAt(420, { axis: "z", pos: 120, n: [0, 0, 1], plan: false }), outside = cutAt(420, { axis: "z", pos: 420, n: [0, 0, 1], plan: false });
for (const st of [inKat, outside, { scene: inKat.scene, unit: "m" }])
  pass("section = plan\nsection = z\nsection = yatay\nsection(plan) = 1,2\nsection(z) = 1.2 ± 0.01\nsection(h) = 1,2\nsection() = 1,2", st);
pass("section(plan) = 1,2", cutAt(120, { axis: "z", pos: 120, n: [0, 0, 1], plan: false }));
pass("section(plan) = 3,5", { scene: { ...box, view: { section: { n: [0, 0, 1], p: [0, 0, 350] } } }, unit: "m" });   // no storeys: over z = 0
assert.equal(fail("section = y", inKat), "Kesit: plan (yatay kesit), beklenen y");
assert.equal(fail("section(Z) = 1", inKat), "Kesit (plan): 1,2 m, beklenen 1 m");
assert.equal(fail("section(Y) = 1", inKat), "Kesit (y): kesit plan (yatay kesit) yönünde");
// the Plan view's own cut is not the reader's: the cut kept behind it is read (a y cut stays a y cut while the plan is open)
const yKept = { ...twoUp, view: { section: { n: [0, 1, 0], p: [0, 100, 0] } } };
pass("section = y\nsection(y) = 1", { scene: yKept, unit: "m", section: { axis: "z", pos: 120, n: [0, 0, 1], plan: true } });
// the Plan view with no cut behind it: no section
pass("section = none", { scene: twoUp, unit: "m", section: { axis: "z", pos: 120, n: [0, 0, 1], plan: true } });
// a section the editor no longer shows: none, whatever the scene still holds
pass("section = none", { scene: yKept, unit: "m", section: null });
// the tolerance's own edge passes (1,05 against 1 ± 0,05), just past it does not
pass("section(y) = 1 ± 0,05\nsection(y) <= 1 ± 0,05", { ...secY, section: { ...secY.section, pos: 105 } });
pass("section(y) = 1 ± 0,05\nsection(y) >= 1 ± 0,05", { ...secY, section: { ...secY.section, pos: 95 } });
assert.equal(fail("section(y) = 1 ± 0,05", { ...secY, section: { ...secY.section, pos: 105.1 } }), "Kesit (y): 1,051 m, beklenen 1 m");
// another direction: oblique
pass("section = oblique\nsection = eğik", { scene: box, unit: "m", section: { axis: null, pos: 50, n: [0.6, 0.8, 0] } });
// the scene alone (no editor): its saved cut, scene.view.section
const saved = parse({ unit: "m", objects: [{ name: "Kutu", box: [4, 4, 3] }] });
saved.view = { section: { n: [0, 1, 0], p: [0, 100, 0] } };
pass("section = y\nsection(y) = 1", { scene: saved, unit: "m" });
saved.view = { section: { n: [-1, 0, 0], p: [-50, 0, 0] } };
pass("section = x\nsection(x) = -0,5", { scene: saved, unit: "m" });
assert.equal(run("section = none", { scene: box, unit: "m" }).ok, true, "no view saved: no section");
// in centimetres the same cut reads 100
pass("section(y) = 100", { ...secY, unit: "cm" });
// a rule that cannot be: said
assert.match(fail("section = sideways", secY), /Kural okunamadı/);
assert.match(fail("section(none) = 1", secY), /Kural okunamadı/);
console.log("section rule: all good");

// ---------- 2. the parcel's limits ----------
let n = 0;
const obj = (kind, name, recipe, pos, parent = "", extra = {}) => ({ id: kind + (++n), name, kind, color: "#888888", pos, rot: [0, 0, 0],
  mesh: recipe ? R.make(recipe) : { v: [], f: [] }, type: "t" + n, parent, made: "", ...(recipe ? { recipe } : {}), ...extra });
const parcel = (name, params, at = [0, 0, 0]) => { const p = obj("parcel", name, { type: "parcel", params: { outline: [[0, 0], [1000, 0], [1000, 800], [0, 800]], frontEdge: 0, ...params } }, at); p.mesh = M.mapVerts(M.plane(1000, 800), [0, 1, 2, 3], q => M.add(q, [500, 400, 0])); return p; };
// a new parcel's own params (make.js PARCEL): the general setbacks, assumed, and no limits
const FRESH = { front: 500, side: 300, rear: 300, taks: null, kaks: null, hmax: null, kot: null, assumed: true };
const plot = (params, more = []) => { n = 0; return { unit: "m", objects: [parcel("Ada 12", { ...FRESH, ...params }), ...more] }; };
const typed = plot({ taks: 0.2, kaks: 0.3, hmax: 950, front: 500, side: 300, rear: 300, assumed: null });
pass("limit(taks) = 0,20\nlimit(kaks) = 0,30\nlimit(hmax) = 9,5\nlimit(front) = 5\nlimit(side) = 3\nlimit(rear) = 3", { scene: typed });
pass("sınır(taks) = 0.2\nsinir(emsal) = 0.3\nlimit(yükseklik) = 9.5\nlimit(ön) = 5\nlimit(yan) = 3\nlimit(arka) = 3\nlimit(coverage) = 0,2\nlimit(far) = 0,3", { scene: typed });
pass("limit(hmax) = 950\nlimit(front) = 500", { scene: typed, unit: "cm" });
pass("limit(taks) <= 0,25\nlimit(hmax) >= 9", { scene: typed });
// the values in the text, in both languages
assert.equal(run("limit(taks) = 0,20", { scene: typed }).results[0].text, "TAKS sınırı: 0,2");
assert.equal(run("limit(hmax) = 9,5", { scene: typed }, "en").results[0].text, "Maximum height limit: 9.5 m");
// a different value fails
assert.equal(fail("limit(taks) = 0,25", { scene: typed }), "TAKS sınırı: 0,2, beklenen 0,25");
assert.equal(fail("limit(hmax) = 9", { scene: typed }), "Hmax sınırı: 9,5 m, beklenen 9 m");
assert.equal(fail("limit(kaks) = 0,4", { scene: typed }, "en"), "Floor area ratio limit: 0.3, expected 0.4");
// tolerance: 0.005 for ratios, 0.01 for lengths by default; or as written
pass("limit(taks) = 0,204", { scene: typed });
fail("limit(taks) = 0,21", { scene: typed });
pass("limit(taks) = 0,21 ± 0,02\nlimit(hmax) = 9,6 ± 0.1", { scene: typed });
fail("limit(hmax) = 9,52", { scene: typed });
// the default tolerance's edge on both sides alike (0,205 and 0,195 against 0,20)
pass("limit(taks) = 0,20", { scene: plot({ taks: 0.205 }) });
pass("limit(taks) = 0,20", { scene: plot({ taks: 0.195 }) });
fail("limit(taks) = 0,20", { scene: plot({ taks: 0.2051 }) });
// not entered: it fails, and says so
const fresh = plot({});
assert.equal(fail("limit(taks) = 0,20", { scene: fresh }), "TAKS sınırı: girilmedi, beklenen 0,2");
assert.equal(fail("limit(kaks) = 0,30", { scene: fresh }, "en"), "Floor area ratio limit: not entered, expected 0.3");
assert.equal(fail("limit(hmax) = 9,5", { scene: fresh }), "Hmax sınırı: girilmedi, beklenen 9,5 m");
// (0 is no limit, as the panel has it)
fail("limit(taks) = 0", { scene: plot({ taks: 0 }) });
// a setback still the general value the parcel was made with is not entered, even when it is the wanted one
assert.equal(fail("limit(front) = 5", { scene: fresh }), "Ön bahçe çekmesi: girilmedi (genel değer 5 m), beklenen 5 m");
assert.equal(fail("limit(side) = 3", { scene: fresh }, "en"), "Side setback: not entered (the general value 3 m), expected 3 m");
// typed (the panel clears "assumed"): read; 0 is a setback typed as 0
pass("limit(front) = 5", { scene: plot({ assumed: null }) });
pass("limit(rear) = 0", { scene: plot({ rear: 0, assumed: null }) });
pass("limit(kot) = 0,45", { scene: plot({ kot: 45 }) });
fail("limit(kot) = 0", { scene: fresh });
// no parcel; a parcel not there
assert.equal(fail("limit(taks) = 0,2", { scene: { unit: "m", objects: [] } }), "TAKS sınırı: Parsel yok");
assert.match(fail('limit(taks, Parsel "Ada 13") = 0,2', { scene: typed }), /"ada 13" adlı nesne yok/);
assert.match(fail("limit(depth) = 1", { scene: typed }), /Kural okunamadı/);
// two parcels: by name, "Parsel" or not; none named: the first
n = 0;
const two = { unit: "m", objects: [parcel("Ada 12", { ...FRESH, taks: 0.2, hmax: 950 }), parcel("Ada 14", { ...FRESH, taks: 0.35, kaks: 1.2 }, [2000, 0, 0])] };
pass('limit(taks, Parsel "Ada 12") = 0,20\nlimit(taks, "Ada 14") = 0,35\nlimit(taks, Ada 14) = 0,35\nlimit(kaks, Parcel "Ada 14") = 1,2\nlimit(taks) = 0,2', { scene: two });
assert.equal(fail('limit(kaks, Parsel "Ada 12") = 0,3', { scene: two }), "KAKS sınırı (Ada 12): girilmedi, beklenen 0,3");
assert.equal(fail('limit(taks, Parsel "Ada 14") = 0,2', { scene: two }, "en"), "Site coverage limit (Ada 14): 0.35, expected 0.2");
// the parcel's limit needs no geometry engine: read before it is loaded
assert.equal(A.isReady(), false);
console.log("limit rule: all good");

// ---------- 3. the height: the ridge over Hmax, the top slab under it ----------
// A 6 x 4 m house on two storeys (walls 2.80, slabs), a pitched roof whose ridge stands at +6.80; Hmax 6.50:
// the slab's height (the regulation's, the full tool's audit) is 6.00 and fits, the highest point (6.80) does not.
await prepare(parseRules("hmax() <= 6,5"));
n = 0;
const X = 200, Y = 150;
const wall = (name, path, st, z) => obj("wall", name, { type: "wall", params: { path, closed: false, thickness: 20, height: 280 } }, [X, Y, z], st);
function house(hmax) {
  n = 0;
  const p = parcel("Parsel", { front: 150, side: 200, rear: 250, taks: 0.4, kaks: 1, hmax, kot: 0 });
  const g = obj("storey", "Zemin Kat", null, [0, 0, 0], "", { elevation: 0, height: 300 }), k1 = obj("storey", "1. Kat", null, [0, 0, 300], "", { elevation: 300, height: 300 });
  const roof = obj("roof", "Cati", null, [X, Y, 600], k1.id);
  // (a gable: the eaves at +6.00, the ridge 80 cm over them)
  roof.mesh = { v: [[0, 0, 0], [600, 0, 0], [600, 400, 0], [0, 400, 0], [0, 200, 80], [600, 200, 80]], f: [[0, 1, 5, 4], [3, 4, 5, 2], [0, 4, 3], [1, 2, 5], [0, 3, 2, 1]] };
  return { unit: "m", objects: [p, g, k1,
    wall("Guney", [[0, 10], [600, 10]], g.id, 0), wall("Kuzey", [[0, 390], [600, 390]], g.id, 0), wall("Bati", [[10, 20], [10, 380]], g.id, 0), wall("Dogu", [[590, 20], [590, 380]], g.id, 0),
    obj("slab", "Doseme", { type: "slab", params: { outline: [[0, 0], [600, 0], [600, 400], [0, 400]], thickness: 20 } }, [X, Y, 280], k1.id),
    obj("wall", "Kat duvari", { type: "wall", params: { path: [[10, 10], [590, 10], [590, 390], [10, 390]], closed: true, thickness: 20, height: 280 } }, [X, Y, 300], k1.id),
    obj("slab", "Tavan", { type: "slab", params: { outline: [[0, 0], [600, 0], [600, 400], [0, 400]], thickness: 20 } }, [X, Y, 580], k1.id),
    roof] };
}
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, a + " != " + b);
const hs = house(650), im = A.imar(hs);
near(im.height, 680); near(im.heightSlab, 600);
// the measures: the lessons' (and the panel's in a lesson or a frame, ui.js imarHtml "taught") is the highest point;
// state.hmax is the regulation's (the full tool's panel, audit.js, rules.js), to the top of the last ceiling slab
assert.equal(im.ok.hmax, false, "the ridge is over Hmax");
assert.equal(im.state.hmax, "ok", "the regulation's height (to the slab) fits");
const taughtLabel = (x) => (x.limits.hmax == null ? "none" : x.ok.hmax ? "ok" : "bad");   // ui.js imarHtml, in a lesson
assert.equal(taughtLabel(im), "bad");
const hst = { scene: hs, unit: "m" };
assert.equal(fail("hmax() <= 6,5", hst), "Bina yüksekliği (Hmax): 6,8 m, beklenen ≤ 6,5 m");
assert.equal(fail("hmax() <= parsel", hst), "Bina yüksekliği (Hmax): 6,8 m, beklenen ≤ 6,5 m");
pass("limit(hmax) = 6,5\nhmax() = 6,8\nhmax() > 6,5", hst);
// the ridge under Hmax: all three fit
const ok7 = A.imar(house(700));
assert.equal(ok7.ok.hmax, true); assert.equal(taughtLabel(ok7), "ok");
pass("hmax() <= parsel\nhmax() <= 7\nlimit(hmax) = 7", { scene: house(700), unit: "m" });
// exactly at the limit: fits by both (the panel to 1e-6 cm, the check with no tolerance)
const at = A.imar(house(680));
assert.equal(at.ok.hmax, true); pass("hmax() <= parsel", { scene: house(680), unit: "m" });
// one more millimetre: neither
assert.equal(A.imar(house(679.9)).ok.hmax, false); fail("hmax() <= parsel", { scene: house(679.9), unit: "m" });
// (taks() <= parsel with no limit still passes and says so; limit(taks) is the one that fails)
const nolim = house(650); nolim.objects[0].recipe.params.taks = null;
assert.match(run("taks() <= parsel", { scene: nolim, unit: "m" }).results[0].text, /parselde sınır yok/);
fail("limit(taks) = 0,4", { scene: nolim, unit: "m" });
console.log("hmax (ridge over, slab under): all good");
