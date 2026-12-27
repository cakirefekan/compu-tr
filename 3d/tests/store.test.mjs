// node 3d/tests/store.test.mjs: the projects kept in the browser (store.js) and what a closing tab leaves.
// Here on a localStorage of its own; IndexedDB, real tabs and reloads are tried in the browser
import * as ST from "../public/app/store.js";
import * as SC from "../public/app/scene.js";
import { sceneIn } from "../public/app/session.js";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const box = (id, x = 0) => ({ id, name: id, box: [1, 1, 1], at: [x, 0, 0] });
const pay = (...ids) => ({ scene: { unit: "m", objects: ids.map(i => box(i)) } });
const quiet = async (f) => { const w = console.warn; console.warn = () => { }; try { return await f(); } finally { console.warn = w; } };
let clock = 1e12; const now = () => clock, kv = ST.memoryKV(), st = await ST.openStore({ kv, now });

// made, read back, saved; the name is made free
const a = await st.create("Ev", pay("k1", "k2"));
assert.deepEqual([a.ok, a.rev, a.name], [true, 1, "Ev"]); assert.equal((await st.create("Ev", pay())).name, "Ev 2");
assert.deepEqual((await st.load(a.id)).payload, pay("k1", "k2")); assert.equal(await st.load("yok"), null);
assert.deepEqual(await st.save(a.id, pay("k1", "k2", "k3"), 1), { ok: true, rev: 2 });
// a save that does not know the last one changes nothing; nor does one of a project deleted meanwhile
assert.equal((await st.save(a.id, pay("x"), 1)).conflict, true); assert.equal((await st.load(a.id)).payload.scene.objects.length, 3);
assert.equal((await st.save("yok", pay("x"), 1)).gone, true); assert.equal((await st.create("Ev", pay("x"), { id: a.id })).conflict, true);
// two saves at once: one of them wins, the other is told
{ const r = await Promise.all([st.save(a.id, pay("p"), 2), st.save(a.id, pay("q"), 2)]); assert.deepEqual(r.map(x => !!x.ok).sort(), [false, true]); }
// the view alone: no new rev, gone at the next save (which carries it)
{ await st.saveView(a.id, 3, { name: "top" }); const x = await st.load(a.id); assert.deepEqual([x.rev, x.view], [3, { name: "top" }]); assert.equal((await st.saveView(a.id, 2, {})).conflict, true); }

// versions: what was there before the first change, then one in ten minutes, KEEP of them; the clock set back is no harm
{
  const b = await st.create("Sürümler", pay("v0", "w")); let rev = 1;
  const save = async (n) => { const r = await st.save(b.id, pay("v" + n, "w"), rev); rev = r.rev; };
  await save(1); await save(2); assert.equal((await st.versions(b.id)).length, 1);
  assert.equal((await st.loadVersion((await st.versions(b.id))[0].id)).payload.scene.objects[0].id, "v0");
  clock += 11 * 60e3; await save(3); assert.equal((await st.versions(b.id)).length, 2);
  clock -= 86400e3; await save(4); const vs = await st.versions(b.id); assert.equal(vs.length, 3); assert.ok(vs[0].rev > vs[1].rev && !("blob" in vs[0]));
  for (let i = 0; i < 25; i++) { clock += 11 * 60e3; await save(10 + i); }
  assert.equal((await st.versions(b.id)).length, ST.KEEP);
  // back to one of them: what was there is put by first
  const v = (await st.versions(b.id))[5], want = (await st.loadVersion(v.id)).payload, r = await st.restoreVersion(b.id, v.id);
  assert.equal(r.rev, rev + 1); const after = await st.load(b.id); assert.deepEqual(after.payload, want);
  const top = (await st.versions(b.id))[0]; assert.equal(top.reason, "restore"); assert.equal((await st.loadVersion(top.id)).payload.scene.objects[0].id, "v34");
  await st.remove(b.id); assert.equal((await st.versions(b.id)).length, 0); assert.equal(await st.load(b.id), null);
}
// a store that refuses: {error}, and nothing half written
await quiet(async () => {
  const set = kv.setItem; let n = 0; kv.setItem = (k, v) => { if (++n === 2) throw new Error("full"); set(k, v); };
  const r = await st.save(a.id, pay("new"), 3); kv.setItem = set;
  assert.ok(r.error); const x = await st.load(a.id); assert.equal(x.rev, 3); assert.notEqual(x.payload.scene.objects[0].id, "new");
  assert.ok((await (await ST.openStore({ kv: ST.memoryKV(false) })).create("Ev", pay("a"))).error);
});

// the closing copy, on the example: small, and right on top of what was stored and of what was on its way
{
  const j = JSON.parse(readFileSync(new URL("../public/examples/iki-katli-ev.json", import.meta.url), "utf8")), s = SC.parse(j), p0 = { scene: SC.toJSON(s), title: "Ev" }, P0 = ST.partsOf(p0);
  assert.equal(ST.textOf(P0), JSON.stringify({ title: "Ev", scene: (({ objects, defs, ...r }) => ({ ...r, objects, defs }))(p0.scene) }));
  assert.deepEqual(JSON.parse(ST.textOf(P0)), p0);
  // on its way: a wall renamed, a thing deleted; then the wall as it was, another deleted, a box more
  const s1 = SC.cloneScene(s); s1.objects[3].name = "Başka"; s1.objects.splice(40, 1); const p1 = { scene: SC.toJSON(s1) };
  const s2 = SC.cloneScene(s1); s2.objects[3].name = s.objects[3].name; s2.objects.splice(60, 1); s2.objects.push(SC.parse({ unit: "m", objects: [box("kutu")] }).objects[0]); s2.doc = { project: { name: "Yeni ad" } };
  const p2 = { scene: SC.toJSON(s2) }, d = JSON.parse(ST.diffText(ST.partsOf(p2), [P0, ST.partsOf(p1)], { id: "x", revs: [4, 5] }));
  assert.ok(JSON.stringify(d).length < 2e5, "small"); assert.deepEqual(d.revs, [4, 5]);
  assert.deepEqual(ST.applyDiff(p0, d), p2); assert.deepEqual(ST.applyDiff(p1, d), p2);
  // with nothing stored yet it is the whole project; one that does not fit is refused
  assert.deepEqual(ST.applyDiff(null, JSON.parse(ST.diffText(ST.partsOf(p2), [null], {}))), p2);
  assert.equal(ST.applyDiff(pay("a"), d), null); assert.equal(ST.applyDiff(null, d), null);
  assert.deepEqual(JSON.parse(ST.textOf(ST.partsOf({ scene: { unit: "m", objects: [] } }))), { scene: { unit: "m", objects: [] } });
}

// what a file must be
assert.equal(sceneIn({ name: "x", version: "1.0.0" }), null); assert.equal(sceneIn([]), null); assert.equal(sceneIn(null), null);
assert.equal(sceneIn({ objects: [{ foo: 1 }, 3] }), null); assert.ok(sceneIn({ objects: [] })); assert.ok(sceneIn(pay("a").scene)); assert.ok(sceneIn(pay("a")));
// what was read of a scene
{
  const many = { objects: Array.from({ length: SC.MAX_OBJECTS + 1000 }, (_, i) => box("o" + i)) }; SC.parse(many);
  assert.deepEqual(SC.parseReport(many), { total: 6000, read: 5000, skipped: 1000, v: 1 });
  assert.deepEqual(SC.parseReport({ v: 3, objects: [box("a"), { mesh: 4 }, "b"] }), { total: 3, read: 1, skipped: 2, v: 3 });
  assert.equal(Object.keys(SC.toJSON(SC.parse(pay("a").scene)))[0], "v"); assert.equal(SC.toJSON(SC.parse({ objects: [] })).v, 2);
  // the example loses nothing, nor does it when it was saved again
  const j = JSON.parse(readFileSync(new URL("../public/examples/iki-katli-ev.json", import.meta.url), "utf8")); assert.equal(SC.parseReport(j).skipped, 0); assert.equal(SC.parseReport(SC.toJSON(SC.parse(j))).skipped, 0);
}
// a thing larger or farther than anything built is not read, and the report says how many
{
  const j = { unit: "m", objects: [{ name: "A", box: [1, 1, 1] }, { name: "B", box: [1e300, 1, 1] }, { name: "C", box: [1, 1, 1], at: [1e30, 0, 0] }, { name: "D", box: [1e9, 1, 1] }, { name: "E", kind: "parcel", recipe: { type: "parcel", params: { outline: [[0, 0], [1e7, 0], [1e7, 1e7]] } }, mesh: { v: [[0, 0, 0], [1, 0, 0], [1, 1, 0]], f: [[0, 1, 2]] } }] };
  assert.deepEqual(SC.parse(j).objects.map(o => o.name), ["A"]);
  assert.equal(SC.parseReport(j).far, 4); assert.equal(SC.parseReport(j).skipped, 4);
}
// sizes that make nothing (a file changed by hand): the shape stays, as a free one
{
  const [w, s] = SC.parse({ unit: "m", objects: [{ name: "W", kind: "wall", box: [4, 0.2, 3], recipe: { type: "wall", params: {} } }, { name: "S", kind: "slab", box: [4, 4, 0.2], recipe: { type: "slab", params: { outline: [[0, 0], [4, 0], [4, 4]], thickness: 0.2 } } }] }).objects;
  assert.ok(!w.recipe && w.mesh.f.length === 6, "the shape without its sizes"); assert.ok(s.recipe, "good sizes stay");
}
console.log("store ok");
