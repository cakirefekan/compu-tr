// node 3d/tests/recut.test.mjs: a host's openings (app/hosts.js) are in the scene that is handed on, and a scene handed on
// without them (as the live build did after a storey's height changed: recut-broken.json, the scene of a lesson's
// compu3d:check) gets them back when it is opened. The editor's own order (the step's hosts cut before the step is said,
// those who hand the scene on waiting for the cut) is read out of its source here; the browser check is bench/recut.mjs.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as SC from "../public/app/scene.js";
import * as M from "../public/core/mesh.js";
import * as R from "../public/app/recipes.js";
import * as HO from "../public/app/hosts.js";
import { load, loaded } from "../public/core/boolean.js";

await load();
assert.ok(loaded());
const json = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url), "utf8"));
const byName = (s, n) => s.objects.filter(o => o.name === n);
// guests that have no hole in their host, by the JSON (the host's cut leaves them out)
const unlisted = (j) => { const by = new Map(j.objects.map(o => [o.id, o])); return j.objects.filter(g => g.host && g.void && !((by.get(g.host) || {}).cut || []).some(c => c.guest === g.id)).length; };
const tornIn = (s) => [...HO.guestsByHost(s)].filter(([h, gs]) => HO.torn(SC.byId(s, h), gs)).map(([h]) => SC.byId(s, h));
const bare = (h) => { const b = R.make(h.recipe); return b.v.length === h.mesh.v.length && b.f.length === h.mesh.f.length; };
// what the editor does with a scene opened (editor.js healHosts) and with every step (hostsNow): cut what is torn, or
// every host whose list is not as its guests are now
function heal(s) { let n = 0; for (const [hid, gs] of HO.guestsByHost(s)) { const h = SC.byId(s, hid); if (!HO.torn(h, gs)) continue; Object.assign(h, HO.cutMesh(h, HO.cutPlan(h, gs))); n++; } return n; }
function step(s) { let n = 0; for (const [hid, gs] of HO.guestsByHost(s)) { const h = SC.byId(s, hid), p = HO.cutPlan(h, gs); if (p.same) continue; Object.assign(h, HO.cutMesh(h, p)); n++; } return n; }

// ---- the broken scene: the ground storey's walls lost their cut list and their holes, the upper storey's kept them
{
  const j = json("./recut-broken.json");
  assert.equal(unlisted(j), 4, "three windows and a door without a hole");
  const s = SC.parse(j, {});
  const torn = tornIn(s);
  assert.deepEqual(torn.map(h => h.name).sort(), ["Duvar 1", "Duvar 2", "Duvar 3"]);
  assert.ok(torn.every(bare), "their walls are as bare as their sizes make them");
  // the other things of the scene, as they were
  const others = JSON.stringify(SC.toJSON({ ...s, objects: s.objects.filter(o => !torn.includes(o)) }));
  assert.equal(heal(s), 3);
  assert.equal(tornIn(s).length, 0);
  assert.ok(torn.every(h => !bare(h)), "the walls have their openings");
  // a window of 1.2 x 1.2 m and a door of 0.9 x 2.1 m (lengths in cm) through a 25 cm wall: the volume they take
  const vol = (h) => Math.abs(M.volume(R.make(h.recipe))) - Math.abs(M.volume(h.mesh));
  for (const h of torn) {
    const gs = s.objects.filter(g => g.host === h.id && g.void);
    const want = gs.reduce((a, g) => { const xs = g.void.poly.map(p => p[0]), zs = g.void.poly.map(p => p[1]); return a + (Math.max(...xs) - Math.min(...xs)) * (Math.max(...zs) - Math.min(...zs)) * 25; }, 0);
    assert.ok(Math.abs(vol(h) - want) < want * 0.02, h.name + ": " + vol(h) + " cut, " + want + " wanted");
  }
  assert.equal(JSON.stringify(SC.toJSON({ ...s, objects: s.objects.filter(o => !torn.includes(o)) })), others, "nothing else changed");
  // saved and opened again: the cut and the holes are kept, nothing is torn
  const j2 = SC.toJSON(s);
  assert.equal(unlisted(j2), 0);
  const s2 = SC.parse(j2, {});
  assert.equal(tornIn(s2).length, 0);
  assert.equal(heal(s2), 0);
}
// ---- a storey's height changed (what editor.js setStorey does to its walls), then the step's cut: the JSON keeps the
// cut and the holes; so does every change that makes a sized wall again (a thickness, a height, a twin's shape)
{
  const fresh = () => { const s = SC.parse(json("./recut-broken.json"), {}); heal(s); return s; };
  const changes = {
    storeyHeight: (s, ws) => ws.forEach(w => { w.recipe = { ...w.recipe, params: { ...w.recipe.params, height: w.recipe.params.height + 20 } }; }),
    thickness: (s, ws) => ws.forEach(w => { w.recipe = { ...w.recipe, params: { ...w.recipe.params, thickness: 30 } }; }),
    height: (s, ws) => { ws[0].recipe = { ...ws[0].recipe, params: { ...ws[0].recipe.params, height: 300 } }; },
  };
  for (const [name, change] of Object.entries(changes)) {
    const s = fresh(), st = s.objects.filter(o => o.kind === "storey").sort((a, b) => a.elevation - b.elevation)[0];
    const ws = s.objects.filter(o => o.kind === "wall" && o.parent === st.id);
    change(s, ws);
    for (const w of ws) { w.mesh = R.make(w.recipe); w.cut = []; }
    // (as the live build handed it on: before the cut)
    assert.ok(unlisted(SC.toJSON(s)) > 0, name + ": torn before the cut");
    assert.ok(step(s) >= 3, name);
    const j = SC.toJSON(s);
    assert.equal(unlisted(j), 0, name + ": the JSON keeps the cut");
    const s2 = SC.parse(j, {});
    assert.equal(tornIn(s2).length, 0, name + ": and the holes");
    for (const w of s2.objects.filter(o => o.kind === "wall" && o.parent === st.id && s2.objects.some(g => g.host === o.id))) assert.ok(!bare(w), name + ": " + w.name + " has its openings");
  }
}
// ---- a scene cut as it should be is left as it is: the example house (676 objects), and a guest out of its wall
{
  const s = SC.parse(json("../public/examples/iki-katli-ev.json"), {});
  assert.ok(s.objects.length > 600);
  const t0 = performance.now(), torn = tornIn(s), ms = performance.now() - t0;
  assert.equal(torn.length, 0, "nothing to heal: " + torn.map(h => h.name));
  assert.ok(ms < 400, "looked over in " + ms.toFixed(0) + " ms");
  const s2 = SC.parse(json("./recut-broken.json"), {}); heal(s2);
  const w = byName(s2, "Duvar 3").find(o => o.cut && o.cut.length), door = s2.objects.find(g => g.host === w.id);
  // (the door far from its wall: its void opens nothing, the wall is bare and still not torn)
  door.pos = [door.pos[0] + 5000, door.pos[1], door.pos[2]];
  Object.assign(w, HO.cutMesh(w, HO.cutPlan(w, [door])));
  assert.ok(bare(w)); assert.equal(HO.torn(w, [door]), false);
}
// ---- the editor: a step's hosts are cut before it is said, a scene opened is healed, and what hands the scene on waits
{
  const src = readFileSync(new URL("../public/app/editor.js", import.meta.url), "utf8"), fn = (n) => { const i = src.indexOf(n); assert.ok(i > 0, n); return src.slice(i, src.indexOf("\n  }\n", i)); };
  assert.match(fn("  function commit("), /if \(!looks\) hostsNow\(true\);[\s\S]*changed\(\);/);
  assert.match(fn("    load(s, keepHistory) {"), /if \(healHosts\(\)\) rebuildAll\(\);[\s\S]*changed\(\);/);
  assert.match(src, /restore\(undoStack\.pop\(\)\); if \(healHosts\(\)\) rebuildAll\(\);/);
  assert.match(src, /restore\(redoStack\.pop\(\)\); if \(healHosts\(\)\) rebuildAll\(\);/);
  const main = readFileSync(new URL("../public/app/main.js", import.meta.url), "utf8"), session = readFileSync(new URL("../public/app/session.js", import.meta.url), "utf8");
  assert.match(main, /cutReady\(\)\.then\(\(\) => \{ if \(n === checks\) tell\(\{ type: "compu3d:check", ok, scene: SC\.toJSON/);
  assert.match(main, /ed\.cutReady\(\)\.then\(\(\) => giveState\(d\)\)/);
  assert.match(session, /async function write\(\) \{[\s\S]{0,120}await ed\.cutReady\?\.\(\);/);
  assert.match(session, /async function saveFile\(\) \{ await ed\.cutReady\?\.\(\);/);
}
console.log("recut ok");
