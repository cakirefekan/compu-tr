// node 3d/tests/model.test.mjs: the object model (kind, parent, type, host) and older scenes
import * as SC from "../public/app/scene.js";
import { parseRules, evaluate } from "../public/app/checks.js";
import { kindByName } from "../public/app/kinds.js";
import assert from "node:assert/strict";
const st = (scene) => ({ scene, selected: [], view: "", views: new Set(), exported: new Set() });
// older scene: comp is the type, a group becomes an assembly, a library item's sizes go on it
const old = SC.parse({ unit: "cm", objects: [
  { name: "K1", comp: "c1", box: [2, 2, 2] }, { name: "K2", comp: "c1", at: [5, 0, 0] },
  { name: "Tabla", group: "g1", box: [10, 5, 1], lib: { type: "table", params: { width: 10 }, part: "top" } },
  { name: "Ayak", group: "g1", box: [1, 1, 5], lib: { type: "table", params: { width: 10 }, part: "legs" } },
] }, { lib_table: "Masa" });
const k1 = old.objects.find(o => o.name === "K1"), k2 = old.objects.find(o => o.name === "K2");
assert.equal(k1.type, k2.type, "comp is the type"); assert.equal(k2.mesh.v.length, 8, "twin takes the shared shape");
const masa = old.objects.find(o => o.kind === "furniture");
assert.ok(masa && masa.recipe && masa.recipe.type === "table", "group with a library item is an item");
assert.equal(old.objects.filter(o => o.parent === masa.id).length, 2, "its parts are its children");
assert.ok(evaluate(parseRules("twins(K1) = 2\ncount = 3\nitems(masa) = 1\ncount(Mobilya) = 1"), st(old), "tr").ok);
// round trip: ids, parents, types (shared shapes once in defs), hosts, voids, storeys
const sc = SC.parse({ unit: "m", objects: [
  { id: "s0", name: "Zemin Kat", kind: "storey", elevation: 0, height: 3 },
  { id: "w", name: "Kuzey Duvar", kind: "wall", parent: "s0", box: [5, 0.2, 2.8] },
  { id: "p", name: "Pencere", kind: "window", parent: "s0", host: "w", void: { poly: [[-0.6, 0], [0.6, 0], [0.6, 1.2], [-0.6, 1.2]], depth: 0.2 }, recipe: { type: "window", params: { width: 1.2, height: 1.2 } } },
  { id: "c1", name: "Kolon", kind: "column", type: "kol", parent: "s0", cylinder: [0.15, 2.8], at: [0, 2, 0] },
  { id: "c2", name: "Kolon 2", kind: "column", type: "kol", parent: "s0", at: [1, 2, 0] },
] });
const back = SC.parse(SC.toJSON(sc));
assert.equal(back.objects.length, 5);
const pw = back.objects.find(o => o.kind === "window"), w = back.objects.find(o => o.kind === "wall");
assert.equal(pw.host, w.id); assert.equal(Math.round(pw.void.poly[1][0]), 60); assert.equal(pw.recipe.params.width, 120);
assert.equal(back.objects.find(o => o.kind === "storey").height, 300);
const j = SC.toJSON(sc); assert.ok(j.defs && j.defs.kol, "twins' shape once"); assert.ok(!j.objects.find(o => o.id === "c2").mesh);
assert.ok(evaluate(parseRules('count(Pencere, kat = "Zemin Kat") = 1\ncount(Pencere, bağlı = "Kuzey Duvar") = 1\ntwins(Kolon) = 2\nheight(Duvar "Kuzey Duvar") = 2.8'), st(back), "tr").ok);
// tree helpers
assert.deepEqual(SC.withAll(back, [w.id]).map(o => o.kind).sort(), ["wall", "window"]);
assert.equal(SC.storeyOf(back, pw).name, "Zemin Kat");
assert.equal(kindByName("KAPI"), "door"); assert.equal(kindByName("Wall"), "wall");
console.log("model: all good");
