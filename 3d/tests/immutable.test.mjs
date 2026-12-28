// node 3d/tests/immutable.test.mjs: a scene's meshes are never changed in place. The undo steps share them,
// and the view knows by the mesh itself whether a thing has to be built again: an operation gives a new mesh.
// Every mesh is frozen here, then each operation runs on it (a write into a frozen list throws).
import * as M from "../public/core/mesh.js";
import * as S from "../public/core/shape.js";
import * as B from "../public/core/boolean.js";
import * as R from "../public/app/recipes.js";
import * as SC from "../public/app/scene.js";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const deep = (x) => { if (x && typeof x === "object" && !Object.isFrozen(x)) { Object.freeze(x); Object.values(x).forEach(deep); } return x; };
const box = () => deep(M.box(100, 80, 60)), cyl = deep(M.cylinder(30, 50, 16)), ground = deep(S.grid(400, 400, 50));
const tried = [];
const run = async (name, f) => { try { await f(); } catch (e) { assert.ok(!/read only|not extensible|frozen|Cannot (add|assign|delete)/i.test(e.message), name + " writes into the mesh it was given: " + e.message); } tried.push(name); };
await run("push, pull", () => { M.pushPull(box(), 0, 10); M.pushPull(box(), 1, -10); });
await run("extrude", () => { M.extrude(box(), 0, 10); M.extrude(M.plane(50, 50), 0, 10); });
await run("inset", () => M.inset(box(), 0, 10));
await run("corners moved", () => M.mapVerts(box(), [0, 1], p => [p[0], p[1], p[2] + 5]));
await run("faces deleted", () => M.deleteFaces(box(), [0]));
await run("compact, weld", () => { M.compact(box()); M.weldTJunctions(box(), [0, 1, 2]); });
const open = deep(M.deleteFaces(box(), [0]));
await run("clean up, repair, fill, orient", () => { for (const m of [box(), cyl, open]) { M.cleanup(m); M.repair(m); M.fillGaps(m); M.orient(m); M.planarize(m); M.mirrorFix(m); } });
await run("edge and corner dissolved", () => { M.dissolveEdge(box(), 0, 1); M.dissolveVertex(box(), 0); });
await run("terrain", () => { S.sculpt(ground, 0, 0, 100, 20); S.subdivide(ground, [0, 1]); S.flipEdge(ground, 0, 1); S.stamp(ground, [[-50, -50], [50, -50], [50, 50], [-50, 50]], 10, 20, 50); });
await run("booleans", async () => { const b = deep({ v: box().v.map(p => p.map(x => x + 20)), f: box().f }); for (const op of ["union", "difference", "intersection"]) await B.boolean(op, [box(), b]); });
await run("a face split, punched, rounded", async () => {
  const top = box().f.findIndex((_, i) => M.faceNormal(box(), i)[2] > 0.9), z = M.bounds(box().v).hi[2], c = M.faceCenter(box(), top);
  const s = await B.splitFace(box(), top, [[-10, -10], [10, -10], [10, 10], [-10, 10]].map(([x, y]) => [c[0] + x, c[1] + y, z]));
  assert.ok(s, "the square is on the top"); deep(s.mesh);
  await B.punchThrough(M.pushPull(s.mesh, s.inside[0], -60), s.inside[0]); await B.cancelOpposite(s.mesh);
  await B.splitFaceByLine(box(), top, [c[0], c[1] - 40, z], [c[0], c[1] + 40, z]); await B.roundEdges(box(), [[box().v[0], box().v[1]]], 5);
});
assert.ok(tried.length >= 11);

// a scene copied (an undo step): the same meshes, all else its own
{
  const wall = { type: "wall", params: { path: [[0, 0], [400, 0]], closed: false, thickness: 20, height: 280 } };
  const o = { id: "a", name: "Duvar", kind: "wall", color: "#fff", pos: [0, 0, 0], rot: [0, 0, 0], mesh: deep(R.make(wall)), recipe: wall, cut: [{ guest: "g", key: "k", hole: box() }], type: "t" };
  const s = { unit: "m", objects: [o, { ...o, id: "b", parent: "a" }] }, c = SC.cloneScene(s);
  assert.equal(c.objects[0].mesh, o.mesh, "a step shares the mesh"); assert.equal(c.objects[0].cut[0].hole, o.cut[0].hole);
  c.objects[0].pos[0] = 9; c.objects[0].recipe.params.height = 1; c.objects[0].cut.push({});
  assert.deepEqual([o.pos[0], o.recipe.params.height, o.cut.length], [0, 280, 1], "what an edit changes in place is the copy's own");
  // found by its id, also after the list changed in place
  assert.equal(SC.byId(s, "b").id, "b"); s.objects.reverse(); assert.equal(SC.byId(s, "a"), o); assert.equal(SC.byId(s, "zz"), undefined);
  const [x] = s.objects.splice(0, 1); s.objects.push({ ...x, id: "n" }); assert.equal(SC.byId(s, "b"), undefined); assert.equal(SC.byId(s, "n").id, "n");
}

// in the editor (which needs a page) no line writes into an object's mesh; what is built is known by its mesh
{
  const src = readFileSync(new URL("../public/app/editor.js", import.meta.url), "utf8");
  const bad = [...src.matchAll(/\.mesh\.(?:v|f|e)(?:\[[^\]]*\])*\s*=[^=>][^\n]{0,40}|\.mesh\.(?:v|f|e)\.(?:push|splice|sort|reverse|pop|shift|unshift)\([^\n]{0,40}/g)].map(m => m[0]);
  assert.deepEqual(bad, [], "a mesh changed in place");
  assert.match(src, /it\.src !== o\.mesh/);
  // hiding is only a look: nothing is cut again, no join made again
  const hide = src.slice(src.indexOf("  function setHiddenMany("), src.indexOf("  }\n", src.indexOf("commit(before, true)")));
  assert.match(hide, /commit\(before, true\)/); assert.doesNotMatch(hide, /syncHosts/);
}
// the coats follow an edit (editor.js needs a page: the browser check is bench/coats.mjs)
{
  const src = readFileSync(new URL("../public/app/editor.js", import.meta.url), "utf8"), fn = (n) => { const i = src.indexOf(n); assert.ok(i > 0, n); return src.slice(i, src.indexOf("\n  }\n", i)); };
  assert.match(fn("  function commit("), /coatsFollow\(before, Promise\.all\(\[cutReady\(\), follow, wells, props\]\)\)/, "after the openings and the stair wells are cut");
  // the openings are cut before the step is said (changed): what is handed on has its holes
  assert.match(fn("  function commit("), /if \(!looks\) hostsNow\(true\);[\s\S]*changed\(\);/);
  assert.match(fn("  function snapshot("), /due: new Map\(coatsDue\)/, "a step left before its coats were made knows it");
  assert.match(fn("  function restore("), /coatsStop\(\); coatsDue = new Map\(s\.due/);
  const r = fn("  async function refreshCoats(");
  assert.doesNotMatch(r, /commit\(/, "no step of its own"); assert.match(r, /emit\("coats", "old"\)/);
  // one way of making them, for the whole building and for one room
  for (const f of ["roomLayers(", "doorScreed(", "splashBands(", "facadeLayers(", "revealLayers("]) { assert.ok(r.includes(f), f); assert.ok(fn("  async function floorLayers()").includes(f), f); }
  // a wall that moves refits only the rooms beside it, and never lets a room swallow its open neighbour
  // (every room has a point now: a clicked room its seed, any other the freest point of its outline)
  assert.match(fn("  async function roomsFollow(near"), /near\.some/); assert.match(fn("  async function roomsFollow(near"), /inPoly\(seedOf\.get\(x\.id\), r\.outline\)/);
}
console.log("immutable ok");
