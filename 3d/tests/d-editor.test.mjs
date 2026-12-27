// node 3d/tests/d-editor.test.mjs: what an undone step is called (editor.js needs a page: its stepWhat is read out of
// the source and run here on two scenes); the words it uses are in both languages
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as SC from "../public/app/scene.js";
import { S } from "../public/app/strings.js";
const src = readFileSync(new URL("../public/app/editor.js", import.meta.url), "utf8"), at = src.indexOf("  function stepWhat(");
assert.ok(at > 0, "stepWhat is there");
const body = src.slice(at, src.indexOf("\n  }\n", at) + 4);
for (const lang of ["tr", "en"]) {
  const t = (k) => S[lang][k] ?? k, stepWhat = new Function("SC", "t", body + "; return stepWhat;")(SC, t);
  const wall = (id, name, x = 0) => ({ id, name, kind: "wall", pos: [x, 0, 0], rot: [0, 0, 0], parent: "st", recipe: { type: "wall", params: { path: [[0, 0], [100, 0]] } }, mesh: { v: [[0, 0, 0], [1, 1, 1]], f: [] } });
  const coat = (id) => ({ id, name: "Sıva", kind: "layer", pos: [0, 0, 0], rot: [0, 0, 0], mesh: { v: [[0, 0, 0]], f: [] } });
  const plot = { id: "p", name: lang === "tr" ? "Parsel" : "Plot", kind: "parcel", pos: [0, 0, 0], rot: [0, 0, 0], recipe: { params: { front: 500 } }, mesh: { v: [], f: [] } };
  const a = { objects: [wall("w1", "Duvar 1"), wall("w2", "Duvar 2"), plot], doc: { sheets: { list: [1] }, views: [1] } };
  // one wall moved
  assert.equal(stepWhat(a, { ...a, objects: [wall("w1", "Duvar 1", 50), a.objects[1], plot] }), "Duvar 1");
  // only rounded again: nothing to name
  assert.equal(stepWhat(a, { ...a, objects: [{ ...wall("w1", "Duvar 1"), pos: [1e-9, 0, 0] }, a.objects[1], plot] }), "");
  // added walls with their coats: the walls are named, and how many more
  const b = { ...a, objects: [...a.objects, coat("c1"), wall("w3", "Duvar 3"), wall("w4", "Duvar 4")] };
  assert.equal(stepWhat(a, b), S[lang].what_more.replace("{a}", "Duvar 3").replace("{n}", 2));
  // the plot the walls followed is named before them; what was selected before all
  const c = { ...a, objects: [wall("w1", "Duvar 1", 9), a.objects[1], { ...plot, recipe: { params: { front: 600 } } }] };
  assert.ok(stepWhat(a, c).startsWith(plot.name));
  assert.ok(stepWhat(a, c, [{ id: "w1" }]).startsWith("Duvar 1"));
  // the document's parts by their names; the quiet ones (saved views) are no step
  assert.equal(stepWhat(a, { ...a, doc: { ...a.doc, sheets: { list: [1, 2] } } }), S[lang].what_sheets);
  assert.equal(stepWhat(a, { ...a, doc: { ...a.doc, views: [] } }), "");
  assert.equal(stepWhat(a, { ...a, doc: { ...a.doc, project: { ada: "1" } } }), S[lang].what_project);
  assert.equal(stepWhat(a, { ...a, guides: [{ p: [0, 0, 0], d: [1, 0, 0] }] }), S[lang].what_guides);
  for (const k of ["what_sheets", "what_project", "what_sections", "what_audit", "what_doc", "what_guides", "what_more", "what_north"]) assert.ok(S[lang][k], k);
}
// a typed length goes on the way the line went, until the pointer moves (the held way); the view slides, not zooms
assert.match(src, /function hold\(d, L\)/); assert.match(src, /drawing\.held && sd\(pointer, drawing\.held\.at\) > 4/);
// a wall drawn while the wall tool goes on is not selected
assert.match(src, /const going = kind === "wall" && tool === "wall";\s*sel = going \? \[\] :/);
console.log("d-editor ok");
