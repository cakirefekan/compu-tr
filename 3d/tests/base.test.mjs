// node 3d/tests/base.test.mjs: what the feature modules stand on: the scene's open places (doc, data), null
// sizes, the objects of make.js, classify()
import * as SC from "../public/app/scene.js";
import * as MK from "../public/app/make.js";
import { classify, CATS } from "../public/app/classify.js";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const read = () => SC.parse(JSON.parse(readFileSync(new URL("../public/examples/iki-katli-ev.json", import.meta.url), "utf8")));
const again = (s) => SC.parse(JSON.parse(JSON.stringify(SC.toJSON(s))));
const quietly = (f) => { const w = console.warn; let n = 0; console.warn = () => { n++; }; try { return [f(), n]; } finally { console.warn = w; } };

// doc and data through a file and a copy
const s = read();
s.doc = { project: { name: "Ev" }, sections: [] }; s.objects[5].data = { mark: "P1", site: false };
const r = again(s);
assert.deepEqual(r.doc, s.doc); assert.deepEqual(r.objects[5].data, { mark: "P1", site: false });
const c = SC.cloneScene(r); c.objects[5].data.mark = "x"; c.doc.project = { name: "x" };
assert.equal(r.objects[5].data.mark, "P1"); assert.equal(r.doc.project.name, "Ev");
// the history shares scene.doc: a write in place throws instead of changing older steps
assert.throws(() => { r.doc.project.name = "y"; });
// lengths in doc stay centimetres whatever the unit
{ const m = SC.parse({ unit: "m", doc: { sections: [{ p: [850, 0] }] }, objects: [] }); assert.equal(m.doc.sections[0].p[0], 850); assert.equal(SC.toJSON(m).doc.sections[0].p[0], 850); }

// one key too large goes alone, and says so; a strange key does not get in
{
  const [d, warned] = quietly(() => SC.parse({ objects: [], doc: { project: { name: "Ev" }, sheets: { x: "a".repeat(5e5) }, views: [{ thumb: "a".repeat(9e5) }], "__proto__x": 1, lists: null } }).doc);
  assert.deepEqual(Object.keys(d).sort(), ["project", "views"]); assert.ok(warned >= 1);
  assert.equal(SC.docValue("project", { name: "a".repeat(3e4) }), null); assert.ok(SC.docValue("audit", { a: "a".repeat(3e4) }));
  assert.equal(SC.docValue("Project", {}), null);
}
// a link carries the saved views without their pictures; the file keeps them
{ const v = SC.parse({ objects: [], doc: { views: [{ id: "a", thumb: "data:x" }] } }); assert.deepEqual(SC.toLinkJSON(v).doc.views, [{ id: "a" }]); assert.equal(SC.toJSON(v).doc.views[0].thumb, "data:x"); }
// the quiet keys stay as they are now; the others come from the step
{
  const now = { doc: { views: [2], project: { name: "new" } } }, step = { doc: { views: [1], lists: { a: 1 }, project: { name: "old" } } };
  assert.deepEqual(SC.keepQuiet(step, now).doc, { views: [2], project: { name: "old" } });
  assert.equal("doc" in SC.keepQuiet({ doc: { views: [1] } }, {}), false);
}

// a size left open is null, not 0, both ways and in every unit
{
  const p = MK.parcelObj({ name: "Parsel", outline: [[0, 0], [2000, 0], [2000, 3000], [0, 3000]], params: { hmax: null, kot: null, taks: null } });
  const q = again({ unit: "m", objects: [p] }).objects[0].recipe.params;
  assert.equal(q.hmax, null); assert.equal(q.kot, null); assert.equal(q.taks, null); assert.equal(q.front, 500);
}
// make.js: the outline turned the right way round, the road's edge still the same edge
{
  const cw = [[0, 0], [0, 3000], [2000, 3000], [2000, 0]], p = MK.parcelObj({ name: "P", outline: cw, z: 50, params: { frontEdge: 1 } }), L = p.recipe.params.outline, e = p.recipe.params.frontEdge;
  const w = (i) => [L[i % 4][0] + p.pos[0], L[i % 4][1] + p.pos[1]].join();
  assert.deepEqual([w(e), w(e + 1)].sort(), ["0,3000", "2000,3000"]); assert.equal(p.pos[2], 50);
  assert.equal(MK.parcelObj({ name: "P", outline: [[0, 0], [1, 0], [2, 0]] }), null);
  const st = MK.storeyObj({ name: "Kat", elevation: 300, height: 280 }), col = MK.columnObj({ name: "Kolon", x: 1, y: 2, z: 300, height: 280, parent: st.id });
  const back = again({ unit: "cm", objects: [st, col], guides: [MK.axisGuide({ p: [0, 0], end: [0, 900], name: "ABCDEFGHIJ" })] });
  assert.deepEqual([back.objects[0].elevation, back.objects[0].height, back.objects[1].parent], [300, 280, st.id]);
  assert.deepEqual(back.objects[1].recipe.params, { width: 30, depth: 30, height: 280 });
  assert.deepEqual([back.guides[0].name, back.guides[0].d, back.guides[0].end], ["ABCDEFGH", [0, 1, 0], [0, 900, 0]]);
}

// classify on the example
const k = classify(s), of = (n) => s.objects.find(o => o.name === n), cat = (n) => k.get(of(n).id);
assert.equal(k.size, s.objects.length); for (const x of k.values()) assert.ok(CATS[x.cat]);
s.objects[5].data = undefined;
assert.equal(cat("Bahçe duvarı 3").cat, "site"); assert.equal(cat("Cephe iskelesi").temporary, true); assert.equal(cat("Kalıp dikmeleri").cat, "temporary");
const g = s.objects.find(o => o.part === "glass" && s.objects.find(p => p.id === o.parent)?.kind === "window");
assert.equal(k.get(g.id).owner, g.parent); assert.equal(k.get(g.id).under, g.parent); assert.equal(k.get(g.id).cat, "openings");
for (const n of ["Küvet camı", "El duşu", "Yer süzgeci"]) assert.equal(cat(n).cat, "furniture", n);
// what folds under what: every starter bar under a column of its storey, a window under its wall, a lintel too
const kind = (id) => (s.objects.find(o => o.id === id) || {}).kind;
for (const [a, b] of [["rebar", "column"], ["window", "wall"], ["door", "wall"], ["lintel", "wall"], ["roofpart", "roof"]]) {
  const list = s.objects.filter(o => o.kind === a); assert.ok(list.length, a);
  for (const o of list) assert.equal(kind(k.get(o.id).under), b, o.name);
}
for (const o of s.objects.filter(o => o.kind === "rebar")) assert.equal(k.get(k.get(o.id).under).storeyId, k.get(o.id).storeyId);
// site works: by part also inside a storey, a canopy never, and data.site has the last word
{
  const box = { v: [[0, 0, 0], [100, 0, 0], [0, 100, 0]], f: [[[0, 1, 2]]] }, st = MK.storeyObj({ name: "Kat" });
  const o = (id, x) => ({ id, name: id, kind: "shape", pos: [0, 0, 0], rot: [0, 0, 0], mesh: box, parent: "", ...x });
  const m = classify({ objects: [st, o("a", { part: "sitework", parent: st.id }), o("b", { part: "canopy" }), o("c"), o("d", { data: { site: false } }), o("e", { parent: st.id, data: { site: true } }), o("f", { parent: st.id })] });
  assert.deepEqual("abcdef".split("").map(i => m.get(i).cat), ["site", "roof", "site", "other", "site", "other"]);
}
console.log("base ok");
