// node 3d/tests/attrs.test.mjs: a group's attributes and light formulas (app/attrs.js, README "Öznitelikler ve hafif formüller"): a shelf whose
// board count follows its height, a window whose pane count follows its width, names in both languages, errors (units,
// cycles, unknown names), the scene file (version 3 only when there are attributes; lengths in the scene's unit), the
// panel's changes (attrpanel.js) and the words in both languages.
import assert from "node:assert/strict";
import * as A from "../public/app/attrs.js";
import * as AP from "../public/app/attrpanel.js";
import * as SC from "../public/app/scene.js";
import * as L from "../public/app/library.js";
import { S } from "../public/app/strings.js";

let n = 0;
const test = (name, f) => { try { f(); n++; } catch (e) { console.error("FAIL " + name); throw e; } };
const item = (type, params = {}, attrs) => ({ id: "it", kind: "furniture", type: "lib:" + type, recipe: { type, params: L.paramsOf(type, params) }, ...(attrs ? { attrs } : {}) });
const withF = (o, target, text) => { const c = A.compileFor(o, target, text, { S }); assert.ok(!c.error, text + ": " + (c.error && c.error.message)); return { ...o, attrs: A.changed(o, A.sizesOf(o).some(z => z.key === target) ? { drive: [target, c.f] } : { key: target, f: c.f }) }; };

test("a shelf's boards follow its height", () => {
  let o = item("shelf", { height: 180 });
  o = { ...o, attrs: A.changed(o, { key: "a1", name: "Raf aralığı", kind: "length", value: 35 }) };
  o = withF(o, "shelves", "rounddown(Yükseklik / Raf aralığı) + 1");
  assert.equal(o.attrs.drive.shelves, "rounddown(height / a1) + 1");       // stored by key
  assert.deepEqual(A.solve(o).params, { shelves: 6 });
  const tall = { ...o, recipe: { ...o.recipe, params: { ...o.recipe.params, height: 250 } } };
  assert.deepEqual(A.solve(tall).params, { shelves: 8 });
  // the same formula, read in English
  assert.equal(A.show(o, o.attrs.drive.shelves, A.labelOf(o, S, "en"), "en"), "rounddown(Height / Raf aralığı) + 1");
  assert.equal(A.show(o, o.attrs.drive.shelves, A.labelOf(o, S, "tr"), "tr"), "rounddown(Yükseklik / Raf aralığı) + 1");
  // the item made from the solved sizes has the boards
  const p = { ...o.recipe.params, ...A.solve(tall).params }, body = L.make("shelf", p)[0].mesh;
  assert.equal(body.f.length, 6 * (3 + 8));
});
test("a window's panes follow its width", () => {
  let o = item("window", { width: 120 });
  o = withF(o, "panes", "round(Width / 60 cm)");
  assert.deepEqual(A.solve(o).params, {});                                   // 2 already
  o = { ...o, recipe: { ...o.recipe, params: { ...o.recipe.params, width: 240 } } };
  assert.deepEqual(A.solve(o).params, { panes: 4 });
  // a window's sill and floor are where it stands: no formula reads or gives them
  assert.ok(!A.sizesOf(o).some(z => z.key === "sill" || z.key === "floor"));
  assert.equal(A.sizesOf(o).find(z => z.key === "panes").kind, "integer");
});
test("errors", () => {
  const o = item("shelf");
  const code = (t, target = "shelves") => A.compileFor(o, target, t, { S }).error?.code;
  assert.equal(code("Height / 35"), "KIND");                                  // a length, not a count
  assert.equal(code("Height + 10"), "UNITS");
  assert.match(A.compileFor(o, "shelves", "Height + 10", { S }).error.args.hint, /10 cm/);
  assert.equal(code("Genişlikk / 30 cm"), "UNKNOWN_NAME");
  assert.equal(code("rounddown(Height / 30 cm"), "SYNTAX");
  assert.equal(code("shelves + 1"), "SELF");
  // a loop: width from height, height from width
  const o2 = withF(o, "width", "Height / 2");
  assert.equal(A.compileFor(o2, "height", "Width * 2", { S }).error.code, "CYCLE");
  // a size of zero or less is not taken: the size stays, the error is said
  const o3 = withF(o, "width", "Height - 2 m");
  const r = A.solve(o3); assert.deepEqual(r.params, {}); assert.equal(r.errors.get("width").code, "DOMAIN");
  // every error has its words, in both languages
  for (const l of ["tr", "en"]) for (const c of ["SYNTAX", "UNKNOWN_NAME", "UNKNOWN_FUNCTION", "ARITY", "UNITS", "KIND", "CYCLE", "NOT_IMPLEMENTED", "DOMAIN", "SELF", "READ_ONLY"]) assert.ok(AP.WORDS[l][c], l + " " + c);
});
test("a plain group: its measured box, attributes of every kind", () => {
  let g = { id: "g", kind: "assembly", type: "t1" };
  assert.deepEqual(A.sizesOf(g).map(z => z.key + (z.readOnly ? "!" : "")), ["width!", "depth!", "height!"]);
  g = { ...g, attrs: A.changed(g, { key: "a1", name: "Fiyat", kind: "number", value: 0 }) };
  g = withF(g, "a1", "Genişlik / 1 cm * 3");
  g = { ...g, attrs: A.changed(g, { key: "a2", name: "Uzun", kind: "yesno" }) };
  g = withF(g, "a2", "Width > 1 m");
  g = { ...g, attrs: A.changed(g, { key: "a3", name: "Etiket", kind: "text" }) };
  g = withF(g, "a3", 'if(Uzun, "uzun", "kısa")');
  const r = A.solve(g, { width: 150, depth: 40, height: 80 });
  assert.equal(r.values.get("a1"), 450); assert.equal(r.values.get("a2"), true); assert.equal(r.values.get("a3"), "uzun");
  assert.deepEqual(r.params, {});
  // a measured size takes no formula
  assert.equal(A.compileFor(g, "width", "1 m", { S }).error.code, "READ_ONLY");
  // names: free, taken (in any case, in either language), a word of the language
  assert.equal(A.nameProblem(g, "Fiyat", S), "taken"); assert.equal(A.nameProblem(g, "height", S), "taken"); assert.equal(A.nameProblem(g, "Yükseklik", S), "taken");
  assert.equal(A.nameProblem(g, "round", S), "word"); assert.equal(A.nameProblem(g, "1a", S), "chars"); assert.equal(A.nameProblem(g, "Raf payı", S), "");
  assert.equal(A.nameProblem(g, "Fiyat", S, "a1"), "");                        // its own name, kept
  assert.equal(A.nextKey(g), "a4");
  // removing one that others use: theirs say so, the rest work
  const r2 = A.solve({ ...g, attrs: A.changed(g, { remove: "a2" }) }, { width: 150 });
  assert.equal(r2.errors.get("a3").code, "UNKNOWN_NAME"); assert.equal(r2.values.get("a1"), 450);
});
test("the scene file", () => {
  const plain = { unit: "m", objects: [{ id: "g1", name: "Grup", kind: "assembly", color: "#888888", pos: [0, 0, 0], rot: [0, 0, 0], mesh: { v: [], f: [] }, type: "t1", parent: "", made: "" }] };
  assert.equal(SC.toJSON(plain).v, 2);                                       // no attributes: written as before
  let o = item("shelf", { height: 180 });
  o = { ...o, attrs: A.changed(o, { key: "a1", name: "Raf aralığı", kind: "length", value: 35 }) };
  o = withF(o, "shelves", "rounddown(height / a1) + 1");
  const sc = { unit: "m", objects: [{ ...o, name: "Kitaplık", color: "#888888", pos: [0, 0, 0], rot: [0, 0, 0], mesh: { v: [], f: [] }, parent: "", made: "" },
    ...L.make("shelf", o.recipe.params).map((p, i) => ({ id: "p" + i, name: p.part, kind: "shape", color: p.color, pos: [0, 0, 0], rot: [0, 0, 0], mesh: p.mesh, type: "lib:shelf:" + p.part, parent: "it", made: "", part: p.part }))] };
  const j = SC.toJSON(sc);
  assert.equal(j.v, 3);
  assert.equal(j.objects[0].attrs.list[0].value, 0.35);                      // in the scene's unit
  const back = SC.parse(JSON.parse(JSON.stringify(j)));
  assert.deepEqual(back.objects[0].attrs, o.attrs);
  assert.ok(Object.isFrozen(back.objects[0].attrs));
  // what cannot be read is left out, the rest is kept
  const bad = SC.parse({ v: 3, objects: [{ id: "g", kind: "assembly", attrs: { list: [{ key: "x", name: "A", kind: "number", value: 1 }, { key: "a2", name: "B", kind: "length", value: "q" }, { key: "a3", name: "C", kind: "colour", value: 1 }], drive: { "bad key": "1", width: 7 } } }, { id: "c", parent: "g", box: [1, 1, 1] }] });
  assert.deepEqual(bad.objects.find(x => x.id === "g").attrs, { list: [{ key: "a2", name: "B", kind: "length", value: 0 }] });
  // a scene of version 2 opens as it did
  const old = SC.parse({ v: 2, unit: "cm", objects: [{ id: "g", kind: "assembly" }, { id: "c", parent: "g", box: [1, 1, 1] }] });
  assert.ok(!old.objects.some(x => x.attrs));
});
test("the panel's changes", () => {
  const o = item("shelf");
  const env = { S, lang: "tr", unit: "cm" };
  const a = AP.added(o, env); assert.equal(a.list[0].name, "Öznitelik 1");
  const o2 = { ...o, attrs: a };
  const inp = (p, k, value, extra = {}) => ({ dataset: { p, k }, value, ...extra });
  assert.equal(AP.change(o2, inp("attrname", "a1", "Yükseklik"), env).say, AP.WORDS.tr.n_taken);
  assert.equal(AP.change(o2, inp("attrname", "a1", "Raf  aralığı"), env).list[0].name, "Raf aralığı");
  assert.match(AP.change(o2, inp("attrf", "shelves", "Yükseklik + 10"), env).say, /10 cm/);
  assert.equal(AP.change(o2, inp("attrf", "shelves", "rounddown(Yükseklik / 30 cm)"), env).drive.shelves, "rounddown(height / 30 cm)");
  assert.equal(AP.change({ ...o2, attrs: A.changed(o2, { key: "a1", kind: "length" }) }, inp("attrval", "a1", "0,35 m"), { ...env, unit: "cm" }).list[0].value, 35);
  assert.equal(AP.change(o2, inp("attrf", "shelves", ""), env).drive, undefined);
  assert.equal(AP.removed(o2, "a1"), null);
  // the fold is folded and names no other program
  const h = AP.html(o2, { ...env, solved: A.solve(o2) });
  assert.match(h, /<details class="c3-attrs"/); assert.ok(!/ open>/.test(h.split("\n")[0]));
  for (const l of ["tr", "en"]) assert.deepEqual(Object.keys(AP.WORDS[l]).sort(), Object.keys(AP.WORDS.tr).sort());
  assert.ok(!new RegExp("sketchup|trimble|dynamic component|" + Buffer.from("cmV2aXR8YXV0b2Rlc2s=", "base64"), "i").test(JSON.stringify(AP.WORDS) + h));
});
test("a formula's count is held to the item's limits; the panel says so", () => {
  let o = item("shelf", { height: 180 });
  o = withF(o, "shelves", "rounddown(Yükseklik / 5 cm) + 1");            // 37, the shelf takes 2..12
  const r = A.solve(o);
  assert.deepEqual(r.params, { shelves: 12 });
  assert.deepEqual(r.held.get("shelves"), { got: 37, lo: 2, hi: 12 });
  assert.match(L.keyOf("shelf", { ...o.recipe.params, ...r.params }), /shelves=12/);
  assert.match(AP.html(o, { S, lang: "en", unit: "cm", solved: r }), /gives 37; this item takes 2 to 12, so 12 is used/);
});
test("unit words are not names; names are one name whatever their case", () => {
  const o = item("shelf");
  for (const n of ["m", "cm", "mm", "deg", "CM"]) assert.equal(A.nameProblem(o, n, S), "word", n);
  let g = { ...o, attrs: A.changed(o, { key: "a1", name: "Raf aralığı", kind: "length", value: 35 }) };
  const c = A.compileFor(g, "shelves", "rounddown(yükseklik / raf aralığı) + 1", { S });
  assert.ok(!c.error, c.error && c.error.message); assert.equal(c.f, "rounddown(height / a1) + 1");
});
test("an attribute a formula reads is not removed; a comma in a number gets a hint", () => {
  let o = item("shelf", { height: 180 });
  o = { ...o, attrs: A.changed(o, { key: "a1", name: "Raf aralığı", kind: "length", value: 35 }) };
  o = withF(o, "shelves", "rounddown(Yükseklik / Raf aralığı) + 1");
  assert.deepEqual(A.usersOf(o, "a1"), ["shelves"]);
  const r = AP.removed(o, "a1", { S, lang: "en" });
  assert.match(r.say, /These formulas use this attribute: Number of shelves|These formulas use this attribute: /);
  const say = AP.change(o, { dataset: { p: "attrf", k: "shelves" }, value: "rounddown(Yükseklik / 0,35 m)" }, { S, lang: "tr", unit: "cm" }).say;
  assert.match(say, /virgül değil nokta/);
});
console.log("attrs: ok (" + n + " tests)");
