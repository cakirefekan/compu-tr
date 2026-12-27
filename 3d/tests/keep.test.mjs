// node 3d/tests/keep.test.mjs: the record kept over a reload for another language (keep.js): written and read back,
// its version, its age, the project it belongs to, its size bound (fewer steps, never a failure), the steps packed
import { put, take, belongs, packHistory, unpackHistory, KEY, VERSION, MAX, STEPS } from "../public/app/keep.js";
import assert from "node:assert/strict";

// a sessionStorage of its own: limit in letters, as a browser's (setItem throws when full)
function storage(limit = Infinity) {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem(k, v) { if (String(v).length > limit) { const e = new Error("full"); e.name = "QuotaExceededError"; throw e; } m.set(k, String(v)); }, removeItem: (k) => m.delete(k), get size() { return m.size; }, raw: m };
}
// a scene of n things, one of them changed at step i (as the editor's steps: a shape is the same mesh in all of them)
const shapes = new Map(), shape = (i) => { if (!shapes.has(i)) shapes.set(i, { v: [[0, 0, 0], [100 + i, 0, 0], [100, 20, 0]], f: [[[0, 1, 2]]] }); return shapes.get(i); };
const thing = (i, x = 0) => ({ id: "o" + i, kind: "wall", name: "Duvar " + i, pos: [i * 100 + x, 0, 0], rot: [0, 0, 0], mesh: shape(i) });
const scene = (n, step) => ({ unit: "m", view: { name: "persp" }, objects: Array.from({ length: n }, (_, i) => thing(i, i === step % n ? step : 0)) });
const hist = (n, u, r) => ({ undo: Array.from({ length: u }, (_, i) => scene(n, i)), redo: Array.from({ length: r }, (_, i) => scene(n, 1000 + i)) });
const state = { view: { view: "plan", wallView: "raw", storey: "s1" }, inside: "s1", selection: [{ id: "o3" }], tool: "select", dock: "lists", parts: { lists: { tab: "doors" } } };
const project = { id: "p123", kind: "own" };

// packed: each thing kept once, the steps as they were (order, fields), each its own copy
{
  const h = hist(40, 6, 2), p = packHistory(h);
  assert.ok(p.things.length < 40 + 8 + 4, "a thing that did not change is kept once: " + p.things.length);
  assert.equal(p.meshes.length, 40, "a shape is kept once, whatever things and steps have it");
  assert.equal(p.heads.length, 1);
  const back = unpackHistory(JSON.parse(JSON.stringify(p)));
  assert.deepEqual(back, h);
  back.undo[0].objects[5].pos[0] = 99999;
  assert.equal(back.undo[1].objects[5].pos[0], h.undo[1].objects[5].pos[0], "one step changed does not change another");
  assert.equal(unpackHistory(null), null);
  assert.deepEqual(unpackHistory({ heads: [{}], things: [], meshes: [], undo: [[0, 7]], redo: "x" }), { undo: [], redo: [] }, "a step that points nowhere is left out");
  assert.equal(unpackHistory({ pool: [{}], undo: [] }), null, "the record of an older page");
  // a thing that is not one (no place, a shape that is not read) leaves its step out, and that step only
  const bad = JSON.parse(JSON.stringify(p)); bad.things[bad.undo[3][1 + 3]].o.pos = "x";   // (o3 as step 3 changed it)
  const b2 = unpackHistory(bad); assert.equal(b2.undo.length, 5); assert.deepEqual(b2.undo, h.undo.filter((_, i) => i !== 3));
  const b3 = unpackHistory(JSON.parse(JSON.stringify(p)), null, { meshIn: (m) => (m.v[1][0] === 101 ? null : m) });
  assert.equal(b3.undo.length, 0, "every step has thing o1, whose shape is not read");
  // the shapes and pictures written by what is given (main.js: the mesh's JSON, and read back by its reader)
  const p2 = packHistory(h, null, { meshOut: (m) => ({ text: JSON.stringify(m) }) });
  assert.deepEqual(unpackHistory(p2, null, { meshIn: (m) => JSON.parse(m.text) }), h);
  const pic = "data:image/png;base64," + "A".repeat(5000), withPic = { undo: [1, 2, 3].map(k => ({ unit: "m", objects: [{ ...thing(0, k), image: pic }, thing(1)] })), redo: [] };
  const p3 = packHistory(withPic); assert.equal(p3.images.length, 1, "a picture kept once");
  assert.deepEqual(unpackHistory(JSON.parse(JSON.stringify(p3))), withPic);
  const under = { ...thing(0), image: pic }, still = { undo: [1, 2, 3].map(k => ({ unit: "m", objects: [under, thing(1, k)] })), redo: [] };
  assert.equal(packHistory(still, { unit: "m", objects: [under, thing(1, 9)] }).images.length, 0, "a picture of a thing as it is now: not written");
  // a step's own fields (the scene's unit, its views...) kept once when they are the same
  const heads = packHistory({ undo: [scene(3, 0), { ...scene(3, 1), north: 30 }, scene(3, 2)], redo: [] });
  assert.equal(heads.heads.length, 2);
}

// by what differs from the open scene: a large house whose steps changed one thing each costs little
{
  const now = scene(300, 999), h = hist(300, 4, 1), p = packHistory(h, now);
  const text = JSON.stringify(p), whole = JSON.stringify(packHistory(h));
  assert.ok(text.length * 3 < JSON.stringify(now).length, "smaller than one scene (a step is its ids): " + text.length);
  assert.ok(text.length * 4 < whole.length, "and than the steps on their own: " + whole.length);
  assert.deepEqual(unpackHistory(JSON.parse(text), now), h, "read back against the same scene");
  const other = { ...now, objects: now.objects.filter(o => o.id !== "o7") };
  assert.equal(unpackHistory(JSON.parse(text), other).undo.length, 0, "a step that names a thing not there is left out (each step here has o7 as it is now)");
  const moved = { ...now, objects: now.objects.map(o => (o.id === "o2" ? { ...o, pos: [1, 2, 3] } : o)) };
  assert.equal(unpackHistory(packHistory(h, moved), now).undo.length, 4, "a thing that differs from the open scene is kept whole: it needs nothing of it");
  const s = storage(), r = put(s, { project, lang: "en", state, history: h, scene: now }, { now: 1 });
  assert.deepEqual(unpackHistory(take(s, { now: 2 }).state.history, now), h);
  assert.ok(r.size < 15e3, "the record of a large house: " + r.size);
}
// written and read back; read once only
{
  const s = storage(), r = put(s, { project, lang: "en", state, history: hist(10, 3, 1) }, { now: 1000 });
  assert.equal(r.ok, true); assert.equal(r.undo, 3); assert.equal(r.redo, 1);
  const d = take(s, { now: 3000 });
  assert.equal(d.v, VERSION); assert.equal(d.lang, "en"); assert.deepEqual(d.project, project);
  assert.equal(d.state.dock, "lists"); assert.deepEqual(d.state.parts, { lists: { tab: "doors" } });
  assert.deepEqual(unpackHistory(d.state.history), hist(10, 3, 1));
  assert.equal(s.size, 0, "taken: it is gone");
  assert.equal(take(s, { now: 3000 }), null);
}
// another version, too old, from the future, broken, missing parts: none, and gone
{
  const s = storage();
  put(s, { project, lang: "tr", state, history: null }, { now: 1000 });
  assert.equal(take(s, { now: 1000 + 31e3 }), null, "too old"); assert.equal(s.size, 0);
  put(s, { project, lang: "tr", state, history: null }, { now: 100e3 });
  assert.equal(take(s, { now: 1000 }), null, "written later than now");
  s.setItem(KEY, JSON.stringify({ v: VERSION + 1, at: 1000, project, state }));
  assert.equal(take(s, { now: 1000 }), null, "another version"); assert.equal(s.size, 0);
  s.setItem(KEY, "{not json"); assert.equal(take(s, { now: 1000 }), null); assert.equal(s.size, 0);
  s.setItem(KEY, JSON.stringify({ v: VERSION, at: 1000, state })); assert.equal(take(s, { now: 1000 }), null, "no project");
  assert.equal(take({ getItem() { throw new Error("denied"); }, removeItem() { } }), null, "a storage that refuses");
}
// whose: the project by its id; a blank page and a link by their kind
{
  const d = (id, kind) => ({ project: { id, kind } });
  assert.ok(belongs(d("p1", "own"), { id: "p1", kind: "own" }));
  assert.ok(belongs(d("p1", "own"), { id: "p1", kind: "elsewhere" }), "the same project, even seen only");
  assert.ok(!belongs(d("p1", "own"), { id: "p2", kind: "own" }), "another project");
  assert.ok(!belongs(d("", "own"), { id: "", kind: "own" }));
  assert.ok(belongs(d("f1", "fresh"), { id: "f2", kind: "fresh" }), "a blank page gets a new id at each start");
  assert.ok(!belongs(d("f1", "fresh"), { id: "p9", kind: "own" }));
  assert.ok(belongs(d("", "link"), { id: "", kind: "link" }));
  assert.ok(!belongs(null, { id: "p1", kind: "own" })); assert.ok(!belongs(d("p1", "own"), null));
}
// the size bound: fewer steps (redo first, then the oldest undo steps), never a failure; at most STEPS
{
  // things that change at every step: nothing is shared, each step is large
  const big = (k) => ({ unit: "m", objects: Array.from({ length: 200 }, (_, i) => ({ ...thing(i, k * 1000 + i), note: "x".repeat(40) + k })) });
  const h = { undo: Array.from({ length: 80 }, (_, k) => big(k)), redo: Array.from({ length: 10 }, (_, k) => big(500 + k)) };
  const s = storage(), r = put(s, { project, lang: "en", state, history: h }, { now: 1, max: 400e3 });
  assert.equal(r.ok, true); assert.ok(r.size <= 400e3, "under the bound: " + r.size);
  assert.equal(r.redo, 0, "redo goes first"); assert.ok(r.undo > 0 && r.undo < STEPS, "some undo steps stay: " + r.undo);
  // the most that fit (not a half of them): one step more would not
  const one = JSON.stringify(packHistory({ undo: h.undo.slice(-1), redo: [] })).length;
  assert.ok(r.size + one * 1.2 > 400e3, "as many as fit: " + r.undo + " steps, " + r.size);
  const rec = JSON.parse(s.raw.get(KEY)); assert.deepEqual(rec.state.had, { undo: 80, redo: 10 }, "the steps there were");
  const back = unpackHistory(take(s, { now: 2 }).state.history);
  assert.deepEqual(back.undo, h.undo.slice(-r.undo), "the last steps are the ones kept");
  // a storage smaller than the bound: fewer again
  const t = storage(150e3), r2 = put(t, { project, lang: "en", state, history: h }, { now: 1 });
  assert.equal(r2.ok, true); assert.ok(r2.size <= 150e3 && r2.undo < r.undo);
  // many steps that fit: no more than STEPS
  const u = storage(), r3 = put(u, { project, lang: "en", state, history: hist(5, 120, 70) }, { now: 1 });
  assert.equal(r3.undo, STEPS); assert.equal(r3.redo, STEPS);
  assert.deepEqual(unpackHistory(take(u, { now: 1 }).state.history).redo, hist(5, 120, 70).redo.slice(-STEPS), "redo: the steps nearest to now");
  // nothing fits: not written, and nothing old left behind
  const v = storage(); v.setItem(KEY, "old");
  const r4 = put(v, { project, lang: "en", state: { pad: "x".repeat(2000) }, history: h }, { now: 1, max: 1000 });
  assert.equal(r4.ok, false); assert.equal(v.size, 0);
  // a storage that refuses everything
  assert.equal(put({ setItem() { throw new Error("no"); }, removeItem() { } }, { project, lang: "en", state, history: h }, { now: 1 }).ok, false);
  assert.ok(MAX <= 2e6);
}
// no history at all
{
  const s = storage(), r = put(s, { project, lang: "tr", state, history: null }, { now: 5 });
  assert.equal(r.ok, true); assert.equal(take(s, { now: 6 }).state.history, null);
}
console.log("keep: ok");
