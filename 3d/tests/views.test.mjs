// node 3d/tests/views.test.mjs: what the view shows (views.js), and the command search and the clipboard (palette.js),
// without a page
import * as SC from "../public/app/scene.js";
import { CATS } from "../public/app/classify.js";
import { nextFilter, filterText, WORDS } from "../public/app/views.js";
import { rank, clipText, fromClip } from "../public/app/palette.js";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const s = SC.parse(JSON.parse(readFileSync(new URL("../public/examples/iki-katli-ev.json", import.meta.url), "utf8")));
const [low, up] = s.objects.filter(o => o.kind === "storey").sort((a, b) => a.elevation - b.elevation);

// the chips: off, on, only that one, and round to everything again
const all = ["structure", "walls", "roof"];
assert.deepEqual(nextFilter(null, "cats", "roof", false, all).cats, ["structure", "walls"]);
assert.equal(nextFilter({ cats: ["structure", "walls"] }, "cats", "roof", false, all), null, "all on again: no filter");
assert.deepEqual(nextFilter(null, "cats", "roof", true, all).cats, ["roof"]);
assert.equal(nextFilter({ cats: ["roof"] }, "cats", "roof", true, all), null, "only it, pressed again: all");
assert.equal(nextFilter({ cats: ["roof"] }, "cats", "roof", false, all), null, "the last one does not leave an empty view");
assert.deepEqual(nextFilter({ cats: ["roof"], storeys: ["a"] }, "cats", "roof", true, all), { cats: null, storeys: ["a"], ids: null });
// said in words
const w = WORDS.tr, some = Object.keys(CATS).slice(0, 6);
assert.equal(filterText({ cats: ["structure"] }, s, w, "tr", some), "Yalnız Taşıyıcı");
assert.equal(filterText({ storeys: [low.id] }, s, w, "tr", some), "Yalnız Zemin Kat");
assert.equal(filterText({ cats: ["structure"], storeys: [low.id] }, s, w, "tr", some), "Yalnız Taşıyıcı · Zemin Kat");
assert.equal(filterText({ cats: some.filter(c => c !== "roof") }, s, w, "tr", some), "Çatı gizlendi");
assert.equal(filterText({ ids: s.objects.slice(0, 12).map(o => o.id).concat("gone") }, s, w, "tr", some), "Yalnız 12 nesne");

// the command search
const cmds = [{ title: "Temel: Tekil", group: "Taşıyıcı" }, { title: "Kirişleri koy", group: "Taşıyıcı" }, { title: "Duvar", group: "Araçlar" }, { title: "Duvar dolabı", group: "Kütüphane", weight: 0.5 }, { title: "Lento ve hatıl", group: "Taşıyıcı", more: "kiriş" }];
assert.equal(rank(cmds, "kiriş")[0].title, "Kirişleri koy"); assert.equal(rank(cmds, "KIRIS")[0].title, "Kirişleri koy", "without the Turkish letters");
assert.deepEqual(rank(cmds, "duvar").map(c => c.title), ["Duvar", "Duvar dolabı"]); assert.equal(rank(cmds, "").length, 5); assert.equal(rank(cmds, "tasiyici tekil")[0].title, "Temel: Tekil"); assert.equal(rank(cmds, "zzz").length, 0);

// copy and paste: a storey up at the same plan position, new ids, whole things
{
  const three = s.objects.filter(o => o.kind === "furniture" && SC.storeyOf(s, o) === low).slice(0, 3), dz = up.elevation - low.elevation, r = fromClip(clipText(s, three.map(o => o.id)), s, up.id);
  assert.equal(r.tops.length, 3); assert.equal(r.objects.length, SC.withAll(s, three.map(o => o.id)).length); assert.equal(r.lost, 0);
  const ids = new Set(s.objects.map(o => o.id)); assert.ok(r.objects.every(o => !ids.has(o.id)));
  three.forEach((o, i) => { const c = r.objects.find(x => x.id === r.tops[i]); assert.equal(c.parent, up.id); [0, 1].forEach(k => assert.ok(Math.abs(c.pos[k] - o.pos[k]) < 0.01)); assert.ok(Math.abs(c.pos[2] - o.pos[2] - dz) < 0.01); assert.notEqual(c.name, o.name); });
  for (const c of r.objects) if (!r.tops.includes(c.id)) assert.ok(r.objects.some(x => x.id === c.parent || x.id === c.host));
}
// a wall brings its windows, they are hosted by the new wall and its holes are theirs; its number is not copied
{
  const win = s.objects.find(o => o.kind === "window" && o.host), wall = s.objects.find(o => o.id === win.host); wall.data = { mark: "D-01", emsal: false };
  const r = fromClip(clipText(s, [wall.id]), s, low.id), c = r.objects.find(o => o.id === r.tops[0]);
  assert.equal(r.tops.length, 1); assert.ok(r.objects.some(o => o.kind === "window" && o.host === c.id)); assert.ok(c.cut.length && c.cut.every(x => r.objects.some(o => o.id === x.guest))); assert.deepEqual(c.data, { emsal: false });
  const alone = fromClip(clipText(s, [win.id]), s, low.id); assert.equal(alone.lost, 1); assert.ok(!alone.objects.find(o => o.id === alone.tops[0]).host);
}
// into a scene in metres, and what is not ours
{ const o = s.objects.find(x => x.kind === "column"), r = fromClip(clipText({ ...s, unit: "m" }, [o.id]), { unit: "cm", objects: [] }); assert.ok(Math.abs(r.objects[0].pos[0] - o.pos[0]) < 0.01); assert.equal(r.objects[0].parent, ""); }
for (const t of ["", "merhaba", "{", '{"app":"3d.compu.tr/clip"}', '{"app":"3d.compu.tr/clip","scene":{"objects":[]}}', undefined]) assert.equal(fromClip(t, s), null);
assert.equal(clipText(s, [low.id]), "", "a storey is copied by its own button"); assert.equal(clipText(s, []), "");
console.log("views ok");
