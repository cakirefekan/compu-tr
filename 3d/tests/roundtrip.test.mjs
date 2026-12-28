// A scene saved and opened again keeps its library items (a chair and its parts), a group with no shape
// of its own (a tree's trunk and crown), line drawings (loose edges) and grid axes with their names.
import assert from "node:assert/strict";
import * as SC from "../public/app/scene.js";
import * as L from "../public/app/library.js";
import * as M from "../public/core/mesh.js";

const parts = L.make("chair", {});
const objs = [
  { id: "it1", name: "Sandalye", kind: "furniture", color: "#888888", pos: [0, 0, 0], rot: [0, 0, 0], mesh: { v: [], f: [] }, type: "lib:chair", parent: "", made: "", recipe: { type: "chair", params: {} } },
  ...parts.map((p, i) => ({ id: "p" + i, name: p.part, kind: "shape", color: p.color, pos: [0, 0, 0], rot: [0, 0, 0], mesh: p.mesh, type: "lib:chair:" + p.part, parent: "it1", made: "", part: p.part })),
  { id: "tr1", name: "Ağaç", kind: "plant", color: "#6f9a52", pos: [500, 0, 0], rot: [0, 0, 0], mesh: { v: [], f: [] }, type: "t1", parent: "", made: "" },
  { id: "tk1", name: "Gövde", kind: "shape", color: "#7a5a3a", pos: [500, 0, 0], rot: [0, 0, 0], mesh: M.cylinder(12, 200, 12), type: "t2", parent: "tr1", made: "" },
  { id: "ln1", name: "Çizgi", kind: "guide", color: "#1f4fd8", pos: [0, 0, 0], rot: [0, 0, 0], mesh: { v: [[0, 0, 0], [100, 0, 0], [100, 50, 0]], f: [], e: [[0, 1], [1, 2]] }, type: "t3", parent: "", made: "" },
];
const scene = { unit: "m", objects: objs, guides: [{ p: [0, 0, 0], d: [1, 0, 0], name: "A", end: [1000, 0, 0] }] };
const back = SC.parse(JSON.parse(JSON.stringify(SC.toJSON(scene))), {});
const by = (n) => back.objects.find(o => o.name === n);
assert.equal(by("Sandalye").kind, "furniture");
assert.equal(back.objects.filter(o => o.parent === by("Sandalye").id).length, parts.length);
console.log("ok - a library item keeps its parts");
assert.equal(by("Ağaç").kind, "plant");
assert.equal(by("Gövde").parent, by("Ağaç").id);
console.log("ok - a group with no shape of its own keeps its parts");
assert.deepEqual(by("Çizgi").mesh.e, [[0, 1], [1, 2]]);
assert.equal(Math.round(by("Çizgi").mesh.v[2][1]), 50);
console.log("ok - a line drawing keeps its lines");
assert.equal(back.guides[0].name, "A");
assert.equal(Math.round(back.guides[0].end[0]), 1000);
console.log("ok - a grid axis keeps its name and end");
console.log("roundtrip: all good");

// twin doors with a long type key (all their options in it) keep their parts on both
{
  const key = "lib:" + L.keyOf("door", L.paramsOf("door", {}));
  assert.ok((key + ":threshold").length > 80, "a part's key is long: " + key.length);
  const dp = L.make("door", {}), mk = (id, x) => [
    { id, name: "Kapı " + id, kind: "door", color: "#e9ecef", pos: [x, 0, 0], rot: [0, 0, 0], mesh: { v: [], f: [] }, type: key, parent: "", made: "", recipe: { type: "door", params: L.paramsOf("door", {}) } },
    ...dp.map((p, i) => ({ id: id + "p" + i, name: p.part, kind: "shape", color: p.color, pos: [x, 0, 0], rot: [0, 0, 0], mesh: p.mesh, type: key + ":" + p.part, parent: id, made: "", part: p.part })),
  ];
  const s2 = { unit: "m", objects: [...mk("d1", 0), ...mk("d2", 300)] };
  const b2 = SC.parse(JSON.parse(JSON.stringify(SC.toJSON(s2))), {});
  for (const id of ["d1", "d2"]) assert.equal(b2.objects.filter(o => o.parent === id).length, dp.length, id + " keeps its parts");
  console.log("ok - twin doors with a long type key keep their parts");
}

// the view a scene was saved with: its name and its section plane
{
  const s3 = { unit: "m", objects: [], view: { name: "right", section: { n: [1, 0, 0], p: [850, 0, 0] } } };
  const b3 = SC.parse(JSON.parse(JSON.stringify(SC.toJSON(s3))), {});
  assert.equal(b3.view.name, "right");
  assert.deepEqual(b3.view.section.n, [1, 0, 0]);
  assert.equal(Math.round(b3.view.section.p[0]), 850);
  assert.equal(SC.cloneScene(b3).view.section.p[0], b3.view.section.p[0]);
  assert.equal(SC.parse({ unit: "m", objects: [], view: { name: "<x>", section: { n: [0, 0, 0], p: [1, 2, 3] } } }, {}).view, undefined);
  console.log("ok - a scene keeps the view and section it was saved with");
}
