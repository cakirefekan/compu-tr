// The dead ends of the audit that the scene and checks modules hold (the editor's are tried in the
// browser): twins whose shapes differ keep them through a save; a sized shape turned free keeps its
// sizes; checks read in the lesson's unit whatever unit the reader shows.
import assert from "node:assert/strict";
import * as M from "../public/core/mesh.js";
import * as SC from "../public/app/scene.js";
import { parseRules, evaluate } from "../public/app/checks.js";

// two walls of one type; one has a hole (its own window): both shapes come back after a save
const A = M.box(400, 20, 280), B = M.deleteFaces(M.box(400, 20, 280), [0]);
const scene = { unit: "m", objects: [
  { id: "a", name: "A", kind: "wall", color: "#ffffff", pos: [0, 0, 0], rot: [0, 0, 0], mesh: A, type: "t1", parent: "", made: "" },
  { id: "b", name: "B", kind: "wall", color: "#ffffff", pos: [600, 0, 0], rot: [0, 0, 0], mesh: B, type: "t1", parent: "", made: "", wasSized: { type: "wall", params: { path: [[-200, 0], [200, 0]], closed: false, thickness: 20, height: 280 } } },
] };
const back = SC.parse(JSON.parse(JSON.stringify(SC.toJSON(scene))));
const a2 = back.objects.find(o => o.id === "a"), b2 = back.objects.find(o => o.id === "b");
assert.equal(a2.type, b2.type, "still twins");
assert.equal(a2.mesh.f.length, A.f.length);
assert.equal(b2.mesh.f.length, B.f.length, "the wall with its own hole keeps it");
assert.deepEqual(b2.wasSized.params.path, [[-200, 0], [200, 0]], "the sizes it had are kept (in cm)");
assert.equal(b2.wasSized.params.thickness, 20);

// a lesson in metres: the reader shows centimetres, the check still reads metres
const box = { unit: "cm", objects: [{ id: "k", name: "Kutu", color: "#ffffff", pos: [0, 0, 0], rot: [0, 0, 0], mesh: M.box(100, 100, 300), type: "t", parent: "", made: "" }] };
const rules = parseRules("height(Kutu) = 3");
const st = (unit) => ({ scene: box, unit, selected: [], view: "persp", views: new Set(), exported: new Set() });
assert.equal(evaluate(rules, st("m")).ok, true, "in the lesson's unit");
assert.equal(evaluate(rules, st(null)).ok, false, "in the scene's own unit (cm) 3 is not 300");

console.log("dead ends (scene, checks): all good");
