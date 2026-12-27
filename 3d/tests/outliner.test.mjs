// node 3d/tests/outliner.test.mjs: the tree of the full tool (outliner.js) without a page: what is listed where, the way
// to a thing's row, the search
import * as SC from "../public/app/scene.js";
import { classify } from "../public/app/classify.js";
import { treeOf, rowsOf, pathTo, searchOf, plain, withThese } from "../public/app/outliner.js";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const s = SC.parse(JSON.parse(readFileSync(new URL("../public/examples/iki-katli-ev.json", import.meta.url), "utf8")));
const by = new Map(s.objects.map(o => [o.id, o])), kinds = classify(s);
const make = (sc, ui) => { const t = treeOf(sc, ui), b = new Map(sc.objects.map(o => [o.id, o])); t.up = (id) => { const o = b.get(id), p = b.get(o.parent); return p && p.kind === "assembly" && !p.recipe ? p.id : t.kinds.get(id).under; }; return t; };
const t = make(s);

// the storeys from the top down, then the site, then the whole building; shut, that is all there is to see
assert.deepEqual(t.roots.map(r => r.name), ["1. Kat", "Zemin Kat", "Arazi ve çevre", "Bina geneli"]);
assert.equal(rowsOf(t, new Set()).length, 4);
// categories by their members' number, things only: no part of a table has a row of its own
const ground = t.roots[1], furniture = ground.kids.find(k => k.cat === "furniture");
assert.equal(furniture.count, furniture.kids.length); assert.ok(furniture.kids.every(k => !kinds.get(k.id).part));
assert.ok(furniture.ids.length > furniture.count, "a category's eye takes the parts' ids too");
// every thing but the storeys and the parts is in exactly one category
{
  const listed = []; const walk = (n) => { if (n.type === "thing") listed.push(n.id); else n.kids.forEach(walk); }; t.roots.forEach(walk);
  const want = s.objects.filter(o => o.kind !== "storey" && !kinds.get(o.id).part).map(o => o.id);
  assert.deepEqual(listed.slice().sort(), want.slice().sort());
}
// a column's bars fold beneath it, a wall's windows too; and both have their own list
{
  const st = ground.kids.find(k => k.cat === "structure"), cols = st.kids.find(k => k.name === "Kolon"), bars = st.kids.find(k => k.name === "Filiz");
  assert.ok(bars.count >= 9); assert.ok(cols.kids.some(c => c.kids.some(x => x.o.kind === "rebar")));
  const walls = ground.kids.find(k => k.cat === "walls"); assert.ok(walls.kids.some(c => c.kids.some(x => x.o.kind === "window")));
}
// the way to any thing's row, a part's too, unfolds it
for (const o of s.objects.filter(x => x.kind !== "storey")) {
  const p = pathTo(t, o.id); assert.ok(p.length, o.name);
  const rows = rowsOf(t, new Set(p.slice(0, -1))); assert.ok(rows.some(r => r.key === p.at(-1) && r.id === o.id), o.name);
}

// the search
const names = (q, ui) => searchOf(s, q, ui).map(o => o.id).sort();
{
  const want = s.objects.filter(o => o.kind === "window" && by.get(kinds.get(o.id).storeyId)?.name === "1. Kat").map(o => o.id).sort();
  assert.ok(want.length > 2);
  for (const q of ["pencere 1. kat", "PENCERE 1. KAT", "pencereler 1. kat", "1. kat pencere"]) assert.deepEqual(names(q), want, q);
  assert.deepEqual(names("window 1. kat", "en"), want);
}
assert.deepEqual(names("filiz"), s.objects.filter(o => o.kind === "rebar").map(o => o.id).sort());
assert.ok(names("tasiyici zemin").length > 20, "a category, without its Turkish letters"); assert.equal(names("yok böyle bir şey").length, 0); assert.deepEqual(names("  "), []);
{ const r = SC.cloneScene(s), o = r.objects.find(x => x.kind === "door"); o.data = { mark: "K-07" }; assert.deepEqual(searchOf(r, "k-07").map(x => x.id), [o.id]); }
assert.equal(plain("ISIĞI Çatı"), "isigi cati");

// no storeys: the categories come first; a group holds its things, and stands with their kind; nothing at all
{
  const box = (id, kind, parent = "") => ({ id, name: id, kind, color: "#888888", pos: [0, 0, 0], rot: [0, 0, 0], mesh: { v: [], f: [] }, type: id, parent, made: "" });
  const g = { objects: [box("w1", "wall"), box("g1", "assembly"), box("a", "furniture", "g1"), box("b", "furniture", "g1")] }, k = make(g);
  assert.deepEqual(k.roots.map(r => [r.type, r.cat, r.count]), [["cat", "walls", 1], ["cat", "furniture", 1]]);
  assert.deepEqual(k.roots[1].kids[0].kids.map(x => x.id), ["a", "b"]); assert.equal(pathTo(k, "b").at(-1), "c:furniture/g1/b");
  assert.deepEqual(treeOf({ objects: [] }).roots, []);
}
// a big model is read quickly enough to be read at every change
{
  const big = { objects: [] }; for (let i = 0; i < 7; i++) for (const o of s.objects) big.objects.push({ ...o, id: o.id + "_" + i, parent: o.parent && o.parent + "_" + i, host: o.host && o.host + "_" + i });
  const t0 = performance.now(), k = treeOf(big), ms = performance.now() - t0; assert.ok(ms < 400, ms + " ms"); assert.ok(rowsOf(k, new Set()).length > 14);
}
// a count pressed with Shift adds; with Cmd it adds, and takes away when all were in
assert.deepEqual(withThese(["a", "b"], ["b", "c"], false), ["a", "b", "c"]); assert.deepEqual(withThese(["a", "b", "c"], ["b", "c"], false), ["a", "b", "c"]);
assert.deepEqual(withThese(["a", "b", "c"], ["b", "c"], true), ["a"]); assert.deepEqual(withThese(["a", "b"], ["b", "c"], true), ["a", "b", "c"]);
console.log("outliner ok");
